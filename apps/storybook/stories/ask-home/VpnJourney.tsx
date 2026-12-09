import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { DuoIcon, Glyph } from './icons';

/*
 * VPN support journey (simulated). One question at a time, investigation in a side panel,
 * a fix that only runs after the employee confirms, then verification by the employee.
 * Nothing here talks to real infrastructure; every value is illustrative.
 *
 * Component seams for later: ChoiceRow, ActivityPanel (Timeline + Findings), ActionProposal,
 * RunSteps, ResolutionSummary, HandoffPacket.
 */

type Where = 'home' | 'office' | 'travel';
type When = 'now' | 'today' | 'days';
type Others = 'yes' | 'no' | 'unsure';
type Answers = { where?: Where; when?: When; others?: Others };

type TaskStatus = 'queued' | 'running' | 'done';
interface Task { id: string; label: string; status: TaskStatus; detail?: string; startedAt?: number; ms?: number; tone?: 'ok' | 'warn' }

type Entry =
  | { id: string; role: 'me'; text: string }
  | { id: string; role: 'ai'; type: 'text'; text: ReactNode }
  | { id: string; role: 'ai'; type: 'q'; key: keyof Answers; text: string; options: { value: string; label: string }[] }
  | { id: string; role: 'ai'; type: 'action' }
  | { id: string; role: 'ai'; type: 'run' }
  | { id: string; role: 'ai'; type: 'verify' }
  | { id: string; role: 'ai'; type: 'resolved' }
  | { id: string; role: 'ai'; type: 'handoff' };

type Stage = 'asking' | 'investigating' | 'awaiting' | 'declined' | 'fixing' | 'verifying' | 'resolved' | 'handoff' | 'handedoff';

const QUESTIONS: { key: keyof Answers; text: string; options: { value: string; label: string }[] }[] = [
  { key: 'where', text: 'Where are you connecting from?', options: [{ value: 'home', label: 'Working from home' }, { value: 'office', label: 'In the office' }, { value: 'travel', label: 'Travelling' }] },
  { key: 'when', text: 'When did the problem start?', options: [{ value: 'now', label: 'Just now' }, { value: 'today', label: 'Earlier today' }, { value: 'days', label: 'A few days ago' }] },
  { key: 'others', text: 'Are other work services, such as email, working?', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unsure', label: 'Not sure' }] },
];
const labelOf = (key: keyof Answers, v?: string) => QUESTIONS.find((q) => q.key === key)?.options.find((o) => o.value === v)?.label ?? v ?? '';

const NETWORK_DETAIL: Record<Where, string> = {
  home: 'Home broadband is stable, 42 ms to the gateway',
  office: 'Office network is stable, 8 ms to the gateway',
  travel: 'Hotel network is stable, 96 ms to the gateway',
};

const INVESTIGATION: Omit<Task, 'status'>[] = [
  { id: 'net', label: 'Checking network connection' },
  { id: 'auth', label: 'Reviewing VPN authentication', detail: 'Sign-in token rejected 3 times since 08:52', tone: 'warn' },
  { id: 'similar', label: 'Looking for similar incidents', detail: '12 VPN reports today, 8 look like yours', tone: 'warn' },
  { id: 'change', label: 'Checking recent gateway changes', detail: 'Gateway sign-in policy changed at 07:40', tone: 'warn' },
];
const FIX: Omit<Task, 'status'>[] = [
  { id: 'authz', label: 'Authorization checked', detail: 'You can refresh your own session' },
  { id: 'refresh', label: 'Authentication refreshed', detail: 'Old session ended, new token issued' },
  { id: 'reconnect', label: 'VPN reconnecting', detail: 'Connected to gateway LON-2' },
  { id: 'verify', label: 'Connectivity verified', detail: 'Gateway answers test traffic from your device' },
];
const FINDINGS = ['12 VPN reports detected', '8 potentially related', 'Recent gateway policy change identified', 'Root cause not yet confirmed'];
const TASK_MS = [1300, 1900, 1600, 1400];
const FIX_MS = [700, 1500, 2100, 1300];

const STAGE_LABEL: Record<Stage, string> = {
  asking: 'Gathering details', investigating: 'Investigating', awaiting: 'Waiting for your OK', declined: 'Paused, nothing changed',
  fixing: 'Refreshing your session', verifying: 'Waiting for you to confirm', resolved: 'Resolved', handoff: 'Preparing handoff', handedoff: 'With Network support',
};

const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
let uid = 0;
const nid = () => `e${++uid}`;

export interface VpnJourneyProps { ask: string; name: string; onExit: () => void; onOutcome?: (o: 'resolved' | 'handedoff') => void; onOpenRequests?: () => void }

export function VpnJourney({ ask, name, onExit, onOutcome, onOpenRequests }: VpnJourneyProps) {
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: nid(), role: 'me', text: ask }]);
  const [pending, setPending] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [stage, setStage] = useState<Stage>('asking');
  const [thinking, setThinking] = useState<string | null>('Reading your message');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [fix, setFix] = useState<Task[]>([]);
  const [findings, setFindings] = useState(0);
  const [panel, setPanel] = useState<'hidden' | 'open' | 'closed'>('hidden');
  const [note, setNote] = useState('');
  const [handoffNote, setHandoffNote] = useState('');
  const [startedAt] = useState(() => Date.now());
  const [resolvedAt, setResolvedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const timers = useRef<number[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, reduce ? Math.min(ms, 250) : ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const push = (e: Entry) => setEntries((xs) => [...xs, e]);
  /** AI speaks after a short think. */
  const say = (ms: number, make: () => Entry | Entry[], after?: () => void, label = 'Thinking it through') => {
    setThinking(label);
    later(ms + 450, () => {
      setThinking(null);
      const out = make();
      setEntries((xs) => [...xs, ...(Array.isArray(out) ? out : [out])]);
      after?.();
    });
  };
  const ask_ = (i: number, ms = 700) => {
    const q = QUESTIONS[i]!;
    const id = nid();
    say(ms, () => ({ id, role: 'ai', type: 'q', key: q.key, text: q.text, options: q.options }), () => setPending(id), i === 0 ? 'Working out what to ask' : 'Noting that');
  };

  // Opening (guarded so a double effect in StrictMode doesn't repeat it)
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    say(800, () => ({ id: nid(), role: 'ai', type: 'text', text: 'I can help with that. Let’s figure out what’s happening.' }), () => ask_(0, 650), 'Reading your message');
  }, []);

  // live clock for running tasks
  const running = tasks.some((t) => t.status === 'running') || fix.some((t) => t.status === 'running');
  useEffect(() => {
    if (!running) return;
    const i = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(i);
  }, [running]);

  // keep the newest line in view
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' }); }, [entries.length, thinking]);

  const answer = (key: keyof Answers, value: string, text?: string) => {
    setPending(null);
    const next = { ...answers, [key]: value } as Answers;
    setAnswers(next);
    push({ id: nid(), role: 'me', text: text ?? labelOf(key, value) });
    const idx = QUESTIONS.findIndex((q) => q.key === key);
    if (idx < QUESTIONS.length - 1) ask_(idx + 1);
    else investigate(next);
  };

  const runTasks = (defs: Omit<Task, 'status'>[], durations: number[], set: typeof setTasks, onEach: (i: number) => void, done: () => void) => {
    set(defs.map((d) => ({ ...d, status: 'queued' })));
    let at = 250;
    defs.forEach((_, i) => {
      later(at, () => set((ts) => ts.map((t, j) => (j === i ? { ...t, status: 'running', startedAt: Date.now() } : t))));
      at += durations[i]!;
      later(at, () => {
        set((ts) => ts.map((t, j) => (j === i ? { ...t, status: 'done', ms: Date.now() - (t.startedAt ?? Date.now()) } : t)));
        onEach(i);
      });
      at += 120;
    });
    later(at + 300, done);
  };

  const investigate = (a: Answers) => {
    setStage('investigating');
    say(700, () => ({ id: nid(), role: 'ai', type: 'text', text: 'Thanks. I’ll check your VPN connection and look for any related issues.' }), (() => {
      setPanel('open');
      const defs = INVESTIGATION.map((t) => (t.id === 'net' ? { ...t, detail: NETWORK_DETAIL[a.where ?? 'home'], tone: 'ok' as const } : t));
      runTasks(defs, TASK_MS, setTasks, (i) => { if (i >= 1) setFindings((f) => Math.min(4, f + (i === 3 ? 2 : 1))); }, () => explain(a));
    }), 'Planning the checks');
  };

  const explain = (a: Answers) => {
    const net = a.others === 'no'
      ? 'Email isn’t working either, but your network checks out, so this points to sign-in rather than your connection.'
      : a.others === 'unsure'
        ? 'I checked for you: email and chat respond normally, so your connection is fine.'
        : 'Since email works and your network checks out, your internet connection is fine.';
    const timing = a.when === 'days'
      ? 'The gateway’s sign-in policy changed at 07:40 today. That may not explain a problem from a few days ago, so I’m treating it as one lead, not the answer.'
      : 'The gateway’s sign-in policy changed at 07:40 today, which lines up with when this started and could have invalidated existing sessions.';
    say(900, () => ({
      id: nid(), role: 'ai', type: 'text',
      text: <>
        <p>{net} The VPN itself is turning your sign-in away: your session token was rejected 3 times since 08:52.</p>
        <p>You’re not the only one. 12 people reported VPN problems today and 8 look like yours. {timing}</p>
        <p className="vj-muted">I haven’t confirmed the root cause yet.</p>
      </>,
    }), () => suggest(), 'Connecting the findings');
  };

  const suggest = (ms = 1100) => {
    const id = nid();
    say(ms, () => [
      { id: nid(), role: 'ai', type: 'text', text: 'I found a possible connection issue. Let’s try refreshing your VPN authentication session first.' },
      { id, role: 'ai', type: 'action' },
    ], () => { setStage('awaiting'); setPending(id); }, 'Finding the safest fix');
  };

  const decline = () => {
    setPending(null); setStage('declined');
    push({ id: nid(), role: 'me', text: 'Not now' });
    const id = nid();
    say(600, () => [
      { id: nid(), role: 'ai', type: 'text', text: 'No problem, nothing has been changed. You can refresh when you’re ready, or I can pass this to the support team with everything I’ve found.' },
      { id, role: 'ai', type: 'q', key: 'others', text: '', options: [] },
    ], () => setPending(id), 'Pausing, nothing changed');
  };

  const confirm = () => {
    setPending(null); setStage('fixing');
    push({ id: nid(), role: 'me', text: 'Refresh my session' });
    const id = nid();
    say(500, () => ({ id, role: 'ai', type: 'run' }), () => {
      runTasks(FIX, FIX_MS, setFix, () => {}, () => {
        const v = nid();
        setStage('verifying');
        say(500, () => ({ id: v, role: 'ai', type: 'verify' }), () => setPending(v), 'Testing the connection');
      });
    });
  };

  const verify = (ok: boolean) => {
    setPending(null);
    push({ id: nid(), role: 'me', text: ok ? 'Yes, it’s working.' : 'Still not working.' });
    if (ok) {
      setResolvedAt(Date.now());
      say(700, () => ({ id: nid(), role: 'ai', type: 'resolved' }), () => { setStage('resolved'); onOutcome?.('resolved'); }, 'Writing up what happened');
    } else {
      const h = nid();
      setStage('handoff');
      say(900, () => [
        { id: nid(), role: 'ai', type: 'text', text: 'Sorry it’s still not working. I’ve prepared a handoff to Network support with our whole conversation and everything I found, so you won’t have to explain it again.' },
        { id: h, role: 'ai', type: 'handoff' },
      ], () => setPending(h), 'Gathering everything for support');
    }
  };

  const startHandoff = () => {
    setPending(null); setStage('handoff');
    push({ id: nid(), role: 'me', text: 'Hand over to support' });
    const h = nid();
    say(700, () => ({ id: h, role: 'ai', type: 'handoff' }), () => setPending(h), 'Gathering everything for support');
  };

  const sendHandoff = () => {
    setPending(null); setStage('handedoff'); onOutcome?.('handedoff');
    push({ id: nid(), role: 'me', text: 'Send to support' });
    say(700, () => ({ id: nid(), role: 'ai', type: 'text', text: <>Sent. Request <b>R-2041</b> is open with Network support and stays open until they confirm it’s fixed. They usually reply within 30 minutes, and you’ll get updates here and by email. {onOpenRequests && <button type="button" className="vj-link" onClick={onOpenRequests}>Track it in My requests</button>}</> }), undefined, 'Sending to Network support');
  };

  // Free text in the composer: answers the open question, otherwise adds context.
  const submitNote = (e: FormEvent) => {
    e.preventDefault();
    const t = note.trim();
    if (!t) return;
    setNote('');
    const open = entries.find((x) => x.id === pending);
    if (open && open.role === 'ai' && open.type === 'q' && open.text) { answer(open.key, t, t); return; }
    push({ id: nid(), role: 'me', text: t });
    say(600, () => ({ id: nid(), role: 'ai', type: 'text', text: 'Thanks, I’ve added that to this request so support sees it too.' }), undefined, 'Adding that to your request');
  };

  const panelOpen = panel === 'open';
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const minutes = Math.max(1, Math.round(((resolvedAt ?? Date.now()) - startedAt) / 60000));

  const renderEntry = (e: Entry) => {
    if (e.role === 'me') return <div key={e.id} className="vj-me"><p>{e.text}</p></div>;
    const live = pending === e.id;
    let body: ReactNode = null;
    switch (e.type) {
      case 'text': body = typeof e.text === 'string' ? <p>{e.text}</p> : e.text; break;
      case 'q':
        if (!e.text) { // post-decline choice
          body = live ? (
            <div className="vj-choices" role="group" aria-label="What next">
              <button type="button" className="vj-choice" onClick={() => { setPending(null); setStage('awaiting'); const id = nid(); push({ id: nid(), role: 'me', text: 'Let’s try the refresh' }); say(400, () => ({ id, role: 'ai', type: 'action' }), () => setPending(id)); }}>Refresh my session</button>
              <button type="button" className="vj-choice" onClick={startHandoff}>Hand over to support</button>
            </div>
          ) : null;
          break;
        }
        body = (
          <>
            <p className="vj-q">{e.text}</p>
            {live && (
              <div className="vj-choices" role="radiogroup" aria-label={e.text}>
                {e.options.map((o, i) => (
                  <button key={o.value} type="button" role="radio" aria-checked={false} className="vj-choice" style={{ animationDelay: `${i * 40}ms` }} onClick={() => answer(e.key, o.value)}>{o.label}</button>
                ))}
              </div>
            )}
          </>
        );
        break;
      case 'action':
        body = <ActionProposal live={live} onConfirm={confirm} onDecline={decline} stage={stage} />;
        break;
      case 'run':
        body = <RunSteps steps={fix} now={now} />;
        break;
      case 'verify':
        body = (
          <>
            <p>Your VPN connection is responding. Can you access your company resources now?</p>
            {live && (
              <div className="vj-choices" role="group" aria-label="Is it working?">
                <button type="button" className="vj-choice" onClick={() => verify(true)}><Glyph.check className="vj-choice-ico" />Yes, it’s working.</button>
                <button type="button" className="vj-choice" onClick={() => verify(false)}>Still not working.</button>
              </div>
            )}
          </>
        );
        break;
      case 'resolved':
        body = (
          <div className="vj-summary">
            <p className="vj-summary-title"><span className="vj-ok" aria-hidden><Glyph.check /></span>You’re back online</p>
            <dl>
              <div><dt>Problem</dt><dd>VPN showed “authentication failed”</dd></div>
              <div><dt>Likely cause</dt><dd>Your session was invalidated by this morning’s gateway policy change</dd></div>
              <div><dt>What I did</dt><dd>Refreshed your VPN sign-in session. No password or settings changed.</dd></div>
              <div><dt>Confirmed by</dt><dd>You, {clock(resolvedAt ?? Date.now()).slice(0, 5)}</dd></div>
              <div><dt>Time to fix</dt><dd>About {minutes} min</dd></div>
            </dl>
            <p className="vj-muted">I’ve linked this to the 8 related reports so the network team can confirm the root cause. Request R-2041 is closed.</p>
            <button type="button" className="vj-link" onClick={onExit}>Start a new request</button>
          </div>
        );
        break;
      case 'handoff':
        body = <HandoffPacket live={live} sent={stage === 'handedoff'} name={name} ask={ask} answers={answers} fixTried={fix.length > 0} note={handoffNote} onNote={setHandoffNote} onSend={sendHandoff} />;
        break;
    }
    if (!body) return null;
    return (
      <div key={e.id} className="vj-ai">
        <div className="vj-ai-body">{body}</div>
      </div>
    );
  };

  return (
    <div className="vj" data-panel={panel}>
      <section className="vj-convo" aria-label="Conversation with Illuminaite">
        {panel === 'closed' && (
        <div className="vj-convo-head">
          {(
            <button type="button" className="vj-activity-btn" onClick={() => setPanel('open')} aria-expanded={false} aria-controls="vj-panel">
              Activity <span className="vj-count">{doneTasks}/{tasks.length}</span>
            </button>
          )}
        </div>
        )}

        <div className="vj-log" role="log" aria-live="polite" aria-relevant="additions">
          {entries.map(renderEntry)}
          {thinking && (
            <div className="vj-ai vj-thinking" role="status">
              <span className="vj-orbit" aria-hidden />
              <span className="vj-think" key={thinking} data-text={thinking}>{thinking}</span>
            </div>
          )}
          <div ref={end} className="vj-end" />
        </div>

        <form className="ah-ask vj-composer" onSubmit={submitNote} data-filled={note.trim() ? true : undefined}>
          <label htmlFor="vj-input" className="ah-sr">Reply or add detail</label>
          <textarea id="vj-input" rows={1} value={note} placeholder="Reply or add detail…" onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitNote(e); } }} />
          <div className="ah-ask-tools">
            <button type="button" className="ah-tool" aria-label="Attach a screenshot"><Glyph.paperclip /></button>
            <button type="submit" className="ah-send" aria-label="Send"><Glyph.arrowUp /></button>
          </div>
        </form>
      </section>

      {panel !== 'hidden' && (
        <aside id="vj-panel" className="vj-panel" aria-label="Activity" hidden={!panelOpen}>
          <div className="vj-panel-head">
            <div>
              <p className="vj-eyebrow">Activity</p>
              <p className="vj-stage" data-stage={stage}>{STAGE_LABEL[stage]}</p>
            </div>
            <button type="button" className="as-mini" aria-label="Collapse activity panel" aria-expanded={panelOpen} onClick={() => setPanel('closed')}><Glyph.close /></button>
          </div>

          {(stage === 'resolved' || stage === 'handedoff' || stage === 'verifying' || stage === 'handoff') && (
            <>
                            <p className="vj-outcome" data-stage={stage}>
                {stage === 'resolved' ? 'Confirmed working by you. Closed.'
                  : stage === 'handedoff' ? 'Open with Network support. Not resolved yet.'
                    : stage === 'handoff' ? 'Not resolved. Handoff ready to send.'
                      : 'Waiting for you to confirm it works.'}
              </p>
            </>
          )}
          <h3 className="vj-h3">Investigation</h3>
          <Timeline tasks={tasks} now={now} />

          {findings > 0 && (
            <>
              <h3 className="vj-h3">Findings</h3>
              <ul className="vj-findings">
                {FINDINGS.slice(0, findings).map((f, i) => (
                  <li key={f} data-unconfirmed={i === 3 || undefined}>{f}</li>
                ))}
              </ul>
            </>
          )}

          {fix.length > 0 && (
            <>
              <h3 className="vj-h3">Fix</h3>
              <Timeline tasks={fix} now={now} />
            </>
          )}

          <p className="vj-sim">Simulated data for this concept.</p>
        </aside>
      )}
    </div>
  );
}

function Timeline({ tasks, now }: { tasks: Task[]; now: number }) {
  return (
    <ol className="vj-timeline">
      {tasks.map((t) => (
        <li key={t.id} data-status={t.status} data-tone={t.tone}>
          <span className="vj-node" aria-hidden>{t.status === 'done' ? <Glyph.check /> : null}</span>
          <div className="vj-tl-body">
            <p className="vj-tl-label">
              {t.label}
              <span className="vj-tl-time">
                {t.status === 'running' && t.startedAt ? `${((now - t.startedAt) / 1000).toFixed(1)}s`
                  : t.status === 'done' && t.ms ? `${(t.ms / 1000).toFixed(1)}s` : t.status === 'queued' ? 'Queued' : ''}
              </span>
            </p>
            {t.status === 'done' && t.detail && <p className="vj-tl-detail">{t.detail}</p>}
            {t.status === 'running' && <span className="vj-bar" aria-hidden><span /></span>}
            <span className="ah-sr">{t.status === 'done' ? 'done' : t.status === 'running' ? 'in progress' : 'queued'}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function RunSteps({ steps, now }: { steps: Task[]; now: number }) {
  return (
    <div className="vj-run">
      <p className="vj-run-title">Refreshing your VPN session</p>
      <ol className="vj-steps">
        {steps.map((s, i) => (
          <li key={s.id} data-status={s.status}>
            <span className="vj-step-n" aria-hidden>{s.status === 'done' ? <Glyph.check /> : i + 1}</span>
            <span>{s.label}{s.status === 'running' && s.startedAt ? <span className="vj-tl-time"> {((now - s.startedAt) / 1000).toFixed(1)}s</span> : null}</span>
            <span className="ah-sr">{s.status}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ActionProposal({ live, onConfirm, onDecline, stage }: { live: boolean; onConfirm: () => void; onDecline: () => void; stage: Stage }) {
  const state = live ? 'live' : stage === 'declined' || stage === 'handoff' || stage === 'handedoff' ? 'skipped' : 'approved';
  return (
    <div className="vj-action" data-state={state}>
      <div className="vj-action-head">
        <span className="vj-action-ico"><DuoIcon.wifi size={24} /></span>
        <div>
          <p className="vj-action-title">Refresh VPN session</p>
          <p className="vj-action-sub">Ends your current VPN sign-in and starts a fresh one.</p>
        </div>
        {state === 'approved' && <span className="vj-badge">Approved by you</span>}
      </div>
      <ul className="vj-traits">
        <li><span data-k="low" />Low impact</li>
        <li><span data-k="rev" />Reversible</li>
        <li><span data-k="disc" />Brief disconnection possible</li>
        <li><span data-k="safe" />No password or configuration changes</li>
      </ul>
      {live && (
        <div className="vj-action-btns">
          <button type="button" className="ah-primary" onClick={onConfirm}>Refresh my session</button>
          <button type="button" className="ah-secondary" onClick={onDecline}>Not now</button>
        </div>
      )}
    </div>
  );
}

function HandoffPacket({ live, sent, name, ask, answers, fixTried, note, onNote, onSend }: {
  live: boolean; sent: boolean; name: string; ask: string; answers: Answers; fixTried: boolean; note: string; onNote: (v: string) => void; onSend: () => void;
}) {
  return (
    <div className="vj-handoff" data-sent={sent || undefined}>
      <div className="vj-handoff-head">
        <span className="vj-action-ico"><DuoIcon.people size={24} /></span>
        <div>
          <p className="vj-action-title">Handoff to Network support</p>
          <p className="vj-action-sub">Request R-2041 · Priority: high, {name} can’t reach work systems</p>
        </div>
        <span className="vj-badge" data-tone={sent ? 'ok' : 'open'}>{sent ? 'Sent' : 'Open'}</span>
      </div>
      <dl>
        <div><dt>Reported</dt><dd>“{ask}”</dd></div>
        <div><dt>Details</dt><dd>{labelOf('where', answers.where)} · started {labelOf('when', answers.when).toLowerCase()} · other services: {labelOf('others', answers.others).toLowerCase()}</dd></div>
        <div><dt>Investigation</dt><dd>Network fine. Token rejected 3 times since 08:52. 8 of 12 VPN reports today look related. Gateway sign-in policy changed at 07:40. Root cause not confirmed.</dd></div>
        <div><dt>Tried</dt><dd>{fixTried ? 'Session refresh, approved by employee. Reconnected to LON-2, but company resources still unreachable.' : 'Nothing yet. Employee chose not to refresh the session.'}</dd></div>
        <div><dt>Suggested next step</dt><dd>Check the 07:40 policy change against this user’s group.</dd></div>
      </dl>
      {live && (
        <>
          <label className="vj-note">
            <span>Add a note for the team (optional)</span>
            <textarea rows={2} value={note} onChange={(e) => onNote(e.target.value)} placeholder="Anything else they should know?" />
          </label>
          <div className="vj-action-btns">
            <button type="button" className="ah-primary" onClick={onSend}>Send to support</button>
          </div>
        </>
      )}
      {sent && note.trim() && <p className="vj-muted">Your note: “{note.trim()}”</p>}
    </div>
  );
}

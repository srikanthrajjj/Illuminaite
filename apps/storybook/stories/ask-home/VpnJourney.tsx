import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Glyph, LineIcon } from './icons';
import { ThinkingIndicator } from '@illuminaite/ai';
import { HandoffCard } from './HandoffCard';
import { VPN, type Answers, type Playbook, type TaskDef } from './playbooks';

/*
 * Support journey engine (simulated), driven by a Playbook (VPN, device, access, general). One question at a time, investigation in a side panel,
 * a fix that only runs after the employee confirms, then verification by the employee.
 * Nothing here talks to real infrastructure; every value is illustrative.
 *
 * Component seams for later: ChoiceRow, ActivityPanel (Timeline + Findings), ActionProposal,
 * RunSteps, ResolutionSummary, HandoffPacket.
 */

type TaskStatus = 'queued' | 'running' | 'done';
interface Task extends TaskDef { status: TaskStatus; startedAt?: number; ms?: number }

type Entry =
  | { id: string; role: 'me'; text: string }
  | { id: string; role: 'ai'; type: 'text'; text: ReactNode }
  | { id: string; role: 'ai'; type: 'q'; key: string; text: string; options: { value: string; label: string }[] }
  | { id: string; role: 'ai'; type: 'action' }
  | { id: string; role: 'ai'; type: 'run' }
  | { id: string; role: 'ai'; type: 'verify' }
  | { id: string; role: 'ai'; type: 'resolved' }
  | { id: string; role: 'ai'; type: 'handoff' }
  | { id: string; role: 'ai'; type: 'chip' };

type Stage = 'asking' | 'investigating' | 'awaiting' | 'declined' | 'fixing' | 'verifying' | 'resolved' | 'handoff' | 'handedoff';

const stageLabel = (pb: Playbook, s: Stage) => ({
  asking: 'Gathering details', investigating: 'Investigating', awaiting: 'Waiting for your OK', declined: 'Paused, nothing changed',
  fixing: pb.fixingLabel, verifying: 'Waiting for you to confirm', resolved: 'Resolved', handoff: 'Preparing handoff', handedoff: `With ${pb.team}`,
} as Record<Stage, string>)[s];

const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
let uid = 0;
const nid = () => `e${++uid}`;

export interface VpnJourneyProps { ask: string; playbook?: Playbook; onExit: () => void; onOutcome?: (o: 'resolved' | 'handedoff', transcript: { from: 'you' | 'ai'; text: string }[]) => void; onOpenRequests?: () => void;
  /** The assistant panel is open: the activity panel steps aside so only one panel docks. */
  assistOpen?: boolean;
  /** Called when the activity panel opens, so the page can close the assistant. */
  onPanelOpen?: () => void }

export function VpnJourney({ ask, playbook: pb = VPN, onExit, onOutcome, onOpenRequests, assistOpen, onPanelOpen }: VpnJourneyProps) {
  const labelOf = (key: string, v?: string) => pb.questions.find((q) => q.key === key)?.options.find((o) => o.value === v)?.label ?? v ?? '';
  const routeOnly = pb.fix.length === 0;
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: nid(), role: 'me', text: ask }]);
  const [pending, setPending] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [stage, setStage] = useState<Stage>('asking');
  const [thinking, setThinking] = useState<string | null>('Reading your message');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [fix, setFix] = useState<Task[]>([]);
  const [findings, setFindings] = useState(0);
  const [panel, setPanel] = useState<'hidden' | 'open' | 'closed'>('hidden');
  // Dock like the assistant: the page makes room instead of being covered.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shell = root.current?.closest<HTMLElement>('.ah');
    if (!shell) return;
    if (panel === 'open') { shell.setAttribute('data-vj-docked', ''); onPanelOpen?.(); } else shell.removeAttribute('data-vj-docked');
  }, [panel]);
  useEffect(() => () => root.current?.closest<HTMLElement>('.ah')?.removeAttribute('data-vj-docked'), []);
  useEffect(() => { if (assistOpen) setPanel((p) => (p === 'open' ? 'closed' : p)); }, [assistOpen]);
  const [note, setNote] = useState('');
  const [approved, setApproved] = useState(false);
  const [handoffNote, setHandoffNote] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const [startedAt] = useState(() => Date.now());
  const [resolvedAt, setResolvedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const timers = useRef<number[]>([]);
  const entriesRef = useRef<Entry[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, reduce ? Math.min(ms, 250) : ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => { entriesRef.current = entries; }, [entries]);
  /** Plain-text transcript for the request record (what support sees). */
  type Line = { from: 'you' | 'ai'; text: string };
  const transcript = (): Line[] => entriesRef.current.flatMap((e): Line[] => e.role === 'me' ? [{ from: 'you' as const, text: e.text }]
    : e.type === 'q' && e.text ? [{ from: 'ai' as const, text: e.text }]
    : e.type === 'text' && typeof e.text === 'string' ? [{ from: 'ai' as const, text: e.text }]
    : e.type === 'verify' ? [{ from: 'ai' as const, text: pb.verify.question }] : []);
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
    const q = pb.questions[i]!;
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

  const answer = (key: string, value: string, text?: string) => {
    setPending(null);
    const next: Answers = { ...answers, [key]: value };
    setAnswers(next);
    push({ id: nid(), role: 'me', text: text ?? labelOf(key, value) });
    const idx = pb.questions.findIndex((q) => q.key === key);
    if (idx < pb.questions.length - 1) ask_(idx + 1);
    else investigate(next);
  };

  const runTasks = (defs: TaskDef[], durations: number[], set: typeof setTasks, onEach: (i: number) => void, done: () => void) => {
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
    say(700, () => ({ id: nid(), role: 'ai', type: 'text', text: pb.investigateIntro }), (() => {
      setPanel('open');
      runTasks(pb.tasks(a), pb.taskMs, setTasks, (i) => setFindings(pb.findingAt[i] ?? 0), () => explain(a));
    }), 'Planning the checks');
  };

  const explain = (a: Answers) => {
    push({ id: nid(), role: 'ai', type: 'chip' });
    later(900, () => setPanel((p) => (p === 'open' ? 'closed' : p)));
    say(900, () => ({ id: nid(), role: 'ai', type: 'text', text: pb.explain(a) }), () => suggest(), 'Connecting the findings');
  };

  const suggest = (ms = 1100) => {
    const id = nid();
    say(ms, () => [
      { id: nid(), role: 'ai', type: 'text', text: pb.suggestIntro },
      { id, role: 'ai', type: 'action' },
    ], () => { setStage('awaiting'); setPending(id); }, 'Finding the safest fix');
  };

  const decline = () => {
    setPending(null); setStage('declined');
    push({ id: nid(), role: 'me', text: 'Not now' });
    const id = nid();
    say(600, () => [
      { id: nid(), role: 'ai', type: 'text', text: pb.declineText },
      { id, role: 'ai', type: 'q', key: '_next', text: '', options: [] },
    ], () => setPending(id), 'Pausing, nothing changed');
  };

  const confirm = () => {
    setPending(null); setApproved(true);
    push({ id: nid(), role: 'me', text: pb.action.confirm });
    if (routeOnly) { // the action is the handoff: draft it for the employee to send
      setStage('handoff');
      const h = nid();
      say(700, () => ({ id: h, role: 'ai', type: 'handoff' }), () => setPending(h), pb.fixingLabel);
      return;
    }
    setStage('fixing');
    const id = nid();
    say(500, () => ({ id, role: 'ai', type: 'run' }), () => {
      runTasks(pb.fix, pb.fixMs, setFix, () => {}, () => {
        const v = nid();
        setStage('verifying');
        say(500, () => ({ id: v, role: 'ai', type: 'verify' }), () => setPending(v), pb.verify.thinking);
      });
    });
  };

  const verify = (ok: boolean) => {
    setPending(null);
    push({ id: nid(), role: 'me', text: ok ? pb.verify.yes : pb.verify.no });
    if (ok) {
      setResolvedAt(Date.now());
      say(700, () => ({ id: nid(), role: 'ai', type: 'resolved' }), () => { setStage('resolved'); onOutcome?.('resolved', transcript()); }, 'Writing up what happened');
    } else {
      const h = nid();
      setStage('handoff');
      say(900, () => [
        { id: nid(), role: 'ai', type: 'text', text: `Sorry it’s still not working. I’ve prepared a handoff to ${pb.team} with our whole conversation and everything I found, so you won’t have to explain it again.` },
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
    setPending(null); setStage('handedoff'); onOutcome?.('handedoff', [...transcript(), { from: 'you' as const, text: `Send to ${pb.team}` }]);
    push({ id: nid(), role: 'me', text: handoffNote.trim() ? `Send to ${pb.team}: “${handoffNote.trim()}”` : `Send to ${pb.team}` });
    say(700, () => ({ id: nid(), role: 'ai', type: 'text', text: <p>Sent. Request <b>{pb.ref}</b> stays open until {pb.team} confirms it’s done. You’ll get updates here and by email.</p> }), undefined, `Sending to ${pb.team}`);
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
      case 'chip':
        return (
          <div key={e.id} className="vj-ai">
            <button type="button" className="vj-chip" aria-expanded={panelOpen} aria-controls="vj-panel" onClick={() => setPanel(panelOpen ? 'closed' : 'open')}>
              <Glyph.check className="vj-chip-ico" />
              <span>Checked {tasks.length} things{findings ? ` · ${findings} ${findings === 1 ? 'finding' : 'findings'}` : ''}</span>
              <span className="vj-chip-act">{panelOpen ? 'Hide' : 'View activity'}</span>
            </button>
          </div>
        );
      case 'text': body = typeof e.text === 'string' ? <p>{e.text}</p> : e.text; break;
      case 'q':
        if (!e.text) { // post-decline choice
          body = live ? (
            <div className="vj-choices" role="group" aria-label="What next">
              <button type="button" className="vj-choice" onClick={() => { setPending(null); setStage('awaiting'); const id = nid(); push({ id: nid(), role: 'me', text: 'Let’s do it' }); say(400, () => ({ id, role: 'ai', type: 'action' }), () => setPending(id)); }}>{pb.action.confirm}</button>
              {!routeOnly && <button type="button" className="vj-choice" onClick={startHandoff}>Hand over to support</button>}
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
        body = <ActionProposal action={pb.action} live={live} approved={approved} onConfirm={confirm} onDecline={decline} />;
        break;
      case 'run':
        body = <RunSteps title={pb.fixTitle} steps={fix} now={now} />;
        break;
      case 'verify':
        body = (
          <>
            <p>{pb.verify.question}</p>
            {live && (
              <div className="vj-choices" role="group" aria-label="Is it working?">
                <button type="button" className="vj-choice" onClick={() => verify(true)}><Glyph.check className="vj-choice-ico" />{pb.verify.yes}</button>
                <button type="button" className="vj-choice" onClick={() => verify(false)}>{pb.verify.no}</button>
              </div>
            )}
          </>
        );
        break;
      case 'resolved':
        body = (
          <div className="vj-summary">
            <p className="vj-summary-title"><span className="vj-ok" aria-hidden><Glyph.check /></span>{pb.resolved.title}</p>
            <dl>
              {pb.resolved.rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              <div><dt>Confirmed by</dt><dd>You, {clock(resolvedAt ?? Date.now()).slice(0, 5)}</dd></div>
              <div><dt>Time to fix</dt><dd>About {minutes} min</dd></div>
            </dl>
            <p className="vj-muted">{pb.resolved.note}</p>
            <button type="button" className="vj-link" onClick={onExit}>Start a new request</button>
          </div>
        );
        break;
      case 'handoff':
        body = (
          <HandoffCard
            data={pb.handoff(answers, ask, fix.length > 0)}
            state={stage === 'handedoff' ? 'sent' : 'draft'}
            note={handoffNote} onNote={setHandoffNote} onSend={live ? sendHandoff : undefined}
            extras={extras} onAddDetail={(t) => setExtras((x) => [...x, t])} onTrack={onOpenRequests}
          />
        );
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
    <div className="vj" ref={root} data-panel={panel}>
      <section className="vj-convo" aria-label="Conversation with Illuminaite">
        {panel === 'closed' && doneTasks < tasks.length && (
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
            <div className="vj-ai vj-thinking">
              <ThinkingIndicator words={[thinking]} />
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
              <p className="vj-stage" data-stage={stage}>{stageLabel(pb, stage)}</p>
            </div>
            <button type="button" className="as-mini" aria-label="Close activity panel" title="Close (you can reopen it from the conversation)" aria-expanded={panelOpen} onClick={() => setPanel('closed')}><Glyph.close /></button>
          </div>

          {(stage === 'resolved' || stage === 'handedoff' || stage === 'verifying' || stage === 'handoff') && (
            <>
                            <p className="vj-outcome" data-stage={stage}>
                {stage === 'resolved' ? 'Confirmed working by you. Closed.'
                  : stage === 'handedoff' ? `Open with ${pb.team}. Not resolved yet.`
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
                {pb.findings.slice(0, findings).map((f) => (
                  <li key={f} data-unconfirmed={/not yet confirmed/i.test(f) || undefined}>{f}</li>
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

function RunSteps({ title, steps, now }: { title: string; steps: Task[]; now: number }) {
  return (
    <div className="vj-run">
      <p className="vj-run-title">{title}</p>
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

function ActionProposal({ action, live, approved, onConfirm, onDecline }: { action: Playbook['action']; live: boolean; approved: boolean; onConfirm: () => void; onDecline: () => void }) {
  const state = live ? 'live' : approved ? 'approved' : 'skipped';
  const Ico = LineIcon(action.icon);
  return (
    <div className="vj-action" data-state={state}>
      <div className="vj-action-head">
        <span className="vj-action-ico"><Ico size={20} /></span>
        <div>
          <p className="vj-action-title">{action.title}</p>
          <p className="vj-action-sub">{action.sub}</p>
        </div>
        {state === 'approved' && <span className="vj-badge">Approved by you</span>}
      </div>
      <ul className="vj-traits">
        {action.traits.map((t) => <li key={t.label}><span data-tone={t.tone} />{t.label}</li>)}
      </ul>
      {live && (
        <div className="vj-action-btns">
          <button type="button" className="ah-primary" onClick={onConfirm}>{action.confirm}</button>
          <button type="button" className="ah-secondary" onClick={onDecline}>Not now</button>
        </div>
      )}
    </div>
  );
}

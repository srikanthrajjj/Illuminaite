import type { Meta, StoryObj } from '@storybook/react-vite';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ThemeProvider } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import './workspace.css';

/*
 * Mitra workspace: a different take on "chat".
 * Each request becomes a run: the ask is the title, the plan is visible and live,
 * the answer is a short brief with record chips and citations, and any change to
 * ServiceNow arrives as an editable action that a person approves from the dock.
 * Everything here is scripted so the experience can be reviewed without a backend.
 */

/* ---------- icons (Lucide-style) ---------- */
const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
const Ico = {
  home: svg(<><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /></>),
  runs: svg(<><path d="M4 6h16M4 12h10M4 18h7" /></>),
  inbox: svg(<><path d="M3 13h5l2 3h4l2-3h5" /><path d="M5 5h14l2 8v6H3v-6z" /></>),
  gear: svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>),
  up: svg(<path d="M12 19V5M5 12l7-7 7 7" />),
  check: svg(<path d="M20 6 9 17l-5-5" />),
  x: svg(<path d="M18 6 6 18M6 6l12 12" />),
  shield: svg(<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />),
  lock: svg(<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>),
  ext: svg(<><path d="M14 4h6v6" /><path d="M20 4 10 14" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></>),
};

/* ---------- script ---------- */
type StepState = 'queued' | 'run' | 'done';
interface Step { id: string; label: string; detail: string; state: StepState; ms?: number }
const PLAN: Omit<Step, 'state'>[] = [
  { id: 'metrics', label: 'Read checkout error metrics', detail: 'monitoring · eu-west · last 2 h' },
  { id: 'search', label: 'Look for an existing incident', detail: 'incident · state=open · ci=payments-gw-euw' },
  { id: 'changes', label: 'Check recent changes', detail: 'change_request · since 1 Dec' },
  { id: 'draft', label: 'Prepare an incident for review', detail: 'incident · draft · not saved' },
];
const RECORDS = [
  { after: 'metrics', name: 'Checkout errors · EU-West', type: 'Monitoring' },
  { after: 'search', name: 'No open incident found', type: 'Incident' },
  { after: 'changes', name: 'CHG0031877', type: 'Change' },
];
const BRIEF: (string | { e: string } | { c: number })[] = [
  'Checkout errors in EU-West rose from 0.2% to 11% at 09:08 on ', { e: 'payments-gw-euw' }, { c: 1 },
  '. There is no open incident for it yet', { c: 2 },
  '. The timing matches certificate rotation ', { e: 'CHG0031877' }, { c: 3 },
  ' on 1 December, but I can’t see the gateway logs, so treat the cause as likely, not confirmed. I’ve prepared an incident for Payments SRE below.',
];
const SOURCES = ['Checkout errors · Monitoring', 'Incident search · 0 open', 'CHG0031877 · Change'];
const EXEC = ['Approved by you', 'Create incident', 'Page Payments SRE on-call', 'Link CHG0031877'];
const SLASH = [
  { cmd: '/incident', text: 'Open an incident from what you describe' },
  { cmd: '/change', text: 'Draft a change request' },
  { cmd: '/summarise', text: 'Summarise records or a queue' },
  { cmd: '/status', text: 'Write a stakeholder update' },
];
const STARTERS = [
  { title: 'Checkout is failing in EU-West', sub: 'Investigate and open an incident' },
  { title: 'Summarise P1s from the last 24 hours', sub: 'Across all assignment groups' },
  { title: 'What changed on payments-gw since Friday?', sub: 'Changes, deployments and config' },
  { title: 'Draft a status update for Payments', sub: 'For leadership, plain language' },
];

type Phase = 'empty' | 'planning' | 'writing' | 'proposed' | 'executing' | 'done' | 'discarded';
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

function useTimers() {
  const t = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return useCallback((ms: number, fn: () => void) => { t.current.push(setTimeout(fn, ms)); }, []);
}

/* ---------- pieces ---------- */
function Brief({ words }: { words: number }) {
  let count = 0;
  const out: ReactNode[] = [];
  BRIEF.forEach((part, i) => {
    if (typeof part === 'string') {
      const ws = part.match(/\S+\s*|\s+/g) ?? [];
      ws.forEach((w, j) => { if (count++ < words) out.push(<span key={`${i}-${j}`} className="w">{w}</span>); });
    } else if ('e' in part) {
      if (count++ < words) out.push(<span key={i} className="ws-entity w">{part.e}</span>);
    } else if (count++ < words) out.push(<span key={i} className="ws-cite w">{part.c}</span>);
  });
  return <p className="ws-brief">{out}</p>;
}
const BRIEF_LEN = BRIEF.reduce<number>((n, p) => n + (typeof p === 'string' ? (p.match(/\S+\s*|\s+/g) ?? []).length : 1), 0);

/* ---------- workspace ---------- */
function Workspace() {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const [phase, setPhase] = useState<Phase>('empty');
  const [ask, setAsk] = useState('');
  const [askedAt, setAskedAt] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [words, setWords] = useState(0);
  const [prio, setPrio] = useState('P2');
  const [group, setGroup] = useState<string | null>(null);
  const [exec, setExec] = useState<StepState[]>([]);
  const [records, setRecords] = useState<typeof RECORDS>([]);
  const [log, setLog] = useState<{ t: string; s: string }[]>([{ t: '09:12', s: 'Session started in Payments workspace' }]);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [chips, setChips] = useState(['Payments', 'EU-West', 'Production']);
  const at = useTimers();
  const feed = useRef<HTMLDivElement>(null);
  const addLog = (s: string) => setLog((l) => [{ t: now(), s }, ...l]);

  useEffect(() => { const el = feed.current; if (el) el.scrollTop = el.scrollHeight; }, [steps, words, phase, exec]);

  const run = (q: string) => {
    setAsk(q); setAskedAt(now()); setPhase('planning'); setWords(0); setGroup(null); setPrio('P2'); setExec([]); setRecords([]);
    setSteps(PLAN.map((p) => ({ ...p, state: 'queued' })));
    addLog(`You asked: ${q}`);
    const dur = [900, 1000, 900, 800];
    let t = 250;
    PLAN.forEach((p, i) => {
      at(t, () => setSteps((s) => s.map((x) => (x.id === p.id ? { ...x, state: 'run' } : x))));
      t += dur[i]!;
      const took = dur[i]!;
      at(t, () => {
        setSteps((s) => s.map((x) => (x.id === p.id ? { ...x, state: 'done', ms: took } : x)));
        const rec = RECORDS.find((r) => r.after === p.id);
        if (rec) setRecords((r) => [...r, rec]);
      });
    });
    at(t + 200, () => setPhase('writing'));
    for (let w = 1; w <= BRIEF_LEN; w++) at(t + 200 + w * 38, () => setWords(w));
    at(t + 400 + BRIEF_LEN * 38, () => { setPhase('proposed'); addLog('Mitra prepared an incident for approval'); });
  };

  const approve = () => {
    if (!group) return;
    setPhase('executing'); addLog(`You approved: create incident (${prio}, ${group})`);
    setExec(['done', 'run', 'queued', 'queued']);
    at(900, () => setExec(['done', 'done', 'run', 'queued']));
    at(1800, () => setExec(['done', 'done', 'done', 'run']));
    at(2500, () => { setExec(['done', 'done', 'done', 'done']); setPhase('done'); addLog('Created INC0012345 and paged on-call'); });
  };
  const discard = () => { setPhase('discarded'); addLog('You discarded the proposed incident'); };

  const submit = (q = text) => {
    const v = q.trim();
    if (!v || phase === 'planning' || phase === 'writing' || phase === 'executing') return;
    setText(''); setMenu(false); run(v);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') setMenu(false);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (menu) { setText(`${SLASH[0]!.cmd} `); setMenu(false); return; }
      submit();
    }
  };

  const busy = phase === 'planning' || phase === 'writing' || phase === 'executing';
  const showAction = phase === 'proposed' || phase === 'executing' || phase === 'done' || phase === 'discarded';
  const doneSteps = steps.filter((s) => s.state === 'done').length;

  return (
    <ThemeProvider mode={mode} seed="#39FF88" radius={6} className="ws">
      {/* Rail */}
      <nav className="ws-rail" aria-label="Main">
        <AgentMark size="md" label="Mitra" state={busy ? 'working' : 'idle'} />
        <button type="button" className="ws-rail-btn" aria-label="Home">{Ico.home}</button>
        <button type="button" className="ws-rail-btn" aria-label="Runs" aria-current="page">{Ico.runs}</button>
        <button type="button" className="ws-rail-btn" aria-label="Approvals">{Ico.inbox}</button>
        <span className="ws-rail-spacer" />
        <button type="button" className="ws-rail-btn" aria-label="Settings">{Ico.gear}</button>
        <span className="ws-avatar" aria-label="You">SR</span>
      </nav>

      {/* Top bar */}
      <header className="ws-top">
        <div className="ws-crumb"><span className="ws-muted">Payments</span><span className="ws-muted">/</span><b>{ask ? ask : 'New run'}</b></div>
        <span className="ws-env">ServiceNow · production</span>
        <span className="ws-grow" />
        <div className="ws-seg" role="group" aria-label="Mode">
          {(['dark', 'light'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>{m === 'dark' ? 'Dark' : 'Light'}</button>
          ))}
        </div>
      </header>

      {/* Main */}
      <main className="ws-main">
        <div className="ws-feed" ref={feed}>
          <div className="ws-col">
            {phase === 'empty' ? (
              <section className="ws-hello">
                <span className="ws-kicker"><AgentMark size="sm" /> Mitra · Payments workspace</span>
                <h1>What needs attention?</h1>
                <p>Describe a problem or a task. Mitra investigates, shows its plan as it works, and asks before it changes anything in ServiceNow.</p>
                <div className="ws-starters">
                  {STARTERS.map((s) => (
                    <button key={s.title} type="button" className="ws-starter" onClick={() => submit(s.title)}>
                      <b>{s.title}</b><span>{s.sub}</span>
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <article className="ws-run" aria-busy={busy}>
                <div className="ws-ask">
                  <div className="ws-ask-meta"><span className="ws-avatar">SR</span>You · {askedAt}</div>
                  <h2>{ask}</h2>
                </div>

                <section className="ws-block" aria-label="Plan">
                  <div className="ws-block-head">
                    <AgentMark size="sm" state={phase === 'planning' ? 'working' : 'idle'} />
                    <b>Plan</b>
                    <span>{doneSteps} of {steps.length} done</span>
                  </div>
                  <ol className="ws-plan">
                    {steps.map((s) => (
                      <li key={s.id} className="ws-step" data-s={s.state}>
                        <span><span className="ws-step-label">{s.label}</span><span className="ws-step-detail">{s.detail}</span></span>
                        <span className="ws-mono ws-muted">{s.state === 'done' ? `${(s.ms! / 1000).toFixed(1)}s` : s.state === 'run' ? 'running' : ''}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {words > 0 && (
                  <section className="ws-block" aria-label="Brief" aria-live="polite" aria-busy={phase === 'writing'}>
                    <div className="ws-block-head"><b>Brief</b><span>Summary of what Mitra found</span></div>
                    <Brief words={words} />
                    {phase !== 'writing' && (
                      <div className="ws-sources">{SOURCES.map((s, i) => <span key={s} className="ws-source" style={{ animationDelay: `${i * 60}ms` }}><b>{i + 1}</b>{s}</span>)}</div>
                    )}
                  </section>
                )}

                {showAction && (
                  <section className="ws-action" data-state={phase === 'done' ? 'done' : undefined} aria-label="Proposed action">
                    <div className="ws-action-head">
                      <h3>Create incident</h3>
                      {phase === 'proposed' && <span className="ws-badge" data-tone="warning">Needs your approval</span>}
                      {phase === 'executing' && <span className="ws-badge" data-tone="accent">Running</span>}
                      {phase === 'done' && <span className="ws-badge" data-tone="success">Created</span>}
                      {phase === 'discarded' && <span className="ws-badge" data-tone="neutral">Discarded</span>}
                      <span className="ws-grow" />
                      <span className="ws-muted" style={{ fontSize: 12, display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 14, height: 14, display: 'inline-flex' }}>{Ico.lock}</span>Runs with your permissions</span>
                    </div>
                    <div className="ws-why"><span style={{ width: 14, height: 14, flex: 'none', display: 'inline-flex', marginTop: 2 }}>{Ico.shield}</span>Proposed because checkout errors exceed 5% with no open incident.{phase === 'proposed' ? ' Nothing is saved until you approve.' : ''}</div>
                    <dl className="ws-fields" style={{ margin: 0 }}>
                      <dt>Short description</dt><dd data-ai>Checkout failures in EU-West after certificate rotation</dd>
                      <dt>Configuration item</dt><dd data-ai><span className="ws-mono">payments-gw-euw</span></dd>
                      <dt>Priority</dt>
                      <dd data-ai>
                        <span className="ws-prio" role="group" aria-label="Priority">
                          {['P1', 'P2', 'P3', 'P4'].map((p) => (
                            <button key={p} type="button" aria-pressed={prio === p} disabled={phase !== 'proposed'} onClick={() => setPrio(p)}>{p}</button>
                          ))}
                        </span>
                      </dd>
                      <dt>Assignment group</dt>
                      {group ? (
                        <dd>{group}</dd>
                      ) : (
                        <dd data-warn>
                          Required for {prio}
                          {phase === 'proposed' && <button type="button" className="ws-select" onClick={() => { setGroup('Payments SRE'); addLog('You set assignment group: Payments SRE'); }}>Use Payments SRE</button>}
                        </dd>
                      )}
                      <dt>Caller</dt><dd>You</dd>
                    </dl>
                    <div className="ws-action-foot">ServiceNow · incident table · 1 new record<span className="ws-grow" />{phase === 'proposed' ? 'Edit any field before approving' : phase === 'done' ? 'Saved INC0012345' : phase === 'discarded' ? 'Nothing was saved' : 'Saving'}</div>
                  </section>
                )}

                {(phase === 'executing' || phase === 'done') && (
                  <section className="ws-block" aria-label="Execution">
                    <div className="ws-block-head"><AgentMark size="sm" state={phase === 'executing' ? 'working' : 'idle'} /><b>Execution</b><span>Recorded in activity history</span></div>
                    <ul className="ws-exec">
                      {EXEC.map((e, i) => exec[i] && exec[i] !== 'queued' && (
                        <li key={e}>
                          <span className="ws-tick" data-run={exec[i] === 'run' || undefined}>{exec[i] === 'done' ? Ico.check : null}</span>
                          <span>{i === 1 && exec[i] === 'done' ? <>Created <span className="ws-mono">INC0012345</span></> : e}</span>
                          <span className="ws-mono ws-muted">{exec[i] === 'done' ? now() : 'running'}</span>
                        </li>
                      ))}
                    </ul>
                    {phase === 'done' && (
                      <div className="ws-result">
                        <span className="ws-tick">{Ico.check}</span>
                        <span><b className="ws-mono" style={{ fontWeight: 600 }}>INC0012345</b> created · {prio} · {group}</span>
                        <span className="ws-grow" />
                        <a className="ws-link" href="#inc" onClick={(e) => e.preventDefault()}>Open in ServiceNow</a>
                      </div>
                    )}
                  </section>
                )}
              </article>
            )}
          </div>
        </div>

        {/* Dock + composer */}
        <div className="ws-bottom">
          {phase === 'proposed' && (
            <div className="ws-dock" role="region" aria-label="Approval">
              <AgentMark size="md" />
              <div className="ws-dock-text">
                <b>Mitra wants to create an incident</b>
                <span>{prio} · {group ?? 'assignment group needed'} · payments-gw-euw</span>
              </div>
              <span className="ws-grow" />
              <button type="button" className="ws-btn" data-v="ghost" onClick={discard}>Discard</button>
              <button type="button" className="ws-btn" data-v="primary" aria-disabled={!group} style={!group ? { opacity: 0.45, cursor: 'not-allowed' } : undefined} onClick={approve}>
                Approve and create <span className="ws-kbd">⌘↵</span>
              </button>
            </div>
          )}
          <div className="ws-composer">
            {menu && (
              <div className="ws-menu" role="listbox" aria-label="Commands">
                <div className="ws-menu-h">Commands</div>
                {SLASH.map((s, i) => (
                  <button key={s.cmd} type="button" role="option" aria-selected={i === 0} data-active={i === 0 || undefined} onClick={() => { setText(`${s.cmd} `); setMenu(false); }}>
                    <b>{s.cmd}</b><span>{s.text}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="ws-ctx-chips" aria-label="Context">
              {chips.map((c) => (
                <span key={c} className="ws-chip">{c}<button type="button" aria-label={`Remove ${c}`} onClick={() => setChips((x) => x.filter((y) => y !== c))}><span style={{ width: 10, height: 10, display: 'inline-flex' }}>{Ico.x}</span></button></span>
              ))}
            </div>
            <div className="ws-input-row">
              <textarea
                className="ws-input" rows={1} value={text} aria-label="Ask Mitra"
                placeholder={phase === 'empty' ? 'Describe a problem, or type / for commands' : 'Ask a follow-up, or type / for commands'}
                onChange={(e) => { setText(e.target.value); setMenu(e.target.value === '/'); }}
                onKeyDown={onKey}
              />
              <button type="button" className="ws-send" aria-label="Send" aria-disabled={!text.trim() || busy} onClick={() => submit()}>{Ico.up}</button>
            </div>
            <div className="ws-hints"><span><span className="ws-kbd">↵</span> send</span><span><span className="ws-kbd">/</span> commands</span><span><span className="ws-kbd">@</span> records</span><span className="ws-grow" /><span>Mitra asks before changing anything</span></div>
          </div>
        </div>
      </main>

      {/* Context */}
      <aside className="ws-ctx" aria-label="Context">
        <section>
          <h2 className="ws-ctx-h">Scope</h2>
          <div className="ws-ctx-chips">{chips.map((c) => <span key={c} className="ws-chip" style={{ paddingRight: 8 }}>{c}</span>)}</div>
        </section>
        <section>
          <h2 className="ws-ctx-h">In use · {records.length}</h2>
          {records.length === 0 ? <p className="ws-muted" style={{ margin: 0, fontSize: 12.5 }}>Records Mitra reads appear here.</p> : (
            <ul>{records.map((r) => <li key={r.name} data-new><span>{r.name}</span><span className="ws-muted" style={{ fontSize: 12 }}>{r.type}</span></li>)}</ul>
          )}
        </section>
        <section>
          <h2 className="ws-ctx-h">Your permissions</h2>
          <div className="ws-perm" data-ok>{Ico.check}<span>Read incidents, changes and monitoring</span></div>
          <div className="ws-perm" data-ok>{Ico.check}<span>Create and update incidents</span></div>
          <div className="ws-perm" data-gate>{Ico.lock}<span>P1 and P2 incidents need your approval</span></div>
          <div className="ws-perm" data-gate>{Ico.lock}<span>Changes need CAB approval. Mitra can only draft them</span></div>
        </section>
        <section>
          <h2 className="ws-ctx-h">Activity</h2>
          <ul className="ws-log">{log.slice(0, 8).map((l, i) => <li key={`${l.t}-${i}`}><span className="ws-mono ws-muted">{l.t}</span><span>{l.s}</span></li>)}</ul>
        </section>
      </aside>
    </ThemeProvider>
  );
}

const meta: Meta = {
  title: 'Showcase/Mitra workspace',
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'A run-based agent experience. Pick a starter or type a request; Mitra shows its plan, writes a brief with sources, proposes an incident and waits for approval in the dock. Type / for commands.' } },
  },
};
export default meta;
export const Workspace_: StoryObj = { name: 'Mitra workspace', render: () => <Workspace /> };

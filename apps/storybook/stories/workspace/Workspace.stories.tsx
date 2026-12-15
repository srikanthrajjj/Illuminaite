import type { Meta, StoryObj } from '@storybook/react-vite';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  ThemeProvider, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem,
  SidebarTrigger, SidebarSearch, type SidebarItemStatus,
} from '@illuminaite/react';
import { Icons } from '../icons';
import '../sidebar-demo.css';
import { AgentMark } from '@illuminaite/ai';
import './workspace.css';

/*
 * Illuminaite workspace: a different take on "chat".
 * Each request becomes a run: the ask is the title, the plan is visible and live,
 * the answer is a short brief with record chips and citations, and any change to
 * The change arrives as an editable action that a person approves from the dock.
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

const Ico2 = {
  pause: svg(<><path d="M9 5v14M15 5v14" /></>),
  play: svg(<path d="M7 5v14l11-7z" />),
  skip: svg(<><path d="M5 12h14" /></>),
  restore: svg(<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>),
  alert: svg(<><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></>),
  user: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
  steer: svg(<><path d="M4 12h12" /><path d="m12 6 6 6-6 6" /></>),
};

/* ---------- script ---------- */
type StepState = 'queued' | 'run' | 'done' | 'skipped' | 'failed';
interface Step { id: string; label: string; detail: string; state: StepState; ms?: number; note?: string }
const PLAN: Omit<Step, 'state'>[] = [
  { id: 'metrics', label: 'Read checkout error metrics', detail: 'monitoring · eu-west · last 2 h' },
  { id: 'search', label: 'Look for an existing incident', detail: 'incident · state=open · ci=payments-gw-euw' },
  { id: 'logs', label: 'Read payment gateway logs', detail: 'gateway · errors · since 09:00' },
  { id: 'changes', label: 'Check recent changes', detail: 'change_request · since 1 Dec' },
  { id: 'draft', label: 'Prepare an incident for review', detail: 'incident · draft · not saved' },
];
const ALT_STEP: Omit<Step, 'state'> = { id: 'edge', label: 'Read CDN edge logs instead', detail: 'edge · tls handshake · eu-west' };
const DUR: Record<string, number> = { metrics: 900, search: 1000, logs: 1100, edge: 1000, changes: 900, draft: 800 };
const RECORDS: Record<string, { name: string; type: string }> = {
  metrics: { name: 'Checkout errors · EU-West', type: 'Monitoring' },
  search: { name: 'No open incident found', type: 'Incident' },
  edge: { name: 'TLS handshake failures', type: 'Edge logs' },
  changes: { name: 'CHG-877', type: 'Change' },
};
type Part = string | { e: string } | { c: number };
const briefFor = (edge: boolean): Part[] => [
  'Checkout errors in EU-West rose from 0.2% to 11% at 09:08 on ', { e: 'payments-gw-euw' }, { c: 1 },
  '. There is no open incident for it yet', { c: 2 }, '. ',
  ...(edge
    ? ['Edge logs show TLS handshake failures from 09:07', { c: 3 } as Part, ', right after certificate rotation ', { e: 'CHG-877' }, { c: 4 }, '. That makes the rotation the likely cause. I’ve prepared an incident for Payments SRE below.']
    : ['The timing matches certificate rotation ', { e: 'CHG-877' } as Part, { c: 3 }, ', but I couldn’t read the gateway logs, so treat the cause as possible, not confirmed. I’ve prepared an incident for Payments SRE below.']),
];
const sourcesFor = (edge: boolean) => ['Checkout errors · Monitoring', 'Incident search · 0 open', ...(edge ? ['TLS failures · Edge logs'] : []), 'CHG-877 · Change'];
const countParts = (parts: Part[]) => parts.reduce<number>((n, p) => n + (typeof p === 'string' ? (p.match(/\S+\s*|\s+/g) ?? []).length : 1), 0);

const PEOPLE = [
  { id: 'priya', name: 'Priya Nair', role: 'Payments SRE lead', initials: 'PN' },
  { id: 'cab', name: 'Change Advisory Board', role: 'Weekly · next Thursday', initials: 'CAB' },
  { id: 'mgr', name: 'Daniel Ortiz', role: 'Engineering manager', initials: 'DO' },
];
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
const HISTORY: { id: string; label: string; status?: SidebarItemStatus; statusLabel?: string; desc: string }[] = [
  { id: 'h1', label: 'Create change for TLS certificate renewal on payments-gw', status: 'attention', statusLabel: 'Waiting on CAB', desc: 'Waiting on CAB · Thursday' },
  { id: 'h2', label: 'Summarise P1s from the last 24 hours', status: 'success', statusLabel: 'Done', desc: 'Done · 4 incidents' },
  { id: 'h3', label: 'Draft a status update for Payments', desc: 'Yesterday' },
];
const STEER_SUGGESTION = 'Don’t page on-call yet';
const UNDO_SECONDS = 30;

type Phase = 'empty' | 'planning' | 'writing' | 'answered' | 'proposed' | 'waiting' | 'executing' | 'done' | 'reverting' | 'reverted' | 'discarded';
type Exec = { label: ReactNode; state: 'run' | 'done' | 'skipped'; at?: string };
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

function useTimers() {
  const t = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return useCallback((ms: number, fn: () => void) => { t.current.push(setTimeout(fn, ms)); }, []);
}

/* ---------- pieces ---------- */
function Brief({ parts, words }: { parts: Part[]; words: number }) {
  let count = 0;
  const out: ReactNode[] = [];
  parts.forEach((part, i) => {
    if (typeof part === 'string') {
      const ws = part.match(/\S+\s*|\s+/g) ?? [];
      ws.forEach((w, j) => { if (count++ < words) out.push(<span key={`${i}-${j}`} className="w">{w}</span>); });
    } else if ('e' in part) {
      if (count++ < words) out.push(<span key={i} className="ws-entity w">{part.e}</span>);
    } else if (count++ < words) out.push(<span key={i} className="ws-cite w">{part.c}</span>);
  });
  return <p className="ws-brief">{out}</p>;
}
const Icon = ({ i, s = 14 }: { i: ReactNode; s?: number }) => <span className="ws-ico" style={{ width: s, height: s }}>{i}</span>;

/* ---------- workspace ---------- */
function Workspace() {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const [phase, setPhase] = useState<Phase>('empty');
  const [ask, setAsk] = useState('');
  const [askedAt, setAskedAt] = useState('');
  const [steps, setSteps] = useState<Step[]>([]);
  const [paused, setPaused] = useState(false);
  const [steer, setSteer] = useState<{ t: string; you: string; illuminaite: string }[]>([]);
  const [words, setWords] = useState(0);
  const [prio, setPrio] = useState('P2');
  const [group, setGroup] = useState<string | null>(null);
  const [tab, setTab] = useState<'fields' | 'changes'>('fields');
  const [people, setPeople] = useState(false);
  const [approver, setApprover] = useState<(typeof PEOPLE)[number] | null>(null);
  const [exec, setExec] = useState<Exec[]>([]);
  const [undoLeft, setUndoLeft] = useState(0);
  const [records, setRecords] = useState<{ name: string; type: string }[]>([]);
  const [log, setLog] = useState<{ t: string; s: string }[]>([{ t: '09:12', s: 'Session started in Payments workspace' }]);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const [chips, setChips] = useState(['Payments', 'EU-West', 'Production']);
  const [nav, setNav] = useState('new');
  const [filter, setFilter] = useState('');
  const at = useTimers();
  const feed = useRef<HTMLDivElement>(null);
  const runId = useRef(0);
  const addLog = (s: string) => setLog((l) => [{ t: now(), s }, ...l]);

  const edge = steps.some((s) => s.id === 'edge' && s.state === 'done');
  const noPage = steer.some((s) => /page|on-?call/i.test(s.you));
  const parts = briefFor(edge);
  const briefLen = countParts(parts);
  const needsLead = prio === 'P1';

  useEffect(() => { const el = feed.current; if (el) el.scrollTop = el.scrollHeight; }, [steps, words, phase, exec, steer]);

  /* Step runner: picks the next queued step whenever nothing is running, so the plan can be steered live. */
  useEffect(() => {
    if (phase !== 'planning' || paused) return;
    if (steps.some((s) => s.state === 'run' || s.state === 'failed')) return;
    const next = steps.find((s) => s.state === 'queued');
    const id = runId.current;
    if (!next) {
      if (!steps.length) return;
      const drafted = steps.some((s) => s.id === 'draft' && s.state === 'done');
      setPhase('writing');
      for (let w = 1; w <= briefLen; w++) at(w * 34, () => { if (runId.current === id) setWords(w); });
      at(briefLen * 34 + 250, () => {
        if (runId.current !== id) return;
        setPhase(drafted ? 'proposed' : 'answered');
        addLog(drafted ? 'Illuminaite prepared an incident for approval' : 'Illuminaite answered without proposing changes');
      });
      return;
    }
    setSteps((s) => s.map((x) => (x.id === next.id ? { ...x, state: 'run' } : x)));
    const ms = DUR[next.id] ?? 900;
    at(ms, () => {
      if (runId.current !== id) return;
      const fail = next.id === 'logs';
      setSteps((s) => s.map((x) => (x.id === next.id && x.state === 'run' ? { ...x, state: fail ? 'failed' : 'done', ms, note: fail ? '403 · you don’t have the gateway log reader role' : undefined } : x)));
      if (fail) addLog('Gateway logs: access denied');
      const rec = RECORDS[next.id];
      if (!fail && rec) setRecords((r) => [...r, rec]);
    });
  }, [phase, paused, steps, at, briefLen]);

  /* Undo window countdown */
  useEffect(() => {
    if (phase !== 'done' || undoLeft <= 0) return;
    const t = setTimeout(() => setUndoLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, undoLeft]);

  const run = (q: string) => {
    runId.current++;
    setNav('current');
    setAsk(q); setAskedAt(now()); setPhase('planning'); setPaused(false); setSteer([]); setWords(0);
    setGroup(null); setPrio('P2'); setTab('fields'); setExec([]); setRecords([]); setApprover(null); setPeople(false); setUndoLeft(0);
    setSteps(PLAN.map((p) => ({ ...p, state: 'queued' })));
    addLog(`You asked: ${q}`);
  };

  const skipStep = (id: string) => { setSteps((s) => s.map((x) => (x.id === id ? { ...x, state: 'skipped', note: 'Skipped by you' } : x))); addLog(`You skipped: ${steps.find((x) => x.id === id)?.label}`); };
  const restoreStep = (id: string) => setSteps((s) => s.map((x) => (x.id === id ? { ...x, state: 'queued', note: undefined } : x)));
  const recover = (how: 'alt' | 'skip' | 'access') => {
    if (how === 'alt') {
      setSteps((s) => s.flatMap((x) => (x.id === 'logs' ? [{ ...x, state: 'skipped' as const, note: 'No access. Replaced by edge logs' }, { ...ALT_STEP, state: 'queued' as const }] : [x])));
      addLog('You chose: use CDN edge logs instead');
    } else {
      setSteps((s) => s.map((x) => (x.id === 'logs' ? { ...x, state: 'skipped', note: how === 'access' ? 'Access requested from Priya Nair. Continuing without logs' : 'Skipped by you' } : x)));
      addLog(how === 'access' ? 'Access to gateway logs requested from Priya Nair' : 'You skipped: gateway logs');
    }
  };

  const addSteer = (you: string) => {
    const illuminaite = /page|on-?call/i.test(you)
      ? 'Understood. I won’t page on-call. I’ll note in the incident that paging was held.'
      : 'Noted. I’ll apply this to the rest of the run.';
    setSteer((s) => [...s, { t: now(), you, illuminaite }]);
    addLog(`You steered: ${you}`);
  };

  const execute = (by: string) => {
    const id = runId.current;
    const plan: Exec[] = [
      { label: `Approved by ${by}`, state: 'done', at: now() },
      { label: 'Create incident', state: 'run' },
      { label: 'Page Payments SRE on-call', state: noPage ? 'skipped' : 'run' },
      { label: 'Link CHG-877', state: 'run' },
    ];
    setPhase('executing'); setPeople(false);
    setExec([plan[0]!]);
    let t = 0;
    plan.slice(1).forEach((p, i) => {
      const idx = i + 1;
      at(t += 150, () => { if (runId.current === id) setExec((e) => [...e, p.state === 'skipped' ? { ...p, label: <>Page on-call <span className="ws-muted">· held by your instruction</span></> } : p]); });
      if (p.state === 'run') at(t += 750, () => { if (runId.current === id) setExec((e) => e.map((x, j) => (j === idx ? { ...x, state: 'done', at: now(), label: idx === 1 ? <>Created <span className="ws-mono">INC-2041</span></> : x.label } : x))); });
    });
    at(t + 200, () => {
      if (runId.current !== id) return;
      setPhase('done'); setUndoLeft(UNDO_SECONDS);
      addLog(noPage ? 'Created INC-2041. On-call not paged' : 'Created INC-2041 and paged on-call');
    });
  };
  const approve = () => {
    if (!group) return;
    if (needsLead) { route(PEOPLE[0]!); return; }
    addLog(`You approved: create incident (${prio}, ${group})`);
    execute('you');
  };
  const route = (p: (typeof PEOPLE)[number]) => {
    const id = runId.current;
    setApprover(p); setPeople(false); setPhase('waiting');
    addLog(`Approval requested from ${p.name}`);
    if (p.id === 'priya') at(4200, () => {
      if (runId.current !== id) return;
      addLog('Priya Nair approved: “Go ahead, P2 is right for now”');
      execute('Priya Nair');
    });
  };
  const cancelRoute = () => { setApprover(null); setPhase('proposed'); addLog('You cancelled the approval request'); };
  const undo = () => {
    const id = runId.current;
    setPhase('reverting'); setUndoLeft(0); addLog('You undid the run');
    const steps2: Exec[] = [
      { label: <>Cancel <span className="ws-mono">INC-2041</span></>, state: 'run' },
      { label: 'Unlink CHG-877', state: 'run' },
      ...(noPage ? [] : [{ label: 'Send all-clear to on-call', state: 'run' as const }]),
    ];
    setExec(steps2);
    steps2.forEach((_, i) => at(500 + i * 500, () => { if (runId.current === id) setExec((e) => e.map((x, j) => (j === i ? { ...x, state: 'done', at: now() } : x))); }));
    at(600 + steps2.length * 500, () => { if (runId.current !== id) return; setPhase('reverted'); addLog('Reverted. INC-2041 cancelled with a note'); });
  };
  const newRun = () => {
    runId.current++;
    setNav('new'); setPhase('empty'); setAsk(''); setSteps([]); setWords(0); setExec([]); setRecords([]); setSteer([]); setApprover(null); setPeople(false); setUndoLeft(0);
  };
  const discard = () => { setPhase('discarded'); addLog('You discarded the proposed incident'); };

  const busy = phase === 'planning' || phase === 'writing' || phase === 'executing' || phase === 'reverting';
  const steerable = phase === 'planning' || phase === 'writing' || phase === 'proposed';
  const submit = (q = text) => {
    const v = q.trim();
    if (!v) return;
    setText(''); setMenu(false);
    if (steerable) addSteer(v);
    else if (phase !== 'executing' && phase !== 'reverting' && phase !== 'waiting') run(v);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') setMenu(false);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (menu) { setText(`${SLASH[0]!.cmd} `); setMenu(false); return; }
      submit();
    }
  };

  const showAction = ['proposed', 'waiting', 'executing', 'done', 'reverting', 'reverted', 'discarded'].includes(phase);
  const visible = steps.filter((s) => s.state !== 'queued' || phase === 'planning');
  const doneSteps = steps.filter((s) => s.state === 'done').length;
  const failed = steps.find((s) => s.state === 'failed');
  const changes = [
    { op: '+', target: 'incident', field: 'New record', from: '', to: `${prio} · ${group ?? 'group needed'} · payments-gw-euw` },
    { op: '~', target: 'CHG-877', field: 'Related incidents', from: 'none', to: 'new incident' },
    noPage
      ? { op: '=', target: 'On-call · Payments SRE', field: 'Paging', from: 'not paged', to: 'held by your instruction' }
      : { op: '~', target: 'On-call · Payments SRE', field: 'Paging', from: 'not paged', to: 'paged' },
  ];
  const changeCount = changes.filter((c) => c.op !== '=').length;

  const runStatus: { status?: SidebarItemStatus; label: string; desc: string } =
    failed ? { status: 'error', label: 'Needs you', desc: 'Permission denied · choose an option' }
    : phase === 'planning' ? (paused ? { status: 'attention', label: 'Paused', desc: 'Paused by you' } : { status: 'working', label: 'Working', desc: `Step ${Math.min(doneSteps + 1, steps.length)} of ${steps.filter((x) => x.state !== 'skipped').length}` })
    : phase === 'writing' ? { status: 'working', label: 'Working', desc: 'Writing the brief' }
    : phase === 'proposed' ? { status: 'attention', label: 'Needs your approval', desc: 'Needs your approval' }
    : phase === 'waiting' ? { status: 'attention', label: `Waiting on ${approver?.name ?? ''}`, desc: `Waiting on ${approver?.name ?? ''}` }
    : phase === 'executing' ? { status: 'working', label: 'Running', desc: 'Creating the incident' }
    : phase === 'reverting' ? { status: 'working', label: 'Undoing', desc: 'Undoing changes' }
    : phase === 'done' ? { status: 'success', label: 'Done', desc: 'Done · INC-2041' }
    : phase === 'answered' ? { status: 'success', label: 'Done', desc: 'Answered' }
    : phase === 'reverted' ? { label: 'Undone', desc: 'Undone · audit kept' }
    : { label: 'Discarded', desc: 'Discarded' };
  const approvals = 2 + (phase === 'proposed' || phase === 'waiting' ? 1 : 0);

  return (
    <SidebarProvider storageKey="illuminaite-workspace-sidebar">
    <ThemeProvider mode={mode} className="ws">
      {/* Rail */}
      <Sidebar label="Illuminaite" query={filter}>
        <SidebarHeader>
          <button type="button" className="sbd-ws" data-sb-focus="">
            <AgentMark size="md" label="Illuminaite" state={busy ? 'working' : failed ? 'error' : 'idle'} />
            <span className="sbd-ws-text"><b>Illuminaite</b><span>Payments workspace</span></span>
            <span className="sbd-ws-chev">{Icons.updown}</span>
          </button>
          <SidebarTrigger />
        </SidebarHeader>
        <SidebarSearch value={filter} onChange={setFilter} placeholder="Filter" />
        <SidebarContent emptyFilter={<>Nothing matches “{filter}”</>}>
          <SidebarSection>
            <SidebarItem label="New run" icon={Icons.plus} shortcut="N" active={nav === 'new'} onPress={newRun} />
            <SidebarItem label="Home" icon={Icons.home} active={nav === 'home'} onPress={() => setNav('home')} />
            <SidebarItem label="Approvals" icon={Icons.approve} badge={approvals} active={nav === 'approvals'} onPress={() => setNav('approvals')} />
            <SidebarItem label="Inbox" icon={Icons.inbox} badge={0} active={nav === 'inbox'} onPress={() => setNav('inbox')} />
          </SidebarSection>
          <SidebarSection title="Runs" collapsible action={<button type="button" className="sbd-icon-btn" aria-label="New run" onClick={newRun}>{Icons.plus}</button>}>
            {ask && (
              <SidebarItem
                label={ask} icon={Icons.runs} status={runStatus.status} statusLabel={runStatus.label} description={runStatus.desc}
                active={nav === 'current'} onPress={() => setNav('current')}
                trailing={<button type="button" className="sbd-icon-btn" aria-label={`More for ${ask}`}>{Icons.more}</button>}
              />
            )}
            {HISTORY.map((h) => (
              <SidebarItem key={h.id} label={h.label} icon={Icons.runs} status={h.status} statusLabel={h.statusLabel} description={h.desc} active={nav === h.id} onPress={() => setNav(h.id)} />
            ))}
          </SidebarSection>
          <SidebarSection title="Records" collapsible>
            <SidebarItem label="Incidents" icon={Icons.incident} badge={phase === 'done' ? 13 : 12} active={nav === 'incidents'} onPress={() => setNav('incidents')} />
            <SidebarItem label="Changes" icon={Icons.change} active={nav === 'changes'} onPress={() => setNav('changes')} />
            <SidebarItem label="Saved views" icon={Icons.view}>
              <SidebarItem label="My open P1s" icon={Icons.view} active={nav === 'v1'} onPress={() => setNav('v1')} />
              <SidebarItem label="EU-West incidents" icon={Icons.view} badge={4} active={nav === 'v2'} onPress={() => setNav('v2')} />
            </SidebarItem>
            <SidebarItem label="Knowledge" icon={Icons.book} active={nav === 'kb'} onPress={() => setNav('kb')} />
          </SidebarSection>
        </SidebarContent>
        <SidebarFooter>
          <button type="button" className="sbd-user" data-sb-focus="">
            <span className="sbd-avatar">SR</span>
            <span className="sbd-ws-text"><b>Srikanth R</b><span>Payments SRE</span></span>
          </button>
        </SidebarFooter>
      </Sidebar>

      {/* Top bar */}
      <header className="ws-top">
        <span className="ws-mobile-trigger"><SidebarTrigger /></span>
        <div className="ws-crumb"><span className="ws-muted">Payments</span><span className="ws-muted">/</span><b>{ask ? ask : 'New run'}</b></div>
        <span className="ws-env">Illuminaite · production</span>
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
                <span className="ws-kicker"><AgentMark size="sm" /> Illuminaite · Payments workspace</span>
                <h1>What needs attention?</h1>
                <p>Describe a problem or a task. Illuminaite shows its plan as it works. You can steer it, skip steps, and nothing changes until someone approves.</p>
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

                {/* Plan */}
                <section className="ws-block" aria-label="Plan">
                  <div className="ws-block-head">
                    <AgentMark size="sm" state={phase === 'planning' && !paused && !failed ? 'working' : failed ? 'error' : 'idle'} />
                    <b>Plan</b>
                    <span>{doneSteps} of {steps.filter((s) => s.state !== 'skipped').length} done{paused ? ' · paused' : ''}</span>
                    <span className="ws-grow" />
                    {phase === 'planning' && (
                      <button type="button" className="ws-btn" data-v="ghost" data-size="sm" onClick={() => { setPaused((p) => !p); addLog(paused ? 'You resumed the run' : 'You paused the run'); }}>
                        <Icon i={paused ? Ico2.play : Ico2.pause} s={12} />{paused ? 'Resume' : 'Pause'}
                      </button>
                    )}
                  </div>
                  <ol className="ws-plan">
                    {visible.map((s) => (
                      <li key={s.id} className="ws-step" data-s={s.state}>
                        <span>
                          <span className="ws-step-label">{s.label}</span>
                          <span className="ws-step-detail">{s.note && s.state !== 'failed' ? s.note : s.detail}</span>
                        </span>
                        <span className="ws-step-side">
                          {s.state === 'done' && <span className="ws-mono ws-muted">{(s.ms! / 1000).toFixed(1)}s</span>}
                          {s.state === 'run' && <span className="ws-mono ws-muted">running</span>}
                          {s.state === 'queued' && phase === 'planning' && (
                            <button type="button" className="ws-step-btn" onClick={() => skipStep(s.id)} aria-label={`Skip: ${s.label}`}>Skip</button>
                          )}
                          {s.state === 'skipped' && s.note === 'Skipped by you' && phase === 'planning' && (
                            <button type="button" className="ws-step-btn" onClick={() => restoreStep(s.id)} aria-label={`Restore: ${s.label}`}>Restore</button>
                          )}
                        </span>
                        {s.state === 'failed' && (
                          <div className="ws-fail" role="alert">
                            <div className="ws-fail-msg"><Icon i={Ico2.alert} /><span><b>Couldn’t read gateway logs.</b> {s.note}. Illuminaite never works around permissions.</span></div>
                            <div className="ws-fail-actions">
                              <button type="button" className="ws-btn" data-v="secondary" data-size="sm" onClick={() => recover('alt')}>Use CDN edge logs instead<span className="ws-rec">Recommended</span></button>
                              <button type="button" className="ws-btn" data-v="ghost" data-size="sm" onClick={() => recover('access')}>Request access</button>
                              <button type="button" className="ws-btn" data-v="ghost" data-size="sm" onClick={() => recover('skip')}>Skip</button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                  {steer.length > 0 && (
                    <ul className="ws-steer" aria-label="Your instructions">
                      {steer.map((s, i) => (
                        <li key={i}>
                          <span className="ws-steer-you"><Icon i={Ico2.steer} s={12} />{s.you}</span>
                          <span className="ws-steer-ack">{s.illuminaite}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Brief */}
                {words > 0 && (
                  <section className="ws-block" aria-label="Brief" aria-live="polite" aria-busy={phase === 'writing'}>
                    <div className="ws-block-head">
                      <b>Brief</b><span>Summary of what Illuminaite found</span><span className="ws-grow" />
                      {phase !== 'writing' && <span className="ws-confidence" data-level={edge ? 'high' : 'low'}>{edge ? 'Cause likely' : 'Cause possible'} · {sourcesFor(edge).length} sources</span>}
                    </div>
                    <Brief parts={parts} words={words} />
                    {phase !== 'writing' && (
                      <div className="ws-sources">{sourcesFor(edge).map((s, i) => <span key={s} className="ws-source" style={{ animationDelay: `${i * 60}ms` }}><b>{i + 1}</b>{s}</span>)}</div>
                    )}
                  </section>
                )}

                {/* Proposed action */}
                {showAction && (
                  <section className="ws-action" data-state={phase === 'done' || phase === 'reverted' ? 'done' : undefined} aria-label="Proposed action">
                    <div className="ws-action-head">
                      <h3>Create incident</h3>
                      {phase === 'proposed' && <span className="ws-badge" data-tone="warning">Needs approval</span>}
                      {phase === 'waiting' && <span className="ws-badge" data-tone="warning">Waiting on {approver?.name.split(' ')[0]}</span>}
                      {phase === 'executing' && <span className="ws-badge" data-tone="accent">Running</span>}
                      {phase === 'done' && <span className="ws-badge" data-tone="success">Created</span>}
                      {phase === 'reverting' && <span className="ws-badge" data-tone="accent">Undoing</span>}
                      {phase === 'reverted' && <span className="ws-badge" data-tone="neutral">Undone</span>}
                      {phase === 'discarded' && <span className="ws-badge" data-tone="neutral">Discarded</span>}
                      <span className="ws-grow" />
                      <div className="ws-tabs" role="tablist" aria-label="View">
                        <button type="button" role="tab" aria-selected={tab === 'fields'} onClick={() => setTab('fields')}>Fields</button>
                        <button type="button" role="tab" aria-selected={tab === 'changes'} onClick={() => setTab('changes')}>Changes <span className="ws-count">{changeCount}</span></button>
                      </div>
                    </div>
                    <div className="ws-why"><Icon i={Ico.shield} />Proposed because checkout errors exceed 5% with no open incident.{phase === 'proposed' ? ' Nothing is saved until it’s approved.' : ''}</div>
                    {tab === 'fields' ? (
                      <dl className="ws-fields" role="tabpanel" aria-label="Fields">
                        <dt>Short description</dt><dd data-ai>Checkout failures in EU-West after certificate rotation</dd>
                        <dt>Configuration item</dt><dd data-ai><span className="ws-mono">payments-gw-euw</span></dd>
                        <dt>Priority</dt>
                        <dd data-ai>
                          <span className="ws-prio" role="group" aria-label="Priority">
                            {['P1', 'P2', 'P3', 'P4'].map((p) => (
                              <button key={p} type="button" aria-pressed={prio === p} disabled={phase !== 'proposed'} onClick={() => setPrio(p)}>{p}</button>
                            ))}
                          </span>
                          {needsLead && phase === 'proposed' && <span className="ws-hint-warn">P1 needs Payments SRE lead approval</span>}
                        </dd>
                        <dt>Assignment group</dt>
                        {group ? <dd>{group}</dd> : (
                          <dd data-warn>
                            Required for {prio}
                            {phase === 'proposed' && <button type="button" className="ws-select" onClick={() => { setGroup('Payments SRE'); addLog('You set assignment group: Payments SRE'); }}>Use Payments SRE</button>}
                          </dd>
                        )}
                        <dt>Work notes</dt><dd data-ai>{noPage ? 'On-call paging held at requester’s instruction.' : 'Opened by Illuminaite from checkout error spike.'}</dd>
                      </dl>
                    ) : (
                      <ul className="ws-diff" role="tabpanel" aria-label="Changes">
                        {changes.map((c) => (
                          <li key={c.target} data-op={c.op}>
                            <span className="ws-diff-op" aria-hidden>{c.op}</span>
                            <span className="ws-diff-target"><b>{c.target}</b><span>{c.field}</span></span>
                            <span className="ws-diff-val">
                              {c.from && <s>{c.from}</s>}
                              {c.from && <span aria-hidden>→</span>}
                              <span>{c.to}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="ws-action-foot">
                      <Icon i={Ico.lock} s={12} />Runs with {approver && phase !== 'proposed' ? `${approver.name}’s approval` : 'your permissions'} · {changeCount} changes
                      <span className="ws-grow" />
                      {phase === 'proposed' ? 'Edit any field before approving' : phase === 'done' ? 'Saved' : phase === 'reverted' ? 'Reverted' : phase === 'discarded' ? 'Nothing was saved' : phase === 'waiting' ? 'Nothing saved yet' : 'Saving'}
                    </div>
                  </section>
                )}

                {/* Execution */}
                {exec.length > 0 && (
                  <section className="ws-block" aria-label={phase === 'reverting' || phase === 'reverted' ? 'Undo' : 'Execution'}>
                    <div className="ws-block-head"><AgentMark size="sm" state={busy ? 'working' : 'idle'} /><b>{phase === 'reverting' || phase === 'reverted' ? 'Undo' : 'Execution'}</b><span>Recorded in activity history</span></div>
                    <ul className="ws-exec">
                      {exec.map((e, i) => (
                        <li key={i} data-s={e.state}>
                          <span className="ws-tick" data-run={e.state === 'run' || undefined} data-skip={e.state === 'skipped' || undefined}>{e.state === 'done' ? Ico.check : e.state === 'skipped' ? Ico2.skip : null}</span>
                          <span>{e.label}</span>
                          <span className="ws-mono ws-muted">{e.state === 'done' ? e.at : e.state === 'run' ? 'running' : 'skipped'}</span>
                        </li>
                      ))}
                    </ul>
                    {phase === 'done' && (
                      <div className="ws-result">
                        <span className="ws-tick">{Ico.check}</span>
                        <span><b className="ws-mono" style={{ fontWeight: 600 }}>INC-2041</b> created · {prio} · {group}</span>
                        <span className="ws-grow" />
                        {undoLeft > 0 ? (
                          <button type="button" className="ws-btn" data-v="ghost" data-size="sm" onClick={undo}>
                            <Icon i={Ico2.restore} s={12} />Undo <span className="ws-undo-time" style={{ ['--p' as string]: `${(undoLeft / UNDO_SECONDS) * 100}%` }}>{undoLeft}s</span>
                          </button>
                        ) : <span className="ws-muted" style={{ fontSize: 12 }}>Undo window closed</span>}
                        <a className="ws-link" href="#inc" onClick={(e) => e.preventDefault()}>Open the incident</a>
                      </div>
                    )}
                    {phase === 'reverted' && (
                      <div className="ws-result"><span className="ws-tick">{Ico.check}</span><span>Back to how it was. <span className="ws-mono">INC-2041</span> is cancelled with a note, so the audit trail stays complete.</span></div>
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
              {people && (
                <div className="ws-people" role="menu" aria-label="Ask someone to approve">
                  <div className="ws-menu-h">Ask someone to approve</div>
                  {PEOPLE.map((p) => (
                    <button key={p.id} type="button" role="menuitem" onClick={() => route(p)}>
                      <span className="ws-avatar" data-sm>{p.initials}</span>
                      <span><b>{p.name}</b><span>{p.role}</span></span>
                    </button>
                  ))}
                </div>
              )}
              <AgentMark size="md" />
              <div className="ws-dock-text">
                <b>Illuminaite wants to create an incident</b>
                <span>{changeCount} changes · {prio} · {group ?? 'assignment group needed'}{noPage ? ' · on-call not paged' : ''}</span>
              </div>
              <span className="ws-grow" />
              <button type="button" className="ws-btn" data-v="ghost" onClick={discard}>Discard</button>
              <button type="button" className="ws-btn" data-v="secondary" aria-expanded={people} aria-haspopup="menu" onClick={() => setPeople((v) => !v)}><Icon i={Ico2.user} s={13} />Ask someone</button>
              <button type="button" className="ws-btn" data-v="primary" aria-disabled={!group} onClick={approve}>
                {needsLead ? 'Send to Priya' : 'Approve and create'} <span className="ws-kbd">⌘↵</span>
              </button>
            </div>
          )}
          {phase === 'waiting' && approver && (
            <div className="ws-dock" data-wait role="region" aria-label="Approval">
              <span className="ws-avatar">{approver.initials}</span>
              <div className="ws-dock-text">
                <b>Waiting on {approver.name}</b>
                <span>{approver.role} · sent {now()} · they see the same fields and changes</span>
              </div>
              <span className="ws-grow" />
              <button type="button" className="ws-btn" data-v="ghost" onClick={cancelRoute}>Cancel request</button>
              <button type="button" className="ws-btn" data-v="secondary" onClick={() => addLog(`You nudged ${approver.name}`)}>Nudge</button>
            </div>
          )}
          {steerable && steer.length === 0 && phase !== 'proposed' && (
            <button type="button" className="ws-suggest" onClick={() => addSteer(STEER_SUGGESTION)}>
              <Icon i={Ico2.steer} s={12} />Steer while it works: <b>{STEER_SUGGESTION}</b>
            </button>
          )}
          <div className="ws-composer" data-steer={steerable || undefined}>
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
                className="ws-input" rows={1} value={text} aria-label={steerable ? 'Steer Illuminaite' : 'Ask Illuminaite'}
                placeholder={phase === 'empty' ? 'Describe a problem, or type / for commands' : steerable ? 'Steer Illuminaite: add a constraint or correction' : 'Start a new run, or type / for commands'}
                onChange={(e) => { setText(e.target.value); setMenu(e.target.value === '/'); }}
                onKeyDown={onKey}
              />
              <button type="button" className="ws-send" aria-label={steerable ? 'Send instruction' : 'Send'} aria-disabled={!text.trim() || phase === 'executing' || phase === 'reverting'} onClick={() => submit()}>{Ico.up}</button>
            </div>
            <div className="ws-hints"><span><span className="ws-kbd">↵</span> {steerable ? 'steer' : 'send'}</span><span><span className="ws-kbd">/</span> commands</span><span><span className="ws-kbd">@</span> records</span><span className="ws-grow" /><span>Nothing changes without approval</span></div>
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
          {records.length === 0 ? <p className="ws-muted" style={{ margin: 0, fontSize: 12.5 }}>Records Illuminaite reads appear here.</p> : (
            <ul>{records.map((r) => <li key={r.name} data-new><span>{r.name}</span><span className="ws-muted" style={{ fontSize: 12 }}>{r.type}</span></li>)}</ul>
          )}
        </section>
        <section>
          <h2 className="ws-ctx-h">Your permissions</h2>
          <div className="ws-perm" data-ok>{Ico.check}<span>Read incidents, changes and monitoring</span></div>
          <div className="ws-perm" data-ok>{Ico.check}<span>Create and update incidents</span></div>
          <div className="ws-perm" data-gate>{Ico.lock}<span>Gateway logs need the log reader role</span></div>
          <div className="ws-perm" data-gate>{Ico.lock}<span>P1 incidents need Payments SRE lead approval</span></div>
          <div className="ws-perm" data-gate>{Ico.lock}<span>Changes need CAB approval. Illuminaite can only draft them</span></div>
        </section>
        <section>
          <h2 className="ws-ctx-h">Activity</h2>
          <ul className="ws-log">{log.slice(0, 10).map((l, i) => <li key={`${l.t}-${i}`}><span className="ws-mono ws-muted">{l.t}</span><span>{l.s}</span></li>)}</ul>
        </section>
      </aside>
    </ThemeProvider>
    </SidebarProvider>
  );
}

const meta: Meta = {
  title: 'Archive/Showcase/Illuminaite workspace',
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'A run-based agent experience. Illuminaite shows a live plan you can pause, skip and steer; recovers from a permission failure with clear options; proposes an incident with fields and a before/after change list; lets you approve, route to someone else, and undo for 30 seconds afterwards.' } },
  },
};
export default meta;
export const Workspace_: StoryObj = { name: 'Illuminaite workspace', render: () => <Workspace /> };

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AGENTS, type Lens } from './data';

/*
 * One shared, live state for the Brightwater demo. Every person reads the same records,
 * so what one person does shows up for the next, the way it would in the product.
 *
 * Structure follows the client's Intent prototype: each person sees only their own "lenses".
 * Brightwater Foundation is a fictional UK charity: 2,400 staff in London, Manchester and Glasgow.
 */

export type { Lens } from './data';
export type Persona = 'tour' | 'priya' | 'jordan' | 'marcus' | 'aisha' | 'helen';

export const LENSES: { id: Lens; label: string; group: string }[] = [
  { id: 'thinking', label: 'The thinking', group: 'Start here' },
  { id: 'home', label: 'Home', group: 'For everyone' },
  { id: 'concierge', label: 'Concierge', group: 'For everyone' },
  { id: 'workbench', label: 'Workbench', group: 'For IT teams' },
  { id: 'command', label: 'Command', group: 'For IT teams' },
  { id: 'situations', label: 'Situations', group: 'For IT teams' },
  { id: 'agents', label: 'Agents', group: 'For IT teams' },
  { id: 'change', label: 'Change', group: 'For IT teams' },
  { id: 'platform', label: 'Platform', group: 'For platform owners' },
  { id: 'briefing', label: 'Briefing', group: 'For leaders' },
];

export const PEOPLE: Record<Persona, { name: string; first: string; initials: string; title: string; lenses: Lens[] }> = {
  tour: { name: 'Tour', first: 'Tour', initials: 'T', title: 'Every lens', lenses: LENSES.map((l) => l.id) },
  priya: { name: 'Priya Shah', first: 'Priya', initials: 'PS', title: 'Fundraising Lead · Manchester', lenses: ['home', 'concierge'] },
  jordan: { name: 'Jordan Ellis', first: 'Jordan', initials: 'JE', title: 'Service desk analyst', lenses: ['workbench', 'situations', 'agents', 'concierge'] },
  marcus: { name: 'Marcus', first: 'Marcus', initials: 'M', title: 'Head of IT Operations', lenses: ['command', 'workbench', 'situations', 'agents', 'change', 'concierge'] },
  aisha: { name: 'Aisha', first: 'Aisha', initials: 'A', title: 'Platform owner', lenses: ['platform', 'agents', 'change', 'concierge'] },
  helen: { name: 'Helen Marsh', first: 'Helen', initials: 'HM', title: 'CIO', lenses: ['briefing', 'command', 'concierge'] },
};

export type StepState = 'pending' | 'running' | 'done' | 'blocked';
export interface Step { label: string; owner: string; state: StepState }
export type TomStatus = 'approval' | 'running' | 'exception' | 'done' | 'declined';
export type FixState = 'open' | 'fixing' | 'fixed';
export interface Decision { id: 'tls' | 'fleet' | 'sage'; agent: string; title: string; detail: string; state: 'pending' | 'approved' | 'declined' }
export interface LedgerEntry { id: number; time: string; agent: string; text: string; undo?: 'tls' | 'fleet' | true; undone?: boolean }
export interface Note { id: number; to: Persona; time: string; text: string; read?: boolean }

interface Store {
  persona: Persona; lens: Lens;
  go: (lens: Lens, persona?: Persona) => void;
  setPersona: (p: Persona) => void;
  now: string;
  tom: { status: TomStatus; steps: Step[]; updates: { time: string; text: string }[] };
  s204: FixState; fixStep: number;
  laptopFixed: boolean;
  decisions: Decision[];
  ledger: LedgerEntry[];
  notes: Note[];
  autonomy: Record<string, number>; setAutonomy: (agent: string, v: number) => void;
  /** Concierge hands its prompt to the Concierge lens when the intent bar routes there. */
  pendingAsk: string | null; setPendingAsk: (q: string | null) => void;
  approveTom: () => void; declineTom: () => void; resolveTom: (choice: 'swap' | 'ship') => void;
  runFix: () => void;
  decide: (id: Decision['id'], ok: boolean) => void;
  markLaptopFixed: () => void;
  log: (agent: string, text: string, undo?: LedgerEntry['undo']) => void;
  undo: (id: number) => void;
  markRead: (p: Persona) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);
export const useApp = () => { const s = useContext(Ctx); if (!s) throw new Error('useApp outside AppProvider'); return s; };

const T0 = 10 * 60 + 20; // 10:20, Thursday 3 December
export const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const FIX_STEPS = [
  'Snapshot the current firewall configuration',
  'Exclude Salesforce domains from TLS inspection on MAN-EDGE-02',
  'Verify latency: 1.9 s → 210 ms',
  'Ask 5 affected people via the concierge: 5 of 5 say it’s fixed',
  'Close the situation and tell 212 people',
];

const START = () => ({
  tom: {
    status: 'approval' as TomStatus,
    steps: [
      { label: 'Laptop imaged and enrolled', owner: 'Device Doctor', state: 'done' },
      { label: 'Email, Teams and Entra ID account', owner: 'Access agent', state: 'done' },
      { label: 'Raiser’s Edge licence, £38 a month', owner: 'Needs Priya', state: 'running' },
      { label: 'Pre-delivery check, then courier on Friday', owner: 'Device Doctor', state: 'pending' },
      { label: 'Welcome email and Monday 08:30 setup', owner: 'Comms', state: 'pending' },
    ] as Step[],
    updates: [{ time: '09:02', text: 'HR confirmed Tom Reid starts Monday. Set-up started by role.' }],
  },
  s204: 'open' as FixState, fixStep: -1,
  laptopFixed: false,
  decisions: [
    { id: 'tls', agent: 'Network Watch', title: 'Exclude Salesforce from TLS inspection on MAN-EDGE-02', detail: 'Reversible in 30 s · matches a standard change · fixes S-204 (78% confidence)', state: 'pending' },
    { id: 'sage', agent: 'Access agent', title: 'Give Lewis Grant admin rights in Sage', detail: 'Above his role default · needs manager and Finance owner · requested for month-end', state: 'pending' },
  ] as Decision[],
  ledger: [
    { id: 5, time: '10:15', agent: 'Device Doctor', text: 'Predicted SSD failure on BW-LT-0219. Replacement ordered, data backed up.' },
    { id: 4, time: '09:58', agent: 'Access agent', text: 'Granted “Grants 2027” SharePoint to 3 people by role', undo: true },
    { id: 3, time: '09:21', agent: 'Sentinel', text: 'Removed a fake JustGiving email from 46 inboxes', undo: true },
    { id: 2, time: '07:10', agent: 'Device Doctor', text: 'Cleared 11 GB on Priya Shah’s laptop (allowed in March)', undo: true },
    { id: 1, time: '03:40', agent: 'Device Doctor', text: 'Updated Board room 2 display firmware and tested HDMI and Teams' },
  ] as LedgerEntry[],
  notes: [
    { id: 1, to: 'priya', time: '09:02', text: 'Tom Reid starts Monday. His Raiser’s Edge licence needs your OK.' },
    { id: 2, to: 'marcus', time: '09:31', text: 'S-204: Fundraising degraded in Manchester. A reversible fix is waiting for you.' },
  ] as Note[],
  autonomy: Object.fromEntries(AGENTS.map((a) => [a.name, a.level])) as Record<string, number>,
});

export function AppProvider({ initialPersona = 'tour', initialLens, children }: { initialPersona?: Persona; initialLens?: Lens; children: ReactNode }) {
  const [persona, setPersonaRaw] = useState<Persona>(initialPersona);
  const [lens, setLens] = useState<Lens>(initialLens ?? (initialPersona === 'tour' ? 'thinking' : PEOPLE[initialPersona].lenses[0]!));
  const [mins, setMins] = useState(T0);
  const [st, setSt] = useState(START);
  const [pendingAsk, setPendingAsk] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const at = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  const nid = () => Date.now() + Math.random();
  const tick = (n: number) => { const t = fmt(mins + n); setMins((m) => m + n); return t; };

  const notify = (to: Persona, text: string, time: string) => setSt((s) => ({ ...s, notes: [{ id: nid(), to, time, text }, ...s.notes] }));
  const log = (agent: string, text: string, undo?: LedgerEntry['undo']) => setSt((s) => ({ ...s, ledger: [{ id: nid(), time: fmt(mins), agent, text, undo }, ...s.ledger] }));
  const patchTom = (fn: (t: Store['tom']) => Store['tom']) => setSt((s) => ({ ...s, tom: fn(s.tom) }));
  const stepTo = (i: number, state: StepState, extra?: Partial<Step>) => patchTom((t) => ({ ...t, steps: t.steps.map((x, j) => (j === i ? { ...x, state, ...extra } : x)) }));
  const setDecision = (id: Decision['id'], state: Decision['state']) => setSt((s) => ({ ...s, decisions: s.decisions.map((d) => (d.id === id ? { ...d, state } : d)) }));

  const go = (l: Lens, p?: Persona) => {
    const who = p ?? persona;
    if (!PEOPLE[who].lenses.includes(l)) setPersonaRaw('tour'); else if (p) setPersonaRaw(p);
    setLens(l);
  };

  const runFix = () => {
    setSt((s) => ({ ...s, s204: 'fixing', fixStep: 0 }));
    setDecision('tls', 'approved');
    FIX_STEPS.forEach((_, i) => at(900 * (i + 1), () => setSt((s) => ({ ...s, fixStep: i + 1 }))));
    at(900 * FIX_STEPS.length + 200, () => {
      const t = tick(4);
      setSt((s) => ({ ...s, s204: 'fixed', ledger: [{ id: nid(), time: t, agent: 'Network Watch', text: 'Fixed S-204: excluded Salesforce from TLS inspection on MAN-EDGE-02', undo: 'tls' }, ...s.ledger] }));
      notify('priya', 'Salesforce is back to normal in Manchester. You can go back to the live call sheet.', t);
      notify('helen', 'S-204 resolved in 4 minutes. Third firewall disruption in 90 days; see the briefing.', t);
    });
  };

  const store: Store = {
    persona, lens, go, now: fmt(mins), ...st, pendingAsk, setPendingAsk, log,
    setPersona: (p) => { setPersonaRaw(p); setLens(p === 'tour' ? 'thinking' : PEOPLE[p].lenses[0]!); },
    setAutonomy: (k, v) => setSt((s) => ({ ...s, autonomy: { ...s.autonomy, [k]: v } })),

    /* Flow 1: new starter. HR starts it, Priya approves the paid licence, a hardware check sends one step to Jordan. */
    approveTom: () => {
      const t = tick(1);
      patchTom((x) => ({ ...x, status: 'running', updates: [...x.updates, { time: t, text: 'Priya approved the Raiser’s Edge licence.' }] }));
      stepTo(2, 'running', { owner: 'Access agent' });
      at(900, () => { stepTo(2, 'done'); stepTo(3, 'running'); });
      at(2300, () => {
        const x = fmt(mins + 3); setMins((m) => m + 2);
        stepTo(3, 'blocked');
        patchTom((y) => ({ ...y, status: 'exception', updates: [...y.updates, { time: x, text: 'Tom’s laptop failed its pre-delivery check (battery at 61%). Sent to the service desk.' }] }));
        setSt((s) => ({ ...s, ledger: [{ id: nid(), time: x, agent: 'Access agent', text: 'Assigned a Raiser’s Edge licence to Tom Reid (approved by Priya Shah)', undo: true }, ...s.ledger] }));
        notify('jordan', 'Tom Reid’s laptop failed its battery check before courier. Pick an option.', x);
      });
    },
    declineTom: () => {
      const t = tick(1);
      patchTom((x) => ({ ...x, status: 'declined', steps: x.steps.map((s, i) => (i === 2 ? { ...s, state: 'done', label: 'Raiser’s Edge: not needed for now', owner: 'Priya' } : s)), updates: [...x.updates, { time: t, text: 'Priya said Tom doesn’t need Raiser’s Edge yet. The rest continues.' }] }));
    },
    resolveTom: (choice) => {
      const t = tick(2);
      const text = choice === 'swap' ? 'Jordan chose a spare from Manchester stock, imaged overnight, still couriered Friday.' : 'Jordan chose to ship it and book a battery swap for 14 Dec.';
      patchTom((x) => ({ ...x, status: 'running', updates: [...x.updates, { time: t, text }] }));
      stepTo(3, 'running', { label: choice === 'swap' ? 'Spare laptop from Manchester stock, courier Friday' : 'Ship Friday, battery swap booked 14 Dec' });
      at(900, () => { stepTo(3, 'done'); stepTo(4, 'running'); });
      at(1900, () => {
        const d = fmt(mins + 3); setMins((m) => m + 1);
        stepTo(4, 'done');
        patchTom((x) => ({ ...x, status: 'done', updates: [...x.updates, { time: d, text: 'Everything is ready for Monday 08:30.' }] }));
        setSt((s) => ({ ...s, ledger: [{ id: nid(), time: d, agent: 'Device Doctor', text: `Tom Reid’s laptop: ${choice === 'swap' ? 'swapped for a healthy spare' : 'battery swap booked'} (Jordan’s call)`, undo: true }, ...s.ledger] }));
        notify('priya', 'Tom Reid is ready for Monday: accounts, Raiser’s Edge and a laptop that passed its checks.', d);
      });
    },

    /* Flow 2: situation S-204. Marcus approves a reversible fix; Priya and Helen hear about it. */
    runFix,
    decide: (id, ok) => {
      if (id === 'tls') { if (ok) runFix(); else setDecision('tls', 'declined'); return; }
      setDecision(id, ok ? 'approved' : 'declined');
      if (ok && id === 'fleet') {
        const t = tick(1);
        setSt((s) => ({ ...s, ledger: [{ id: nid(), time: t, agent: 'Device Doctor', text: 'Scheduled the Teams cache fix on 38 Fundraising laptops for 02:00', undo: 'fleet' }, ...s.ledger] }));
      }
      if (ok && id === 'sage') { const t = tick(1); setSt((s) => ({ ...s, ledger: [{ id: nid(), time: t, agent: 'Access agent', text: 'Sent Lewis Grant’s Sage admin request to his manager and the Finance owner' }, ...s.ledger] })); }
    },

    /* Flow 3: Priya's slow laptop, fixed in the concierge. Device Doctor learns and proposes a fleet fix. */
    markLaptopFixed: () => {
      const t = tick(6);
      setSt((s) => ({
        ...s, laptopFixed: true,
        ledger: [{ id: nid(), time: t, agent: 'Device Doctor', text: 'Fixed Priya Shah’s laptop: Teams cache, OneDrive sync, 11.2 GB freed, verified', undo: true }, ...s.ledger],
        decisions: s.decisions.some((d) => d.id === 'fleet') ? s.decisions : [s.decisions[0]!, { id: 'fleet', agent: 'Device Doctor', title: 'Apply the Teams cache fix to 38 Fundraising laptops tonight', detail: 'Fleet action over 25 devices · tested on Priya’s laptop today · no restart needed', state: 'pending' }, ...s.decisions.slice(1)],
      }));
      notify('marcus', 'Device Doctor wants to fix the same Teams cache problem on 38 Fundraising laptops tonight.', t);
    },

    undo: (id) => setSt((s) => {
      const e = s.ledger.find((x) => x.id === id);
      const next = { ...s, ledger: s.ledger.map((x) => (x.id === id ? { ...x, undone: true } : x)) };
      if (e?.undo === 'tls') return { ...next, s204: 'open' as FixState, fixStep: -1, decisions: s.decisions.map((d) => (d.id === 'tls' ? { ...d, state: 'pending' as const } : d)) };
      if (e?.undo === 'fleet') return { ...next, decisions: s.decisions.map((d) => (d.id === 'fleet' ? { ...d, state: 'pending' as const } : d)) };
      return next;
    }),
    markRead: (p) => setSt((s) => ({ ...s, notes: s.notes.map((n) => (n.to === p ? { ...n, read: true } : n)) })),
    reset: () => { timers.current.forEach(clearTimeout); timers.current = []; setSt(START()); setMins(T0); setPendingAsk(null); },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** What to try next, so a viewer can follow work across people. */
export function useGuide(): { text: string; to?: [Lens, Persona]; cta?: string } {
  const { persona, lens, tom, s204, laptopFixed, decisions } = useApp();
  const at = (l: Lens, p: Persona) => lens === l && (persona === p || persona === 'tour');
  const fleet = decisions.find((d) => d.id === 'fleet');
  if (tom.status === 'approval') return at('home', 'priya') ? { text: 'Approve Tom Reid’s licence under “Needs you”. Agents do the rest.' } : { text: 'Start with Priya: her new starter needs one approval.', to: ['home', 'priya'], cta: 'Open Priya’s home' };
  if (tom.status === 'running' && tom.steps[3]?.state !== 'blocked') return { text: 'Agents are setting up Tom’s licence and laptop…' };
  if (tom.status === 'exception') return at('workbench', 'jordan') ? { text: 'Tom’s laptop is at the top of the queue. Pick an option.' } : { text: 'One step needs a person: Tom’s laptop failed a check.', to: ['workbench', 'jordan'], cta: 'Open Jordan’s workbench' };
  if (!laptopFixed) return at('concierge', 'priya') ? { text: 'Tell the concierge your laptop is slow before a presentation.' } : { text: 'Next, Priya’s laptop is slow and she presents soon.', to: ['concierge', 'priya'], cta: 'Open the concierge' };
  if (s204 === 'open') return at('situations', 'marcus') ? { text: 'Approve and run the fix. Priya hears when it’s done.' } : { text: 'Salesforce is slow in Manchester. Marcus has a fix waiting.', to: ['situations', 'marcus'], cta: 'Open Situations' };
  if (s204 === 'fixing') return { text: 'Network Watch is running the fix…' };
  if (fleet?.state === 'pending') return at('agents', 'marcus') ? { text: 'Approve Device Doctor’s fleet fix, or raise its autonomy.' } : { text: 'Device Doctor learned from Priya’s laptop and wants to fix 38 more.', to: ['agents', 'marcus'], cta: 'Open Agents' };
  if (!at('briefing', 'helen')) return { text: 'See how today reads to the CIO.', to: ['briefing', 'helen'], cta: 'Open Helen’s briefing' };
  return { text: 'That’s the loop: ask, approve, act, exception, situation, learning and the CIO view.' };
}

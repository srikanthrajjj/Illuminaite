import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/*
 * One shared, live state for the whole Brightwater demo. Every role reads the same records,
 * so an action by one person shows up for the next one, the way it would in the product.
 *
 * Brightwater is a fictional UK charity: 2,400 people, offices in London, Manchester and Glasgow.
 */

export type Role = 'employee' | 'manager' | 'desk' | 'admin';
export const PEOPLE: Record<Role, { name: string; first: string; initials: string; title: string }> = {
  employee: { name: 'Priya Nair', first: 'Priya', initials: 'PN', title: 'Fundraising Officer · London' },
  manager: { name: 'Arjun Patel', first: 'Arjun', initials: 'AP', title: 'Head of Individual Giving' },
  desk: { name: 'Meera Kapoor', first: 'Meera', initials: 'MK', title: 'Service desk analyst' },
  admin: { name: 'Karthik Rao', first: 'Karthik', initials: 'KR', title: 'Head of IT' },
};

export type StepState = 'pending' | 'running' | 'done' | 'blocked';
export type ReqStatus = 'approval' | 'running' | 'done' | 'exception' | 'rejected' | 'confirm';
export interface Step { label: string; system: string; state: StepState }
export interface Req {
  id: string; kind: 'access' | 'signin' | 'onboard'; title: string; who: string; status: ReqStatus;
  opened: string; steps: Step[]; updates: { time: string; text: string }[]; resolvedBy?: string; minutes?: number;
}
export interface LedgerEntry { id: number; time: string; text: string; undo?: boolean; undone?: boolean }
export interface Note { id: number; role: Role; time: string; text: string; read?: boolean }

interface Store {
  role: Role; setRole: (r: Role) => void;
  now: string;
  reqs: Req[];
  ledger: LedgerEntry[];
  notes: Note[];
  autonomy: Record<string, number>; setAutonomy: (k: string, v: number) => void;
  submitAccess: () => void;
  approve: (id: string) => void;
  reject: (id: string) => void;
  reportSignin: () => void;
  confirmOnboarding: () => void;
  resolveException: (choice: 'courier' | 'loan') => void;
  undo: (id: number) => void;
  markRead: (r: Role) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);
export const useApp = () => { const s = useContext(Ctx); if (!s) throw new Error('useApp outside AppProvider'); return s; };

const T0 = 10 * 60 + 12; // 10:12, Tuesday 8 December
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const ONBOARD: Req = {
  id: 'REQ-3088', kind: 'onboard', title: 'Kavya Menon joins Mon 14 Dec', who: 'HR system · for Arjun Patel', status: 'confirm', opened: '09:30',
  steps: [
    { label: 'Create Microsoft 365 account and mailbox', system: 'Entra ID', state: 'pending' },
    { label: 'Add to Fundraising groups, same as 6 peers', system: 'Entra ID', state: 'pending' },
    { label: 'Salesforce licence (Fundraising profile)', system: 'Salesforce', state: 'pending' },
    { label: 'Laptop to Manchester office for 08:30 Monday', system: 'Device stock', state: 'pending' },
    { label: 'Book day-one setup with the desk', system: 'Calendar', state: 'pending' },
  ],
  updates: [{ time: '09:30', text: 'New starter record arrived from the HR system.' }],
};

const START = (): Pick<Store, 'reqs' | 'ledger' | 'notes' | 'autonomy'> => ({
  reqs: [
    ONBOARD,
    { id: 'REQ-3071', kind: 'access', title: 'Shared drive: Winter Appeal 2026', who: 'Priya Nair', status: 'done', opened: 'Mon 16:02', resolvedBy: 'Illuminaite', minutes: 4,
      steps: [{ label: 'Owner approval', system: 'Teams', state: 'done' }, { label: 'Add to drive', system: 'SharePoint', state: 'done' }], updates: [{ time: 'Mon 16:06', text: 'Access ready.' }] },
  ],
  ledger: [
    { id: 4, time: '09:58', text: 'Re-enrolled MFA for Tom Hughes after a phone upgrade', undo: true },
    { id: 3, time: '09:40', text: 'Answered 18 how-to questions from knowledge; no ticket raised' },
    { id: 2, time: '09:21', text: 'Unlocked 7 accounts after identity checks', undo: true },
    { id: 1, time: '08:05', text: 'Reclaimed 5 unused Salesforce licences from leavers', undo: true },
  ],
  notes: [
    { id: 1, role: 'manager', time: '09:30', text: 'Kavya Menon starts Monday. Confirm her setup so it is ready on day one.' },
    { id: 2, role: 'desk', time: '09:44', text: 'VPN drops: 6 reports in 2 hours, all on client 6.2. Illuminaite grouped them.' },
  ],
  autonomy: { Devices: 2, Access: 1, 'Sign-in and MFA': 3, Spending: 1, 'Personal data': 0 },
});

export function AppProvider({ initialRole = 'employee', children }: { initialRole?: Role; children: ReactNode }) {
  const [role, setRole] = useState<Role>(initialRole);
  const [mins, setMins] = useState(T0);
  const [st, setSt] = useState(START);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const at = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  const now = fmt(mins);
  const nid = () => Date.now() + Math.random();

  const patchReq = (id: string, fn: (r: Req) => Req) => setSt((s) => ({ ...s, reqs: s.reqs.map((r) => (r.id === id ? fn(r) : r)) }));
  const notify = (r: Role, text: string, time: string) => setSt((s) => ({ ...s, notes: [{ id: nid(), role: r, time, text }, ...s.notes] }));
  const log = (text: string, time: string, undo = true) => setSt((s) => ({ ...s, ledger: [{ id: nid(), time, text, undo }, ...s.ledger] }));

  /** Runs a request's steps one by one, then marks it done (or stops at a blocked step). */
  const runSteps = (id: string, n: number, startMin: number, opts: { stopAt?: number; onDone?: (t: string) => void } = {}) => {
    for (let i = 0; i < n; i++) {
      if (opts.stopAt === i) {
        at(400 + i * 900, () => patchReq(id, (r) => ({ ...r, status: 'exception', steps: r.steps.map((x, j) => (j === i ? { ...x, state: 'blocked' } : x)) })));
        return;
      }
      at(300 + i * 900, () => patchReq(id, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, state: 'running' } : x)) })));
      at(900 + i * 900, () => patchReq(id, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, state: 'done' } : x)) })));
    }
    at(1000 + n * 900, () => {
      const t = fmt(startMin + 3);
      patchReq(id, (r) => ({ ...r, status: 'done', resolvedBy: 'Illuminaite', minutes: 3, updates: [...r.updates, { time: t, text: 'Done. Checked that it works.' }] }));
      opts.onDone?.(t);
    });
  };

  const store: Store = {
    role, setRole, now, ...st,
    setAutonomy: (k, v) => setSt((s) => ({ ...s, autonomy: { ...s.autonomy, [k]: v } })),

    /* Flow 1: access request. Priya asks, Arjun approves, Illuminaite runs it. */
    submitAccess: () => {
      const t = fmt(mins + 1); setMins((m) => m + 1);
      const req: Req = {
        id: 'REQ-3102', kind: 'access', title: 'Salesforce: Reports and Dashboards for the Winter Appeal', who: 'Priya Nair', status: 'approval', opened: t,
        steps: [
          { label: 'Manager approval', system: 'Arjun Patel', state: 'running' },
          { label: 'Add to “Fundraising Reports” permission set', system: 'Salesforce', state: 'pending' },
          { label: 'Share the Winter Appeal dashboard folder', system: 'Salesforce', state: 'pending' },
          { label: 'Check Priya can open the dashboard', system: 'Salesforce', state: 'pending' },
        ],
        updates: [{ time: t, text: 'Sent to Arjun Patel for approval.' }],
      };
      setSt((s) => ({ ...s, reqs: [req, ...s.reqs.filter((r) => r.id !== req.id)] }));
      notify('manager', 'Priya Nair asked for Salesforce reports access for the Winter Appeal.', t);
    },
    approve: (id) => {
      const start = mins + 2; const t = fmt(start); setMins(start);
      patchReq(id, (r) => ({ ...r, status: 'running', steps: r.steps.map((x, i) => (i === 0 ? { ...x, state: 'done' } : x)), updates: [...r.updates, { time: t, text: 'Approved by Arjun Patel. Illuminaite is setting it up.' }] }));
      at(3800, () => {
        const done = fmt(start + 3); setMins(start + 3);
        patchReq(id, (r) => ({ ...r, status: 'done', resolvedBy: 'Illuminaite', minutes: 5, steps: r.steps.map((x) => ({ ...x, state: 'done' })), updates: [...r.updates, { time: done, text: 'Access ready. Priya opened the dashboard successfully.' }] }));
        log('Gave Priya Nair Salesforce reports access (approved by Arjun Patel)', done);
        notify('employee', 'Your Salesforce reports access is ready. The Winter Appeal dashboard is in your favourites.', done);
      });
      for (let i = 1; i < 4; i++) {
        at(i * 900, () => patchReq(id, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, state: 'running' } : j < i ? { ...x, state: 'done' } : x)) })));
      }
    },
    reject: (id) => {
      const t = fmt(mins + 1); setMins((m) => m + 1);
      patchReq(id, (r) => ({ ...r, status: 'rejected', updates: [...r.updates, { time: t, text: 'Arjun Patel declined: “Use the shared appeal report instead for now.”' }] }));
      notify('employee', 'Arjun declined your Salesforce request and suggested the shared appeal report.', t);
    },

    /* Flow 2: sign-in after a new phone. The most common ticket type; no person needed. */
    reportSignin: () => {
      const start = mins + 1; const t = fmt(start); setMins(start);
      const req: Req = {
        id: 'REQ-3103', kind: 'signin', title: 'Can’t sign in: MFA prompts go to my old phone', who: 'Priya Nair', status: 'running', opened: t,
        steps: [
          { label: 'Verify it’s Priya: HR record and a code to her personal email', system: 'Identity check', state: 'pending' },
          { label: 'Remove the old phone from MFA', system: 'Entra ID', state: 'pending' },
          { label: 'Send a QR code to enrol the new phone', system: 'Entra ID', state: 'pending' },
          { label: 'Confirm a successful sign-in', system: 'Entra ID', state: 'pending' },
        ],
        updates: [{ time: t, text: 'Illuminaite is fixing this now.' }],
      };
      setSt((s) => ({ ...s, reqs: [req, ...s.reqs.filter((r) => r.id !== req.id)] }));
      runSteps(req.id, 4, start, { onDone: (d) => { log('Re-enrolled MFA for Priya Nair after a phone upgrade', d); setMins(start + 3); } });
    },

    /* Flow 3: onboarding. HR starts it, Arjun confirms, a stock problem goes to Meera. */
    confirmOnboarding: () => {
      const start = mins + 2; const t = fmt(start); setMins(start);
      patchReq('REQ-3088', (r) => ({ ...r, status: 'running', updates: [...r.updates, { time: t, text: 'Arjun Patel confirmed the setup.' }] }));
      runSteps('REQ-3088', 5, start, { stopAt: 3 });
      at(3700, () => {
        const x = fmt(start + 2);
        patchReq('REQ-3088', (r) => ({ ...r, updates: [...r.updates, { time: x, text: 'No laptops in Manchester stock. Sent to the service desk to choose an option.' }] }));
        notify('desk', 'Kavya Menon’s laptop: Manchester has no stock for Monday. Pick an option.', x);
      });
    },
    resolveException: (choice) => {
      const start = mins + 2; const t = fmt(start); setMins(start);
      const text = choice === 'courier' ? 'Meera chose: courier a laptop from London, arrives Fri 11 Dec.' : 'Meera chose: loan laptop from the Manchester pool for week one.';
      patchReq('REQ-3088', (r) => ({ ...r, status: 'running', updates: [...r.updates, { time: t, text }], steps: r.steps.map((s, i) => (i === 3 ? { ...s, state: 'running', label: choice === 'courier' ? 'Courier laptop from London, arrives Fri 11 Dec' : 'Loan laptop from Manchester pool' } : s)) }));
      at(900, () => patchReq('REQ-3088', (r) => ({ ...r, steps: r.steps.map((s, i) => (i === 3 ? { ...s, state: 'done' } : i === 4 ? { ...s, state: 'running' } : s)) })));
      at(1900, () => {
        const d = fmt(start + 2); setMins(start + 2);
        patchReq('REQ-3088', (r) => ({ ...r, status: 'done', resolvedBy: 'Illuminaite + Meera', minutes: 9, steps: r.steps.map((s) => ({ ...s, state: 'done' })), updates: [...r.updates, { time: d, text: 'Everything is ready for Monday 08:30.' }] }));
        log('Set up Kavya Menon’s accounts, licence and laptop for Monday', d);
        notify('manager', 'Kavya Menon is ready for Monday: accounts, Salesforce and laptop sorted.', d);
      });
    },

    undo: (id) => setSt((s) => ({ ...s, ledger: s.ledger.map((e) => (e.id === id ? { ...e, undone: true } : e)) })),
    markRead: (r) => setSt((s) => ({ ...s, notes: s.notes.map((n) => (n.role === r ? { ...n, read: true } : n)) })),
    reset: () => { timers.current.forEach(clearTimeout); timers.current = []; setSt(START()); setMins(T0); },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** What to do next in the demo, so a viewer can follow a request across people. */
export function useGuide(): { text: string; role?: Role; cta?: string } {
  const { role, reqs } = useApp();
  const acc = reqs.find((r) => r.id === 'REQ-3102');
  const onb = reqs.find((r) => r.id === 'REQ-3088');
  if (onb?.status === 'exception') return role === 'desk' ? { text: 'Kavya’s laptop needs a decision from you.' } : { text: 'A stock problem went to the service desk.', role: 'desk', cta: 'Switch to Meera' };
  if (onb?.status === 'running') return { text: 'Illuminaite is setting up Kavya’s accounts.' };
  if (!acc) return role === 'employee' ? { text: 'Try it: ask for Salesforce reports access using the suggestion below the ask box.' } : { text: 'Start as Priya: she needs Salesforce reports access for the Winter Appeal.', role: 'employee', cta: 'Switch to Priya' };
  if (acc.status === 'approval') return role === 'manager' ? { text: 'Approve Priya’s request. Illuminaite does the rest.' } : { text: 'Priya’s request is waiting for her manager.', role: 'manager', cta: 'Switch to Arjun' };
  if (acc.status === 'running') return { text: 'Illuminaite is setting up the access now.' };
  if (onb?.status === 'confirm') return role === 'manager' ? { text: 'Next: confirm Kavya Menon’s setup for Monday.' } : { text: 'Arjun also has a new starter to confirm.', role: 'manager', cta: 'Switch to Arjun' };
  if (onb?.status === 'running') return { text: 'Illuminaite is setting up Kavya’s accounts.' };
  if (role !== 'admin') return { text: 'See how all of this looks to the Head of IT.', role: 'admin', cta: 'Switch to Karthik' };
  return { text: 'That is the full loop: request, approval, action, exception and insight.' };
}

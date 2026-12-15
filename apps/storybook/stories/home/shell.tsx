import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { SidebarTrigger, useSidebar, type SidebarItemStatus } from '@illuminaite/react';
import type { PlanStepStatus } from '@illuminaite/ai';

/* Shared pieces for the Illuminaite home scenarios: bold icons, the top bar, and a tiny run engine. */

const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
export const I = {
  plus: svg(<path d="M12 5v14M5 12h14" />),
  grid: svg(<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>),
  tasks: svg(<><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="m8 12 3 3 5-6" /></>),
  folder: svg(<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />),
  compass: svg(<><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>),
  lock: svg(<><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>),
  laptop: svg(<><rect x="4.5" y="5" width="15" height="10.5" rx="1.5" /><path d="M2.5 19h19" /><path d="m10 8.5 4 4M14 8.5l-4 4" /></>),
  box: svg(<><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>),
  shield: svg(<path d="M12 3 4.5 6v5.5c0 4.4 3.2 8.2 7.5 9 4.3-.8 7.5-4.6 7.5-9V6z" />),
  device: svg(<><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M11 17.5h2" /></>),
  wrench: svg(<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2z" />),
  clock: svg(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  help: svg(<><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></>),
  bell: svg(<><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9" /><path d="M10 19a2 2 0 0 0 4 0" /></>),
  search: svg(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>),
  clip: svg(<path d="m20 11.5-7.6 7.6a5 5 0 0 1-7.1-7.1l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3" />),
  arrow: svg(<path d="M5 12h14M13 6l6 6-6 6" />),
  hotel: svg(<><path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5V20" /><path d="M9 20v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2" /></>),
  list: svg(<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />),
  sun: svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>),
  moon: svg(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />),
  ext: svg(<path d="M7 17 17 7M9 7h8v8" />),
  siren: svg(<><path d="M6 18v-6a6 6 0 0 1 12 0v6" /><path d="M4 18h16v2.5H4zM12 2.5V4M4.5 5l1 1M19.5 5l-1 1" /></>),
  undo: svg(<><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>),
  megaphone: svg(<><path d="M3.5 10v4a1 1 0 0 0 1 1H7l7 4.5V4.5L7 9H4.5a1 1 0 0 0-1 1z" /><path d="M17.5 9a4 4 0 0 1 0 6" /></>),
  chart: svg(<><path d="M4 4v16h16" /><rect x="7.5" y="11" width="3" height="6" rx="1" /><rect x="12.5" y="7" width="3" height="10" rx="1" /><rect x="17.5" y="13" width="1.5" height="4" rx=".75" /></>),
  users: svg(<><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></>),
  key: svg(<><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M16 7l2.5 2.5M14 9l2 2" /></>),
  cloud: svg(<path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.2 18.5z" />),
  book: svg(<><path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h13v14h-13a2 2 0 0 0-2 2z" /><path d="M4.5 19.5a2 2 0 0 0 2 2h13v-4" /></>),
  table: svg(<><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10" /></>),
  compare: svg(<><path d="M8 3.5v17M16 3.5v17" /><path d="m4.5 7 3.5-3.5L11.5 7M12.5 17l3.5 3.5 3.5-3.5" /></>),
  filter: svg(<path d="M3.5 5h17l-6.5 8v6l-4 1.5V13z" />),
  route: svg(<><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" /></>),
  pen: svg(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>),
  mic: svg(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>),
  at: svg(<><circle cx="12" cy="12" r="4" /><path d="M16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-3.5 7.1" /></>),
  check: svg(<path d="M20 6 9 17l-5-5" />),
  pulse: svg(<path d="M3 12h4l2.5-6 5 12L17 12h4" />),
  server: svg(<><rect x="3.5" y="4" width="17" height="7" rx="2" /><rect x="3.5" y="13" width="17" height="7" rx="2" /><path d="M7.5 7.5h.01M7.5 16.5h.01" /></>),
};

export function TopBar({ mode, setMode, crumbs }: { mode: 'light' | 'dark'; setMode: (m: 'light' | 'dark') => void; crumbs: string[] }) {
  const s = useSidebar();
  return (
    <header className="hm-top">
      {s.isMobile && <SidebarTrigger />}
      <nav className="hm-crumb" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (i === crumbs.length - 1 ? <b key={c}>{c}</b> : <span key={c} className="hm-crumb-part">{c}<span aria-hidden className="hm-crumb-sep">/</span></span>))}
      </nav>
      <span className="hm-grow" />
      <button type="button" className="hm-search"><span className="hm-ico">{I.search}</span>Search anything<kbd>⌘K</kbd></button>
      <div className="hm-mode" role="group" aria-label="Theme">
        <button type="button" aria-pressed={mode === 'light'} aria-label="Light theme" onClick={() => setMode('light')}>{I.sun}</button>
        <button type="button" aria-pressed={mode === 'dark'} aria-label="Dark theme" onClick={() => setMode('dark')}>{I.moon}</button>
      </div>
      <button type="button" className="hm-iconbtn" aria-label="Notifications, 2 new">{I.bell}<span className="hm-bell-badge" aria-hidden>2</span></button>
      <span className="hm-me"><span className="hm-avatar">SR</span><span className="hm-me-name">Srikanth R</span></span>
    </header>
  );
}

/* ---------------------------------------------------------------- scenario contract */

export interface ScenarioStatus { status?: SidebarItemStatus; label?: string }
export interface ScenarioProps {
  /** Reports the live state to the sidebar's Recent list. */
  onStatus: (s: ScenarioStatus) => void;
}

/* ---------------------------------------------------------------- run engine */

export interface RunStep { id: string; status: PlanStepStatus; statusLabel?: string; rev: number }
export type Phase = 'draft' | 'running' | 'done';

export function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return useCallback((ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); }, []);
}

/** Steps run one after another: running for `dur`, then done with an optional label. */
export function useRun<S extends RunStep>(initial: S[]) {
  const [steps, setSteps] = useState<S[]>(initial);
  const [phase, setPhase] = useState<Phase>('draft');
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const at = useTimers();
  const patch = (id: string, p: Partial<S>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...p, rev: s.rev + 1 } : s)));
  const firstReview = () => steps.find((s) => s.status === 'review');

  const run = (opts: { dur?: number; gap?: number; labels?: Record<string, string>; onStart?: (id: string) => void; onDone?: (id: string) => void; onFinish?: () => void } = {}) => {
    const { dur = 1100, gap = 400, labels = {}, onStart, onDone, onFinish } = opts;
    const order = steps.filter((s) => s.status !== 'skipped').map((s) => s.id);
    setPhase('running');
    setProgress(0.04);
    order.forEach((id, i) => {
      const t = 250 + i * (dur + gap);
      at(t, () => { setSteps((all) => all.map((s) => (s.id === id ? { ...s, status: 'running', statusLabel: undefined } : s))); onStart?.(id); });
      at(t + dur, () => {
        setSteps((all) => all.map((s) => (s.id === id ? { ...s, status: 'done', statusLabel: labels[id] ?? 'Done' } : s)));
        setProgress((i + 1) / order.length);
        onDone?.(id);
      });
    });
    at(250 + order.length * (dur + gap), () => { setPhase('done'); onFinish?.(); });
  };
  return { steps, setSteps, patch, phase, setPhase, progress, run, firstReview, at };
}

/** A clock that reads like a real morning. */
export const clock = (base: string, addMin: number) => {
  const [h = 0, m = 0] = base.split(':').map(Number);
  const t = h * 60 + m + addMin;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

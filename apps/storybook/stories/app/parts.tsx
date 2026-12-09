import { useEffect, type ReactNode } from 'react';
import { Button } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { PEOPLE, useApp, useGuide, type Persona, type Step } from './store';

/** The written summary at the top of a lens. Reasoning shown as a short user-facing brief. */
export function Brief({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="in-brief" aria-label="Illuminaite’s summary">
      <AgentMark size="md" />
      <div><p>{children}</p>{actions && <div className="it-row">{actions}</div>}</div>
    </section>
  );
}

export function LensHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="in-head">
      <p className="in-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="ap-steps">
      {steps.map((st) => (
        <li key={st.label} data-state={st.state}>
          <span className="ap-dot" aria-hidden>{st.state === 'done' ? I.check : null}</span>
          <span>{st.label}</span>
          <span className="ap-sys">{st.owner}</span>
        </li>
      ))}
    </ol>
  );
}

export function Inbox({ who }: { who: Persona }) {
  const { notes, markRead } = useApp();
  useEffect(() => () => markRead(who), [who]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = notes.filter((n) => n.to === who && !n.read).slice(0, 2);
  if (!mine.length) return null;
  return (
    <ul className="ap-notes" aria-label="New for you">
      {mine.map((n) => <li key={n.id}><span className="ap-note-ico">{I.bell}</span><span>{n.text}</span><time>{n.time}</time></li>)}
    </ul>
  );
}

export function Guide() {
  const g = useGuide();
  const { go, reset } = useApp();
  return (
    <div className="ap-guide" role="status">
      <span className="ap-guide-tag">Demo</span>
      <span className="ap-guide-text">{g.text}</span>
      {g.to && <Button size="sm" variant="highlight" iconEnd={I.arrow} onPress={() => go(g.to![0], g.to![1])}>{g.cta}</Button>}
      <button type="button" className="it-undo" onClick={reset}>Restart</button>
    </div>
  );
}

export function PersonaSelect() {
  const { persona, setPersona, notes } = useApp();
  const unread = (p: Persona) => notes.filter((n) => n.to === p && !n.read).length;
  return (
    <label className="in-persona">
      <span>View as</span>
      <select value={persona} onChange={(e) => setPersona(e.target.value as Persona)}>
        {(Object.keys(PEOPLE) as Persona[]).map((p) => (
          <option key={p} value={p}>{p === 'tour' ? 'Tour: every lens' : `${PEOPLE[p].name} · ${PEOPLE[p].title}`}{unread(p) ? ` (${unread(p)} new)` : ''}</option>
        ))}
      </select>
    </label>
  );
}

export function Meter({ value, max = 100, label }: { value: number; max?: number; label: string }) {
  return <span className="in-meter" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}><span style={{ width: `${(value / max) * 100}%` }} /></span>;
}

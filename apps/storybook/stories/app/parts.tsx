import type { ReactNode } from 'react';
import { Button, Tag, type TagTone } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { PEOPLE, useApp, useGuide, type Req, type Role } from './store';

const STATUS: Record<Req['status'], { label: string; tone: TagTone }> = {
  approval: { label: 'Waiting for approval', tone: 'warning' },
  confirm: { label: 'Needs your confirmation', tone: 'warning' },
  running: { label: 'In progress', tone: 'highlight' },
  exception: { label: 'Needs a person', tone: 'warning' },
  done: { label: 'Done', tone: 'success' },
  rejected: { label: 'Declined', tone: 'neutral' },
};

/** A request as everyone sees it: status, live steps and the latest update. */
export function ReqCard({ r, compact, actions }: { r: Req; compact?: boolean; actions?: ReactNode }) {
  const s = STATUS[r.status];
  const last = r.updates.at(-1);
  return (
    <article className="ap-req" data-status={r.status}>
      <header className="ap-req-head">
        <span className="it-id">{r.id}</span>
        <Tag tone={s.tone}>{s.label}</Tag>
        {r.status === 'running' && <AgentMark size="sm" state="working" />}
        <span className="hm-grow" />
        <span className="it-count">{r.opened}</span>
      </header>
      <h3>{r.title}</h3>
      {!compact && (
        <ol className="ap-steps">
          {r.steps.map((st) => (
            <li key={st.label} data-state={st.state}>
              <span className="ap-dot" aria-hidden>{st.state === 'done' ? I.check : null}</span>
              <span>{st.label}</span>
              <span className="ap-sys">{st.system}</span>
            </li>
          ))}
        </ol>
      )}
      {last && <p className="ap-last"><b>{last.time}</b> {last.text}</p>}
      {r.status === 'done' && r.minutes && <p className="ap-meta">Resolved by {r.resolvedBy} in {r.minutes} minutes</p>}
      {actions && <div className="it-row">{actions}</div>}
    </article>
  );
}

export function Guide() {
  const g = useGuide();
  const { setRole, reset } = useApp();
  return (
    <div className="ap-guide" role="status">
      <span className="ap-guide-tag">Demo</span>
      <span className="ap-guide-text">{g.text}</span>
      {g.role && <Button size="sm" variant="highlight" iconEnd={I.arrow} onPress={() => setRole(g.role!)}>{g.cta}</Button>}
      <button type="button" className="it-undo" onClick={reset}>Restart</button>
    </div>
  );
}

export function Inbox({ role }: { role: Role }) {
  const { notes } = useApp();
  const mine = notes.filter((n) => n.role === role).slice(0, 3);
  if (!mine.length) return null;
  return (
    <ul className="ap-notes" aria-label="Updates for you">
      {mine.map((n) => (
        <li key={n.id} data-read={n.read || undefined}><span className="ap-note-ico">{I.bell}</span><span>{n.text}</span><time>{n.time}</time></li>
      ))}
    </ul>
  );
}

export function RoleSwitch() {
  const { role, setRole, notes } = useApp();
  return (
    <div className="ap-roles" role="radiogroup" aria-label="Viewing as">
      <span className="ap-roles-l">Viewing as</span>
      {(Object.keys(PEOPLE) as Role[]).map((r) => {
        const unread = notes.filter((n) => n.role === r && !n.read).length;
        return (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => setRole(r)} title={`${PEOPLE[r].name}, ${PEOPLE[r].title}`}>
            <span className="hm-avatar ap-av">{PEOPLE[r].initials}</span>
            <span className="ap-role-n">{PEOPLE[r].first}</span>
            {unread > 0 && role !== r && <span className="ap-badge" aria-label={`${unread} new`}>{unread}</span>}
          </button>
        );
      })}
    </div>
  );
}

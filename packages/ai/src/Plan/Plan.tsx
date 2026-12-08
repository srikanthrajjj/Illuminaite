import { type HTMLAttributes, type ReactNode } from 'react';
import { IconTile, Tag } from '@illuminaite/react';
import { AgentMark, type AgentMarkState } from '../StreamingMessage/StreamingMessage.js';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const check = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>;
const chev = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>;
const pen = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>;
const shield = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>;

/* ---------------------------------------------------------------- AskEcho */

export interface AskEchoProps extends HTMLAttributes<HTMLDivElement> {
  /** What the person asked, echoed back so the page reads as a conversation. */
  children: ReactNode;
  label?: string;
  onEdit?: () => void;
}
export function AskEcho({ children, label = 'You', onEdit, className, ...rest }: AskEchoProps) {
  return (
    <div {...rest} className={cx('ill-ask', className)}>
      <span className="ill-ask__who">{label}</span>
      <span className="ill-ask__text">{children}</span>
      {onEdit && <button type="button" className="ill-ask__edit" aria-label="Edit request" onClick={onEdit}>{pen}</button>}
    </div>
  );
}

/* ---------------------------------------------------------------- AgentByline */

export interface AgentBylineProps extends HTMLAttributes<HTMLDivElement> {
  name?: string;
  /** e.g. "Working across IT Security, IT Services and Travel". */
  context?: ReactNode;
  state?: AgentMarkState;
  children?: ReactNode;
}
/** The agent's name and what it is doing, followed by its message. */
export function AgentByline({ name = 'Illuminaite', context, state = 'idle', children, className, ...rest }: AgentBylineProps) {
  return (
    <div {...rest} className={cx('ill-byline', className)}>
      <div className="ill-byline__head">
        <AgentMark size="sm" state={state} />
        <b>{name}</b>
        {context && <span className="ill-byline__ctx">{context}</span>}
      </div>
      {children && <p className="ill-byline__msg">{children}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- PlanCard */

export interface PlanCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** Breadcrumb-style facts under the title. */
  meta?: ReactNode[];
  /** Status in the corner, e.g. "Draft plan". */
  badge?: ReactNode;
  /** Left side of the footer, e.g. time saved. */
  note?: ReactNode;
  noteIcon?: ReactNode;
  /** Right side of the footer, usually the launch button. */
  action?: ReactNode;
  /** Shown while the plan runs: 0..1. */
  progress?: number;
  children: ReactNode;
}
/** A plan the agent drafted: a hero panel holding step tiles, with one clear action. */
export function PlanCard({ title, meta, badge, note, noteIcon, action, progress, children, className, ...rest }: PlanCardProps) {
  return (
    <section {...rest} className={cx('ill-plan', className)} data-running={progress !== undefined && progress < 1 ? true : undefined}>
      <div className="ill-plan__head">
        <div className="ill-plan__titles">
          <h2 className="ill-plan__title">{title}</h2>
          {meta && <p className="ill-plan__meta">{meta.map((m, i) => <span key={i}>{m}</span>)}</p>}
        </div>
        {badge && <span className="ill-plan__badge">{badge}</span>}
      </div>
      <ol className="ill-plan__steps">{children}</ol>
      {(note || action) && (
        <div className="ill-plan__foot">
          {progress !== undefined && <span className="ill-plan__progress" style={{ ['--p' as string]: progress }} aria-hidden />}
          {note && <span className="ill-plan__note">{noteIcon && <span className="ill-plan__note-icon" aria-hidden>{noteIcon}</span>}{note}</span>}
          {action && <span className="ill-plan__action">{action}</span>}
        </div>
      )}
    </section>
  );
}

export type PlanStepStatus = 'ready' | 'review' | 'running' | 'done' | 'blocked' | 'skipped';
const STATUS_LABEL: Record<PlanStepStatus, string> = { ready: 'Ready', review: 'Needs review', running: 'Running', done: 'Done', blocked: 'Blocked', skipped: 'Skipped' };
const STATUS_TONE = { ready: 'neutral', review: 'highlight', running: 'neutral', done: 'success', blocked: 'danger', skipped: 'neutral' } as const;

export interface PlanStepProps {
  index: number;
  icon: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  status?: PlanStepStatus;
  statusLabel?: string;
  /** Who does this step, e.g. "IT Security". */
  owner?: ReactNode;
  onPress?: () => void;
  selected?: boolean;
  /** Bumps to replay the "changed" flash when the agent edits this step. */
  revision?: number;
}
export function PlanStep({ index, icon, title, detail, status = 'ready', statusLabel, owner, onPress, selected, revision }: PlanStepProps) {
  const label = statusLabel ?? STATUS_LABEL[status];
  const body = (
    <>
      <span className="ill-step__top">
        <span className="ill-step__tile">
          <IconTile size="md" tone={status === 'done' ? 'success' : status === 'review' ? 'highlight' : 'neutral'}>{status === 'done' ? check : icon}</IconTile>
          {status === 'running' && <span className="ill-step__ring" aria-hidden />}
        </span>
        <span className="ill-step__index">{String(index).padStart(2, '0')}</span>
        {onPress && <span className="ill-step__chev">{chev}</span>}
      </span>
      <span className="ill-step__title">{title}</span>
      {detail && <span className="ill-step__detail" key={revision}>{detail}</span>}
      <span className="ill-step__foot">
        <Tag tone={STATUS_TONE[status]} className="ill-step__status" key={status}>{label}</Tag>
        {owner && <span className="ill-step__owner">{owner}</span>}
      </span>
    </>
  );
  return (
    <li className="ill-step" data-status={status} data-selected={selected || undefined} data-rev={revision}>
      {onPress ? (
        <button type="button" className="ill-step__btn" onClick={onPress} aria-pressed={selected} aria-label={undefined}>{body}</button>
      ) : <div className="ill-step__btn">{body}</div>}
    </li>
  );
}

/* ---------------------------------------------------------------- TeamList */

export interface TeamListProps extends HTMLAttributes<HTMLUListElement> {
  teams: { name: ReactNode; role?: ReactNode; icon: ReactNode; state?: 'idle' | 'working' | 'done' | 'waiting' }[];
}
/** Who is working together on this, and where each one is. */
export function TeamList({ teams, className, ...rest }: TeamListProps) {
  return (
    <ul {...rest} className={cx('ill-teams', className)}>
      {teams.map((t, i) => (
        <li key={i} data-state={t.state ?? 'idle'}>
          <IconTile size="sm" tone="neutral">{t.icon}</IconTile>
          <span className="ill-teams__text"><b>{t.name}</b>{t.role && <span>{t.role}</span>}</span>
          <span className="ill-teams__state" role="img" aria-label={t.state === "done" ? "Done" : t.state === "working" ? "Working" : t.state === "waiting" ? "Waiting" : "Not started"}>
            {t.state === 'done' ? check : t.state === 'working' ? <span className="ill-teams__spin" /> : t.state === 'waiting' ? <span className="ill-teams__wait" /> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- ControlNote */

export function ControlNote({ title = 'You stay in control', children, className, ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & { title?: ReactNode }) {
  return (
    <div {...rest} className={cx('ill-control', className)} role="note">
      <span className="ill-control__head"><span className="ill-control__icon">{shield}</span>{title}</span>
      <span className="ill-control__body">{children}</span>
    </div>
  );
}

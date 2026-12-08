import { type HTMLAttributes, type ReactNode } from 'react';
import { IconTile, Tag, type TagTone } from '@illuminaite/react';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const tick = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>;
const cross = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>;
const ext = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M9 7h8v8" /></svg>;

/* ---------------------------------------------------------------- AnswerCard */

export interface AnswerSource {
  /** Record number or short id, e.g. "KB0012044". */
  id: string;
  title: ReactNode;
  /** What kind of record, e.g. "Knowledge", "Catalog", "Table". */
  kind?: string;
  href?: string;
}

export interface AnswerCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  icon?: ReactNode;
  /** How sure the agent is, always as words, e.g. { label: 'High confidence', tone: 'success' }. */
  confidence?: { label: ReactNode; tone?: TagTone };
  /** A chart, table or form shown under the answer. */
  visual?: ReactNode;
  sources?: AnswerSource[];
  actions?: ReactNode;
  /** Small print under the actions, e.g. where the data came from. */
  footnote?: ReactNode;
  /** Heading level of the title. Default 2, for a card that sits under the page title. */
  headingLevel?: 2 | 3 | 4;
  children?: ReactNode;
}

/** A grounded answer: the claim, an optional visual, and the records it came from. */
export function AnswerCard({ title, icon, confidence, visual, sources, actions, footnote, headingLevel = 2, children, className, ...rest }: AnswerCardProps) {
  const H = `h${headingLevel}` as 'h2';
  return (
    <article {...rest} className={cx('ill-answer', className)}>
      <header className="ill-answer__head">
        {icon && <IconTile tone="highlight" size="md">{icon}</IconTile>}
        <H className="ill-answer__title">{title}</H>
        {confidence && <Tag tone={confidence.tone ?? 'neutral'} className="ill-answer__conf">{confidence.label}</Tag>}
      </header>
      {children && <div className="ill-answer__body">{children}</div>}
      {visual && <div className="ill-answer__visual">{visual}</div>}
      {sources && sources.length > 0 && (
        <div className="ill-answer__sources">
          <span className="ill-answer__label">Sources</span>
          <ol>
            {sources.map((s, i) => {
              const inner = (
                <>
                  <span className="ill-answer__n">{i + 1}</span>
                  <span className="ill-answer__src">
                    <b>{s.title}</b>
                    <span>{s.kind ? `${s.kind} · ` : ''}<span className="ill-answer__id">{s.id}</span></span>
                  </span>
                  {s.href && <span className="ill-answer__ext">{ext}</span>}
                </>
              );
              return <li key={s.id}>{s.href ? <a href={s.href} target="_blank" rel="noreferrer">{inner}</a> : <span className="ill-answer__srcrow">{inner}</span>}</li>;
            })}
          </ol>
        </div>
      )}
      {(actions || footnote) && (
        <footer className="ill-answer__foot">
          {footnote && <span className="ill-answer__note">{footnote}</span>}
          {actions && <div className="ill-answer__actions">{actions}</div>}
        </footer>
      )}
    </article>
  );
}

/** An inline citation marker that points at a numbered source. */
export function Cite({ n, label }: { n: number; label?: string }) {
  return <sup className="ill-cite" aria-label={label ?? `Source ${n}`}>{n}</sup>;
}

/* ---------------------------------------------------------------- ApprovalChain */

export type ApprovalState = 'done' | 'current' | 'pending' | 'rejected' | 'skipped';
export interface ApprovalStepData {
  id: string;
  name: ReactNode;
  role?: ReactNode;
  /** Two letters for a person; leave out and pass icon for a system step. */
  initials?: string;
  icon?: ReactNode;
  state: ApprovalState;
  /** e.g. "10:14" or "Usually 2 hours". */
  time?: ReactNode;
  note?: ReactNode;
}
export interface ApprovalChainProps extends HTMLAttributes<HTMLOListElement> {
  steps: ApprovalStepData[];
  label?: string;
}

const STATE_LABEL: Record<ApprovalState, string> = { done: 'Approved', current: 'Waiting', pending: 'Next', rejected: 'Declined', skipped: 'Skipped' };

/** Who signs off, in order. The connector fills as each approval lands. */
export function ApprovalChain({ steps, label = 'Approvals', className, ...rest }: ApprovalChainProps) {
  return (
    <ol {...rest} className={cx('ill-chain', className)} aria-label={label}>
      {steps.map((s) => (
        <li key={s.id} className="ill-chain__step" data-state={s.state}>
          <span className="ill-chain__node" aria-hidden>
            {s.initials ? <span className="ill-chain__initials">{s.initials}</span> : s.icon}
            {(s.state === 'done' || s.state === 'rejected') && <span className="ill-chain__badge">{s.state === 'done' ? tick : cross}</span>}
          </span>
          <span className="ill-chain__text">
            <span className="ill-chain__name">{s.name}</span>
            {s.role && <span className="ill-chain__role">{s.role}</span>}
            {s.note && <span className="ill-chain__note">{s.note}</span>}
          </span>
          <span className="ill-chain__state">
            <span className="ill-chain__pill">{STATE_LABEL[s.state]}</span>
            {s.time && <span className="ill-chain__time">{s.time}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

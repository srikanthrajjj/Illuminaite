import { type HTMLAttributes, type ReactNode } from 'react';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------------------------------------------------------------- IconTile */

export type IconTileTone = 'neutral' | 'highlight' | 'panel' | 'accent' | 'success' | 'warning' | 'danger';
export interface IconTileProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: IconTileTone;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}
/** A rounded square that holds a line icon. The house style for icons: bold strokes, boxed, never floating. */
export function IconTile({ tone = 'neutral', size = 'md', className, children, ...rest }: IconTileProps) {
  return <span {...rest} aria-hidden={rest['aria-label'] ? undefined : true} className={cx('ill-tile', className)} data-tone={tone} data-size={size}>{children}</span>;
}

/* ---------------------------------------------------------------- PageHeader */

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Right-aligned, on the eyebrow line (e.g. a date). */
  meta?: ReactNode;
  actions?: ReactNode;
}
export function PageHeader({ eyebrow, title, subtitle, meta, actions, className, ...rest }: PageHeaderProps) {
  return (
    <header {...rest} className={cx('ill-pagehead', className)}>
      {(eyebrow || meta) && <div className="ill-pagehead__top"><span className="ill-eyebrow">{eyebrow}</span>{meta && <span className="ill-pagehead__meta">{meta}</span>}</div>}
      <div className="ill-pagehead__row">
        <h1 className="ill-pagehead__title">{title}</h1>
        {actions && <div className="ill-pagehead__actions">{actions}</div>}
      </div>
      {subtitle && <p className="ill-pagehead__sub">{subtitle}</p>}
    </header>
  );
}

/** Small uppercase label above a group. */
export function Eyebrow({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={cx('ill-eyebrow', className)} />;
}

/* ---------------------------------------------------------------- Stat */

export interface StatProps extends HTMLAttributes<HTMLDivElement> {
  value: ReactNode;
  label: ReactNode;
}
/** A big number with a label. The value re-animates when it changes. */
export function Stat({ value, label, className, ...rest }: StatProps) {
  return (
    <div {...rest} className={cx('ill-stat', className)}>
      <span className="ill-stat__value" key={String(value)}>{value}</span>
      <span className="ill-stat__label">{label}</span>
    </div>
  );
}

export interface StatCardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow?: ReactNode;
  title?: ReactNode;
  tone?: 'highlight' | 'neutral' | 'panel';
  children?: ReactNode;
}
/** A soft card for a headline and a row of stats. */
export function StatCard({ eyebrow, title, tone = 'highlight', className, children, ...rest }: StatCardProps) {
  return (
    <section {...rest} className={cx('ill-statcard', className)} data-tone={tone}>
      {eyebrow && <span className="ill-eyebrow">{eyebrow}</span>}
      {title && <p className="ill-statcard__title">{title}</p>}
      {children && <div className="ill-statcard__stats">{children}</div>}
    </section>
  );
}

/* ---------------------------------------------------------------- KeyValueList */

export interface KeyValueListProps extends HTMLAttributes<HTMLDListElement> {
  items: { label: ReactNode; value: ReactNode; changed?: boolean }[];
}
/** Label and value rows. A changed value flashes once. */
export function KeyValueList({ items, className, ...rest }: KeyValueListProps) {
  return (
    <dl {...rest} className={cx('ill-kv', className)}>
      {items.map((it, i) => (
        <div key={i} className="ill-kv__row" data-changed={it.changed || undefined}>
          <dt>{it.label}</dt>
          <dd key={it.changed ? String(it.value) : undefined}>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------------------------------------------------------------- Tag and Chip */

export type TagTone = 'neutral' | 'highlight' | 'success' | 'warning' | 'danger' | 'panel';
export function Tag({ tone = 'neutral', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: TagTone }) {
  return <span {...rest} className={cx('ill-tag', className)} data-tone={tone} />;
}

export interface ChipProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'onClick'> {
  onPress?: () => void;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
}
/** An outlined pill for suggestions and quick actions. */
export function Chip({ onPress, icon, selected, disabled, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx('ill-chip', className)}
      aria-pressed={selected === undefined ? undefined : selected}
      disabled={disabled}
      onClick={onPress}
    >
      {icon && <span className="ill-chip__icon" aria-hidden>{icon}</span>}
      {children}
    </button>
  );
}

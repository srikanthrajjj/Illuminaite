import { useId, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------------------------------------------------------------- BarList */

export interface BarListItem {
  label: string;
  value: number;
  /** Optional comparison value (e.g. last week), drawn as a tick. */
  previous?: number;
  /** Shown after the label, e.g. a "Breaching" tag. Identity never relies on colour. */
  flag?: ReactNode;
  /** Extra lines for the tooltip. */
  detail?: ReactNode;
}

export interface BarListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  items: BarListItem[];
  /** Upper bound of the scale. Defaults to the largest value (or target) rounded up. */
  max?: number;
  format?: (v: number) => string;
  /** A reference value drawn as a hairline, e.g. an SLA target. */
  target?: { value: number; label: string };
  /** Show the comparison ticks. A legend appears when they are on. */
  showPrevious?: boolean;
  previousLabel?: string;
  currentLabel?: string;
  /** Accessible name of the chart. */
  label: string;
}

/**
 * Horizontal bars for ranking one measure. One hue, value at the tip, a hover tooltip per row,
 * and an optional target line and comparison ticks (with a legend when shown).
 */
export function BarList({
  items, max, format = (v) => String(v), target, showPrevious = false, previousLabel = 'Previous', currentLabel = 'Current', label, className, ...rest
}: BarListProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const top = Math.max(...items.map((i) => Math.max(i.value, i.previous ?? 0)), target?.value ?? 0);
  const scale = max ?? niceCeil(top);
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / scale) * 100))}%`;

  return (
    <div {...rest} className={cx('ill-bars', className)} role="figure" aria-labelledby={`${id}-l`}>
      <span id={`${id}-l`} className="ill-bars__sr">{label}</span>
      {(showPrevious || target) && (
        <div className="ill-bars__legend" aria-hidden>
          {showPrevious && <><span className="ill-bars__key" data-k="cur" />{currentLabel}<span className="ill-bars__key" data-k="prev" />{previousLabel}</>}
          {target && <><span className="ill-bars__key" data-k="target" />{target.label}</>}
        </div>
      )}
      <ul className="ill-bars__rows" style={{ '--ill-target': target ? pct(target.value) : undefined } as CSSProperties} data-target={target ? true : undefined} data-prev={showPrevious || undefined}>
        {items.map((it, i) => (
          <li
            key={it.label}
            className="ill-bars__row"
            data-hover={hover === i || undefined}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={0}
            aria-label={`${it.label}: ${format(it.value)}${showPrevious && it.previous !== undefined ? `, ${previousLabel.toLowerCase()} ${format(it.previous)}` : ''}`}
            style={{ '--ill-v': pct(it.value), '--ill-p': it.previous !== undefined ? pct(it.previous) : undefined, animationDelay: `${i * 50}ms` } as CSSProperties}
          >
            <span className="ill-bars__name"><span className="ill-bars__text">{it.label}</span>{it.flag}</span>
            <span className="ill-bars__track">
              <span className="ill-bars__bar" />
              {showPrevious && it.previous !== undefined && <span className="ill-bars__prev" />}
              <span className="ill-bars__val">{format(it.value)}</span>
            </span>
            {hover === i && (
              <span className="ill-bars__tip" role="tooltip">
                <b>{it.label}</b>
                <span><i data-k="cur" />{currentLabel} <b>{format(it.value)}</b></span>
                {it.previous !== undefined && <span><i data-k="prev" />{previousLabel} <b>{format(it.previous)}</b></span>}
                {it.detail && <span className="ill-bars__tip-detail">{it.detail}</span>}
              </span>
            )}
          </li>
        ))}
      </ul>
      {target && <div className="ill-bars__axis" aria-hidden><span>0</span><span style={{ insetInlineStart: pct(target.value) } as CSSProperties}>{format(target.value)}</span><span>{format(scale)}</span></div>}
    </div>
  );
}

function niceCeil(v: number) {
  if (v <= 0) return 1;
  const want = v * 1.1; // leave room for the value at the tip
  const p = 10 ** Math.floor(Math.log10(want));
  const n = want / p;
  const step = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => x >= n) ?? 10;
  return step * p;
}

/* ---------------------------------------------------------------- DataTable */

export interface DataTableProps extends HTMLAttributes<HTMLTableElement> {
  columns: { key: string; label: ReactNode; align?: 'start' | 'end' }[];
  rows: Record<string, ReactNode>[];
  caption?: ReactNode;
}
/** A quiet, readable table: the table view behind every chart. */
export function DataTable({ columns, rows, caption, className, ...rest }: DataTableProps) {
  return (
    <table {...rest} className={cx('ill-table', className)}>
      {caption && <caption>{caption}</caption>}
      <thead><tr>{columns.map((c) => <th key={c.key} scope="col" data-align={c.align}>{c.label}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{columns.map((c) => <td key={c.key} data-align={c.align}>{r[c.key]}</td>)}</tr>)}</tbody>
    </table>
  );
}

/* ---------------------------------------------------------------- ActivityFeed */

export type ActivityTone = 'neutral' | 'agent' | 'success' | 'warning' | 'danger';
export interface ActivityFeedProps extends HTMLAttributes<HTMLOListElement> {
  items: { id: string | number; time: string; text: ReactNode; tone?: ActivityTone }[];
}
/** Newest first. New entries slide in; the marker shape echoes the agent mark. */
export function ActivityFeed({ items, className, ...rest }: ActivityFeedProps) {
  return (
    <ol {...rest} className={cx('ill-feed', className)} aria-live="polite">
      {items.map((it) => (
        <li key={it.id} data-tone={it.tone ?? 'neutral'}>
          <span className="ill-feed__mark" aria-hidden />
          <span className="ill-feed__text">{it.text}</span>
          <time className="ill-feed__time">{it.time}</time>
        </li>
      ))}
    </ol>
  );
}

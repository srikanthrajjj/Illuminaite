import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Button } from '@illuminaite/react';
import type { StreamStatus } from '../stream/useTextStream.js';

export interface StreamStep {
  id: string;
  label: ReactNode;
  status: 'running' | 'done' | 'error';
}

export interface StreamSource {
  title: string;
  href?: string;
  /** Short origin, such as a domain or system name. */
  meta?: string;
}

export interface StreamingMessageProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onCopy'> {
  text: string;
  status: StreamStatus;
  /** Who is speaking, shown beside the agent mark. */
  author?: ReactNode;
  error?: Error | null;
  /** Model reasoning. Shown live while thinking, then folded behind "Thought for Ns". */
  reasoning?: string;
  /** Tool calls or work steps, such as "Searching incidents". */
  steps?: StreamStep[];
  /** Citations shown under the answer once it is complete. */
  sources?: StreamSource[];
  onStop?: () => void;
  onRetry?: () => void;
  /** Called after the built-in copy action writes the text to the clipboard. */
  onCopy?: (text: string) => void;
  /** Extra actions in the toolbar shown once complete. */
  actions?: ReactNode;
  /** Rendered under the message once complete. */
  footer?: ReactNode;
  stopLabel?: string;
  retryLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  interruptedLabel?: string;
  thinkingLabel?: string;
  /** Formats the folded reasoning label from the thinking time in seconds. */
  thoughtLabel?: (seconds: number) => string;
}

interface Segment { id: number; s: string }
const LIVE_LIMIT = 120;

/**
 * Splits growing text into word segments so only new words animate in.
 * Older segments settle into a plain string to keep the DOM small.
 */
function useRevealSegments(text: string) {
  const st = useRef({ text: '', settled: '', segs: [] as Segment[], n: 0 });
  const cur = st.current;
  if (text !== cur.text) {
    if (!text.startsWith(cur.text)) {
      cur.settled = text; cur.segs = [];
    } else {
      for (const w of text.slice(cur.text.length).match(/\s*\S+\s*|\s+/g) ?? []) cur.segs.push({ id: cur.n++, s: w });
      if (cur.segs.length > LIVE_LIMIT) {
        const old = cur.segs.splice(0, cur.segs.length - LIVE_LIMIT / 2);
        cur.settled += old.map((x) => x.s).join('');
      }
    }
    cur.text = text;
  }
  return { settled: cur.settled, segs: cur.segs };
}

/** Measures how long the model thought before its first visible token. */
function useThinkingTime(status: StreamStatus, hasText: boolean) {
  const started = useRef<number | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (status === 'streaming' && !hasText) { started.current ??= Date.now(); setSeconds(null); }
    if (hasText && started.current !== null) {
      setSeconds(Math.max(1, Math.round((Date.now() - started.current) / 1000)));
      started.current = null;
    }
  }, [status, hasText]);
  return seconds;
}

const CopyIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden><rect x="5.5" y="5.5" width="8" height="8" rx="2" /><path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" /></svg>
);
const CheckIcon = () => (<svg viewBox="0 0 16 16" aria-hidden><path d="m3.5 8.5 3 3 6-7" /></svg>);
const RetryIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.5v3h-3" /></svg>
);
const Chevron = () => (<svg viewBox="0 0 16 16" aria-hidden><path d="m6 4 4 4-4 4" /></svg>);

export type AgentMarkState = 'idle' | 'working' | 'error';

/**
 * Illuminaite's agent mark, "Facet": an accent tile with a cut diamond.
 * Still when idle. While working, the cut turns in quarter steps, so motion
 * always means "something is happening". Flat fills only, no gradient or glow.
 * The cut is a true mask, so the mark sits correctly on any surface.
 */
export function AgentMark({ state = 'idle', size = 'md', label }: { state?: AgentMarkState; size?: 'sm' | 'md' | 'lg'; label?: string }) {
  const maskId = `ill-mark-${useId().replace(/:/g, '')}`;
  return (
    <svg
      className="ill-mark" data-state={state} data-size={size} viewBox="0 0 32 32"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      <mask id={maskId}>
        <rect width="32" height="32" fill="white" />
        <g className="ill-mark__cut">
          <rect x="11" y="11" width="10" height="10" rx="2" transform="rotate(45 16 16)" fill="black" />
        </g>
      </mask>
      <rect className="ill-mark__tile" x="2" y="2" width="28" height="28" rx="7" mask={`url(#${maskId})`} />
    </svg>
  );
}

/** @deprecated Use AgentMark. Kept so existing imports keep working. */
export function AgentOrb({ active, size = 'md' }: { active?: boolean; size?: 'sm' | 'md' }) {
  return <AgentMark state={active ? 'working' : 'idle'} size={size} />;
}

/**
 * Renders an AI answer as it streams, in the style of current assistant apps:
 * no bubble, an agent mark that moves only while working, words that fade in as they arrive, a live reasoning
 * preview, step rows for tool calls, sources and a hover toolbar.
 * Screen readers hear the finished message once (aria-busy while streaming).
 */
export function StreamingMessage({
  text, status, author, error, reasoning, steps, sources, onStop, onRetry, onCopy, actions, footer,
  stopLabel = /* copy:button */ 'Stop',
  retryLabel = /* copy:button */ 'Try again',
  copyLabel = /* copy:button */ 'Copy',
  copiedLabel = /* copy:label */ 'Copied',
  interruptedLabel = /* copy:label */ 'Stopped early',
  thinkingLabel = /* copy:label */ 'Thinking',
  thoughtLabel = (s) => `Thought for ${s}s`,
  className, ...rest
}: StreamingMessageProps) {
  const streaming = status === 'streaming';
  const hasText = text.length > 0;
  const thinking = streaming && !hasText;
  const seconds = useThinkingTime(status, hasText);
  const { settled, segs } = useRevealSegments(text);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const reasoningId = useId();

  const copy = async () => {
    try { await navigator.clipboard?.writeText(text); } catch { /* clipboard blocked; still report */ }
    onCopy?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const showReasoningRow = thinking || reasoning || seconds !== null;
  const done = status === 'complete' || status === 'interrupted';

  return (
    <article {...rest} className={['ill-stream', className].filter(Boolean).join(' ')} data-status={status}>
      <div className="ill-stream__rail">
        <AgentMark state={streaming ? 'working' : status === 'error' ? 'error' : 'idle'} />
      </div>
      <div className="ill-stream__main">
        {(author || showReasoningRow || (streaming && onStop)) && (
          <div className="ill-stream__header">
            {author && <span className="ill-stream__author">{author}</span>}
            {thinking ? (
              <span className="ill-stream__thinking">{thinkingLabel}</span>
            ) : showReasoningRow && reasoning ? (
              <button type="button" className="ill-stream__thought" aria-expanded={open} aria-controls={reasoningId} onClick={() => setOpen((o) => !o)}>
                {seconds !== null ? thoughtLabel(seconds) : /* copy:label */ 'Reasoning'}
                <Chevron />
              </button>
            ) : seconds !== null ? (
              <span className="ill-stream__thought ill-stream__thought--static">{thoughtLabel(seconds)}</span>
            ) : null}
            <span className="ill-stream__spacer" />
            {streaming && onStop && <Button size="sm" variant="ghost" onPress={onStop}>{stopLabel}</Button>}
          </div>
        )}

        {reasoning && (
          <div id={reasoningId} className="ill-stream__reasoning" data-mode={thinking ? 'live' : open ? 'open' : 'closed'}>
            <p>{reasoning}</p>
          </div>
        )}

        {steps && steps.length > 0 && (
          <ol className="ill-stream__steps">
            {steps.map((st) => (
              <li key={st.id} className="ill-stream__step" data-status={st.status}>
                <span className="ill-stream__step-icon" aria-hidden>{st.status === 'done' ? <CheckIcon /> : null}</span>
                <span className="ill-stream__step-label">{st.label}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="ill-stream__body" aria-live="polite" aria-busy={streaming}>
          {hasText && (
            <p className="ill-stream__text">
              {settled}
              {segs.map((g) => <span key={g.id} className="ill-stream__word">{g.s}</span>)}
            </p>
          )}
        </div>

        {status === 'interrupted' && <p className="ill-stream__note">{interruptedLabel}</p>}
        {status === 'error' && (
          <div className="ill-stream__error" role="alert">
            <span>{error?.message ?? /* copy:error */ 'The response stopped. Try again.'}</span>
            {onRetry && <Button size="sm" variant="secondary" onPress={onRetry}>{retryLabel}</Button>}
          </div>
        )}

        {status === 'complete' && sources && sources.length > 0 && (
          <ul className="ill-stream__sources">
            {sources.map((src, i) => {
              const inner = (<><span className="ill-stream__source-n">{i + 1}</span><span className="ill-stream__source-title">{src.title}</span>{src.meta && <span className="ill-stream__source-meta">{src.meta}</span>}</>);
              return (
                <li key={i} style={{ ['--_i' as string]: i }}>
                  {src.href ? <a className="ill-stream__source" href={src.href}>{inner}</a> : <span className="ill-stream__source">{inner}</span>}
                </li>
              );
            })}
          </ul>
        )}

        {done && hasText && (
          <div className="ill-stream__toolbar">
            <AriaButton className="ill-stream__tool" aria-label={copied ? copiedLabel : copyLabel} onPress={copy} data-copied={copied || undefined}>
              {copied ? <CheckIcon /> : <CopyIcon />}
            </AriaButton>
            {onRetry && (
              <AriaButton className="ill-stream__tool" aria-label={retryLabel} onPress={onRetry}><RetryIcon /></AriaButton>
            )}
            {actions}
          </div>
        )}
        {status === 'complete' && footer && <div className="ill-stream__footer">{footer}</div>}
      </div>
    </article>
  );
}

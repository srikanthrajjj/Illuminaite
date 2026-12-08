import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '@illuminaite/react';
import type { StreamStatus } from '../stream/useTextStream.js';

export interface StreamingMessageProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  text: string;
  status: StreamStatus;
  /** Who is speaking, shown above the message. */
  author?: ReactNode;
  error?: Error | null;
  onStop?: () => void;
  onRetry?: () => void;
  /** Rendered under the message once complete, e.g. citations or actions. */
  footer?: ReactNode;
  stopLabel?: string;
  retryLabel?: string;
  interruptedLabel?: string;
  thinkingLabel?: string;
}

/**
 * Renders AI text as it streams. Screen readers hear the finished message once
 * (aria-busy while streaming) rather than every token.
 */
export function StreamingMessage({
  text, status, author, error, onStop, onRetry, footer,
  stopLabel = /* copy:button */ 'Stop',
  retryLabel = /* copy:button */ 'Try again',
  interruptedLabel = /* copy:label */ 'Stopped early',
  thinkingLabel = /* copy:label */ 'Thinking',
  className, ...rest
}: StreamingMessageProps) {
  const streaming = status === 'streaming';
  const waitingForFirstToken = streaming && text.length === 0;
  return (
    <div {...rest} className={['ill-stream', className].filter(Boolean).join(' ')} data-status={status}>
      <span className="ill-stream__progress" aria-hidden />
      {(author || (streaming && onStop)) && (
        <div className="ill-stream__header">
          <span className="ill-stream__agent" aria-hidden data-active={streaming || undefined}>
            <span className="ill-stream__agent-core">{typeof author === 'string' ? author.charAt(0) : ''}</span>
          </span>
          {author && <span className="ill-stream__author">{author}</span>}
          <span className="ill-stream__spacer" />
          {streaming && onStop && <Button size="sm" variant="ghost" onPress={onStop}>{stopLabel}</Button>}
        </div>
      )}
      <div className="ill-stream__body" aria-live="polite" aria-busy={streaming}>
        {waitingForFirstToken ? (
          <span className="ill-stream__thinking">{thinkingLabel}</span>
        ) : (
          <p className="ill-stream__text">
            {text}
            {streaming && <span className="ill-stream__caret" aria-hidden />}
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
      {status === 'complete' && footer && <div className="ill-stream__footer">{footer}</div>}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';

export type StreamStatus = 'idle' | 'streaming' | 'complete' | 'interrupted' | 'error';
export type TextSource = AsyncIterable<string> | ReadableStream<string>;

async function* iterate(source: TextSource): AsyncGenerator<string> {
  if (Symbol.asyncIterator in source) { yield* source as AsyncIterable<string>; return; }
  const reader = (source as ReadableStream<string>).getReader();
  try {
    for (;;) { const { done, value } = await reader.read(); if (done) return; yield value; }
  } finally { reader.releaseLock(); }
}

/**
 * Consumes a text stream (any model or vendor) and exposes React state.
 * `start` takes a factory so the same hook supports retries.
 */
export function useTextStream() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const stopped = useRef(false);
  const run = useRef(0);

  const start = useCallback(async (factory: () => TextSource) => {
    const id = ++run.current;
    stopped.current = false;
    setText(''); setError(null); setStatus('streaming');
    try {
      for await (const chunk of iterate(factory())) {
        if (id !== run.current) return;
        if (stopped.current) { setStatus('interrupted'); return; }
        setText((t) => t + chunk);
      }
      if (id === run.current) setStatus(stopped.current ? 'interrupted' : 'complete');
    } catch (e) {
      if (id !== run.current) return;
      setError(e instanceof Error ? e : new Error(String(e)));
      setStatus('error');
    }
  }, []);

  const stop = useCallback(() => { stopped.current = true; setStatus((s) => (s === 'streaming' ? 'interrupted' : s)); }, []);
  useEffect(() => () => { run.current++; }, []);
  return { text, status, error, start, stop };
}

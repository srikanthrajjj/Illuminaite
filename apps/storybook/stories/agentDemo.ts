import { useCallback, useEffect, useRef, useState } from 'react';
import { replayStream, useTextStream, type StreamSource, type StreamStep } from '@illuminaite/ai';

export const DEMO_REASONING =
  'The user wants a priority view. I should check open incidents first, then rank by customer impact. ' +
  'EU-West payments has the most failed checkouts. The error pattern looks like last week\'s certificate rotation, ' +
  'but I cannot see the gateway logs, so I should say that plainly instead of guessing.';

export const DEMO_ANSWER =
  'Three incidents need attention today. The payment outage in EU-West is the most urgent, with 1,240 failed checkouts since 09:10.\n\n' +
  'I am less certain about the cause. The pattern matches last week\'s certificate rotation, but I could not confirm it from the logs I can see.';

export const DEMO_SOURCES: StreamSource[] = [
  { title: 'INC-4821 Payments EU-West', meta: 'Incidents', href: '#inc-4821' },
  { title: 'Certificate rotation runbook', meta: 'Knowledge', href: '#kb-112' },
  { title: 'Checkout error dashboard', meta: 'Monitoring', href: '#dash' },
];

export interface DemoOptions { speedMs?: number; thinkMs?: number; failAfter?: number }

/** Plays a scripted agent run: reasoning, tool steps, then the answer. */
export function useAgentDemo({ speedMs = 40, thinkMs = 2600, failAfter }: DemoOptions = {}) {
  const s = useTextStream();
  const [reasoning, setReasoning] = useState('');
  const [steps, setSteps] = useState<StreamStep[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const at = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };

  const run = useCallback(() => {
    clear();
    setReasoning(''); setSteps([]);
    const words = DEMO_REASONING.match(/\S+\s*/g) ?? [];
    const per = Math.max(10, Math.floor((thinkMs * 0.9) / words.length));
    words.forEach((_, i) => at(i * per, () => setReasoning(words.slice(0, i + 1).join(''))));
    const a = Math.round(thinkMs * 0.2), b = Math.round(thinkMs * 0.55), c = Math.round(thinkMs * 0.92);
    at(a, () => setSteps([{ id: 'search', label: 'Searching incident records', status: 'running' }]));
    at(b, () => setSteps([
      { id: 'search', label: 'Searched incident records', status: 'done' },
      { id: 'read', label: 'Reading 3 incidents', status: 'running' },
    ]));
    at(c, () => setSteps([
      { id: 'search', label: 'Searched incident records', status: 'done' },
      { id: 'read', label: 'Read 3 incidents', status: 'done' },
    ]));
    s.start(() => replayStream(DEMO_ANSWER, { delayMs: speedMs, stallMs: thinkMs, failAfter }));
  }, [speedMs, thinkMs, failAfter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => clear, []);
  const stop = useCallback(() => { clear(); s.stop(); }, [s.stop]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...s, reasoning, steps, run, stop };
}

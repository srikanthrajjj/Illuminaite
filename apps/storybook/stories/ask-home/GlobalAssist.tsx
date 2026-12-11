import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AssistDrawer, type AssistMsg } from './AssistDrawer';

/*
 * The Illuminaite assistant on every screen. The page passes a context (what the person is
 * looking at) with a few suggestions; each suggestion either answers in the panel or takes
 * the person somewhere. Messages reset when the context changes (use `key={context.id}`).
 */

export interface AssistSuggestion {
  label: string;
  /** Answer shown in the panel. */
  answer?: () => ReactNode;
  /** Or an action, such as opening a page. Its optional note is shown as the answer. */
  go?: () => ReactNode | void;
  think?: string;
}

export interface AssistContext {
  id: string;
  /** Short line under "Illuminaite", e.g. "On My requests". */
  label: string;
  intro: ReactNode;
  suggestions: AssistSuggestion[];
  /** Free-text asks. Return the answer, or nothing for the default. */
  onAsk?: (q: string) => ReactNode | void;
}

export function GlobalAssist({ open, onOpenChange, context }: { open: boolean; onOpenChange: (o: boolean) => void; context: AssistContext }) {
  const [msgs, setMsgs] = useState<AssistMsg[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  const id = useRef(1);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const say = (q: string, body: () => ReactNode, think = 'Looking at this page') => {
    onOpenChange(true);
    setMsgs((m) => [...m, { id: id.current++, from: 'you', body: q }]);
    setThinking(think);
    timers.current.push(window.setTimeout(() => {
      setThinking(null);
      setMsgs((m) => [...m, { id: id.current++, from: 'ai', body: body() }]);
    }, 750));
  };

  const prompts = context.suggestions.map((s) => ({
    label: s.label,
    run: () => {
      if (s.go) { const note = s.go(); if (note) say(s.label, () => note, s.think ?? 'On it'); return; }
      if (s.answer) say(s.label, s.answer, s.think);
    },
  }));

  const ask = (q: string) => {
    const hit = context.suggestions.find((s) => s.label.toLowerCase() === q.toLowerCase());
    if (hit) { prompts[context.suggestions.indexOf(hit)]!.run(); return; }
    const res = context.onAsk?.(q);
    say(q, () => res ?? <p>I can help with what’s on this screen. Try one of the suggestions above, or describe an issue and I’ll start a request.</p>);
  };

  return (
    <AssistDrawer
      open={open}
      onOpenChange={onOpenChange}
      context={context.label}
      intro={context.intro}
      prompts={prompts}
      messages={msgs}
      thinking={thinking}
      onAsk={ask}
    />
  );
}

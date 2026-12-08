import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PromptComposer, StreamingMessage, replayStream, useTextStream } from '@illuminaite/ai';
import { Button } from '@illuminaite/react';

const ANSWERS: Record<string, string> = {
  default:
    'Three incidents need attention today. The payment outage in EU-West is the most urgent, with 1,240 failed checkouts since 09:10. ' +
    'I am less certain about the cause: the pattern matches last week\'s certificate rotation, but I could not confirm it from the logs I can see.',
};

function Assistant() {
  const s = useTextStream();
  const [asked, setAsked] = useState<string | null>(null);
  const ask = (q: string) => { setAsked(q); s.start(() => replayStream(ANSWERS.default!, { delayMs: 45, stallMs: 900 })); };
  return (
    <div style={{ display: 'grid', gap: 28, maxWidth: 760, margin: '0 auto', paddingTop: 24 }}>
      <header style={{ display: 'grid', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-3xl)', letterSpacing: 'var(--font-tracking-tight)', lineHeight: 1.05 }}>
          What should we work on?
        </h1>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-lg)' }}>
          Ask about incidents, changes or customers. Answers show their sources.
        </p>
      </header>
      {asked && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ justifySelf: 'end', maxWidth: '80%', padding: '12px 16px', borderRadius: 'var(--brand-radius-surface)', background: 'var(--color-surface-overlay)', fontSize: 'var(--font-size-md)' }}>
            {asked}
          </div>
          <StreamingMessage author="Mitra" text={s.text} status={s.status} error={s.error} onStop={s.stop}
            onRetry={() => asked && ask(asked)}
            footer={<div style={{ display: 'flex', gap: 8 }}><Button size="sm" variant="secondary">Open incident</Button><Button size="sm" variant="ghost">Copy</Button></div>} />
        </div>
      )}
      <PromptComposer onSubmit={ask} isStreaming={s.status === 'streaming'} onStop={s.stop}
        starters={asked ? [] : ['Summarise open incidents', 'What changed since yesterday?', 'Draft a status update']} />
    </div>
  );
}

const meta: Meta = { title: 'Showcase/Assistant', parameters: { layout: 'fullscreen' } };
export default meta;
export const Assistant_: StoryObj = {
  name: 'Assistant',
  render: () => (
    <div style={{ minHeight: '100vh', padding: '48px 24px', boxSizing: 'border-box',
      background: 'radial-gradient(60% 45% at 50% 0%, var(--effect-glow), transparent 70%), var(--color-surface-canvas)' }}>
      <Assistant />
    </div>
  ),
};

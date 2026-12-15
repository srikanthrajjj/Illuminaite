import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PromptComposer, StreamingMessage } from '@illuminaite/ai';
import { DEMO_SOURCES, useAgentDemo } from './agentDemo';

function Assistant() {
  const s = useAgentDemo({ speedMs: 40, thinkMs: 2800 });
  const [asked, setAsked] = useState<string | null>(null);
  const ask = (q: string) => { setAsked(q); s.run(); };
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
          <StreamingMessage author="Illuminaite" text={s.text} status={s.status} error={s.error}
            reasoning={s.reasoning} steps={s.steps} sources={DEMO_SOURCES} onRetry={() => asked && ask(asked)} />
        </div>
      )}
      <PromptComposer onSubmit={ask} isStreaming={s.status === 'streaming'} onStop={s.stop}
        starters={asked ? [] : ['Summarise open incidents', 'What changed since yesterday?', 'Draft a status update']} />
    </div>
  );
}

const meta: Meta = { title: 'Archive/Showcase/Assistant', parameters: { layout: 'fullscreen' } };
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

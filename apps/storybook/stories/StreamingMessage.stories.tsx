import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { AgentMark, StreamingMessage } from '@illuminaite/ai';
import { Button } from '@illuminaite/react';
import { DEMO_ANSWER, DEMO_REASONING, DEMO_SOURCES, useAgentDemo } from './agentDemo';

interface PlaygroundArgs { speedMs: number; thinkMs: number; failAfter: number }

function Playground({ speedMs, thinkMs, failAfter }: PlaygroundArgs) {
  const d = useAgentDemo({ speedMs, thinkMs, failAfter: failAfter > 0 ? failAfter : undefined });
  useEffect(() => { d.run(); }, [d.run]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ display: 'grid', gap: 24, maxWidth: 720 }}>
      <StreamingMessage author="Illuminaite" text={d.text} status={d.status} error={d.error}
        reasoning={d.reasoning} steps={d.steps} sources={DEMO_SOURCES} onRetry={d.run} />
      <div><Button variant="secondary" size="sm" onPress={d.run}>Replay</Button></div>
    </div>
  );
}

const meta: Meta<PlaygroundArgs> = {
  title: 'AI/Streaming message',
  component: StreamingMessage as never,
  parameters: {
    docs: {
      description: {
        component:
          'An AI answer as it streams. No bubble: the answer sits on the canvas next to the agent mark, which moves only while Illuminaite is working. Reasoning previews live and then folds into "Thought for Ns". Tool steps show progress. Each new word resolves from blur. Sources and actions appear when it finishes. Screen readers hear the finished message once.',
      },
    },
  },
};
export default meta;

export const Playground_: StoryObj<PlaygroundArgs> = {
  name: 'Playground',
  args: { speedMs: 40, thinkMs: 2600, failAfter: 0 },
  argTypes: {
    speedMs: { control: { type: 'range', min: 0, max: 200, step: 10 }, name: 'Delay per word (ms)' },
    thinkMs: { control: { type: 'range', min: 0, max: 6000, step: 250 }, name: 'Thinking time (ms)' },
    failAfter: { control: { type: 'number', min: 0 }, name: 'Fail after N words (0 = never)' },
  },
  render: (args) => <Playground {...args} />,
};

const done = [
  { id: 'search', label: 'Searched incident records', status: 'done' as const },
  { id: 'read', label: 'Read 3 incidents', status: 'done' as const },
];

export const Thinking: StoryObj = {
  render: () => (
    <StreamingMessage author="Illuminaite" text="" status="streaming" reasoning={DEMO_REASONING.slice(0, 180)}
      steps={[{ id: 'search', label: 'Searching incident records', status: 'running' }]} />
  ),
};
export const Streaming: StoryObj = {
  render: () => <StreamingMessage author="Illuminaite" text={DEMO_ANSWER.slice(0, 120)} status="streaming" reasoning={DEMO_REASONING} steps={done} />,
};
export const Complete: StoryObj = {
  render: () => (
    <StreamingMessage author="Illuminaite" text={DEMO_ANSWER} status="complete" reasoning={DEMO_REASONING} steps={done}
      sources={DEMO_SOURCES} onRetry={() => {}} />
  ),
};
export const Interrupted: StoryObj = { render: () => <StreamingMessage author="Illuminaite" text={DEMO_ANSWER.slice(0, 90)} status="interrupted" /> };
export const Failed: StoryObj = {
  render: () => <StreamingMessage author="Illuminaite" text={DEMO_ANSWER.slice(0, 60)} status="error" error={new Error('The connection to the model was lost. Try again.')} onRetry={() => {}} />,
};
export const Mark: StoryObj = {
  name: 'Agent mark',
  parameters: { docs: { description: { story: 'Facet: idle, working and error, in three sizes. The cut turns in quarter steps only while the agent is working.' } } },
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {(['idle', 'working', 'error'] as const).map((st) => (
        <div key={st} style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <span style={{ width: 72, fontSize: 13, color: 'var(--color-text-secondary)' }}>{st}</span>
          <AgentMark state={st} size="sm" /> <AgentMark state={st} /> <AgentMark state={st} size="lg" />
        </div>
      ))}
    </div>
  ),
};

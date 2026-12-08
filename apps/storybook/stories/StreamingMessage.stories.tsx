import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';
import { StreamingMessage, replayStream, useTextStream } from '@illuminaite/ai';
import { Button } from '@illuminaite/react';

const RECORDED =
  'Three incidents need review today. The payment outage in EU-West is the highest priority: 1,240 failed checkouts since 09:10. ' +
  'I am less certain about the cause. The error pattern matches last week\'s certificate rotation, but I could not confirm it from the logs I can see.';

interface PlaygroundArgs { speedMs: number; stallMs: number; failAfter: number }

function Playground({ speedMs, stallMs, failAfter }: PlaygroundArgs) {
  const s = useTextStream();
  const run = () => s.start(() => replayStream(RECORDED, { delayMs: speedMs, stallMs, failAfter: failAfter > 0 ? failAfter : undefined }));
  useEffect(() => { run(); }, [speedMs, stallMs, failAfter]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 680 }}>
      <StreamingMessage author="Assistant" text={s.text} status={s.status} error={s.error} onStop={s.stop} onRetry={run}
        footer={<span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Based on 3 incident records</span>} />
      <div><Button variant="secondary" size="sm" onPress={run}>Replay</Button></div>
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
          'Shows AI text as it arrives. Screen readers hear the finished message once. The Playground replays a recorded response so speed, stalls and failures can be tested without a live model.',
      },
    },
  },
};
export default meta;

export const Playground_: StoryObj<PlaygroundArgs> = {
  name: 'Playground',
  args: { speedMs: 40, stallMs: 0, failAfter: 0 },
  argTypes: {
    speedMs: { control: { type: 'range', min: 0, max: 200, step: 10 }, name: 'Delay per word (ms)' },
    stallMs: { control: { type: 'range', min: 0, max: 4000, step: 250 }, name: 'Slow first token (ms)' },
    failAfter: { control: { type: 'number', min: 0 }, name: 'Fail after N words (0 = never)' },
  },
  render: (args) => <Playground {...args} />,
};

export const Thinking: StoryObj = { render: () => <StreamingMessage author="Assistant" text="" status="streaming" onStop={() => {}} /> };
export const Streaming: StoryObj = { render: () => <StreamingMessage author="Assistant" text={RECORDED.slice(0, 120)} status="streaming" onStop={() => {}} /> };
export const Complete: StoryObj = { render: () => <StreamingMessage author="Assistant" text={RECORDED} status="complete" /> };
export const Interrupted: StoryObj = { render: () => <StreamingMessage author="Assistant" text={RECORDED.slice(0, 90)} status="interrupted" /> };
export const Failed: StoryObj = {
  render: () => <StreamingMessage author="Assistant" text={RECORDED.slice(0, 60)} status="error" error={new Error('The connection to the model was lost. Try again.')} onRetry={() => {}} />,
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';

const meta: Meta<typeof ThinkingIndicator> = {
  title: 'AI/Thinking indicator',
  component: ThinkingIndicator,
  args: { words: ['Thinking', 'Reasoning', 'Planning'], interval: 3200, showIcon: true },
  parameters: {
    docs: {
      description: {
        component:
          'Shows that Illuminaite is working. The glyph morphs from a sparkle into a circle and back. The label cycles through status words with a soft sheen, and the width is reserved so nothing shifts. Pass one phrase to pin it; changing the phrase animates the swap (this is how the conversation shows live steps). Sizes follow the inherited font-size. Theme with --ti-base, --ti-sheen and --ti-glyph. Reduced motion shows a still glyph and label. Screen readers hear the label once per change, not every cycle.',
      },
    },
  },
  decorators: [(S) => <div style={{ minHeight: 160, display: 'grid', placeItems: 'center' }}><S /></div>],
};
export default meta;
type Story = StoryObj<typeof ThinkingIndicator>;

export const Default: Story = {};

export const Pinned: Story = { args: { words: ['Checking your VPN connection'] } };

export const TextOnly: Story = { args: { showIcon: false } };

export const Sizes: Story = {
  render: (a) => (
    <div style={{ display: 'grid', gap: 20 }}>
      <ThinkingIndicator {...a} style={{ fontSize: 13 }} />
      <ThinkingIndicator {...a} style={{ fontSize: 16 }} />
      <ThinkingIndicator {...a} style={{ fontSize: 22, fontWeight: 600 }} />
    </div>
  ),
};

/** Live steps: the phrase changes as the agent moves through its work, as in the Ask home conversation. */
export const LiveSteps: Story = {
  render: () => {
    const steps = ['Reading your message', 'Planning the checks', 'Connecting the findings', 'Finding the safest fix'];
    const [i, setI] = useState(0);
    useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % steps.length), 1800); return () => clearInterval(t); }, []);
    return <ThinkingIndicator words={[steps[i]!]} style={{ fontSize: 15, fontWeight: 550, ['--ti-glyph' as string]: '#19af00' }} />;
  },
};

export const OnDark: Story = {
  render: (a) => (
    <div style={{ background: '#1d2620', padding: 32, borderRadius: 16, ['--ti-base' as string]: '#a9b8ac', ['--ti-sheen' as string]: '#f2f6f2', ['--ti-glyph' as string]: '#3fd11f' }}>
      <ThinkingIndicator {...a} style={{ fontSize: 16 }} />
    </div>
  ),
};

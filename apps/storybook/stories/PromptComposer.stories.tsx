import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PromptComposer } from '@illuminaite/ai';
import { Button } from '@illuminaite/react';

const Attach = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9" /></svg>
);

const meta = {
  title: 'AI/Prompt composer',
  component: PromptComposer,
  args: {
    onSubmit: fn(),
    onStop: fn(),
    starters: ['Summarise open incidents', 'Draft a status update', 'Find similar tickets'],
    tools: <Button variant="ghost" size="sm" iconStart={<Attach />} aria-label="Attach a file">Attach</Button>,
  },
  parameters: {
    docs: {
      description: {
        component:
          'The main input of an AI product. Grows with its content, Enter sends and Shift+Enter adds a line. While a response streams, the send button becomes Stop. Starters help people begin.',
      },
    },
  },
} satisfies Meta<typeof PromptComposer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Streaming: Story = { args: { isStreaming: true, starters: [] } };
export const WithText: Story = { args: { value: 'Which incidents affected EU customers this week, and what caused them?' } };
export const Disabled: Story = { args: { isDisabled: true, starters: [] } };

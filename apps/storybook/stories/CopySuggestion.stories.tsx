import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { CopySuggestion } from '@illuminaite/ai';
import { createMockSuggester, voices, type CopyKind } from '@illuminaite/voice';

interface Args { text: string; kind: CopyKind; fail: boolean; delayMs: number }

function Demo({ text, kind, fail, delayMs, brand }: Args & { brand: 'illuminaite' | 'inline' }) {
  const [value, setValue] = useState(text);
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 640 }}>
      <label style={{ display: 'grid', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Text being edited
        <input value={value} onChange={(e) => setValue(e.target.value)}
          style={{ font: 'inherit', fontSize: 15, padding: '10px 12px', borderRadius: 'var(--brand-radius-control)', border: '1px solid var(--color-border-default)', background: 'var(--color-surface-base)', color: 'var(--color-text-primary)' }} />
      </label>
      <CopySuggestion value={value} kind={kind} voice={voices[brand]} context="Error under the report date field"
        suggester={createMockSuggester({ fail, delayMs })} onChange={setValue} />
    </div>
  );
}

const meta: Meta<Args> = {
  title: 'AI/Copy suggestion',
  component: CopySuggestion as never,
  args: { text: 'Oops! Invalid date. Just pick another one!', kind: 'error', fail: false, delayMs: 700 },
  argTypes: {
    kind: { control: 'select', options: ['button', 'label', 'title', 'error', 'empty', 'ai-message'] },
    delayMs: { control: { type: 'range', min: 0, max: 3000, step: 100 } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Checks text against the brand voice instantly, then offers three AI rewrites with a visible diff and a reason for each. The person always chooses, and can undo. In apps, pass `createHttpSuggester("/api/copy")`; the server uses `createClaudeSuggester` from `@illuminaite/voice/claude`.',
      },
    },
  },
  render: (args, { globals }) => <Demo {...args} brand={globals.brand ?? 'illuminaite'} />,
};
export default meta;

export const Default: StoryObj<Args> = {};
export const CleanCopy: StoryObj<Args> = { args: { text: 'Enter a date after today to schedule the report.' } };
export const ButtonLabel: StoryObj<Args> = { args: { text: 'Click here to proceed', kind: 'button' } };
export const ServiceDown: StoryObj<Args> = { args: { fail: true } };

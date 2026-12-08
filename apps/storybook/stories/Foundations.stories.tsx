import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeProvider, Button } from '@illuminaite/react';
import { StreamingMessage } from '@illuminaite/ai';

const meta: Meta = { title: 'Foundations/Tokens', parameters: { layout: 'padded' } };
export default meta;

const groups: Record<string, string[]> = {
  Surface: ['surface-canvas', 'surface-base', 'surface-raised', 'surface-overlay', 'surface-sunken', 'surface-inverse'],
  Text: ['text-primary', 'text-secondary', 'text-muted'],
  Accent: ['accent-default', 'accent-hover', 'accent-pressed', 'accent-subtle', 'accent-text'],
  Status: ['success-default', 'warning-default', 'danger-default'],
  Border: ['border-subtle', 'border-default', 'border-strong'],
};

function Swatch({ name }: { name: string }) {
  return (
    <figure style={{ margin: 0, display: 'grid', gap: 6 }}>
      <div style={{ height: 56, borderRadius: 'var(--brand-radius-control)', background: `var(--color-${name})`, border: '1px solid var(--color-border-subtle)' }} />
      <figcaption style={{ fontSize: 12, fontFamily: 'var(--brand-font-mono)', color: 'var(--color-text-secondary)' }}>--color-{name}</figcaption>
    </figure>
  );
}

export const Colour: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 28 }}>
      {Object.entries(groups).map(([g, names]) => (
        <section key={g}>
          <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>{g}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16 }}>
            {names.map((n) => <Swatch key={n} name={n} />)}
          </div>
        </section>
      ))}
    </div>
  ),
};

export const Type: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {['3xl', '2xl', 'xl', 'lg', 'md', 'sm', 'xs'].map((s) => (
        <div key={s} style={{ display: 'flex', gap: 24, alignItems: 'baseline' }}>
          <code style={{ width: 120, fontSize: 12, color: 'var(--color-text-muted)' }}>font-size-{s}</code>
          <span style={{ fontSize: `var(--font-size-${s})` }}>Three incidents need review today</span>
        </div>
      ))}
    </div>
  ),
};

/** Every brand and mode side by side: the fastest way to review a change. */
export const BrandMatrix: StoryObj = {
  name: 'Brand and mode matrix',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      {(['illuminaite', 'inline'] as const).flatMap((brand) =>
        (['light', 'dark'] as const).map((mode) => (
          <ThemeProvider key={brand + mode} brand={brand} mode={mode} style={{ padding: 28, display: 'grid', gap: 16, alignContent: 'start' }}>
            <strong style={{ fontSize: 13, textTransform: 'capitalize' }}>{brand} · {mode}</strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button>Create report</Button>
              <Button variant="secondary">Export</Button>
              <Button variant="ghost">Cancel</Button>
            </div>
            <StreamingMessage author="Assistant" status="streaming" text="Three incidents need review today. The highest priority is the payment outage in" onStop={() => {}} />
          </ThemeProvider>
        )),
      )}
    </div>
  ),
};

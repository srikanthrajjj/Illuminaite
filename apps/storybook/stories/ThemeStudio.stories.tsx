import type { Meta, StoryObj } from '@storybook/react-vite';
import { useMemo, useState, type CSSProperties } from 'react';
import { ThemeProvider, Button } from '@illuminaite/react';
import { CopySuggestion, PromptComposer, StreamingMessage } from '@illuminaite/ai';
import { createMockSuggester, voices } from '@illuminaite/voice';
import { generateBrand, contrast } from '@illuminaite/tokens/engine';

const PRESETS = [
  { name: 'Neon', seed: '#39FF88' },
  { name: 'Lime', seed: '#C6FF3D' },
  { name: 'Ember', seed: '#EC521F' },
  { name: 'Cobalt', seed: '#3F50F5' },
  { name: 'Violet', seed: '#8B5CF6' },
  { name: 'Aqua', seed: '#22D3EE' },
];
const FONTS: Record<string, string> = {
  Geist: "Geist, Inter, ui-sans-serif, system-ui, sans-serif",
  Manrope: "Manrope, Inter, ui-sans-serif, system-ui, sans-serif",
  'Space Grotesk': "'Space Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
  Inter: "Inter, ui-sans-serif, system-ui, sans-serif",
};

const panel: CSSProperties = {
  display: 'grid', gap: 18, alignContent: 'start', padding: 22, borderRadius: 18,
  background: 'var(--effect-glass)', border: '1px solid var(--effect-glass-border)', backdropFilter: 'blur(18px)',
};
const label: CSSProperties = { display: 'grid', gap: 8, fontSize: 13, color: 'var(--color-text-secondary)' };

function Studio() {
  const [seed, setSeed] = useState('#39FF88');
  const [radius, setRadius] = useState(12);
  const [font, setFont] = useState('Geist');
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState('Oops! Invalid date. Just pick another one!');
  const vars = useMemo(() => generateBrand({ seed, radius }), [seed, radius]);
  const ramp = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
  const exportJson = JSON.stringify({ mybrand: { seed, radius, font: font.toLowerCase().replace(/\s/g, '-') } }, null, 2);
  const valid = /^#[0-9a-f]{6}$/i.test(seed);

  return (
    <ThemeProvider seed={valid ? seed : '#39FF88'} radius={radius} font={FONTS[font]} mode={mode}
      style={{ minHeight: '100vh', padding: 32, display: 'grid', gridTemplateColumns: 'minmax(260px, 320px) minmax(0, 1fr)', gap: 28, boxSizing: 'border-box' }}>
      <aside style={panel}>
        <div style={{ display: 'grid', gap: 4 }}>
          <strong style={{ fontSize: 18, letterSpacing: '-0.02em', color: 'var(--color-text-primary)' }}>Theme Studio</strong>
          <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>One colour re-themes everything.</span>
        </div>
        <label style={label}>
          Brand colour
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="color" value={valid ? seed : '#39ff88'} onChange={(e) => setSeed(e.target.value)} aria-label="Pick brand colour"
              style={{ width: 44, height: 40, padding: 0, border: 0, background: 'none', cursor: 'pointer' }} />
            <input value={seed} onChange={(e) => setSeed(e.target.value)} aria-label="Brand colour hex"
              style={{ flex: 1, font: 'inherit', fontFamily: 'var(--brand-font-mono)', fontSize: 14, padding: '0 12px', height: 40, borderRadius: 'var(--brand-radius-control)', border: '1px solid var(--color-border-default)', background: 'var(--color-surface-base)', color: 'var(--color-text-primary)' }} />
          </div>
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PRESETS.map((p) => (
            <button key={p.name} onClick={() => setSeed(p.seed)} title={p.name}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 999, cursor: 'pointer', font: 'inherit', fontSize: 12,
                border: `1px solid ${seed.toLowerCase() === p.seed.toLowerCase() ? 'var(--color-focus-ring)' : 'var(--color-border-subtle)'}`,
                background: 'var(--color-surface-base)', color: 'var(--color-text-primary)' }}>
              <span style={{ width: 12, height: 12, borderRadius: 4, background: p.seed }} />{p.name}
            </button>
          ))}
        </div>
        <label style={label}>
          Corner radius: {radius}px
          <input type="range" min={0} max={24} value={radius} onChange={(e) => setRadius(Number(e.target.value))} style={{ accentColor: 'var(--color-accent-default)' }} />
        </label>
        <label style={label}>
          Typeface
          <select value={font} onChange={(e) => setFont(e.target.value)}
            style={{ font: 'inherit', fontSize: 14, height: 40, padding: '0 10px', borderRadius: 'var(--brand-radius-control)', border: '1px solid var(--color-border-default)', background: 'var(--color-surface-base)', color: 'var(--color-text-primary)' }}>
            {Object.keys(FONTS).map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button size="sm" variant={mode === 'dark' ? 'primary' : 'secondary'} onPress={() => setMode('dark')}>Dark</Button>
          <Button size="sm" variant={mode === 'light' ? 'primary' : 'secondary'} onPress={() => setMode('light')}>Light</Button>
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Generated scale</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 1fr)', borderRadius: 10, overflow: 'hidden', height: 32 }}>
            {ramp.map((k) => <span key={k} title={`${k} ${vars[`brand-accent-${k}`]}`} style={{ background: vars[`brand-accent-${k}`] }} />)}
          </div>
          <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
            Button text contrast: {contrast(vars['brand-accent-seed']!, vars['brand-on-seed']!).toFixed(1)}:1 dark, {contrast(vars['brand-accent-600']!, vars['brand-on-accent-600']!).toFixed(1)}:1 light
          </span>
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Add to packages/tokens/src/brands.json</span>
          <pre style={{ margin: 0, padding: 12, borderRadius: 10, fontSize: 12, background: 'var(--color-surface-sunken)', color: 'var(--color-text-secondary)', overflowX: 'auto' }}>{exportJson}</pre>
          <Button size="sm" variant="secondary" onPress={async () => { try { await navigator.clipboard.writeText(exportJson); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } }}>
            {copied ? 'Copied' : 'Copy brand config'}
          </Button>
        </div>
      </aside>

      <main style={{ display: 'grid', gap: 24, alignContent: 'start' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button>Create report</Button>
          <Button variant="secondary">Export</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="danger">Delete</Button>
          <Button isLoading>Saving</Button>
        </div>
        <StreamingMessage author="Illuminaite" status="streaming" onStop={() => {}}
          text="Three incidents need attention today. The payment outage in EU-West is the most urgent, with 1,240 failed checkouts since" />
        <PromptComposer onSubmit={() => {}} starters={['Summarise open incidents', 'Draft a status update']} />
        <CopySuggestion value={text} kind="error" voice={voices.illuminaite} suggester={createMockSuggester({ delayMs: 600 })} onChange={setText} />
      </main>
    </ThemeProvider>
  );
}

const meta: Meta = { title: 'Archive/Theme Studio', parameters: { layout: 'fullscreen' } };
export default meta;
export const Studio_: StoryObj = { name: 'Studio', render: () => <Studio />, decorators: [(S) => <div style={{ margin: -40 }}><S /></div>] };

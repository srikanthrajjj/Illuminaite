import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import { ThemeProvider } from '@illuminaite/react';
import './direction.css';
import './marks.css';

/*
 * Agent mark concepts for review. Each is flat (no gradients or glow), works at 20 to 64px,
 * and has a still state plus one purposeful "working" motion. The chosen one becomes AgentMark.
 */

type Props = { working: boolean; size: number };

/** A · Monogram: a geometric M drawn as one stroke. Working: the stroke traces itself. */
function Monogram({ working, size }: Props) {
  return (
    <svg className="mk mk-mono" data-working={working || undefined} width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" className="mk-tile" />
      <path d="M9 22V10.5l7 7.5 7-7.5V22" className="mk-ink mk-trace" pathLength={100} />
    </svg>
  );
}

/** B · Aperture: a ring with a gap that points at the content. Working: the gap travels round. */
function Aperture({ working, size }: Props) {
  return (
    <svg className="mk mk-ap" data-working={working || undefined} width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="11" className="mk-ring" pathLength={100} />
      <circle cx="16" cy="16" r="4" className="mk-fill" />
    </svg>
  );
}

/** C · Facet: a cut square, like a lens or gem. Working: the inner facet turns a quarter at a time. */
function Facet({ working, size }: Props) {
  return (
    <svg className="mk mk-facet" data-working={working || undefined} width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect x="4" y="4" width="24" height="24" rx="6" className="mk-fill" />
      <g className="mk-turn">
        <rect x="11" y="11" width="10" height="10" rx="2" transform="rotate(45 16 16)" className="mk-cut" />
      </g>
    </svg>
  );
}

/** D · Pair: two linked forms, person and agent. Working: they draw together and part. */
function Pair({ working, size }: Props) {
  return (
    <svg className="mk mk-pair" data-working={working || undefined} width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="12" cy="16" r="7" className="mk-outline mk-left" />
      <circle cx="20" cy="16" r="7" className="mk-fill mk-right" />
    </svg>
  );
}

const CONCEPTS: { id: string; name: string; Mark: (p: Props) => ReactNode; idea: string; motion: string }[] = [
  { id: 'mono', name: 'A · Monogram', Mark: Monogram, idea: 'A single-stroke M on an accent tile. Clear brand ownership; works as an app icon and favicon.', motion: 'The stroke traces itself, like Mitra writing.' },
  { id: 'ap', name: 'B · Aperture', Mark: Aperture, idea: 'A ring with an opening and a core. Reads as "focus" and "lens on your data". Very light on the page.', motion: 'The opening travels round the ring.' },
  { id: 'facet', name: 'C · Facet', Mark: Facet, idea: 'A solid tile with a cut diamond. Precise and engineered, closest to Linear and Vercel in feel.', motion: 'The cut turns a quarter step at a time.' },
  { id: 'pair', name: 'D · Pair', Mark: Pair, idea: 'Two overlapping circles: the person and the agent. Tells the human-approves story without words.', motion: 'The circles draw together, then part.' },
];

function Page() {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  return (
    <ThemeProvider mode={mode} seed="#39FF88" radius={6} className="md mk-page">
      <header style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 24 }}>
        <div style={{ display: 'grid', gap: 8 }}>
          <h1 className="md-h1">Agent mark options</h1>
          <p className="md-lead">Four directions, each flat and still by default, with one meaningful motion while Mitra works. Pick one, or mix: for example the Facet shape with the Monogram motion.</p>
        </div>
        <div className="md-seg" role="group" aria-label="Mode">
          {(['dark', 'light'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>{m === 'dark' ? 'Dark' : 'Light'}</button>
          ))}
        </div>
      </header>
      <div className="mk-grid">
        {CONCEPTS.map(({ id, name, Mark, idea, motion }) => (
          <section key={id} className="md-card mk-card">
            <h2 className="md-h3">{name}</h2>
            <div className="mk-row">
              <figure><Mark working={false} size={64} /><figcaption>Still</figcaption></figure>
              <figure><Mark working size={64} /><figcaption>Working</figcaption></figure>
              <figure className="mk-sizes"><span><Mark working={false} size={32} /><Mark working={false} size={24} /><Mark working={false} size={20} /></span><figcaption>32 · 24 · 20</figcaption></figure>
            </div>
            <div className="mk-inline">
              <Mark working size={22} />
              <b>Mitra</b>
              <span className="md-muted">Searching incidents</span>
            </div>
            <p className="mk-note">{idea}</p>
            <p className="mk-note md-muted">Motion: {motion}</p>
          </section>
        ))}
      </div>
    </ThemeProvider>
  );
}

const meta: Meta = { title: 'Mitra One/Agent mark options', parameters: { layout: 'fullscreen', bleed: true } };
export default meta;
export const Options: StoryObj = { render: () => <Page /> };

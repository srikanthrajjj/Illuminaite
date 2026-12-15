import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment, createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { ThemeProvider } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { contrast, generateBrand } from '@illuminaite/tokens/engine';
import './direction.css';

/* ------------------------------------------------------------------ */
/* Options under review                                                */
/* ------------------------------------------------------------------ */

const OPTIONS = [
  {
    id: 'signal', name: 'Signal', seed: '#39FF88',
    why: 'Mint-leaning neon. Reads as "live" and "healthy" without feeling like a terminal. Closest to the current brand.',
  },
  {
    id: 'volt', name: 'Volt', seed: '#C2FF3D',
    why: 'Yellow-leaning neon. The most distinctive and energetic. Needs the most care in light mode and next to warning colours.',
  },
  {
    id: 'verdant', name: 'Verdant', seed: '#1FD67A',
    why: 'A calmer, deeper green. Most enterprise and easiest to keep accessible in light mode. Less "neon" on dark.',
  },
] as const;
type OptionId = (typeof OPTIONS)[number]['id'];
type Mode = 'dark' | 'light';

const Ctx = createContext<{ option: OptionId; mode: Mode }>({ option: 'signal', mode: 'dark' });
const RAMP = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

/** Wraps a page with a theme root and a sticky option / mode switcher. */
function Frame({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const [option, setOption] = useState<OptionId>('signal');
  const [mode, setMode] = useState<Mode>('dark');
  const seed = OPTIONS.find((o) => o.id === option)!.seed;
  return (
    <Ctx.Provider value={{ option, mode }}>
      <ThemeProvider mode={mode} seed={seed} radius={6} className="md" style={{ minHeight: '100vh' }}>
        <div className="md-bar">
          <span className="md-eyebrow">Illuminaite One direction</span>
          <div className="md-seg" role="group" aria-label="Accent option">
            {OPTIONS.map((o) => (
              <button key={o.id} type="button" aria-pressed={o.id === option} onClick={() => setOption(o.id)}>{o.name}</button>
            ))}
          </div>
          <div className="md-seg" role="group" aria-label="Mode">
            {(['dark', 'light'] as const).map((m) => (
              <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)}>{m === 'dark' ? 'Dark' : 'Light'}</button>
            ))}
          </div>
        </div>
        <div className="md-page">
          <header className="md-section">
            <h1 className="md-h1">{title}</h1>
            <p className="md-lead">{lead}</p>
          </header>
          {children}
        </div>
      </ThemeProvider>
    </Ctx.Provider>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="md-section">
      <header>
        <h2 className="md-h2">{title}</h2>
        {note && <p className="md-lead" style={{ fontSize: 15, lineHeight: '24px' }}>{note}</p>}
      </header>
      {children}
    </section>
  );
}

/* Lucide-style icons, 1.5 stroke. Lucide itself is proposed for Stage 3. */
const I = {
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>,
  mark: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 12V4.5L8 9l4.5-4.5V12" /></svg>,
  db: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  lock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>,
};

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

function OverviewPage() {
  const principles = [
    ['Quiet by default, bright on purpose', 'Neutral surfaces carry the product. Green appears only where something is actionable, live or AI-driven, so it always means something.'],
    ['Show the work, not the magic', 'The agent shows what it will do, what it touched and where facts came from. Summaries for people, never raw model output.'],
    ['People approve, the system enforces', 'Sensitive actions arrive as editable previews with an explicit approve step. Permissions live on the server; the UI only reflects them.'],
    ['Precision over decoration', 'Hairlines over boxes, type weight over colour, 4px rhythm, small radii. No glass, no glow, no gradients on surfaces.'],
    ['Motion explains change', 'Movement shows cause and effect: something arrived, opened, is running. Nothing animates to look busy.'],
    ['Dense when working, calm when reading', 'Tables and forms are compact and scannable. AI answers get generous measure and line height.'],
  ];
  return (
    <Frame title="Illuminaite One" lead="A proposal for Illuminaite's visual language: a calm, precise enterprise surface with one electric accent that marks action, life and intelligence. Switch the accent and mode above to compare.">
      <Section title="Principles">
      <div className="md-grid md-grid-3">
        {principles.map(([t, d], i) => (
          <div key={t} className="md-card md-pad" style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
            <span className="md-mono md-muted">0{i + 1}</span>
            <h3 className="md-h3">{t}</h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: '22px', color: 'var(--color-text-secondary)' }}>{d}</p>
          </div>
        ))}
      </div>
      </Section>
      <Section title="What changes from today" note="Stage 3 applies whatever you approve here to the real tokens and components.">
        <dl className="md-spec">
          <dt>Surfaces</dt><dd>Glass and glow removed. Flat tinted neutrals separated by 1px hairlines. Shadows only on things that float.</dd>
          <dt>Accent</dt><dd>One green, used on roughly 5% of the screen: primary action, focus, selection, AI and live status.</dd>
          <dt>Shape</dt><dd>Radius tightened from 12 to 6 on controls and 10 on cards. Pills only for counts.</dd>
          <dt>AI</dt><dd>Orb replaced by Facet, a flat agent mark whose cut turns only while Illuminaite is working. Reasoning becomes a one-line summary.</dd>
          <dt>Type</dt><dd>Geist with Geist Mono for IDs and numbers. Tighter display sizes, a 15px body for reading, 13px for dense UI.</dd>
        </dl>
      </Section>
    </Frame>
  );
}

function ColourPage() {
  return (
    <Frame title="Colour" lead="Three accent candidates, each generated into a full scale by the theme engine. Contrast is measured live. Pick one; the rest of the palette stays neutral.">
      <Section title="Accent options">
        <div className="md-grid md-grid-3">
          {OPTIONS.map((o) => <OptionCard key={o.id} {...o} />)}
        </div>
      </Section>
      <Section title="How much colour" note="The accent is a signal, so it has to stay rare. Approximate share of a typical screen:">
        <div className="md-card md-pad" style={{ display: 'grid', gap: 14 }}>
          {[
            ['Neutral surfaces and text', 88, 'var(--color-text-muted)'],
            ['Accent: actions, focus, AI, live', 5, 'var(--color-accent-default)'],
            ['Status: success, warning, danger', 5, 'var(--color-warning-default)'],
            ['Data visualisation', 2, 'var(--color-text-secondary)'],
          ].map(([l, v, c]) => (
            <div key={l as string} style={{ display: 'grid', gridTemplateColumns: '260px 1fr 48px', gap: 16, alignItems: 'center', fontSize: 13 }}>
              <span>{l}</span>
              <div className="md-bar-meter"><span style={{ width: `${v}%`, background: c as string }} /></div>
              <span className="md-mono md-muted" style={{ textAlign: 'right' }}>{v}%</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Status" note="Status always pairs colour with a word, never colour alone. Badges are tinted text, with no dots.">
        <div className="md-card md-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <span className="md-badge" data-tone="neutral">New</span>
          <span className="md-badge" data-tone="accent">In progress</span>
          <span className="md-badge" data-tone="warning">Needs approval</span>
          <span className="md-badge" data-tone="danger">Breached SLA</span>
          <span className="md-badge" data-tone="success">Resolved</span>
        </div>
      </Section>
    </Frame>
  );
}

function OptionCard({ id, name, seed, why }: (typeof OPTIONS)[number]) {
  const { option } = useContext(Ctx);
  const v = useMemo(() => generateBrand({ seed }), [seed]);
  const darkBg = v['brand-neutral-950']!;
  const rows: [string, number, number][] = [
    ['Accent on dark canvas', contrast(v['brand-accent-seed']!, darkBg), 3],
    ['Button text on accent', contrast(v['brand-accent-seed']!, v['brand-on-seed']!), 4.5],
    ['Light-mode link text', contrast(v['brand-accent-700']!, '#ffffff'), 4.5],
    ['Raw accent on white', contrast(seed, '#ffffff'), 3],
  ];
  return (
    <div className="md-card md-option" data-selected={option === id || undefined}>
      <div className="md-swatch" style={{ background: seed, color: v['brand-on-seed'] }}>{name}</div>
      <div className="md-ramp" aria-hidden>{RAMP.map((k) => <span key={k} style={{ background: v[`brand-accent-${k}`] }} />)}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h3 className="md-h3">{name}</h3>
        <span className="md-mono md-muted">{seed}</span>
      </div>
      <p style={{ margin: 0, fontSize: 13, lineHeight: '20px', color: 'var(--color-text-secondary)' }}>{why}</p>
      <dl className="md-kv">
        {rows.map(([l, r, min]) => (
          <Fragment key={l}>
            <dt>{l}</dt>
            <dd className={r >= min ? 'md-pass' : 'md-fail'}>{r.toFixed(1)}:1 {r >= min ? 'pass' : 'avoid'}</dd>
          </Fragment>
        ))}
      </dl>
    </div>
  );
}

function TypePage() {
  const scale = [
    ['Display', 40, 44, 600, '-0.025em', 'Page heroes, empty states'],
    ['Title 1', 28, 34, 600, '-0.02em', 'Page titles'],
    ['Title 2', 22, 28, 600, '-0.015em', 'Section headers'],
    ['Title 3', 17, 24, 600, '-0.01em', 'Card and dialog titles'],
    ['Body', 15, 24, 400, '0', 'AI answers, descriptions'],
    ['UI', 13, 20, 400, '0', 'Tables, forms, menus'],
    ['Caption', 12, 16, 500, '0.01em', 'Labels, metadata'],
    ['Mono', 13, 20, 400, '0', 'IDs, numbers, code'],
  ] as const;
  return (
    <Frame title="Typography" lead="Geist for the interface, Geist Mono for anything a person might copy or compare: record numbers, timestamps, counts. Hierarchy comes from size and weight, not colour.">
      <Section title="Scale">
        <div className="md-card" style={{ overflow: 'hidden' }}>
          <table className="md-table">
            <thead><tr><th>Role</th><th>Sample</th><th>Size / line</th><th>Weight</th><th>Use for</th></tr></thead>
            <tbody>
              {scale.map(([n, s, l, w, t, use]) => (
                <tr key={n}>
                  <td className="md-muted">{n}</td>
                  <td style={{ fontSize: s, lineHeight: `${l}px`, fontWeight: w, letterSpacing: t, fontFamily: n === 'Mono' ? 'var(--brand-font-mono)' : undefined }}>
                    {n === 'Mono' ? 'INC-2041' : 'Payments degraded in EU-West'}
                  </td>
                  <td className="md-mono md-muted">{s} / {l}</td>
                  <td className="md-mono md-muted">{w}</td>
                  <td className="md-muted">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="In context">
        <div className="md-card md-pad" style={{ display: 'grid', gap: 12, maxWidth: 720 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="md-mono md-muted">INC-2041</span>
            <span className="md-badge" data-tone="danger">P1</span>
            <span className="md-badge" data-tone="accent">In progress</span>
          </div>
          <h2 style={{ margin: 0, fontSize: 28, lineHeight: '34px', letterSpacing: '-0.02em', fontWeight: 600 }}>Payments degraded in EU-West</h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-muted)' }}>Opened 09:10 by Monitoring · Assigned to Payments SRE · Updated <span className="md-mono">4 min</span> ago</p>
          <p className="md-answer" style={{ color: 'var(--color-text-secondary)' }}>
            Checkout errors rose from 0.2% to 11% at 09:08. The pattern matches the certificate rotation on 1 December. 1,240 customers are affected so far.
          </p>
        </div>
      </Section>
    </Frame>
  );
}

function ShapePage() {
  return (
    <Frame title="Shape, space and elevation" lead="A 4px grid, small radii and hairlines do the structural work. Shadows are reserved for things that float above the page.">
      <Section title="Spacing" note="4px base. Components use 4 to 24; layouts use 24 to 64.">
        <div className="md-card md-pad" style={{ display: 'flex', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap' }}>
          {[4, 8, 12, 16, 20, 24, 32, 40, 48, 64].map((s) => (
            <div key={s} style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
              <span style={{ width: s, height: s, background: 'var(--color-accent-subtle)', boxShadow: 'inset 0 0 0 1px var(--color-accent-default)', borderRadius: 2 }} />
              <span className="md-mono md-muted" style={{ fontSize: 11 }}>{s}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Radius" note="Tighter than today. Large rounded cards read as consumer apps; enterprise tools feel more exact.">
        <div className="md-grid md-grid-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
          {[['Badge, kbd', 4], ['Control', 6], ['Menu, tooltip', 8], ['Card', 10], ['Panel, dialog', 12]].map(([l, r]) => (
            <div key={l as string} className="md-card" style={{ display: 'grid', gap: 10, padding: 16 }}>
              <span style={{ height: 64, borderRadius: r as number, background: 'var(--color-surface-sunken)', boxShadow: 'inset 0 0 0 1px var(--color-border-default)' }} />
              <span style={{ fontSize: 13 }}>{l}</span><span className="md-mono md-muted">{r}px</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Elevation" note="Four levels. Most of the interface is level 0.">
        <div className="md-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24, padding: 24, background: 'var(--color-surface-sunken)', borderRadius: 12 }}>
          {[['0 · Flat', 'Page sections, tables. Hairline only.', 'none'], ['1 · Raised', 'Buttons, inputs, selected tabs.', 'var(--md-e1)'], ['2 · Floating', 'Menus, popovers, AI action cards.', 'var(--md-e2)'], ['3 · Modal', 'Dialogs, command palette.', 'var(--md-e3)']].map(([t, d, s]) => (
            <div key={t} style={{ padding: 18, borderRadius: 10, background: 'var(--color-surface-base)', border: '1px solid var(--color-border-subtle)', boxShadow: s, display: 'grid', gap: 6 }}>
              <h3 className="md-h3">{t}</h3><span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{d}</span>
            </div>
          ))}
        </div>
      </Section>
    </Frame>
  );
}

function MotionPage() {
  const rules = [
    ['Hover, press', '120ms', 'Colour and shadow only. Never move or scale controls.'],
    ['Enter, appear', '200ms', 'Fade plus 4px rise. Menus, toasts, new AI blocks.'],
    ['Layout, expand', '320ms', 'Height and position changes, like a reasoning summary opening.'],
    ['AI text arriving', '240ms per word', 'Opacity only, no blur theatre. Text must be readable while it streams.'],
    ['Working', 'Until done', 'One indicator per task: a breathing mark or a ring on the running step. Stops when finished.'],
    ['Reduced motion', 'Always', 'Every animation above switches off. State is still clear from text and icons.'],
  ];
  return (
    <Frame title="Motion" lead="Motion exists to explain change: something arrived, opened or is running. If removing an animation loses no information, it should not exist.">
      <Section title="Rules">
        <dl className="md-spec">
          {rules.map(([k, t, d]) => (
            <Fragment key={k}>
              <dt>{k} <span className="md-mono md-muted" style={{ display: 'block' }}>{t}</span></dt>
              <dd style={{ fontSize: 14 }}>{d}</dd>
            </Fragment>
          ))}
        </dl>
      </Section>
      <Section title="Removed from the current build">
        <dl className="md-spec">
          <dt>Spinning orb</dt><dd style={{ fontSize: 14 }}>Replaced by Facet. Its cut turns in quarter steps only while work is in progress.</dd>
          <dt>Glow and travelling light</dt><dd style={{ fontSize: 14 }}>Decorative. Progress is shown by the step that is running.</dd>
          <dt>Blur-in words</dt><dd style={{ fontSize: 14 }}>Softened to an opacity fade so streaming text stays crisp.</dd>
        </dl>
      </Section>
    </Frame>
  );
}

function AgentFlow() {
  return (
    <>
      <Section title="1 · Ask and prepare" note="The agent answers with what it found, the tool it used and its sources, then proposes an action instead of a paragraph.">
        <div className="md-ai">
          <span style={{ paddingTop: 1 }}><AgentMark size="sm" /></span>
          <div className="md-ai-head"><b>Illuminaite</b><span className="md-muted">Checked 3 sources in 2.1s</span></div>
          <div className="md-ai-body">
            <div className="md-tool">
              <span>{I.check}</span>
              <span>Searched incidents <span className="md-mono md-muted">state=open · priority≤2</span></span>
              <span className="md-mono md-muted">14 results · 340ms</span>
            </div>
            <p className="md-answer">
              Checkout errors in EU-West rose to 11% at 09:08, and there is no open incident for it yet<span className="md-cite">1</span>.
              The pattern matches the certificate rotation on 1 December<span className="md-cite">2</span>. I've prepared an incident for Payments SRE below.
            </p>
            <div className="md-sources">
              <span className="md-source"><b>1</b>Checkout errors · Monitoring</span>
              <span className="md-source"><b>2</b>CHG-877 · Change</span>
              <span className="md-source"><b>3</b>Certificate runbook · Knowledge</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="2 · Review and approve" note="An editable preview, not text. AI-filled fields carry a thin accent edge. Validation is inline. The approve button says exactly what will happen.">
        <div className="md-action" style={{ maxWidth: 760 }}>
          <header>
            <h3 className="md-h3">Create incident</h3>
            <span className="md-badge" data-tone="warning">Needs approval</span>
            <span className="md-grow" />
            <span className="md-muted" style={{ fontSize: 12, display: 'inline-flex', gap: 6, alignItems: 'center' }}><span style={{ width: 14, height: 14, display: 'inline-flex' }}>{I.lock}</span>Runs with your permissions</span>
          </header>
          <div className="md-body">
            <div className="md-field md-span-2">
              <span className="md-label">Short description</span>
              <div className="md-input" data-ai>Checkout failures in EU-West after certificate rotation</div>
            </div>
            <div className="md-field">
              <span className="md-label">Caller</span>
              <div className="md-input">Srikanth R.</div>
            </div>
            <div className="md-field">
              <span className="md-label">Configuration item</span>
              <div className="md-input" data-ai><span className="md-mono">payments-gw-euw</span></div>
            </div>
            <div className="md-field">
              <span className="md-label">Priority</span>
              <div className="md-prio" role="img" aria-label="Priority P2 selected">
                <span>P1</span><span data-on>P2</span><span>P3</span><span>P4</span>
              </div>
            </div>
            <div className="md-field">
              <span className="md-label">Assignment group</span>
              <div className="md-input" data-invalid><span className="md-muted">Select a group</span></div>
              <span className="md-hint" data-tone="warning">Required for P2. Suggested: Payments SRE.</span>
            </div>
          </div>
          <footer>
            <span className="md-hint">Incidents · 1 new record</span>
            <span className="md-grow" />
            <button type="button" className="md-btn" data-v="ghost">Discard</button>
            <button type="button" className="md-btn" data-v="secondary">Edit all fields</button>
            <button type="button" className="md-btn" data-v="primary" aria-disabled="true">Approve and create</button>
          </footer>
        </div>
      </Section>

      <Section title="3 · Run and record" note="Each step is visible while it runs and stays in the history afterwards.">
        <div className="md-card md-pad" style={{ maxWidth: 560 }}>
          <ol className="md-tl">
            <li><span className="md-node" data-s="done">{I.check}</span><span>Approved by you</span><span className="md-mono md-muted">12:21:04</span></li>
            <li><span className="md-node" data-s="done">{I.check}</span><span>Created <span className="md-mono">INC-2041</span></span><span className="md-mono md-muted">12:21:05</span></li>
            <li><span className="md-node" data-s="run" /><span>Notifying Payments SRE on-call</span><span className="md-mono md-muted">running</span></li>
            <li><span className="md-node" /><span className="md-muted">Link to CHG-877</span><span className="md-mono md-muted">queued</span></li>
          </ol>
        </div>
      </Section>
    </>
  );
}

function CompositionsPage() {
  return (
    <Frame title="In context" lead="The direction applied to Illuminaite's core moment: a person asks, the agent prepares an action, the person approves, and it runs with a visible history.">
      <AgentFlow />

      <Section title="Data" note="Dense and quiet. Mono for numbers, tinted badges for state, accent only for the selected row.">
        <div className="md-card" style={{ overflow: 'hidden' }}>
          <table className="md-table">
            <thead><tr><th>Number</th><th>Short description</th><th>Priority</th><th>State</th><th>Assigned to</th><th style={{ textAlign: 'right' }}>Updated</th></tr></thead>
            <tbody>
              {[
                ['INC-2041', 'Checkout failures in EU-West', ['danger', 'P1'], ['accent', 'In progress'], 'Payments SRE', '4 min'],
                ['INC-2039', 'VPN drops for Colombo office', ['warning', 'P2'], ['warning', 'Needs approval'], 'Network Ops', '18 min'],
                ['INC-2031', 'Laptop encryption policy failed', ['neutral', 'P3'], ['neutral', 'New'], 'Endpoint', '1 h'],
                ['INC-2010', 'Payroll export delayed', ['neutral', 'P3'], ['success', 'Resolved'], 'HR Systems', '3 h'],
              ].map(([n, d, p, s, a, u], i) => (
                <tr key={n as string} data-selected={i === 0 || undefined}>
                  <td className="md-mono">{n as string}</td>
                  <td>{d as string}</td>
                  <td><span className="md-badge" data-tone={(p as string[])[0]}>{(p as string[])[1]}</span></td>
                  <td><span className="md-badge" data-tone={(s as string[])[0]}>{(s as string[])[1]}</span></td>
                  <td className="md-muted">{a as string}</td>
                  <td className="md-mono md-muted" style={{ textAlign: 'right' }}>{u as string}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="md-card md-pad" style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="md-btn" data-v="primary">Approve and create</button>
            <button type="button" className="md-btn" data-v="secondary">Edit</button>
            <button type="button" className="md-btn" data-v="ghost">Cancel</button>
            <button type="button" className="md-btn" data-v="danger">Reject</button>
            <button type="button" className="md-btn" data-v="secondary">Search <span className="md-kbd">⌘K</span></button>
            <button type="button" className="md-btn" data-v="primary" aria-disabled="true">Disabled</button>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button type="button" className="md-btn" data-v="primary" data-size="lg">Large 40</button>
            <button type="button" className="md-btn" data-v="primary">Default 32</button>
            <button type="button" className="md-btn" data-v="primary" data-size="sm">Small 26</button>
          </div>
        </div>
      </Section>
    </Frame>
  );
}

/** Both modes at once, with the same accent, for judging balance. */
function SideBySidePage() {
  const [option, setOption] = useState<OptionId>('signal');
  const seed = OPTIONS.find((o) => o.id === option)!.seed;
  return (
    <div>
      <ThemeProvider mode="dark" seed={seed} radius={6} className="md">
        <div className="md-bar">
          <span className="md-eyebrow">Illuminaite One direction</span>
          <div className="md-seg" role="group" aria-label="Accent option">
            {OPTIONS.map((o) => (
              <button key={o.id} type="button" aria-pressed={o.id === option} onClick={() => setOption(o.id)}>{o.name}</button>
            ))}
          </div>
        </div>
      </ThemeProvider>
      <div className="md-split">
        {(['dark', 'light'] as const).map((m) => (
          <ThemeProvider key={m} mode={m} seed={seed} radius={6} className="md">
            <h1 className="md-h2">{m === 'dark' ? 'Dark' : 'Light'}</h1>
            <AgentFlow />
          </ThemeProvider>
        ))}
      </div>
    </div>
  );
}

function DoDontPage() {
  const pairs: { ok: boolean; title: string; note: string; stage: ReactNode }[] = [
    { ok: true, title: 'One primary action per view', note: 'Green marks the single thing to do next.',
      stage: <div style={{ display: 'flex', gap: 8 }}><button type="button" className="md-btn" data-v="ghost">Cancel</button><button type="button" className="md-btn" data-v="primary">Approve</button></div> },
    { ok: false, title: 'Green everywhere', note: 'When everything is accented, nothing is.',
      stage: <div style={{ display: 'flex', gap: 8 }}><button type="button" className="md-btn" data-v="primary">Cancel</button><button type="button" className="md-btn" data-v="primary">Edit</button><button type="button" className="md-btn" data-v="primary">Approve</button></div> },
    { ok: true, title: 'Status with words', note: 'Readable for colour-blind users and in screenshots.',
      stage: <span className="md-badge" data-tone="warning">Needs approval</span> },
    { ok: false, title: 'Status as a coloured dot', note: 'Ambiguous without a legend, and invisible to some users.',
      stage: <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--color-warning-default)' }} aria-label="Unlabelled status" role="img" /> },
    { ok: true, title: 'Propose, then act', note: 'Sensitive changes arrive as a preview with an explicit approve step.',
      stage: <span className="md-badge" data-tone="warning">Create incident · Needs approval</span> },
    { ok: false, title: 'Act, then report', note: '"I created INC-2041 for you" without consent breaks trust and policy.',
      stage: <span className="md-muted" style={{ fontSize: 14 }}>Done. I created INC-2041.</span> },
    { ok: true, title: 'Flat surfaces, hairline edges', note: 'Structure from spacing and 1px lines.',
      stage: <div className="md-card md-pad" style={{ width: 200 }}><span style={{ fontSize: 13 }}>Incident summary</span></div> },
    { ok: false, title: 'Glass, glow and gradients', note: 'Looks like every AI demo and hurts legibility.',
      stage: <div style={{ width: 200, padding: 20, borderRadius: 20, background: 'linear-gradient(135deg, color-mix(in oklab, var(--color-accent-default) 40%, transparent), transparent)', boxShadow: '0 0 40px color-mix(in oklab, var(--color-accent-default) 50%, transparent)' }}><span style={{ fontSize: 13 }}>Incident summary</span></div> },
  ];
  return (
    <Frame title="Do and don't" lead="The visual rules that keep Illuminaite One consistent as more teams build on it.">
      <div className="md-grid md-grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        {pairs.map((p) => (
          <div key={p.title} className="md-card md-dd">
            <div className="md-stage">{p.stage}</div>
            <div className="md-cap">
              <span className="md-verdict" data-ok={p.ok || undefined} data-no={!p.ok || undefined}>{p.ok ? 'Do' : "Don't"}</span>
              <b style={{ fontWeight: 600 }}>{p.title}</b>
              <span className="md-muted">{p.note}</span>
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

const meta: Meta = { title: 'Archive/Illuminaite One/Direction', parameters: { layout: 'fullscreen', bleed: true } };
export default meta;

export const Overview: StoryObj = { render: () => <OverviewPage /> };
export const Colour: StoryObj = { render: () => <ColourPage /> };
export const Typography: StoryObj = { render: () => <TypePage /> };
export const ShapeSpaceElevation: StoryObj = { name: 'Shape, space and elevation', render: () => <ShapePage /> };
export const Motion: StoryObj = { render: () => <MotionPage /> };
export const InContext: StoryObj = { name: 'In context', render: () => <CompositionsPage /> };
export const DarkAndLight: StoryObj = { name: 'Dark and light', render: () => <SideBySidePage /> };
export const DoAndDont: StoryObj = { name: "Do and don't", render: () => <DoDontPage /> };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ThemeProvider } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import './glass.css';

/*
 * Concept: Priya's home in "accessible glass", from the client's visual reference.
 * Glass is used for floating panels only; text always sits on a near-opaque layer (WCAG 4.5:1),
 * and everything turns solid with prefers-reduced-transparency or the "Solid" switch.
 */

const TICKS = [38, 34, 31, 29, 27, 30, 26, 24, 28, 33, 41, 47, 55, 62, 70, 76, 81, 84, 86, 88, 90, 91, 93, 94];
const tickColour = (v: number) => (v < 40 ? 'var(--g-bad)' : v < 70 ? 'var(--g-warn)' : 'var(--g-good)');

function Callout({ x, y, side, title, value, children }: { x: string; y: string; side: 'l' | 'r'; title: string; value: string; children?: ReactNode }) {
  return (
    <div className="g-call" data-side={side} style={{ left: x, top: y }}>
      <span className="g-call-ico">{children}</span>
      <span><b>{title}</b><small>{value}</small></span>
    </div>
  );
}

function Laptop({ fixed }: { fixed: boolean }) {
  return (
    <svg className="g-laptop" viewBox="0 0 420 300" role="img" aria-label="Priya’s laptop, Latitude 7440">
      <rect x="62" y="20" width="296" height="196" rx="14" fill="#1c2a22" />
      <rect x="72" y="30" width="276" height="176" rx="6" fill="#eef4e6" />
      <rect x="72" y="30" width="276" height="22" rx="6" fill="#dfe9d2" />
      <circle cx="84" cy="41" r="3" fill="#9db38a" /><circle cx="94" cy="41" r="3" fill="#9db38a" /><circle cx="104" cy="41" r="3" fill="#9db38a" />
      <rect x="86" y="66" width="120" height="10" rx="5" fill="#1c2a22" opacity=".8" />
      <rect x="86" y="84" width="180" height="6" rx="3" fill="#1c2a22" opacity=".25" />
      <rect x="86" y="96" width="150" height="6" rx="3" fill="#1c2a22" opacity=".25" />
      <rect x="86" y="118" width="80" height="62" rx="8" fill="#ffffff" />
      <rect x="174" y="118" width="80" height="62" rx="8" fill="#ffffff" />
      <rect x="262" y="118" width="72" height="62" rx="8" fill={fixed ? '#c6f36b' : '#ffe3b3'} />
      <path d="M96 166 l14 -14 l12 8 l20 -22" stroke="#2f7d4f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M184 160 h60" stroke="#1c2a22" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
      <path d="M184 146 h44" stroke="#1c2a22" strokeOpacity=".3" strokeWidth="6" strokeLinecap="round" />
      <text x="298" y="156" textAnchor="middle" fontSize="20" fontWeight="700" fill="#1c2a22">{fixed ? '94' : '82'}</text>
      <path d="M30 222 h360 l-22 30 a10 10 0 0 1 -8 4 h-300 a10 10 0 0 1 -8 -4z" fill="#2a3a30" />
      <rect x="176" y="226" width="68" height="6" rx="3" fill="#41554a" />
      <ellipse cx="210" cy="276" rx="190" ry="12" fill="#1c2a22" opacity=".12" />
    </svg>
  );
}

function GlassHome({ solid: solidArg = false }: { solid?: boolean }) {
  const [solid, setSolid] = useState(solidArg);
  const [tab, setTab] = useState<'now' | 'today' | 'week'>('now');
  const [approved, setApproved] = useState(false);
  const [q, setQ] = useState('');
  const [scan, setScan] = useState<'idle' | 'checking' | 'done'>('idle');
  const [asked, setAsked] = useState('');
  const fixed = scan === 'done' && /slow|laptop|present/i.test(asked);
  useEffect(() => setSolid(solidArg), [solidArg]);

  const ask = (text: string) => {
    if (!text.trim()) return;
    setAsked(text.trim()); setQ(''); setScan('checking');
    setTimeout(() => setScan('done'), 2600);
  };
  const needs = approved ? 1 : 2;

  return (
    <ThemeProvider brand="illuminaite" mode="light" className="g-page">
      <div className="g-window" data-solid={solid || undefined}>
        <div className="g-scene" aria-hidden><span className="g-blob g-b1" /><span className="g-blob g-b2" /><span className="g-blob g-b3" /><span className="g-grid" /></div>

        <header className="g-top">
          <span className="g-logo"><AgentMark size="md" /><b>illuminaite</b></span>
          <nav className="g-pills g-glass" aria-label="Main">
            {['Home', 'My requests', 'Help'].map((n, i) => <a key={n} href="#" aria-current={i === 0 ? 'page' : undefined} onClick={(e) => e.preventDefault()}>{n}</a>)}
          </nav>
          <div className="g-me">
            <button type="button" className="g-icon g-glass" aria-label="Solid panels" aria-pressed={solid} title="Solid panels (reduce transparency)" onClick={() => setSolid((s) => !s)}>{I.table}</button>
            <button type="button" className="g-icon g-glass" aria-label="Notifications, 2 new">{I.bell}<span className="g-dot" /></button>
            <span className="g-avatar">PS</span>
            <span className="g-me-t"><b>Priya Shah</b><small>Fundraising Lead</small></span>
          </div>
        </header>

        <div className="g-grid3">
          {/* ---------------- left */}
          <div className="g-col">
            <div className="g-title">
              <h1>Good morning, Priya.</h1>
              <p><span>{I.hotel} Manchester office</span><span>{I.clock} Thursday 3 December</span></p>
            </div>

            <section className="g-card g-glass" aria-labelledby="g-needs">
              <div className="g-card-h"><h2 id="g-needs">Needs you</h2><button type="button" className="g-more" aria-label="More">···</button></div>
              <div className="g-tabs" role="tablist" aria-label="When">
                {([['now', 'Now'], ['today', 'Today'], ['week', 'This week']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
              </div>
              <p className="g-big">{needs} {needs === 1 ? 'thing' : 'things'}<span className="g-chip">{approved ? 'Tom approved' : '1 approval'}</span></p>
              <ul className="g-needs">
                <li>
                  <span className="g-ni g-amber">{I.pulse}</span>
                  <span><b>Salesforce is slow in Manchester</b><small>Being fixed. Your 11:00 call sheet is exported.</small></span>
                </li>
                <li data-done={approved || undefined}>
                  <span className="g-ni">{approved ? I.check : I.key}</span>
                  <span><b>{approved ? 'Tom’s licence approved' : 'Approve Tom Reid’s licence'}</b><small>{approved ? 'Ready for Monday 08:30' : 'Raiser’s Edge · £38 a month'}</small></span>
                  {!approved && <button type="button" className="g-btn" onClick={() => setApproved(true)}>Approve</button>}
                </li>
              </ul>
            </section>

            <section className="g-card g-glass" aria-labelledby="g-health">
              <div className="g-card-h"><h2 id="g-health">Laptop health</h2><button type="button" className="g-ai">{I.pulse}Insights</button></div>
              <p className="g-sub"><b>{fixed ? '+12 since your ask' : '+40% faster start-up'}</b> after this morning’s clean-up</p>
              <div className="g-ticks" role="img" aria-label="Health over the last 12 hours, rising from 38 to 94">{TICKS.map((v, i) => <i key={i} style={{ height: `${30 + v * 0.5}%`, background: tickColour(v) }} />)}</div>
              <div className="g-row"><span>Last 12 hours</span><b>{fixed ? 94 : 82} / 100 today</b></div>
            </section>
          </div>

          {/* ---------------- centre hero */}
          <div className="g-hero">
            <div className="g-stage">
              <Laptop fixed={fixed} />
              <svg className="g-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path d="M74 20 L58 34" /><path d="M20 52 L36 46" /><path d="M78 62 L62 56" />
              </svg>
              <Callout x="68%" y="6%" side="r" title="Disk" value={fixed ? '15 GB free' : '11 GB freed at 07:10'}>{I.server}</Callout>
              <Callout x="-2%" y="44%" side="l" title="Battery" value="71% health · falling">{I.clock}</Callout>
              <Callout x="70%" y="56%" side="r" title="Board room 2" value="Tested for 14:00">{I.check}</Callout>
              <div className="g-ring" style={{ ['--v' as string]: fixed ? 94 : 82 }}><b>{fixed ? 94 : 82}</b><small>Health score</small></div>
            </div>

            <form className="g-ask g-glass" onSubmit={(e: FormEvent) => { e.preventDefault(); ask(q); }}>
              <div className="g-card-h"><h2>What do you need?</h2><span className="g-hint">Ask in your own words</span></div>
              <div className="g-wave" aria-hidden>{Array.from({ length: 64 }, (_, i) => <i key={i} data-on={scan === 'checking' || undefined} style={{ animationDelay: `${i * 22}ms`, height: `${30 + ((i * 37) % 60)}%` }} />)}</div>
              <div className="g-askrow">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="My laptop is slow and I present in an hour…" aria-label="What do you need?" />
                <button type="submit" className="g-btn">Ask</button>
              </div>
              <p className="g-status" role="status">
                {scan === 'idle' && <><span className="g-pill">Ready</span>Knows your laptop, role, calendar and permissions</>}
                {scan === 'checking' && <><span className="g-pill">Checking…</span>Illuminaite is checking your laptop, calendar and access<span className="g-spin" /></>}
                {scan === 'done' && <><span className="g-pill g-ok">Done</span>{fixed ? 'Fixed in 6 minutes: Teams cache, OneDrive sync, 11 GB freed. Nothing needed a person.' : `Understood “${asked.slice(0, 48)}”. On it; I’ll keep you posted here.`}</>}
              </p>
              {scan === 'idle' && <div className="g-sugs">{['My laptop is slow and I present in an hour', 'New phone, can’t sign in', 'Access to the donor database'].map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>}
            </form>
          </div>

          {/* ---------------- right */}
          <div className="g-col">
            <section className="g-card g-glass" aria-labelledby="g-office">
              <div className="g-card-h"><h2 id="g-office">Manchester office</h2><button type="button" className="g-more" aria-label="More">···</button></div>
              <div className="g-office">
                <div className="g-map" aria-label="Services in Manchester: 8 healthy, CRM (Salesforce) degraded" role="img">
                  {['Email', 'Teams', 'Wi-Fi', 'CRM', 'Print', 'Sage', 'VPN', 'Rooms', 'HR'].map((s) => <span key={s} data-warn={s === 'CRM' || undefined}>{s}</span>)}
                </div>
                <dl className="g-stats">
                  <div><dt>{I.check}Services healthy</dt><dd>8 of 9</dd></div>
                  <div><dt>{I.users}People affected</dt><dd>212</dd></div>
                  <div><dt>{I.undo}Fixed for you, this month</dt><dd>5</dd></div>
                </dl>
              </div>
              <div className="g-person">
                <span className="g-avatar g-avatar-sm">JE</span>
                <span><b>Jordan Ellis</b><small>Your service desk contact</small></span>
                <dl><div><dt>Replies in</dt><dd>~20 min</dd></div><div><dt>Rating</dt><dd>4.7</dd></div></dl>
              </div>
            </section>

            <section className="g-handled" aria-labelledby="g-handled">
              <h2 id="g-handled">Handled for you</h2>
              <div className="g-tiles">
                {[[I.laptop, 'Laptop', '11 GB freed'], [I.key, 'Access', 'Grants 2027 drive'], [I.shield, 'Email', 'Phishing removed'], [I.hotel, 'Room', 'Board room 2 tested']].map(([ic, t, d]) => (
                  <div key={t as string} className="g-tile g-glass"><span className="g-ni">{ic}</span><span><b>{t}</b><small>{d}</small></span></div>
                ))}
              </div>
            </section>
          </div>
        </div>
        <p className="g-foot">Concept · Brightwater sample data · Text meets WCAG AA contrast on every panel; switch to solid panels with the grid button or your system’s “Reduce transparency”.</p>
      </div>
    </ThemeProvider>
  );
}

const meta: Meta<typeof GlassHome> = {
  title: 'Archive/Concepts/Glass home',
  component: GlassHome,
  argTypes: { solid: { control: 'boolean', description: 'Solid panels, as with the system “Reduce transparency” setting' } },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'Priya’s home as an accessible-glass concept, from the client’s visual reference. Glass is limited to floating panels over a calm backdrop; text sits on near-opaque layers; a solid fallback follows prefers-reduced-transparency.' } },
  },
};
export default meta;
type S = StoryObj<typeof GlassHome>;
export const Glass: S = { name: 'Glass' };
export const Solid: S = { name: 'Solid (reduced transparency)', args: { solid: true } };

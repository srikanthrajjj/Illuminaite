import { useEffect, useMemo, useRef, useState } from 'react';
import type { Tab } from './Workbench';
import { Glyph } from './icons';

import { HomeHero } from './HomeHero';
import type { Req } from './requests';
import './agent-home.css';

/*
 * Network support home (agent persona), ask-first. An ask bar with engineer shortcuts, five
 * KPIs, then two rows: priority requests, active incidents, recommended next steps; network
 * health (07:40 policy change marked), top issue categories, recent change events.
 * Anything about R-2041 opens its investigation workspace on the right tab.
 * Simulated data.
 */

const KPIS = [
  { icon: 'layers', value: '12', label: 'My queue', extra: '+3 new', tone: 'green' },
  { icon: 'boltLine', value: '2', label: 'High priority', tone: 'red' },
  { icon: 'checkCircle', value: '18', label: 'Resolved today', tone: 'green' },
  { icon: 'pulse', value: '99.1%', label: 'Network availability', delta: { dir: 'down', text: '0.6%', tone: 'bad' }, tone: 'green' },
  { icon: 'users', value: '12', label: 'Users affected', delta: { dir: 'up', text: '9', tone: 'bad' }, tone: 'green' },
] as const;

type Go = { tab: Tab } | { scroll: string };

const CHIPS: { icon: 'wifiLine' | 'pulse' | 'layers' | 'calendar'; label: string; go: Go }[] = [
  { icon: 'wifiLine', label: 'Investigate a VPN issue', go: { tab: 'trace' } },
  { icon: 'pulse', label: 'Check network health', go: { scroll: 'ag-health' } },
  { icon: 'layers', label: 'Find related incidents', go: { tab: 'reports' } },
  { icon: 'calendar', label: 'Summarize recent changes', go: { scroll: 'ag-changes' } },
];

const CHANGES = [
  { icon: 'fileDoc', title: 'Gateway policy updated', meta: '07:40 AM · VPN-Remote-Access', hot: true },
  { icon: 'refreshLine', title: 'VPN service restart', meta: 'Yesterday, 11:20 PM' },
  { icon: 'shield', title: 'Firewall rules updated', meta: 'Dec 7, 6:15 PM' },
] as const;

const TYPES = [
  { label: 'VPN / remote access', pct: 42 },
  { label: 'Application access', pct: 21 },
  { label: 'Authentication / SSO', pct: 15 },
  { label: 'Network connectivity', pct: 10 },
  { label: 'Other', pct: 12 },
];

/* Gateway availability, every 30 minutes. Dip after the 07:40 policy change. */
const DAY = Array.from({ length: 43 }, (_, i) => {
  const h = i / 2;
  const base = 99.55 + Math.sin(i * 1.7) * 0.18 + Math.cos(i * 0.6) * 0.1;
  const dip = h >= 7.5 && h <= 9.5 ? 2.6 * Math.exp(-((h - 7.9) ** 2) / 0.35) : 0;
  return { t: h, v: Math.min(99.95, +(base - dip).toFixed(2)) };
});
const WEEK = [99.7, 99.6, 99.8, 99.7, 99.5, 99.7, 98.9].map((v, i) => ({ t: i, v }));
const WEEK_LABELS = ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Today'];

const fmtHour = (h: number) => { const hh = Math.floor(h); const mm = Math.round((h - hh) * 60); const ap = hh < 12 ? 'AM' : 'PM'; const h12 = hh % 12 === 0 ? 12 : hh % 12; return `${h12}:${String(mm).padStart(2, '0')} ${ap}`; };

export interface AgentHomeProps {
  req: Req;
  /** Open the R-2041 workspace, optionally on a given investigate tab. */
  onOpen: (tab?: Tab) => void;
  /** Anything the home can't answer itself starts a conversation. */
  onAsk?: (q: string) => void;
  /** Possible or declared major incident (MI-0042), shown as one banner above the KPIs. */
  incident?: { stage: 'candidate' | 'open' | 'resolved'; status: string; count: number; closed: number; p1: boolean } | null;
  onOpenIncident?: () => void;
}

/* Read an engineer's ask: R-2041 topics open the workspace, health and changes jump to their card. */
function route(q: string): Go | null {
  if (/related|similar|other (users|reports)|incident/i.test(q)) return { tab: 'reports' };
  if (/policy|gateway|cert|group|v14/i.test(q)) return { tab: 'policy' };
  if (/vpn|aisha|r-?2041|sign.?in|auth/i.test(q)) return { tab: 'trace' };
  if (/health|availab|latency|uptime/i.test(q)) return { scroll: 'ag-health' };
  if (/change|deploy|restart|firewall/i.test(q)) return { scroll: 'ag-changes' };
  return null;
}

export function AgentHome({ req, onOpen, onAsk, incident, onOpenIncident }: AgentHomeProps) {
  const fixSent = /confirm|waiting for you/i.test(req.statusText) || req.status === 'completed';
  const done = req.status === 'completed';
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState<string | null>(null);
  const [miss, setMiss] = useState(false);

  const go = (g: Go) => {
    if ('tab' in g) { onOpen(g.tab); return; }
    const el = document.getElementById(g.scroll);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlash(g.scroll); window.setTimeout(() => setFlash(null), 1400);
  };
  const submit = () => {
    const t = q.trim(); if (!t) return;
    const g = route(t);
    if (g) { go(g); setQ(''); setMiss(false); } else if (onAsk) { onAsk(t); setQ(''); } else setMiss(true);
  };

  const recs = fixSent
    ? [
        { icon: 'play', text: done ? 'Link the 7 related VPN reports to R-2041 and close them' : 'Wait for Aisha to confirm the fix, then close R-2041', tab: 'reports' as Tab },
        { icon: 'flask', text: 'Re-run the VPN access test for Aisha', tab: 'trace' as Tab },
        { icon: 'nodes', text: 'Review 8 related VPN reports', tab: 'reports' as Tab },
      ]
    : [
        { icon: 'play', text: 'Check the 07:40 gateway policy change against affected user groups', tab: 'policy' as Tab },
        { icon: 'flask', text: 'Run VPN access test for Aisha', tab: 'trace' as Tab },
        { icon: 'nodes', text: 'Review 8 related VPN reports', tab: 'reports' as Tab },
      ];

  return (
    <div className="ag">
      <HomeHero
        id="ag"
        value={q}
        onChange={(v) => { setQ(v); setMiss(false); }}
        onSubmit={submit}
        placeholder="Ask Illuminaite about network, requests or incidents…"
        chips={CHIPS.map((c) => ({ icon: c.icon, label: c.label, onClick: () => go(c.go) }))}
        hint={miss ? 'In this demo, try a VPN issue, the gateway policy, related incidents, network health or recent changes.' : null}
      />

      {incident && onOpenIncident && (
        <section className="ag-mi" data-stage={incident.stage} aria-label="Major incident">
          <span className="ag-mi-mark" aria-hidden />
          <div>
            <b>{incident.stage === 'candidate' ? `${incident.count} VPN requests look related` : incident.stage === 'resolved' ? 'MI-0042 resolved: VPN sign-ins restored' : `MI-0042 · VPN sign-ins failing for ${incident.count} people`}</b>
            <span>{incident.stage === 'candidate' ? 'Possible major incident · grouped by Illuminaite at 10:26 · still growing' : incident.stage === 'resolved' ? `${incident.closed} of ${incident.count} requests closed · ${incident.count - incident.closed} reopened` : `${incident.p1 ? 'P1' : 'P2'} major incident · ${incident.status}`}</span>
          </div>
          <button type="button" className={incident.stage === 'candidate' ? 'ah-primary' : 'ah-secondary'} onClick={onOpenIncident}>{incident.stage === 'candidate' ? 'Review' : 'Open'}</button>
        </section>
      )}

      <section className="ag-kpis" aria-label="Today">
        {KPIS.map((k0) => {
          const k = k0.label === 'Users affected' && incident ? { ...k0, value: String(incident.stage === 'resolved' ? incident.count - incident.closed : incident.count) } : k0;
          return (
            <div key={k.label} className="ag-kpi" data-tone={k.tone}>
              <div>
                <span>{k.label}</span>
                <b>{k.value}</b>
              </div>
              {'extra' in k && <em className="ag-badge">{k.extra}</em>}
              {'delta' in k && (() => { const A = k.delta.dir === 'up' ? Glyph.trendUp : Glyph.trendDown; return (
                <em className="ag-badge" data-tone={k.delta.tone}><A /><span className="ah-sr">{k.delta.dir === 'up' ? 'up' : 'down'} </span>{k.delta.text}</em>
              ); })()}
            </div>
          );
        })}
      </section>

      <div className="ag-row3">
        <section className="ag-card" aria-labelledby="ag-pri-h">
          <div className="ag-card-head">
            <h2 id="ag-pri-h">Priority requests <span>(2)</span></h2>
            <button type="button" className="ag-link">View queue <Glyph.chevronRight /></button>
          </div>
          <ul className="ag-pri">
            <li data-top>
              <button type="button" className="ag-pri-btn" onClick={() => onOpen()}>
                <span className="ag-av" aria-hidden>AK</span>
                <span className="ag-pri-main">
                  <span className="ag-pri-tags"><span className="ag-id">{req.id}</span><span className="ag-pill" data-tone="high">High</span>{fixSent && <span className="ag-pill" data-tone="ok">{done ? 'Resolved' : 'Fix sent'}</span>}</span>
                  <span className="ag-pri-title">VPN not connecting, authentication failed</span>
                  <span className="ag-pri-who">Aisha Khan · Fundraising · 24 min ago</span>
                </span>
                <Glyph.chevronRight className="ag-row-chev" />
              </button>
            </li>
            <li>
              <div className="ag-pri-btn" data-static>
                <span className="ag-av" aria-hidden>VR</span>
                <span className="ag-pri-main">
                  <span className="ag-pri-tags"><span className="ag-id">R-2048</span><span className="ag-pill" data-tone="med">Medium</span></span>
                  <span className="ag-pri-title">Intermittent access to SharePoint</span>
                  <span className="ag-pri-who">Vikram Rao · Finance · 1 hr ago</span>
                </span>
              </div>
            </li>
          </ul>
        </section>

        <section className="ag-card" aria-labelledby="ag-inc-h">
          <div className="ag-card-head">
            <h2 id="ag-inc-h">Active incidents</h2>
            <button type="button" className="ag-link">View all <Glyph.chevronRight /></button>
          </div>
          <p className="ag-inc-count"><b>2</b><span className="ag-pill" data-tone="high">Ongoing</span></p>
          <ul className="ag-inc">
            <li data-tone="high">
              <button type="button" onClick={() => (onOpenIncident ? onOpenIncident() : onOpen('reports'))}>
                <span className="ag-inc-mark" aria-hidden />
                <span><b>VPN authentication failures ({incident ? incident.count : 12} users)</b><em>Since 07:42 AM · {incident && incident.stage !== 'candidate' ? 'MI-0042' : 'possible major incident'}</em></span>
                <Glyph.chevronRight className="ag-row-chev" />
              </button>
            </li>
            <li data-tone="med">
              <button type="button">
                <span className="ag-inc-mark" aria-hidden />
                <span><b>Intermittent SharePoint access</b><em>Since 9:14 AM</em></span>
                <Glyph.chevronRight className="ag-row-chev" />
              </button>
            </li>
          </ul>
        </section>

        <section className="ag-card" aria-labelledby="ag-rec-h">
          <div className="ag-card-head"><h2 id="ag-rec-h">Recommended by Illuminaite</h2></div>
          <ul className="ag-recs">
            {recs.map((r, i) => { const I = Glyph[r.icon as 'play']; return (
              <li key={r.text}>
                <button type="button" data-top={i === 0 || undefined} onClick={() => onOpen(r.tab)}><I /><span>{r.text}</span><Glyph.chevronRight className="ag-row-chev" /></button>
              </li>
            ); })}
          </ul>
        </section>
      </div>

      <div className="ag-row3">
        <HealthChart flash={flash === 'ag-health'} />
        <TypesDonut />
        <section className="ag-card" id="ag-changes" data-flash={flash === 'ag-changes' || undefined} aria-labelledby="ag-chg-h">
          <div className="ag-card-head">
            <h2 id="ag-chg-h">Recent change events</h2>
            <button type="button" className="ag-link">View all <Glyph.chevronRight /></button>
          </div>
          <ul className="ag-changes">
            {CHANGES.map((c) => { return (
              <li key={c.title}>
                <button type="button" data-top={'hot' in c || undefined} onClick={'hot' in c ? () => onOpen('policy') : undefined}>
                                    <span><b>{c.title}</b><em>{c.meta}</em></span>
                  {'hot' in c && <Glyph.chevronRight className="ag-row-chev" />}
                </button>
              </li>
            ); })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function HealthChart({ flash }: { flash?: boolean }) {
  const [range, setRange] = useState<'24h' | '7d'>('24h');
  const [hover, setHover] = useState<number | null>(null);
  const data = range === '24h' ? DAY : WEEK;
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(520);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e!.contentRect.width))));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const H = 190, L = 44, R = 10, T = 10, B = 26;
  const min = 96, max = 100;
  const xMax = range === '24h' ? 21 : 6;
  const x = (t: number) => L + (t / xMax) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const path = useMemo(() => {
    const pts = data.map((d) => [x(d.t), y(d.v)] as const);
    // smooth (Catmull-Rom to Bezier)
    let d = `M ${pts[0]![0]} ${pts[0]![1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2;
      d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
    }
    return d;
  }, [range, W]);
  const lowest = DAY.reduce((m, d) => (d.v < m.v ? d : m));
  const event = range === '24h' ? { t: lowest.t, v: lowest.v } : { t: 6, v: 98.9 };
  const ticks = range === '24h' ? [0, 3, 6, 9, 12, 15, 18, 21].map((h) => ({ t: h, l: h === 0 ? '12 AM' : h === 12 ? '12 PM' : h < 12 ? `${h} AM` : `${h - 12} PM` })) : WEEK_LABELS.map((l, i) => ({ t: i, l }));
  const hp = hover != null ? data[hover] : null;

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const t = ((px - L) / (W - L - R)) * xMax;
    let best = 0;
    data.forEach((d, i) => { if (Math.abs(d.t - t) < Math.abs(data[best]!.t - t)) best = i; });
    setHover(best);
  };

  return (
    <section className="ag-card ag-health" id="ag-health" data-flash={flash || undefined} aria-labelledby="ag-health-h">
      <div className="ag-card-head">
        <h2 id="ag-health-h" className="ag-h2-ico">Network health</h2>
        <label className="ag-select"><span className="ah-sr">Range</span>
          <select value={range} onChange={(e) => { setRange(e.target.value as '24h' | '7d'); setHover(null); }}>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
          </select>
        </label>
      </div>
      <div className="ag-chart" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Gateway availability, ${range === '24h' ? 'last 24 hours' : 'last 7 days'}. Lowest ${event.v}% shortly after the 07:40 gateway policy change.`} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id="ag-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--ag-line)" stopOpacity=".22" />
              <stop offset="1" stopColor="var(--ag-line)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[96, 97, 98, 99, 100].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="ag-grid-l" />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" className="ag-axis">{v}%</text>
            </g>
          ))}
          {ticks.map((k) => <text key={k.l} x={x(k.t)} y={H - 6} textAnchor="middle" className="ag-axis">{k.l}</text>)}
          <path d={`${path} L ${x(data[data.length - 1]!.t)} ${y(min)} L ${x(data[0]!.t)} ${y(min)} Z`} fill="url(#ag-area)" className="ag-area" key={`a-${range}`} />
          <path d={path} className="ag-line" key={`l-${range}`} />
          <line x1={x(event.t)} x2={x(event.t)} y1={y(event.v)} y2={y(min)} className="ag-event-l" />
          <circle cx={x(event.t)} cy={y(event.v)} r="5" className="ag-event-dot" />
          {hp && (
            <g className="ag-hover">
              <line x1={x(hp.t)} x2={x(hp.t)} y1={T} y2={y(min)} />
              <circle cx={x(hp.t)} cy={y(hp.v)} r="4" />
            </g>
          )}
        </svg>
        <div className="ag-callout" style={{ left: `${(x(event.t) / W) * 100}%`, top: `${(y(event.v) / H) * 100}%` }}>
          <b>{range === '24h' ? '07:40 AM' : 'Today'}</b>
          <span>Gateway policy change</span>
        </div>
        {hp && (
          <div className="ag-tip" style={{ left: `${(x(hp.t) / W) * 100}%`, top: `${(y(hp.v) / H) * 100}%` }}>
            {range === '24h' ? fmtHour(hp.t) : WEEK_LABELS[hp.t]} · <b>{hp.v.toFixed(2)}%</b>
          </div>
        )}
      </div>
    </section>
  );
}

function TypesDonut() {
  const [active, setActive] = useState<number | null>(null);
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <section className="ag-card ag-types" aria-labelledby="ag-types-h">
      <div className="ag-card-head"><h2 id="ag-types-h">Top issue categories <span>(7 days)</span></h2></div>
      <div className="ag-donut-row">
        <div className="ag-donut">
          <svg viewBox="0 0 140 140" role="img" aria-label="48 requests in 7 days. VPN and remote access 42%.">
            {TYPES.map((t, i) => {
              const len = (t.pct / 100) * C;
              const el = <circle key={t.label} cx="70" cy="70" r={R} data-i={i} data-dim={active != null && active !== i || undefined}
                strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />;
              acc += len;
              return el;
            })}
          </svg>
          <p><b>{active == null ? 48 : Math.round((TYPES[active]!.pct / 100) * 48)}</b><span>{active == null ? 'Total' : `${TYPES[active]!.pct}%`}</span></p>
        </div>
        <ul className="ag-legend">
          {TYPES.map((t, i) => (
            <li key={t.label} data-i={i} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} tabIndex={0}>
              <span className="ag-sw" aria-hidden /><span className="ag-legend-l">{t.label}</span><b>{t.pct}%</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

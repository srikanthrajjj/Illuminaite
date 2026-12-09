import { useEffect, useMemo, useRef, useState } from 'react';
import { DuoIcon, Glyph } from './icons';
import type { Req } from './requests';
import { AGENT } from './workbench-data';
import './agent-home.css';

/*
 * Network support home (agent persona). Today at a glance: queue KPIs, priority requests,
 * network health with the 07:40 policy change marked, request mix, and the top escalation
 * at a glance. "Review & take action" opens the R-2041 investigation workspace.
 * Simulated data.
 */

export interface AgentHomeProps { req: Req; onOpen: () => void }

const KPIS = [
  { icon: 'requests', value: 12, label: 'My queue', extra: '+3 new', tone: 'green' },
  { icon: 'bolt', value: 2, label: 'High priority', tone: 'red' },
  { icon: 'automation', value: 8, label: 'In progress', tone: 'green' },
  { icon: 'approvals', value: 18, label: 'Resolved today', tone: 'green' },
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

export function AgentHome({ req, onOpen }: AgentHomeProps) {
  const fixSent = /confirm|waiting for you/i.test(req.statusText) || req.status === 'completed';
  const done = req.status === 'completed';
  const steps = [
    { label: 'Request received', detail: '09:41 AM', state: 'done' },
    { label: 'Investigated by Illuminaite', detail: '09:45 AM', state: 'done' },
    { label: 'Pending network review', detail: fixSent ? 'Fix applied by you' : 'Your action required', state: fixSent ? 'done' : 'current' },
    { label: 'Update and resolve', detail: done ? 'Confirmed by Aisha' : fixSent ? 'Waiting for Aisha to confirm' : 'Send outcome to Illuminaite', state: done ? 'done' : fixSent ? 'current' : 'todo' },
  ];

  return (
    <div className="ag">
      <header className="ag-hello">
        <span className="ag-av-lg" aria-hidden>{AGENT.initials}</span>
        <div>
          <h1>{AGENT.name}</h1>
          <p>Network Support Engineer · L2 Support</p>
        </div>
        <p className="ag-shift"><Glyph.clock />On shift until 18:00</p>
      </header>

      <div className="ag-grid">
        <div className="ag-main">
          <section className="ag-kpis" aria-label="Today">
            {KPIS.map((k) => {
              const I = DuoIcon[k.icon];
              return (
                <div key={k.label} className="ag-kpi" data-tone={k.tone}>
                  <span className="ag-kpi-ico"><I size={24} /></span>
                  <div>
                    <b>{k.value}</b>
                    <span>{k.label}{'extra' in k && <em>{k.extra}</em>}</span>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="ag-card" aria-labelledby="ag-pri-h">
            <div className="ag-card-head">
              <h2 id="ag-pri-h"><DuoIcon.bolt size={22} />Priority requests <span>(2)</span></h2>
              <button type="button" className="ag-link">View queue <Glyph.chevronRight /></button>
            </div>
            <ul className="ag-pri">
              <li data-top>
                <span className="ag-av" aria-hidden>AK</span>
                <div className="ag-pri-main">
                  <p className="ag-pri-tags"><span className="ag-id">{req.id}</span><span className="ag-pill" data-tone="high">High</span>{fixSent && <span className="ag-pill" data-tone="ok">{done ? 'Resolved' : 'Fix sent'}</span>}</p>
                  <p className="ag-pri-title">VPN not connecting, authentication failed</p>
                  <p className="ag-pri-who">Aisha Khan · Fundraising · Manchester</p>
                  <div className="ag-pri-meta">
                    <p><Glyph.clock />Open · 24 min ago</p>
                    <p className="ag-pill" data-tone="ai"><Glyph.check />Investigated by Illuminaite</p>
                  </div>
                </div>
                <button type="button" className="ah-primary ag-cta" onClick={onOpen}>{fixSent ? 'Open request' : 'Review & take action'}<Glyph.chevronRight /></button>
              </li>
              <li>
                <span className="ag-av" aria-hidden>VR</span>
                <div className="ag-pri-main">
                  <p className="ag-pri-tags"><span className="ag-id">R-2048</span><span className="ag-pill" data-tone="med">Medium</span></p>
                  <p className="ag-pri-title">Intermittent access to SharePoint</p>
                  <p className="ag-pri-who">Vikram Rao · Finance</p>
                  <div className="ag-pri-meta">
                    <p><Glyph.clock />Open · 1 hr ago</p>
                    <p className="ag-pill" data-tone="plain"><Glyph.check />Initial checks complete</p>
                  </div>
                </div>
                <button type="button" className="ah-secondary ag-cta">Investigate<Glyph.chevronRight /></button>
              </li>
            </ul>
          </section>

          <div className="ag-row">
            <HealthChart />
            <TypesDonut />
          </div>
        </div>

        <aside className="ag-side" aria-label="Top escalation">
          <section className="ag-card">
            <div className="ag-glance-head">
              <DuoIcon.approvals size={26} />
              <div><h2>{req.id} at a glance</h2><p>VPN not connecting, Aisha Khan</p></div>
              <span className="ag-pill" data-tone="high">High</span>
            </div>
            <ol className="ag-steps">
              {steps.map((s) => (
                <li key={s.label} data-state={s.state}>
                  <span className="ag-step-mark" aria-hidden>{s.state === 'done' ? <Glyph.check /> : null}</span>
                  <p><b>{s.label}</b><em>{s.detail}</em></p>
                  <span className="ah-sr">{s.state === 'done' ? 'done' : s.state === 'current' ? 'current step' : 'not started'}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="ag-card" aria-labelledby="ag-find-h">
            <h2 id="ag-find-h" className="ag-h2-ico"><DuoIcon.investigate size={22} />Key findings</h2>
            <ul className="ag-findings">
              <li>12 VPN reports in the last 24 hours</li>
              <li>8 potentially related to this issue</li>
              <li>Gateway policy change at 07:40</li>
              <li>Session refresh attempted, not resolved</li>
            </ul>
            <div className="ag-next">
              <p className="ag-next-h"><DuoIcon.change size={22} />Recommended next step</p>
              <p>{fixSent ? 'Fix applied. Wait for Aisha to confirm, then link the 7 related reports.' : 'Check the 07:40 policy change against Aisha’s user group.'}</p>
              <button type="button" className="ag-link" onClick={onOpen}>Open investigation <Glyph.chevronRight /></button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function HealthChart() {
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
  const H = 200, L = 44, R = 10, T = 10, B = 26;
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
    <section className="ag-card ag-health" aria-labelledby="ag-health-h">
      <div className="ag-card-head">
        <h2 id="ag-health-h" className="ag-h2-ico"><DuoIcon.chart size={22} />Network health</h2>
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
      <div className="ag-card-head"><h2 id="ag-types-h">Top request types <span>(7 days)</span></h2></div>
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

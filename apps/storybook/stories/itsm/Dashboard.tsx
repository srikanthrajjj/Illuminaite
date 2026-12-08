import { useMemo, useState, type ReactNode } from 'react';
import { Button, IconTile, PageHeader, Chip, Tag, BarList, type TagTone } from '@illuminaite/react';
import { AgentMark, AskDock } from '@illuminaite/ai';
import { I, useTimers } from '../home/shell';

/*
 * Service desk dashboard. Not a wall of widgets: Illuminaite writes the brief, surfaces the few
 * decisions only a person can make, sorts the queue by predicted SLA risk, spots patterns
 * before they become major incidents, and keeps an undo-able ledger of everything it did.
 */

type IlluminaiteState = 'resolving' | 'plan' | 'waiting' | 'triaged' | 'human';
interface Case {
  id: string; title: string; who: string; service: string; prio: 1 | 2 | 3 | 4;
  slaLeft: number; slaTotal: number; mitra: IlluminaiteState; conf?: number; owner: string; mine?: boolean;
  summary: string; plan: string[]; similar?: number;
}
const CASES: Case[] = [
  { id: 'INC-4127', title: 'Checkout failing for EU customers', who: 'Monitoring alert', service: 'Checkout API', prio: 1, slaLeft: 22, slaTotal: 240, mitra: 'plan', conf: 92, owner: 'SR', mine: true,
    summary: 'EU checkout 5xx jumped to 18% three minutes after the gateway TLS change went out. Same pattern as a past incident fixed by rollback.', plan: ['Declare P1 and open bridge', 'Roll back gateway change (needs approval)', 'Post status page update'] },
  { id: 'INC-4131', title: 'VPN drops every few minutes', who: 'Priya N · Sales', service: 'Remote access', prio: 2, slaLeft: 48, slaTotal: 480, mitra: 'triaged', conf: 88, owner: 'MK', mine: true, similar: 7,
    summary: '7 people on VPN client 6.2 report drops since this morning. 6.2 rolled out to 340 laptops yesterday. Likely one cause.', plan: ['Link 7 reports to one issue', 'Pause the 6.2 rollout', 'Roll back affected laptops to 6.1'] },
  { id: 'REQ-2290', title: 'Access to finance reporting workspace', who: 'Arjun P · Finance', service: 'Identity', prio: 3, slaLeft: 190, slaTotal: 480, mitra: 'waiting', owner: 'AI',
    summary: 'Standard access. Peers in Finance already have it. Waiting on cost-centre owner approval, nudged 20 min ago.', plan: ['Approval from cost-centre owner', 'Add to finance-reporting group', 'Verify sign-in works'] },
  { id: 'INC-4129', title: 'Printer on floor 3 shows offline', who: 'Leela S · Ops', service: 'Facilities IT', prio: 4, slaLeft: 300, slaTotal: 960, mitra: 'resolving', conf: 95, owner: 'AI',
    summary: 'Print server lost the queue after a restart. Illuminaite is re-adding it; no human needed.', plan: ['Re-add printer queue', 'Send test page', 'Confirm with requester'] },
  { id: 'INC-4124', title: 'Outlook search returns nothing', who: 'Dev R · Legal', service: 'Email', prio: 3, slaLeft: 64, slaTotal: 480, mitra: 'human', conf: 54, owner: 'JT',
    summary: 'Low confidence. Index rebuild did not help. Needs an engineer to check the mailbox.', plan: ['Collect mailbox diagnostics', 'Escalate to Messaging team'] },
  { id: 'REQ-2287', title: 'New starter kit for Kavya (Mon)', who: 'HR system', service: 'Onboarding', prio: 3, slaLeft: 1440, slaTotal: 2880, mitra: 'resolving', conf: 99, owner: 'AI',
    summary: 'Joiner flow started from the HR record. Laptop ordered, accounts created, buddy assigned.', plan: ['Create accounts', 'Order laptop', 'Book day-one setup'] },
  { id: 'INC-4130', title: 'Payroll export job failed', who: 'Scheduler', service: 'Payroll', prio: 2, slaLeft: 95, slaTotal: 240, mitra: 'plan', conf: 81, owner: 'MK', mine: true,
    summary: 'Nightly export hit a disk quota. Illuminaite proposes clearing 30-day temp files and re-running.', plan: ['Clear temp files older than 30 days', 'Re-run export', 'Notify Payroll'] },
];

const MITRA: Record<IlluminaiteState, { label: string; tone: TagTone; working?: boolean }> = {
  resolving: { label: 'Resolving', tone: 'success', working: true },
  plan: { label: 'Plan ready', tone: 'highlight' },
  waiting: { label: 'Waiting on approver', tone: 'neutral' },
  triaged: { label: 'Triaged', tone: 'neutral' },
  human: { label: 'Needs a person', tone: 'warning' },
};

type Filter = 'all' | 'mine' | 'risk' | 'mitra';
const fmt = (m: number) => (m >= 120 ? `${Math.round(m / 60)}h left` : m >= 60 ? `1h ${m - 60}m left` : `${m}m left`);
const risk = (c: Case) => (c.slaLeft / c.slaTotal < 0.15 ? 'bad' : c.slaLeft / c.slaTotal < 0.35 ? 'warn' : 'ok');

function Spark({ d, tone }: { d: number[]; tone?: 'good' | 'bad' }) {
  const max = Math.max(...d), min = Math.min(...d);
  const pts = d.map((v, i) => `${(i / (d.length - 1)) * 70 + 1},${22 - ((v - min) / (max - min || 1)) * 20}`).join(' ');
  return <svg className="it-spark" data-tone={tone} viewBox="0 0 72 24" aria-hidden><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

interface Decision { id: string; kind: string; icon: ReactNode; tone: 'danger' | 'highlight' | 'warning'; title: string; body: string; yes: string; done?: string }
const DECISIONS: Decision[] = [
  { id: 'd1', kind: 'Emergency change · P1', icon: I.undo, tone: 'danger', title: 'Roll back the gateway change on checkout', body: 'Fixes INC-4127 (92% match). Reversible. Illuminaite re-applies the change in one step if errors persist.', yes: 'Approve rollback' },
  { id: 'd2', kind: 'Illuminaite wants to act on 7 tickets', icon: I.route, tone: 'highlight', title: 'Group 7 VPN reports into one issue and pause the 6.2 rollout', body: 'Same client version, same symptom, 2 hours. Pausing affects 340 laptops queued for tonight.', yes: 'Approve both' },
  { id: 'd3', kind: 'Low confidence · 54%', icon: I.help, tone: 'warning', title: 'Who should own the Outlook search case?', body: 'Index rebuild did not help. Illuminaite suggests the Messaging team, based on 3 similar cases.', yes: 'Send to Messaging' },
];

interface Entry { id: number; time: string; text: ReactNode; undone?: boolean; undo?: boolean }

export function Dashboard() {
  const at = useTimers();
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [decided, setDecided] = useState<Record<string, boolean>>({});
  const [cases, setCases] = useState(CASES);
  const [ask, setAsk] = useState('');
  const [scope, setScope] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [ledger, setLedger] = useState<Entry[]>([
    { id: 5, time: '20:58', text: <>Reset MFA for <b>Leela S</b> after identity check</>, undo: true },
    { id: 4, time: '20:41', text: <>Closed <b>12 password resets</b> end to end</> },
    { id: 3, time: '20:30', text: <>Re-added printer queue <b>floor-3-hp</b></>, undo: true },
    { id: 2, time: '20:12', text: <>Answered <b>31 how-to questions</b> from knowledge, no ticket raised</> },
    { id: 1, time: '19:55', text: <>Started joiner flow for <b>Kavya M</b> from HR record</>, undo: true },
  ]);
  const log = (text: ReactNode, undo = true) => setLedger((l) => [{ id: Date.now(), time: '21:2' + (l.length % 10), text, undo }, ...l]);

  const rows = useMemo(() => {
    let r = [...cases].sort((a, b) => a.slaLeft / a.slaTotal - b.slaLeft / b.slaTotal);
    if (filter === 'mine') r = r.filter((c) => c.mine);
    if (filter === 'risk') r = r.filter((c) => risk(c) !== 'ok');
    if (filter === 'mitra') r = r.filter((c) => c.owner === 'AI');
    if (scope) r = r.filter((c) => c.prio <= 2);
    return r;
  }, [cases, filter, scope]);
  const sel = cases.find((c) => c.id === selected);
  const open = DECISIONS.filter((d) => !decided[d.id]).length;

  const decide = (d: Decision) => {
    setDecided((x) => ({ ...x, [d.id]: true }));
    if (d.id === 'd1') { log(<>Rolled back gateway change for <b>INC-4127</b> · approved by you</>); setCases((cs) => cs.map((c) => (c.id === 'INC-4127' ? { ...c, mitra: 'resolving', owner: 'AI' } : c))); }
    if (d.id === 'd2') { log(<>Linked <b>7 VPN reports</b> and paused the 6.2 rollout</>); setCases((cs) => cs.map((c) => (c.id === 'INC-4131' ? { ...c, mitra: 'resolving', owner: 'AI' } : c))); }
    if (d.id === 'd3') { log(<>Assigned <b>INC-4124</b> to Messaging</>, false); setCases((cs) => cs.map((c) => (c.id === 'INC-4124' ? { ...c, mitra: 'triaged', owner: 'MS' } : c))); }
  };
  const handOff = (c: Case) => {
    setCases((cs) => cs.map((x) => (x.id === c.id ? { ...x, mitra: 'resolving', owner: 'AI' } : x)));
    log(<>Started plan for <b>{c.id}</b> · {c.plan[0]}</>);
  };
  const submit = (t: string) => {
    setWorking(true);
    at(900, () => { setWorking(false); setScope('P1 and P2 only'); setFilter('all'); setAsk(''); });
    void t;
  };

  const kpis = [
    { id: 'all' as Filter, label: 'Open work', value: String(cases.length + 16), delta: '−9 vs yesterday', good: true, d: [31, 30, 33, 29, 27, 26, 23] },
    { id: 'risk' as Filter, label: 'At risk of SLA', value: String(cases.filter((c) => risk(c) !== 'ok').length), delta: 'next breach in 22m', good: false, d: [2, 3, 2, 4, 3, 5, 4] },
    { id: 'mitra' as Filter, label: 'Resolved by Illuminaite today', value: '64%', delta: '+11 pts this week', good: true, d: [41, 46, 50, 53, 55, 60, 64] },
    { id: 'all' as Filter, label: 'Median time to resolve', value: '1h 12m', delta: '−38% vs last month', good: true, d: [190, 170, 150, 120, 110, 90, 72] },
    { id: 'all' as Filter, label: 'Employee satisfaction', value: '4.7', delta: '212 ratings', good: true, d: [4.2, 4.3, 4.4, 4.4, 4.6, 4.6, 4.7] },
  ];

  return (
    <div className="it-page">
      <PageHeader eyebrow="Service desk · IT" meta="Tuesday, 8 December · 21:28" title="Good evening, Srikanth."
        actions={<><Button variant="secondary" size="sm" iconStart={I.filter}>Customise</Button><Button variant="highlight" size="sm" iconStart={I.plus}>New incident</Button></>} />

      <section className="it-brief" aria-label="Illuminaite's brief">
        <AgentMark size="md" state={working ? 'working' : 'idle'} />
        <p>Illuminaite handled <b>64% of today's work</b> without a person. One P1 is open on EU checkout and a rollback is ready. A VPN issue is spreading from one client update. <b>{open} decisions need you</b>; everything else is on track.</p>
        <div className="it-brief-actions"><Button variant="highlight" size="sm" iconEnd={I.arrow} onPress={() => document.getElementById('it-decisions')?.scrollIntoView({ behavior: 'smooth' })}>Review decisions</Button></div>
      </section>

      <div className="it-kpis">
        {kpis.map((k, i) => (
          <button key={k.label} type="button" className="it-kpi" aria-pressed={i < 3 ? filter === k.id && (k.id !== 'all' || i === 0) : undefined} onClick={() => setFilter(k.id)}>
            <span className="it-kpi-label">{k.label}</span>
            <span className="it-kpi-value">{k.value}</span>
            <span className="it-kpi-foot"><span className="it-delta" data-good={k.good}>{k.delta}</span><Spark d={k.d} tone={k.good ? 'good' : 'bad'} /></span>
          </button>
        ))}
      </div>

      <div className="it-grid">
        <div className="it-col">
          <section className="it-card" id="it-decisions" aria-labelledby="it-dec-h">
            <div className="it-card-head"><h2 id="it-dec-h">Needs your decision</h2><span className="it-count">{open} open</span><span className="hm-grow" /><span className="it-count">Illuminaite only asks when policy or confidence requires it</span></div>
            <div className="it-decisions">
              {DECISIONS.map((d) => (
                <article key={d.id} className="it-decision" data-state={decided[d.id] ? 'done' : undefined}>
                  <div className="it-decision-top"><IconTile size="sm" tone={d.tone}>{d.icon}</IconTile><span className="it-decision-kind">{d.kind}</span></div>
                  <h3>{d.title}</h3>
                  <p>{d.body}</p>
                  {decided[d.id]
                    ? <span className="it-decision-done">{I.check}Done. Logged with undo.</span>
                    : <div className="it-decision-actions"><Button size="sm" variant="highlight" onPress={() => decide(d)}>{d.yes}</Button><Button size="sm" variant="ghost">Details</Button></div>}
                </article>
              ))}
            </div>
          </section>

          <section className="it-card" aria-labelledby="it-q-h">
            <div className="it-card-head">
              <h2 id="it-q-h">Queue, sorted by SLA risk</h2><span className="it-count">{rows.length}</span><span className="hm-grow" />
              <div className="it-filters" role="group" aria-label="Filter queue">
                {(['all', 'mine', 'risk', 'mitra'] as Filter[]).map((f) => (
                  <Chip key={f} selected={filter === f} onPress={() => setFilter(f)}>{{ all: 'All', mine: 'Mine', risk: 'At risk', mitra: 'Illuminaite handling' }[f]}</Chip>
                ))}
                {scope && <Chip selected onPress={() => setScope(null)}>{scope} ×</Chip>}
              </div>
            </div>
            {rows.length === 0 ? <div className="it-empty">Nothing here. Illuminaite will add cases as they arrive.</div> : (
              <table className="it-table">
                <thead><tr><th>ID</th><th>Summary</th><th>P</th><th>SLA</th><th className="it-hide-sm">Agent</th><th className="it-hide-sm">Owner</th></tr></thead>
                <tbody>
                  {rows.map((c) => {
                    const m = MITRA[c.mitra];
                    return (
                      <tr key={c.id} tabIndex={0} aria-selected={selected === c.id} onClick={() => setSelected(selected === c.id ? null : c.id)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(selected === c.id ? null : c.id); } }}>
                        <td className="it-id">{c.id}</td>
                        <td><span className="it-sum"><b>{c.title}</b><span>{c.who} · {c.service}{c.similar ? ` · ${c.similar} similar` : ''}</span></span></td>
                        <td><span className="it-prio" data-p={c.prio}>P{c.prio}</span></td>
                        <td><span className="it-sla" data-risk={risk(c)}><span className="it-sla-bar"><span style={{ width: `${Math.max(4, (c.slaLeft / c.slaTotal) * 100)}%` }} /></span><span className="it-sla-text">{fmt(c.slaLeft)}</span></span></td>
                        <td className="it-hide-sm"><span className="it-mitra">{m.working ? <AgentMark size="sm" state="working" /> : null}<Tag tone={m.tone}>{m.label}{c.conf && c.mitra !== 'resolving' ? ` · ${c.conf}%` : ''}</Tag></span></td>
                        <td className="it-hide-sm"><span className="it-owner"><span className="it-av" data-agent={c.owner === 'AI' || undefined}>{c.owner === 'AI' ? 'I' : c.owner}</span>{c.owner === 'AI' ? 'Illuminaite' : ''}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <aside className="it-col" aria-label="Insights">
          {sel ? (
            <section className="it-drawer" aria-label={`Case ${sel.id}`} key={sel.id}>
              <div className="it-drawer-top"><span className="it-id">{sel.id}</span><span className="it-prio" data-p={sel.prio}>P{sel.prio}</span><span className="hm-grow" /><button type="button" className="it-undo" onClick={() => setSelected(null)} aria-label="Close case">Close</button></div>
              <h2>{sel.title}</h2>
              <div className="it-drawer-sec"><span className="ill-eyebrow">Illuminaite's read</span><p>{sel.summary}</p></div>
              <div className="it-drawer-sec"><span className="ill-eyebrow">Triage</span>
                <div className="it-triage"><Tag>{sel.service}</Tag><Tag>{`P${sel.prio}`}</Tag>{sel.conf && <Tag tone={sel.conf > 80 ? 'success' : 'warning'}>{`${sel.conf}% confident`}</Tag>}{sel.similar && <Tag tone="warning">{`${sel.similar} similar`}</Tag>}</div>
              </div>
              <div className="it-drawer-sec"><span className="ill-eyebrow">Proposed plan</span>
                <ol className="it-plan-mini">{sel.plan.map((p) => <li key={p}><span>{p}</span></li>)}</ol>
              </div>
              <div className="it-drawer-actions">
                {sel.mitra === 'resolving'
                  ? <Tag tone="success">Illuminaite is running this plan</Tag>
                  : <><Button size="sm" variant="highlight" iconEnd={I.arrow} onPress={() => handOff(sel)}>Let Illuminaite run it</Button><Button size="sm" variant="secondary">Edit plan</Button><Button size="sm" variant="ghost">Take it myself</Button></>}
              </div>
            </section>
          ) : (
            <section className="it-signal" aria-labelledby="it-sig-h">
              <div className="it-card-head"><IconTile size="sm" tone="warning">{I.pulse}</IconTile><h3 id="it-sig-h">Pattern spotted: VPN drops</h3></div>
              <div className="it-dots" aria-hidden>{[1, 1, 2, 1, 1, 2, 1, 3, 5, 7, 9].map((v, i) => <span key={i} style={{ height: `${v * 10 + 8}%` }} data-hot={i > 6 || undefined} />)}</div>
              <p>Reports tripled in 2 hours, all on VPN client 6.2. Illuminaite can link them and pause the rollout before tonight's batch of 340 laptops.</p>
              <div className="it-row"><Button size="sm" variant="highlight" onPress={() => decide(DECISIONS[1]!)} isDisabled={decided.d2}>{decided.d2 ? 'Handled' : 'Link and pause'}</Button><Button size="sm" variant="ghost">See the 7 reports</Button></div>
            </section>
          )}

          <section className="it-card" aria-labelledby="it-l-h">
            <div className="it-card-head"><h2 id="it-l-h">What Illuminaite did</h2><span className="hm-grow" /><span className="it-count">Every action can be audited</span></div>
            <ol className="it-ledger">
              {ledger.slice(0, 6).map((e) => (
                <li key={e.id} data-undone={e.undone || undefined}>
                  <span className="it-av" data-agent>I</span>
                  <span>{e.text}<time>{e.time}</time></span>
                  {e.undo && !e.undone ? <button type="button" className="it-undo" onClick={() => setLedger((l) => l.map((x) => (x.id === e.id ? { ...x, undone: true } : x)))}>{I.undo}Undo</button> : e.undone ? <Tag>Undone</Tag> : <span />}
                </li>
              ))}
            </ol>
          </section>

          <section className="it-card" aria-labelledby="it-b-h">
            <div className="it-card-head"><h2 id="it-b-h">SLA breaches by service, 7 days</h2></div>
            <BarList label="SLA breaches by service, last 7 days" showPrevious previousLabel="Last week" currentLabel="This week"
              items={[{ label: 'Remote access', value: 9, previous: 3 }, { label: 'Email', value: 5, previous: 6 }, { label: 'Identity', value: 3, previous: 5 }, { label: 'Checkout API', value: 2, previous: 0 }, { label: 'Facilities IT', value: 1, previous: 2 }]} />
          </section>
        </aside>
      </div>

      <AskDock className="it-dock" label="Ask Illuminaite" onSubmit={submit} value={ask} onChange={setAsk} isWorking={working} workingLabel="Filtering the queue"
        placeholder="Ask about the desk or tell Illuminaite what to do, e.g. show P1 and P2 breaching before 23:00"
        suggestions={<><Chip onPress={() => submit('p1p2')}>Show P1 and P2 at risk</Chip><Chip>What's driving breaches this week?</Chip><Chip>Hand all printer cases to Illuminaite</Chip></>} />
    </div>
  );
}

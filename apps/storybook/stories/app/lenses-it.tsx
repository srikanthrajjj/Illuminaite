import { useEffect, useState } from 'react';
import { Button, IconTile, Tag, BarList } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { AGENTS, FEED, GUARDRAILS, LEVELS, SERVICES } from './data';
import { FIX_STEPS, useApp } from './store';
import { Brief, Inbox, LensHead, Meter } from './parts';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ================================================================ Situations */

export function SituationsLens() {
  const { s204, fixStep, runFix, ledger, undo } = useApp();
  const fixEntry = ledger.find((e) => e.undo === 'tls' && !e.undone);
  const [sel, setSel] = useState<'s204' | 'print' | 'vpn'>('s204');
  return (
    <div className="ap-page">
      <LensHead eyebrow="Situations replace ticket lists" title={s204 === 'fixed' ? 'Nothing is degraded. One situation was fixed today.' : 'One situation is affecting people now.'} />
      <Inbox who="marcus" />
      <div className="in-sit">
        <nav className="in-sitlist" aria-label="Situations">
          {([['s204', s204 === 'fixed' ? 'Resolved' : 'Active', 'Salesforce slow in Manchester', s204 === 'fixed' ? 'Fixed in 4 min after approval' : '37 reports · 212 people', s204 === 'fixed' ? 'success' : 'warning'],
            ['print', 'Resolved by agent', 'Glasgow print queue stuck', '9 reports · fixed in 4 min', 'success'],
            ['vpn', 'Monitoring', 'VPN drops for home workers', 'Fix applied yesterday', 'neutral']] as const).map(([k, st, t, d, tone]) => (
            <button key={k} type="button" aria-current={sel === k || undefined} onClick={() => setSel(k)}><Tag tone={tone}>{st}</Tag><b>{t}</b><small>{d}</small></button>
          ))}
        </nav>

        {sel !== 's204' ? (
          <section className="it-card"><p className="in-muted">{sel === 'print' ? 'Sentinel merged 9 reports into one situation. Device Doctor restarted the Glasgow print spooler, verified 3 test prints and closed it. Nobody on the desk was involved.' : 'VPN client 6.2 caused drops for home workers. The rollout was paused and 6 laptops rolled back to 6.1 yesterday. Network Watch is watching drop rates for 48 hours before it closes.'}</p></section>
        ) : (
          <article className="in-sitd">
            <header className="in-detail-h"><Tag tone={s204 === 'fixed' ? 'success' : 'warning'}>{s204 === 'fixed' ? 'Resolved' : 'Degraded'}</Tag><span className="it-id">S-204</span><span className="it-count">Fundraising · started 09:04 · 37 reports and 3 alerts merged</span></header>
            <h2>Salesforce is slow for Manchester users</h2>
            <Brief>Most likely caused by last night’s firewall change, which started inspecting encrypted Salesforce traffic at the Manchester edge. Only Manchester is affected and Salesforce itself is healthy. A reversible fix matches a pre-approved standard change.</Brief>

            <div className="ap-two">
              <section className="it-card" aria-labelledby="in-know">
                <div className="it-card-head"><h3 id="in-know">What we know</h3></div>
                <ol className="in-timeline">
                  {[['22:40', 'CHG-308 applied to MAN-EDGE-02: new TLS inspection rule FW-1182', 'w'], ['09:04', 'Salesforce latency from Manchester rises from 180 ms to 1.9 s', 'w'], ['09:12', 'First report via the concierge: “Salesforce keeps spinning”', ''], ['09:31', '37 reports and 3 alerts merged into one situation by Sentinel', ''], ['09:33', 'Comms started updating 212 people every 15 minutes', '']].map(([t, x, w]) => <li key={t} data-w={w || undefined}><time>{t}</time><span>{x}</span></li>)}
                </ol>
              </section>
              <section className="it-card" aria-labelledby="in-cause">
                <div className="it-card-head"><h3 id="in-cause">Likely cause</h3></div>
                <ul className="in-causes">
                  {([[78, 'Firewall rule FW-1182 inspecting Salesforce traffic', 'Only Manchester affected; started at the morning peak after the change; same pattern as problem P-041 in August.'], [15, 'Salesforce EU instance degraded', 'Status page is green and London and Glasgow are normal.'], [7, 'Manchester internet link saturated', 'Link at 41% utilisation; other SaaS apps are normal.']] as const).map(([p, t, d]) => (
                    <li key={t}><div className="in-cause-h"><b>{t}</b><span>{p}%</span></div><Meter value={p} label={`${p}% likely`} /><small>{d}</small></li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="in-fix" aria-labelledby="in-fixh">
              <div className="it-card-head"><h3 id="in-fixh">Recommended fix</h3><span className="hm-grow" /><Tag tone="success">Reversible in 30 seconds</Tag></div>
              <p>Exclude Salesforce domains from TLS inspection on MAN-EDGE-02. This matches the pre-approved standard change “TLS bypass for SaaS allow-list”, so it doesn’t need a CAB.</p>
              <div className="in-impact">{[['212', 'People affected'], ['9', 'Donor calls in the next 2 hours'], ['61 h', 'Work lost if unresolved by noon']].map(([v, l]) => <div key={l}><b>{s204 === 'fixed' && l !== 'People affected' ? '0' : v}</b><span>{l}</span></div>)}</div>
              {s204 !== 'open' && (
                <ol className="in-plan in-fixsteps">{FIX_STEPS.map((t, i) => <li key={t} data-s={fixStep > i || s204 === 'fixed' ? 'done' : fixStep === i ? 'run' : 'todo'}><span className="ap-dot" aria-hidden>{fixStep > i || s204 === 'fixed' ? I.check : null}</span><span>{t}</span></li>)}</ol>
              )}
              <div className="it-row">
                {s204 === 'open' && <><Button variant="highlight" onPress={runFix}>Approve and run the fix</Button><Button variant="secondary">Hand to Network team</Button></>}
                {s204 === 'fixing' && <span className="in-running" role="status"><AgentMark size="sm" state="working" />Network Watch is running the fix…</span>}
                {s204 === 'fixed' && <><Tag tone="success">Resolved in 4 min</Tag>{fixEntry && <button type="button" className="it-undo" onClick={() => undo(fixEntry.id)}>{I.undo}Undo the fix</button>}</>}
              </div>
            </section>

            {s204 === 'fixed' && (
              <section className="it-card" aria-labelledby="in-then">
                <div className="it-card-head"><h3 id="in-then">Then, automatically</h3></div>
                <ul className="in-then">
                  <li><IconTile size="sm" tone="warning">{I.pulse}</IconTile><span><b>Problem P-052 created</b><small>“TLS inspection breaks SaaS traffic after firewall changes”. Third time in 90 days. Owner: Network team.</small></span></li>
                  <li><IconTile size="sm" tone="highlight">{I.shield}</IconTile><span><b>Change policy proposed</b><small>Firewall changes will now include an automatic SaaS latency test before and after.</small></span><PolicyAccept /></li>
                  <li><IconTile size="sm" tone="neutral">{I.book}</IconTile><span><b>Knowledge updated</b><small>Network runbook updated, and the employee article retired now the issue is fixed.</small></span></li>
                </ul>
              </section>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
function PolicyAccept() { const [ok, set] = useState(false); return <Button size="sm" variant={ok ? 'ghost' : 'secondary'} onPress={() => set(true)}>{ok ? 'Accepted' : 'Accept policy'}</Button>; }

/* ================================================================ Agents */

export function AgentsLens() {
  const { decisions, decide, autonomy, setAutonomy, ledger, undo } = useApp();
  const [sel, setSel] = useState(1);
  const a = AGENTS[sel]!;
  const lvl = autonomy[a.name] ?? a.level;
  const pending = decisions.filter((d) => d.state === 'pending').length;
  return (
    <div className="ap-page">
      <LensHead eyebrow="Agent workspace" title={`9 agents did 1,284 pieces of work this week. ${pending ? `${pending} decision${pending === 1 ? '' : 's'} waiting for a person.` : 'Nothing is waiting for you.'}`} />
      <Inbox who="marcus" />
      <div className="ap-two">
        <section className="it-card" aria-labelledby="in-dec">
          <div className="it-card-head"><h2 id="in-dec">Decisions for people</h2><span className="hm-grow" /><span className="it-count">Agents explain, people decide</span></div>
          <ul className="in-decs">
            {decisions.map((d) => (
              <li key={d.id} data-state={d.state}>
                <span className="in-agent-av">{d.agent.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                <span className="in-dec-b"><small>{d.agent}</small><b>{d.title}</b><small>{d.detail}</small></span>
                {d.state === 'pending'
                  ? <span className="it-row"><Button size="sm" variant="highlight" onPress={() => decide(d.id, true)}>Approve</Button><Button size="sm" variant="ghost" onPress={() => decide(d.id, false)}>Decline</Button></span>
                  : <Tag tone={d.state === 'approved' ? 'success' : 'neutral'}>{d.state === 'approved' ? 'Approved' : 'Declined'}</Tag>}
              </li>
            ))}
          </ul>
        </section>
        <section className="it-card" aria-labelledby="in-share">
          <div className="it-card-head"><h2 id="in-share">Who did the work this week</h2></div>
          <div className="in-share">{[['Mon', 58], ['Tue', 61], ['Wed', 60], ['Thu', 64], ['Fri', 66], ['Sat', 70], ['Sun', 72]].map(([d, p]) => <div key={d}><span className="in-share-bar"><span style={{ height: `${p}%` }} /></span><b>{p}%</b><small>{d}</small></div>)}</div>
          <p className="ap-src">Share of work done by agents. It rises as people approve more of their actions and Illuminaite learns which ones can go ahead without asking.</p>
        </section>
      </div>

      <div className="in-roster">
        <section className="it-card" aria-labelledby="in-ros">
          <div className="it-card-head"><h2 id="in-ros">The roster</h2></div>
          <table className="it-table in-agents">
            <thead><tr><th>Agent</th><th>Autonomy</th><th className="it-hide-sm">Doing now</th><th className="it-hide-sm">This week</th><th>Success</th></tr></thead>
            <tbody>
              {AGENTS.map((x, i) => (
                <tr key={x.name} aria-selected={sel === i} tabIndex={0} onClick={() => setSel(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i); } }}>
                  <td><span className="in-agent"><span className="in-agent-av">{x.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span><span><b>{x.name}</b><small>{x.does}</small></span></span></td>
                  <td><span className="in-lvl" aria-label={`Level ${autonomy[x.name]} of 4`}>{[1, 2, 3, 4].map((n) => <i key={n} data-on={(autonomy[x.name] ?? 0) >= n || undefined} />)}</span></td>
                  <td className="it-hide-sm">{x.now}</td><td className="it-hide-sm">{x.week}</td><td>{x.success}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <aside className="it-card in-agentd" aria-label={`${a.name} details`}>
          <div className="in-agent"><span className="in-agent-av in-agent-av-lg">{a.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span><span><b>{a.name}</b><small>{a.does}</small></span></div>
          <div>
            <p className="in-label">Autonomy</p>
            <div className="in-dial" role="radiogroup" aria-label={`${a.name} autonomy`}>{[1, 2, 3, 4].map((n) => <button key={n} type="button" role="radio" aria-checked={lvl === n} data-on={lvl >= n || undefined} onClick={() => setAutonomy(a.name, n)}>{n}</button>)}</div>
            <p className="in-muted">{LEVELS[lvl]}{lvl !== a.level ? ` · changed from level ${a.level}, logged` : ''}</p>
          </div>
          <div><p className="in-label">Guardrails</p><ul className="in-guard">{(GUARDRAILS[a.name] ?? GUARDRAILS.default!).map((g) => <li key={g}>{I.shield}<span>{g}</span></li>)}</ul></div>
          <div>
            <p className="in-label">Recent work · undo any of it</p>
            <ol className="it-ledger">
              {(ledger.filter((e) => e.agent === a.name).length ? ledger.filter((e) => e.agent === a.name) : ledger).slice(0, 5).map((e) => (
                <li key={e.id} data-undone={e.undone || undefined}>
                  <span className="it-av" data-agent>{e.agent[0]}</span>
                  <span>{e.text}<time>{e.time} · {e.agent}</time></span>
                  {e.undo && !e.undone ? <button type="button" className="it-undo" onClick={() => undo(e.id)}>{I.undo}Undo</button> : e.undone ? <Tag>Undone</Tag> : <span />}
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ Command */

export function CommandLens() {
  const { s204, go, decisions } = useApp();
  const [k, setK] = useState(0);
  useEffect(() => { const t = setInterval(() => setK((x) => x + 1), 3800); return () => clearInterval(t); }, []);
  const feed = Array.from({ length: 6 }, (_, i) => FEED[(k + FEED.length - i) % FEED.length]!);
  const waiting = decisions.filter((d) => d.state === 'pending').length;
  const fixed = s204 === 'fixed';
  return (
    <div className="ap-page">
      <LensHead eyebrow="Operations · live" title={fixed ? 'Everything is healthy.' : 'One situation needs a decision. Everything else is healthy.'} />
      <Brief actions={!fixed && <><Button size="sm" variant="highlight" onPress={() => go('situations')}>Review the situation</Button><Button size="sm" variant="secondary" onPress={() => go('agents')}>{waiting} decisions waiting</Button></>}>
        {fixed ? 'Fundraising is back to normal in Manchester after Network Watch’s fix. ' : 'Fundraising is degraded for Manchester users. Network Watch traced it to last night’s firewall change with 78% confidence and has a reversible fix waiting for approval. '}Agents resolved 63 pieces of work in the last hour without people.
      </Brief>
      <div className="in-kpis">{[[fixed ? '99.1%' : '98.7%', 'Service health, 24 h'], [fixed ? '1' : '2', 'Open situations'], ['14', 'Incidents prevented today'], ['63%', 'Work resolved by agents'], ['212 h', 'Time given back this week']].map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
      <div className="ap-two">
        <section className="it-card" aria-labelledby="in-svc">
          <div className="it-card-head"><h2 id="in-svc">Business services, last 24 hours</h2><span className="hm-grow" /><span className="it-count">Each cell is 30 minutes</span></div>
          <ul className="in-svcs">
            {SERVICES.map(([n, st, label]) => {
              const s = fixed && st === 'warn' ? 'ok' : st;
              return (
                <li key={n}><span>{n}</span>
                  <span className="in-cells" aria-hidden>{Array.from({ length: 48 }, (_, i) => <i key={i} data-s={(s === 'warn' && i >= 46) || (s === 'blip' && i === 32) ? (s === 'warn' ? 'w' : 'b') : (fixed && st === 'warn' && i >= 46 ? 'r' : undefined)} />)}</span>
                  <Tag tone={s === 'warn' ? 'warning' : 'neutral'}>{fixed && st === 'warn' ? 'Recovered' : label}</Tag></li>
              );
            })}
          </ul>
        </section>
        <section className="it-card" aria-labelledby="in-sig">
          <div className="it-card-head"><h2 id="in-sig">Live signals</h2><span className="hm-grow" /><Tag tone="success">Streaming</Tag></div>
          <ul className="in-feed">{feed.map(([a, t, tone], i) => <li key={`${k}-${i}`} data-tone={tone} data-new={i === 0 || undefined}><Tag tone={tone === 'warn' ? 'warning' : tone === 'ok' ? 'success' : 'highlight'}>{a}</Tag><span>{t}</span></li>)}</ul>
        </section>
      </div>
      <section className="it-card" aria-labelledby="in-dep">
        <div className="it-card-head"><h2 id="in-dep">Why Fundraising {fixed ? 'was' : 'is'} degraded</h2><span className="hm-grow" /><span className="it-count">Dependencies the platform mapped itself, from discovery and traffic</span></div>
        <div className="in-dep">
          {[['Fundraising', '212 people affected', fixed ? 'ok' : 'w'], ['Salesforce', 'Healthy', 'ok'], ['MAN-EDGE-02 firewall', fixed ? 'Rule excluded' : 'Likely cause', fixed ? 'ok' : 'w'], ['Entra ID', 'Healthy', 'ok'], ['Payments', 'Healthy', 'ok']].map(([n, d, s], i) => (
            <div key={n} className="in-dep-n" data-s={s}>{i > 0 && <span className="in-dep-l" aria-hidden />}<b>{n}</b><small>{d}</small></div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ================================================================ Change */

export function ChangeLens() {
  const [q, setQ] = useState('Upgrade the Manchester office Wi-Fi controllers to firmware 10.4 next week');
  const [stage, setStage] = useState(0);
  const [sent, setSent] = useState<'no' | 'sending' | 'yes'>('no');
  const plan = async () => { setStage(0); setSent('no'); for (let i = 1; i <= 4; i++) { await sleep(650); setStage(i); } };
  return (
    <div className="ap-page ap-narrow in-wide">
      <LensHead eyebrow="Change · governed by policy, not paperwork" title="Describe the change. Get a plan you can trust." />
      <section className="in-ask">
        <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={2} aria-label="Describe the change" />
        <div className="it-row"><span className="in-muted">Say what you want to achieve. Illuminaite works out dependencies, risk, timing and approvals.</span><span className="hm-grow" /><Button variant="highlight" onPress={plan}>{stage === 4 ? 'Planned in 4 s' : 'Plan this change'}</Button></div>
      </section>
      {stage >= 1 && <Brief>What you want: faster, more stable Wi-Fi in Manchester. Scope: 2 controllers and 46 access points. This is a normal change with low-to-medium risk. I’ve moved it away from Finance month-end and added a pilot.</Brief>}
      {stage >= 2 && (
        <div className="ap-two">
          <section className="it-card"><div className="it-card-head"><h3>Risk</h3><span className="hm-grow" /><Tag tone="warning">28 / 100 · low to medium</Tag></div>
            <ul className="in-risk"><li data-d="+">Finance month-end (28 to 31 Dec) relies heavily on Manchester</li><li data-d="+">1 of 3 previous firmware upgrades failed: expired certificate (CHG-212)</li><li data-d="−">Vendor release stable for 9 weeks with no critical bugs</li><li data-d="−">Can pilot on one access point first</li></ul></section>
          <section className="it-card"><div className="it-card-head"><h3>What it touches</h3></div>
            <div className="in-impact in-impact-2">{[['380 people', 'Manchester staff and visitors'], ['6 Teams Rooms', 'including Board room 2'], ['12 sensors', 'building heating and occupancy'], ['Guest Wi-Fi', 'used by Tuesday volunteers']].map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div></section>
        </div>
      )}
      {stage >= 3 && (
        <section className="it-card"><div className="it-card-head"><h3>Recommended plan</h3><span className="hm-grow" /><Tag tone="highlight">Tue 15 Dec · 19:00 to 20:30</Tag></div>
          <ol className="in-plan">{['Renew the controller certificate (automated; removes the CHG-212 failure mode)', 'Pilot on one access point on floor 3, then verify automatically', 'Upgrade controller A, then verify', 'Upgrade controller B, then verify', 'Final checks and a summary to the change record'].map((t) => <li key={t} data-s="todo"><span className="ap-dot" aria-hidden /><span>{t}</span></li>)}</ol>
          <p className="in-muted">Rollback: automatic if sign-in success drops below 97% for 5 minutes.</p></section>
      )}
      {stage >= 4 && (
        <section className="it-card"><div className="it-card-head"><h3>Approvals and communication</h3></div>
          <ul className="in-appr">
            <li><b>Sam Okafor, Network lead</b><small>Required: owns the service</small><Tag tone={sent === 'yes' ? 'success' : 'warning'}>{sent === 'yes' ? 'Approved' : 'Needed'}</Tag></li>
            <li><b>Change Advisory Board</b><small>Not required: policy allows risk under 40 and reversible</small><Tag>Skipped by policy</Tag></li>
            <li><b>380 affected people</b><small>Notice drafted for Monday; reminder 1 hour before</small><Tag tone="highlight">Auto-drafted</Tag></li>
          </ul>
          <div className="it-row"><Button variant="highlight" isDisabled={sent !== 'no'} onPress={async () => { setSent('sending'); await sleep(1400); setSent('yes'); }}>{sent === 'no' ? 'Send for approval' : sent === 'sending' ? 'Sent to Sam…' : 'Approved by Sam Okafor'}</Button><Button variant="ghost">Edit plan</Button></div>
          {sent === 'yes' && <p className="in-muted">CHG-311 is scheduled. During the change I’ll watch sign-in success, client counts and concierge conversations from Manchester, roll back automatically if thresholds break, and post a summary to the change record.</p>}
        </section>
      )}
    </div>
  );
}

/* ================================================================ Platform */

const MNT: [string, string, string, string][] = [
  ['Knowledge', '19 articles out of date after the Windows 11 24H2 rollout', 'Rewritten drafts ready', 'Review and publish'],
  ['CMDB', '48 duplicate devices merged automatically; 212 records not seen for 90+ days', 'Retire 164, check 48', 'Apply'],
  ['Integrations', 'Workday API token expires in 6 days', 'Renewal requested from owner', 'Renew now'],
  ['Catalogue', '3 near-identical laptop request forms', 'Merge into one intent', 'Merge'],
  ['Workflows', '7 workflows unused for 180 days', 'Retire them', 'Retire'],
  ['Technical debt', '2 custom scripts duplicate built-in features', 'Replace with standard', 'Replace'],
];
const WF: [string, string, string][] = [['System', 'Hire confirmed in Workday', 'UK location triggers it'], ['Person', 'Manager confirms', 'One click in Teams'], ['Access agent', 'Create identity', 'Entra ID, email, MFA'], ['Device Doctor', 'Laptop', 'From the nearest office stock'], ['Access agent', 'Software by role', 'Licences under £50 auto-approved'], ['Comms', 'Welcome and day one', 'Email, calendar, desk booking']];

export function PlatformLens() {
  const [done, setDone] = useState<Set<number>>(new Set());
  const [stage, setStage] = useState(0);
  const [pub, setPub] = useState(false);
  const health = 91 + done.size;
  const build = async () => { setStage(0); setPub(false); for (let i = 1; i <= 4; i++) { await sleep(800); setStage(i); } };
  return (
    <div className="ap-page">
      <LensHead eyebrow="Platform · administered by conversation" title="Describe what you need. The platform builds, tests and maintains it." />
      <div className="ap-two">
        <div className="it-col">
          <section className="in-ask">
            <textarea rows={3} defaultValue="Create a new employee onboarding process for our UK offices, including laptop provisioning, account creation, software access and manager approval." aria-label="Describe the process" />
            <div className="it-row"><span className="in-muted">No forms designer, no scripting. Reuses what already exists.</span><span className="hm-grow" /><Button variant="highlight" onPress={build}>{stage === 4 ? 'Built' : 'Build it'}</Button></div>
          </section>
          {stage >= 1 && <Brief>Starts when a hire is confirmed in Workday with a UK location. The manager confirms role and start date with one click in Teams. Identity, laptop and software follow by role; anything paid over £50 goes to the budget owner.</Brief>}
          {stage >= 2 && <section className="it-card"><div className="it-card-head"><h3>Proposed workflow</h3><span className="hm-grow" /><Tag>Reuses 2 existing building blocks</Tag></div><ol className="in-wf">{WF.map(([o, t, d]) => <li key={t}><small>{o}</small><b>{t}</b><span>{d}</span></li>)}</ol></section>}
          {stage >= 3 && <section className="it-card"><div className="it-card-head"><h3>Tested with 3 simulated hires</h3><span className="hm-grow" /><Tag tone="success">3 of 3 passing</Tag></div>
            <ul className="in-done in-tight">{[['London · Finance analyst', 'Passed in 41 s'], ['Manchester · Fundraising officer', 'Failed first: Salesforce licence pool empty. Added auto-purchase under £50 with the budget owner notified, then passed'], ['Glasgow · Shop volunteer', 'Passed in 38 s; no laptop by role']].map(([n, r]) => <li key={n}><span className="in-ok">{I.check}</span><span><b>{n}</b><small>{r}</small></span></li>)}</ul></section>}
          {stage >= 4 && <section className="it-card"><div className="it-card-head"><h3>Ready to publish</h3><span className="hm-grow" /><span className="it-count">Version 1 · 6 steps · 4 agents · 1 person</span></div>
            <div className="it-row"><Button variant="secondary">See what changes</Button><Button variant="highlight" isDisabled={pub} onPress={() => setPub(true)}>{pub ? 'Published' : 'Approve and publish'}</Button></div>
            {pub && <p className="in-muted">Live for new UK hires from today. I’ll watch completion times and where people get stuck, and suggest improvements.</p>}</section>}
        </div>
        <section className="it-card" aria-labelledby="in-mnt">
          <div className="it-card-head"><h2 id="in-mnt">The platform maintaining itself</h2></div>
          <div className="in-health"><b>{health}</b><span>/100 platform health</span><Meter value={health} label="Platform health" /></div>
          <p className="in-muted">Checked continuously by the Platform Steward. Items not marked done wait for you.</p>
          <ul className="in-mnt">{MNT.map(([a, b, c, d], i) => <li key={a}><span><small>{a}</small><b>{b}</b><small>{c}</small></span><Button size="sm" variant={done.has(i) ? 'ghost' : 'secondary'} isDisabled={done.has(i)} onPress={() => setDone((s) => new Set(s).add(i))}>{done.has(i) ? 'Done' : d}</Button></li>)}</ul>
        </section>
      </div>
    </div>
  );
}

/* ================================================================ Briefing */

const COST = [31.4, 31.0, 30.6, 30.9, 29.8, 28.7, 27.9, 27.1, 26.2, 25.4, 24.8, 24.1];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QA: [string, string][] = [
  ['Why did cost to serve fall?', 'Mostly from three things: Device Doctor now fixes 71% of laptop issues without a person, access requests are granted by role instead of by approval chain, and 1 of 4 service desk roles moved to improvement work.'],
  ['What happens if we do nothing about the Manchester risk?', 'The Wi-Fi change is planned outside month-end, so the direct risk is low. The bigger issue is that only Sam Okafor understands the firewall configuration. Last time he was on leave a similar fault took 3 hours.'],
  ['Where is the next big saving?', 'Retiring the legacy print servers (£18,000 a year) and consolidating three survey tools (£11,000 a year). Both have owners and plans ready to approve.'],
];

export function BriefingLens() {
  const { s204 } = useApp();
  const [ok, setOk] = useState<Set<number>>(new Set());
  const [qa, setQa] = useState<number | null>(null);
  return (
    <div className="ap-page">
      <LensHead eyebrow="December briefing for Helen Marsh, CIO · written at 07:00 today" title="IT is getting cheaper and quieter. One risk needs a decision before month-end." />
      <Inbox who="helen" />
      <div className="in-kpis">{[['£24.10', 'Cost to serve per employee per month, −23% on last year'], ['61%', 'Work resolved without people, from 22%'], ['1,180 h', 'Employee time lost to IT this month, −34%'], ['99.6%', 'Availability of business services'], ['4.6/5', 'Employee experience']].map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>
      <div className="ap-two">
        <div className="it-col">
          <section className="it-card"><div className="it-card-head"><h3>What’s happening</h3></div><p className="in-p">Cost to serve fell for the sixth month running, mainly because agents now resolve most laptop and access issues without the service desk. The team is spending its time differently: 40% of engineering hours went on improvement work, up from 15%.</p></section>
          <section className="it-card"><div className="it-card-head"><h3>Why it matters</h3></div><p className="in-p">Fundraising had one slow morning in Manchester today{s204 === 'fixed' ? '. It was fixed in 4 minutes once approved, but it' : ', and it'} was the third firewall-related disruption in 90 days. All three relied on one engineer. That is now the main operational risk.</p></section>
          <section className="it-card"><div className="it-card-head"><h3>What to do next</h3></div>
            <ul className="in-mnt">{['Approve cross-training for the firewall configuration and let the Knowledge Curator document it', 'Retire the legacy print servers: saves £18,000 a year, plan ready', 'Extend Device Doctor to Glasgow: about 300 hours a year given back'].map((t, i) => <li key={t}><span><b>{t}</b></span><Button size="sm" variant={ok.has(i) ? 'ghost' : 'highlight'} isDisabled={ok.has(i)} onPress={() => setOk((s) => new Set(s).add(i))}>{ok.has(i) ? 'Approved' : 'Approve'}</Button></li>)}</ul></section>
        </div>
        <div className="it-col">
          <section className="it-card"><div className="it-card-head"><h3>Cost to serve per employee</h3><span className="hm-grow" /><span className="it-count">£ per month, last 12 months</span></div>
            <BarList label="Cost to serve per employee by month" format={(v) => `£${v.toFixed(2)}`} items={MON.map((m, i) => ({ label: m, value: COST[i]! }))} />
            <p className="ap-src">Device Doctor went live in May, the Access agent in September. Illustrative figures.</p></section>
          <section className="it-card"><div className="it-card-head"><h3>Ask a follow-up</h3></div>
            <div className="in-qs">{QA.map(([q], i) => <button key={q} type="button" aria-pressed={qa === i} onClick={() => setQa(i)}>{q}</button>)}</div>
            {qa !== null && <div className="in-a"><AgentMark size="sm" /><p>{QA[qa]![1]}</p></div>}</section>
          <section className="it-card"><div className="it-card-head"><h3>Emerging risks</h3></div>
            <ul className="ap-plain">{([['Key-person dependency on firewall configuration', 'High', 'warning'], ['22% of laptops out of warranty by June', 'Medium', 'neutral'], ['Workday integration token expires in 6 days', 'Handled', 'success']] as const).map(([t, l, tone]) => <li key={t}><span>{t}</span><Tag tone={tone}>{l}</Tag></li>)}</ul></section>
        </div>
      </div>
    </div>
  );
}

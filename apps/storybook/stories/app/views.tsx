import { useEffect, useState } from 'react';
import { Button, IconTile, PageHeader, Chip, Tag, BarList, KeyValueList } from '@illuminaite/react';
import { AskEcho, AgentByline, AskDock, AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { useApp } from './store';
import { ReqCard, Inbox } from './parts';

/* ================================================================ Employee: Priya */

export function EmployeeView() {
  const { reqs, submitAccess, reportSignin, markRead } = useApp();
  const [draft, setDraft] = useState<null | { kind: 'access' | 'signin'; ask: string }>(null);
  useEffect(() => () => markRead('employee'), []); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = reqs.filter((r) => r.who === 'Priya Nair');
  const start = (ask: string) => {
    const kind = /sign|mfa|phone|log ?in|authenticator/i.test(ask) ? 'signin' : 'access';
    setDraft({ kind, ask });
    if (kind === 'signin') reportSignin();
  };
  const ASK_ACCESS = 'I need Salesforce reports access to track the Winter Appeal';
  const ASK_SIGNIN = 'Got a new phone and now I can’t sign in, the code goes to my old one';
  const live = !draft ? undefined : draft.kind === 'signin' ? reqs.find((r) => r.id === 'REQ-3103') : reqs.find((r) => r.id === 'REQ-3102');

  return (
    <div className="ap-page ap-narrow">
      <PageHeader eyebrow="Brightwater IT" meta="Tuesday 8 December" title="Morning, Priya. What do you need?" subtitle="Ask in your own words. Illuminaite fills in the details, shows you before anything happens, and keeps you posted." />
      <Inbox role="employee" />

      {draft && (
        <section className="ap-convo" aria-label="Conversation">
          <AskEcho onEdit={() => setDraft(null)}>{draft.ask}</AskEcho>
          {draft.kind === 'access' && !live && (
            <>
              <AgentByline name="Illuminaite" context="Checked your role, your team and Salesforce">
                I can set that up. Fundraising Officers usually get <b>Reports and Dashboards</b> access, which uses your existing licence. Arjun needs to approve it, and it’s usually ready within 10 minutes of that.
              </AgentByline>
              <section className="it-preview" aria-label="Request preview">
                <div className="it-preview-head"><IconTile tone="highlight">{I.key}</IconTile><div><b>Salesforce: Reports and Dashboards</b>Preview · nothing is sent until you confirm</div></div>
                <dl className="it-fields">
                  <div><dt>Access <span className="it-auto">auto</span></dt><dd>Reports and Dashboards, read-only</dd></div>
                  <div><dt>Why <span className="it-auto">from your ask</span></dt><dd>Track the Winter Appeal</dd></div>
                  <div><dt>Approver <span className="it-auto">auto</span></dt><dd>Arjun Patel, your manager</dd></div>
                  <div><dt>Cost</dt><dd>£0 · uses your current licence</dd></div>
                  <div><dt>Ends</dt><dd>31 Jan 2027, when the appeal closes</dd></div>
                  <div><dt>Expected</dt><dd>About 10 minutes after approval</dd></div>
                </dl>
                <div className="it-preview-foot"><span>6 of 8 Fundraising Officers already have this.</span><Button size="sm" variant="ghost" onPress={() => setDraft(null)}>Cancel</Button><Button size="sm" variant="highlight" iconEnd={I.arrow} onPress={submitAccess}>Send to Arjun</Button></div>
              </section>
            </>
          )}
          {draft.kind === 'signin' && (
            <AgentByline name="Illuminaite" context="Asked from your laptop, which is still signed in" state={live?.status === 'running' ? 'working' : 'idle'}>
              {live?.status === 'done'
                ? <>All sorted. Scan the QR code I sent to your personal email with the new phone, and you’re in. Your old phone can no longer approve sign-ins.</>
                : <>That happens after a new phone. I’ll check it’s really you, then move your sign-in codes to the new phone. It takes about 2 minutes and nobody needs to call you.</>}
            </AgentByline>
          )}
          {live && <ReqCard r={live} />}
        </section>
      )}

      <section className="ap-sec" aria-labelledby="ap-my">
        <div className="it-card-head"><h2 id="ap-my">My requests</h2><span className="it-count">{mine.length}</span></div>
        <div className="ap-list">{mine.filter((r) => r !== live).map((r) => <ReqCard key={r.id} r={r} compact />)}</div>
      </section>

      <AskDock label="Ask Illuminaite" placeholder="Describe what you need, e.g. access to a system, a new headset, or something that’s broken" onSubmit={start}
        suggestions={<><Chip icon={I.key} onPress={() => start(ASK_ACCESS)}>Salesforce reports access</Chip><Chip icon={I.device} onPress={() => start(ASK_SIGNIN)}>New phone, can’t sign in</Chip><Chip icon={I.box}>Order a headset</Chip><Chip icon={I.wrench}>Meeting room screen not working</Chip></>} />
    </div>
  );
}

/* ================================================================ Manager: Arjun */

export function ManagerView() {
  const { reqs, approve, reject, confirmOnboarding, markRead } = useApp();
  useEffect(() => () => markRead('manager'), []); // eslint-disable-line react-hooks/exhaustive-deps
  const acc = reqs.find((r) => r.id === 'REQ-3102');
  const onb = reqs.find((r) => r.id === 'REQ-3088')!;
  const waiting = (acc?.status === 'approval' ? 1 : 0) + (onb.status === 'confirm' ? 1 : 0);

  return (
    <div className="ap-page">
      <PageHeader eyebrow="Individual Giving · 9 people" meta="Tuesday 8 December" title={waiting ? `Morning, Arjun. ${waiting === 1 ? 'One thing needs' : 'Two things need'} you.` : 'Morning, Arjun. Nothing needs you.'} subtitle="Illuminaite only asks you when Brightwater’s policy needs a manager. Everything else just happens." />
      <Inbox role="manager" />
      <div className="ap-two">
        <div className="it-col">
          {acc && (
            <section className="ap-approval" aria-label="Approval request" data-done={acc.status !== 'approval' || undefined}>
              <div className="it-decision-top"><IconTile tone="highlight">{I.key}</IconTile><span className="it-decision-kind">Access request · from Priya Nair · {acc.opened}</span>{acc.status !== 'approval' && <Tag tone={acc.status === 'rejected' ? 'neutral' : 'success'}>{acc.status === 'rejected' ? 'Declined' : 'Approved'}</Tag>}</div>
              <h3>Salesforce Reports and Dashboards, to track the Winter Appeal</h3>
              <KeyValueList items={[
                { label: 'Cost', value: '£0, uses her existing licence' },
                { label: 'Peers', value: '6 of 8 Fundraising Officers have it' },
                { label: 'Risk', value: 'Low: read-only, no donor contact details' },
                { label: 'Ends', value: 'Removed automatically on 31 Jan 2027' },
                { label: 'Policy', value: 'Access policy: manager approval only' },
              ]} />
              {acc.status === 'approval'
                ? <div className="it-row"><Button variant="highlight" onPress={() => approve(acc.id)}>Approve</Button><Button variant="secondary" onPress={() => reject(acc.id)}>Decline</Button><Button variant="ghost">Ask Priya a question</Button></div>
                : <ReqCard r={acc} />}
            </section>
          )}

          <section className="ap-approval" aria-label="New starter" data-done={onb.status === 'done' || undefined}>
            <div className="it-decision-top"><IconTile tone="panel">{I.users}</IconTile><span className="it-decision-kind">New starter · from the HR system</span></div>
            <h3>Kavya Menon, Fundraising Officer, starts Monday 14 December in Manchester</h3>
            {onb.status === 'confirm' ? (
              <>
                <p className="ap-p">Illuminaite prepared the same setup as her 6 peers. Change anything, then confirm.</p>
                <ul className="ap-bundle">
                  <li>{I.cloud}<span>Microsoft 365 account, Fundraising Teams and SharePoint</span></li>
                  <li>{I.chart}<span>Salesforce, Fundraising profile</span></li>
                  <li>{I.laptop}<span>Standard laptop and headset, Manchester office</span></li>
                  <li>{I.clock}<span>Day-one setup at 08:30 with the service desk</span></li>
                </ul>
                <div className="it-row"><Button variant="highlight" onPress={confirmOnboarding}>Confirm setup</Button><Button variant="ghost">Change something</Button></div>
              </>
            ) : <ReqCard r={onb} />}
          </section>
        </div>

        <aside className="it-col">
          <section className="it-card" aria-labelledby="ap-team">
            <div className="it-card-head"><h2 id="ap-team">Your team this month</h2></div>
            <div className="ap-mini">
              <div><b>14</b><span>requests</span></div>
              <div><b>11</b><span>needed nobody</span></div>
              <div><b>6 min</b><span>your average to approve</span></div>
            </div>
          </section>
          <section className="it-card" aria-labelledby="ap-open">
            <div className="it-card-head"><h2 id="ap-open">Open for your team</h2></div>
            <ul className="ap-plain">
              {reqs.filter((r) => r.status !== 'done' && r.status !== 'rejected').map((r) => <li key={r.id}><span>{r.title}</span><Tag>{r.status === 'running' ? 'In progress' : r.status === 'exception' ? 'With the desk' : 'Waiting'}</Tag></li>)}
              <li><span>Tom Hughes: replacement headset</span><Tag>Delivered Thu</Tag></li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ Service desk: Meera */

export function DeskView() {
  const { reqs, ledger, undo, resolveException, markRead } = useApp();
  useEffect(() => () => markRead('desk'), []); // eslint-disable-line react-hooks/exhaustive-deps
  const onb = reqs.find((r) => r.id === 'REQ-3088')!;
  const [vpn, setVpn] = useState(false);
  const live = reqs.filter((r) => r.status !== 'done' && r.status !== 'rejected');
  const QUEUE = [
    { id: 'INC-5521', t: 'Teams Room in Board room 2: no audio', s: 'Meeting rooms', p: 2, sla: '35m left', risk: 'warn', who: 'Illuminaite', st: 'Resolving' },
    { id: 'INC-5519', t: 'Donations site slow for EU visitors', s: 'Website', p: 2, sla: '1h 10m left', risk: 'warn', who: 'MK', st: 'Plan ready' },
    { id: 'INC-5514', t: 'Printer on 3rd floor offline', s: 'Facilities IT', p: 4, sla: '6h left', risk: 'ok', who: 'Illuminaite', st: 'Resolving' },
    { id: 'REQ-3097', t: 'Adobe Acrobat Pro for Comms', s: 'Software', p: 3, sla: '5h left', risk: 'ok', who: 'Illuminaite', st: 'Waiting on approver' },
  ];

  return (
    <div className="ap-page">
      <PageHeader eyebrow="Service desk" meta="Tuesday 8 December" title="Morning, Meera." />
      <section className="it-brief" aria-label="Illuminaite's brief">
        <AgentMark size="md" />
        <p>Overnight and this morning Illuminaite handled <b>{41 + reqs.filter((r) => r.resolvedBy === 'Illuminaite').length} requests</b> without anyone. <b>{(onb.status === 'exception' ? 1 : 0) + (vpn ? 0 : 1)} need a person</b>: {onb.status === 'exception' ? 'a laptop for Monday’s new starter and ' : ''}{vpn ? 'nothing else.' : 'a VPN problem spreading from one update.'}</p>
      </section>
      <Inbox role="desk" />

      <div className="it-grid">
        <div className="it-col">
          <section className="it-card" aria-labelledby="ap-needs">
            <div className="it-card-head"><h2 id="ap-needs">Needs a person</h2><span className="hm-grow" /><span className="it-count">Illuminaite stops and asks when it can’t decide safely</span></div>
            <div className="ap-needs">
              {(onb.status === 'exception' || onb.updates.some((u) => u.text.includes('stock'))) && (
                <article className="it-decision" data-state={onb.status !== 'exception' ? 'done' : undefined}>
                  <div className="it-decision-top"><IconTile size="sm" tone="warning">{I.laptop}</IconTile><span className="it-decision-kind">New starter · REQ-3088 · starts Mon 08:30</span></div>
                  <h3>No laptops in Manchester stock for Kavya Menon</h3>
                  <p>Accounts and Salesforce are done. Pick how she gets a laptop; Illuminaite books it and tells Arjun.</p>
                  {onb.status === 'exception'
                    ? <div className="ap-options">
                        <button type="button" onClick={() => resolveException('courier')}><b>Courier one from London</b><span>£38 · arrives Fri 11 Dec · recommended</span></button>
                        <button type="button" onClick={() => resolveException('loan')}><b>Loan laptop for week one</b><span>£0 · older model, swap on 21 Dec</span></button>
                      </div>
                    : <span className="it-decision-done">{I.check}{onb.status === 'done' ? 'Booked. Arjun has been told.' : 'Booking it now…'}</span>}
                </article>
              )}
              <article className="it-decision" data-state={vpn ? 'done' : undefined}>
                <div className="it-decision-top"><IconTile size="sm" tone="warning">{I.pulse}</IconTile><span className="it-decision-kind">Situation · 6 reports · 2 hours</span></div>
                <h3>VPN drops every few minutes, all on client 6.2</h3>
                <p>6.2 went to 120 laptops yesterday; 280 more are due tonight. Illuminaite suggests pausing the rollout and rolling the 6 back to 6.1.</p>
                {vpn ? <span className="it-decision-done">{I.check}Rollout paused, 6 laptops rolled back, everyone told.</span> : <div className="it-row"><Button size="sm" variant="highlight" onPress={() => setVpn(true)}>Pause and roll back</Button><Button size="sm" variant="ghost">See the 6 reports</Button></div>}
              </article>
            </div>
          </section>

          <section className="it-card" aria-labelledby="ap-q">
            <div className="it-card-head"><h2 id="ap-q">Queue, by SLA risk</h2><span className="it-count">{QUEUE.length + live.length}</span></div>
            <table className="it-table">
              <thead><tr><th>ID</th><th>Summary</th><th>P</th><th>SLA</th><th className="it-hide-sm">State</th></tr></thead>
              <tbody>
                {live.map((r) => <tr key={r.id}><td className="it-id">{r.id}</td><td><span className="it-sum"><b>{r.title}</b><span>{r.who}</span></span></td><td><span className="it-prio" data-p="3">P3</span></td><td><span className="it-sla" data-risk="ok"><span className="it-sla-bar"><span style={{ width: '80%' }} /></span><span className="it-sla-text">On track</span></span></td><td className="it-hide-sm"><Tag tone={r.status === 'exception' ? 'warning' : 'highlight'}>{r.status === 'exception' ? 'Needs a person' : r.status === 'approval' || r.status === 'confirm' ? 'Waiting on manager' : 'Illuminaite running'}</Tag></td></tr>)}
                {QUEUE.map((q) => <tr key={q.id}><td className="it-id">{q.id}</td><td><span className="it-sum"><b>{q.t}</b><span>{q.s}</span></span></td><td><span className="it-prio" data-p={q.p}>P{q.p}</span></td><td><span className="it-sla" data-risk={q.risk}><span className="it-sla-bar"><span style={{ width: q.risk === 'warn' ? '25%' : '70%' }} /></span><span className="it-sla-text">{q.sla}</span></span></td><td className="it-hide-sm"><Tag tone={q.st === 'Plan ready' ? 'highlight' : 'neutral'}>{q.st}</Tag></td></tr>)}
              </tbody>
            </table>
          </section>
        </div>

        <aside className="it-col">
          <section className="it-card" aria-labelledby="ap-did">
            <div className="it-card-head"><h2 id="ap-did">What Illuminaite did</h2><span className="hm-grow" /><span className="it-count">Undo any of it</span></div>
            <ol className="it-ledger">
              {ledger.slice(0, 7).map((e) => (
                <li key={e.id} data-undone={e.undone || undefined}>
                  <span className="it-av" data-agent>I</span>
                  <span>{e.text}<time>{e.time}</time></span>
                  {e.undo && !e.undone ? <button type="button" className="it-undo" onClick={() => undo(e.id)}>{I.undo}Undo</button> : e.undone ? <Tag>Undone</Tag> : <span />}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ Admin: Karthik */

const LEVELS = ['Ask me first', 'Suggest only', 'Act, then tell me', 'Act quietly'];
const CAPS: Record<string, number> = { 'Personal data': 1, Spending: 2 };

export function AdminView() {
  const { autonomy, setAutonomy, reqs } = useApp();
  const auto = Object.entries(autonomy).reduce((a, [, v]) => a + [0, 0.15, 0.7, 0.9][v]!, 0) / Object.keys(autonomy).length;
  const doneByAI = reqs.filter((r) => r.resolvedBy?.startsWith('Illuminaite')).length;

  return (
    <div className="ap-page">
      <PageHeader eyebrow="IT · Brightwater · 2,400 people" meta="December so far" title="How IT is running." />
      <div className="it-kpis">
        {[
          ['Requests this month', (1238 + doneByAI).toLocaleString('en-GB'), '8 working days'],
          ['Resolved without a person', '58%', 'up from 31% in September'],
          ['Median time to resolve', '14 min', 'sign-in issues: 3 min'],
          ['Staff hours saved', '312 h', 'at 18 min per avoided ticket'],
          ['Satisfaction', '4.6 / 5', '388 ratings'],
        ].map(([l, v, d]) => <div key={l} className="it-kpi" style={{ cursor: 'default' }}><span className="it-kpi-label">{l}</span><span className="it-kpi-value">{v}</span><span className="it-kpi-foot"><span>{d}</span></span></div>)}
      </div>

      <div className="ap-two">
        <section className="it-card" aria-labelledby="ap-mix">
          <div className="it-card-head"><h2 id="ap-mix">What people ask for</h2><span className="hm-grow" /><span className="it-count">share of requests, December</span></div>
          <BarList label="Requests by type, December" format={(v) => `${v}%`}
            items={[
              { label: 'Access to apps and files', value: 27, previous: 19 },
              { label: 'Sign-in, password and MFA', value: 22, previous: 20 },
              { label: 'Laptops and hardware', value: 13, previous: 4 },
              { label: 'Software problems', value: 12, previous: 5 },
              { label: 'VPN and network', value: 10, previous: 3 },
              { label: 'Joiners, movers, leavers', value: 6, previous: 4 },
              { label: 'Everything else', value: 10, previous: 3 },
            ]} />
          <p className="ap-src">Mix modelled on published ticket studies: sign-in issues reach up to 53% of tickets at some organisations (<a href="https://campustechnology.com/articles/2026/11/09/sign-in-problems-are-primary-drivers-of-help-desk-tickets-study-finds.aspx" target="_blank" rel="noreferrer">ControlUp, 1.07M tickets, 2026</a>); access requests are 15 to 45% (<a href="https://harmony.io/api/md/blog/it-ticket-analysis-automation-potential" target="_blank" rel="noreferrer">Harmony, 3 companies, about 25,000 tickets</a>). Brightwater figures are illustrative.</p>
        </section>

        <section className="it-card" aria-labelledby="ap-auto">
          <div className="it-card-head"><h2 id="ap-auto">How much Illuminaite may do alone</h2></div>
          <div className="ap-dials">
            {Object.entries(autonomy).map(([k, v]) => (
              <div key={k} className="ap-dial">
                <label htmlFor={`dial-${k}`}>{k}</label>
                <input id={`dial-${k}`} type="range" min={0} max={3} step={1} value={v} aria-valuetext={LEVELS[v]}
                  onChange={(e) => setAutonomy(k, Math.min(+e.target.value, CAPS[k] ?? 3))} />
                <output>{LEVELS[v]}{CAPS[k] !== undefined && v === CAPS[k] ? ' (policy limit)' : ''}</output>
              </div>
            ))}
          </div>
          <div className="ap-mini">
            <div><b>{Math.round(auto * 100)}%</b><span>of work it can finish alone at these settings</span></div>
            <div><b>{Math.round((1 - auto) * 1240 / 8)}</b><span>approvals for people per day</span></div>
          </div>
          <p className="ap-src">Rules it always follows: prefer actions that can be undone; never touch personal data without a person; when unsure, ask and say why.</p>
        </section>
      </div>

      <section className="it-card" aria-labelledby="ap-wf">
        <div className="it-card-head"><h2 id="ap-wf">Workflows</h2><span className="hm-grow" /><Button size="sm" variant="highlight" iconStart={I.plus}>Describe a new one</Button></div>
        <table className="it-table">
          <thead><tr><th>Workflow</th><th>Approval</th><th className="it-hide-sm">This month</th><th className="it-hide-sm">Median time</th><th>Changed</th></tr></thead>
          <tbody>
            {[
              ['App access (Salesforce, SharePoint, Teams)', 'Manager', '334', '9 min', 'Karthik · 2 Nov'],
              ['Sign-in, MFA and password', 'None, identity check', '271', '3 min', 'Illuminaite proposed · 18 Nov'],
              ['New starter from HR', 'Manager confirms', '12', '1 day', 'Karthik · 4 Oct'],
              ['Laptop under £1,200 for standard roles', 'None', '41', '2.6 days', 'Illuminaite proposed · 27 Nov'],
              ['Leaver: remove access on last day', 'None', '9', 'on time', 'Karthik · 4 Oct'],
            ].map(([w, a, n, t, c]) => <tr key={w}><td><b>{w}</b></td><td>{a}</td><td className="it-hide-sm">{n}</td><td className="it-hide-sm">{t}</td><td className="it-count">{c}</td></tr>)}
          </tbody>
        </table>
      </section>
    </div>
  );
}

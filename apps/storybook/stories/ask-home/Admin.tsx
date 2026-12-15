import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { Glyph } from './icons';
import { HomeHero } from './HomeHero';
import { GlobalAssist, type AssistContext } from './GlobalAssist';
import { AssistSparkle } from './AssistDrawer';
import {
  ADMIN, AGENTS, AUDIT, CATALOG, CATS, INTEGRATIONS, KNOWLEDGE, LEVELS, LIMITS, OFFICES, PEOPLE, RULES, SAMPLES, SETTINGS, SOFTWARE, TEAMS, levelLabel,
  type Agent, type AuditEntry, type Level, type Rule,
} from './admin-data';
import type { NavLink } from './AskSidebar';
import { IncidentRecord, IncidentsPage, ProblemRecord, ProblemsPage } from './Records';
import { INCIDENTS, PROBLEMS, SUGGESTED, type Incident, type Problem } from './records-data';
import type { Recent } from './AskSidebar';
import './my-requests.css';
import './employee-pages.css';
import './mi.css';
import './admin.css';

/*
 * Platform admin console for Daniel Price (Head of IT Operations).
 * The rule everywhere: say it, preview it, approve it. No blank forms, no permission tables.
 *   Overview      what needs attention, each with a one-click fix, plus what the AI did today
 *   AI agents     Suggest / Ask first / Do it per action, guardrails, recent runs
 *   Rules         describe a rule in a sentence, see its impact on last week, then turn it on
 *   Audit log     every change by people or Illuminaite, with Undo
 *   New incident  one box; Illuminaite fills the fields and explains each one
 * Other pages are clean placeholders. All data is simulated.
 */

export const ADMIN_LINKS: NavLink[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'incidents', label: 'Incidents', icon: 'bolt' },
  { id: 'problems', label: 'Problems', icon: 'investigate' },
  { id: 'agents', label: 'AI agents', icon: 'automation' },
  { id: 'rules', label: 'Rules & workflows', icon: 'change' },
  { id: 'audit', label: 'Audit log', icon: 'recent' },
  { id: 'catalog', label: 'Catalog & forms', icon: 'requests' },
  { id: 'knowledge', label: 'Knowledge', icon: 'knowledge' },
  { id: 'people', label: 'People & access', icon: 'team' },
  { id: 'integrations', label: 'Integrations', icon: 'infra' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export type AdminCmd = { page: string; record?: string; agent?: string; rule?: string; incident?: string; ask?: string; n: number };
export const ADMIN_CONVOS: (Recent & { cmd: Omit<AdminCmd, 'n'> })[] = [
  { id: 'd-group', title: 'Group VPN incidents into MI-0042', cmd: { page: 'incidents' } },
  { id: 'd-prb', title: 'Root cause of the VPN failures', cmd: { page: 'problems', record: 'PRB-0412' } },
  { id: 'd-route', title: 'Route Manchester VPN to Network support', cmd: { page: 'rules', rule: 'Route all VPN issues from Manchester to Rahul’s team' } },
  { id: 'd-approve', title: 'Speed up software approvals', cmd: { page: 'rules', rule: 'Auto-approve software under £50 from the approved list' } },
  { id: 'd-triage', title: 'Network triage autonomy', cmd: { page: 'agents', agent: 'n-triage' } },
  { id: 'd-inc', title: 'New incident for Aisha’s VPN', cmd: { page: 'incident', incident: 'Aisha in Manchester can’t connect to VPN since this morning' } },
  { id: 'd-kb', title: 'Why KB-0112 gave wrong answers', cmd: { page: 'overview', ask: 'Why did KB-0112 give wrong answers?' } },
  { id: 'd-okta', title: 'Okta sync failure', cmd: { page: 'integrations' } },
  { id: 'd-sla', title: 'P3 resolution target change', cmd: { page: 'audit' } },
];

const top = () => document.querySelector('.ah-main')?.scrollTo({ top: 0 });

/** Read an admin's ask and send it to the screen that does it. */
function routeAsk(q: string): Omit<AdminCmd, 'n'> | null {
  if (/okta|intune|slack|teams|integration|sync/i.test(q)) return { page: 'integrations' };
  if (/problem|root cause|known error/i.test(q)) return { page: 'problems' };
  if (/(show|list|open|all|my|unassigned|breach).*incidents|incidents (list|today)/i.test(q)) return { page: 'incidents' };
  if (/incident|can.?t|cannot|not working|down|broken|failing|outage/i.test(q) && !/rule|route|assign/i.test(q)) return { page: 'incident', incident: q };
  if (/route|assign|rule|approv|escalat|sla|send .* to|workflow/i.test(q)) return { page: 'rules', rule: q };
  if (/agent|autonom|permission|do it|ask first|triage/i.test(q)) return { page: 'agents' };
  if (/audit|undo|who changed|history/i.test(q)) return { page: 'audit' };
  if (/brand|logo|colour|color|language|tone|retention|api key|notification|sso|setting/i.test(q)) return { page: 'settings', ask: q };
  return null;
}

export interface AdminConsoleProps {
  page: string;
  onNavigate: (id: string) => void;
  cmd?: AdminCmd | null;
}

type Attn = 'open' | 'busy' | 'done';

export function AdminConsole({ page, onNavigate, cmd }: AdminConsoleProps) {
  const [agents, setAgents] = useState<Agent[]>(AGENTS);
  const [rules, setRules] = useState<Rule[]>(RULES);
  const [audit, setAudit] = useState<AuditEntry[]>(AUDIT);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [ruleAsk, setRuleAsk] = useState<{ q: string; n: number } | null>(null);
  const [incAsk, setIncAsk] = useState<string | null>(null);
  const [attn, setAttn] = useState<Record<string, Attn>>({});
  const [assistOpen, setAssistOpen] = useState(false);
  const [pending, setPending] = useState<{ q: string; n: number } | null>(null);
  const [settingsQ, setSettingsQ] = useState('');
  const [incidents, setIncidents] = useState<Incident[]>(INCIDENTS);
  const [problems, setProblems] = useState<Problem[]>(PROBLEMS);
  const [recId, setRecId] = useState<string | null>(null);
  const [suggestedTaken, setSuggestedTaken] = useState(false);
  const patchInc = (id: string, p: Partial<Incident>) => setIncidents((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const patchPrb = (id: string, p: Partial<Problem>) => setProblems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const openRec = (page: 'incidents' | 'problems', id: string) => { setRecId(id); onNavigate(page); top(); };

  const log = (e: Omit<AuditEntry, 'id' | 'at' | 'day'>) => {
    const at = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    setAudit((a) => [{ ...e, id: `a-${Date.now()}-${Math.random()}`, at, day: 'Today' }, ...a]);
  };
  const undo = (id: string) => setAudit((a) => a.map((x) => (x.id === id ? { ...x, undo: 'done' } : x)));

  const run = (c: Omit<AdminCmd, 'n'>) => {
    if (c.page === 'agents') setAgentId(c.agent ?? null);
    if (c.page === 'incidents' || c.page === 'problems') setRecId(c.record ?? null);
    if (c.page === 'rules' && c.rule) setRuleAsk({ q: c.rule, n: Date.now() });
    if (c.page === 'incident') setIncAsk(c.incident ?? '');
    if (c.page === 'settings' && c.ask) setSettingsQ(/brand|logo|colou?r/i.test(c.ask) ? 'brand' : /language|tone/i.test(c.ask) ? 'language' : /retention/i.test(c.ask) ? 'keep' : /api|sso/i.test(c.ask) ? c.ask.match(/api|sso/i)![0] : '');
    onNavigate(c.page);
    if (c.ask && c.page === 'overview') { setPending({ q: c.ask, n: Date.now() }); setAssistOpen(true); }
    top();
  };
  const seen = useRef(0);
  useEffect(() => { if (cmd && cmd.n !== seen.current) { seen.current = cmd.n; run(cmd); } }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (page !== 'agents') setAgentId(null); }, [page]);
  const lastPage = useRef(page);
  useEffect(() => { if (lastPage.current !== page && !(['incidents', 'problems'].includes(page) && ['incidents', 'problems'].includes(lastPage.current))) setRecId(null); lastPage.current = page; }, [page]);

  const fixOkta = () => {
    setAttn((s) => ({ ...s, okta: 'busy' }));
    window.setTimeout(() => {
      setAttn((s) => ({ ...s, okta: 'done' }));
      log({ who: ADMIN.name, area: 'Integrations', what: 'Retried the Okta sync', why: '4 accounts for today’s new starters were created.' });
    }, 1400);
  };
  const publishKb = () => {
    setAttn((s) => ({ ...s, kb: 'done' }));
    log({ who: ADMIN.name, area: 'Knowledge', what: 'Published Illuminaite’s update to KB-0112 “Connect to the VPN”', why: 'Steps now match gateway policy v14.', undo: 'yes' });
  };

  const agentObj = agentId ? agents.find((a) => a.id === agentId) : undefined;
  const openCount = ['okta', 'kb', 'auto', 'approve'].filter((k) => attn[k] !== 'done').length;

  /* ---------- Assistant: same docked panel as Rahul's, suggestions follow the page ---------- */
  const act = (label: string, onClick: () => void) => <button type="button" className="wb-ai-act" onClick={onClick}>{label} <Glyph.chevronRight /></button>;
  const fallback = (q: string): ReactNode => {
    const r = routeAsk(q);
    if (r) { window.setTimeout(() => run(r), 50); return <p>I’ve opened {r.page === 'rules' ? 'Rules & workflows with a draft of that rule' : r.page === 'incident' ? 'a new incident and filled it in from your description' : ADMIN_LINKS.find((l) => l.id === r.page)?.label ?? 'that page'}. Nothing changes until you approve it.</p>; }
    if (/first|priorit|attention|urgent|need me|needs me/i.test(q)) return attn.okta !== 'done'
      ? <><p>The <b>Okta sync</b>. 4 new starters can’t sign in until it runs, and a retry usually works. After that, publish the <b>KB-0112</b> update, which is giving wrong VPN answers while MI-0042 is open.</p>{act('Retry the Okta sync', fixOkta)}</>
      : <p>The <b>KB-0112</b> update. It’s giving wrong VPN answers while MI-0042 is open.</p>;
    if (/what did|today|ai do|illuminaite do/i.test(q)) return <p>1,284 actions across five agents today. 96 waited for a person and 3 were undone. Network triage did the most: it grouped today’s VPN reports into MI-0042.</p>;
    if (/kb-?0112|wrong answer|article/i.test(q)) return <><p><b>KB-0112</b> still says to pick <b>Device CA 1</b> when signing in. Gateway policy v14 (07:40 today) only trusts <b>Device CA 2</b>, so 12 answers this week sent people down the old steps.</p><p>Knowledge upkeep has drafted the fix. It changes step 3 and adds a note for laptops still on CA 1.</p>{act('Review the update', () => { onNavigate('overview'); setAttn((s) => ({ ...s, kb: s.kb === 'done' ? 'done' : 'busy' })); })}</>;
    return <p>I can change rules, agent permissions and settings for you, and I always show the impact before anything is saved. Try “Route printer issues in Leeds to Facilities” or “Who changed the P3 target?”</p>;
  };
  const incObj = page === 'incidents' && recId ? incidents.find((i) => i.id === recId) : undefined;
  const prbObj = page === 'problems' && recId ? problems.find((p) => p.id === recId) : undefined;
  const likeMi = incidents.filter((i) => i.likeMi && !i.parent && i.status !== 'resolved');
  const ctx: AssistContext = page === 'incidents'
    ? {
        id: `adm-inc-${recId ?? 'list'}`, label: incObj ? `On ${incObj.id}` : 'On Incidents',
        intro: incObj ? <p>{incObj.summary}</p> : <p>{incidents.filter((i) => i.status !== 'resolved').length} open incidents. {likeMi.length ? <><b>{likeMi.length}</b> look like MI-0042 and aren’t linked yet.</> : 'Everything related to MI-0042 is linked.'}</p>,
        suggestions: incObj
          ? [
              { label: 'Draft an update to the caller', answer: () => <p>“Hi {incObj.caller.split(' ')[0]}, we know what’s causing this and we’re on it. {incObj.next.text} I’ll update you here as soon as it’s done.” Paste it into Message caller, or tell me to send it.</p> },
              { label: 'Has this happened before?', answer: () => <p>{incObj.problem ? <>Yes. It’s linked to {incObj.problem}, which has a confirmed root cause.</> : <>Not for this caller in the last 90 days.</>}</p> },
              { label: 'Back to all incidents', go: () => setRecId(null) },
            ]
          : [
              { label: 'Which incidents breach soonest?', answer: () => <ul className="ad-list">{incidents.filter((i) => i.status !== 'resolved' && i.slaMins <= 90).sort((a, b) => a.slaMins - b.slaMins).map((i) => <li key={i.id}><button type="button" onClick={() => openRec('incidents', i.id)}><b>{i.title}</b><span>{i.id} · {i.slaMins < 0 ? 'breached' : `${i.slaMins}m left`}</span></button></li>)}</ul> },
              { label: 'Why group these into MI-0042?', answer: () => <p>All {likeMi.length || 6} came in after 07:40, from Manchester laptops on Device CA 1, through gateway vpn-man-1, with the same “authentication failed” error. That matches MI-0042 exactly.</p> },
            ],
        onAsk: fallback,
      }
    : page === 'problems'
    ? {
        id: `adm-prb-${recId ?? 'list'}`, label: prbObj ? `On ${prbObj.id}` : 'On Problems',
        intro: prbObj ? <p>Root cause is {prbObj.confidence.toLowerCase()}. {prbObj.fix.text}</p> : <p>{problems.filter((p) => p.status !== 'resolved').length} open problems. I’m also suggesting one new one: Outlook crashes after update 2412.</p>,
        suggestions: prbObj
          ? [
              { label: 'How sure are you about the root cause?', answer: () => <p>Confirmed. Every failed sign-in since 07:40 shows a Device CA 1 certificate rejected by policy v14, and laptops re-issued from Device CA 2 connect straight away.</p> },
              { label: 'When will the fix be done?', answer: () => <p>{prbObj.fix.when ?? 'Not scheduled yet.'}</p> },
            ]
          : [{ label: 'Why suggest the Outlook problem?', answer: () => <p>{SUGGESTED.why} One problem record lets one team fix it once, instead of 5 people fixing it separately.</p> }],
        onAsk: fallback,
      }
    : page === 'agents'
    ? {
        id: `adm-agents-${agentId ?? 'list'}`, label: agentObj ? `On ${agentObj.name}` : 'On AI agents',
        intro: agentObj ? <p><b>{agentObj.name}</b> took {agentObj.actions7d.toLocaleString()} actions this week, asked a person {agentObj.asked7d} times and had {agentObj.undone7d} undone.</p> : <p>Five agents are running. Network triage asks you the most, and almost always gets a yes.</p>,
        suggestions: [
          { label: 'Which actions could move to Do it?', think: 'Reading 30 days of approvals', answer: () => <><p><b>Reset a person’s VPN session</b> (Network triage): approved 214 of 214 in 30 days, none undone.</p><p><b>Clear temporary files</b> (Device health): approved 58 of 58, personal files never touched.</p><p>Both are low risk and can be undone. I’d leave certificate re-issues on Ask first for now.</p>{act('Open Network triage', () => run({ page: 'agents', agent: 'n-triage' }))}</> },
          { label: 'What does Do it actually mean?', answer: () => <p>The agent acts without waiting, writes every action to the Audit log with its reason, and you can undo it there. Guardrails still apply, and high-risk actions can never be set to Do it.</p> },
          { label: 'Show everything agents did today', go: () => onNavigate('audit') },
        ],
        onAsk: fallback,
      }
    : page === 'rules'
    ? {
        id: 'adm-rules', label: 'On Rules & workflows',
        intro: <p>Describe a rule in your own words and I’ll draft it, show what it would have changed last week, and wait for you to turn it on.</p>,
        suggestions: [
          { label: 'Which rule moves the most requests?', answer: () => <p>“Close the request 24 hours after an employee confirms a fix” ran 540 times in 30 days. Of the routing rules, <b>VPN or Wi-Fi to Service desk L1</b> is the busiest (312), but 31% of those get re-assigned to Network support by hand.</p> },
          { label: 'Are any rules never used?', answer: () => <p>One: “Printers in Leeds to Facilities” is off and hasn’t matched anything in 30 days. You could delete it.</p> },
          { label: 'Draft: Manchester VPN to Network support', go: () => run({ page: 'rules', rule: 'Route all VPN issues from Manchester to Rahul’s team' }) },
        ],
        onAsk: fallback,
      }
    : page === 'audit'
    ? {
        id: 'adm-audit', label: 'On Audit log',
        intro: <p>{audit.filter((a) => a.day === 'Today').length} changes today, {audit.filter((a) => a.day === 'Today' && a.ai).length} of them by Illuminaite. Ask me who changed what, or why.</p>,
        suggestions: [
          { label: 'Who changed the P3 target?', answer: () => <p>Grace Liu, at 09:12 today, from 8 hours to 6 hours. Her note says “Q4 service review”. 14 open P3 requests now have less time; 2 of them are due within the hour.</p> },
          { label: 'What did Illuminaite change today?', answer: () => <ul className="ad-list">{audit.filter((a) => a.ai && a.day === 'Today').map((a) => <li key={a.id}><b>{a.what}</b><span>{a.at} · {a.who.replace('Illuminaite · ', '')}</span></li>)}</ul> },
        ],
        onAsk: fallback,
      }
    : page === 'incident'
    ? {
        id: 'adm-incident', label: 'On New incident',
        intro: <p>Describe what’s happening in one line. I’ll fill in the fields, say why I chose each one, and check for duplicates first.</p>,
        suggestions: [
          { label: 'Why did you pick P2?', answer: () => <p>14 people reported the same VPN error in the last hour, all on gateway vpn-man-1. That’s more than one person, but under the 100-person P1 line.</p> },
          { label: 'Is this a duplicate?', answer: () => <p>Probably. MI-0042 covers VPN sign-ins failing since 07:42. Linking to it means the caller gets updates automatically and nobody works it twice.</p> },
        ],
        onAsk: fallback,
      }
    : {
        id: `adm-${page}`, label: page === 'overview' ? 'On Overview' : `On ${ADMIN_LINKS.find((l) => l.id === page)?.label ?? 'this page'}`,
        intro: <p>Morning, Daniel. {openCount ? <><b>{openCount}</b> {openCount === 1 ? 'thing needs' : 'things need'} you. {attn.okta !== 'done' ? 'The Okta sync is the most urgent: 4 new starters can’t sign in.' : ''}</> : 'Nothing needs you right now.'}</p>,
        suggestions: [
          { label: 'What should I look at first?', think: 'Ranking by people affected', answer: () => <p>{attn.okta !== 'done' ? <>The <b>Okta sync</b>. 4 new starters can’t sign in until it runs, and a retry usually works. After that, publish the <b>KB-0112</b> update, which is giving wrong VPN answers.</> : <>The <b>KB-0112</b> update. It’s giving wrong VPN answers while MI-0042 is open.</>}</p> },
          { label: 'What did Illuminaite do today?', answer: () => <p>1,284 actions across five agents. 96 waited for a person and 3 were undone. Network triage did the most: it grouped today’s VPN reports into MI-0042.</p> },
          { label: 'Log a new incident', go: () => run({ page: 'incident', incident: '' }) },
          { label: 'Create a rule', go: () => run({ page: 'rules', rule: '' }) },
        ],
        onAsk: fallback,
      };

  const body = (() => {
    switch (page) {
      case 'agents':
        return agentObj
          ? <AgentDetail key={agentObj.id} agent={agentObj} onBack={() => { setAgentId(null); top(); }}
              onSave={(next, changes) => { setAgents((as) => as.map((a) => (a.id === next.id ? next : a))); changes.forEach((c) => log({ who: ADMIN.name, area: 'AI agents', what: `${next.name}: ${c}`, why: 'Changed in AI agents.', undo: 'yes' })); if (next.id === 'n-triage') setAttn((s) => ({ ...s, auto: 'done' })); }} />
          : <AgentsPage agents={agents} onOpen={(id) => { setAgentId(id); top(); }} />;
      case 'incidents': {
        const inc = recId ? incidents.find((i) => i.id === recId) : undefined;
        return inc
          ? <IncidentRecord key={inc.id} inc={inc} all={incidents} onOpenIncident={(id) => openRec('incidents', id)} onBack={() => { setRecId(null); top(); }} onPatch={(p) => patchInc(inc.id, p)} onOpenProblem={(id) => openRec('problems', id)} onLog={(what) => log({ who: ADMIN.name, area: 'Incidents', what, why: 'Done from the incident record.', undo: 'yes' })} />
          : <IncidentsPage items={incidents} onOpen={(id) => openRec('incidents', id)} onNew={() => run({ page: 'incident', incident: '' })}
              onLinkAll={(ids) => { setIncidents((xs) => xs.map((x) => (ids.includes(x.id) ? { ...x, parent: 'MI-0042', problem: 'PRB-0412', team: 'Network support', owner: x.owner ?? 'Rahul Sharma', status: 'in_progress', priority: 'P2', next: { text: 'Network support is on it under MI-0042. The caller gets incident updates automatically.', cta: '' } } : x))); log({ who: ADMIN.name, area: 'Incidents', what: `Linked ${ids.length} incidents to MI-0042`, why: 'Same gateway and certificate error. Suggested by Illuminaite.', undo: 'yes' }); }} />;
      }
      case 'problems': {
        const prb = recId ? problems.find((p) => p.id === recId) : undefined;
        return prb
          ? <ProblemRecord key={prb.id} prb={prb} incidents={incidents} onBack={() => { setRecId(null); top(); }} onPatch={(p) => patchPrb(prb.id, p)} onOpenIncident={(id) => openRec('incidents', id)} onLog={(what) => log({ who: ADMIN.name, area: 'Problems', what, why: 'Done from the problem record.', undo: 'yes' })} />
          : <ProblemsPage items={problems} suggestedTaken={suggestedTaken} onOpen={(id) => openRec('problems', id)} onCreateSuggested={() => {
              setSuggestedTaken(true);
              setProblems((ps) => [{ id: 'PRB-0415', title: SUGGESTED.title, status: 'investigating', priority: 'P3', owner: 'Leah Morgan', team: 'Endpoints', service: 'Email', ci: 'Office update 2412', opened: 'Just now',
                rootCause: 'The PDF preview handler in Office update 2412 crashes Outlook when a PDF attachment is previewed.', confidence: 'Likely', workaround: 'Turn off the PDF preview handler (fixed 4 of 4 laptops tested).',
                fix: { text: 'Roll back update 2412 on affected laptops, or wait for the vendor fix.' }, linked: SUGGESTED.incidents, trend: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5],
                activity: [{ at: 'Now', who: 'Illuminaite', ai: true, kind: 'system', text: `Suggested: ${SUGGESTED.why}` }, { at: 'Now', who: ADMIN.name, kind: 'action', text: 'Created from the suggestion.' }] }, ...ps]);
              setIncidents((xs) => xs.map((x) => (x.id === 'INC-3101' ? { ...x, problem: 'PRB-0415' } : x)));
              log({ who: ADMIN.name, area: 'Problems', what: `Created PRB-0415 “${SUGGESTED.title}” from Illuminaite’s suggestion`, why: SUGGESTED.why, undo: 'yes' });
              openRec('problems', 'PRB-0415');
            }} />;
      }
      case 'rules':
        return <RulesPage rules={rules} ask={ruleAsk} onCreate={(r) => { setRules((rs) => [r, ...rs]); log({ who: ADMIN.name, area: 'Rules', what: `${r.state === 'pilot' ? 'Started a pilot of' : r.state === 'draft' ? 'Saved a draft rule:' : 'Turned on'} “${r.text}”`, why: 'Described in Rules & workflows. Impact previewed first.', undo: 'yes' }); if (r.kind === 'Approval') setAttn((s) => ({ ...s, approve: 'done' })); }} />;
      case 'audit':
        return <AuditPage entries={audit} onUndo={undo} />;
      case 'incident':
        return <NewIncident key={incAsk ?? ''} initial={incAsk ?? ''} onCreated={(id, linked) => log({ who: ADMIN.name, area: 'Incidents', what: linked ? `Linked a new report to MI-0042 instead of creating a duplicate` : `Created incident ${id}`, why: 'Fields filled by Illuminaite and checked by a person.' })} />;
      case 'integrations':
        return <IntegrationsPage okta={attn.okta ?? 'open'} onRetry={fixOkta} />;
      case 'settings':
        return <SettingsPage q={settingsQ} setQ={setSettingsQ} />;
      case 'catalog':
        return <SimplePage title="Catalog & forms" metrics={[['Request types', '24'], ['Average fields', '2.6'], ['Filled by Illuminaite', '71%']]} rows={CATALOG} action="New request type" />;
      case 'knowledge':
        return <SimplePage title="Knowledge" metrics={[['Articles', '186'], ['Out of date', attn.kb === 'done' ? '0' : '1'], ['Answers this week', '2,410']]} rows={KNOWLEDGE.map((k) => (k.flag && attn.kb === 'done' ? { ...k, meta: 'KB-0112 · Updated today by Illuminaite, published by you', flag: false } : k))} action="Add a source" />;
      case 'people':
        return <SimplePage title="People & access" metrics={[['People', '2,104'], ['Teams', '38'], ['Admins', '4']]} rows={PEOPLE} action="Invite people" search="Search people, teams or roles" />;
      default:
        return <AdminHome attn={attn} setAttn={setAttn} onFixOkta={fixOkta} onPublishKb={publishKb} audit={audit} onUndo={undo} run={run}
          onAsk={(q) => { const r = routeAsk(q); if (r) run(r); else { setPending({ q, n: Date.now() }); setAssistOpen(true); } }} />;
    }
  })();

  return (
    <>
      {body}
      <GlobalAssist key={ctx.id} open={assistOpen} onOpenChange={setAssistOpen} context={ctx} pending={pending} hideFab={page === 'overview'} />
    </>
  );
}

/* ================= Overview ================= */

function AdminHome({ attn, setAttn, onFixOkta, onPublishKb, audit, onUndo, run, onAsk }: {
  attn: Record<string, Attn>; setAttn: (f: (s: Record<string, Attn>) => Record<string, Attn>) => void; onFixOkta: () => void; onPublishKb: () => void;
  audit: AuditEntry[]; onUndo: (id: string) => void; run: (c: Omit<AdminCmd, 'n'>) => void; onAsk: (q: string) => void;
}) {
  const [q, setQ] = useState('');
  const items: { id: string; area: string; title: string; detail: string; fix: ReactNode; done: string }[] = [
    {
      id: 'okta', area: 'Integrations', title: 'Okta sync failed at 06:10', detail: '4 new starters can’t sign in yet. Okta limited the number of requests; a retry usually works.',
      fix: <button type="button" className="ah-primary" disabled={attn.okta === 'busy'} onClick={onFixOkta}>{attn.okta === 'busy' ? 'Syncing…' : 'Retry sync'}</button>,
      done: 'Synced. 4 accounts were created for today’s new starters.',
    },
    {
      id: 'kb', area: 'Knowledge', title: 'KB-0112 “Connect to the VPN” is out of date', detail: 'It gave 12 wrong answers this week. The sign-in steps changed with gateway policy v14 at 07:40.',
      fix: <button type="button" className="ah-secondary" onClick={() => setAttn((s) => ({ ...s, kb: 'busy' }))}>Review the update</button>,
      done: 'Published. Illuminaite uses the new steps from now on.',
    },
    {
      id: 'auto', area: 'AI agents', title: 'You approved all 38 VPN session resets this week', detail: 'Network triage asks first every time. Moving resets to Do it would save the Network team about 3 hours a week.',
      fix: <button type="button" className="ah-secondary" onClick={() => run({ page: 'agents', agent: 'n-triage' })}>Review autonomy</button>,
      done: 'Network triage settings updated.',
    },
    {
      id: 'approve', area: 'Rules', title: 'Manager approval slows 31% of software requests', detail: 'Requests under £50 from the approved list wait 1.4 days for a manager, and none were declined in 6 months.',
      fix: <button type="button" className="ah-secondary" onClick={() => run({ page: 'rules', rule: 'Auto-approve software under £50 from the approved list' })}>Draft a rule</button>,
      done: 'Rule created from Rules & workflows.',
    },
  ];
  const open = items.filter((i) => attn[i.id] !== 'done');
  const recent = audit.slice(0, 5);
  return (
    <div className="adm adm-home">
      <HomeHero id="adm" value={q} onChange={setQ} onSubmit={() => { const t = q.trim(); if (t) { onAsk(t); setQ(''); } }}
        placeholder="Ask Illuminaite to change a rule, an agent or a setting…" />

      <section className="adm-sec" aria-labelledby="adm-attn-h">
        <div className="adm-sec-head"><h2 id="adm-attn-h">Needs your attention <span>{open.length}</span></h2></div>
        <ul className="adm-attn">
          {items.map((i) => (
            <li key={i.id} data-done={attn[i.id] === 'done' || undefined}>
              <div className="adm-attn-main">
                <span className="adm-area">{i.area}</span>
                <b>{i.title}</b>
                <p>{attn[i.id] === 'done' ? <><Glyph.check className="adm-ok" />{i.done}</> : i.detail}</p>
                {i.id === 'kb' && attn.kb === 'busy' && (
                  <div className="adm-diff" role="group" aria-label="Drafted update">
                    <p className="adm-diff-h"><AssistSparkle className="adm-spark" />Drafted by Knowledge upkeep</p>
                    <div className="adm-diff-row"><span>Step 3, now</span><del>Choose the certificate “Device CA 1”.</del></div>
                    <div className="adm-diff-row"><span>Step 3, new</span><ins>Choose the certificate “Device CA 2”.</ins></div>
                    <div className="adm-diff-row"><span>Added</span><ins>If you only see Device CA 1, your laptop needs a new certificate. Ask Illuminaite and it will sort it.</ins></div>
                    <div className="ah-actions"><button type="button" className="ah-primary" onClick={onPublishKb}>Publish update</button><button type="button" className="ah-secondary" onClick={() => setAttn((s) => ({ ...s, kb: 'open' }))}>Not now</button></div>
                  </div>
                )}
              </div>
              {attn[i.id] !== 'done' && !(i.id === 'kb' && attn.kb === 'busy') && <div className="adm-attn-fix">{i.fix}</div>}
            </li>
          ))}
        </ul>
      </section>

      <dl className="mr-metrics adm-metrics" aria-label="Today">
        <div><dt>Requests today</dt><dd>214</dd></div>
        <div><dt>Solved by Illuminaite</dt><dd>41%</dd></div>
        <div><dt>Resolution targets met</dt><dd>96.2%</dd></div>
        <div><dt>Actions by Illuminaite</dt><dd>1,284</dd></div>
        <div><dt>Undone</dt><dd>3</dd></div>
      </dl>

      <div className="adm-two">
        <section className="adm-sec" aria-labelledby="adm-did-h">
          <div className="adm-sec-head"><h2 id="adm-did-h">What Illuminaite did today</h2><button type="button" className="ag-link" onClick={() => run({ page: 'agents' })}>AI agents <Glyph.chevronRight /></button></div>
          <ul className="adm-rows">
            {[['Network triage', '412 actions', '38 asked you'], ['Access requests', '301 actions', '22 asked you'], ['Device health', '288 actions', '14 asked you'], ['Major incident watch', '264 actions', '1 asked you'], ['Knowledge upkeep', '19 actions', '1 waiting for you']].map(([n, a, b]) => (
              <li key={n}><b>{n}</b><span>{a}</span><span>{b}</span></li>
            ))}
          </ul>
        </section>
        <section className="adm-sec" aria-labelledby="adm-chg-h">
          <div className="adm-sec-head"><h2 id="adm-chg-h">Recent changes</h2><button type="button" className="ag-link" onClick={() => run({ page: 'audit' })}>Audit log <Glyph.chevronRight /></button></div>
          <ul className="adm-rows adm-rows-chg">
            {recent.map((a) => (
              <li key={a.id}>
                <span className="adm-chg"><b>{a.what}</b><em>{a.at} · {a.who}</em></span>
                {a.undo === 'yes' ? <button type="button" className="adm-undo" onClick={() => onUndo(a.id)}>Undo</button> : a.undo === 'done' ? <span className="adm-undone">Undone</span> : <span />}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mr-sim">Sample data.</p>
    </div>
  );
}

/* ================= AI agents ================= */

function Levels({ value, onChange, locked, label }: { value: Level; onChange: (l: Level) => void; locked?: boolean; label: string }) {
  return (
    <div className="adm-seg" role="radiogroup" aria-label={label}>
      {LEVELS.map((l) => {
        const off = locked && l.id !== 'suggest' && l.id !== value && l.id === 'do';
        return (
          <button key={l.id} type="button" role="radio" aria-checked={value === l.id} disabled={off} title={off ? 'High-risk actions can’t be set to Do it' : l.help} onClick={() => onChange(l.id)}>{l.label}</button>
        );
      })}
    </div>
  );
}

function AgentsPage({ agents, onOpen }: { agents: Agent[]; onOpen: (id: string) => void }) {
  const count = (a: Agent, l: Level) => a.actions.filter((x) => x.level === l).length;
  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-ag-h">
        <header className="mr-head"><div><h1 id="adm-ag-h">AI agents</h1></div></header>
        <dl className="mr-metrics">
          <div><dt>Agents running</dt><dd>{agents.filter((a) => a.active).length}</dd></div>
          <div><dt>Actions this week</dt><dd>{agents.reduce((s, a) => s + a.actions7d, 0).toLocaleString()}</dd></div>
          <div><dt>Asked a person</dt><dd>{agents.reduce((s, a) => s + a.asked7d, 0)}</dd></div>
          <div><dt>Undone</dt><dd>{agents.reduce((s, a) => s + a.undone7d, 0)}</dd></div>
        </dl>
        <p className="adm-legend">{LEVELS.map((l) => <span key={l.id}><b>{l.label}</b> {l.help[0]!.toLowerCase() + l.help.slice(1)}</span>)}</p>
        <div className="qp-cols adm-ag-cols" aria-hidden="true"><span>Agent</span><span>Autonomy</span><span>This week</span><span /></div>
        <ul className="mr-list" role="list">
          {agents.map((a) => (
            <li key={a.id}>
              <button type="button" className="qp-row adm-ag-row" onClick={() => onOpen(a.id)}>
                <span className="mr-row-main"><span className="mr-row-title">{a.name}</span><span className="mr-row-meta">{a.does}</span></span>
                <span className="adm-auto">{(['do', 'ask', 'suggest'] as Level[]).filter((l) => count(a, l)).map((l) => `${count(a, l)} ${levelLabel(l)}`).join(' · ')}</span>
                <span className="adm-auto">{a.actions7d.toLocaleString()} actions · {a.asked7d} asked</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AgentDetail({ agent, onBack, onSave }: { agent: Agent; onBack: () => void; onSave: (a: Agent, changes: string[]) => void }) {
  const [draft, setDraft] = useState<Agent>(agent);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => setDraft(agent), [agent]);
  const changes = useMemo(() => {
    const out: { text: string; note?: string }[] = [];
    draft.actions.forEach((x) => { const was = agent.actions.find((y) => y.id === x.id)!; if (was.level !== x.level) out.push({ text: `“${x.label}” moved from ${levelLabel(was.level)} to ${levelLabel(x.level)}`, note: x.level === 'do' ? x.doNote : undefined }); });
    draft.guardrails.forEach((g) => { const was = agent.guardrails.find((y) => y.id === g.id)!; if (was.on !== g.on) out.push({ text: `Guardrail “${g.label}” turned ${g.on ? 'on' : 'off'}` }); });
    if (draft.active !== agent.active) out.push({ text: draft.active ? 'Agent resumed' : 'Agent paused' });
    return out;
  }, [draft, agent]);
  const setLevel = (id: string, level: Level) => { setSaved(null); setDraft((d) => ({ ...d, actions: d.actions.map((x) => (x.id === id ? { ...x, level } : x)) })); };
  const toggle = (id: string) => { setSaved(null); setDraft((d) => ({ ...d, guardrails: d.guardrails.map((g) => (g.id === id ? { ...g, on: !g.on } : g)) })); };

  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-agd-h">
        <button type="button" className="adm-back" onClick={onBack}><Glyph.chevronRight className="adm-back-ico" />AI agents</button>
        <header className="mr-head">
          <div><h1 id="adm-agd-h">{draft.name}</h1><p>{draft.does}</p></div>
          <label className="adm-switch"><input type="checkbox" checked={draft.active} onChange={() => { setSaved(null); setDraft((d) => ({ ...d, active: !d.active })); }} /><span aria-hidden />{draft.active ? 'Running' : 'Paused'}</label>
        </header>
        <dl className="mr-metrics">
          <div><dt>Actions this week</dt><dd>{draft.actions7d.toLocaleString()}</dd></div>
          <div><dt>Asked a person</dt><dd>{draft.asked7d}</dd></div>
          <div><dt>Undone</dt><dd>{draft.undone7d}</dd></div>
        </dl>

        <h2 className="adm-h2">What it can do</h2>
        <ul className="mr-list adm-acts">
          {draft.actions.map((x) => (
            <li key={x.id}>
              <span className="mr-row-main"><span className="mr-row-title">{x.label}{x.risk === 'high' && <span className="adm-risk">High risk</span>}</span><span className="mr-row-meta">{x.stat}</span></span>
              <Levels value={x.level} label={`Autonomy for ${x.label}`} locked={x.risk === 'high'} onChange={(l) => setLevel(x.id, l)} />
            </li>
          ))}
        </ul>

        <h2 className="adm-h2">Guardrails</h2>
        <ul className="mr-list adm-acts">
          {draft.guardrails.map((g) => (
            <li key={g.id}>
              <span className="mr-row-title">{g.label}</span>
              <label className="adm-switch"><input type="checkbox" checked={g.on} onChange={() => toggle(g.id)} aria-label={g.label} /><span aria-hidden />{g.on ? 'On' : 'Off'}</label>
            </li>
          ))}
        </ul>

        <h2 className="adm-h2">Recent runs</h2>
        <ul className="mr-list adm-runs">
          {draft.runs.map((r) => <li key={r.at + r.text}><span className="adm-when">{r.at}</span><span>{r.text}</span><span className="adm-result">{r.result}</span></li>)}
        </ul>

        {saved && <p className="adm-saved" role="status"><Glyph.check />{saved}</p>}
      </section>

      {changes.length > 0 && (
        <div className="adm-savebar" role="region" aria-label="Unsaved changes">
          <div>
            <b>{changes.length} {changes.length === 1 ? 'change' : 'changes'} to review</b>
            {changes.map((c) => <p key={c.text}>{c.text}{c.note && <em>{c.note}</em>}</p>)}
          </div>
          <div className="adm-savebar-acts">
            <button type="button" className="ah-secondary" onClick={() => setDraft(agent)}>Discard</button>
            <button type="button" className="ah-primary" onClick={() => { onSave(draft, changes.map((c) => c.text)); setSaved('Saved and logged. You can undo it from the Audit log.'); }}>Save changes</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= Rules: describe, preview, approve ================= */

type Draft = { kind: 'assign'; cat: string; office: string; team: string } | { kind: 'approve'; limit: number };

function parseRule(q: string): Draft {
  if (/approv/i.test(q) && /software|app|licen/i.test(q)) {
    const m = q.match(/£\s?(\d+)/);
    const n = m ? Number(m[1]) : 50;
    return { kind: 'approve', limit: LIMITS.includes(n) ? n : 50 };
  }
  const cat = /vpn|remote/i.test(q) ? CATS[0]! : /wi-?fi|wifi/i.test(q) ? CATS[1]! : /access|licen|app/i.test(q) ? CATS[2]! : /laptop|device|printer|hardware/i.test(q) ? CATS[3]! : /email|outlook|mail/i.test(q) ? CATS[4]! : CATS[0]!;
  const office = OFFICES.find((o) => new RegExp(o, 'i').test(q)) ?? 'Any office';
  const team = /rahul|network/i.test(q) ? 'Network support' : /access|identity|leah/i.test(q) ? 'Access and identity' : /endpoint|device|laptop/i.test(q) ? 'Endpoints' : /application|app team/i.test(q) ? 'Applications' : /service desk|l1/i.test(q) ? 'Service desk L1' : 'Network support';
  return { kind: 'assign', cat, office, team };
}

function sentence(d: Draft) {
  return d.kind === 'approve'
    ? `When someone requests software from the approved list that costs under £${d.limit} a month, approve it automatically and tell their manager.`
    : `When a ${d.cat === 'Any topic' ? '' : `${d.cat} `}request comes from ${d.office === 'Any office' ? 'any office' : d.office}, assign it to ${d.team}.`.replace('When a request', 'When any request');
}

function impact(d: Draft) {
  if (d.kind === 'approve') {
    const n = d.limit === 25 ? 34 : d.limit === 50 ? 61 : 83;
    const ex = SOFTWARE.filter((s) => (s.cost ?? 0) < d.limit).slice(0, 3);
    return {
      line: <><b>{n} requests</b> in the last 30 days would have been approved straight away, instead of waiting <b>1.4 days</b> on average for a manager.</>,
      risk: d.limit === 100 ? '1 of these was declined by a manager (Adobe Creative Cloud). It would have been approved.' : 'None of these were declined by a manager in the last 6 months.',
      ex: ex.map((s) => ({ id: s.id, who: s.who, title: `${s.title} · £${s.cost}/month`, before: s.team, after: 'Approved straight away' })),
      conflict: 'Replaces “ask their manager to approve” for these requests only. Anything over the limit, or not on the approved list, still goes to the manager.',
      code: `request.type = "software" AND app.approved_list = true AND app.monthly_cost < ${d.limit}\n→ approve(); notify(requester.manager)`,
    };
  }
  const pool = SAMPLES.filter((s) => (d.cat === 'Any topic' || s.cat === d.cat) && (d.office === 'Any office' || s.office === d.office));
  const base = d.cat === 'Any topic' ? 214 : d.cat === CATS[0] ? 120 : d.cat === CATS[1] ? 64 : d.cat === CATS[2] ? 88 : 40;
  const share = d.office === 'Any office' ? 1 : d.office === 'Manchester' ? 0.35 : d.office === 'London' ? 0.45 : 0.2;
  const n = Math.max(pool.length, Math.round(base * share));
  const moved = pool.filter((s) => s.team !== d.team).length ? Math.round(n * 0.74) : 0;
  return {
    line: <><b>{n} requests</b> last week would have matched. {moved ? <><b>{moved}</b> would have gone straight to {d.team} instead of Service desk L1, which re-assigned them by hand after <b>52 minutes</b> on average.</> : <>They already go to {d.team}, so nothing would change.</>}</>,
    risk: d.team === 'Network support' ? 'Network support has 12 open requests and capacity for about 30 more a week.' : `${d.team} would get about ${moved} more requests a week.`,
    ex: pool.slice(0, 3).map((s) => ({ id: s.id, who: s.who, title: s.title, before: s.team, after: d.team })),
    conflict: d.cat === CATS[0] || d.cat === CATS[1] ? `Overlaps with “VPN or Wi-Fi to Service desk L1”. This rule is more specific, so it runs first${d.office === 'Any office' ? '' : ` for ${d.office}`}. ${d.office === 'Any office' ? '' : 'Other offices keep the current rule.'}` : null,
    code: `request.category = "${d.cat}"${d.office === 'Any office' ? '' : ` AND requester.office = "${d.office}"`}\n→ assignment_group = "${d.team}"`,
  };
}

function RulesPage({ rules, ask, onCreate }: { rules: Rule[]; ask: { q: string; n: number } | null; onCreate: (r: Rule) => void }) {
  const [q, setQ] = useState(ask?.q ?? '');
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'draft' | 'saved'>('idle');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [rollout, setRollout] = useState<'pilot' | 'all'>('pilot');
  const [adv, setAdv] = useState(false);
  const [savedAs, setSavedAs] = useState<Rule | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const input = useRef<HTMLTextAreaElement>(null);
  const describe = (text: string) => {
    const t = text.trim(); if (!t) { input.current?.focus(); return; }
    setPhase('thinking'); setAdv(false); setSavedAs(null);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setDraft(parseRule(t)); setPhase('draft'); }, 1100);
  };
  useEffect(() => { if (ask) { setQ(ask.q); if (ask.q) describe(ask.q); else { setPhase('idle'); requestAnimationFrame(() => input.current?.focus()); } } }, [ask?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const imp = draft ? impact(draft) : null;
  const save = (state: Rule['state']) => {
    if (!draft) return;
    const r: Rule = { id: `r-${Date.now()}`, kind: draft.kind === 'approve' ? 'Approval' : 'Assignment', text: sentence(draft), state, hits: state === 'pilot' ? 'Pilot: 0 of next 20' : state === 'draft' ? 'Not running' : 'Just turned on', by: ADMIN.name };
    onCreate(r); setSavedAs(r); setPhase('saved'); setQ('');
  };
  const sel = (label: string, value: string, opts: string[], on: (v: string) => void) => (
    <label className="adm-tok"><span className="ah-sr">{label}</span><select value={value} onChange={(e) => on(e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></label>
  );

  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-rules-h">
        <header className="mr-head"><div><h1 id="adm-rules-h">Rules & workflows</h1></div></header>

        <form className="adm-describe" onSubmit={(e) => { e.preventDefault(); describe(q); }}>
          <label htmlFor="adm-rule-in" className="adm-describe-l">Describe a rule</label>
          <div className="ah-ask adm-describe-box">
            <textarea id="adm-rule-in" ref={input} rows={1} value={q} placeholder="e.g. Route all VPN issues from Manchester to Rahul’s team"
              onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); describe(q); } }} />
            <div className="ah-ask-tools"><button type="submit" className="ah-send" aria-label="Draft rule"><Glyph.send /></button></div>
          </div>
        </form>

        {phase === 'thinking' && <div className="adm-card"><ThinkingIndicator words={['Reading your rule', 'Checking last week’s requests', 'Looking for overlaps']} /></div>}

        {phase === 'draft' && draft && imp && (
          <div className="adm-card adm-draft" aria-live="polite">
            <p className="adm-draft-h"><AssistSparkle className="adm-spark" />Draft rule · change any part</p>
            <p className="adm-sentence">
              {draft.kind === 'approve' ? (
                <>When someone requests software from the approved list that costs under {sel('Monthly limit', `£${draft.limit}`, LIMITS.map((l) => `£${l}`), (v) => setDraft({ kind: 'approve', limit: Number(v.slice(1)) }))} a month, approve it automatically and tell their manager.</>
              ) : (
                <>When a {sel('Topic', draft.cat, CATS, (v) => setDraft({ ...draft, cat: v }))} request comes from {sel('Office', draft.office, OFFICES, (v) => setDraft({ ...draft, office: v }))}, assign it to {sel('Team', draft.team, TEAMS, (v) => setDraft({ ...draft, team: v }))}.</>
              )}
            </p>

            <h3 className="adm-h3">If this had been on last week</h3>
            <p className="adm-imp">{imp.line}</p>
            {imp.ex.length > 0 && (
              <ul className="adm-ex">
                {imp.ex.map((x) => (
                  <li key={x.id}><span className="mr-row-main"><span className="mr-row-title">{x.title}</span><span className="mr-row-meta">{x.id} · {x.who}</span></span><span className="adm-move"><s>{x.before}</s><Glyph.chevronRight /><b>{x.after}</b></span></li>
                ))}
              </ul>
            )}
            <p className="adm-note">{imp.risk}</p>
            {imp.conflict && <p className="adm-note" data-tone="warn"><Glyph.alert />{imp.conflict}</p>}

            <fieldset className="adm-rollout">
              <legend>How to turn it on</legend>
              <label><input type="radio" name="rollout" checked={rollout === 'pilot'} onChange={() => setRollout('pilot')} /><span><b>Try it on the next 20 requests</b><em>Recommended. You’ll get a summary before it goes to everyone.</em></span></label>
              <label><input type="radio" name="rollout" checked={rollout === 'all'} onChange={() => setRollout('all')} /><span><b>Turn on for everyone</b><em>Applies to new requests from now on.</em></span></label>
            </fieldset>

            <button type="button" className="adm-adv" aria-expanded={adv} onClick={() => setAdv((a) => !a)}><Glyph.chevronDown />Advanced</button>
            {adv && <div className="adm-advbox"><pre>{imp.code}</pre><p>Applies to new requests only · Runs before other assignment rules · Owner: {ADMIN.name}</p></div>}

            <div className="ah-actions">
              <button type="button" className="ah-primary" onClick={() => save(rollout === 'pilot' ? 'pilot' : 'on')}>{rollout === 'pilot' ? 'Start pilot' : 'Turn on rule'}</button>
              <button type="button" className="ah-secondary" onClick={() => save('draft')}>Save as draft</button>
              <button type="button" className="ah-secondary" onClick={() => { setPhase('idle'); setDraft(null); }}>Discard</button>
            </div>
          </div>
        )}

        {phase === 'saved' && savedAs && (
          <p className="adm-saved" role="status"><Glyph.check />{savedAs.state === 'pilot' ? 'Pilot started. It runs on the next 20 matching requests, then I’ll send you a summary.' : savedAs.state === 'draft' ? 'Saved as a draft. It isn’t running yet.' : 'Rule is on. It’s logged, and you can undo it from the Audit log.'}</p>
        )}

        <h2 className="adm-h2">Your rules <span>{rules.length}</span></h2>
        <ul className="mr-list">
          {rules.map((r) => (
            <li key={r.id} className="adm-rule" data-new={r.id === savedAs?.id || undefined}>
              <span className="mr-row-main"><span className="mr-row-title">{r.text}</span><span className="mr-row-meta">{r.kind} · {r.hits} · by {r.by}</span></span>
              <span className="mr-status" data-status={r.state === 'on' ? 'in_progress' : r.state === 'pilot' ? 'attention' : 'completed'}>{r.state === 'on' ? 'On' : r.state === 'pilot' ? 'Pilot' : r.state === 'draft' ? 'Draft' : 'Off'}</span>
            </li>
          ))}
        </ul>
        <p className="mr-sim">Sample data. Impact is worked out from the last 7 or 30 days of requests.</p>
      </section>
    </div>
  );
}

/* ================= Audit log ================= */

function AuditPage({ entries, onUndo }: { entries: AuditEntry[]; onUndo: (id: string) => void }) {
  const [tab, setTab] = useState<'all' | 'people' | 'ai'>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const list = entries.filter((e) => (tab === 'all' || (tab === 'ai' ? e.ai : !e.ai)) && (!q.trim() || `${e.what} ${e.who} ${e.area} ${e.why}`.toLowerCase().includes(q.trim().toLowerCase())));
  const days = ['Today', 'Yesterday'] as const;
  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-audit-h">
        <header className="mr-head"><div><h1 id="adm-audit-h">Audit log</h1></div></header>
        <div className="mr-filters" role="tablist" aria-label="Who made the change">
          {([['all', 'Everything', entries.length], ['people', 'People', entries.filter((e) => !e.ai).length], ['ai', 'Illuminaite', entries.filter((e) => e.ai).length]] as const).map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className="mr-filter" onClick={() => setTab(id)}>{label}<span className="mr-filter-n">{n}</span></button>
          ))}
        </div>
        <div className="qp-tools">
          <label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Search the audit log</span><input type="search" value={q} placeholder="Search changes, people or areas" onChange={(e) => setQ(e.target.value)} /></label>
          <span className="qp-count">{list.length} {list.length === 1 ? 'change' : 'changes'}</span>
        </div>
        {days.map((d) => { const rows = list.filter((e) => e.day === d); return rows.length ? (
          <div key={d}>
            <h2 className="adm-day">{d}</h2>
            <ul className="mr-list">
              {rows.map((e) => (
                <li key={e.id} className="adm-log" data-undone={e.undo === 'done' || undefined}>
                  <button type="button" className="adm-log-btn" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                    <span className="adm-when">{e.at}</span>
                    <span className="mr-row-main"><span className="mr-row-title">{e.ai && <AssistSparkle className="adm-spark" />}{e.what}</span><span className="mr-row-meta">{e.who} · {e.area}</span></span>
                  </button>
                  {e.undo === 'yes' ? <button type="button" className="adm-undo" onClick={() => onUndo(e.id)}>Undo</button> : e.undo === 'done' ? <span className="adm-undone">Undone</span> : <span />}
                  {open === e.id && <p className="adm-why"><b>Why:</b> {e.why}</p>}
                </li>
              ))}
            </ul>
          </div>
        ) : null; })}
        {list.length === 0 && <p className="mr-empty">No changes match that search.</p>}
        <p className="mr-sim">Sample data. Every change by a person or by Illuminaite is kept for 7 years.</p>
      </section>
    </div>
  );
}

/* ================= New incident: the form fills itself ================= */

const EXAMPLE = 'Aisha in Manchester can’t connect to VPN since this morning';
type Field = { id: string; label: string; value: string; why: string; options?: string[] };

function fill(text: string): { fields: Field[]; dup: boolean } {
  const vpn = /vpn|remote|sign.?in/i.test(text);
  const who = /aisha/i.test(text) ? 'Aisha Khan · Fundraising, Manchester' : /ben/i.test(text) ? 'Ben Hughes · Finance, Manchester' : 'Daniel Price · IT Operations';
  return {
    dup: vpn,
    fields: [
      { id: 'caller', label: 'Caller', value: who, why: who.startsWith('Daniel') ? 'No name in the description, so it’s you. Change it if you’re logging this for someone.' : 'Named in your description and matched in the directory.' },
      { id: 'summary', label: 'Summary', value: vpn ? 'VPN not connecting since this morning' : text.length > 60 ? `${text.slice(0, 58).trim()}…` : text, why: 'Shortened from your description.' },
      { id: 'service', label: 'Service', value: vpn ? 'Remote access (VPN)' : 'IT support', options: ['Remote access (VPN)', 'Wi-Fi', 'Email', 'IT support'], why: vpn ? 'VPN mentioned. The laptop BW-LT-0419 connects through gateway vpn-man-1.' : 'No specific service mentioned.' },
      { id: 'priority', label: 'Priority', value: vpn ? 'P2' : 'P3', options: ['P1', 'P2', 'P3', 'P4'], why: vpn ? '14 similar reports in the last hour, all on vpn-man-1. Below the 100-person P1 line.' : 'One person affected, work can continue.' },
      { id: 'team', label: 'Assigned team', value: vpn ? 'Network support' : 'Service desk L1', options: TEAMS, why: vpn ? 'Network support owns the VPN gateways, and Rahul Sharma is already on MI-0042.' : 'Default team for general issues.' },
    ],
  };
}

function NewIncident({ initial, onCreated }: { initial: string; onCreated: (id: string, linked: boolean) => void }) {
  const [text, setText] = useState(initial || EXAMPLE);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'filled' | 'created'>('idle');
  const [fields, setFields] = useState<Field[]>([]);
  const [dup, setDup] = useState(false);
  const [dupChoice, setDupChoice] = useState<'ask' | 'separate'>('ask');
  const [more, setMore] = useState(false);
  const [result, setResult] = useState<{ id: string; linked: boolean } | null>(null);
  const t = useRef<number | undefined>(undefined);
  const go = () => {
    if (!text.trim()) return;
    setPhase('thinking'); setDupChoice('ask');
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => { const f = fill(text); setFields(f.fields); setDup(f.dup); setPhase('filled'); }, 1200);
  };
  useEffect(() => { if (initial) go(); return () => window.clearTimeout(t.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const create = (linked: boolean) => { const id = linked ? 'MI-0042' : 'INC-3107'; setResult({ id, linked }); setPhase('created'); onCreated(id, linked); };
  const set = (id: string, value: string) => setFields((fs) => fs.map((f) => (f.id === id ? { ...f, value, why: 'Changed by you.' } : f)));

  return (
    <div className="mr adm adm-inc">
      <section className="mr-main" aria-labelledby="adm-inc-h">
        <header className="mr-head"><div><h1 id="adm-inc-h">New incident</h1></div></header>
        {phase === 'created' && result ? (
          <div className="adm-card">
            <p className="ah-done"><span className="ah-done-mark"><Glyph.check /></span>{result.linked ? 'Linked to MI-0042. Aisha will get its updates automatically.' : `${result.id} created and assigned to ${fields.find((f) => f.id === 'team')?.value}.`}</p>
            <div className="ah-actions"><button type="button" className="ah-secondary" onClick={() => { setText(''); setPhase('idle'); setResult(null); }}>Log another</button></div>
          </div>
        ) : (
          <>
            <form className="adm-describe" onSubmit={(e) => { e.preventDefault(); go(); }}>
              <label htmlFor="adm-inc-in" className="adm-describe-l">What’s happening?</label>
              <div className="ah-ask adm-describe-box">
                <textarea id="adm-inc-in" rows={2} value={text} placeholder="Describe it in a sentence. Who, what and since when." onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } }} />
                <div className="ah-ask-tools"><button type="submit" className="ah-send" aria-label="Fill in the incident"><Glyph.send /></button></div>
              </div>
            </form>
            {phase === 'idle' && <p className="adm-note">Illuminaite fills in the caller, service, priority and team from your description, and explains each choice.</p>}
            {phase === 'thinking' && <div className="adm-card"><ThinkingIndicator words={['Finding the caller', 'Matching the service', 'Checking for duplicates']} /></div>}
            {phase === 'filled' && (
              <>
                {dup && dupChoice === 'ask' && (
                  <div className="adm-dup" role="alert">
                    <Glyph.alert />
                    <div><b>This looks like MI-0042: VPN sign-ins failing</b><p>14 people since 07:42, same gateway. Link this report to it instead of opening a new incident?</p>
                      <div className="ah-actions"><button type="button" className="ah-primary" onClick={() => create(true)}>Link to MI-0042</button><button type="button" className="ah-secondary" onClick={() => setDupChoice('separate')}>Create separately</button></div>
                    </div>
                  </div>
                )}
                <div className="adm-card adm-fields">
                  <p className="adm-draft-h"><AssistSparkle className="adm-spark" />Filled in by Illuminaite · check and change anything</p>
                  {fields.map((f) => (
                    <div key={f.id} className="adm-field">
                      <label htmlFor={`f-${f.id}`}>{f.label}</label>
                      {f.options ? <select id={`f-${f.id}`} value={f.value} onChange={(e) => set(f.id, e.target.value)}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                        : <input id={`f-${f.id}`} value={f.value} onChange={(e) => set(f.id, e.target.value)} />}
                      <p className="adm-fwhy">{f.why}</p>
                    </div>
                  ))}
                  <button type="button" className="adm-adv" aria-expanded={more} onClick={() => setMore((m) => !m)}><Glyph.chevronDown />More details</button>
                  {more && (
                    <div className="adm-more">
                      {[['Configuration item', 'BW-LT-0419 (laptop), vpn-man-1'], ['Impact', 'Medium: one team, work slowed'], ['Urgency', 'High'], ['Channel', 'Logged by IT'], ['Category', 'Network › Remote access']].map(([k, v]) => (
                        <div key={k} className="adm-field"><label>{k}</label><input defaultValue={v} /></div>
                      ))}
                      <p className="adm-fwhy">Number, opened by and reopen count are set by the system.</p>
                    </div>
                  )}
                  <div className="ah-actions"><button type="button" className="ah-primary" onClick={() => create(false)}>Create incident</button></div>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/* ================= Placeholder pages ================= */

function SimplePage({ title, metrics, rows, action, search }: { title: string; metrics: [string, string][]; rows: { title: string; meta: string; flag?: boolean }[]; action: string; search?: string }) {
  const [q, setQ] = useState('');
  const list = rows.filter((r) => !q.trim() || `${r.title} ${r.meta}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-sp-h">
        <header className="mr-head"><div><h1 id="adm-sp-h">{title}</h1></div><button type="button" className="ah-secondary mr-new"><Glyph.plus />{action}</button></header>
        <dl className="mr-metrics">{metrics.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {search && <div className="qp-tools"><label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">{search}</span><input type="search" value={q} placeholder={search} onChange={(e) => setQ(e.target.value)} /></label></div>}
        <ul className="mr-list adm-simple">
          {list.map((r) => (
            <li key={r.title}><span className="mr-row-main"><span className="mr-row-title">{r.title}</span><span className="mr-row-meta" data-flag={r.flag || undefined}>{r.meta}</span></span><Glyph.chevronRight className="mr-row-chev" /></li>
          ))}
        </ul>
        <p className="mr-sim">Sample data. The full page is next in the build plan.</p>
      </section>
    </div>
  );
}

function IntegrationsPage({ okta, onRetry }: { okta: Attn; onRetry: () => void }) {
  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-int-h">
        <header className="mr-head"><div><h1 id="adm-int-h">Integrations</h1></div><button type="button" className="ah-secondary mr-new"><Glyph.plus />Connect an app</button></header>
        <ul className="mr-list adm-simple">
          {INTEGRATIONS.map((i) => {
            const failed = i.id === 'okta' && okta !== 'done';
            return (
              <li key={i.id}>
                <span className="mr-row-main"><span className="mr-row-title">{i.name}</span><span className="mr-row-meta">{i.what} · {i.id === 'okta' && okta === 'done' ? 'Synced just now · 4 accounts created' : i.note}</span></span>
                {failed
                  ? <button type="button" className="ah-primary adm-sm" disabled={okta === 'busy'} onClick={onRetry}>{okta === 'busy' ? 'Syncing…' : 'Retry sync'}</button>
                  : <span className="mr-status" data-status="in_progress">Healthy</span>}
              </li>
            );
          })}
        </ul>
        <p className="mr-sim">Sample data.</p>
      </section>
    </div>
  );
}

function SettingsPage({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  const t = q.trim().toLowerCase();
  const list = SETTINGS.map((s) => ({ ...s, items: s.items.filter((i) => !t || `${s.title} ${i}`.toLowerCase().includes(t)) })).filter((s) => s.items.length);
  return (
    <div className="mr adm">
      <section className="mr-main" aria-labelledby="adm-set-h">
        <header className="mr-head"><div><h1 id="adm-set-h">Settings</h1></div></header>
        <div className="qp-tools"><label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Jump to a setting</span><input type="search" value={q} placeholder="Jump to a setting, e.g. API keys" onChange={(e) => setQ(e.target.value)} /></label></div>
        {list.map((s) => (
          <div key={s.id} className="adm-set">
            <h2 className="adm-day">{s.title}</h2>
            <ul className="mr-list adm-simple">{s.items.map((i) => <li key={i}><span className="mr-row-title">{i}</span><Glyph.chevronRight className="mr-row-chev" /></li>)}</ul>
          </div>
        ))}
        {list.length === 0 && <p className="mr-empty">No setting matches “{q}”. Try asking Illuminaite instead.</p>}
      </section>
    </div>
  );
}

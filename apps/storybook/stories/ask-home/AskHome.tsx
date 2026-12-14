import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AskSidebar, type NavGroup, type NavLink, type Recent } from './AskSidebar';
import { Glyph, LineIcon, type DuoIconName } from './icons';
import logo from './assets/logo-light.png';
import logoDark from './assets/logo-dark.png';
import { VpnJourney } from './VpnJourney';
import { playbookFor, type Playbook } from './playbooks';
import { Workbench, type Tab as WbTab } from './Workbench';
import { ChangesPage, InfraExplorer } from './Cmdb';
import { EscalationsPage, QueueItemPage, QueuePage } from './QueuePages';
import { ESCALATIONS, QUEUE, TEAM_ITEMS, type Escalation, type QItem } from './queue-data';
import { AgentHome } from './AgentHome';
import { HomeHero } from './HomeHero';
import { WelcomeLoader } from './WelcomeLoader';
import { AGENT } from './workbench-data';
import { MyRequests } from './MyRequests';
import { HomeStatus } from './HomeStatus';
import { ApprovalsPage, UpdatesPage, RecentPage, KnowledgePage } from './EmployeePages';
import { APPROVALS, UPDATES, ARTICLES, type Approval, type Update } from './employee-data';
import { REQUESTS, type Req } from './requests';
import { GlobalAssist, type AssistContext } from './GlobalAssist';
import { KnownIssue, KnownIssueBanner, MajorIncident, MI_INITIAL, miKnown, miStage, miStatus, useMiTicker, type MiState } from './MajorIncident';
import { Glyph as G } from './icons';
import { AdminConsole, ADMIN_CONVOS, ADMIN_LINKS, type AdminCmd } from './Admin';
import { ADMIN } from './admin-data';
import './ask-home.css';
import './vpn-journey.css';

/*
 * Concept: the ask-first home for employees.
 * One question, one input. The layer reads intent as you type, then answers with
 * the same loop as the rest of the product: check, propose, approve, done.
 *
 * Pieces meant to become components: AskSidebar, AskComposer, IntentHint,
 * StarterCard, RunCard (check list + proposal + approval).
 */

type Convo = Recent & { ask: string };
const SEED_CONVOS: Convo[] = [
  { id: 'c-vpn', title: 'VPN won’t connect', ask: 'My VPN connects but I can’t reach the intranet or shared drives.' },
  { id: 'c-slow', title: 'Laptop running slow', ask: 'My laptop has been really slow since yesterday.' },
  { id: 'c-acrobat', title: 'Access to Adobe Acrobat', ask: 'I need access to Adobe Acrobat.' },
  { id: 'c-email', title: 'Set up work email on my new phone', ask: 'How do I set up work email on my new phone?' },
  { id: 'c-printer', title: 'Office printer not printing', ask: 'The office printer is not printing my documents.' },
  { id: 'c-teams', title: 'Teams calls dropping in Manchester', ask: 'Teams calls keep dropping in the Manchester office.' },
  { id: 'c-mfa', title: 'New phone for MFA', ask: 'I got a new phone and need to move my MFA app.' },
  { id: 'c-sf', title: 'Salesforce access for Tom Reid', ask: 'Tom Reid in my team needs Salesforce access.' },
  { id: 'c-desk', title: 'Book a desk in London', ask: 'How do I book a desk in the London office?' },
  { id: 'c-pw', title: 'Password expiry warning', ask: 'I keep getting a password expiry warning.' },
];
/** Rahul's conversations open the place where that work lives. */
type AgentGo = 'mi' | 'case' | WbTab | 'home' | 'changes' | 'infra';
const AGENT_CONVOS: (Recent & { go: AgentGo })[] = [
  { id: 'a-mi', title: 'MI-0042 VPN outage', go: 'mi' },
  { id: 'a-aisha', title: 'Why is Aisha’s VPN failing?', go: 'case' },
  { id: 'a-policy', title: 'Compare gateway policy v13 and v14', go: 'policy' },
  { id: 'a-trace', title: 'Sign-in trace for aisha.khan', go: 'trace' },
  { id: 'a-reports', title: 'Related VPN reports today', go: 'reports' },
  { id: 'a-4471', title: 'Impact of Change 4471', go: 'changes' },
  { id: 'a-ca2', title: 'Device CA 2 rollout for Fundraising', go: 'case' },
  { id: 'a-lon2', title: 'What depends on vpn-lon-2?', go: 'infra' },
  { id: 'a-wifi', title: 'Wi-Fi drops in the Manchester office', go: 'home' },
  { id: 'a-weekly', title: 'Weekly network health summary', go: 'home' },
];

export const LINKS: NavLink[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'requests', label: 'My requests', icon: 'requests', badge: 2 },
  { id: 'approvals', label: 'Approvals', icon: 'approvals', badge: 1, badgeTone: 'attention' },
  { id: 'updates', label: 'Updates', icon: 'inbox', badge: 12 },
  { id: 'recent', label: 'Recently viewed', icon: 'recent' },
  { id: 'knowledge', label: 'Knowledge', icon: 'knowledge' },
];

export const GROUPS: NavGroup[] = [
  {
    id: 'services', label: 'Services', icon: 'folder', iconClosed: 'folderOutline', addLabel: 'Suggest a service',
    items: [
      { id: 's-it', label: 'IT support' },
      { id: 's-access', label: 'Access and apps' },
      { id: 's-devices', label: 'Devices' },
      { id: 's-people', label: 'People and HR' },
      { id: 's-workplace', label: 'Workplace' },
    ],
  },
  {
    id: 'saved', label: 'Saved', icon: 'folder', iconClosed: 'folderOutline', addLabel: 'Save a request',
    items: [
      { id: 'sv-1', label: 'New starter checklist' },
      { id: 'sv-2', label: 'Travel laptop loan' },
    ],
  },
];

type Intent = { key: 'vpn' | 'access' | 'device' | 'general'; label: string; hint: string };

const INTENTS: { re: RegExp; intent: Intent }[] = [
  { re: /vpn|wi-?fi|wifi|internet|network|connect/i, intent: { key: 'vpn', label: 'Network', hint: 'Sounds like a connection issue. I’ll check your VPN and device first.' } },
  { re: /access|licen[cs]e|permission|login|log in|sign in|account|password/i, intent: { key: 'access', label: 'Access', hint: 'Sounds like an access request. I’ll check who needs to approve it.' } },
  { re: /laptop|computer|\bpc\b|battery|slow|freez|crash|keyboard|trackpad/i, intent: { key: 'device', label: 'Device', hint: 'Sounds like a device issue. I’ll run a health check on your laptop.' } },
];

export function readIntent(text: string): Intent | null {
  if (text.trim().length < 4) return null;
  return INTENTS.find((i) => i.re.test(text))?.intent ?? { key: 'general', label: 'General', hint: 'I’ll work out the right team and draft the request for you.' };
}

/* Agent persona (Network support) navigation. */
export const AGENT_LINKS: NavLink[] = [
  { id: 'workbench', label: 'Home', icon: 'home' },
  { id: 'queue', label: 'My queue', icon: 'requests', badge: 12, badgeTone: 'attention' },
  { id: 'escalations', label: 'Escalations', icon: 'bolt', badge: 2, badgeTone: 'attention' },
  { id: 'infra', label: 'Infrastructure', icon: 'infra' },
  { id: 'assigned', label: 'Assigned to me', icon: 'person', badge: 4, badgeTone: 'attention' },
  { id: 'all', label: 'All requests', icon: 'inbox' },
  { id: 'knowledge', label: 'Knowledge', icon: 'knowledge' },
  { id: 'investigations', label: 'Investigations', icon: 'investigate' },
  { id: 'changes', label: 'Change events', icon: 'change' },
  { id: 'reports', label: 'Reports', icon: 'chart' },
  { id: 'automation', label: 'Automation', icon: 'automation' },
];
export const AGENT_GROUPS: NavGroup[] = [
  {
    id: 'teams', label: 'Teams', icon: 'team', addLabel: 'Join a team',
    items: [
      { id: 't-network', label: 'Network' },
      { id: 't-access', label: 'Access and identity' },
      { id: 't-endpoints', label: 'Endpoints' },
      { id: 't-apps', label: 'Applications' },
    ],
  },
];
type Persona = 'employee' | 'agent' | 'admin';

const STARTERS: { id: Intent['key'] | 'other'; icon: DuoIconName; title: string; sub: string; prompt: string }[] = [
  { id: 'vpn', icon: 'wifi', title: 'VPN issue', sub: 'Connection or access', prompt: 'My company VPN isn’t connecting. It keeps showing authentication failed.' },
  { id: 'access', icon: 'services', title: 'Request access', sub: 'Apps and permissions', prompt: 'I need access to ' },
  { id: 'device', icon: 'laptop', title: 'Device support', sub: 'Laptop or hardware', prompt: 'My laptop is really slow and keeps freezing.' },
  { id: 'other', icon: 'plusTile', title: 'Something else', sub: 'Describe your request', prompt: '' },
];

export interface AskHomeProps {
  name?: string;
  initials?: string;
  collapsed?: boolean;
  initialAsk?: string;
  /** Which page to open on. */
  initialView?: 'home' | 'requests';
  /** Whose experience to show: the employee (Aisha) or the network support engineer (Rahul). */
  initialPersona?: Persona;
  /** Agent persona: open straight into the R-2041 investigation. */
  initialCase?: boolean;
  /** Agent persona: open straight into the possible major incident (MI-0042). */
  initialIncident?: boolean;
  /** Rahul's starting page: 'workbench' (home), 'queue' or 'escalations'. */
  initialAgentPage?: string;
  /** Daniel's (platform admin) starting page: 'overview', 'agents', 'rules', 'audit', 'incident'… */
  initialAdminPage?: string;
  /** Open a request's detail panel on load (My requests). */
  initialRequest?: string;
  mode?: 'light' | 'dark';
  /** Show the short welcome loader before the home (on load and when switching person). */
  welcome?: boolean;
}

export function AskHome({ name = 'Aisha Khan', initials = 'AK', collapsed: collapsedArg = false, initialAsk, initialView = 'home', initialRequest, mode: modeArg = 'light', initialPersona = 'employee', initialCase = false, initialIncident = false, initialAgentPage = 'workbench', initialAdminPage = 'overview', welcome: welcomeArg = true }: AskHomeProps) {
  const [welcoming, setWelcoming] = useState(welcomeArg && !initialCase && !initialIncident && initialView === 'home' && !initialAsk && initialAgentPage === 'workbench' && initialAdminPage === 'overview');
  useEffect(() => { if (!welcoming) return; const t = window.setTimeout(() => setWelcoming(false), 1900); return () => window.clearTimeout(t); }, [welcoming]);
  const [caseOpen, setCaseOpen] = useState(initialCase);
  const [miOpen, setMiOpen] = useState(initialIncident);
  const [mi, setMi] = useState<MiState>(MI_INITIAL);
  useMiTicker(mi, setMi);
  /** An employee VPN ask during MI-0042 gets the known-issue answer instead of a new journey. */
  const [known, setKnown] = useState<string | null>(null);
  const [caseTab, setCaseTab] = useState<WbTab | undefined>(undefined);
  const [infraFocus, setInfraFocus] = useState<string | null>(null);
  const [queue, setQueue] = useState<QItem[]>(QUEUE);
  const [escal, setEscal] = useState<Escalation[]>(ESCALATIONS);
  const [openItem, setOpenItem] = useState<string | undefined>(undefined);
  const patchItem = (id: string, p: Partial<QItem>) => setQueue((qs) => qs.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const explore = (id?: string) => { setCaseOpen(false); setMiOpen(false); setInfraFocus(id ?? null); setActive('infra'); };
  const [persona, setPersona] = useState<Persona>(initialPersona);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!(e.target as Element).closest?.('.ah-persona-menu, .as-account')) setMenu(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [menu]);
  const [collapsed, setCollapsed] = useState(collapsedArg);
  const [active, setActive] = useState(initialPersona === 'admin' ? initialAdminPage : initialPersona === 'agent' ? initialAgentPage : initialView === 'requests' ? 'requests' : 'home');
  const [openReq, setOpenReq] = useState(initialRequest);
  const [requests, setRequests] = useState<Req[]>(REQUESTS);
  const patchRequest = (id: string, p: Partial<Req>) => setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const openCount = requests.filter((r) => r.status !== 'completed').length;
  const attnCount = requests.filter((r) => r.status === 'attention').length;
  const [approvals, setApprovals] = useState<Approval[]>(APPROVALS);
  const [updates, setUpdates] = useState<Update[]>(UPDATES);
  const [openArticle, setOpenArticle] = useState<string | undefined>();
  const apWaiting = approvals.filter((a) => a.state === 'waiting' && !a.mine).length;
  const upUnread = updates.filter((u) => u.unread).length;
  const links = LINKS.map((l) => (
    l.id === 'requests' ? { ...l, badge: openCount, badgeTone: attnCount ? ('attention' as const) : undefined }
    : l.id === 'approvals' ? { ...l, badge: apWaiting || undefined }
    : l.id === 'updates' ? { ...l, badge: upUnread || undefined }
    : l));
  const decide = (id: string, state: 'approved' | 'declined') => setApprovals((as) => as.map((a) => (a.id === id ? { ...a, state, decidedAt: 'Just now' } : a)));
  const r2041 = requests.find((r) => r.id === 'R-2041')!;
  const queueLive = queue.map((x) => (x.id === 'R-2041' && r2041.status === 'completed' ? { ...x, status: 'resolved' as const, statusText: 'Resolved', withWho: '—' } : x));
  const itemObj = openItem ? queueLive.find((x) => x.id === openItem) ?? TEAM_ITEMS.find((x) => x.id === openItem) : undefined;
  const openQueueItem = (i: { id: string; open: string }) => {
    if (i.open === 'case') { setCaseTab(undefined); setCaseOpen(true); }
    else if (i.open === 'mi') setMiOpen(true);
    else { setOpenItem(i.id); document.querySelector('.ah-main')?.scrollTo({ top: 0 }); }
  };
  const takeEscalation = (e: Escalation) => {
    setEscal((es) => es.map((x) => (x.id === e.id ? { ...x, bucket: 'you', to: 'You', state: 'Taken by you' } : x)));
    const t = TEAM_ITEMS.find((x) => x.id === e.ref);
    if (t && !queue.some((x) => x.id === t.id)) setQueue((qs) => [...qs, { ...t, withWho: 'You', latest: { at: 'Now', who: 'Rahul Sharma', text: 'Took this from the Network team escalations.' } }]);
  };
  const agentLinks = AGENT_LINKS.map((l) => (l.id === 'queue' ? { ...l, badge: queueLive.filter((x) => x.status !== 'resolved').length } : l.id === 'escalations' ? { ...l, badge: escal.filter((x) => x.bucket === 'you').length || undefined } : l));
  const openReqObj = openReq ? requests.find((r) => r.id === openReq) : undefined;
  type EmpView = 'home' | 'requests' | 'approvals' | 'updates' | 'recent' | 'knowledge';
  const EMP_VIEWS: EmpView[] = ['requests', 'approvals', 'updates', 'recent', 'knowledge'];
  const view: EmpView | 'workbench' | 'admin' = persona === 'admin' ? 'admin' : persona === 'agent' ? 'workbench' : (EMP_VIEWS as string[]).includes(active) ? (active as EmpView) : 'home';
  const articleObj = view === 'knowledge' && openArticle ? ARTICLES.find((a) => a.id === openArticle) : undefined;
  const switchPersona = (p: Persona, to?: string, req?: string) => { setOpenItem(undefined); setAdminCmd(null); setAdminActive(null); if (welcomeArg && !to) setWelcoming(true); setPersona(p); setCaseOpen(false); setMiOpen(false); setMenu(false); setJourney(null); setKnown(null); setActive(to ?? (p === 'agent' ? 'workbench' : p === 'admin' ? 'overview' : 'home')); setOpenReq(req); };
  const who = persona === 'admin' ? { name: ADMIN.name, initials: ADMIN.initials } : persona === 'agent' ? { name: AGENT.name, initials: AGENT.initials } : { name, initials };
  const navigate = (id: string) => { setOpenItem(undefined); setActive(id); setJourney(null); setKnown(null); setCaseOpen(false); setMiOpen(false); setOpenReq(undefined); setOpenArticle(undefined); };
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const intent = readIntent(q);

  const [mode, setMode] = useState(modeArg);
  useEffect(() => setCollapsed(collapsedArg), [collapsedArg]);
  useEffect(() => setMode(modeArg), [modeArg]);

  /** Every ask opens a conversation, driven by the playbook its intent maps to. */
  const [journey, setJourney] = useState<{ ask: string; pb: Playbook; n: number } | null>(null);
  /* Sidebar Recents: Aisha's Illuminaite conversations, newest first. Opening one replays it in the conversation view. */
  const [convos, setConvos] = useState<Convo[]>(SEED_CONVOS);
  const [activeConvo, setActiveConvo] = useState<string | null>(null);
  const [agentConvos, setAgentConvos] = useState(AGENT_CONVOS);
  const [agentActive, setAgentActive] = useState<string | null>(null);
  /* Daniel's conversations open the admin screen that does that work. */
  const [adminConvos, setAdminConvos] = useState(ADMIN_CONVOS);
  const [adminActive, setAdminActive] = useState<string | null>(null);
  const [adminCmd, setAdminCmd] = useState<AdminCmd | null>(null);
  const openAdminConvo = (id: string) => { const cv = adminConvos.find((x) => x.id === id); if (!cv) return; setAdminActive(id); setAdminCmd({ ...cv.cmd, n: Date.now() }); };
  const start = (text: string, convoId?: string) => {
    const t = text.trim();
    if (!t) return;
    if (persona === 'employee') {
      if (convoId) setActiveConvo(convoId);
      else {
        const k = readIntent(t)?.key ?? 'general';
        const pbTitle = playbookFor(k, t).title;
        const title = k === 'vpn' && miKnown(mi) ? 'VPN known issue' : k === 'general' || /the app/.test(pbTitle) ? (t.length > 42 ? `${t.slice(0, 40).trim()}…` : t) : pbTitle;
        const id = `c-${Date.now()}`;
        setConvos((cs) => [{ id, title, ask: t }, ...cs]);
        setActiveConvo(id);
      }
    }
    if (persona === 'employee' && readIntent(t)?.key === 'vpn' && miKnown(mi)) {
      setKnown(t); setJourney(null); setQ(''); setPicked(null);
      setMi((x) => ({ ...x, deflected: x.deflected + 1 }));
      return;
    }
    setKnown(null);
    setJourney({ ask: t, pb: playbookFor(readIntent(t)?.key ?? 'general', t), n: Date.now() });
    setQ(''); setPicked(null);
  };
  useEffect(() => { if (initialAsk) start(initialAsk); }, [initialAsk]);

  const CAT: Record<Playbook['key'], [string, Req['icon']]> = { vpn: ['Network', 'wifiLine'], device: ['Device', 'laptopLine'], access: ['Access', 'keyLine'], general: ['General', 'badgeLine'] };
  const recordOutcome = (pb: Playbook, ask: string, o: 'resolved' | 'handedoff', transcript: { from: 'you' | 'ai'; text: string }[] = []) => {
    const at = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const convo = transcript.map((m) => ({ ...m, at }));
    if (pb.key === 'vpn') {
      patchRequest('R-2041', o === 'resolved'
        ? { status: 'completed', statusText: 'Completed', latest: 'Fixed by refreshing your VPN session. You confirmed it works.', latestAt: 'Just now', progress: REQUESTS[0]!.progress.map((s) => ({ ...s, state: 'done' })), next: { text: 'Nothing else to do. Reopen it if the problem comes back.', cta: { kind: 'reopen', label: 'Reopen request' } } }
        : { latest: 'Sent to Network support with the full conversation and findings.', latestAt: 'Just now', opened: `Today, ${at}`, conversation: convo.length ? convo : REQUESTS[0]!.conversation.slice(0, 12), actions: REQUESTS[0]!.actions.slice(0, 4), progress: REQUESTS[0]!.progress, status: 'in_progress', statusText: 'With Network support', owner: 'Network support · Rahul Sharma' });
      return;
    }
    const [category, icon] = CAT[pb.key];
    const done = o === 'resolved';
    const req: Req = {
      id: pb.ref, title: pb.title, category, icon,
      status: done ? 'completed' : 'in_progress', statusText: done ? 'Completed' : `With ${pb.team}`,
      latest: done ? `${pb.resolved.title}. You confirmed it.` : `Sent to ${pb.team} with the full conversation and findings.`, latestAt: 'Just now',
      opened: 'Today, just now', owner: done ? 'Illuminaite' : pb.team,
      conversation: convo.length ? convo : [{ from: 'you', text: ask, at: 'Now' }],
      progress: ['Reported', 'Investigated', done ? 'Fixed' : 'With the team', 'Closed'].map((label, i) => ({ label, state: done || i < 2 ? 'done' : i === 2 ? 'current' : 'todo' })),
      findings: pb.findings, actions: [{ actor: 'ai', who: 'Illuminaite', text: `Ran ${pb.taskMs.length} checks`, at: 'Now' }],
      next: done ? { text: 'Nothing else to do. Reopen it if the problem comes back.', cta: { kind: 'reopen', label: 'Reopen request' } } : { text: `${pb.team} will reply here. You’ll get updates by email too.`, cta: { kind: 'message', label: `Message ${pb.team}` } },
    };
    setRequests((rs) => [req, ...rs.filter((r) => r.id !== req.id)]);
  };

  const pick = (s: (typeof STARTERS)[number]) => {
    if (s.id === 'vpn' || s.id === 'device') { start(s.prompt); return; }
    setPicked(s.id); setQ(s.prompt);
    requestAnimationFrame(() => { const el = input.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  };
  const exitJourney = () => { setJourney(null); requestAnimationFrame(() => input.current?.focus()); };

  /* ---------- Illuminaite assistant: one bubble on every screen, suggestions follow the page ---------- */
  const [assistOpen, setAssistOpen] = useState(false);
  const first = name.split(' ')[0]!;
  const openList = requests.filter((r) => r.status !== 'completed');
  const attn = requests.filter((r) => r.status === 'attention');
  const openRequest = (id: string) => { setActive('requests'); setJourney(null); setKnown(null); setOpenReq(id); };
  const openConvo = (id: string) => { const cv = convos.find((x) => x.id === id); if (!cv) return; setActive('home'); setOpenReq(undefined); setOpenArticle(undefined); start(cv.ask, id); };
  const openAgentConvo = (id: string) => {
    const cv = agentConvos.find((x) => x.id === id); if (!cv) return;
    setActive('workbench'); setAgentActive(id);
    if (cv.go === 'changes' || cv.go === 'infra') { setCaseOpen(false); setMiOpen(false); setInfraFocus(cv.go === 'infra' ? 'gw-lon2' : null); setActive(cv.go); return; }
    if (cv.go === 'mi') { setCaseOpen(false); setMiOpen(true); }
    else if (cv.go === 'home') { setCaseOpen(false); setMiOpen(false); setOpenItem(undefined); setActive('workbench'); }
    else { setMiOpen(false); setCaseTab(cv.go === 'case' ? undefined : cv.go); setCaseOpen(true); }
  };
  const openArticleById = (id: string) => { setActive('knowledge'); setJourney(null); setOpenReq(undefined); setOpenArticle(id); };
  const act = (label: string, onClick: () => void) => <button type="button" className="wb-ai-act" onClick={onClick}>{label} <G.chevronRight /></button>;
  const reqLines = (list: Req[]) => (
    <ul className="ad-list">{list.map((r) => <li key={r.id}><button type="button" onClick={() => openRequest(r.id)}><b>{r.title}</b><span>{r.statusText} · {r.id}</span></button></li>)}</ul>
  );
  const startFromAssist = (q: string) => { setActive('home'); setOpenReq(undefined); setOpenArticle(undefined); start(q); return <p>I’ve started that on the main screen. I’ll ask one question at a time and check with you before changing anything.</p>; };
  const empAsk = (q: string) => startFromAssist(q);

  const assistCtx: AssistContext = persona === 'agent'
    ? {
        id: 'agent-home', label: 'On your network workspace',
        intro: <><p>Morning, Rahul. You have <b>12</b> in your queue and <b>2</b> high priority. R-2041 is the one to look at first: 8 VPN reports share its pattern.</p></>,
        suggestions: [
          { label: 'What should I work on first?', think: 'Ranking your queue', answer: () => <><p><b>R-2041</b>, Aisha Khan’s VPN failure. It’s high priority, the SLA has 3h 20m left, and 8 of today’s 12 VPN reports match it, so fixing it likely clears them too.</p>{act('Open R-2041', () => { setCaseTab(undefined); setCaseOpen(true); })}</> },
          { label: 'How is the network right now?', think: 'Reading gateway health', answer: () => <p>Availability is 99.1%, down 0.6% today. The drop lines up with the VPN gateway quarantining sessions since 07:40. Everything else is normal.</p> },
          { label: 'What changed today?', think: 'Checking change events', answer: () => <><p>One change: the gateway sign-in policy went to v14 at 07:40 (Change 4471). It’s the likely cause of today’s VPN reports, but that isn’t confirmed yet.</p>{act('Review it in R-2041', () => { setCaseTab('policy'); setCaseOpen(true); })}</> },
          { label: 'Open R-2041', go: () => { setCaseTab(undefined); setCaseOpen(true); } },
        ],
        onAsk: () => <><p>In this demo I can rank your queue, read network health, or explain today’s change. R-2041 has the full investigation.</p>{act('Open R-2041', () => { setCaseTab(undefined); setCaseOpen(true); })}</>,
      }
    : journey
    ? {
        id: `journey-${journey.n}`, label: journey.pb.title,
        intro: <p>We’re working through this together on the main screen. Ask me anything about it here, without losing your place.</p>,
        suggestions: [
          { label: 'What are you checking?', answer: () => <p>I check the usual causes first, one at a time, and show each one in the activity panel. Nothing changes on your device until you approve it.</p> },
          { label: 'How long will this take?', answer: () => <p>Most of these are sorted in under 5 minutes. If I can’t fix it, I hand it to {journey.pb.team} with everything we’ve covered, so you won’t need to repeat yourself.</p> },
          { label: 'I’d rather talk to a person', answer: () => <p>No problem. Choose “Talk to someone” at any point in the conversation, and I’ll send {journey.pb.team} the whole history.</p> },
          { label: 'Track my requests', go: () => { navigate('requests'); } },
        ],
        onAsk: empAsk,
      }
    : view === 'requests' && openReqObj
    ? {
        id: `req-${openReqObj.id}`, label: `On ${openReqObj.id}`,
        intro: <p>This is <b>{openReqObj.title}</b> ({openReqObj.id}). Status: {openReqObj.statusText}. Ask me where it’s up to or what happens next.</p>,
        suggestions: [
          { label: 'Where is this up to?', answer: () => { const cur = openReqObj.progress.find((x) => x.state === 'current'); const done = openReqObj.progress.filter((x) => x.state === 'done').length; return <p>{cur ? <>It’s at <b>{cur.label.toLowerCase()}</b>, step {done + 1} of {openReqObj.progress.length}.</> : <>All {openReqObj.progress.length} steps are done.</>} {openReqObj.latest}</p>; } },
          { label: 'What happens next?', answer: () => <p>{openReqObj.next.text}</p> },
          { label: 'Who is working on it?', answer: () => <p>{openReqObj.owner}. They can see the full conversation and what I checked, so you won’t need to explain it again.</p> },
          { label: 'Back to all requests', go: () => { setOpenReq(undefined); } },
        ],
        onAsk: () => <p>{openReqObj.next.text} If something has changed, use the button on the page to message the team.</p>,
      }
    : view === 'requests'
    ? {
        id: 'requests', label: 'On My requests',
        intro: <p>You have <b>{openList.length}</b> open {openList.length === 1 ? 'request' : 'requests'}{attn.length ? <>, and <b>{attn.length}</b> {attn.length === 1 ? 'needs' : 'need'} you</> : ''}.</p>,
        suggestions: [
          { label: 'What needs my attention?', answer: () => attn.length ? <><p>{attn.length === 1 ? 'This one is waiting on you:' : 'These are waiting on you:'}</p>{reqLines(attn)}</> : <p>Nothing is waiting on you right now.</p> },
          { label: 'Summarise my open requests', answer: () => openList.length ? <><p>Here’s where each one is:</p>{reqLines(openList)}</> : <p>You have no open requests.</p> },
          { label: 'Start a new request', go: () => { navigate('home'); return <p>Describe the problem on the home screen, or tell me here.</p>; } },
        ],
        onAsk: empAsk,
      }
    : view === 'approvals'
    ? {
        id: 'approvals', label: 'On Approvals',
        intro: <p>{apWaiting ? <><b>{apWaiting}</b> {apWaiting === 1 ? 'approval is' : 'approvals are'} waiting on you.</> : 'Nothing is waiting on you.'} I can explain what each one gives access to before you decide.</p>,
        suggestions: [
          { label: 'What does Tom’s access include?', answer: () => <p>Fundraising user access to Salesforce Nonprofit: he can see and update donor records for your team’s campaigns. It uses a licence from your team’s pool, so there’s no new cost.</p> },
          { label: 'What happens after I approve?', answer: () => <p>The requester is told straight away and access is set up automatically, usually within ten minutes. You can ask IT to remove it at any time.</p> },
          { label: 'Where’s my Figma request?', go: () => openRequest('R-2038') },
        ],
        onAsk: empAsk,
      }
    : view === 'updates'
    ? {
        id: 'updates', label: 'On Updates',
        intro: <p>You have <b>{upUnread}</b> new {upUnread === 1 ? 'update' : 'updates'}. Want a summary?</p>,
        suggestions: [
          { label: 'Summarise what’s new', answer: () => <p>Your VPN request is with Network support and they’ve found the likely cause. Grace asked a question on your Figma request. Tom Reid’s Salesforce access needs your approval. Salesforce is down for maintenance on Saturday from 22:00 to 23:00.</p> },
          { label: 'Is anything urgent?', answer: () => <p>Two things need you: reply to Grace on Figma access, and approve or decline Tom’s Salesforce access.</p> },
          { label: 'Open Approvals', go: () => navigate('approvals') },
        ],
        onAsk: empAsk,
      }
    : view === 'knowledge'
    ? {
        id: `kb-${openArticle ?? 'list'}`, label: articleObj ? 'On this article' : 'On Knowledge',
        intro: articleObj ? <p>This is <b>{articleObj.title}</b>. If the steps don’t work, I can check your laptop and fix it with you.</p> : <p>Search the guides, or just tell me what’s wrong and I’ll find the fix.</p>,
        suggestions: articleObj
          ? [{ label: 'Do this for me', go: () => startFromAssist(articleObj.ask) }, { label: 'Explain step 3', answer: () => <p>{articleObj.steps[2] ?? articleObj.steps[0]}</p> }]
          : [{ label: 'VPN says authentication failed', go: () => openArticleById('k-vpn') }, { label: 'Set up email on my phone', go: () => openArticleById('k-mail') }, { label: 'Report a phishing email', go: () => openArticleById('k-phish') }],
        onAsk: empAsk,
      }
    : view === 'recent'
    ? {
        id: 'recent', label: 'On Recently viewed',
        intro: <p>Here’s what you worked on this week. Want to pick something up again?</p>,
        suggestions: [
          { label: 'Continue the VPN request', go: () => openRequest('R-2041') },
          { label: 'Open Knowledge', go: () => navigate('knowledge') },
        ],
        onAsk: empAsk,
      }
    : {
        id: 'home', label: 'On Home',
        intro: <p>Hi {first}. You have <b>{openList.length}</b> open {openList.length === 1 ? 'request' : 'requests'}{attn.length ? <> and <b>{attn.length}</b> waiting on you</> : ''}. Tell me what’s wrong, or pick one below.</p>,
        suggestions: [
          ...(attn.length ? [{ label: 'What needs my attention?', answer: () => <>{reqLines(attn)}</> }] : []),
          { label: 'My VPN isn’t connecting', go: () => startFromAssist('My company VPN isn’t connecting. It keeps showing authentication failed.') },
          { label: 'Request app access', go: () => startFromAssist('I need access to Adobe Acrobat.') },
          { label: 'My laptop is slow', go: () => startFromAssist('My laptop is really slow') },
        ],
        onAsk: empAsk,
      };
  // Both home pages already have the ask bar, so the floating assistant button is hidden there.
  const agentPage = persona === 'agent' && !caseOpen && !miOpen && (active === 'infra' || active === 'changes');
  const agentList = persona === 'agent' && !caseOpen && !miOpen && (active === 'queue' || active === 'escalations');
  const onHome = (view === 'home' && !journey && !known) || (view === 'workbench' && !caseOpen && !miOpen && !agentPage && !agentList);
  const showGlobalAssist = view !== 'admin' && !(view === 'workbench' && (caseOpen || miOpen)) && !agentPage && !onHome && !(view === 'home' && (journey || known)) && !welcoming;

  return (
    <div className="ah" data-mode={mode} data-collapsed={collapsed || undefined} data-journey={journey ? true : undefined}>
      <AskSidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        links={persona === 'admin' ? ADMIN_LINKS : persona === 'agent' ? agentLinks : links}
        groups={persona === 'admin' ? [] : persona === 'agent' ? AGENT_GROUPS : GROUPS}
        active={active}
        onNavigate={(id) => { setAdminActive(null); navigate(id); if (persona === 'admin') setAdminCmd({ page: id, n: Date.now() }); }}
        recents={persona === 'employee' ? convos : persona === 'admin' ? adminConvos : agentConvos}
        activeRecent={persona === 'admin' ? adminActive : persona === 'employee' ? (view === 'home' && (journey || known) ? activeConvo : null) : (view === 'workbench' && (caseOpen || miOpen) ? agentActive : null)}
        onOpenRecent={persona === 'employee' ? openConvo : persona === 'admin' ? openAdminConvo : openAgentConvo}
        onRenameRecent={(id, title) => { if (persona === 'admin') setAdminConvos((cs) => cs.map((x) => (x.id === id ? { ...x, title } : x))); else if (persona === 'employee') setConvos((cs) => cs.map((x) => (x.id === id ? { ...x, title } : x))); else setAgentConvos((cs) => cs.map((x) => (x.id === id ? { ...x, title } : x))); }}
        onDeleteRecent={(id) => {
          if (persona === 'admin') { setAdminConvos((cs) => cs.filter((x) => x.id !== id)); return; }
          if (persona === 'agent') { setAgentConvos((cs) => cs.filter((x) => x.id !== id)); return; }
          setConvos((cs) => cs.filter((x) => x.id !== id)); if (id === activeConvo) { setJourney(null); setKnown(null); setActiveConvo(null); }
        }}
        workspace={{
          name: who.name, initial: who.initials, title: persona === 'admin' ? ADMIN.role : persona === 'agent' ? 'Network Support · L2' : 'Fundraising Lead',
          onClick: () => setMenu((m) => !m), menuOpen: menu,
          menu: (
            <div className="ah-persona-menu" role="menu" aria-label="View as" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false); }}>
              <p>View as</p>
              <button type="button" role="menuitemradio" aria-checked={persona === 'employee'} onClick={() => switchPersona('employee')}><span className="ah-avatar-sm">{initials}</span><span><b>{name}</b><em>Employee · Fundraising</em></span>{persona === 'employee' && <Glyph.check />}</button>
              <button type="button" role="menuitemradio" aria-checked={persona === 'agent'} onClick={() => switchPersona('agent')}><span className="ah-avatar-sm">{AGENT.initials}</span><span><b>{AGENT.name}</b><em>Network support</em></span>{persona === 'agent' && <Glyph.check />}</button>
              <button type="button" role="menuitemradio" aria-checked={persona === 'admin'} onClick={() => switchPersona('admin')}><span className="ah-avatar-sm">{ADMIN.initials}</span><span><b>{ADMIN.name}</b><em>{ADMIN.short}</em></span>{persona === 'admin' && <Glyph.check />}</button>
              <p>Appearance</p>
              <div className="ah-appearance" role="radiogroup" aria-label="Appearance">
                <button type="button" role="radio" aria-checked={mode !== 'dark'} onClick={() => setMode('light')}><Glyph.sun />Light</button>
                <button type="button" role="radio" aria-checked={mode === 'dark'} onClick={() => setMode('dark')}><Glyph.moon />Dark</button>
              </div>
            </div>
          ),
        }}
        brand={<img className="ah-logo" src={mode === 'dark' ? logoDark : logo} alt="Illuminaite" width={136} height={20} />}
      />

      <main className="ah-main">
        <header className="ah-top">
          {view === 'requests' && openReqObj && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label="Back to My requests" data-tip="My requests" onClick={() => setOpenReq(undefined)}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title"><span className="ah-crumb-parent">My requests</span><Glyph.chevronRight className="ah-crumb-sep" />{openReqObj.title}</span>
            </div>
          )}
          {agentList && itemObj && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label={`Back to ${active === 'queue' ? 'My queue' : 'Escalations'}`} data-tip={active === 'queue' ? 'My queue' : 'Escalations'} onClick={() => setOpenItem(undefined)}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title"><span className="ah-crumb-parent">{active === 'queue' ? 'My queue' : 'Escalations'}</span><Glyph.chevronRight className="ah-crumb-sep" />{itemObj.title}</span>
            </div>
          )}
          {articleObj && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label="Back to Knowledge" data-tip="Knowledge" onClick={() => setOpenArticle(undefined)}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title"><span className="ah-crumb-parent">Knowledge</span><Glyph.chevronRight className="ah-crumb-sep" />{articleObj.title}</span>
            </div>
          )}
          {journey && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label="Back to home" data-tip="Home" onClick={exitJourney}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title">{journey.pb.title}</span>
            </div>
          )}
        </header>

        {view === 'admin' ? (
          welcoming
            ? <WelcomeLoader key="wl-adm" first={ADMIN.name.split(' ')[0]!} steps={['Loading the admin console…', 'Checking integrations and agents…', 'Finding what needs you…', 'Almost ready']} />
            : <AdminConsole key="adm" page={active} onNavigate={navigate} cmd={adminCmd} />
        ) : view === 'workbench' ? (
          miOpen
            ? <MajorIncident key="mi" state={mi} setState={setMi} aisha={requests.find((r) => r.id === 'R-2041')!} onPatchAisha={(p) => patchRequest('R-2041', p)} onUpdate={(u) => setUpdates((us) => [u, ...us])}
                onBack={() => setMiOpen(false)} onOpenCase={() => { setMiOpen(false); setCaseTab(undefined); setCaseOpen(true); }} onViewAsEmployee={() => switchPersona('employee', 'requests', 'R-2041')} onExplore={explore} />
          : caseOpen
            ? <Workbench key={`wb-${caseTab ?? "brief"}`} initialTab={caseTab} req={requests.find((r) => r.id === 'R-2041')!} onPatch={(p) => patchRequest('R-2041', p)} onBack={() => setCaseOpen(false)} onViewAsEmployee={() => switchPersona('employee', 'requests', 'R-2041')} onExplore={explore} />
            : active === 'infra' ? <InfraExplorer key={`infra-${infraFocus ?? ''}`} initialFocus={infraFocus} />
            : active === 'changes' ? <ChangesPage key="changes" />
            : agentList && itemObj ? <QueueItemPage key={`qi-${itemObj.id}`} item={itemObj} onPatch={(p) => (queue.some((x) => x.id === itemObj.id) ? patchItem(itemObj.id, p) : setQueue((qs) => [...qs, { ...itemObj, ...p }]))} onOpenMi={() => setMiOpen(true)} />
            : active === 'queue' ? <QueuePage key="queue" items={queueLive} onOpen={openQueueItem} />
            : active === 'escalations' ? <EscalationsPage key="esc" items={escal} onOpen={(e) => openQueueItem({ id: e.ref, open: e.open })} onTake={takeEscalation} />
            : welcoming ? <WelcomeLoader key="wl-ag" first={AGENT.name.split(' ')[0]!} steps={['Loading your network workspace…', 'Checking your queue and escalations…', 'Reading gateway health…', 'Almost ready']} />
            : <AgentHome key="ag" req={requests.find((r) => r.id === 'R-2041')!} onOpen={(t) => { setCaseTab(t); setCaseOpen(true); }}
                incident={mi.dismissed ? null : { stage: miStage(mi) === 'candidate' ? 'candidate' : miStage(mi) === 'resolved' ? 'resolved' : 'open', status: miStatus(mi), count: mi.count, closed: mi.count - mi.reopened.length - (requests.find((r) => r.id === 'R-2041')!.statusText === 'Reopened' ? 1 : 0), p1: mi.escalated }}
                onOpenIncident={() => setMiOpen(true)} />
        ) : view === 'requests' ? (
          <MyRequests requests={requests} onChange={patchRequest} selected={openReq ?? null} onSelect={(id) => setOpenReq(id ?? undefined)} onNewRequest={() => navigate('home')} />
        ) : view === 'approvals' ? (
          <ApprovalsPage items={approvals} onDecide={decide} onOpenRequest={openRequest} />
        ) : view === 'updates' ? (
          <UpdatesPage items={updates} onRead={(id) => setUpdates((us) => us.map((u) => (u.id === id ? { ...u, unread: false } : u)))} onReadAll={() => setUpdates((us) => us.map((u) => ({ ...u, unread: false })))}
            onOpenRequest={openRequest} onOpenArticle={openArticleById} onOpenApprovals={() => navigate('approvals')} />
        ) : view === 'recent' ? (
          <RecentPage onOpenRequest={openRequest} onOpenArticle={openArticleById} onOpenApprovals={() => navigate('approvals')} />
        ) : view === 'knowledge' ? (
          <KnowledgePage article={openArticle} onOpen={openArticleById} onAsk={(t) => startFromAssist(t)} />
        ) : known ? (
          <KnownIssue ask={known} mi={mi} request={requests.find((r) => r.id === 'R-2041')} onOpenRequest={() => { setKnown(null); openRequest('R-2041'); }} onHome={() => setKnown(null)} />
        ) : journey ? (
          <VpnJourney key={journey.n} ask={journey.ask} playbook={journey.pb} onExit={exitJourney} onOpenRequests={() => navigate('requests')} assistOpen={assistOpen} onPanelOpen={() => setAssistOpen(false)}
            onOutcome={(o, t) => recordOutcome(journey.pb, journey.ask, o, t)} />
        ) : welcoming ? (
          <WelcomeLoader key="wl-emp" first={name.split(' ')[0]!} steps={['Getting your workspace ready…', 'Checking your requests…', 'Loading your apps and devices…', 'Almost ready']} />
        ) : (
          <div className="ah-home">
        <KnownIssueBanner mi={mi} onOpen={() => openRequest('R-2041')} />
        <HomeHero
          id="ah"
          value={q}
          onChange={setQ}
          onSubmit={() => (q.trim() ? start(q) : input.current?.focus())}
          inputRef={input}
          placeholder="Ask Illuminaite anything or describe an issue…"
          hint={intent ? <><span className="ah-tag">{intent.label}</span>{intent.hint}</> : null}
        />

        <HomeStatus requests={requests} approvals={approvals} onOpenRequest={openRequest} onOpenApprovals={() => navigate('approvals')} onAllRequests={() => navigate('requests')} />

        {(
          <section className="ah-starters" aria-labelledby="ah-starters-h">
            <h2 id="ah-starters-h">Start with a common request</h2>
            <ul>
              {STARTERS.map((s) => {
                const Icon = LineIcon(s.icon);
                return (
                  <li key={s.id}>
                    <button type="button" className="ah-card" aria-pressed={picked === s.id} onClick={() => pick(s)}>
                      <Icon size={24} />
                      <span className="ah-card-title">{s.title}</span>
                      <span className="ah-card-sub">{s.sub}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
          </div>
        )}
        {showGlobalAssist && <GlobalAssist key={assistCtx.id} open={assistOpen} onOpenChange={setAssistOpen} context={assistCtx} />}
      </main>
    </div>
  );
}

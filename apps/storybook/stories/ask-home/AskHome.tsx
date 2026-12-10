import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AskSidebar, type NavGroup, type NavLink } from './AskSidebar';
import { DuoIcon, Glyph, type DuoIconName } from './icons';
import logo from './assets/logo-light.png';
import logoDark from './assets/logo-dark.png';
import { VpnJourney } from './VpnJourney';
import { playbookFor, type Playbook } from './playbooks';
import { Workbench, type Tab as WbTab } from './Workbench';
import { AgentHome } from './AgentHome';
import { HomeHero } from './HomeHero';
import { WelcomeLoader } from './WelcomeLoader';
import { AGENT } from './workbench-data';
import { MyRequests } from './MyRequests';
import { REQUESTS, type Req } from './requests';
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

export const LINKS: NavLink[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'requests', label: 'My requests', icon: 'requests', badge: 2 },
  { id: 'approvals', label: 'Approvals', icon: 'approvals', badge: 1, badgeTone: 'attention' },
  { id: 'updates', label: 'Updates', icon: 'inbox', badge: 12 },
  { id: 'recent', label: 'Recent', icon: 'recent' },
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
  { id: 'assigned', label: 'Assigned to me', icon: 'person', badge: 4, badgeTone: 'attention' },
  { id: 'escalations', label: 'Escalations', icon: 'bolt', badge: 2, badgeTone: 'attention' },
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
type Persona = 'employee' | 'agent';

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
  /** Open a request's detail panel on load (My requests). */
  initialRequest?: string;
  mode?: 'light' | 'dark';
  /** Show the short welcome loader before the home (on load and when switching person). */
  welcome?: boolean;
}

export function AskHome({ name = 'Aisha Khan', initials = 'AK', collapsed: collapsedArg = false, initialAsk, initialView = 'home', initialRequest, mode: modeArg = 'light', initialPersona = 'employee', initialCase = false, welcome: welcomeArg = true }: AskHomeProps) {
  const [welcoming, setWelcoming] = useState(welcomeArg && !initialCase && initialView === 'home' && !initialAsk);
  useEffect(() => { if (!welcoming) return; const t = window.setTimeout(() => setWelcoming(false), 1900); return () => window.clearTimeout(t); }, [welcoming]);
  const [caseOpen, setCaseOpen] = useState(initialCase);
  const [caseTab, setCaseTab] = useState<WbTab | undefined>(undefined);
  const [persona, setPersona] = useState<Persona>(initialPersona);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!(e.target as Element).closest?.('.ah-persona-menu, .as-account')) setMenu(false); };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [menu]);
  const [collapsed, setCollapsed] = useState(collapsedArg);
  const [active, setActive] = useState(initialPersona === 'agent' ? 'workbench' : initialView === 'requests' ? 'requests' : 'home');
  const [openReq, setOpenReq] = useState(initialRequest);
  const [requests, setRequests] = useState<Req[]>(REQUESTS);
  const patchRequest = (id: string, p: Partial<Req>) => setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const openCount = requests.filter((r) => r.status !== 'completed').length;
  const attnCount = requests.filter((r) => r.status === 'attention').length;
  const links = LINKS.map((l) => (l.id === 'requests' ? { ...l, badge: openCount, badgeTone: attnCount ? ('attention' as const) : undefined } : l));
  const openReqObj = openReq ? requests.find((r) => r.id === openReq) : undefined;
  const view: 'home' | 'requests' | 'workbench' = persona === 'agent' ? 'workbench' : active === 'requests' ? 'requests' : 'home';
  const switchPersona = (p: Persona, to?: string, req?: string) => { if (welcomeArg && !to) setWelcoming(true); setPersona(p); setCaseOpen(false); setMenu(false); setJourney(null); setActive(to ?? (p === 'agent' ? 'workbench' : 'home')); setOpenReq(req); };
  const who = persona === 'agent' ? { name: AGENT.name, initials: AGENT.initials } : { name, initials };
  const navigate = (id: string) => { setActive(id); setJourney(null); setCaseOpen(false); setOpenReq(undefined); };
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const intent = readIntent(q);

  const [mode, setMode] = useState(modeArg);
  useEffect(() => setCollapsed(collapsedArg), [collapsedArg]);
  useEffect(() => setMode(modeArg), [modeArg]);

  /** Every ask opens a conversation, driven by the playbook its intent maps to. */
  const [journey, setJourney] = useState<{ ask: string; pb: Playbook; n: number } | null>(null);
  const start = (text: string) => {
    const t = text.trim();
    if (!t) return;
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

  return (
    <div className="ah" data-mode={mode} data-collapsed={collapsed || undefined} data-journey={journey ? true : undefined}>
      <AskSidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        links={persona === 'agent' ? AGENT_LINKS : links}
        groups={persona === 'agent' ? AGENT_GROUPS : GROUPS}
        active={active}
        onNavigate={navigate}
        workspace={{
          name: who.name, initial: who.initials, title: persona === 'agent' ? 'Network Support · L2' : 'Fundraising Lead',
          onClick: () => setMenu((m) => !m), menuOpen: menu,
          menu: (
            <div className="ah-persona-menu" role="menu" aria-label="View as" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false); }}>
              <p>View as</p>
              <button type="button" role="menuitemradio" aria-checked={persona === 'employee'} onClick={() => switchPersona('employee')}><span className="ah-avatar-sm">{initials}</span><span><b>{name}</b><em>Employee · Fundraising</em></span>{persona === 'employee' && <Glyph.check />}</button>
              <button type="button" role="menuitemradio" aria-checked={persona === 'agent'} onClick={() => switchPersona('agent')}><span className="ah-avatar-sm">{AGENT.initials}</span><span><b>{AGENT.name}</b><em>Network support</em></span>{persona === 'agent' && <Glyph.check />}</button>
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
          {journey && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label="Back to home" data-tip="Home" onClick={exitJourney}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title">{journey.pb.title}</span>
            </div>
          )}
          <button type="button" className="ah-theme" aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>
            {mode === 'dark' ? <Glyph.sun /> : <Glyph.moon />}
          </button>
          <button type="button" className="ah-bell" aria-label="Notifications, 3 new">
            <DuoIcon.bell size={24} /><span className="ah-bell-count" aria-hidden>3</span>
          </button>
        </header>

        {view === 'workbench' ? (
          caseOpen
            ? <Workbench key="wb" initialTab={caseTab} req={requests.find((r) => r.id === 'R-2041')!} onPatch={(p) => patchRequest('R-2041', p)} onBack={() => setCaseOpen(false)} onViewAsEmployee={() => switchPersona('employee', 'requests', 'R-2041')} />
            : welcoming ? <WelcomeLoader key="wl-ag" first={AGENT.name.split(' ')[0]!} steps={['Loading your network workspace…', 'Checking your queue and escalations…', 'Reading gateway health…', 'Almost ready']} />
            : <AgentHome key="ag" req={requests.find((r) => r.id === 'R-2041')!} onOpen={(t) => { setCaseTab(t); setCaseOpen(true); }} />
        ) : view === 'requests' ? (
          <MyRequests requests={requests} onChange={patchRequest} selected={openReq ?? null} onSelect={(id) => setOpenReq(id ?? undefined)} onNewRequest={() => navigate('home')} />
        ) : journey ? (
          <VpnJourney key={journey.n} ask={journey.ask} playbook={journey.pb} onExit={exitJourney} onOpenRequests={() => navigate('requests')}
            onOutcome={(o, t) => recordOutcome(journey.pb, journey.ask, o, t)} />
        ) : welcoming ? (
          <WelcomeLoader key="wl-emp" first={name.split(' ')[0]!} steps={['Getting your workspace ready…', 'Checking your requests…', 'Loading your apps and devices…', 'Almost ready']} />
        ) : (
          <div className="ah-home">
        <HomeHero
          id="ah"
          value={q}
          onChange={setQ}
          onSubmit={() => (q.trim() ? start(q) : input.current?.focus())}
          inputRef={input}
          placeholder="Ask Illuminaite anything or describe an issue…"
          chips={[
            { icon: 'listCheck', label: 'Track my requests', onClick: () => navigate('requests') },
            { icon: 'keyLine', label: 'Request app access', onClick: () => start('I need access to Adobe Acrobat.') },
            { icon: 'mailLine', label: 'Set up email on my phone', onClick: () => start('How do I set up work email on my new phone?') },
            { icon: 'laptopLine', label: 'Printer not working', onClick: () => start('The office printer is not printing my documents.') },
          ]}
          hint={intent ? <><span className="ah-tag">{intent.label}</span>{intent.hint}</> : null}
        />

        {(
          <section className="ah-starters" aria-labelledby="ah-starters-h">
            <h2 id="ah-starters-h">Start with a common request</h2>
            <ul>
              {STARTERS.map((s) => {
                const Icon = DuoIcon[s.icon];
                return (
                  <li key={s.id}>
                    <button type="button" className="ah-card" aria-pressed={picked === s.id} onClick={() => pick(s)}>
                      <Icon size={36} />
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
      </main>
    </div>
  );
}

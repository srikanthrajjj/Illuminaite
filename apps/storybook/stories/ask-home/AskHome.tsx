import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AskSidebar, type NavGroup, type NavLink } from './AskSidebar';
import { DuoIcon, Glyph, type DuoIconName } from './icons';
import heroMp4 from './assets/hero.mp4';
import heroWebm from './assets/hero.webm';
import heroPoster from './assets/hero-poster.webp';
import logo from './assets/logo-light.png';
import logoDark from './assets/logo-dark.png';
import { VpnJourney } from './VpnJourney';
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
  { re: /laptop|battery|screen|slow|keyboard|monitor|device|printer|charger/i, intent: { key: 'device', label: 'Device', hint: 'Sounds like a device issue. I’ll run a health check on your laptop.' } },
];

export function readIntent(text: string): Intent | null {
  if (text.trim().length < 4) return null;
  return INTENTS.find((i) => i.re.test(text))?.intent ?? { key: 'general', label: 'General', hint: 'I’ll work out the right team and draft the request for you.' };
}

const STARTERS: { id: Intent['key'] | 'other'; icon: DuoIconName; title: string; sub: string; prompt: string }[] = [
  { id: 'vpn', icon: 'wifi', title: 'VPN issue', sub: 'Connection or access', prompt: 'My company VPN isn’t connecting. It keeps showing authentication failed.' },
  { id: 'access', icon: 'services', title: 'Request access', sub: 'Apps and permissions', prompt: 'I need access to ' },
  { id: 'device', icon: 'laptop', title: 'Device support', sub: 'Laptop or hardware', prompt: 'My laptop ' },
  { id: 'other', icon: 'plusTile', title: 'Something else', sub: 'Describe your request', prompt: '' },
];

type Run = { ask: string; intent: Intent; phase: 'checking' | 'proposed' | 'done' };

const PLAYBOOK: Record<Intent['key'], { checks: string[]; finding: string; proposal: string; action: string; done: string }> = {
  vpn: {
    checks: ['Checked your VPN app, version 6.2', 'Checked the VPN service, healthy for everyone else', 'Checked your device certificate'],
    finding: 'Your device certificate expired last night, so the VPN refuses to connect.',
    proposal: 'Renew the certificate and reconnect. It takes about a minute and you won’t lose open work.',
    action: 'Renew and reconnect',
    done: 'You’re connected. I logged this as request R-2041 and closed it.',
  },
  access: {
    checks: ['Found the app in the catalogue', 'Checked your role and team', 'Found the approver: your manager'],
    finding: 'This app needs a licence and your manager’s approval.',
    proposal: 'Send the request to your manager with the reason filled in. You can edit it first.',
    action: 'Send for approval',
    done: 'Sent. I’ll let you know as soon as it’s approved, usually within a day.',
  },
  device: {
    checks: ['Ran a health check on your laptop', 'Checked recent updates', 'Checked battery and disk'],
    finding: 'Battery health is 61% and two background updates are stuck.',
    proposal: 'Clear the stuck updates now and book a battery replacement for this week.',
    action: 'Fix and book',
    done: 'Updates cleared. Battery swap booked for Thursday, 10:00, at the IT desk.',
  },
  general: {
    checks: ['Read your request', 'Matched it to a service', 'Drafted the details'],
    finding: 'This looks like something the IT support team handles.',
    proposal: 'Create a request with the details below. A person will pick it up today.',
    action: 'Create request',
    done: 'Created request R-2042. You’ll get updates here and by email.',
  },
};

/* Hero loop: muted, inline, paused for reduced motion (poster frame shows instead). */
function HeroLoop() {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => { const el = v.current; if (!el) return; if (mq?.matches) el.pause(); else el.play().catch(() => {}); };
    sync(); mq?.addEventListener?.('change', sync);
    return () => mq?.removeEventListener?.('change', sync);
  }, []);
  return (
    <video ref={v} className="ah-hero-video" poster={heroPoster} muted loop playsInline autoPlay aria-hidden tabIndex={-1} width={300} height={150}>
      <source src={heroWebm} type="video/webm" />
      <source src={heroMp4} type="video/mp4" />
    </video>
  );
}

export interface AskHomeProps {
  name?: string;
  initials?: string;
  collapsed?: boolean;
  initialAsk?: string;
  /** Which page to open on. */
  initialView?: 'home' | 'requests';
  /** Open a request's detail panel on load (My requests). */
  initialRequest?: string;
  mode?: 'light' | 'dark';
}

export function AskHome({ name = 'Martin', initials = 'MW', collapsed: collapsedArg = false, initialAsk, initialView = 'home', initialRequest, mode: modeArg = 'light' }: AskHomeProps) {
  const [collapsed, setCollapsed] = useState(collapsedArg);
  const [active, setActive] = useState(initialView === 'requests' ? 'requests' : 'home');
  const [requests, setRequests] = useState<Req[]>(REQUESTS);
  const patchRequest = (id: string, p: Partial<Req>) => setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const openCount = requests.filter((r) => r.status !== 'completed').length;
  const attnCount = requests.filter((r) => r.status === 'attention').length;
  const links = LINKS.map((l) => (l.id === 'requests' ? { ...l, badge: openCount, badgeTone: attnCount ? ('attention' as const) : undefined } : l));
  const view: 'home' | 'requests' = active === 'requests' ? 'requests' : 'home';
  const navigate = (id: string) => { setActive(id); setJourney(null); };
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [step, setStep] = useState(0);
  const input = useRef<HTMLTextAreaElement>(null);
  const intent = readIntent(q);

  const [mode, setMode] = useState(modeArg);
  useEffect(() => setCollapsed(collapsedArg), [collapsedArg]);
  useEffect(() => setMode(modeArg), [modeArg]);

  const [journey, setJourney] = useState<string | null>(null);
  const start = (text: string) => {
    const t = text.trim();
    if (!t) return;
    if (readIntent(t)?.key === 'vpn') { setJourney(t); setQ(''); setPicked(null); setRun(null); return; }
    setRun({ ask: t, intent: readIntent(t) ?? readIntent('general request')!, phase: 'checking' });
    setStep(0); setQ(''); setPicked(null);
  };
  useEffect(() => { if (initialAsk) start(initialAsk); }, [initialAsk]);

  useEffect(() => {
    if (!run || run.phase !== 'checking') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (step >= 3) { setRun((r) => (r ? { ...r, phase: 'proposed' } : r)); return; }
    const t = window.setTimeout(() => setStep((s) => s + 1), reduce ? 0 : 650);
    return () => window.clearTimeout(t);
  }, [run, step]);

  const submit = (e: FormEvent) => { e.preventDefault(); if (!q.trim()) { input.current?.focus(); return; } start(q); };
  const pick = (s: (typeof STARTERS)[number]) => {
    if (s.id === 'vpn') { start(s.prompt); return; }
    setPicked(s.id); setQ(s.prompt);
    requestAnimationFrame(() => { const el = input.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  };
  const exitJourney = () => { setJourney(null); requestAnimationFrame(() => input.current?.focus()); };
  const reset = () => { setRun(null); setStep(0); requestAnimationFrame(() => input.current?.focus()); };
  const play = run ? PLAYBOOK[run.intent.key] : null;

  return (
    <div className="ah" data-mode={mode} data-collapsed={collapsed || undefined} data-journey={journey ? true : undefined}>
      <AskSidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        links={links}
        groups={GROUPS}
        active={active}
        onNavigate={navigate}
        workspace={{ name: 'Brightwater', initial: 'B' }}
        brand={<img className="ah-logo" src={mode === 'dark' ? logoDark : logo} alt="Illuminaite" width={136} height={20} />}
      />

      <main className="ah-main">
        <header className="ah-top">
          {journey && (
            <div className="ah-crumb">
              <button type="button" className="ah-back" aria-label="Back to home" data-tip="Home" onClick={exitJourney}><Glyph.arrowUp className="ah-back-ico" /></button>
              <span className="ah-crumb-title">VPN won’t connect</span>
            </div>
          )}
          <button type="button" className="ah-theme" aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>
            {mode === 'dark' ? <Glyph.sun /> : <Glyph.moon />}
          </button>
          <button type="button" className="ah-bell" aria-label="Notifications, 3 new">
            <DuoIcon.bell size={24} /><span className="ah-bell-count" aria-hidden>3</span>
          </button>
          <span className="ah-avatar" aria-label={`Signed in as ${name}`} role="img">{initials}</span>
        </header>

        {view === 'requests' ? (
          <MyRequests requests={requests} onChange={patchRequest} initialSelected={initialRequest} onNewRequest={() => navigate('home')} />
        ) : journey ? (
          <VpnJourney key={journey} ask={journey} name={name} onExit={exitJourney} onOpenRequests={() => navigate('requests')}
            onOutcome={(o) => patchRequest('R-2041', o === 'resolved'
              ? { status: 'completed', statusText: 'Completed', latest: 'Fixed by refreshing your VPN session. You confirmed it works.', latestAt: 'Just now', progress: REQUESTS[0]!.progress.map((s) => ({ ...s, state: 'done' })), next: { text: 'Nothing else to do. Reopen it if the problem comes back.', cta: { kind: 'reopen', label: 'Reopen request' } } }
              : { latest: 'Sent to Network support with the full conversation and findings.', latestAt: 'Just now' })} />
        ) : (
          <div className="ah-home">
        <section className="ah-hero" aria-labelledby="ah-h1">
          <HeroLoop />
          <h1 id="ah-h1" className="ah-h1">What can I help with<span className="ah-q">?</span></h1>

          <form className="ah-ask" data-filled={q.trim() ? true : undefined} onSubmit={submit} role="search" aria-label="Ask Illuminaite">
            <label htmlFor="ah-input" className="ah-sr">Ask anything or describe an issue</label>
            <textarea
              id="ah-input"
              ref={input}
              rows={1}
              value={q}
              placeholder="Ask anything or describe an issue…"
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); start(q); } }}
              aria-describedby="ah-hint"
            />
            <div className="ah-ask-tools">
              <button type="button" className="ah-tool" aria-label="Attach a screenshot or file"><Glyph.paperclip /></button>
              <button type="button" className="ah-tool" aria-label="Speak your request"><Glyph.mic /></button>
              <button type="submit" className="ah-send" aria-label="Send"><Glyph.arrowUp /></button>
            </div>
          </form>
          <p id="ah-hint" className="ah-hint" aria-live="polite">
            {intent
              ? <><span className="ah-tag">{intent.label}</span>{intent.hint}</>
              : <>For example: “My VPN isn’t connecting.”</>}
          </p>
        </section>

        {run && play ? (
          <section className="ah-run" aria-live="polite" aria-label="Working on your request">
            <div className="ah-run-head">
              <div>
                <p className="ah-run-you">You asked</p>
                <p className="ah-run-ask">“{run.ask}”</p>
              </div>
              <button type="button" className="ah-link" onClick={reset}>New request</button>
            </div>
            <ol className="ah-checks">
              {play.checks.map((c, i) => {
                const state = i < step || run.phase !== 'checking' ? 'done' : i === step ? 'now' : 'todo';
                return (
                  <li key={c} data-state={state}>
                    <span className="ah-check-mark" aria-hidden>{state === 'done' ? <Glyph.check /> : null}</span>
                    {c}<span className="ah-sr">{state === 'done' ? ', done' : state === 'now' ? ', in progress' : ', waiting'}</span>
                  </li>
                );
              })}
            </ol>
            {run.phase !== 'checking' && (
              <div className="ah-proposal" data-done={run.phase === 'done' || undefined}>
                {run.phase === 'proposed' ? (
                  <>
                    <p className="ah-finding">{play.finding}</p>
                    <p className="ah-plan">{play.proposal}</p>
                    <div className="ah-actions">
                      <button type="button" className="ah-primary" onClick={() => setRun({ ...run, phase: 'done' })}>{play.action}</button>
                      <button type="button" className="ah-secondary">Talk to a person</button>
                    </div>
                  </>
                ) : (
                  <p className="ah-done"><span className="ah-done-mark" aria-hidden><Glyph.check /></span>{play.done}</p>
                )}
              </div>
            )}
          </section>
        ) : (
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

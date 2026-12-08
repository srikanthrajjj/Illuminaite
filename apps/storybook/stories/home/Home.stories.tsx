import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ThemeProvider, Button, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem, SidebarTrigger,
  IconTile, PageHeader, Eyebrow, Stat, StatCard, KeyValueList, Chip, useSidebar,
} from '@illuminaite/react';
import { AgentMark, AskEcho, AgentByline, PlanCard, PlanStep, TeamList, ControlNote, type PlanStepStatus } from '@illuminaite/ai';
import './home.css';

/*
 * Mitra home: one request ("my laptop was stolen") becomes a plan across three teams.
 * Bold, boxed icons; a deep forest panel; lime only where you act.
 */

const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
const I = {
  plus: svg(<path d="M12 5v14M5 12h14" />),
  grid: svg(<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>),
  tasks: svg(<><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="m8 12 3 3 5-6" /></>),
  folder: svg(<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />),
  compass: svg(<><circle cx="12" cy="12" r="8.5" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>),
  lock: svg(<><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>),
  laptop: svg(<><rect x="4.5" y="5" width="15" height="10.5" rx="1.5" /><path d="M2.5 19h19" /><path d="m10 8.5 4 4M14 8.5l-4 4" /></>),
  box: svg(<><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>),
  shield: svg(<><path d="M12 3 4.5 6v5.5c0 4.4 3.2 8.2 7.5 9 4.3-.8 7.5-4.6 7.5-9V6z" /></>),
  device: svg(<><rect x="6.5" y="3" width="11" height="18" rx="2.5" /><path d="M11 17.5h2" /></>),
  wrench: svg(<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2z" />),
  clock: svg(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  help: svg(<><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></>),
  bell: svg(<><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9" /><path d="M10 19a2 2 0 0 0 4 0" /></>),
  search: svg(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>),
  clip: svg(<path d="m20 11.5-7.6 7.6a5 5 0 0 1-7.1-7.1l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3" />),
  up: svg(<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />),
  arrow: svg(<path d="M5 12h14M13 6l6 6-6 6" />),
  hotel: svg(<><path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5V20" /><path d="M9 20v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2" /></>),
  eye: svg(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12" /><circle cx="12" cy="12" r="3" /></>),
  list: svg(<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />),
  sun: svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>),
  moon: svg(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />),
  ext: svg(<path d="M7 17 17 7M9 7h8v8" />),
};

type StepId = 'secure' | 'device' | 'replace';
interface Step { id: StepId; icon: ReactNode; title: string; detail: string; status: PlanStepStatus; statusLabel?: string; owner: string; rev: number }
const START: Step[] = [
  { id: 'secure', icon: I.lock, title: 'Secure your accounts', detail: 'Sign out 6 sessions · reset MFA · send a temporary password', status: 'ready', owner: 'Security', rev: 0 },
  { id: 'device', icon: I.laptop, title: 'Lock and wipe the laptop', detail: 'Remote wipe through device management · FileVault is on', status: 'review', owner: 'Endpoint', rev: 0 },
  { id: 'replace', icon: I.box, title: 'Get you a replacement', detail: 'MacBook Pro 14" · courier to your office by Thursday', status: 'ready', owner: 'IT Services', rev: 0 },
];
type Phase = 'draft' | 'running' | 'done';

function TopBar({ mode, setMode, title }: { mode: 'light' | 'dark'; setMode: (m: 'light' | 'dark') => void; title: string }) {
  const s = useSidebar();
  return (
    <header className="hm-top">
      {s.isMobile && <SidebarTrigger />}
      <nav className="hm-crumb" aria-label="Breadcrumb"><span>IT help</span><span aria-hidden>/</span><b>{title}</b></nav>
      <span className="hm-grow" />
      <button type="button" className="hm-search"><span className="hm-ico">{I.search}</span>Search anything<kbd>⌘K</kbd></button>
      <div className="hm-mode" role="group" aria-label="Theme">
        <button type="button" aria-pressed={mode === 'light'} aria-label="Light theme" onClick={() => setMode('light')}>{I.sun}</button>
        <button type="button" aria-pressed={mode === 'dark'} aria-label="Dark theme" onClick={() => setMode('dark')}>{I.moon}</button>
      </div>
      <button type="button" className="hm-iconbtn" aria-label="Notifications, 2 new">{I.bell}<span className="hm-bell-badge" aria-hidden>2</span></button>
      <span className="hm-me"><span className="hm-avatar">SR</span><span className="hm-me-name">Srikanth R</span></span>
    </header>
  );
}

function Home({ initialMode = 'light' }: { initialMode?: 'light' | 'dark' }) {
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [steps, setSteps] = useState<Step[]>(START);
  const [selected, setSelected] = useState<StepId | null>(null);
  const [phase, setPhase] = useState<Phase>('draft');
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [hotel, setHotel] = useState(false);
  const [lockOnly, setLockOnly] = useState(false);
  const [full, setFull] = useState(false);
  const [teams, setTeams] = useState<('idle' | 'working' | 'done')[]>(['idle', 'idle', 'idle']);
  const [nudge, setNudge] = useState(0);
  const [text, setText] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reviewRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  const pending = steps.filter((s) => s.status === 'review').length;
  const patch = (id: StepId, p: Partial<Step>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...p, rev: s.rev + 1 } : s)));

  const shipToHotel = () => {
    const on = !hotel;
    setHotel(on);
    patch('replace', { detail: on ? 'MacBook Pro 14" · courier to Hotel Nikko, San Francisco by tomorrow 10:00' : 'MacBook Pro 14" · courier to your office by Thursday' });
  };
  const toggleLockOnly = () => {
    const on = !lockOnly;
    setLockOnly(on);
    setSelected(null);
    patch('device', on
      ? { title: 'Lock and track the laptop', detail: 'Lock now and keep tracking · wipe stays one tap away for 72 hours', status: 'ready', statusLabel: undefined }
      : { title: 'Lock and wipe the laptop', detail: 'Remote wipe through device management · FileVault is on', status: 'review', statusLabel: undefined });
  };
  const approveWipe = () => { patch('device', { status: 'ready', statusLabel: 'Approved' }); setSelected(null); };

  const launch = () => {
    if (phase !== 'draft') return;
    const review = steps.find((s) => s.status === 'review');
    if (review) {
      setSelected(review.id);
      setNudge((n) => n + 1);
      requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
      return;
    }
    setPhase('running'); setSelected(null); setProgress(0.04);
    const order: StepId[] = ['secure', 'device', 'replace'];
    order.forEach((id, i) => {
      at(300 + i * 1500, () => { setSteps((all) => all.map((s) => (s.id === id ? { ...s, status: 'running', statusLabel: undefined } : s))); setTeams((t) => t.map((x, j) => (j === i ? 'working' : x))); });
      at(300 + i * 1500 + 1200, () => {
        setSteps((all) => all.map((s) => (s.id === id ? { ...s, status: 'done', statusLabel: id === 'device' ? (lockOnly ? 'Locked' : 'Wipe queued') : id === 'replace' ? 'Ordered' : 'Done' } : s)));
        setTeams((t) => t.map((x, j) => (j === i ? 'done' : x)));
        setProgress((i + 1) / order.length);
      });
    });
    at(300 + 3 * 1500, () => setPhase('done'));
  };

  const device = [
    { label: 'Device', value: 'MacBook Pro 14" (2024)' },
    { label: 'Asset tag', value: <span className="hm-mono">ASSET-48213</span> },
    { label: 'Last seen', value: 'SFO Terminal 2 · 08:42' },
    { label: 'Encryption', value: 'FileVault on' },
    { label: 'Deliver to', value: hotel ? 'Hotel Nikko, SF' : 'Your office', changed: hotel },
  ];
  const message = phase === 'done'
    ? <>Done. Your accounts are secure, the laptop is {lockOnly ? 'locked and being tracked' : 'queued for a wipe the moment it comes online'}, and a replacement is on its way. I’ve logged it as <b className="hm-mono">RITM0048213</b>.</>
    : phase === 'running'
      ? <>Working on it with Security, Endpoint and IT Services. You can keep going, I’ll let you know when it’s done.</>
      : <>I’ve drafted a plan with three teams. Two steps are ready. The wipe can’t be undone, so it needs your OK first.</>;

  return (
    <SidebarProvider storageKey="mitra-home-sidebar">
      <ThemeProvider brand="mitra" mode={mode} className="hm">
        <Sidebar label="Mitra" appearance="brand">
          <SidebarHeader>
            <span className="hm-logo"><AgentMark size="md" state={phase === 'running' ? 'working' : 'idle'} /><span className="hm-logo-word">mitra</span></span>
            <SidebarTrigger />
          </SidebarHeader>
          <div className="hm-cta"><Button variant="highlight" iconStart={I.plus}>New request</Button></div>
          <SidebarContent>
            <SidebarSection>
              <SidebarItem label="My workspace" icon={I.grid} active />
              <SidebarItem label="My tasks" icon={I.tasks} badge={8} />
              <SidebarItem label="My requests" icon={I.folder} badge={3} />
              <SidebarItem label="Explore services" icon={I.compass} />
            </SidebarSection>
            <SidebarSection title="Recent">
              <SidebarItem label="Stolen laptop" icon={I.laptop}
                status={phase === 'running' ? 'working' : phase === 'done' ? 'success' : 'attention'}
                statusLabel={phase === 'running' ? 'Running' : phase === 'done' ? 'Done' : pending ? 'Needs your review' : 'Ready to launch'} />
              <SidebarItem label="Access to Figma" icon={I.folder} status="success" statusLabel="Done" />
              <SidebarItem label="Expense: client dinner" icon={I.folder} />
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <SidebarSection>
              <SidebarItem label="Help and resources" icon={I.help} />
            </SidebarSection>
          </SidebarFooter>
        </Sidebar>

        <div className="hm-body">
          <TopBar mode={mode} setMode={setMode} title="Stolen laptop" />
          <div className="hm-scroll">
            <main className="hm-main">
              <PageHeader eyebrow="Your work, handled" meta="Tuesday, 8 December" title="Let’s get you back to work." subtitle="Tell Mitra what happened. It plans the steps with every team, and you make the calls." />

              <AskEcho onEdit={() => setText('My laptop was stolen at the airport this morning')}>My laptop was stolen at the airport this morning.</AskEcho>

              <AgentByline context="Working with Security, Endpoint and IT Services" state={phase === 'running' ? 'working' : 'idle'}>{message}</AgentByline>

              <PlanCard
                title={phase === 'done' ? 'You’re covered' : 'Back up and running'}
                meta={['Stolen laptop', 'MacBook Pro 14"', 'Reported 09:12']}
                badge={phase === 'done' ? 'Launched' : phase === 'running' ? 'Running' : 'Draft plan'}
                noteIcon={I.clock}
                note={phase === 'done' ? 'Done in 5 seconds · RITM0048213' : 'About 40 minutes saved'}
                progress={progress}
                action={phase === 'done'
                  ? <Button variant="highlight" iconEnd={I.ext}>Open the request</Button>
                  : <Button variant="highlight" iconEnd={I.arrow} isLoading={phase === 'running'} onPress={launch}>{pending ? 'Review and launch' : 'Launch plan'}</Button>}
              >
                {steps.map((s, i) => (
                  <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel}
                    owner={s.owner} revision={s.rev} selected={selected === s.id}
                    onPress={phase === 'draft' ? () => setSelected(selected === s.id ? null : s.id) : undefined} />
                ))}
              </PlanCard>

              {selected === 'device' && steps.find((s) => s.id === 'device')!.status === 'review' && (
                <div ref={reviewRef} className="hm-review" key={nudge} data-nudge={nudge > 0 || undefined} role="region" aria-label="Review the wipe">
                  <IconTile tone="warning" size="lg">{I.laptop}</IconTile>
                  <div className="hm-review-text">
                    <b>A remote wipe erases everything on the laptop and can’t be undone.</b>
                    <span>Files in Google Drive and iCloud are safe. If the laptop turns up, it can be restored from backup in about an hour.</span>
                  </div>
                  <div className="hm-review-actions">
                    <Button variant="ghost" size="sm" onPress={toggleLockOnly}>Lock only</Button>
                    <Button variant="highlight" size="sm" onPress={approveWipe}>Approve wipe</Button>
                  </div>
                </div>
              )}
              {selected && selected !== 'device' && (
                <div className="hm-review" data-tone="info" role="region" aria-label="Step details">
                  <IconTile tone="neutral" size="lg">{steps.find((s) => s.id === selected)!.icon}</IconTile>
                  <div className="hm-review-text">
                    <b>{steps.find((s) => s.id === selected)!.title}</b>
                    <span>{selected === 'secure' ? 'Signs you out of Google, Slack, GitHub and 3 more. You’ll get a temporary password by text to the number ending 42.' : `Ordered from IT stock. ${hotel ? 'Courier to Hotel Nikko, room details from your trip.' : 'Courier to your office, desk 4.12.'} Your files restore on first sign-in.`}</span>
                  </div>
                  <div className="hm-review-actions"><Button variant="ghost" size="sm" onPress={() => setSelected(null)}>Close</Button></div>
                </div>
              )}

              {full && (
                <section className="hm-full" aria-label="Full plan">
                  <Eyebrow>Full plan · 9 actions</Eyebrow>
                  <ol>
                    <li><b>Security</b> Revoke 6 sessions (Google, Slack, GitHub, Zoom, Figma, VPN) · reset MFA · temporary password by SMS</li>
                    <li><b>Endpoint</b> {lockOnly ? 'Lock and track · keep wipe available for 72 hours' : 'Lock now · wipe when it next connects · remove from trusted devices'}</li>
                    <li><b>IT Services</b> Reserve MacBook Pro 14" from stock · restore profile · courier to {hotel ? 'Hotel Nikko by tomorrow 10:00' : 'your office by Thursday'}</li>
                    <li><b>Mitra</b> Open RITM request · attach police report placeholder · notify your manager</li>
                  </ol>
                </section>
              )}

              <div className="hm-chips">
                <Chip icon={I.hotel} selected={hotel} onPress={shipToHotel} disabled={phase !== 'draft'}>Ship it to my hotel</Chip>
                <Chip icon={I.lock} selected={lockOnly} onPress={toggleLockOnly} disabled={phase !== 'draft'}>Lock only, don’t wipe</Chip>
                <Chip icon={I.list} selected={full} onPress={() => setFull((f) => !f)}>Show the full plan</Chip>
              </div>

              <form className="hm-composer" onSubmit={(e) => { e.preventDefault(); setText(''); }}>
                <textarea rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you need help with?" aria-label="Ask Mitra" />
                <div className="hm-composer-row">
                  <button type="button" className="hm-iconbtn" aria-label="Attach a file">{I.clip}</button>
                  <span className="hm-connected">Connected to ServiceNow, Okta and Jamf</span>
                  <span className="hm-grow" />
                  <kbd className="hm-kbd">↵</kbd>
                  <button type="submit" className="hm-send" aria-label="Send" disabled={!text.trim()}>{I.up}</button>
                </div>
              </form>
            </main>

            <aside className="hm-aside" aria-label="In this request">
              <div className="hm-aside-head"><h2>In this request</h2></div>
              <StatCard eyebrow={phase === 'done' ? 'Resolved' : 'Live request'} title={phase === 'done' ? <>All three teams done.<br />You’re covered.</> : <>One stolen laptop.<br />Three teams on it.</>}>
                <Stat value={3} label="Teams connected" />
                <Stat value={phase === 'done' ? 0 : pending} label="Review needed" />
              </StatCard>

              <section className="hm-aside-sec">
                <div className="hm-aside-row"><Eyebrow>The device</Eyebrow></div>
                <KeyValueList items={device} />
              </section>

              <section className="hm-aside-sec">
                <Eyebrow>Working together</Eyebrow>
                <TeamList teams={[
                  { name: 'Security', role: 'Accounts and sign-in', icon: I.shield, state: teams[0] },
                  { name: 'Endpoint', role: 'Device lock and wipe', icon: I.device, state: teams[1] },
                  { name: 'IT Services', role: 'Replacement hardware', icon: I.wrench, state: teams[2] },
                ]} />
              </section>

              <ControlNote>Nothing runs until you launch. The wipe needs your explicit OK, and every action is logged to the request.</ControlNote>
            </aside>
          </div>
        </div>
      </ThemeProvider>
    </SidebarProvider>
  );
}

const meta: Meta<typeof Home> = {
  title: 'Showcase/Mitra home',
  component: Home,
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'One request becomes a plan across three teams. Try the chips, open a step, approve the wipe, then launch. Switch light and dark in the top bar.' } },
  },
};
export default meta;
export const Light: StoryObj<typeof Home> = { args: { initialMode: 'light' } };
export const Dark: StoryObj<typeof Home> = { args: { initialMode: 'dark' } };

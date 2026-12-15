import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ThemeProvider, Tag, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem, SidebarTrigger, useSidebar,
} from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { AppProvider, LENSES, PEOPLE, useApp, type Lens, type Persona } from './store';
import { Guide, PersonaSelect } from './parts';
import { AskDrawer, IntentBar, Ticker } from './intent';
import { ThinkingLens, HomeLens, ConciergeLens, WorkbenchLens } from './lenses-people';
import { SituationsLens, AgentsLens, CommandLens, ChangeLens, PlatformLens, BriefingLens } from './lenses-it';
import '../home/home.css';
import '../itsm/itsm.css';
import './app.css';
import './intent.css';

/*
 * Illuminaite at Brightwater, structured the client's way: no modules, one set of "lenses"
 * per person. Our flows (approve, run, exception, undo) run through it on one shared live state.
 */

const ICON: Record<Lens, ReactNode> = {
  thinking: I.compass, home: I.grid, concierge: I.help, workbench: I.tasks, command: I.pulse,
  situations: I.siren, agents: I.users, change: I.route, platform: I.server, briefing: I.chart,
};
const VIEW: Record<Lens, () => ReactNode> = {
  thinking: ThinkingLens, home: HomeLens, concierge: ConciergeLens, workbench: WorkbenchLens, command: CommandLens,
  situations: SituationsLens, agents: AgentsLens, change: ChangeLens, platform: PlatformLens, briefing: BriefingLens,
};

function Top({ mode, setMode }: { mode: 'light' | 'dark'; setMode: (m: 'light' | 'dark') => void }) {
  const s = useSidebar();
  return (
    <header className="hm-top in-top">
      {s.isMobile && <SidebarTrigger />}
      <IntentBar />
      <Ticker />
      <span className="hm-grow" />
      <Tag tone="warning">Simulated · sample data</Tag>
      <PersonaSelect />
      <div className="hm-mode" role="group" aria-label="Theme">
        <button type="button" aria-pressed={mode === 'light'} aria-label="Light theme" onClick={() => setMode('light')}>{I.sun}</button>
        <button type="button" aria-pressed={mode === 'dark'} aria-label="Dark theme" onClick={() => setMode('dark')}>{I.moon}</button>
      </div>
    </header>
  );
}

function Nav() {
  const { persona, lens, go, decisions, tom, s204 } = useApp();
  const mine = LENSES.filter((l) => PEOPLE[persona].lenses.includes(l.id));
  const groups = persona === 'tour' ? [...new Set(mine.map((l) => l.group))] : ['Your lenses'];
  const badge: Partial<Record<Lens, number>> = { agents: decisions.filter((d) => d.state === 'pending').length, workbench: tom.status === 'exception' ? 1 : undefined, home: tom.status === 'approval' ? 1 : undefined } as Partial<Record<Lens, number>>;
  return (
    <SidebarContent>
      {groups.map((g) => (
        <SidebarSection key={g} title={g}>
          {mine.filter((l) => persona !== 'tour' || l.group === g).map((l) => (
            <SidebarItem key={l.id} label={l.label} icon={ICON[l.id]} active={lens === l.id} onPress={() => go(l.id)} badge={badge[l.id] || undefined}
              status={l.id === 'situations' ? (s204 === 'fixed' ? 'success' : s204 === 'fixing' ? 'working' : 'attention') : undefined}
              statusLabel={l.id === 'situations' ? (s204 === 'fixed' ? 'Resolved' : 'One situation active') : undefined} />
          ))}
        </SidebarSection>
      ))}
    </SidebarContent>
  );
}

function Shell({ initialMode }: { initialMode: 'light' | 'dark' }) {
  const [mode, setMode] = useState(initialMode);
  const [ask, setAsk] = useState(false);
  const { persona, lens } = useApp();
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); }, [lens, persona]);
  const me = PEOPLE[persona];
  const View = VIEW[lens];
  return (
    <SidebarProvider storageKey="illuminaite-intent-sidebar">
      <ThemeProvider brand="illuminaite" mode={mode} className="hm">
        <Sidebar label="Illuminaite" appearance="brand">
          <SidebarHeader>
            <span className="hm-logo"><AgentMark size="md" /><span className="hm-logo-word">illuminaite</span></span>
            <SidebarTrigger />
          </SidebarHeader>
          <Nav />
          <SidebarFooter>
            {persona === 'tour'
              ? <p className="in-railfoot">In the product, each person sees only their own lenses. Switch “View as” to try it.</p>
              : <div className="ap-me"><span className="hm-avatar">{me.initials}</span><span><b>{me.name}</b><small>{me.title}</small></span></div>}
          </SidebarFooter>
        </Sidebar>
        <div className="hm-body">
          <Top mode={mode} setMode={setMode} />
          <div className="it-scroll" ref={scroller}>
            <Guide />
            <main key={`${persona}-${lens}`} className="in-main"><View /></main>
          </div>
          <button type="button" className="in-askbtn" aria-expanded={ask} onClick={() => setAsk(true)}><AgentMark size="sm" />Ask Illuminaite</button>
          <AskDrawer open={ask} onClose={() => setAsk(false)} />
        </div>
      </ThemeProvider>
    </SidebarProvider>
  );
}

function App({ persona = 'tour', lens, initialMode = 'light' }: { persona?: Persona; lens?: Lens; initialMode?: 'light' | 'dark' }) {
  return <AppProvider initialPersona={persona} initialLens={lens} key={`${persona}-${lens}`}><Shell initialMode={initialMode} /></AppProvider>;
}

const meta: Meta<typeof App> = {
  title: 'Archive/Showcase/Illuminaite app',
  component: App,
  argTypes: {
    persona: { control: 'select', options: Object.keys(PEOPLE) },
    lens: { control: 'select', options: LENSES.map((l) => l.id) },
    initialMode: { control: 'inline-radio', options: ['light', 'dark'] },
  },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'Illuminaite at Brightwater, a fictional UK charity of 2,400 people, organised as the client’s Intent prototype: no modules, each person sees their own lenses. Priya (Fundraising Lead), Jordan (service desk), Marcus (IT Operations), Aisha (platform owner) and Helen (CIO) share one live state. Follow the Demo bar to take one day of work across all of them.' } },
  },
};
export default meta;
type S = StoryObj<typeof App>;
export const Tour: S = { name: 'Tour: every lens', args: { persona: 'tour' } };
export const Priya: S = { name: 'Priya, Fundraising Lead', args: { persona: 'priya' } };
export const Jordan: S = { name: 'Jordan, service desk', args: { persona: 'jordan' } };
export const Marcus: S = { name: 'Marcus, IT Operations', args: { persona: 'marcus' } };
export const Aisha: S = { name: 'Aisha, platform owner', args: { persona: 'aisha' } };
export const Helen: S = { name: 'Helen, CIO', args: { persona: 'helen' } };
export const PriyaDark: S = { name: 'Priya (dark)', args: { persona: 'priya', initialMode: 'dark' } };
export const MarcusDark: S = { name: 'Marcus, Situations (dark)', args: { persona: 'marcus', lens: 'situations', initialMode: 'dark' } };

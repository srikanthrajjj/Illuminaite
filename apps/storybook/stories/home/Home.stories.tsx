import type { Meta, StoryObj } from '@storybook/react-vite';
import { useCallback, useState, type ComponentType, type ReactNode } from 'react';
import {
  ThemeProvider, Button, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem, SidebarTrigger,
} from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I, TopBar, type ScenarioProps, type ScenarioStatus } from './shell';
import { MajorIncident } from './scenarios/MajorIncident';
import { SlaInsights } from './scenarios/SlaInsights';
import { AccessRequest } from './scenarios/AccessRequest';
import { StolenLaptop } from './scenarios/StolenLaptop';
import './home.css';

/*
 * Illuminaite home: four everyday jobs in one shell. Each keeps running when you switch away,
 * and the Recent list shows its live state.
 */

type Id = 'incident' | 'sla' | 'access' | 'laptop';
const SCENARIOS: { id: Id; label: string; icon: ReactNode; crumbs: string[]; C: ComponentType<ScenarioProps> }[] = [
  { id: 'incident', label: 'Checkout outage, EU', icon: I.siren, crumbs: ['Incidents', 'INC-4127'], C: MajorIncident },
  { id: 'sla', label: 'SLA breaches this week', icon: I.chart, crumbs: ['Insights', 'Service levels'], C: SlaInsights },
  { id: 'access', label: 'Salesforce access', icon: I.key, crumbs: ['Requests', 'Software access'], C: AccessRequest },
  { id: 'laptop', label: 'Stolen laptop', icon: I.laptop, crumbs: ['Requests', 'Stolen laptop'], C: StolenLaptop },
];

function Home({ initialMode = 'light', scenario = 'incident' }: { initialMode?: 'light' | 'dark'; scenario?: Id }) {
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [current, setCurrent] = useState<Id>(scenario);
  const [status, setStatus] = useState<Partial<Record<Id, ScenarioStatus>>>({});
  const report = useCallback((id: Id) => (s: ScenarioStatus) => setStatus((all) => ({ ...all, [id]: s })), []);
  const [reporters] = useState(() => Object.fromEntries(SCENARIOS.map((s) => [s.id, report(s.id)])) as Record<Id, (s: ScenarioStatus) => void>);
  const cur = SCENARIOS.find((s) => s.id === current)!;
  const anyWorking = Object.values(status).some((s) => s?.status === 'working');

  return (
    <SidebarProvider storageKey="illuminaite-home-sidebar">
      <ThemeProvider brand="illuminaite" mode={mode} className="hm">
        <Sidebar label="Illuminaite" appearance="brand">
          <SidebarHeader>
            <span className="hm-logo"><AgentMark size="md" state={anyWorking ? 'working' : 'idle'} /><span className="hm-logo-word">illuminaite</span></span>
            <SidebarTrigger />
          </SidebarHeader>
          <div className="hm-cta"><Button variant="highlight" iconStart={I.plus}>New request</Button></div>
          <SidebarContent>
            <SidebarSection>
              <SidebarItem label="My workspace" icon={I.grid} />
              <SidebarItem label="My tasks" icon={I.tasks} badge={8} />
              <SidebarItem label="My requests" icon={I.folder} badge={3} />
              <SidebarItem label="Explore services" icon={I.compass} />
            </SidebarSection>
            <SidebarSection title="Recent">
              {SCENARIOS.map((s) => (
                <SidebarItem key={s.id} label={s.label} icon={s.icon} active={current === s.id} onPress={() => setCurrent(s.id)}
                  status={status[s.id]?.status} statusLabel={status[s.id]?.label} />
              ))}
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <SidebarSection>
              <SidebarItem label="Help and resources" icon={I.help} />
            </SidebarSection>
          </SidebarFooter>
        </Sidebar>

        <div className="hm-body">
          <TopBar mode={mode} setMode={setMode} crumbs={cur.crumbs} />
          {SCENARIOS.map(({ id, C }) => (
            <div key={id} className="hm-scroll" hidden={id !== current}>
              <C onStatus={reporters[id]} />
            </div>
          ))}
        </div>
      </ThemeProvider>
    </SidebarProvider>
  );
}

const meta: Meta<typeof Home> = {
  title: 'Archive/Showcase/Illuminaite home',
  component: Home,
  argTypes: { scenario: { control: 'inline-radio', options: ['incident', 'sla', 'access', 'laptop'] }, initialMode: { control: 'inline-radio', options: ['light', 'dark'] } },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'Four everyday jobs in one shell: a P1 incident, an SLA question, an access request and a stolen laptop. Switch between them in Recent; each keeps running in the background. Press / to jump to the ask box.' } },
  },
};
export default meta;
type S = StoryObj<typeof Home>;
export const MajorIncidentLight: S = { name: 'Major incident', args: { scenario: 'incident', initialMode: 'light' } };
export const MajorIncidentDark: S = { name: 'Major incident (dark)', args: { scenario: 'incident', initialMode: 'dark' } };
export const SlaInsightsLight: S = { name: 'SLA insights', args: { scenario: 'sla', initialMode: 'light' } };
export const SlaInsightsDark: S = { name: 'SLA insights (dark)', args: { scenario: 'sla', initialMode: 'dark' } };
export const AccessRequestLight: S = { name: 'Access request', args: { scenario: 'access', initialMode: 'light' } };
export const AccessRequestDark: S = { name: 'Access request (dark)', args: { scenario: 'access', initialMode: 'dark' } };
export const Light: S = { name: 'Stolen laptop', args: { scenario: 'laptop', initialMode: 'light' } };
export const Dark: S = { name: 'Stolen laptop (dark)', args: { scenario: 'laptop', initialMode: 'dark' } };

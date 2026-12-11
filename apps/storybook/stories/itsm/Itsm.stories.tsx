import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import {
  ThemeProvider, Button, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem, SidebarTrigger,
} from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I, TopBar } from '../home/shell';
import { Dashboard } from './Dashboard';
import { IncidentFlow, type Stage } from './IncidentFlow';
import '../home/home.css';
import './itsm.css';

/*
 * Illuminaite ITSM: the service desk dashboard and the incident user flow in one shell.
 */

type View = 'desk' | 'flow';
function Itsm({ view: initialView = 'desk', initialMode = 'light', stage = 0 }: { view?: View; initialMode?: 'light' | 'dark'; stage?: Stage }) {
  const [mode, setMode] = useState<'light' | 'dark'>(initialMode);
  const [view, setView] = useState<View>(initialView);
  return (
    <SidebarProvider storageKey="illuminaite-itsm-sidebar">
      <ThemeProvider brand="illuminaite" mode={mode} className="hm">
        <Sidebar label="Illuminaite" appearance="brand">
          <SidebarHeader>
            <span className="hm-logo"><AgentMark size="md" /><span className="hm-logo-word">illuminaite</span></span>
            <SidebarTrigger />
          </SidebarHeader>
          <div className="hm-cta"><Button variant="highlight" iconStart={I.plus}>New incident</Button></div>
          <SidebarContent>
            <SidebarSection title="Service desk">
              <SidebarItem label="Dashboard" icon={I.grid} active={view === 'desk'} onPress={() => setView('desk')} />
              <SidebarItem label="Incidents" icon={I.siren} badge={9} active={view === 'flow'} onPress={() => setView('flow')} />
              <SidebarItem label="Requests" icon={I.folder} badge={14} />
              <SidebarItem label="Approvals" icon={I.tasks} badge={3} />
              <SidebarItem label="Problems" icon={I.pulse} />
              <SidebarItem label="Changes" icon={I.route} />
            </SidebarSection>
            <SidebarSection title="Illuminaite">
              <SidebarItem label="Knowledge" icon={I.book} />
              <SidebarItem label="Workflows" icon={I.wrench} />
              <SidebarItem label="Insights" icon={I.chart} />
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <SidebarSection><SidebarItem label="Help and resources" icon={I.help} /></SidebarSection>
          </SidebarFooter>
        </Sidebar>
        <div className="hm-body">
          <TopBar mode={mode} setMode={setMode} crumbs={view === 'desk' ? ['Service desk', 'Dashboard'] : ['Incidents', 'INC-4131']} />
          <div className="it-scroll">{view === 'desk' ? <Dashboard /> : <IncidentFlow initialStage={stage} />}</div>
        </div>
      </ThemeProvider>
    </SidebarProvider>
  );
}

const meta: Meta<typeof Itsm> = {
  title: 'Archive/Showcase/Illuminaite ITSM',
  component: Itsm,
  argTypes: {
    view: { control: 'inline-radio', options: ['desk', 'flow'] },
    initialMode: { control: 'inline-radio', options: ['light', 'dark'] },
    stage: { control: 'inline-radio', options: [0, 1, 2, 3, 4] },
  },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'Service desk dashboard and the incident flow: report, triage, plan and approve, run, resolve and learn. Illuminaite does the legwork; people decide where policy or confidence needs them.' } },
  },
};
export default meta;
type S = StoryObj<typeof Itsm>;
export const DeskLight: S = { name: 'Dashboard', args: { view: 'desk', initialMode: 'light' } };
export const DeskDark: S = { name: 'Dashboard (dark)', args: { view: 'desk', initialMode: 'dark' } };
export const Flow: S = { name: 'Incident flow', args: { view: 'flow', initialMode: 'light', stage: 0 } };
export const FlowDark: S = { name: 'Incident flow (dark)', args: { view: 'flow', initialMode: 'dark', stage: 0 } };

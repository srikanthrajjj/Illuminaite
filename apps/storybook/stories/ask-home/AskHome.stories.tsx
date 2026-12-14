import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { AskHome } from './AskHome';
import { AskSidebar } from './AskSidebar';
import { GROUPS, LINKS } from './AskHome';
import { DuoIcon, type DuoIconName } from './icons';

const meta: Meta<typeof AskHome> = {
  title: 'Prototype/Illuminaite',
  component: AskHome,
  parameters: { bleed: true, layout: 'fullscreen' },
  args: { name: 'Aisha Khan', initials: 'AK', collapsed: false },
};
export default meta;
type Story = StoryObj<typeof AskHome>;

/** Employee home: one question, one input, four starters. Type to see intent read live. */
export const Home: Story = { name: 'Aisha · Home' };

/** Sidebar collapsed to the icon rail. Hover or focus Services to open its flyout. */
export const RailSidebar: Story = { name: 'Aisha · Rail sidebar', args: { collapsed: true } };

/** Neutral charcoal dark mode, lime actions. Toggle with the moon button. */
export const DarkMode: Story = { name: 'Aisha · Home, dark', args: { mode: 'dark' } };

/** Dark, after asking. */
export const DarkVpnJourney: Story = { name: 'Aisha · VPN journey, dark', args: { mode: 'dark', initialAsk: 'My company VPN isn’t connecting. It keeps showing authentication failed.' } };

/** The VPN journey: questions, investigation panel, confirmed fix, verification. */
export const VpnJourneyStory: Story = { name: 'Aisha · VPN journey', args: { initialAsk: 'My company VPN isn’t connecting. It keeps showing authentication failed.' } };

/** My requests: personal tracker with metrics, filters and a calm list. */
export const MyRequestsPage: Story = { name: 'Aisha · My requests', args: { initialView: 'requests' } };

/** A request that needs the employee: detail panel open. Try "Add a reason". */
export const RequestDetail: Story = { name: 'Aisha · Request detail', args: { initialView: 'requests', initialRequest: 'R-2038' } };

/** My requests in dark mode with the VPN request open. */
export const MyRequestsDark: Story = { name: 'Aisha · My requests, dark', args: { initialView: 'requests', initialRequest: 'R-2041', mode: 'dark' } };

/** After asking: the layer checks, proposes a fix and waits for approval. */
export const AfterAsking: Story = { name: 'Aisha · After asking', args: { initialAsk: 'My laptop is really slow' } };

/** Sidebar on its own, both states side by side. */
/** Network support home for Rahul: queue, priority requests, network health. Switch persona from the avatar. */
export const NetworkWorkbench: Story = { name: 'Rahul · Home', args: { initialPersona: 'agent' } };

/** The R-2041 investigation workspace ("Review & take action"). */
export const NetworkCase: Story = { name: 'Rahul · Case R-2041', args: { initialPersona: 'agent', initialCase: true } };

/** Workbench in dark mode. */
export const MajorIncidentStory: Story = { name: 'Rahul · Major incident MI-0042', args: { initialPersona: 'agent', initialIncident: true } };

/** Rahul's queue: requests assigned to him, most urgent SLA first. */
export const NetworkQueue: Story = { name: 'Rahul · My queue', args: { initialPersona: 'agent', initialAgentPage: 'queue', welcome: false } };

/** Escalations to Rahul and the Network team. */
export const NetworkEscalations: Story = { name: 'Rahul · Escalations', args: { initialPersona: 'agent', initialAgentPage: 'escalations', welcome: false } };

export const NetworkWorkbenchDark: Story = { name: 'Rahul · Home, dark', args: { initialPersona: 'agent', mode: 'dark' } };

/** Daniel Price, platform admin: attention-led Overview with the same ask bar and docked Illuminaite panel. */
export const AdminOverview: Story = { name: 'Daniel · Admin overview', args: { initialPersona: 'admin' } };
/** AI agents: Suggest / Ask first / Do it per action, guardrails, recent runs. */
export const AdminAgents: Story = { name: 'Daniel · AI agents', args: { initialPersona: 'admin', initialAdminPage: 'agents', welcome: false } };
/** Describe a rule, preview its impact on last week, then pilot or turn it on. */
export const AdminRules: Story = { name: 'Daniel · Rules & workflows', args: { initialPersona: 'admin', initialAdminPage: 'rules', welcome: false } };
/** Every change by people or Illuminaite, with Undo. */
export const AdminAudit: Story = { name: 'Daniel · Audit log', args: { initialPersona: 'admin', initialAdminPage: 'audit', welcome: false } };
/** One box; the incident form fills itself and checks for duplicates. */
export const AdminIncident: Story = { name: 'Daniel · New incident', args: { initialPersona: 'admin', initialAdminPage: 'incident', welcome: false } };
/** Incidents: saved views, lean columns, and the MI-0042 grouping line. */
export const AdminIncidents: Story = { name: 'Daniel · Incidents', args: { initialPersona: 'admin', initialAdminPage: 'incidents', welcome: false } };
/** Problems: suggested problem, linked-incident trend. Open PRB-0412 for the record layout. */
export const AdminProblems: Story = { name: 'Daniel · Problems', args: { initialPersona: 'admin', initialAdminPage: 'problems', welcome: false } };
export const AdminOverviewDark: Story = { name: 'Daniel · Admin overview, dark', args: { initialPersona: 'admin', mode: 'dark' } };

export const Sidebar: StoryObj = {
  render: function SidebarPair() {
    const [a, setA] = useState('home');
    return (
      <div className="ah" style={{ gridTemplateColumns: 'auto auto', justifyContent: 'center', gap: 80 }}>
        <AskSidebar collapsed onCollapsedChange={() => {}} links={LINKS} groups={GROUPS} active={a} onNavigate={setA} workspace={{ name: 'Aisha Khan', initial: 'AK', title: 'Fundraising Lead' }} />
        <AskSidebar collapsed={false} onCollapsedChange={() => {}} links={LINKS} groups={GROUPS} active={a} onNavigate={setA} workspace={{ name: 'Aisha Khan', initial: 'AK', title: 'Fundraising Lead' }} />
      </div>
    );
  },
};

const names = Object.keys(DuoIcon) as DuoIconName[];
const Sheet = ({ dark }: { dark?: boolean }) => (
  <div className="duo-sheet" data-dark={dark || undefined}>
    <h2>Duotone icons{dark ? ', dark' : ''}</h2>
    <p>24px grid, filled shapes. Forest carries the meaning, sage is the body. Colours are CSS variables (--duo-a, --duo-b).</p>
    {names.map((n) => { const I = DuoIcon[n]; return <figure key={n}><I size={32} /><figcaption>{n}</figcaption></figure>; })}
  </div>
);
/** The custom icon set, coded to match the sidebar reference. */
export const Icons: StoryObj = { render: () => <Sheet /> };
export const IconsDark: StoryObj = { render: () => <Sheet dark /> };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import {
  ThemeProvider, Button, Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem, SidebarTrigger, useSidebar,
} from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { AppProvider, PEOPLE, useApp, type Role } from './store';
import { Guide, RoleSwitch } from './parts';
import { EmployeeView, ManagerView, DeskView, AdminView } from './views';
import '../home/home.css';
import '../itsm/itsm.css';
import './app.css';

/*
 * Illuminaite at Brightwater: one app, four people, shared live state.
 * Switch who you are viewing as; a request started by one person moves to the next.
 */

const NAV: Record<Role, { label: string; icon: ReactNode; badge?: number }[]> = {
  employee: [{ label: 'Home', icon: I.grid }, { label: 'My requests', icon: I.folder }, { label: 'Help articles', icon: I.book }],
  manager: [{ label: 'Home', icon: I.grid }, { label: 'Approvals', icon: I.tasks }, { label: 'My team', icon: I.users }, { label: 'My requests', icon: I.folder }],
  desk: [{ label: 'Desk', icon: I.grid }, { label: 'Queue', icon: I.list }, { label: 'Situations', icon: I.pulse }, { label: 'Knowledge', icon: I.book }],
  admin: [{ label: 'Overview', icon: I.chart }, { label: 'Workflows', icon: I.route }, { label: 'Autonomy and rules', icon: I.shield }, { label: 'Audit log', icon: I.list }, { label: 'Connections', icon: I.cloud }],
};
const CRUMB: Record<Role, string> = { employee: 'Home', manager: 'Home', desk: 'Service desk', admin: 'IT overview' };

function Top({ mode, setMode }: { mode: 'light' | 'dark'; setMode: (m: 'light' | 'dark') => void }) {
  const s = useSidebar();
  const { role } = useApp();
  return (
    <header className="hm-top">
      {s.isMobile && <SidebarTrigger />}
      <nav className="hm-crumb" aria-label="Breadcrumb"><span className="hm-crumb-part">Brightwater<span aria-hidden className="hm-crumb-sep">/</span></span><b>{CRUMB[role]}</b></nav>
      <span className="hm-grow" />
      <RoleSwitch />
      <div className="hm-mode" role="group" aria-label="Theme">
        <button type="button" aria-pressed={mode === 'light'} aria-label="Light theme" onClick={() => setMode('light')}>{I.sun}</button>
        <button type="button" aria-pressed={mode === 'dark'} aria-label="Dark theme" onClick={() => setMode('dark')}>{I.moon}</button>
      </div>
    </header>
  );
}

function Shell({ initialMode }: { initialMode: 'light' | 'dark' }) {
  const [mode, setMode] = useState(initialMode);
  const { role } = useApp();
  const me = PEOPLE[role];
  return (
    <SidebarProvider storageKey="illuminaite-app-sidebar">
      <ThemeProvider brand="illuminaite" mode={mode} className="hm">
        <Sidebar label="Illuminaite" appearance="brand">
          <SidebarHeader>
            <span className="hm-logo"><AgentMark size="md" /><span className="hm-logo-word">illuminaite</span></span>
            <SidebarTrigger />
          </SidebarHeader>
          <div className="hm-cta"><Button variant="highlight" iconStart={I.plus}>{role === 'admin' ? 'New workflow' : role === 'desk' ? 'New incident' : 'Ask for something'}</Button></div>
          <SidebarContent>
            <SidebarSection title={role === 'admin' ? 'Administration' : role === 'desk' ? 'Service desk' : 'Brightwater IT'}>
              {NAV[role].map((n, i) => <SidebarItem key={n.label} label={n.label} icon={n.icon} active={i === 0} />)}
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <div className="ap-me"><span className="hm-avatar">{me.initials}</span><span><b>{me.name}</b><small>{me.title}</small></span></div>
          </SidebarFooter>
        </Sidebar>
        <div className="hm-body">
          <Top mode={mode} setMode={setMode} />
          <div className="it-scroll">
            <Guide />
            {role === 'employee' && <EmployeeView />}
            {role === 'manager' && <ManagerView />}
            {role === 'desk' && <DeskView />}
            {role === 'admin' && <AdminView />}
          </div>
        </div>
      </ThemeProvider>
    </SidebarProvider>
  );
}

function App({ role = 'employee', initialMode = 'light' }: { role?: Role; initialMode?: 'light' | 'dark' }) {
  return <AppProvider initialRole={role} key={role}><Shell initialMode={initialMode} /></AppProvider>;
}

const meta: Meta<typeof App> = {
  title: 'Showcase/Illuminaite app',
  component: App,
  argTypes: { role: { control: 'inline-radio', options: ['employee', 'manager', 'desk', 'admin'] }, initialMode: { control: 'inline-radio', options: ['light', 'dark'] } },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: { description: { component: 'Illuminaite at Brightwater, a fictional UK charity of 2,400 people. Four people share one live state: Priya (employee), Arjun (manager), Meera (service desk) and Karthik (Head of IT). Use "Viewing as" to follow a request from one person to the next.' } },
  },
};
export default meta;
type S = StoryObj<typeof App>;
export const Employee: S = { name: 'Priya, employee', args: { role: 'employee' } };
export const Manager: S = { name: 'Arjun, manager', args: { role: 'manager' } };
export const Desk: S = { name: 'Meera, service desk', args: { role: 'desk' } };
export const Admin: S = { name: 'Karthik, Head of IT', args: { role: 'admin' } };
export const EmployeeDark: S = { name: 'Priya, employee (dark)', args: { role: 'employee', initialMode: 'dark' } };
export const AdminDark: S = { name: 'Karthik, Head of IT (dark)', args: { role: 'admin', initialMode: 'dark' } };

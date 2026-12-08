import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Sidebar, SidebarProvider, SidebarHeader, SidebarFooter, SidebarContent, SidebarSection, SidebarItem,
  SidebarTrigger, SidebarSearch, SidebarSkeleton, useSidebar, type SidebarItemStatus,
} from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { Icons } from './icons';
import './sidebar-demo.css';

interface DemoProps {
  defaultCollapsed?: boolean;
  resizable?: boolean;
  peekOnHover?: boolean;
  loading?: boolean;
  dir?: 'ltr' | 'rtl';
  manyRuns?: boolean;
  mobile?: boolean;
}

const RUNS: { id: string; label: string; status?: SidebarItemStatus; statusLabel?: string; desc: string }[] = [
  { id: 'r1', label: 'Checkout is failing in EU-West', status: 'working', statusLabel: 'Working', desc: 'Working · step 3 of 5' },
  { id: 'r2', label: 'Create change for TLS certificate renewal on payments-gw', status: 'attention', statusLabel: 'Waiting on Priya', desc: 'Waiting on Priya Nair' },
  { id: 'r3', label: 'Summarise P1s from the last 24 hours', status: 'success', statusLabel: 'Done', desc: 'Done · 4 incidents' },
  { id: 'r4', label: 'Reassign stale tickets in Network', status: 'error', statusLabel: 'Needs you', desc: 'Permission denied · 1 step' },
  { id: 'r5', label: 'Draft a status update for Payments', desc: 'Yesterday' },
];

function MainArea({ children }: { children?: ReactNode }) {
  const s = useSidebar();
  return (
    <main className="sbd-main">
      <header className="sbd-top">
        <span className="sbd-mobile-trigger"><SidebarTrigger /></span>
        <b>Checkout is failing in EU-West</b>
        <span className="sbd-muted">{s.isMobile ? 'Drawer' : s.collapsed ? 'Rail' : `${s.width}px`}</span>
      </header>
      <div className="sbd-body">
        {children ?? (
          <div className="sbd-hint">
            <p><b>Try it:</b></p>
            <ul>
              <li>Drag the edge to resize. Drag past the minimum to snap to the rail. Double-click the edge to reset.</li>
              <li>Collapse with the button or <kbd>{s.shortcutLabel}</kbd>. Hover the rail to peek.</li>
              <li>Type in Filter. Arrow keys move through items. Escape clears.</li>
              <li>Watch Approvals: the badge ticks up every few seconds.</li>
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}

function Demo({ defaultCollapsed = false, resizable = true, peekOnHover = true, loading = false, dir = 'ltr', manyRuns = false, mobile = false }: DemoProps) {
  const [active, setActive] = useState('r1');
  const [query, setQuery] = useState('');
  const [approvals, setApprovals] = useState(3);
  const [runs, setRuns] = useState(RUNS);

  useEffect(() => {
    const t = setInterval(() => setApprovals((n) => (n >= 120 ? 3 : n + (n > 9 ? 37 : 1))), 3500);
    return () => clearInterval(t);
  }, []);
  // The working run finishes after a while, to show live status changes.
  useEffect(() => {
    const t = setTimeout(() => setRuns((r) => r.map((x) => (x.id === 'r1' ? { ...x, status: 'success', statusLabel: 'Done', desc: 'Done · INC-2041' } : x))), 9000);
    return () => clearTimeout(t);
  }, []);

  const list: typeof RUNS = manyRuns ? [...runs, ...Array.from({ length: 18 }, (_, i) => ({ id: `h${i}`, label: `Run ${i + 6}: weekly queue review ${i % 3 === 0 ? 'for Service Desk EMEA and APAC' : ''}`, desc: `${i + 2} days ago` }))] : runs;
  const item = (id: string, label: string, icon: ReactNode, extra: Partial<ComponentProps<typeof SidebarItem>> = {}) => (
    <SidebarItem key={id} label={label} icon={icon} active={active === id} onPress={() => setActive(id)} {...extra} />
  );

  return (
    <div className="sbd" dir={dir} data-mobile-preview={mobile || undefined}>
      <SidebarProvider defaultCollapsed={defaultCollapsed} mobileQuery={mobile ? '(min-width: 0px)' : undefined}>
        <Sidebar label="Illuminaite" resizable={resizable} peekOnHover={peekOnHover} query={query}>
          <SidebarHeader>
            <button type="button" className="sbd-ws" data-sb-focus="">
              <AgentMark size="md" />
              <span className="sbd-ws-text"><b>Illuminaite</b><span>Payments workspace</span></span>
              <span className="sbd-ws-chev">{Icons.updown}</span>
            </button>
            <SidebarTrigger />
          </SidebarHeader>
          <SidebarSearch value={query} onChange={setQuery} placeholder="Filter" />
          <SidebarContent emptyFilter={<>No items match “{query}”</>}>
            <SidebarSection>
              {item('new', 'New run', Icons.plus, { shortcut: 'N' })}
              {item('home', 'Home', Icons.home)}
              {item('approvals', 'Approvals', Icons.approve, { badge: approvals, shortcut: 'G A' })}
              {item('inbox', 'Inbox', Icons.inbox, { badge: 0 })}
            </SidebarSection>
            <SidebarSection title="Runs" collapsible action={<button type="button" className="sbd-icon-btn" aria-label="New run">{Icons.plus}</button>}>
              {loading ? <SidebarSkeleton rows={4} /> : list.map((r) => item(r.id, r.label, Icons.runs, {
                status: r.status,
                statusLabel: r.statusLabel,
                description: r.desc,
                trailing: <button type="button" className="sbd-icon-btn" aria-label={`More for ${r.label}`}>{Icons.more}</button>,
              }))}
            </SidebarSection>
            <SidebarSection title="Records" collapsible>
              {item('incidents', 'Incidents', Icons.incident, { badge: 12 })}
              {item('changes', 'Changes', Icons.change)}
              <SidebarItem label="Saved views" icon={Icons.view} defaultOpen>
                {item('v1', 'My open P1s', Icons.view)}
                {item('v2', 'EU-West incidents', Icons.view, { badge: 4 })}
                {item('v3', 'Changes this week', Icons.view)}
              </SidebarItem>
              {item('kb', 'Knowledge', Icons.book)}
              {item('reports', 'Reports', Icons.chart, { disabled: true, statusLabel: 'Needs the reports role' })}
            </SidebarSection>
            <SidebarSection title="Pinned" collapsible defaultOpen={false}>
              {item('p1', 'Payments SRE on-call', Icons.users)}
              {item('p2', 'CAB calendar', Icons.pin)}
            </SidebarSection>
          </SidebarContent>
          <SidebarFooter>
            <button type="button" className="sbd-user" data-sb-focus="">
              <span className="sbd-avatar">SR</span>
              <span className="sbd-ws-text"><b>Srikanth R</b><span>Payments SRE</span></span>
            </button>
          </SidebarFooter>
        </Sidebar>
        <MainArea />
      </SidebarProvider>
    </div>
  );
}

const meta = {
  title: 'Core/Sidebar',
  component: Demo,
  args: { defaultCollapsed: false, resizable: true, peekOnHover: true, loading: false, dir: 'ltr', manyRuns: false, mobile: false },
  argTypes: { dir: { control: 'inline-radio', options: ['ltr', 'rtl'] } },
  parameters: {
    layout: 'fullscreen', bleed: true,
    docs: {
      description: {
        component:
          'Navigation that collapses to an icon rail, peeks open on hover, resizes by drag with snap-to-rail, and becomes a drawer on small screens. ' +
          'Items have a sliding active indicator, a hover follower, live run status, animated badges, nested groups and type-to-filter. ' +
          'Keyboard: arrow keys, Home and End move through items; the edge handle resizes with arrows (Shift for bigger steps); Cmd or Ctrl + \\ toggles. ' +
          'Wrap the layout in `SidebarProvider` so a `SidebarTrigger` in a top bar can drive it. Pass `storageKey` to remember width and state.',
      },
    },
  },
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Rail: Story = { args: { defaultCollapsed: true } };
export const Loading: Story = { args: { loading: true } };
export const LongList: Story = { name: 'Long list and scroll edges', args: { manyRuns: true } };
export const RightToLeft: Story = { name: 'Right to left', args: { dir: 'rtl' } };
export const MobileDrawer: Story = { name: 'Mobile drawer', args: { mobile: true } };

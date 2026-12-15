import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Sidebar, SidebarContent, SidebarItem, SidebarSearch, SidebarSection, SidebarTrigger } from './Sidebar';

function Demo({ collapsed }: { collapsed?: boolean }) {
  const [q, setQ] = useState('');
  return (
    <Sidebar defaultCollapsed={collapsed} query={q} shortcut={false}>
      <SidebarTrigger />
      <SidebarSearch value={q} onChange={setQ} />
      <SidebarContent emptyFilter="No matches">
        <SidebarSection title="Main">
          <SidebarItem label="Home" active />
          <SidebarItem label="Approvals" badge={140} />
          <SidebarItem label="Reports" disabled />
        </SidebarSection>
        <SidebarSection title="Records">
          <SidebarItem label="Saved views">
            <SidebarItem label="EU-West incidents" />
          </SidebarItem>
        </SidebarSection>
      </SidebarContent>
    </Sidebar>
  );
}

describe('Sidebar', () => {
  it('marks the active item and caps badges at 99+', () => {
    render(<Demo />);
    expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('99+')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approvals, 140 new' })).toBeTruthy();
  });

  it('collapses to a rail and back with the trigger', () => {
    const { container } = render(<Demo />);
    const root = container.querySelector('.ill-sb')!;
    expect(root.getAttribute('data-state')).toBe('open');
    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(root.getAttribute('data-state')).toBe('rail');
    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(root.getAttribute('data-state')).toBe('open');
  });

  it('filters items, opens groups that contain a match, and shows an empty state', () => {
    const { container } = render(<Demo />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'eu-west' } });
    expect(screen.queryByRole('button', { name: 'Home' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Saved views' }).getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('mark')?.textContent).toBe('EU-West');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByRole('status').textContent).toBe('No matches');
  });

  it('toggles nested groups and blocks disabled items', () => {
    render(<Demo />);
    const group = screen.getByRole('button', { name: 'Saved views' });
    expect(group.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(group);
    expect(group.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Reports' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('resizes with the keyboard and collapses below the minimum', () => {
    const { container } = render(<Demo />);
    const handle = screen.getByRole('separator', { name: 'Resize sidebar' });
    expect(handle.getAttribute('aria-valuenow')).toBe('264');
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(handle.getAttribute('aria-valuenow')).toBe('280');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(handle.getAttribute('aria-valuenow')).toBe('208');
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(container.querySelector('.ill-sb')!.getAttribute('data-state')).toBe('rail');
  });

  it('labels items by name in the rail so icons stay accessible', () => {
    render(<Demo collapsed />);
    expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Expand sidebar' }).getAttribute('aria-expanded')).toBe('false');
  });
});

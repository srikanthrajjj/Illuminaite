import { render, screen } from '@testing-library/react';
import { BarList, DataTable, ActivityFeed } from '../index.js';

describe('BarList', () => {
  it('labels every row with its value and shows a legend only with a comparison or target', () => {
    const { container, rerender } = render(<BarList label="Breach rate" items={[{ label: 'A', value: 30 }, { label: 'B', value: 9 }]} format={(v) => `${v}%`} />);
    expect(screen.getByRole('figure', { name: 'Breach rate' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((r) => r.getAttribute('aria-label'))).toEqual(['A: 30%', 'B: 9%']);
    expect(container.querySelector('.ill-bars__legend')).toBeNull();
    rerender(<BarList label="Breach rate" items={[{ label: 'A', value: 30, previous: 14 }]} format={(v) => `${v}%`} showPrevious previousLabel="Last week" />);
    expect(container.querySelector('.ill-bars__legend')).not.toBeNull();
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toBe('A: 30%, last week 14%');
  });
  it('rounds the scale up with room for the value label', () => {
    const { container } = render(<BarList label="x" items={[{ label: 'A', value: 30 }]} target={{ value: 10, label: 'Target' }} format={(v) => `${v}`} />);
    const axis = [...container.querySelectorAll('.ill-bars__axis span')].map((s) => s.textContent);
    expect(axis).toEqual(['0', '10', '40']);
  });
});

describe('DataTable and ActivityFeed', () => {
  it('renders headers and rows', () => {
    render(<DataTable columns={[{ key: 'g', label: 'Group' }, { key: 'r', label: 'Rate', align: 'end' }]} rows={[{ g: 'Network', r: '30%' }]} />);
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['Group', 'Rate']);
    expect(screen.getByRole('cell', { name: '30%' }).getAttribute('data-align')).toBe('end');
  });
  it('announces new activity politely', () => {
    render(<ActivityFeed items={[{ id: 1, time: '10:18', text: 'Matched', tone: 'agent' }]} />);
    expect(screen.getByRole('list').getAttribute('aria-live')).toBe('polite');
  });
});

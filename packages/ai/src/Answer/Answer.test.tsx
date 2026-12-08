import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnswerCard, ApprovalChain, AskDock, Cite } from '../index.js';

describe('AnswerCard', () => {
  it('numbers sources in order and names citations', () => {
    render(<AnswerCard title="Answer" sources={[{ id: 'KB1', title: 'First' }, { id: 'KB2', title: 'Second' }]}><p>Claim<Cite n={2} /></p></AnswerCard>);
    expect(screen.getByRole('heading', { name: 'Answer' })).toBeTruthy();
    expect(screen.getByLabelText('Source 2').textContent).toBe('2');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent?.slice(0, 1))).toEqual(['1', '2']);
  });
});

describe('ApprovalChain', () => {
  it('shows each state as words, not only colour', () => {
    render(<ApprovalChain steps={[
      { id: 'a', name: 'Jordan', initials: 'JL', state: 'done', time: '10:33' },
      { id: 'b', name: 'Mei', initials: 'MT', state: 'current' },
      { id: 'c', name: 'Okta', state: 'pending' },
    ]} />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((i) => i.getAttribute('data-state'))).toEqual(['done', 'current', 'pending']);
    expect(items[0]!.textContent).toContain('Approved');
    expect(items[1]!.textContent).toContain('Waiting');
  });
});

describe('AskDock', () => {
  it('sends on Enter, keeps Shift+Enter as a new line, and clears', async () => {
    const sent: string[] = [];
    render(<AskDock onSubmit={(t) => sent.push(t)} />);
    const box = screen.getByRole('textbox', { name: 'Ask Illuminaite' });
    await userEvent.type(box, 'roll it back{Shift>}{Enter}{/Shift}now{Enter}');
    expect(sent).toEqual(['roll it back\nnow']);
    expect((box as HTMLTextAreaElement).value).toBe('');
  });
  it('jumps to the box with the focus key', async () => {
    render(<><button>elsewhere</button><AskDock onSubmit={() => {}} /></>);
    screen.getByRole('button', { name: 'elsewhere' }).focus();
    await userEvent.keyboard('/');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Ask Illuminaite' }));
  });
  it('turns send into stop while working with an empty box', () => {
    render(<AskDock onSubmit={() => {}} isWorking onStop={() => {}} />);
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('Working');
  });
});

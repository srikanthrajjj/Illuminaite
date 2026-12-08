import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createMockSuggester, voices } from '@illuminaite/voice';
import { CopySuggestion, StreamingMessage, replayStream, useTextStream, wordDiff } from './index.js';

function Harness({ fail }: { fail?: number }) {
  const s = useTextStream();
  return (
    <>
      <button onClick={() => s.start(() => replayStream('Three incidents need review today.', { delayMs: 0, failAfter: fail }))}>go</button>
      <StreamingMessage text={s.text} status={s.status} error={s.error} onStop={s.stop} onRetry={() => {}} />
    </>
  );
}

describe('StreamingMessage + useTextStream', () => {
  it('streams to completion and clears aria-busy', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('go'));
    await waitFor(() => expect(document.querySelector('.ill-stream__text')?.textContent).toBe('Three incidents need review today.'));
    const live = document.querySelector('[aria-live]')!;
    expect(live.getAttribute('aria-busy')).toBe('false');
    expect(document.querySelector('.ill-stream')!.getAttribute('data-status')).toBe('complete');
  });

  it('shows a retry on stream failure', async () => {
    render(<Harness fail={2} />);
    await userEvent.click(screen.getByText('go'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('connection to the model was lost'));
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('folds reasoning behind a toggle once the answer starts', async () => {
    const { rerender } = render(<StreamingMessage text="" status="streaming" reasoning="Checking incidents first." />);
    expect(document.querySelector('.ill-stream__reasoning')!.getAttribute('data-mode')).toBe('live');
    rerender(<StreamingMessage text="Three incidents." status="complete" reasoning="Checking incidents first." />);
    const toggle = await screen.findByRole('button', { name: /Thought for/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('only animates newly arrived words', () => {
    const { rerender } = render(<StreamingMessage text="One two" status="streaming" />);
    rerender(<StreamingMessage text="One two three" status="streaming" />);
    const words = [...document.querySelectorAll('.ill-stream__word')].map((w) => w.textContent);
    expect(words.join('')).toBe('One two three');
    expect(words.length).toBe(3);
  });

  it('shows sources and a copy action when complete', async () => {
    const onCopy = vi.fn();
    render(<StreamingMessage text="Done." status="complete" onCopy={onCopy} sources={[{ title: 'INC-1', href: '#a' }]} />);
    expect(screen.getByRole('link', { name: /INC-1/ })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onCopy).toHaveBeenCalledWith('Done.');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy();
  });

  it('shows a thinking state before the first token', () => {
    render(<StreamingMessage text="" status="streaming" />);
    expect(screen.getByText('Thinking')).toBeTruthy();
  });
});

describe('CopySuggestion', () => {
  function Host() {
    const [v, setV] = useState('Oops! Just refresh the page');
    return <><output data-testid="v">{v}</output><CopySuggestion value={v} kind="error" voice={voices.illuminaite} suggester={createMockSuggester({ delayMs: 0 })} onChange={setV} /></>;
  }

  it('lints, suggests, applies and undoes', async () => {
    render(<Host />);
    expect(screen.getByText(/Avoid "oops"/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Suggest rewrites' }));
    const use = await screen.findAllByRole('button', { name: 'Use this' });
    expect(use).toHaveLength(3);
    await userEvent.click(use[0]!);
    expect(screen.getByTestId('v').textContent).toBe('Refresh the page');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('v').textContent).toBe('Oops! Just refresh the page');
  });

  it('shows a friendly error when the suggester fails', async () => {
    render(<CopySuggestion value="x" kind="label" suggester={createMockSuggester({ delayMs: 0, fail: true })} onChange={() => {}} />);
    await act(async () => { await userEvent.click(screen.getByRole('button', { name: 'Suggest rewrites' })); });
    expect((await screen.findByRole('alert')).textContent).toContain('unavailable');
  });
});

describe('wordDiff', () => {
  it('marks added and removed words', () => {
    expect(wordDiff('Click here to continue', 'Continue')).toEqual([
      { type: 'removed', text: 'Click here to continue' },
      { type: 'added', text: 'Continue' },
    ]);
    expect(wordDiff('Save the file', 'Save this file').map((p) => p.type)).toEqual(['same', 'removed', 'added', 'same']);
  });
});

import { PromptComposer } from './index.js';
describe('PromptComposer', () => {
  it('sends on Enter, keeps Shift+Enter as a new line, and clears', async () => {
    const onSubmit = vi.fn();
    render(<PromptComposer onSubmit={onSubmit} />);
    const box = screen.getByRole('textbox', { name: 'Message' });
    expect(screen.getByRole('button', { name: 'Send' }).hasAttribute('disabled')).toBe(true);
    await userEvent.type(box, 'Summarise{Shift>}{Enter}{/Shift}today');
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('Summarise\ntoday');
    expect((box as HTMLTextAreaElement).value).toBe('');
  });
  it('shows stop while streaming', async () => {
    const onStop = vi.fn();
    render(<PromptComposer onSubmit={() => {}} isStreaming onStop={onStop} />);
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalled();
  });
  it('fills the box from a starter', async () => {
    render(<PromptComposer onSubmit={() => {}} starters={['Summarise open incidents']} />);
    await userEvent.click(screen.getByRole('button', { name: 'Summarise open incidents' }));
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Summarise open incidents');
  });
});

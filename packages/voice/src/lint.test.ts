import { describe, expect, it } from 'vitest';
import { lintCopy, voices, createMockSuggester, userPrompt, systemPrompt } from './index.js';

describe('lintCopy', () => {
  it('passes good copy', () => {
    expect(lintCopy('Enter a date after today to schedule the report.', 'error', voices.illuminaite)).toEqual([]);
  });
  it('flags banned terms with a range', () => {
    const [issue] = lintCopy('Oops, try again.', 'error', voices.illuminaite);
    expect(issue?.rule).toBe('banned-term');
    expect(issue?.range).toEqual([0, 4]);
  });
  it('flags blame, length and missing next step', () => {
    const rules = lintCopy('You failed to provide the required information for this field in the form we showed you earlier today when you opened it.', 'error', voices.inline).map((i) => i.rule);
    expect(rules).toEqual(expect.arrayContaining(['blame', 'length', 'next-step']));
  });
  it('allows exclamation marks only in Inline', () => {
    expect(lintCopy('Saved!', 'label', voices.illuminaite).map((i) => i.rule)).toContain('exclamation');
    expect(lintCopy('Saved!', 'label', voices.inline)).toEqual([]);
  });
  it('prefers sign in over log in', () => {
    expect(lintCopy('Log in', 'button', voices.illuminaite)[0]?.message).toContain('sign in');
  });
});

describe('prompts', () => {
  it('include voice rules and known problems', () => {
    expect(systemPrompt(voices.illuminaite)).toContain('Calm, expert colleague');
    expect(userPrompt({ text: 'Oops!', kind: 'error' }, voices.illuminaite)).toContain('Known problems');
  });
});

describe('mock suggester', () => {
  it('returns three suggestions without filler words', async () => {
    const s = await createMockSuggester({ delayMs: 0 })({ text: 'Oops! Just refresh the page', kind: 'error' });
    expect(s).toHaveLength(3);
    expect(s[0]?.text).toBe('Refresh the page');
  });
  it('can simulate failure', async () => {
    await expect(createMockSuggester({ delayMs: 0, fail: true })({ text: 'x', kind: 'label' })).rejects.toThrow();
  });
});

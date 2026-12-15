import type { CopyIssue, CopyKind, Voice } from './types.js';

const NEXT_STEP = /\b(try|check|enter|choose|select|add|use|go to|contact|retry|refresh|create|connect|sign in|open|review|update|will appear|appear here)\b/i;
const BLAME = /\byou (failed|forgot|entered|didn't|did not|must have)\b/i;

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Checks UX copy against a brand's voice file. Pure and synchronous: safe for CI, editors and runtime. */
export function lintCopy(text: string, kind: CopyKind, voice: Voice): CopyIssue[] {
  const issues: CopyIssue[] = [];
  const limit = voice.limits[kind];
  const n = words(text).length;

  if (limit && n > limit.maxWords) {
    issues.push({ rule: 'length', message: `${n} words; ${kind} copy for ${voice.brand} should be ${limit.maxWords} or fewer.` });
  }
  for (const { term, reason } of voice.banned) {
    const m = new RegExp(`\\b${escape(term)}\\b`, 'i').exec(text);
    if (m) issues.push({ rule: 'banned-term', message: `Avoid "${term}": ${reason}.`, range: [m.index, m.index + m[0].length] });
  }
  for (const { instead, of } of voice.preferred) {
    for (const alt of of) {
      const m = new RegExp(`\\b${escape(alt)}\\b`, 'i').exec(text);
      if (m) issues.push({ rule: 'preferred-term', message: `Use "${instead}" instead of "${alt}".`, range: [m.index, m.index + m[0].length] });
    }
  }
  const blame = BLAME.exec(text);
  if (blame) issues.push({ rule: 'blame', message: 'Describe the problem, not what the user did wrong.', range: [blame.index, blame.index + blame[0].length] });
  if (voice.brand !== 'inline' && text.includes('!')) issues.push({ rule: 'exclamation', message: 'No exclamation marks in this brand.' });
  if (words(text).some((w) => w.length > 3 && /^[A-Z]+[!.?]*$/.test(w))) issues.push({ rule: 'shouting', message: 'Avoid all-caps words; use sentence case.' });
  if (limit?.requireNextStep && !NEXT_STEP.test(text)) issues.push({ rule: 'next-step', message: `${kind === 'error' ? 'Errors' : 'Empty states'} should tell the user what to do next.` });

  return issues;
}

import type { SuggestRequest, Voice } from './types.js';
import { lintCopy } from './lint.js';

/** Stable part of the prompt: the voice file. Kept separate so it can be prompt-cached. */
export function systemPrompt(voice: Voice): string {
  return [
    `You are the UX writing assistant for the ${voice.brand} product.`,
    `Voice: ${voice.summary}`,
    `Tone (0 to 1): formality ${voice.tone.formality}, warmth ${voice.tone.warmth}, energy ${voice.tone.energy}.`,
    'Rules:',
    ...voice.rules.map((r) => `- ${r}`),
    'Never use: ' + voice.banned.map((b) => `"${b.term}"`).join(', ') + '.',
    'Word limits by kind: ' + Object.entries(voice.limits).map(([k, v]) => `${k} ${v?.maxWords}`).join(', ') + '.',
    'Examples (bad -> good):',
    ...voice.examples.map((e) => `- [${e.kind}] "${e.bad}" -> "${e.good}"`),
    'Return 3 distinct rewrites. Each reason is one short plain sentence a non-writer understands.',
    'Keep the meaning and any product names, numbers or variables such as {name} exactly as given.',
  ].join('\n');
}

export function userPrompt(req: SuggestRequest, voice: Voice): string {
  const issues = lintCopy(req.text, req.kind, voice);
  return [
    `Kind: ${req.kind}`,
    req.context ? `Where it appears: ${req.context}` : '',
    req.intent ? `The user wants it: ${req.intent}` : '',
    issues.length ? `Known problems: ${issues.map((i) => i.message).join(' ')}` : '',
    `Text: """${req.text}"""`,
  ].filter(Boolean).join('\n');
}

/** JSON schema for structured output. */
export const suggestionsSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['suggestions'],
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['text', 'reason'],
        properties: { text: { type: 'string' }, reason: { type: 'string' } },
      },
    },
  },
} as const;

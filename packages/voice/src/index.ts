export * from './types.js';
export { lintCopy } from './lint.js';
export { systemPrompt, userPrompt, suggestionsSchema } from './prompt.js';
export { createHttpSuggester, createMockSuggester } from './suggesters.js';
import illuminaite from './voices/illuminaite.json' with { type: 'json' };
import inline from './voices/inline.json' with { type: 'json' };
import type { Voice } from './types.js';
export const voices = { illuminaite: illuminaite as Voice, inline: inline as Voice };

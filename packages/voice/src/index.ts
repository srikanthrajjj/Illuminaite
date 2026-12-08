export * from './types.js';
export { lintCopy } from './lint.js';
export { systemPrompt, userPrompt, suggestionsSchema } from './prompt.js';
export { createHttpSuggester, createMockSuggester } from './suggesters.js';
import mitra from './voices/mitra.json' with { type: 'json' };
import inline from './voices/inline.json' with { type: 'json' };
import type { Voice } from './types.js';
export const voices = { mitra: mitra as Voice, inline: inline as Voice };

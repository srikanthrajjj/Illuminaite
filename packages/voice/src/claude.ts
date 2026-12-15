// Server-only entry: imports the Anthropic SDK. Do not import from browser code.
import Anthropic from '@anthropic-ai/sdk';
import type { Suggester, Suggestion, Voice } from './types.js';
import { systemPrompt, userPrompt, suggestionsSchema } from './prompt.js';

export interface ClaudeSuggesterOptions {
  voice: Voice;
  /** Defaults to a zero-arg client, which reads ANTHROPIC_API_KEY or an `ant auth login` profile. */
  client?: Anthropic;
  model?: string;
}

/**
 * Suggests UX copy rewrites with Claude, constrained to the brand's voice file.
 * Low effort keeps latency suitable for inline UI; the voice system prompt is cached.
 */
export function createClaudeSuggester({ voice, client = new Anthropic(), model = 'claude-opus-5-5' }: ClaudeSuggesterOptions): Suggester {
  const system = systemPrompt(voice);
  return async (req, signal) => {
    const response = await client.messages.create(
      {
        model,
        max_tokens: 2000,
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: suggestionsSchema as unknown as Record<string, unknown> },
        },
        messages: [{ role: 'user', content: userPrompt(req, voice) }],
      },
      { signal },
    );
    if (response.stop_reason === 'refusal') return [];
    const text = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text ?? '{"suggestions":[]}';
    const parsed = JSON.parse(text) as { suggestions: Suggestion[] };
    return parsed.suggestions.slice(0, 3);
  };
}

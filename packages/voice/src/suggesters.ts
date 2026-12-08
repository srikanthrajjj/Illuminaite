import type { Suggester, Suggestion } from './types.js';

/**
 * Browser-side suggester: calls your own backend endpoint (which uses createClaudeSuggester).
 * Never put an API key in the browser.
 */
export function createHttpSuggester(endpoint: string, init?: RequestInit): Suggester {
  return async (req, signal) => {
    const res = await fetch(endpoint, {
      ...init,
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) throw new Error(`Copy suggestions failed (${res.status})`);
    const data = (await res.json()) as { suggestions: Suggestion[] };
    return data.suggestions;
  };
}

/**
 * Deterministic offline suggester for Storybook, tests and demos. Applies the voice's
 * preferred terms and trims banned words so the UI can be built without a model.
 */
export function createMockSuggester(options: { delayMs?: number; fail?: boolean } = {}): Suggester {
  const { delayMs = 600, fail = false } = options;
  return (req, signal) => new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      if (fail) return reject(new Error('The suggestion service is unavailable.'));
      const base = req.text.replace(/\b(oops|simply|just)\b[!,]?\s*/gi, '').replace(/!/g, '.').trim();
      const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
      resolve([
        { text: cap(base), reason: 'Removes filler words and keeps a calm tone.' },
        { text: cap(base.split(/[.!?]/)[0]!.trim()) + '.', reason: 'Shorter, so it scans faster.' },
        { text: `${cap(base.replace(/\.$/, ''))}. Try again or contact support.`, reason: 'Adds a clear next step.' },
      ]);
    }, delayMs);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Aborted', 'AbortError')); });
  });
}

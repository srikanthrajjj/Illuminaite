export interface ReplayOptions {
  /** Delay per chunk in ms. Use 0 in tests. */
  delayMs?: number;
  /** Throw after this many chunks, to test error states. */
  failAfter?: number;
  /** Pause for this long once, after the first chunk, to test slow first tokens. */
  stallMs?: number;
}

/** Splits text into word-sized chunks, the way model streams arrive. */
export function chunkText(text: string): string[] {
  return text.match(/\S+\s*|\s+/g) ?? [];
}

/**
 * Replays recorded model output as a stream. Used by Storybook's AI playground and tests,
 * so streaming states can be designed and verified without a live model.
 */
export async function* replayStream(chunks: string[] | string, opts: ReplayOptions = {}): AsyncGenerator<string> {
  const { delayMs = 35, failAfter, stallMs = 0 } = opts;
  const list = typeof chunks === 'string' ? chunkText(chunks) : chunks;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < list.length; i++) {
    if (failAfter !== undefined && i >= failAfter) throw new Error('The connection to the model was lost.');
    if (i === 1 && stallMs) await wait(stallMs);
    if (delayMs) await wait(delayMs);
    yield list[i]!;
  }
}

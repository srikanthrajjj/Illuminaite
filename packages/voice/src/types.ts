export type CopyKind = 'button' | 'label' | 'title' | 'error' | 'empty' | 'ai-message';

export interface Voice {
  brand: string;
  summary: string;
  tone: { formality: number; warmth: number; energy: number };
  limits: Partial<Record<CopyKind, { maxWords: number; requireNextStep?: boolean }>>;
  banned: { term: string; reason: string }[];
  preferred: { instead: string; of: string[] }[];
  rules: string[];
  examples: { kind: CopyKind; bad: string; good: string }[];
}

export interface CopyIssue {
  rule: 'length' | 'banned-term' | 'preferred-term' | 'blame' | 'exclamation' | 'shouting' | 'next-step';
  message: string;
  /** Character range in the text, when the issue points at specific words. */
  range?: [number, number];
}

export interface SuggestRequest {
  text: string;
  kind: CopyKind;
  /** Optional tone nudge chosen by the user, e.g. "shorter", "warmer", "more formal". */
  intent?: string;
  /** What the surrounding UI is, so suggestions fit (e.g. "Delete report confirmation dialog"). */
  context?: string;
}

export interface Suggestion {
  text: string;
  /** One short sentence on why this is better. Shown to the user. */
  reason: string;
}

/** Anything that can propose rewrites. UI components depend on this, never on a vendor SDK. */
export type Suggester = (req: SuggestRequest, signal?: AbortSignal) => Promise<Suggestion[]>;

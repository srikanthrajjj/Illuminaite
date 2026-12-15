import { useEffect, useMemo, useRef, useState } from 'react';
import { Button as AriaButton, ToggleButton, ToggleButtonGroup } from 'react-aria-components';
import { Button } from '@illuminaite/react';
import { lintCopy, type CopyKind, type Suggester, type Suggestion, type Voice } from '@illuminaite/voice';
import { wordDiff } from '../diff/wordDiff.js';

export interface CopySuggestionProps {
  /** The current text. */
  value: string;
  kind: CopyKind;
  /** Where suggestions come from: createHttpSuggester in apps, createMockSuggester in Storybook. */
  suggester: Suggester;
  /** When given, the text is checked against the brand voice before any AI call. */
  voice?: Voice;
  /** Describes where the text appears, so suggestions fit. */
  context?: string;
  /** Called with the new text when a suggestion is accepted, and with the old text on undo. */
  onChange: (text: string) => void;
  intents?: string[];
  labels?: Partial<typeof DEFAULT_LABELS>;
}

const DEFAULT_LABELS = {
  suggest: /* copy:button */ 'Suggest rewrites',
  again: /* copy:button */ 'Suggest again',
  use: /* copy:button */ 'Use this',
  undo: /* copy:button */ 'Undo',
  loading: /* copy:label */ 'Writing suggestions',
  accepted: /* copy:label */ 'Rewrite applied',
  issues: /* copy:label */ 'Voice check',
  noIssues: /* copy:label */ 'Matches the brand voice',
  failed: /* copy:error */ 'Suggestions are unavailable right now. Try again in a moment.',
};

type State =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'ready'; suggestions: Suggestion[] }
  | { phase: 'error'; message: string }
  | { phase: 'accepted'; previous: string };

/**
 * Lints UX copy against the brand voice and offers AI rewrites with a visible diff.
 * The person always chooses; every change can be undone.
 */
export function CopySuggestion({
  value, kind, suggester, voice, context, onChange,
  intents = ['Shorter', 'Clearer', 'Warmer', 'More formal'],
  labels: labelOverrides,
}: CopySuggestionProps) {
  const labels = { ...DEFAULT_LABELS, ...labelOverrides };
  const [state, setState] = useState<State>({ phase: 'idle' });
  const [intent, setIntent] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const issues = useMemo(() => (voice ? lintCopy(value, kind, voice) : []), [value, kind, voice]);

  useEffect(() => () => abort.current?.abort(), []);

  async function suggest() {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setState({ phase: 'loading' });
    try {
      const suggestions = await suggester({ text: value, kind, context, intent: intent ?? undefined }, ctrl.signal);
      if (!ctrl.signal.aborted) setState({ phase: 'ready', suggestions });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setState({ phase: 'error', message: labels.failed });
    }
  }

  function accept(s: Suggestion) {
    setState({ phase: 'accepted', previous: value });
    onChange(s.text);
  }

  return (
    <section className="ill-copy" aria-label="Copy suggestions">
      {voice && (
        <div className="ill-copy__lint" data-clean={issues.length === 0 || undefined}>
          <span className="ill-copy__lint-title">{labels.issues}</span>
          {issues.length === 0 ? (
            <span className="ill-copy__lint-ok">{labels.noIssues}</span>
          ) : (
            <ul className="ill-copy__issues">
              {issues.map((i, n) => <li key={n}>{i.message}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="ill-copy__controls">
        <ToggleButtonGroup
          aria-label="Direction"
          className="ill-copy__intents"
          selectionMode="single"
          selectedKeys={intent ? [intent] : []}
          onSelectionChange={(keys) => setIntent(([...keys][0] as string | undefined) ?? null)}
        >
          {intents.map((i) => (
            <ToggleButton key={i} id={i} className="ill-copy__intent">{i}</ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button size="sm" variant="secondary" isLoading={state.phase === 'loading'} loadingLabel={labels.loading} onPress={suggest}>
          {state.phase === 'ready' ? labels.again : labels.suggest}
        </Button>
      </div>

      <div aria-live="polite">
        {state.phase === 'loading' && (
          <ul className="ill-copy__list" aria-hidden>
            {[0, 1, 2].map((n) => <li key={n} className="ill-copy__skeleton" />)}
          </ul>
        )}
        {state.phase === 'error' && <p className="ill-copy__error" role="alert">{state.message}</p>}
        {state.phase === 'ready' && (
          <ul className="ill-copy__list">
            {state.suggestions.map((s, n) => (
              <li key={n} className="ill-copy__item">
                <p className="ill-copy__diff">
                  {wordDiff(value, s.text).map((p, k) =>
                    p.type === 'same' ? <span key={k}>{p.text}</span>
                    : p.type === 'added' ? <ins key={k}>{p.text}</ins>
                    : <del key={k}>{p.text}</del>,
                  )}
                </p>
                <p className="ill-copy__reason">{s.reason}</p>
                <Button size="sm" onPress={() => accept(s)}>{labels.use}</Button>
              </li>
            ))}
          </ul>
        )}
        {state.phase === 'accepted' && (
          <p className="ill-copy__accepted">
            {labels.accepted}
            <AriaButton
              className="ill-copy__undo"
              onPress={() => { onChange(state.previous); setState({ phase: 'idle' }); }}
            >
              {labels.undo}
            </AriaButton>
          </p>
        )}
      </div>
    </section>
  );
}

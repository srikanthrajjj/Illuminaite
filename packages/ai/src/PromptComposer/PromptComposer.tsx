import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Button as AriaButton, TextArea, TextField, Label } from 'react-aria-components';

export interface PromptComposerProps {
  /** Controlled value. Leave out to let the composer manage its own text. */
  value?: string;
  onChange?: (value: string) => void;
  /** Called with the trimmed prompt. Enter submits; Shift+Enter adds a new line. */
  onSubmit: (prompt: string) => void;
  /** While true the send button becomes a stop button. */
  isStreaming?: boolean;
  onStop?: () => void;
  /** Prompt starters shown as quick picks when the composer is empty. */
  starters?: string[];
  /** Extra controls on the left of the toolbar, e.g. an attach or model picker. */
  tools?: ReactNode;
  placeholder?: string;
  label?: string;
  sendLabel?: string;
  stopLabel?: string;
  hint?: string;
  isDisabled?: boolean;
  maxLength?: number;
}

const ArrowUp = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5 12l7-7 7 7" /></svg>
);
const StopIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /></svg>
);

/** The main input of an AI product: auto-growing, keyboard-first, with stop while streaming. */
export function PromptComposer({
  value, onChange, onSubmit, isStreaming = false, onStop, starters = [], tools,
  placeholder = /* copy:label */ 'Ask anything',
  label = /* copy:label */ 'Message',
  sendLabel = /* copy:button */ 'Send',
  stopLabel = /* copy:button */ 'Stop',
  hint = /* copy:label */ 'Shift+Enter for new line',
  isDisabled = false, maxLength = 8000,
}: PromptComposerProps) {
  const [inner, setInner] = useState('');
  const text = value ?? inner;
  const setText = (v: string) => { if (value === undefined) setInner(v); onChange?.(v); };
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim().length > 0 && !isDisabled && !isStreaming;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    onSubmit(text.trim());
    setText('');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
  };

  return (
    <form className="ill-composer" onSubmit={submit} data-streaming={isStreaming || undefined} data-disabled={isDisabled || undefined}>
      {starters.length > 0 && text.length === 0 && !isStreaming && (
        <div className="ill-composer__starters" role="group" aria-label="Suggested prompts">
          {starters.map((s) => (
            <AriaButton key={s} className="ill-composer__starter" onPress={() => { setText(s); ref.current?.focus(); }}>
              {s}
            </AriaButton>
          ))}
        </div>
      )}
      <div className="ill-composer__field">
        <TextField value={text} onChange={setText} isDisabled={isDisabled} maxLength={maxLength} className="ill-composer__textfield">
          <Label className="ill-composer__label">{label}</Label>
          <TextArea ref={ref} rows={1} placeholder={placeholder} onKeyDown={onKeyDown} className="ill-composer__input" />
        </TextField>
        <div className="ill-composer__toolbar">
          <div className="ill-composer__tools">{tools}</div>
          <span className="ill-composer__hint">{hint}</span>
          {isStreaming ? (
            <AriaButton className="ill-composer__send" data-kind="stop" aria-label={stopLabel} onPress={onStop}>
              <StopIcon />
            </AriaButton>
          ) : (
            <AriaButton type="submit" className="ill-composer__send" aria-label={sendLabel} isDisabled={!canSend}>
              <ArrowUp />
            </AriaButton>
          )}
        </div>
      </div>
    </form>
  );
}

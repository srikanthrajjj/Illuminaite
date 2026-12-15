import { useEffect, useRef, useState, type FormEvent, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Button as AriaButton, TextArea, TextField, Label } from 'react-aria-components';
import { AgentMark } from '../StreamingMessage/StreamingMessage.js';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const s = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>;
const Up = s(<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />);
const Stop = <svg viewBox="0 0 24 24" aria-hidden><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /></svg>;
const Mic = s(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></>);
const X = s(<path d="M18 6 6 18M6 6l12 12" />);

export interface AskDockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit' | 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  /** Called with the trimmed text. Enter sends; Shift+Enter adds a line. */
  onSubmit: (text: string) => void;
  placeholder?: string;
  label?: string;
  /** Suggested follow-ups shown above the box (chips). */
  suggestions?: ReactNode;
  /** What the next message is about, e.g. the open request. Clearing it starts a fresh ask. */
  scope?: { icon?: ReactNode; label: ReactNode; onClear?: () => void };
  /** Systems the agent can reach, shown as initials tiles with names on hover. */
  sources?: string[];
  /** Extra buttons at the start of the toolbar, e.g. attach. */
  tools?: ReactNode;
  /** While the agent works the box stays open for steering, and send becomes stop when empty. */
  isWorking?: boolean;
  workingLabel?: ReactNode;
  onStop?: () => void;
  onVoice?: () => void;
  /** Press this key anywhere on the page to jump to the box. Default "/". Pass null to turn off. */
  focusKey?: string | null;
}

/**
 * The ask box, docked at the bottom of the reading column so it is always in reach.
 * Suggestions ride above it; scope, sources and state sit inside it.
 */
export function AskDock({
  value, onChange, onSubmit, placeholder = 'Ask Illuminaite anything, or describe what you need', label = 'Ask Illuminaite',
  suggestions, scope, sources = [], tools, isWorking = false, workingLabel = 'Working. You can add detail or change course.',
  onStop, onVoice, focusKey = '/', className, ...rest
}: AskDockProps) {
  const [inner, setInner] = useState('');
  const text = value ?? inner;
  const setText = (v: string) => { if (value === undefined) setInner(v); onChange?.(v); };
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = text.trim().length > 0;

  useEffect(() => {
    if (!focusKey) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== focusKey || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusKey]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!canSend) return;
    onSubmit(text.trim());
    setText('');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') ref.current?.blur();
  };

  return (
    <div {...rest} className={cx('ill-dock', className)} data-working={isWorking || undefined}>
      {suggestions && <div className="ill-dock__suggest" role="group" aria-label="Suggested follow-ups">{suggestions}</div>}
      <form className="ill-dock__box" onSubmit={submit}>
        {isWorking && (
          <div className="ill-dock__head">
            <span className="ill-dock__working" role="status"><AgentMark size="sm" state="working" />{workingLabel}</span>
          </div>
        )}
        <TextField value={text} onChange={setText} className="ill-dock__field">
          <Label className="ill-dock__label">{label}</Label>
          <TextArea ref={ref} rows={1} placeholder={placeholder} onKeyDown={onKeyDown} className="ill-dock__input" />
        </TextField>
        <div className="ill-dock__bar">
          {tools && <div className="ill-dock__tools">{tools}</div>}
          {scope && (
            <span className="ill-dock__scope">
              {scope.icon && <span className="ill-dock__scope-ico">{scope.icon}</span>}
              <span className="ill-dock__scope-label">{scope.label}</span>
              {scope.onClear && <button type="button" className="ill-dock__scope-x" aria-label="Start a new request instead" onClick={scope.onClear}>{X}</button>}
            </span>
          )}
          <span className="ill-dock__grow" />
          <span className="ill-dock__hint" aria-hidden>{focusKey && !text ? <><kbd>{focusKey}</kbd> to focus</> : <><kbd>↵</kbd> send <kbd>⇧↵</kbd> new line</>}</span>
          {sources.length > 0 && (
            <span className="ill-dock__sources" role="img" aria-label={`Connected to ${sources.join(', ')}`} title={`Connected to ${sources.join(', ')}`}>
              {sources.slice(0, 4).map((n) => <span key={n}>{n.charAt(0)}</span>)}
            </span>
          )}
          {onVoice && <AriaButton className="ill-dock__icon" aria-label="Speak instead" onPress={onVoice}>{Mic}</AriaButton>}
          {isWorking && !canSend && onStop
            ? <AriaButton className="ill-dock__send" data-kind="stop" aria-label="Stop" onPress={onStop}>{Stop}</AriaButton>
            : <AriaButton type="submit" className="ill-dock__send" aria-label="Send" isDisabled={!canSend}>{Up}</AriaButton>}
        </div>
      </form>
    </div>
  );
}

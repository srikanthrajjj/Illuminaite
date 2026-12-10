import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { Glyph } from './icons';
import './assist-drawer.css';

/*
 * Illuminaite assistant drawer. Reusable on any page: slides in from the right, closed by
 * default, opened from the floating button, Cmd/Ctrl+K, or any "Ask why" link. It opens
 * already aware of the page's context, offers a few prompts, and keeps its composer pinned
 * at the bottom. It never acts on its own: answers can only offer approval buttons.
 */

export interface AssistMsg { id: number; from: 'ai' | 'you'; body: ReactNode }
export interface AssistPrompt { label: string; run: () => void }

export interface AssistDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Short context line, e.g. "Working on R-2041". */
  context: string;
  /** First message, already aware of the page. */
  intro: ReactNode;
  prompts: AssistPrompt[];
  /** Extra content under the intro, such as an evidence summary. */
  summary?: ReactNode;
  messages: AssistMsg[];
  /** Live step phrase while Illuminaite is working, or null. */
  thinking: string | null;
  onAsk: (text: string) => void;
  placeholder?: string;
}

export function AssistDrawer({ open, onOpenChange, context, intro, prompts, summary, messages, thinking, onAsk, placeholder = 'Ask Illuminaite, or give a command…' }: AssistDrawerProps) {
  const [q, setQ] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onOpenChange(!open); }
      else if (e.key === 'Escape' && open) onOpenChange(false);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) { opener.current = document.activeElement; requestAnimationFrame(() => input.current?.focus({ preventScroll: true })); }
    else if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [messages, thinking, open]);

  const submit = () => { const t = q.trim(); if (!t) return; setQ(''); onAsk(t); };

  return (
    <>
      <aside className="ad" data-open={open || undefined} aria-label="Illuminaite assistant" aria-hidden={!open} inert={!open || undefined}>
        <div className="ad-head">
          <span className="ad-tile" aria-hidden>AI</span>
          <div><b>Illuminaite</b><span>{context} · asks before acting</span></div>
          <kbd className="ad-kbd" aria-hidden>⌘K</kbd>
          <button type="button" className="ad-close" aria-label="Close assistant" onClick={() => onOpenChange(false)}><Glyph.close /></button>
        </div>
        <div className="ad-body">
          <div className="ad-msg" data-from="ai">
            {intro}
            <div className="ad-prompts">{prompts.map((p) => <button key={p.label} type="button" onClick={p.run}>{p.label}<Glyph.chevronRight /></button>)}</div>
          </div>
          {summary && <div className="ad-sum">{summary}</div>}
          {messages.map((m) => <div key={m.id} className="ad-msg" data-from={m.from}>{typeof m.body === 'string' ? <p>{m.body}</p> : m.body}</div>)}
          {thinking && <div className="ad-msg" data-from="ai"><ThinkingIndicator words={[thinking]} /></div>}
          <div ref={end} />
        </div>
        <form className="ad-ask" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label htmlFor="ad-in" className="ah-sr">Ask Illuminaite</label>
          <input id="ad-in" ref={input} value={q} placeholder={placeholder} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" aria-label="Send"><Glyph.send /></button>
        </form>
        <p className="ad-legal">Illuminaite acts only on steps you approve. Every action is logged.</p>
      </aside>
      <button type="button" className="ad-fab" data-hidden={open || undefined} aria-label="Ask Illuminaite (Ctrl or Cmd K)" onClick={() => onOpenChange(true)} tabIndex={open ? -1 : 0}>
        <span className="ad-tile" aria-hidden>AI</span><span>Ask Illuminaite</span><kbd aria-hidden>⌘K</kbd>
      </button>
    </>
  );
}

import { useEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent, type KeyboardEvent as RKeyboardEvent } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { Glyph } from './icons';
import './assist-drawer.css';

/*
 * Illuminaite assistant side panel. Reusable on any page: docks on the right and pushes the
 * page over (like Claude's and ChatGPT's side panels), so nothing is covered. Closed by
 * default, opened from the floating button, Cmd/Ctrl+K, or any "Ask why" link. Drag the
 * left edge (or focus it and use the arrow keys) to resize; the width is remembered.
 * Below 900px wide it becomes a full-height overlay instead. It opens
 * already aware of the page's context, offers a few prompts, and keeps its composer pinned
 * at the bottom. It never acts on its own: answers can only offer approval buttons.
 */

/** Illuminaite sparkle: one clean four-point star with a small companion. Not a cartoon burst. */
export function AssistSparkle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path d="M11 2c.5 5.6 3 8.1 8.6 8.6-5.6.5-8.1 3-8.6 8.6-.5-5.6-3-8.1-8.6-8.6C8 10.1 10.5 7.6 11 2Z" />
      <path d="M19.2 15.4c.2 2.1 1.1 3 3.2 3.2-2.1.2-3 1.1-3.2 3.2-.2-2.1-1.1-3-3.2-3.2 2.1-.2 3-1.1 3.2-3.2Z" opacity=".75" />
    </svg>
  );
}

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
  /** Pinned at the top of the panel, e.g. the CI card for a clicked infrastructure node. */
  pinned?: ReactNode;
  /** Hide the floating button, e.g. on a home page that already has an ask bar. */
  hideFab?: boolean;
}

const MIN_W = 320;
const MAX_W = 640;
const clamp = (w: number) => Math.round(Math.min(MAX_W, Math.max(MIN_W, w)));

export function AssistDrawer({ open, onOpenChange, context, intro, prompts, summary, messages, thinking, onAsk, placeholder = 'Ask Illuminaite, or give a command…', pinned, hideFab }: AssistDrawerProps) {
  const [q, setQ] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);
  const panel = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(() => {
    const saved = typeof window !== 'undefined' ? Number(window.localStorage.getItem('ad-width')) : 0;
    return saved >= MIN_W && saved <= MAX_W ? saved : 400;
  });
  const [dragging, setDragging] = useState(false);

  // Dock: tell the page shell how much room to make.
  useEffect(() => {
    const shell = panel.current?.closest<HTMLElement>('.ah');
    if (!shell) return;
    shell.style.setProperty('--ad-dock', `${width}px`);
    if (open) shell.setAttribute('data-ad-docked', ''); else shell.removeAttribute('data-ad-docked');
    if (dragging) shell.setAttribute('data-ad-dragging', ''); else shell.removeAttribute('data-ad-dragging');
  }, [open, width, dragging]);
  useEffect(() => () => {
    const shell = panel.current?.closest<HTMLElement>('.ah');
    shell?.removeAttribute('data-ad-docked'); shell?.removeAttribute('data-ad-dragging');
  }, []);
  useEffect(() => { window.localStorage.setItem('ad-width', String(width)); }, [width]);

  const startDrag = (e: RPointerEvent) => {
    e.preventDefault();
    const startX = e.clientX, startW = width;
    setDragging(true);
    const move = (ev: PointerEvent) => setWidth(clamp(startW + (startX - ev.clientX)));
    const up = () => { setDragging(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const keyResize = (e: RKeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setWidth((w) => clamp(w + 24)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setWidth((w) => clamp(w - 24)); }
    else if (e.key === 'Home') { e.preventDefault(); setWidth(MIN_W); }
    else if (e.key === 'End') { e.preventDefault(); setWidth(MAX_W); }
  };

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

  const body = useRef<HTMLDivElement>(null);
  const pinKey = pinned ? 'pin' : '';
  useEffect(() => { if (pinned) body.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, [pinned, pinKey]);

  const submit = () => { const t = q.trim(); if (!t) return; setQ(''); onAsk(t); };

  return (
    <>
      <aside ref={panel} className="ad" data-open={open || undefined} data-dragging={dragging || undefined} style={{ ['--ad-w' as string]: `${width}px` }} aria-label="Illuminaite assistant" aria-hidden={!open} inert={!open || undefined}>
        <div className="ad-resize" role="separator" aria-orientation="vertical" aria-label="Resize assistant panel" aria-valuemin={MIN_W} aria-valuemax={MAX_W} aria-valuenow={width} tabIndex={0}
          onPointerDown={startDrag} onKeyDown={keyResize} onDoubleClick={() => setWidth(400)} />
        <div className="ad-head">
          <span className="ad-tile" aria-hidden><AssistSparkle /></span>
          <div><b>Illuminaite</b><span>{context} · asks before acting</span></div>
          <kbd className="ad-kbd" aria-hidden>⌘K</kbd>
          <button type="button" className="ad-close" aria-label="Close assistant panel" title="Close panel (Esc)" onClick={() => onOpenChange(false)}><Glyph.close /></button>
        </div>
        <div className="ad-body" ref={body}>
          {pinned && <div className="ad-pinned">{pinned}</div>}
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
      <button type="button" className="ad-fab" data-hidden={open || hideFab || undefined} aria-label="Ask Illuminaite (Ctrl or Cmd K)" onClick={() => onOpenChange(true)} tabIndex={open || hideFab ? -1 : 0} aria-hidden={hideFab && !open ? true : undefined}>
        <AssistSparkle className="ad-fab-ico" />
        <span className="ad-fab-tip" aria-hidden>Ask Illuminaite <kbd>⌘K</kbd></span>
      </button>
    </>
  );
}

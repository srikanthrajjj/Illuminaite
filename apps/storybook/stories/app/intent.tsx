import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '@illuminaite/react';
import { AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { COPILOT, FEED, SUGGESTIONS, interpret } from './data';
import { LENSES, useApp } from './store';

/** Routes a request by meaning: open the lens that handles it, and hand concierge asks over. */
function useRoute() {
  const { go, setPendingAsk } = useApp();
  return (q: string) => {
    const r = interpret(q);
    if (r.lens === 'concierge') setPendingAsk(q);
    go(r.lens);
    return r;
  };
}

/**
 * The universal intent bar. Understands the request as you type (what you want, who will
 * handle it, how sure it is) and opens the right lens. ⌘K / Ctrl K focuses it.
 */
export function IntentBar() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const route = useRoute();
  const pop = useId();
  const r = q.trim() ? interpret(q) : null;

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); } };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  const submit = (text: string) => {
    if (!text.trim()) return;
    const res = route(text.trim());
    setToast(`Understood. Opening ${LENSES.find((l) => l.id === res.lens)!.label}.`);
    setQ(''); setOpen(false); input.current?.blur();
  };
  const dictate = async () => {
    if (listening) return;
    setListening(true); setQ(''); input.current?.focus();
    await new Promise((res) => setTimeout(res, 1100));
    const words = SUGGESTIONS[0]!.split(' ');
    for (let i = 1; i <= words.length; i++) { setQ(words.slice(0, i).join(' ')); await new Promise((res) => setTimeout(res, 55)); }
    setListening(false); setOpen(true);
  };

  return (
    <form className="in-bar" role="search" onSubmit={(e: FormEvent) => { e.preventDefault(); submit(q); }}>
      <AgentMark size="sm" state={listening ? 'working' : 'idle'} />
      <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        placeholder={listening ? 'Listening…' : 'Ask, report or change anything…'} aria-label="Ask, report or change anything"
        aria-expanded={open} aria-controls={pop} aria-autocomplete="list" role="combobox" />
      <button type="button" className="in-mic" aria-pressed={listening} aria-label="Speak instead" onClick={dictate}>{listening ? <span className="in-wave" aria-hidden><i /><i /><i /><i /></span> : I.mic}</button>
      <kbd className="in-kbd" aria-hidden>⌘K</kbd>
      {open && (
        <div className="in-pop" id={pop} onMouseDown={(e) => e.preventDefault()}>
          {r ? (
            <>
              <p className="in-pop-h">Understanding as you type <span>Enter to go</span></p>
              <dl className="in-read">
                <div><dt>What you want</dt><dd>{r.kind}</dd></div>
                <div><dt>Who will handle it</dt><dd>{r.who}</dd></div>
                <div><dt>Confidence</dt><dd>{r.confidence}%</dd></div>
              </dl>
              <p className="in-pop-f">Opens in <b>{LENSES.find((l) => l.id === r.lens)!.label}</b>. No categories, forms or modules.</p>
            </>
          ) : (
            <>
              <p className="in-pop-h">Suggested for you right now</p>
              <ul className="in-sug" role="listbox" aria-label="Suggestions">
                {SUGGESTIONS.map((s) => <li key={s} role="option" aria-selected={false}><button type="button" onClick={() => submit(s)}>{I.arrow}<span>{s}</span></button></li>)}
              </ul>
            </>
          )}
        </div>
      )}
      {toast && <div className="in-toast" role="status">{toast}</div>}
    </form>
  );
}

/** One line of live agent activity, rotating. */
export function Ticker() {
  const [k, setK] = useState(0);
  useEffect(() => { const t = setInterval(() => setK((x) => x + 1), 4200); return () => clearInterval(t); }, []);
  const [a, t, tone] = FEED[k % FEED.length]!;
  return <p className="in-tick" aria-live="off" data-tone={tone}><span className="in-tick-dot" aria-hidden /><b>{a}</b><span key={k}>{t}</span></p>;
}

/** Ask Illuminaite about whatever is on screen. Knows the current lens; free text routes like the bar. */
export function AskDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lens } = useApp();
  const route = useRoute();
  const c = COPILOT[lens];
  const [qa, setQa] = useState<{ q: string; a: string; done: boolean }[]>([]);
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { setQa([]); }, [lens]);
  useEffect(() => { if (open) setTimeout(() => field.current?.focus(), 250); }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);

  const ask = (q: string, a: string) => {
    setQa((x) => [...x, { q, a, done: false }]);
    setTimeout(() => setQa((x) => x.map((y) => (y.q === q ? { ...y, done: true } : y))), 700);
  };
  const free = (e: FormEvent) => {
    e.preventDefault(); const q = text.trim(); if (!q) return; setText('');
    const known = c.q.find(([k]) => k.toLowerCase() === q.toLowerCase());
    if (known) return ask(known[0], known[1]);
    const r = interpret(q);
    ask(q, `That’s a request to ${r.kind.toLowerCase()}, so ${r.who} will handle it. Opening ${LENSES.find((l) => l.id === r.lens)!.label} with your request.`);
    setTimeout(() => route(q), 1400);
  };

  return (
    <aside className="in-drawer" data-open={open || undefined} aria-label="Ask Illuminaite" aria-hidden={!open} inert={!open || undefined}>
      <header className="in-drawer-h">
        <AgentMark size="md" />
        <div><b>Ask Illuminaite</b><small>Looking at {c.ctx}</small></div>
        <span className="hm-grow" />
        <button type="button" className="in-x" aria-label="Close" onClick={onClose}>×</button>
      </header>
      <div className="in-drawer-b">
        <p className="in-muted">I can see everything on this screen and across Brightwater’s environment. Ask anything, or tell me what to do.</p>
        <p className="in-label">Suggested for {LENSES.find((l) => l.id === lens)!.label.toLowerCase()}</p>
        <div className="in-qs">{c.q.map(([q, a]) => <button key={q} type="button" onClick={() => ask(q, a)}>{q}</button>)}</div>
        {qa.map((x, i) => (
          <div key={i} className="in-qa">
            <p className="in-q">{x.q}</p>
            <div className="in-a"><AgentMark size="sm" state={x.done ? 'idle' : 'working'} /><p>{x.done ? x.a : 'Thinking…'}</p></div>
          </div>
        ))}
      </div>
      <form className="in-drawer-f" onSubmit={free}>
        <input ref={field} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about this screen…" aria-label="Ask about this screen" />
        <Button type="submit" size="sm" variant="highlight">Ask</Button>
      </form>
    </aside>
  );
}

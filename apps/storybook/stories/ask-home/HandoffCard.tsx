import { useState } from 'react';
import { Glyph } from './icons';
import './handoff-card.css';

/*
 * HandoffCard: what a person on the support team receives, shown to the employee.
 * Leads with the outcome (who has it, when they'll reply), then the journey so far,
 * then the evidence as a few strong facts. Used in the VPN journey and in My requests.
 */

export interface HandoffData {
  team: string;
  teamInitials: string;
  assignee?: string;
  ref: string;
  priority: string;
  eta: string;
  steps: { label: string; detail: string; icon: 'chatLine' | 'searchSm' | 'refreshLine' | 'peopleLine' }[];
  evidence: { value: string; label: string }[];
  caveat?: string;
  quote: string;
  context: string[];
  suggested: string;
}

export interface HandoffCardProps {
  data: HandoffData;
  state: 'draft' | 'sent';
  note?: string;
  onNote?: (v: string) => void;
  onSend?: () => void;
  onTrack?: () => void;
  extras?: string[];
  onAddDetail?: (t: string) => void;
}

export function HandoffCard({ data, state, note = '', onNote, onSend, onTrack, extras = [], onAddDetail }: HandoffCardProps) {
  const [notify, setNotify] = useState(true);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const sent = state === 'sent';
  const current = sent ? data.steps.length : data.steps.length - 1;

  const add = () => { const t = draft.trim(); if (!t) return; onAddDetail?.(t); setDraft(''); setAdding(false); };

  return (
    <article className="hc" data-state={state} aria-label={`Handoff to ${data.team}`}>
      <header className="hc-head">
        <span className="hc-team" aria-hidden>{data.teamInitials}</span>
        <div className="hc-head-main">
          <p className="hc-kicker">{sent ? 'Handed over' : 'Ready to hand over'}</p>
          <h3 className="hc-title">{sent ? <>With {data.team}{data.assignee ? <span className="hc-muted"> · {data.assignee}</span> : null}</> : <>To {data.team}</>}</h3>
          <p className="hc-eta"><Glyph.clock className="hc-eta-ico" />{sent ? `First reply ${data.eta}` : `They usually reply ${data.eta}`}</p>
        </div>
        <div className="hc-chips">
          <span className="hc-chip">{data.ref}</span>
          <span className="hc-chip" data-tone={/high/i.test(data.priority) ? 'high' : undefined}>{/high/i.test(data.priority) && <Glyph.alert />}{data.priority}</span>
        </div>
      </header>

      <ol className="hc-journey" aria-label="Journey so far">
        {data.steps.map((s, i) => {
          const Ico = Glyph[s.icon];
          const st = i < current ? 'done' : i === current ? 'current' : 'todo';
          return (
            <li key={s.label} data-state={st}>
              <span className="hc-j-ico" aria-hidden><Ico /></span>
              <span className="hc-j-label">{s.label}</span>
              <span className="hc-j-detail">{i === data.steps.length - 1 && !sent ? 'Waiting for you' : s.detail}</span>
            </li>
          );
        })}
      </ol>

      <div className="hc-evidence" aria-label="Key evidence">
        {data.evidence.map((e) => (
          <div key={e.label} className="hc-fact"><span className="hc-fact-v">{e.value}</span><span className="hc-fact-l">{e.label}</span></div>
        ))}
      </div>
      {data.caveat && <p className="hc-caveat"><Glyph.alert />{data.caveat}</p>}

      <div className="hc-brief">
        <button type="button" className="hc-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <Glyph.chevronUp /> : <Glyph.chevronDown />}What the team receives
        </button>
        {open && (
          <div className="hc-brief-body">
            <blockquote className="hc-quote">{data.quote}</blockquote>
            <ul className="hc-context">{data.context.map((c) => <li key={c}>{c}</li>)}</ul>
            <p className="hc-suggest"><span>Suggested next step</span>{data.suggested}</p>
            <p className="hc-muted hc-small">Plus the full conversation and every check, with times.</p>
          </div>
        )}
      </div>

      {sent && (note.trim() || extras.length > 0) && (
        <div className="hc-notes">
          {note.trim() && <p className="hc-note"><span>Your note</span>“{note.trim()}”</p>}
          {extras.map((x, i) => <p key={i} className="hc-note"><span>Added later</span>“{x}”</p>)}
        </div>
      )}

      {!sent && (
        <div className="hc-compose">
          <label htmlFor="hc-note" className="ah-sr">Add a note for the team (optional)</label>
          <input id="hc-note" value={note} onChange={(e) => onNote?.(e.target.value)} placeholder="Add a note for the team (optional)" />
          <button type="button" className="ah-primary" onClick={onSend}>Send to {data.team}</button>
        </div>
      )}

      {sent && (
        <div className="hc-actions">
          {adding ? (
            <div className="hc-compose hc-compose-add">
              <label htmlFor="hc-add" className="ah-sr">Add details</label>
              <input id="hc-add" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); if (e.key === 'Escape') setAdding(false); }} placeholder="Anything new? A screenshot, an error code…" />
              <button type="button" className="ah-primary" onClick={add} disabled={!draft.trim()}>Add</button>
            </div>
          ) : (
            <>
              <button type="button" className="hc-btn" onClick={() => setAdding(true)}><Glyph.plus />Add details</button>
              <button type="button" className="hc-btn" aria-pressed={notify} onClick={() => setNotify((n) => !n)}>
                <Glyph.bellLine />{notify ? 'You’ll be notified' : 'Notify me'}
              </button>
              {onTrack && <button type="button" className="hc-btn hc-btn-link" onClick={onTrack}>Track in My requests<Glyph.chevronRight /></button>}
            </>
          )}
        </div>
      )}
    </article>
  );
}

/** The VPN handoff, built from the employee's answers. */
export function vpnHandoff(ans: { where?: string; when?: string; others?: string }, quote: string, fixTried: boolean): HandoffData {
  return {
    team: 'Network support', teamInitials: 'NS', assignee: 'Rahul Sharma', ref: 'R-2041', priority: 'High priority', eta: 'within 30 min',
    steps: [
      { label: 'Reported', detail: '09:41', icon: 'chatLine' },
      { label: 'Diagnosed', detail: '4 checks', icon: 'searchSm' },
      { label: 'Tried', detail: fixTried ? 'Session refresh' : 'Skipped by you', icon: 'refreshLine' },
      { label: 'Handed off', detail: '09:45', icon: 'peopleLine' },
    ],
    evidence: [
      { value: '8 of 12', label: 'VPN reports today look related' },
      { value: '07:40', label: 'Gateway sign-in policy changed' },
      { value: '3×', label: 'Sign-in token rejected since 08:52' },
    ],
    caveat: fixTried ? 'Root cause not confirmed. Session refresh reconnected, but resources still unreachable.' : 'Root cause not confirmed. No fix attempted yet.',
    quote,
    context: [ans.where ?? 'Working from home', ans.when ? `Started ${ans.when.toLowerCase()}` : 'Started earlier today', ans.others ? `Other services: ${ans.others.toLowerCase()}` : 'Email works'],
    suggested: 'Check the 07:40 policy change against this user’s group.',
  };
}

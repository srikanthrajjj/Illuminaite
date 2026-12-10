import { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './icons';
import type { Req, ReqStatus } from './requests';
import { HandoffCard } from './HandoffCard';
import './my-requests.css';

/*
 * My requests: a personal tracker, not a ticket table.
 * The list is one page; opening a request shows its detail as its own page, with the
 * back control in the app's top bar (owned by the parent, which controls `selected`).
 * Seams for later: RequestRow, StatusLabel, RequestDetail (Progress, Transcript, Findings, ActionLog, NextStep).
 */

type Filter = 'all' | 'in_progress' | 'completed' | 'attention';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'attention', label: 'Needs attention' },
];

export function StatusLabel({ status, text }: { status: ReqStatus; text: string }) {
  const Ico = status === 'completed' ? Glyph.check : status === 'attention' ? Glyph.alert : Glyph.progress;
  return <span className="mr-status" data-status={status}><Ico className="mr-status-ico" />{text}</span>;
}

export interface MyRequestsProps {
  requests: Req[];
  onChange: (id: string, patch: Partial<Req>) => void;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onNewRequest: () => void;
}

export function MyRequests({ requests, onChange, selected, onSelect, onNewRequest }: MyRequestsProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const lastOpened = useRef<string | null>(null);
  const counts = useMemo(() => ({
    all: requests.length,
    in_progress: requests.filter((r) => r.status === 'in_progress').length,
    completed: requests.filter((r) => r.status === 'completed').length,
    attention: requests.filter((r) => r.status === 'attention').length,
  }), [requests]);
  const shown = requests.filter((r) => filter === 'all' || r.status === filter);
  const current = requests.find((r) => r.id === selected) ?? null;
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const close = () => onSelect(null);
  // Back on the list: return focus to the row that was opened, and start at the top on open.
  useEffect(() => {
    if (selected) { lastOpened.current = selected; document.querySelector('.ah-main')?.scrollTo({ top: 0 }); return; }
    const id = lastOpened.current;
    if (id) requestAnimationFrame(() => rowRefs.current[id]?.focus());
  }, [selected]);
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  if (current) {
    return (
      <div className="mr mr-page">
        <RequestDetail key={current.id} req={current} onClose={close} onChange={(p) => onChange(current.id, p)} />
      </div>
    );
  }

  return (
    <div className="mr">
      <section className="mr-main" aria-labelledby="mr-h1">
        <header className="mr-head">
          <div>
            <h1 id="mr-h1">My requests</h1>
            <p>Everything you’ve asked for, where it is now, and what happens next.</p>
          </div>
          <button type="button" className="ah-primary mr-new" onClick={onNewRequest}><Glyph.plus />New request</button>
        </header>

        <dl className="mr-metrics">
          <div><dt>All requests</dt><dd>{counts.all}</dd></div>
          <div><dt>In progress</dt><dd>{counts.in_progress}</dd></div>
          <div data-attn={counts.attention > 0 || undefined}><dt>Needs attention</dt><dd>{counts.attention}</dd></div>
        </dl>

        <div className="mr-filters" role="tablist" aria-label="Filter requests">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className="mr-filter" onClick={() => setFilter(f.id)}>
              {f.label}<span className="mr-filter-n">{counts[f.id]}</span>
            </button>
          ))}
        </div>

        <ul className="mr-list" role="list">
          {shown.length === 0 && <li className="mr-empty">Nothing here right now.</li>}
          {shown.map((r) => {
            const Ico = Glyph[r.icon];
            return (
              <li key={r.id}>
                <button
                  type="button"
                  ref={(el) => { rowRefs.current[r.id] = el; }}
                  className="mr-row"
                  onClick={() => onSelect(r.id)}
                >
                  <span className="mr-row-ico" aria-hidden><Ico /></span>
                  <span className="mr-row-main">
                    <span className="mr-row-title">{r.title}</span>
                    <span className="mr-row-meta">{r.id} · {r.category}</span>
                  </span>
                  <span className="mr-row-update">
                    <span className="mr-row-latest">{r.latest}</span>
                    <span className="mr-row-when">{r.latestAt}</span>
                  </span>
                  <StatusLabel status={r.status} text={r.statusText} />
                  <Glyph.chevronRight className="mr-row-chev" />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mr-sim">Simulated data for this concept.</p>
      </section>

    </div>
  );
}

function RequestDetail({ req, onChange }: { req: Req; onClose: () => void; onChange: (p: Partial<Req>) => void }) {
  const [full, setFull] = useState(false);
  const [draft, setDraft] = useState('');
  const [composing, setComposing] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { panel.current?.focus(); }, []);
  const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    const kind = req.next.cta?.kind;
    const msg = { from: 'you' as const, text: t, at: now };
    if (kind === 'reason') {
      onChange({
        status: 'in_progress', statusText: 'Waiting for approval', latest: 'Reason sent to Grace Liu. Waiting for her approval.', latestAt: 'Just now',
        conversation: [...req.conversation, msg, { from: 'ai', text: 'Sent to Grace. I’ll assign the licence as soon as she approves.', at: now }],
        actions: [...req.actions, { actor: 'you', who: 'You', text: 'Added a business reason', at: now }],
        next: { text: 'Waiting for Grace to approve. The licence is assigned automatically after that.' },
      });
    } else {
      onChange({
        latest: 'You sent a message to the team.', latestAt: 'Just now',
        conversation: [...req.conversation, msg],
        actions: [...req.actions, { actor: 'you', who: 'You', text: 'Sent a message', at: now }],
      });
    }
    setDraft(''); setComposing(false);
  };

  const cta = req.next.cta;
  const act = () => {
    if (!cta) return;
    if (cta.kind === 'reopen') {
      onChange({
        status: 'in_progress', statusText: 'Reopened', latest: 'You reopened this request.', latestAt: 'Just now',
        progress: req.progress.map((s, i) => ({ ...s, state: i < 1 ? 'done' : i === 1 ? 'current' : 'todo' })),
        actions: [...req.actions, { actor: 'you', who: 'You', text: 'Reopened the request', at: now }],
        next: { text: 'Tell me what’s happening and I’ll pick it up from where we left off.', cta: { kind: 'message', label: 'Add details' } },
      });
      setComposing(true);
      return;
    }
    if (cta.kind === 'confirm') {
      onChange({
        status: 'completed', statusText: 'Completed', latest: 'You confirmed the VPN works. Request closed.', latestAt: 'Just now',
        progress: req.progress.map((s) => ({ ...s, state: 'done' })),
        conversation: [...req.conversation, { from: 'you', text: 'Yes, it’s working.', at: now }, { from: 'ai', text: 'Great, I’ve closed this request and let Rahul know. Thanks for confirming.', at: now }],
        actions: [...req.actions, { actor: 'you', who: 'You', text: 'Confirmed the fix works', at: now }],
        next: { text: 'Nothing else to do. Reopen it if the problem comes back.', cta: { kind: 'reopen', label: 'Reopen request' } },
      });
      return;
    }
    if (cta.kind === 'reschedule') {
      onChange({
        latest: 'Battery replacement moved to Friday at 14:00, IT desk, 2nd floor.', latestAt: 'Just now',
        actions: [...req.actions, { actor: 'you', who: 'You', text: 'Moved the repair to Friday 14:00', at: now }],
        next: { text: 'Bring your laptop and charger to the IT desk on Friday at 14:00. It takes about 30 minutes.', cta: { kind: 'reschedule', label: 'Change the time' } },
      });
      return;
    }
    setComposing(true);
  };

  const steps = req.progress;
  const curIdx = steps.findIndex((s) => s.state === 'current');
  const doneCount = steps.filter((s) => s.state === 'done').length;
  const stepNo = curIdx >= 0 ? curIdx + 1 : doneCount;
  const stepLabel = curIdx >= 0 ? steps[curIdx]!.label : steps[steps.length - 1]?.label;
  const latest = [...req.conversation].reverse().find((m) => m.from !== 'you') ?? req.conversation[req.conversation.length - 1];
  const who = (m: Req['conversation'][number]) => (m.from === 'you' ? 'You' : m.from === 'ai' ? 'Illuminaite' : m.who);

  return (
    <aside id="mr-detail" ref={panel} tabIndex={-1} className="mr-detail" aria-labelledby="mr-d-title">
      <div className="mr-d-head">
        <div className="mr-d-titles">
          <h2 id="mr-d-title">{req.title}</h2>
          <div className="mr-d-sub"><StatusLabel status={req.status} text={req.statusText} /><span>{req.owner}</span></div>
        </div>
      </div>

      <div className="mr-track" aria-label={`Step ${stepNo} of ${steps.length}: ${stepLabel}`} role="img">
        <div className="mr-track-bar" aria-hidden>
          {steps.map((s) => <span key={s.label} data-state={s.state} />)}
        </div>
        <p aria-hidden><span>Step {stepNo} of {steps.length}</span> {stepLabel}</p>
      </div>

      <section className="mr-d-next" data-status={req.status} aria-label="What happens next">
        <p>{req.next.text}</p>
        {composing ? (
          <div className="mr-compose">
            <label className="ah-sr" htmlFor="mr-draft">{cta?.kind === 'reason' ? 'Business reason' : 'Message'}</label>
            <textarea id="mr-draft" rows={3} autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
              placeholder={cta?.kind === 'reason' ? 'For example: designing the spring campaign assets with the agency, for 6 months.' : 'Write a message…'} />
            <div className="mr-compose-btns">
              <button type="button" className="ah-primary" onClick={submit} disabled={!draft.trim()}>Send</button>
              <button type="button" className="ah-secondary" onClick={() => { setComposing(false); setDraft(''); }}>Cancel</button>
            </div>
          </div>
        ) : cta ? (
          <button type="button" className={req.status === 'attention' || cta.kind === 'confirm' ? 'ah-primary' : 'ah-secondary'} onClick={act}>{cta.label}</button>
        ) : null}
      </section>

      {latest && (
        <section aria-labelledby="mr-d-conv" className="mr-latest">
          <h3 id="mr-d-conv" className="mr-d-h">{full ? 'Conversation' : 'Latest update'}</h3>
          {full ? (
            <ol className="mr-convo">
              {req.conversation.map((m, i) => (
                <li key={i} data-from={m.from}>
                  <span className="mr-c-who">{who(m)}<span className="mr-c-at">{m.at}</span></span>
                  <p>{m.text}</p>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mr-quote">
              <span className="mr-c-who">{who(latest)}<span className="mr-c-at">{latest.at}</span></span>
              <p>{latest.text}</p>
            </div>
          )}
          <div className="mr-links">
            {req.conversation.length > 1 && (
              <button type="button" className="vj-link" aria-expanded={full} onClick={() => setFull((f) => !f)}>
                {full ? 'Show latest only' : `View conversation (${req.conversation.length})`}
              </button>
            )}
            {!composing && cta?.kind !== 'message' && req.status !== 'completed' && (
              <button type="button" className="vj-link" onClick={() => setComposing(true)}>Send a message</button>
            )}
          </div>
        </section>
      )}

      <details className="mr-more-d">
        <summary>Details <span>{req.id} · {req.category} · Opened {req.opened}</span></summary>
        <div className="mr-more-body">
          {req.findings.length > 0 && (
            <div>
              <h3 className="mr-d-h">What we checked</h3>
              <ul className="mr-findings">{req.findings.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          )}
          {req.actions.length > 0 && (
            <div>
              <h3 className="mr-d-h">History</h3>
              <ol className="mr-actions">
                {req.actions.map((a, i) => (
                  <li key={i} data-actor={a.actor}>
                    <span className="mr-c-at">{a.at}</span>
                    <span className="mr-a-text">{a.text}<span className="mr-a-who">{a.who}</span></span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {req.handoff && req.status !== 'completed' && (
            <div>
              <h3 className="mr-d-h">What the team received</h3>
              <HandoffCard data={req.handoff} state="sent" note="" />
            </div>
          )}
        </div>
      </details>
    </aside>
  );
}

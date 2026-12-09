import { useEffect, useMemo, useRef, useState } from 'react';
import { Glyph } from './icons';
import type { Req, ReqStatus } from './requests';
import { HandoffCard } from './HandoffCard';
import './my-requests.css';

/*
 * My requests: a personal tracker, not a ticket table.
 * List on the left, a contextual detail panel on the right when a request is selected.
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
  initialSelected?: string;
  onNewRequest: () => void;
}

export function MyRequests({ requests, onChange, initialSelected, onNewRequest }: MyRequestsProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(initialSelected ?? null);
  const counts = useMemo(() => ({
    all: requests.length,
    in_progress: requests.filter((r) => r.status === 'in_progress').length,
    completed: requests.filter((r) => r.status === 'completed').length,
    attention: requests.filter((r) => r.status === 'attention').length,
  }), [requests]);
  const shown = requests.filter((r) => filter === 'all' || r.status === filter);
  const current = requests.find((r) => r.id === selected) ?? null;
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const close = () => { const id = selected; setSelected(null); if (id) requestAnimationFrame(() => rowRefs.current[id]?.focus()); };
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  return (
    <div className="mr" data-detail={current ? true : undefined}>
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
                  aria-current={selected === r.id ? 'true' : undefined}
                  aria-controls="mr-detail"
                  onClick={() => setSelected(selected === r.id ? null : r.id)}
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

      {current && <RequestDetail key={current.id} req={current} onClose={close} onChange={(p) => onChange(current.id, p)} />}
    </div>
  );
}

function RequestDetail({ req, onClose, onChange }: { req: Req; onClose: () => void; onChange: (p: Partial<Req>) => void }) {
  const [full, setFull] = useState(false);
  const [draft, setDraft] = useState('');
  const [composing, setComposing] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => { panel.current?.focus(); }, []);
  const convo = full ? req.conversation : req.conversation.slice(-3);
  const hidden = req.conversation.length - convo.length;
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

  return (
    <aside id="mr-detail" ref={panel} tabIndex={-1} className="mr-detail" aria-labelledby="mr-d-title">
      <div className="mr-d-head">
        <span className="mr-row-ico" aria-hidden>{(() => { const I = Glyph[req.icon]; return <I />; })()}</span>
        <div className="mr-d-titles">
          <p className="mr-row-meta">{req.id} · {req.category} · Opened {req.opened}</p>
          <h2 id="mr-d-title">{req.title}</h2>
          <div className="mr-d-sub"><StatusLabel status={req.status} text={req.statusText} /><span>{req.owner}</span></div>
        </div>
        <button type="button" className="as-mini mr-close" aria-label="Close details" onClick={onClose}><Glyph.close /></button>
      </div>

      <section className="mr-d-next" data-status={req.status} aria-label="Next step">
        <p className="mr-d-label">Next step</p>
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

      {req.handoff && req.status !== 'completed' && (
        <section aria-labelledby="mr-d-hand">
          <h3 id="mr-d-hand" className="mr-d-h">Handoff</h3>
          <HandoffCard data={req.handoff} state="sent" note="" />
        </section>
      )}

      <section aria-labelledby="mr-d-prog">
        <h3 id="mr-d-prog" className="mr-d-h">Progress</h3>
        <ol className="mr-progress">
          {req.progress.map((s) => (
            <li key={s.label} data-state={s.state}>
              <span className="mr-p-node" aria-hidden>{s.state === 'done' ? <Glyph.check /> : null}</span>
              <span className="mr-p-label">{s.label}</span>
              <span className="ah-sr">{s.state === 'done' ? ', done' : s.state === 'current' ? ', current step' : ''}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="mr-d-conv">
        <h3 id="mr-d-conv" className="mr-d-h">Conversation</h3>
        {hidden > 0 && <button type="button" className="vj-link mr-more" onClick={() => setFull(true)}>Show {hidden} earlier messages</button>}
        <ol className="mr-convo">
          {convo.map((m, i) => (
            <li key={i} data-from={m.from}>
              <span className="mr-c-who">{m.from === 'you' ? 'You' : m.from === 'ai' ? 'Illuminaite' : m.who}<span className="mr-c-at">{m.at}</span></span>
              <p>{m.text}</p>
            </li>
          ))}
        </ol>
        {full && req.conversation.length > 3 && <button type="button" className="vj-link mr-more" onClick={() => setFull(false)}>Show less</button>}
      </section>

      <section aria-labelledby="mr-d-find">
        <h3 id="mr-d-find" className="mr-d-h">What Illuminaite found</h3>
        <ul className="mr-findings">{req.findings.map((f) => <li key={f}>{f}</li>)}</ul>
      </section>

      <section aria-labelledby="mr-d-act">
        <h3 id="mr-d-act" className="mr-d-h">Actions taken</h3>
        <ol className="mr-actions">
          {req.actions.map((a, i) => (
            <li key={i} data-actor={a.actor}>
              <span className="mr-a-who">{a.who}</span>
              <span className="mr-a-text">{a.text}</span>
              <span className="mr-c-at">{a.at}</span>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}

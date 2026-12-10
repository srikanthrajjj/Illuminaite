import { useMemo, useState } from 'react';
import { Glyph } from './icons';
import { slaText, slaTone, type Escalation, type EscBucket, type QItem, type QStatus } from './queue-data';
import './my-requests.css';
import './employee-pages.css';
import './mi.css';
import './queue.css';

/*
 * Rahul's My queue and Escalations. Same document style as My requests:
 * one heading, a sentence, a quiet number strip, text tabs, ruled rows.
 * Rows open the R-2041 case, MI-0042, or a lean item page. The parent owns the data.
 */

const top = () => document.querySelector('.ah-main')?.scrollTo({ top: 0 });
const STATUS_TONE: Record<QStatus, string> = { new: 'new', in_progress: 'in_progress', waiting: 'attention', resolved: 'completed' };

function Status({ s, text }: { s: QStatus; text: string }) {
  return <span className="mr-status qp-status" data-status={STATUS_TONE[s]}>{text}</span>;
}
function Sla({ m, s }: { m: number; s?: QStatus }) {
  return <span className="qp-sla" data-tone={slaTone(m, s)}>{slaText(m, s)}</span>;
}
function Prio({ p }: { p: string }) {
  return <span className="qp-prio" data-p={p}>{p}</span>;
}

function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string; n: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mr-filters" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className="mr-filter" onClick={() => onChange(t.id)}>
          {t.label}<span className="mr-filter-n">{t.n}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------- My queue ---------------- */

type QTab = 'open' | 'urgent' | 'new' | 'waiting' | 'resolved';
const isUrgent = (i: QItem) => i.status !== 'resolved' && (i.priority === 'P1' || i.priority === 'High' || i.slaMins <= 60);

export function QueuePage({ items, onOpen }: { items: QItem[]; onOpen: (i: QItem) => void }) {
  const [tab, setTab] = useState<QTab>('open');
  const [q, setQ] = useState('');
  const open = items.filter((i) => i.status !== 'resolved');
  const groups: Record<QTab, QItem[]> = {
    open, urgent: open.filter(isUrgent), new: open.filter((i) => i.status === 'new'),
    waiting: open.filter((i) => i.status === 'waiting'), resolved: items.filter((i) => i.status === 'resolved'),
  };
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return groups[tab]
      .filter((i) => !t || `${i.id} ${i.title} ${i.requester} ${i.team} ${i.location}`.toLowerCase().includes(t))
      .sort((a, b) => a.slaMins - b.slaMins);
  }, [tab, q, items]); // eslint-disable-line react-hooks/exhaustive-deps
  const atRisk = open.filter((i) => i.slaMins <= 60).length;

  return (
    <div className="mr qp">
      <section className="mr-main" aria-labelledby="qp-h">
        <header className="mr-head"><div><h1 id="qp-h">My queue</h1><p>Requests assigned to you, most urgent SLA first.</p></div></header>
        <dl className="mr-metrics">
          <div><dt>Open</dt><dd>{open.length}</dd></div>
          <div data-attn={atRisk || undefined}><dt>Breached or due within 1h</dt><dd>{atRisk}</dd></div>
          <div><dt>Waiting on others</dt><dd>{groups.waiting.length}</dd></div>
          <div><dt>Resolved today</dt><dd>{groups.resolved.length}</dd></div>
        </dl>
        <Tabs label="Filter queue" value={tab} onChange={(t) => { setTab(t); top(); }} tabs={[
          { id: 'open', label: 'All open', n: open.length },
          { id: 'urgent', label: 'Urgent', n: groups.urgent.length },
          { id: 'new', label: 'New', n: groups.new.length },
          { id: 'waiting', label: 'Waiting on others', n: groups.waiting.length },
          { id: 'resolved', label: 'Resolved today', n: groups.resolved.length },
        ]} />
        <div className="qp-tools">
          <label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Search queue</span><input type="search" value={q} placeholder="Search by request, person, team or office" onChange={(e) => setQ(e.target.value)} /></label>
          <span className="qp-count">{list.length} {list.length === 1 ? 'request' : 'requests'}</span>
        </div>
        <div className="qp-cols" aria-hidden="true"><span>Request</span><span>Priority</span><span>SLA</span><span>Status</span><span>With</span><span /></div>
        <ul className="mr-list" role="list">
          {list.length === 0 && <li className="mr-empty">{q ? 'No requests match that search.' : 'Nothing here right now.'}</li>}
          {list.map((i) => (
            <li key={i.id}>
              <button type="button" className="qp-row" onClick={() => onOpen(i)}>
                <span className="mr-row-main">
                  <span className="mr-row-title">{i.title}</span>
                  <span className="mr-row-meta">{i.id} · {i.requester}, {i.team} · {i.location}{i.linked ? ` · ${i.linked}` : ''}</span>
                </span>
                <Prio p={i.priority} />
                <Sla m={i.slaMins} s={i.status} />
                <Status s={i.status} text={i.statusText} />
                <span className="qp-with">{i.withWho}</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mr-sim">Sample data. SLA times count down from the moment each request was opened.</p>
      </section>
    </div>
  );
}

/* ---------------- Escalations ---------------- */

export function EscalationsPage({ items, onOpen, onTake }: { items: Escalation[]; onOpen: (e: Escalation) => void; onTake: (e: Escalation) => void }) {
  const by = (b: EscBucket) => items.filter((e) => e.bucket === b);
  const [tab, setTab] = useState<EscBucket>(by('you').length ? 'you' : 'team');
  const rank = (p: string) => ['P1', 'High', 'Medium', 'Low'].indexOf(p);
  const list = by(tab).sort((a, b) => rank(a.priority) - rank(b.priority) || a.slaMins - b.slaMins);
  const sub: Record<EscBucket, string> = {
    you: 'Escalated to you by the service desk, monitoring or Illuminaite.',
    team: 'Escalated to the Network team and not picked up yet. Take one to move it into your queue.',
    out: 'Items you escalated to someone else, and who has them now.',
    closed: 'Escalations resolved in the last 7 days.',
  };

  return (
    <div className="mr qp">
      <section className="mr-main" aria-labelledby="qe-h">
        <header className="mr-head"><div><h1 id="qe-h">Escalations</h1><p>Work that was escalated to you or your team, with the reason it came up.</p></div></header>
        <Tabs label="Escalations" value={tab} onChange={(t) => { setTab(t); top(); }} tabs={[
          { id: 'you', label: 'To you', n: by('you').length },
          { id: 'team', label: 'To your team', n: by('team').length },
          { id: 'out', label: 'You escalated', n: by('out').length },
          { id: 'closed', label: 'Closed', n: by('closed').length },
        ]} />
        <p className="qp-sub">{sub[tab]}</p>
        <div className="qp-cols qe-cols" aria-hidden="true"><span>Escalation</span><span>Priority</span><span>SLA</span><span>State</span><span /></div>
        <ul className="mr-list" role="list">
          {list.length === 0 && <li className="mr-empty">{tab === 'team' ? 'Nothing waiting for the team. Every escalation has an owner.' : 'Nothing here right now.'}</li>}
          {list.map((e) => (
            <li key={e.id} className="qe-item">
              <button type="button" className="qe-row" onClick={() => onOpen(e)}>
                <span className="mr-row-main">
                  <span className="mr-row-title">{e.title}</span>
                  <span className="mr-row-meta">{e.ref} · {tab === 'out' ? `To ${e.to}` : `From ${e.from}`} · {e.at}</span>
                  <span className="qe-reason">{e.reason}</span>
                </span>
                <Prio p={e.priority} />
                {e.bucket === 'closed' ? <span className="qp-sla">Met</span> : <Sla m={e.slaMins} />}
                <span className="qp-with">{e.state}</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
              {e.bucket === 'team' && (
                <div className="qe-act"><button type="button" className="ah-secondary ep-btn" onClick={() => onTake(e)}>Take it</button></div>
              )}
            </li>
          ))}
        </ul>
        <p className="mr-sim">Sample data.</p>
      </section>
    </div>
  );
}

/* ---------------- Lean item page ---------------- */

export function QueueItemPage({ item, onPatch, onOpenMi }: { item: QItem; onPatch: (p: Partial<QItem>) => void; onOpenMi?: () => void }) {
  const [note, setNote] = useState<string | null>(null);
  const act = (() => {
    if (item.status === 'new') return { label: 'Start work', run: () => { onPatch({ status: 'in_progress', statusText: 'In progress', withWho: 'You', latest: { at: 'Now', who: 'Rahul Sharma', text: 'Started work.' } }); setNote('Marked in progress. The requester has been told.'); } };
    if (item.status === 'in_progress') return { label: 'Mark resolved', run: () => { onPatch({ status: 'resolved', statusText: 'Resolved now', latest: { at: 'Now', who: 'Rahul Sharma', text: 'Resolved. Asked the requester to confirm.' } }); setNote(`Resolved. ${item.requester.split(' ')[0]} is asked to confirm it works.`); } };
    if (item.status === 'waiting') return { label: 'Send a reminder', run: () => setNote(`Reminder sent to ${item.withWho}.`) };
    return { label: 'Reopen', run: () => { onPatch({ status: 'in_progress', statusText: 'Reopened', latest: { at: 'Now', who: 'Rahul Sharma', text: 'Reopened.' } }); setNote('Reopened and back in your queue.'); } };
  })();

  return (
    <div className="mr qp qi">
      <article className="mr-main" aria-labelledby="qi-h">
        <header className="qi-head">
          <p className="mr-row-meta">{item.id} · {item.requester}, {item.team} · {item.location} · Opened {item.opened}</p>
          <h1 id="qi-h">{item.title}</h1>
        </header>
        <dl className="ep-facts qi-facts">
          <div><dt>Priority</dt><dd><Prio p={item.priority} /></dd></div>
          <div><dt>SLA</dt><dd><Sla m={item.slaMins} s={item.status} /></dd></div>
          <div><dt>Status</dt><dd>{item.statusText}</dd></div>
          <div><dt>With</dt><dd>{item.withWho}</dd></div>
        </dl>
        <section className="qi-sec"><h2>Summary</h2><p>{item.summary}</p></section>
        <section className="qi-sec">
          <h2>Recommended next step</h2>
          <p>{item.next}</p>
          <div className="ep-actions">
            <button type="button" className="ah-primary" onClick={act.run}>{act.label}</button>
            {item.linked && onOpenMi && <button type="button" className="ah-secondary ep-btn" onClick={onOpenMi}>Open {item.linked}</button>}
            {note && <span className="ep-hint" role="status">{note}</span>}
          </div>
        </section>
        <section className="qi-sec"><h2>Latest update</h2><p><span className="qi-when">{item.latest.at} · {item.latest.who}</span>{item.latest.text}</p></section>
        <p className="mr-sim">Sample data.</p>
      </article>
    </div>
  );
}

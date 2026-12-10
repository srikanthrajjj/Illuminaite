import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Glyph } from './icons';
import { ARTICLES, CATEGORIES, RECENT, type Approval, type Article, type RecentKind, type Update } from './employee-data';
import './employee-pages.css';

/*
 * Aisha's other sidebar pages: Approvals, Updates, Recent, Knowledge.
 * Same document style as My requests: one heading, a sentence of context, text tabs, ruled rows.
 * The parent owns the data that drives sidebar badges (approvals, updates) and the open article.
 */

function Head({ id, title, sub, action }: { id: string; title: string; sub: string; action?: ReactNode }) {
  return (
    <header className="mr-head">
      <div><h1 id={id}>{title}</h1><p>{sub}</p></div>
      {action}
    </header>
  );
}

function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string; n?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mr-filters" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className="mr-filter" onClick={() => onChange(t.id)}>
          {t.label}{t.n !== undefined && <span className="mr-filter-n">{t.n}</span>}
        </button>
      ))}
    </div>
  );
}

const top = () => document.querySelector('.ah-main')?.scrollTo({ top: 0 });

/* ---------------- Approvals ---------------- */

type ApTab = 'you' | 'asked' | 'done';
export function ApprovalsPage({ items, onDecide, onOpenRequest }: { items: Approval[]; onDecide: (id: string, state: 'approved' | 'declined') => void; onOpenRequest: (id: string) => void }) {
  const waiting = items.filter((a) => a.state === 'waiting' && !a.mine);
  const asked = items.filter((a) => a.mine && a.state === 'waiting');
  const done = items.filter((a) => a.state !== 'waiting');
  const [tab, setTab] = useState<ApTab>(waiting.length ? 'you' : 'asked');
  const [open, setOpen] = useState<string | null>(waiting[0]?.id ?? null);
  const list = tab === 'you' ? waiting : tab === 'asked' ? asked : done;

  return (
    <div className="mr ep">
      <section className="mr-main" aria-labelledby="ep-ap">
        <Head id="ep-ap" title="Approvals" sub="Requests from your team that need your decision, and ones you’re waiting on." />
        <Tabs label="Approvals" value={tab} onChange={setTab} tabs={[
          { id: 'you', label: 'Waiting on you', n: waiting.length },
          { id: 'asked', label: 'You asked for', n: asked.length },
          { id: 'done', label: 'Decided', n: done.length },
        ]} />
        <ul className="mr-list ep-list" role="list">
          {list.length === 0 && <li className="mr-empty">{tab === 'you' ? 'Nothing needs your decision. You’re all caught up.' : 'Nothing here right now.'}</li>}
          {list.map((a) => {
            const expanded = open === a.id;
            return (
              <li key={a.id} className="ep-ap" data-open={expanded || undefined}>
                <button type="button" className="ep-row" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : a.id)}>
                  <span className="mr-row-ico" aria-hidden>{a.mine ? <Glyph.keyLine /> : <Glyph.peopleLine />}</span>
                  <span className="mr-row-main">
                    <span className="mr-row-title">{a.title}</span>
                    <span className="mr-row-meta">{a.mine ? `With ${a.approver}` : `${a.who}, ${a.role}`}</span>
                  </span>
                  <span className="ep-when">{a.state === 'waiting' ? `Asked ${a.asked}` : `${a.state === 'approved' ? 'Approved' : 'Declined'} ${a.decidedAt}`}</span>
                  <ApState a={a} />
                  <Glyph.chevronDown className="ep-chev" />
                </button>
                {expanded && (
                  <div className="ep-ap-body">
                    <p className="ep-reason">{a.reason}</p>
                    <dl className="ep-facts">{a.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
                    {a.state === 'waiting' && !a.mine && (
                      <div className="ep-actions">
                        <button type="button" className="ah-primary" onClick={() => onDecide(a.id, 'approved')}>Approve</button>
                        <button type="button" className="ah-secondary ep-btn" onClick={() => onDecide(a.id, 'declined')}>Decline</button>
                        <span className="ep-hint">{a.who.split(' ')[0]} is told straight away. Access is set up automatically once you approve.</span>
                      </div>
                    )}
                    {a.mine && a.requestId && (
                      <div className="ep-actions">
                        <button type="button" className="ah-secondary ep-btn" onClick={() => onOpenRequest(a.requestId!)}>Open {a.requestId}</button>
                        <span className="ep-hint">{a.approver} asked a question. Reply on the request to keep it moving.</span>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mr-sim">Simulated data for this concept.</p>
      </section>
    </div>
  );
}

function ApState({ a }: { a: Approval }) {
  if (a.state === 'approved') return <span className="mr-status" data-status="completed"><Glyph.check className="mr-status-ico" />Approved</span>;
  if (a.state === 'declined') return <span className="mr-status" data-status="completed"><Glyph.close className="mr-status-ico" />Declined</span>;
  return a.mine
    ? <span className="mr-status" data-status="in_progress"><Glyph.progress className="mr-status-ico" />Waiting</span>
    : <span className="mr-status" data-status="attention"><Glyph.alert className="mr-status-ico" />Needs you</span>;
}

/* ---------------- Updates ---------------- */

type UpTab = 'all' | 'requests' | 'notices';
const UP_ICON = { request: Glyph.chatLine, approval: Glyph.peopleLine, notice: Glyph.bellLine, change: Glyph.refreshLine } as const;
const UP_LABEL = { request: 'Your request', approval: 'Approval', notice: 'IT notice', change: 'Planned change' } as const;

export function UpdatesPage({ items, onRead, onReadAll, onOpenRequest, onOpenArticle, onOpenApprovals }: {
  items: Update[]; onRead: (id: string) => void; onReadAll: () => void;
  onOpenRequest: (id: string) => void; onOpenArticle: (id: string) => void; onOpenApprovals: () => void;
}) {
  const [tab, setTab] = useState<UpTab>('all');
  const unread = items.filter((u) => u.unread).length;
  const shown = items.filter((u) => tab === 'all' || (tab === 'requests' ? (u.kind === 'request' || u.kind === 'approval') : (u.kind === 'notice' || u.kind === 'change')));
  const groups = (['Today', 'Earlier this week'] as const).map((g) => ({ g, rows: shown.filter((u) => u.group === g) })).filter((x) => x.rows.length);

  const open = (u: Update) => {
    onRead(u.id);
    if (u.requestId) onOpenRequest(u.requestId);
    else if (u.articleId) onOpenArticle(u.articleId);
    else if (u.kind === 'approval') onOpenApprovals();
  };

  return (
    <div className="mr ep">
      <section className="mr-main" aria-labelledby="ep-up">
        <Head id="ep-up" title="Updates" sub={unread ? `${unread} new since you last looked. News about your requests and IT at Brightwater.` : 'You’re all caught up. News about your requests and IT at Brightwater.'}
          action={<button type="button" className="ah-secondary ep-btn" disabled={!unread} onClick={onReadAll}><Glyph.check />Mark all as read</button>} />
        <Tabs label="Filter updates" value={tab} onChange={setTab} tabs={[
          { id: 'all', label: 'All', n: items.length },
          { id: 'requests', label: 'For you', n: items.filter((u) => u.kind === 'request' || u.kind === 'approval').length },
          { id: 'notices', label: 'IT notices', n: items.filter((u) => u.kind === 'notice' || u.kind === 'change').length },
        ]} />
        {groups.map(({ g, rows }) => (
          <section key={g} className="ep-group" aria-label={g}>
            <h2 className="ep-group-h">{g}</h2>
            <ul className="mr-list" role="list">
              {rows.map((u) => {
                const Ico = UP_ICON[u.kind];
                const actionable = !!(u.requestId || u.articleId || u.kind === 'approval');
                return (
                  <li key={u.id}>
                    <button type="button" className="ep-up" data-unread={u.unread || undefined} onClick={() => (actionable ? open(u) : onRead(u.id))}>
                      <span className="mr-row-ico" aria-hidden><Ico /></span>
                      <span className="ep-up-main">
                        <span className="ep-up-kind">{UP_LABEL[u.kind]}{u.unread && <span className="ep-new"><i aria-hidden />New</span>}</span>
                        <span className="mr-row-title">{u.title}</span>
                        <span className="ep-up-body">{u.body}</span>
                      </span>
                      <span className="ep-when">{u.at}</span>
                      {actionable ? <Glyph.chevronRight className="mr-row-chev" /> : <span />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="mr-sim">Simulated data for this concept.</p>
      </section>
    </div>
  );
}

/* ---------------- Recent ---------------- */

type RcTab = 'all' | RecentKind;
const RC_ICON = { conversation: Glyph.chatLine, request: Glyph.listCheck, article: Glyph.fileDoc, approval: Glyph.peopleLine } as const;

export function RecentPage({ onOpenRequest, onOpenArticle, onOpenApprovals }: { onOpenRequest: (id: string) => void; onOpenArticle: (id: string) => void; onOpenApprovals: () => void }) {
  const [tab, setTab] = useState<RcTab>('all');
  const shown = RECENT.filter((r) => tab === 'all' || r.kind === tab);
  const groups = (['Today', 'Yesterday', 'This week'] as const).map((g) => ({ g, rows: shown.filter((r) => r.group === g) })).filter((x) => x.rows.length);
  const n = (k: RecentKind) => RECENT.filter((r) => r.kind === k).length;
  return (
    <div className="mr ep">
      <section className="mr-main" aria-labelledby="ep-rc">
        <Head id="ep-rc" title="Recent" sub="Pick up where you left off: conversations, requests and articles from the last seven days." />
        <Tabs label="Filter recent" value={tab} onChange={setTab} tabs={[
          { id: 'all', label: 'All', n: RECENT.length },
          { id: 'conversation', label: 'Conversations', n: n('conversation') },
          { id: 'request', label: 'Requests', n: n('request') },
          { id: 'article', label: 'Articles', n: n('article') },
        ]} />
        {groups.map(({ g, rows }) => (
          <section key={g} className="ep-group" aria-label={g}>
            <h2 className="ep-group-h">{g}</h2>
            <ul className="mr-list" role="list">
              {rows.map((r) => {
                const Ico = RC_ICON[r.kind];
                return (
                  <li key={r.id}>
                    <button type="button" className="ep-rc" onClick={() => (r.requestId ? onOpenRequest(r.requestId) : r.articleId ? onOpenArticle(r.articleId) : onOpenApprovals())}>
                      <span className="mr-row-ico" aria-hidden><Ico /></span>
                      <span className="mr-row-main"><span className="mr-row-title">{r.title}</span><span className="mr-row-meta">{r.meta}</span></span>
                      <Glyph.chevronRight className="mr-row-chev" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="mr-sim">Simulated data for this concept.</p>
      </section>
    </div>
  );
}

/* ---------------- Knowledge ---------------- */

export function KnowledgePage({ article, onOpen, onAsk }: { article: string | undefined; onOpen: (id: string) => void; onAsk: (q: string) => void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const current = ARTICLES.find((a) => a.id === article);
  useEffect(() => { top(); }, [article]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ARTICLES.filter((a) => (cat === 'All' || a.category === cat) && (!t || `${a.title} ${a.summary} ${a.category}`.toLowerCase().includes(t)));
  }, [q, cat]);

  if (current) return <ArticleView a={current} onOpen={onOpen} onAsk={onAsk} />;

  return (
    <div className="mr ep">
      <section className="mr-main" aria-labelledby="ep-kb">
        <Head id="ep-kb" title="Knowledge" sub="Short, tested guides from Brightwater IT. Most fixes take under five minutes." />
        <label className="ep-search">
          <Glyph.search aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles, for example “VPN” or “printer”" aria-label="Search knowledge" />
          {q && <button type="button" className="ep-clear" aria-label="Clear search" onClick={() => setQ('')}><Glyph.close /></button>}
        </label>
        <Tabs label="Categories" value={cat} onChange={setCat} tabs={CATEGORIES.map((c) => ({ id: c, label: c }))} />
        <ul className="mr-list" role="list">
          {shown.length === 0 && (
            <li className="mr-empty ep-empty">
              <p>No articles match “{q}”.</p>
              <button type="button" className="ah-primary" onClick={() => onAsk(q)}>Ask Illuminaite instead</button>
            </li>
          )}
          {shown.map((a) => (
            <li key={a.id}>
              <button type="button" className="ep-kb" onClick={() => onOpen(a.id)}>
                <span className="mr-row-ico" aria-hidden><Glyph.fileDoc /></span>
                <span className="mr-row-main"><span className="mr-row-title">{a.title}</span><span className="ep-up-body">{a.summary}</span></span>
                <span className="ep-when">{a.category} · {a.minutes} min read</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mr-sim">Simulated data for this concept.</p>
      </section>
    </div>
  );
}

function ArticleView({ a, onOpen, onAsk }: { a: Article; onOpen: (id: string) => void; onAsk: (q: string) => void }) {
  const [helpful, setHelpful] = useState<null | boolean>(null);
  const related = ARTICLES.filter((x) => x.category === a.category && x.id !== a.id).slice(0, 2);
  return (
    <div className="mr ep ep-article-wrap">
      <article className="ep-article" aria-labelledby="ep-art-h">
        <p className="ep-art-meta">{a.category} · {a.minutes} min read · Updated {a.updated}</p>
        <h1 id="ep-art-h">{a.title}</h1>
        <p className="ep-art-intro">{a.intro}</p>
        <h2>Steps</h2>
        <ol className="ep-steps">{a.steps.map((s, i) => <li key={i}><span aria-hidden>{i + 1}</span>{s}</li>)}</ol>
        {a.note && <p className="ep-note"><Glyph.alert aria-hidden />{a.note}</p>}

        <div className="ep-art-foot">
          {helpful === null ? (
            <div className="ep-helpful">
              <span>Did this fix it?</span>
              <button type="button" className="ah-secondary ep-btn" onClick={() => setHelpful(true)}>Yes</button>
              <button type="button" className="ah-secondary ep-btn" onClick={() => setHelpful(false)}>No</button>
            </div>
          ) : helpful ? (
            <p className="ep-thanks"><Glyph.check aria-hidden />Great. Thanks for letting us know.</p>
          ) : (
            <div className="ep-helpful">
              <span>Sorry about that. Illuminaite can check your laptop and fix it with you.</span>
              <button type="button" className="ah-primary" onClick={() => onAsk(a.ask)}>Get help with this</button>
            </div>
          )}
        </div>

        {related.length > 0 && (
          <section className="ep-related" aria-label="Related articles">
            <h2>Related</h2>
            <ul role="list">{related.map((r) => <li key={r.id}><button type="button" onClick={() => onOpen(r.id)}><Glyph.fileDoc aria-hidden />{r.title}</button></li>)}</ul>
          </section>
        )}
      </article>
    </div>
  );
}

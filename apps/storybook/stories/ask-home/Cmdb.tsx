import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AssistDrawer, type AssistMsg } from './AssistDrawer';
import { Glyph } from './icons';
import {
  AFFECTED_PATH, CHANGES, CIS, PATH_BROKEN_AFTER, PATH_SERVICES, STATUS_LABEL,
  ciById, dependantsDeep, needs, usedBy, type Change, type Ci,
} from './cmdb-data';
import './workbench.css';
import './cmdb.css';

/*
 * AI-assisted CMDB for the Illuminaite concept. Infrastructure comes to Rahul in context first
 * (the affected path on R-2041 and MI-0042), then as a standalone explorer and a changes view.
 * All sample data; nothing implies a live integration.
 */

export const SampleData = () => <span className="cm-sample" title="Illustrative data for this concept. Not connected to live systems.">Sample data</span>;
const Mark = ({ s }: { s: Ci['status'] }) => <span className="cm-mark" data-s={s} aria-hidden />;
const name = (id: string) => ciById(id)?.name ?? id;

/* ---------- Affected path strip ---------- */
const STEP_STATE = { ok: 'Connected', fail: 'Certificate rejected', unreached: 'Not reached' } as const;
export function AffectedPath({ onPick, highlight = [], selected, onExplore, title = 'Affected path' }: { onPick: (id: string) => void; highlight?: string[]; selected?: string | null; onExplore?: () => void; title?: string }) {
  const hl = new Set(highlight);
  const [apps, setApps] = useState(false);
  const appsRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!apps) return;
    const off = (e: MouseEvent) => { if (!appsRef.current?.contains(e.target as Node)) setApps(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setApps(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [apps]);
  const reached = (id: string) => AFFECTED_PATH.findIndex((p) => p.id === id) <= AFFECTED_PATH.findIndex((p) => p.id === PATH_BROKEN_AFTER) + 1;
  const appsOn = PATH_SERVICES.some((id) => hl.has(id) || selected === id);
  return (
    <section className="wb-sec cm-path" aria-labelledby="cm-path-h">
      <div className="wb-sec-head">
        <h2 id="cm-path-h" className="wb-eyebrow">{title}</h2>
        <span className="cm-head-end"><span className="cm-sample-text">Sample data</span>{onExplore && <button type="button" className="wb-link" onClick={onExplore}>Open in Infrastructure <Glyph.chevronRight /></button>}</span>
      </div>
      <div className="cm-path-panel">
        <ol className="cm-steps" aria-label="From the laptop to the apps">
          {AFFECTED_PATH.map((p) => {
            const st = p.id === 'gw-lon2' ? 'fail' : reached(p.id) ? 'ok' : 'unreached';
            return (
              <li key={p.id} className="cm-step" data-state={st}>
                <button type="button" className="cm-node" data-hl={hl.has(p.id) || undefined} aria-pressed={selected === p.id} onClick={() => onPick(p.id)}>
                  <span className="cm-step-bar" aria-hidden />
                  <b>{p.label}</b>
                  <span className="cm-step-state">{STEP_STATE[st]}</span>
                </button>
              </li>
            );
          })}
          <li className="cm-step cm-apps" data-state="unreached" ref={appsRef}>
            <button type="button" className="cm-node" data-hl={appsOn || undefined} aria-expanded={apps} aria-haspopup="true" onClick={() => setApps(!apps)}>
              <span className="cm-step-bar" aria-hidden />
              <b>{PATH_SERVICES.length} apps <Glyph.chevronDown className="cm-step-chev" /></b>
              <span className="cm-step-state">{STEP_STATE.unreached}</span>
            </button>
            {apps && (
              <div className="cm-apps-menu" role="menu">
                {PATH_SERVICES.map((id) => <button key={id} type="button" role="menuitem" aria-pressed={selected === id} onClick={() => { setApps(false); onPick(id); }}>{name(id)}</button>)}
              </div>
            )}
          </li>
        </ol>
        <p className="cm-path-note">The gateway vpn-lon-2 rejects the laptop’s certificate under policy v14, changed at 07:40. Sign-in and MFA pass. Select a step for details.</p>
      </div>
    </section>
  );
}

/* ---------- CI card (shared) ---------- */
export function CiCard({ id, onPick, onClose, onAsk }: { id: string; onPick: (id: string) => void; onClose?: () => void; onAsk?: (q: string) => void }) {
  const c = ciById(id);
  const [show, setShow] = useState<'deps' | 'history' | null>(null);
  const [details, setDetails] = useState(false);
  useEffect(() => { setShow(null); setDetails(false); }, [id]);
  if (!c) return null;
  const deep = dependantsDeep(id);
  const lastChange = c.history.find((h) => h.kind === 'change');
  return (
    <article className="cm-card" aria-label={`${c.name}, ${c.type}`}>
      <header className="cm-card-head">
        <div>
          <p className="cm-card-type">{c.type} · {c.owner}</p>
          <h3>{c.name}</h3>
        </div>
        {onClose && <button type="button" className="cm-x" aria-label="Close" onClick={onClose}><Glyph.close /></button>}
      </header>
      <dl className="cm-card-facts">
        <div><dt>Status</dt><dd><Mark s={c.status} />{STATUS_LABEL[c.status]}</dd></div>
        <div><dt>Criticality</dt><dd>{c.criticality}</dd></div>
        <div><dt>Depend on it</dt><dd>{deep.length}</dd></div>
        <div><dt>Open incidents</dt><dd>{c.incidents.length ? c.incidents.join(', ') : 'None'}</dd></div>
      </dl>
      <p className="cm-card-sum">{c.summary}</p>
      {lastChange && <p className="cm-card-last"><span>Last change</span>{lastChange.at} · {lastChange.text}{lastChange.ref ? ` (${lastChange.ref})` : ''}</p>}
      <div className="cm-card-acts">
        <button type="button" className="ah-secondary wb-sm" aria-expanded={show === 'deps'} onClick={() => setShow(show === 'deps' ? null : 'deps')}>{show === 'deps' ? 'Hide dependencies' : 'Show dependencies'}</button>
        <button type="button" className="ah-secondary wb-sm" aria-expanded={show === 'history'} onClick={() => setShow(show === 'history' ? null : 'history')}>{show === 'history' ? 'Hide history' : 'Show history'}</button>
        {onAsk && <button type="button" className="wb-link" onClick={() => onAsk(`Which systems depend on ${c.name}?`)}>Ask Illuminaite</button>}
      </div>
      {show === 'deps' && (
        <div className="cm-deps">
          <RelList title="Depends on" rels={needs(id).map((r) => [r.to, r.label])} onPick={onPick} />
          <RelList title="Used by" rels={usedBy(id).map((r) => [r.from, r.label])} onPick={onPick} />
        </div>
      )}
      {show === 'history' && (
        c.history.length
          ? <ol className="cm-hist">{c.history.map((h, i) => <li key={i} data-kind={h.kind}><time>{h.at}</time><span>{h.kind === 'change' ? 'Change' : 'Incident'}</span><p>{h.text}{h.ref ? <em> {h.ref}</em> : null}</p></li>)}</ol>
          : <p className="cm-empty">No changes or incidents in the last 90 days.</p>
      )}
      <button type="button" className="cm-more" aria-expanded={details} onClick={() => setDetails((d) => !d)}><Glyph.chevronDown />Details</button>
      {details && <dl className="cm-kv">{c.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </article>
  );
}
function RelList({ title, rels, onPick }: { title: string; rels: [string, string][]; onPick: (id: string) => void }) {
  return (
    <div>
      <p className="cm-rel-h">{title} <span>{rels.length}</span></p>
      {rels.length ? <ul className="cm-rel">{rels.map(([id, label]) => { const c = ciById(id)!; return <li key={id + label}><button type="button" onClick={() => onPick(id)}><Mark s={c.status} /><b>{c.name}</b><em>{label}</em></button></li>; })}</ul> : <p className="cm-empty">Nothing</p>}
    </div>
  );
}

/* ---------- CI-aware assistant answers ---------- */
const Tag = ({ t }: { t: 'verified' | 'hypothesis' }) => <p className="mi-ai-tag"><span className="wb-type" data-type={t}>{t === 'verified' ? 'Fact' : 'Hypothesis'}</span></p>;
const Src = ({ children }: { children: ReactNode }) => <p className="mi-src">Sources: {children}</p>;

/** Find a CI the question names, else use the one in focus. */
const ciIn = (q: string, focus: string) => {
  const t = q.toLowerCase();
  const hit = CIS.find((c) => t.includes(c.name.toLowerCase())) ?? (/gateway|lon-?2/.test(t) ? ciById('gw-lon2') : /lon-?1/.test(t) ? ciById('gw-lon1') : /polic|v14/.test(t) ? ciById('pol-v14') : /intranet|sharepoint/.test(t) ? ciById('app-intranet') : null);
  return hit?.id ?? focus;
};

export interface CmdbAnswer { body: ReactNode; highlight: string[] }
/** Answers the brief's infrastructure questions. Returns null when the question isn't about infrastructure. */
export function cmdbAnswer(q: string, focus: string, onPick?: (id: string) => void): CmdbAnswer | null {
  const id = ciIn(q, focus);
  const c = ciById(id)!;
  const link = (x: string) => onPick ? <button type="button" className="wb-link wb-inline" onClick={() => onPick(x)}>{name(x)}</button> : <b>{name(x)}</b>;
  if (/modif|if we change|what could be affected|blast|impact of chang|roll ?back|if .*polic/i.test(q)) {
    const target = /polic|v14/i.test(q) ? 'pol-v14' : id;
    const deep = dependantsDeep(target);
    const svcs = deep.filter((x) => ciById(x)?.type === 'Application');
    return { highlight: [target, ...deep], body: <>
      <Tag t="verified" /><p>{link(target)} is used by {deep.length} items, directly or through others, including {svcs.map((x, i) => <Fragment key={x}>{i > 0 && ', '}{link(x)}</Fragment>)}.</p>
      <Tag t="hypothesis" /><p>Changing it would affect up to <b>1,240 remote staff</b> on both gateways. Office staff and cloud apps (Email, Salesforce) wouldn’t be affected, because they don’t go through the VPN.</p>
      <p>Checks before approving: test a CA 1 and a CA 2 laptop in the IT pilot group, confirm quarantine still catches other posture failures, and have the rollback ready.</p>
      <Src>Sample CMDB relationships, change history</Src></> };
  }
  if (/depend|rely|relies|downstream|uses? (this|it)|what (needs|uses)/i.test(q)) {
    const direct = usedBy(id); const deep = dependantsDeep(id);
    return { highlight: [id, ...deep], body: <>
      <Tag t="verified" /><p><b>{direct.length}</b> items depend on {link(id)} directly: {direct.map((r, i) => <Fragment key={r.from}>{i > 0 && ', '}{link(r.from)} ({r.label})</Fragment>)}.</p>
      {deep.length > direct.length && <p>Through them, {deep.length - direct.length} more: {deep.filter((x) => !direct.some((r) => r.from === x)).map((x, i) => <Fragment key={x}>{i > 0 && ', '}{link(x)}</Fragment>)}.</p>}
      <Src>Sample CMDB relationships</Src></> };
  }
  if (/other incidents|incidents? (affected|before|on|hit)|incident history|history|previous|happened before/i.test(q)) {
    const inc = c.history.filter((h) => h.kind === 'incident');
    return { highlight: [id], body: <>
      <Tag t="verified" /><p>{link(id)} has {c.incidents.length ? <>open incidents <b>{c.incidents.join(', ')}</b></> : 'no open incidents'}.{inc.length ? ' In the last 90 days:' : ' No past incidents in the last 90 days.'}</p>
      {inc.length > 0 && <ul className="mi-ai-list">{inc.map((h) => <li key={h.at + h.text}>{h.at}: {h.text}{h.ref ? ` (${h.ref})` : ''}</li>)}</ul>}
      <Src>Sample CMDB incident links</Src></> };
  }
  if (/chang|recent/i.test(q)) {
    const list = CHANGES.filter((x) => x.cis.includes(id));
    const rel = list.length ? list : CHANGES.slice(0, 3);
    return { highlight: [id, ...rel.flatMap((x) => x.cis)], body: <>
      <Tag t="verified" /><p>{list.length ? <>Changes touching {link(id)}:</> : <>Nothing changed on {link(id)} recently. Latest changes nearby:</>}</p>
      <ul className="mi-ai-list">{rel.map((x) => <li key={x.id}><b>{x.id}</b> {x.title} · {x.when} · {x.state}</li>)}</ul>
      {rel.some((x) => x.id === 'CHG-4471') && <><Tag t="hypothesis" /><p>CHG-4471 at 07:40 is the likely cause of MI-0042 (94%).</p></>}
      <Src>Sample change records</Src></> };
  }
  if (/own|who (runs|looks after)/i.test(q)) return { highlight: [id], body: <><Tag t="verified" /><p>{link(id)} is owned by the <b>{c.owner}</b>. Criticality {c.criticality.toLowerCase()}.</p><Src>Sample CMDB</Src></> };
  return null;
}
export const CMDB_PROMPTS = ['Which systems depend on vpn-lon-2?', 'Have other incidents affected vpn-lon-2?', 'What changed recently?', 'What could be affected if we modify this policy?'];

/* ---------- Infrastructure explorer ---------- */
const TYPES = ['All types', ...Array.from(new Set(CIS.map((c) => c.type)))];
export function InfraExplorer({ initialFocus, onOpenIncident }: { initialFocus?: string | null; onOpenIncident?: (ref: string) => void }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('All types');
  const [view, setView] = useState<'list' | 'graph'>('list');
  const [sel, setSel] = useState<string | null>(initialFocus ?? null);
  const [trail, setTrail] = useState<string[]>(initialFocus ? [initialFocus] : []);
  const [hl, setHl] = useState<string[]>([]);
  const [panel, setPanel] = useState(false);
  const [msgs, setMsgs] = useState<AssistMsg[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  const mid = useRef(1);
  void onOpenIncident;
  const pick = (id: string) => { setSel(id); setTrail((t) => (t.at(-1) === id ? t : [...t.slice(-5), id])); };
  const focus = sel ?? 'gw-lon2';
  const list = CIS.filter((c) => (type === 'All types' || c.type === type) && (!q.trim() || `${c.name} ${c.type} ${c.owner}`.toLowerCase().includes(q.trim().toLowerCase())));
  const ask = (text: string) => {
    setPanel(true);
    setMsgs((m) => [...m, { id: mid.current++, from: 'you', body: text }]);
    setThinking('Reading the sample CMDB');
    window.setTimeout(() => {
      setThinking(null);
      const a = cmdbAnswer(text, focus, (id) => { pick(id); setView('graph'); });
      if (a) { setHl(a.highlight); if (view === 'list') setView('graph'); if (!sel) pick(a.highlight[0]!); }
      setMsgs((m) => [...m, { id: mid.current++, from: 'ai', body: a?.body ?? <p>I can tell you what depends on a component, its incident history, recent changes, or what a change could affect. Try one of the suggestions.</p> }]);
    }, 700);
  };
  return (
    <div className="wb cm">
      <div className="wb-canvas">
        <header className="wb-head">
          <h1 className="wb-title">Infrastructure</h1>
          <div className="wb-sub"><span>{CIS.length} configuration items · how they connect, who owns them and what changed</span><SampleData /></div>
        </header>
        <div className="cm-tools">
          <label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Search</span><input type="search" value={q} placeholder="Search by name, type or owner" onChange={(e) => setQ(e.target.value)} /></label>
          <label className="mi-select"><span className="ah-sr">Type</span><select value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <div className="wb-filters" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === 'list'} onClick={() => setView('list')}>List</button>
            <button type="button" role="tab" aria-selected={view === 'graph'} onClick={() => { setView('graph'); if (!sel) pick('gw-lon2'); }}>Graph</button>
          </div>
        </div>
        <div className="cm-split" data-has-card={sel ? true : undefined}>
          <div className="cm-main">
            {view === 'list' ? (
              <div className="wb-table-wrap">
                <table className="wb-table cm-table">
                  <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Owner</th><th scope="col">Status</th><th scope="col">Criticality</th><th scope="col">Depend on it</th><th scope="col">Incidents</th></tr></thead>
                  <tbody>
                    {list.map((c) => (
                      <tr key={c.id} data-sel={sel === c.id || undefined} onClick={() => pick(c.id)}>
                        <td><button type="button" className="cm-rowbtn" onClick={(e) => { e.stopPropagation(); pick(c.id); }}>{c.name}</button></td>
                        <td>{c.type}</td><td>{c.owner}</td>
                        <td><span className="cm-st"><Mark s={c.status} />{STATUS_LABEL[c.status]}</span></td>
                        <td>{c.criticality}</td><td className="wb-mono">{dependantsDeep(c.id).length}</td>
                        <td>{c.incidents.join(', ') || '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {list.length === 0 && <p className="mi-empty">Nothing matches. Try another name or type.</p>}
              </div>
            ) : (
              <FocusGraph id={focus} highlight={hl} onPick={pick} trail={trail} onTrail={(i) => { const id = trail[i]!; setSel(id); setTrail(trail.slice(0, i + 1)); }} />
            )}
          </div>
          {sel && <aside className="cm-side" aria-label="Selected item"><CiCard id={sel} onPick={pick} onClose={() => { setSel(null); setHl([]); }} onAsk={ask} /></aside>}
        </div>
      </div>
      <AssistDrawer open={panel} onOpenChange={setPanel} context="Infrastructure · sample data"
        intro={<><p>Ask me how things connect. I answer from this sample CMDB and mark what’s a fact and what’s my estimate.</p>{sel && <p>Looking at <b>{name(sel)}</b>.</p>}</>}
        prompts={CMDB_PROMPTS.map((label) => ({ label, run: () => ask(label) }))} messages={msgs} thinking={thinking} onAsk={ask} />
    </div>
  );
}

/** One CI in the middle, what it depends on to the left, what depends on it to the right. Click to move outward. */
function FocusGraph({ id, highlight, onPick, trail, onTrail }: { id: string; highlight: string[]; onPick: (id: string) => void; trail: string[]; onTrail: (i: number) => void }) {
  const left = needs(id).map((r) => ({ id: r.to, label: r.label }));
  const right = usedBy(id).map((r) => ({ id: r.from, label: r.label }));
  const ROW = 64, H = Math.max(left.length, right.length, 1) * ROW + 24;
  const hl = new Set(highlight);
  const y = (i: number, n: number) => H / 2 + (i - (n - 1) / 2) * ROW;
  const c = ciById(id)!;
  const node = (n: { id: string; label: string }, side: 'l' | 'r', i: number, total: number) => {
    const x = ciById(n.id)!;
    return (
      <button key={side + n.id} type="button" className="cm-gnode" data-side={side} data-s={x.status} data-hl={hl.has(n.id) || undefined} style={{ top: y(i, total) - 24 }} onClick={() => onPick(n.id)}>
        <span className="cm-node-top"><Mark s={x.status} /><b>{x.name}</b></span><span className="cm-node-sub">{side === 'l' ? n.label : `${n.label}`}</span>
      </button>
    );
  };
  return (
    <div className="cm-graph-wrap">
      <nav className="cm-trail" aria-label="Path">{trail.map((t, i) => <Fragment key={t + i}>{i > 0 && <Glyph.chevronRight className="cm-trail-sep" />}<button type="button" aria-current={i === trail.length - 1 || undefined} onClick={() => onTrail(i)}>{name(t)}</button></Fragment>)}</nav>
      <div className="cm-graph-cols"><span>Depends on · {left.length}</span><span /><span>Used by · {right.length}</span></div>
      <div className="cm-graph" style={{ height: H }}>
        <svg className="cm-edges" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden>
          {left.map((n, i) => <path key={'l' + n.id} data-hl={hl.has(n.id) || undefined} d={`M 300 ${y(i, left.length)} C 350 ${y(i, left.length)}, 340 ${H / 2}, 390 ${H / 2}`} />)}
          {right.map((n, i) => <path key={'r' + n.id} data-hl={hl.has(n.id) || undefined} d={`M 610 ${H / 2} C 660 ${H / 2}, 650 ${y(i, right.length)}, 700 ${y(i, right.length)}`} />)}
        </svg>
        {left.map((n, i) => node(n, 'l', i, left.length))}
        <div className="cm-gfocus" data-s={c.status} style={{ top: H / 2 - 34 }}>
          <span className="cm-node-top"><Mark s={c.status} /><b>{c.name}</b></span>
          <span className="cm-node-sub">{c.type} · {c.owner}</span>
          {c.incidents.length > 0 && <span className="cm-tag">{c.incidents.join(', ')}</span>}
        </div>
        {right.map((n, i) => node(n, 'r', i, right.length))}
        {left.length === 0 && <p className="cm-gnone" data-side="l">Depends on nothing in this sample</p>}
        {right.length === 0 && <p className="cm-gnone" data-side="r">Nothing depends on it</p>}
      </div>
    </div>
  );
}

/* ---------- Change intelligence ---------- */
export function ChangesPage() {
  const [open, setOpen] = useState<string | null>('CHG-4479');
  const [done, setDone] = useState<Record<string, Record<string, string | true>>>({});
  const [running, setRunning] = useState<string | null>(null);
  const [state, setState] = useState<Record<string, Change['state']>>({});
  const [ci, setCi] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [msgs, setMsgs] = useState<AssistMsg[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  const mid = useRef(1);
  const runChecks = (ch: Change) => {
    setRunning(ch.id);
    ch.checks.filter((k) => k.auto).forEach((k, i) => window.setTimeout(() => setDone((d) => ({ ...d, [ch.id]: { ...d[ch.id], [k.id]: k.auto! } })), 600 * (i + 1)));
    window.setTimeout(() => setRunning(null), 600 * ch.checks.filter((k) => k.auto).length + 100);
  };
  const tick = (ch: Change, k: string) => setDone((d) => { const cur = { ...d[ch.id] }; if (cur[k]) delete cur[k]; else cur[k] = true; return { ...d, [ch.id]: cur }; });
  const ask = (text: string, focus = 'pol-v14') => {
    setPanel(true); setCi(null);
    setMsgs((m) => [...m, { id: mid.current++, from: 'you', body: text }]);
    setThinking('Reading change records');
    window.setTimeout(() => { setThinking(null); const a = cmdbAnswer(text, focus, (id) => setCi(id)); setMsgs((m) => [...m, { id: mid.current++, from: 'ai', body: a?.body ?? <p>I can explain what a change could affect, what changed recently, or what depends on a component.</p> }]); }, 700);
  };
  const pending = CHANGES.filter((c) => (state[c.id] ?? c.state) === 'Awaiting approval').length;
  return (
    <div className="wb cm">
      <div className="wb-canvas">
        <header className="wb-head">
          <h1 className="wb-title">Change events</h1>
          <div className="wb-sub"><span>{CHANGES.length} recent and upcoming changes · {pending} waiting for approval</span><SampleData /></div>
        </header>
        <ul className="cm-changes">
          {CHANGES.map((ch) => {
            const st = state[ch.id] ?? ch.state;
            const isOpen = open === ch.id;
            const d = done[ch.id] ?? {};
            const allDone = ch.checks.every((k) => d[k.id]);
            return (
              <li key={ch.id} className="cm-chg" data-open={isOpen || undefined}>
                <button type="button" className="cm-chg-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : ch.id)}>
                  <span className="wb-mono">{ch.id}</span>
                  <span className="cm-chg-title"><b>{ch.title}</b><em>{ch.when} · {ch.by} · {ch.risk} risk</em></span>
                  <span className="cm-chg-st" data-s={st}>{st}</span>
                  <Glyph.chevronDown className="wb-ev-chev" />
                </button>
                {isOpen && (
                  <div className="cm-chg-body">
                    <p className="cm-insight"><span className="wb-type" data-type={ch.insight.type}>{ch.insight.type === 'verified' ? 'Fact' : 'Hypothesis'}</span>{ch.insight.text}{ch.insight.confidence ? <em> {ch.insight.confidence}%</em> : null}</p>
                    <div className="cm-blast">
                      <div><p className="cm-rel-h">Components</p><div className="cm-chips">{ch.cis.map((id) => { const c = ciById(id)!; return <button key={id} type="button" className="cm-svc" aria-pressed={ci === id} onClick={() => { setCi(id); setPanel(true); }}><Mark s={c.status} />{c.name}</button>; })}</div></div>
                      <div><p className="cm-rel-h">Services likely affected</p><p>{ch.services.join(', ')}</p></div>
                      <div><p className="cm-rel-h">People</p><p>{ch.users}</p></div>
                    </div>
                    {ch.checks.length > 0 && (
                      <div className="cm-checks">
                        <div className="cm-checks-head"><p className="cm-rel-h">Checks before approving <span>{Object.keys(d).length}/{ch.checks.length}</span></p>
                          {st === 'Awaiting approval' || st === 'Scheduled' ? <button type="button" className="ah-secondary wb-sm" disabled={running === ch.id} onClick={() => runChecks(ch)}>{running === ch.id ? 'Running checks…' : 'Run automatic checks'}</button> : null}
                        </div>
                        <ul>{ch.checks.map((k) => (
                          <li key={k.id} data-done={d[k.id] ? true : undefined}>
                            <label><input type="checkbox" checked={!!d[k.id]} onChange={() => tick(ch, k.id)} /><span>{k.text}{!k.auto && <em> · manual</em>}</span></label>
                            {typeof d[k.id] === 'string' && <p>{d[k.id] as string}</p>}
                          </li>
                        ))}</ul>
                      </div>
                    )}
                    <div className="wb-rec-actions">
                      {st === 'Awaiting approval' && <button type="button" className="ah-primary" disabled={!allDone} onClick={() => setState((s) => ({ ...s, [ch.id]: 'Approved' }))}>Approve change</button>}
                      {st === 'Awaiting approval' && !allDone && <span className="wb-muted">Finish the checks to approve.</span>}
                      {st === 'Approved' && <span className="cm-ok"><Glyph.check />Approved. It runs from MI-0042 with a pilot first.</span>}
                      <button type="button" className="wb-link" onClick={() => ask('What could be affected if we modify this policy?', ch.cis[0])}>Ask what this could affect</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <AssistDrawer open={panel} onOpenChange={setPanel} context="Change events · sample data"
        intro={<p>I estimate what a change could affect from the sample CMDB, and suggest checks before you approve.</p>}
        prompts={CMDB_PROMPTS.slice(2).map((label) => ({ label, run: () => ask(label) }))}
        pinned={ci ? <CiCard id={ci} onPick={setCi} onClose={() => setCi(null)} /> : undefined}
        messages={msgs} thinking={thinking} onAsk={(t) => ask(t)} />
    </div>
  );
}

/** Small hook for pages that show the strip: selected CI + highlight state. */
export function useCiFocus() {
  const [ci, setCi] = useState<string | null>(null);
  const [hl, setHl] = useState<string[]>([]);
  return useMemo(() => ({ ci, setCi, hl, setHl }), [ci, hl]);
}

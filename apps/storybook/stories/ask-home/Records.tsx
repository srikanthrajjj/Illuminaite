import { useMemo, useState, type ReactNode } from 'react';
import { Glyph } from './icons';
import { AssistSparkle } from './AssistDrawer';
import {
  CHANGE_FOR, CI_INFO, PROBLEM_LABEL, RES_CODES, STATUS_LABEL, SUGGESTED, slaLeft, slaTone,
  type Activity, type Incident, type Prio, type Problem, type RStatus, type Resolution,
} from './records-data';
import './my-requests.css';
import './queue.css';
import './mi.css';
import './records.css';

/*
 * Records: one layout for incident, problem (and later change).
 *   List    saved views as tabs, lean columns, one Illuminaite line on top when it spots a pattern
 *   Record  header (title, status, priority, target, owner), Illuminaite summary with the next step,
 *           activity timeline in the middle, editable fields in a side column. Locked and system
 *           fields sit under a closed "System" fold. No debug buttons.
 */

const top = () => document.querySelector('.ah-main')?.scrollTo({ top: 0 });
const TEAMS = ['Network support', 'Service desk L1', 'Access and identity', 'Endpoints', 'Applications'];
const OWNERS = ['Unassigned', 'Rahul Sharma', 'Grace Liu', 'Leah Morgan', 'Daniel Price'];

function Status({ s }: { s: RStatus }) {
  const tone = s === 'in_progress' ? 'in_progress' : s === 'on_hold' ? 'attention' : s === 'resolved' ? 'completed' : 'new';
  return <span className="mr-status" data-status={tone}>{STATUS_LABEL[s]}</span>;
}
const Sla = ({ m, s }: { m: number; s: RStatus }) => <span className="qp-sla" data-tone={slaTone(m, s)}>{slaLeft(m, s)}</span>;

function Views<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string; n: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mr-filters" role="tablist" aria-label={label}>
      {tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className="mr-filter" onClick={() => onChange(t.id)}>{t.label}<span className="mr-filter-n">{t.n}</span></button>)}
    </div>
  );
}

/* ================= Incident list ================= */

type IView = 'mine' | 'unassigned' | 'breaching' | 'open' | 'resolved';
const ME = 'Daniel Price';

export function IncidentsPage({ items, onOpen, onNew, onLinkAll }: { items: Incident[]; onOpen: (id: string) => void; onNew: () => void; onLinkAll: (ids: string[]) => void }) {
  const open = items.filter((i) => i.status !== 'resolved');
  const views: Record<IView, Incident[]> = {
    mine: open.filter((i) => i.owner === ME || i.team === 'Network support'),
    unassigned: open.filter((i) => !i.owner),
    breaching: open.filter((i) => i.slaMins <= 60),
    open, resolved: items.filter((i) => i.status === 'resolved'),
  };
  const [view, setView] = useState<IView>('open');
  const [q, setQ] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const like = open.filter((i) => i.likeMi && !i.parent);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const rank = (p: Prio) => ['P1', 'P2', 'P3', 'P4'].indexOf(p);
    return views[view].filter((i) => !t || `${i.id} ${i.title} ${i.caller} ${i.team} ${i.service}`.toLowerCase().includes(t))
      .sort((a, b) => rank(a.priority) - rank(b.priority) || a.slaMins - b.slaMins);
  }, [view, q, items]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="mr rc">
      <section className="mr-main" aria-labelledby="rc-inc-h">
        <header className="mr-head"><div><h1 id="rc-inc-h">Incidents</h1></div><button type="button" className="ah-primary mr-new" onClick={onNew}><Glyph.plus />New incident</button></header>

        {like.length > 0 ? (
          <div className="rc-hint" role="status">
            <AssistSparkle className="rc-spark" />
            <p><b>{like.length} network incidents look related to MI-0042.</b> Same gateway and certificate error since 07:42. Linking them means callers get incident updates and nobody works them twice.</p>
            <div className="rc-hint-acts">
              <button type="button" className="ah-secondary" onClick={() => { setView('unassigned'); setQ('VPN'); }}>Review</button>
              <button type="button" className="ah-primary" onClick={() => { onLinkAll(like.map((i) => i.id)); setDone(like.length); }}>Link {like.length} to MI-0042</button>
            </div>
          </div>
        ) : done ? <p className="adm-saved" role="status"><Glyph.check />Linked {done} incidents to MI-0042 and assigned them to Network support. Logged in the Audit log.</p> : null}

        <Views label="Saved views" value={view} onChange={(v) => { setView(v); top(); }} tabs={[
          { id: 'open', label: 'All open', n: views.open.length },
          { id: 'mine', label: 'My teams', n: views.mine.length },
          { id: 'unassigned', label: 'Unassigned', n: views.unassigned.length },
          { id: 'breaching', label: 'Breaching soon', n: views.breaching.length },
          { id: 'resolved', label: 'Resolved', n: views.resolved.length },
        ]} />
        <div className="qp-tools">
          <label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Search incidents</span><input type="search" value={q} placeholder="Search by number, person, team or service" onChange={(e) => setQ(e.target.value)} /></label>
          <span className="qp-count">{list.length} {list.length === 1 ? 'incident' : 'incidents'}</span>
        </div>
        <div className="qp-cols rc-cols" aria-hidden="true"><span>Priority</span><span>Summary</span><span>Caller</span><span>Status</span><span>Target</span><span>Owner</span><span /></div>
        <ul className="mr-list" role="list">
          {list.length === 0 && <li className="mr-empty">{q ? 'No incidents match that search.' : 'Nothing in this view.'}</li>}
          {list.map((i) => (
            <li key={i.id}>
              <button type="button" className="qp-row rc-row" onClick={() => onOpen(i.id)}>
                <span className="qp-prio" data-p={i.priority === 'P1' || i.priority === 'P2' ? 'High' : undefined}>{i.priority}</span>
                <span className="mr-row-main"><span className="mr-row-title">{i.title}</span><span className="mr-row-meta">{i.id} · {i.service}{i.parent ? ` · ${i.parent}` : ''}</span></span>
                <span className="qp-with">{i.caller}</span>
                <Status s={i.status} />
                <Sla m={i.slaMins} s={i.status} />
                <span className="qp-with">{i.owner ?? <em className="rc-none">Unassigned</em>}</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mr-sim">Sample data. Saved views replace separate menu links; change columns from the view menu.</p>
      </section>
    </div>
  );
}

/* ================= Shared record layout ================= */

function RecordShell({ back, onBack, id, kind, title, chips, actions, children, side }: { back: string; onBack: () => void; id: string; kind: string; title: string; chips: ReactNode; actions: ReactNode; children: ReactNode; side: ReactNode }) {
  return (
    <div className="mr rc rc-rec">
      <div className="rc-rec-main">
        <button type="button" className="adm-back" onClick={onBack}><Glyph.chevronRight className="adm-back-ico" />{back}</button>
        <header className="rc-head">
          <p className="rc-id">{kind} · {id}</p>
          <h1>{title}</h1>
          <div className="rc-chips">{chips}</div>
          <div className="ah-actions rc-acts">{actions}</div>
        </header>
        {children}
      </div>
      <aside className="rc-side" aria-label="Details">{side}</aside>
    </div>
  );
}

function Timeline({ items, onAdd }: { items: Activity[]; onAdd: (a: Activity) => void }) {
  const [mode, setMode] = useState<'note' | 'message'>('note');
  const [text, setText] = useState('');
  const add = () => { const t = text.trim(); if (!t) return; onAdd({ at: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), who: ME, kind: mode, text: t }); setText(''); };
  return (
    <section className="rc-sec" aria-labelledby="rc-tl-h">
      <h2 id="rc-tl-h" className="rc-h2">Activity</h2>
      <div className="rc-compose">
        <div className="rc-compose-tabs" role="tablist" aria-label="Add to activity">
          <button type="button" role="tab" aria-selected={mode === 'note'} onClick={() => setMode('note')}>Internal note</button>
          <button type="button" role="tab" aria-selected={mode === 'message'} onClick={() => setMode('message')}>Message caller</button>
        </div>
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={mode === 'note' ? 'Only the team sees this' : 'The caller gets this by email and in Illuminaite'} aria-label={mode === 'note' ? 'Internal note' : 'Message to caller'} />
        <div className="rc-compose-foot"><button type="button" className="ah-primary adm-sm" onClick={add}>{mode === 'note' ? 'Add note' : 'Send'}</button></div>
      </div>
      <ol className="rc-tl">
        {[...items].reverse().map((a, i) => (
          <li key={i} data-kind={a.kind} data-ai={a.ai || undefined}>
            <span className="rc-tl-mark" aria-hidden>{a.ai ? <AssistSparkle /> : null}</span>
            <div>
              <p className="rc-tl-meta"><b>{a.who}</b> · {a.kind === 'message' ? 'message' : a.kind === 'note' ? 'internal note' : a.kind === 'action' ? 'action' : 'update'} · {a.at}</p>
              <p className="rc-tl-text">{a.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="rc-field"><span className="rc-field-l">{label}</span>{children}</div>;
}
function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return <Field label={label}><select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select></Field>;
}
/** Illuminaite drafts the resolution from what happened on the record. */
function draftResolution(inc: Incident): Resolution {
  const at = `Today ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  const workaround = inc.problem === 'PRB-0409' || /workaround|preview handler/i.test(inc.next.text + inc.summary) && !inc.parent;
  const change = inc.problem ? CHANGE_FOR[inc.problem] : undefined;
  const steps = inc.activity.filter((x) => x.kind === 'action' || x.kind === 'note').map((x) => x.text.replace(/\.$/, '')).slice(-2);
  const notes = inc.parent === 'MI-0042' || inc.problem === 'PRB-0412'
    ? `Cause: gateway policy v14 (Change 4471) rejected this laptop’s Device CA 1 certificate. Fixed by ${inc.status === 'resolved' ? 're-issuing the certificate' : 'restoring Device CA 1 trust on the gateway (CHG-4480)'}. ${steps.length ? `${steps.join('. ')}. ` : ''}Caller to confirm VPN connects.`
    : `${inc.summary} ${steps.length ? `${steps.join('. ')}. ` : ''}${workaround ? 'Workaround applied; permanent fix tracked in the linked problem.' : 'Caller to confirm it’s working.'}`;
  return { code: workaround ? 'Solved (workaround)' : 'Solved (permanently)', notes, by: ME, at, problem: inc.problem, change };
}

function Related({ inc, all, onOpenIncident, onOpenProblem }: { inc: Incident; all: Incident[]; onOpenIncident: (id: string) => void; onOpenProblem: (id: string) => void }) {
  const cis = inc.ci.split(' · ').filter((c) => c && c !== '—');
  const sibs = all.filter((x) => x.id !== inc.id && ((inc.parent && x.parent === inc.parent) || (inc.problem && x.problem === inc.problem)));
  const tasks = inc.activity.filter((x) => x.kind === 'action').map((x) => x.text);
  const [ci, setCi] = useState<string | null>(null);
  const [open, setOpen] = useState<'incidents' | 'tasks' | null>(null);
  const info = ci ? CI_INFO[ci] : undefined;
  return (
    <section className="rc-sec" aria-labelledby="rc-rel-h">
      <h2 id="rc-rel-h" className="rc-h2">Related</h2>
      <div className="rc-rel">
        <div className="rc-rel-row"><span className="rc-rel-l">Affected items <em>{cis.length}</em></span>
          <div className="rc-rel-chips">{cis.map((c) => <button key={c} type="button" className="rc-relchip" aria-pressed={ci === c} onClick={() => setCi(ci === c ? null : c)}>{c}</button>)}{!cis.length && <span className="rc-none">None</span>}</div>
        </div>
        {ci && (
          <div className="rc-ci" role="region" aria-label={`${ci} details`}>
            <b>{ci}</b><span>{info?.type ?? 'Configuration item'}</span>
            <dl><div><dt>State</dt><dd>{info?.state ?? 'Healthy'}</dd></div><div><dt>Owner</dt><dd>{info?.owner ?? inc.team}</dd></div></dl>
            <p>{info?.note ?? 'No issues recorded in the last 30 days.'}</p>
          </div>
        )}
        <div className="rc-rel-row"><span className="rc-rel-l">Related incidents <em>{sibs.length}</em></span>
          <div className="rc-rel-chips">{sibs.length ? <button type="button" className="rc-relchip" aria-expanded={open === 'incidents'} onClick={() => setOpen(open === 'incidents' ? null : 'incidents')}>{inc.parent ? `Under ${inc.parent}` : `Linked to ${inc.problem}`}<Glyph.chevronDown /></button> : <span className="rc-none">None</span>}</div>
        </div>
        {open === 'incidents' && <ul className="rc-rel-list">{sibs.map((x) => <li key={x.id}><button type="button" onClick={() => onOpenIncident(x.id)}><span>{x.title}</span><em>{x.id} · {x.caller}</em><Status s={x.status} /></button></li>)}</ul>}
        <div className="rc-rel-row"><span className="rc-rel-l">Tasks <em>{tasks.length}</em></span>
          <div className="rc-rel-chips">{tasks.length ? <button type="button" className="rc-relchip" aria-expanded={open === 'tasks'} onClick={() => setOpen(open === 'tasks' ? null : 'tasks')}>{tasks.length === 1 ? '1 done' : `${tasks.length} done`}<Glyph.chevronDown /></button> : <span className="rc-none">None yet</span>}</div>
        </div>
        {open === 'tasks' && <ul className="rc-rel-list">{tasks.map((t, i) => <li key={i}><span className="rc-task"><Glyph.check />{t}</span></li>)}</ul>}
        <div className="rc-rel-row"><span className="rc-rel-l">Problem <em>{inc.problem ? 1 : 0}</em></span>
          <div className="rc-rel-chips">{inc.problem ? <button type="button" className="rc-relchip" onClick={() => onOpenProblem(inc.problem!)}>{inc.problem}<Glyph.chevronRight /></button> : <span className="rc-none">None</span>}{inc.problem && CHANGE_FOR[inc.problem] && <span className="rc-relchip" data-static>Change {CHANGE_FOR[inc.problem]}</span>}</div>
        </div>
      </div>
    </section>
  );
}

function RecordInfo({ rows }: { rows: [string, string][] }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rc-info">
      <button type="button" className="adm-adv" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Glyph.chevronDown />Record info</button>
      {open && <dl className="rc-info-grid">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
    </section>
  );
}

const IMPACT: Record<Prio, [string, string]> = { P1: ['High', 'High'], P2: ['Medium', 'High'], P3: ['Low', 'Medium'], P4: ['Low', 'Low'] };

export function IncidentRecord({ inc, all, onBack, onPatch, onOpenProblem, onOpenIncident, onLog }: { inc: Incident; all: Incident[]; onBack: () => void; onPatch: (p: Partial<Incident>) => void; onOpenProblem: (id: string) => void; onOpenIncident: (id: string) => void; onLog: (what: string) => void }) {
  const [ran, setRan] = useState<string | null>(null);
  const [resolving, setResolving] = useState<Resolution | null>(null);
  const [prio, setPrio] = useState(false);
  const startResolve = () => { setResolving(draftResolution(inc)); requestAnimationFrame(() => document.getElementById('rc-resolve')?.scrollIntoView({ behavior: 'smooth', block: 'center' })); };
  const confirmResolve = () => {
    if (!resolving) return;
    onPatch({ status: 'resolved', resolution: resolving, next: { text: 'Resolved. Illuminaite will ask the caller to confirm, then close it in 24 hours.', cta: '' }, activity: [...inc.activity, { at: 'Now', who: ME, kind: 'action', text: `Resolved: ${resolving.code}.` }] });
    onLog(`Resolved ${inc.id} (${resolving.code})`); setResolving(null);
  };
  const reopen = () => { onPatch({ status: 'in_progress', resolution: undefined, reopened: (inc.reopened ?? 0) + 1, activity: [...inc.activity, { at: 'Now', who: ME, kind: 'action', text: 'Reopened.' }] }); onLog(`Reopened ${inc.id}`); };
  const runNext = () => {
    const cta = inc.next.cta;
    if (/link to mi/i.test(cta)) { onPatch({ parent: 'MI-0042', problem: 'PRB-0412', team: 'Network support', owner: inc.owner ?? 'Rahul Sharma', status: 'in_progress', priority: 'P2', activity: [...inc.activity, { at: 'Now', who: ME, kind: 'action', text: 'Linked to MI-0042 and assigned to Network support.' }], next: { text: 'Network support is on it under MI-0042. The caller gets incident updates automatically.', cta: '' } }); onLog(`Linked ${inc.id} to MI-0042`); setRan('Linked to MI-0042. The caller now gets incident updates.'); return; }
    const fixes = /re-issue|restart|apply/i.test(cta);
    const act: Activity = { at: 'Now', who: 'Illuminaite', ai: true, kind: 'action', text: `${cta}: done after ${ME} approved.` };
    onPatch({ slaMins: /send workaround/i.test(cta) ? 240 : inc.slaMins, activity: [...inc.activity, act], next: { text: /send workaround/i.test(cta) ? 'Workaround sent and target extended by 4 hours. Stays on hold for PRB-0409.' : 'Done. Resolve it when the caller confirms, or now.', cta: '' } });
    onLog(`${cta} on ${inc.id}`); setRan(`${cta}: done and logged.`);
    if (fixes) setTimeout(() => setResolving(draftResolution({ ...inc, activity: [...inc.activity, act] })), 0);
  };
  const patch = (k: keyof Incident, v: string, label: string) => { onPatch({ [k]: v === 'Unassigned' ? null : v, activity: [...inc.activity, { at: 'Now', who: ME, kind: 'system', text: `${label} changed to ${v}.` }] } as Partial<Incident>); };
  const res = inc.resolution;
  const [imp, urg] = IMPACT[inc.priority];
  return (
    <RecordShell back="Incidents" onBack={onBack} id={inc.id} kind="Incident" title={inc.title}
      chips={<><Status s={inc.status} /><span className="rc-chip">{inc.priority}</span><span className="rc-chip"><Sla m={inc.slaMins} s={inc.status} /></span><span className="rc-chip">{inc.owner ?? 'Unassigned'}</span>{inc.parent && <span className="rc-chip">Part of {inc.parent}</span>}</>}
      actions={<>
        {inc.status !== 'resolved' && inc.owner !== ME && <button type="button" className="ah-secondary" onClick={() => patch('owner', ME, 'Owner')}>Assign to me</button>}
        {inc.status !== 'resolved' && !resolving && <button type="button" className="ah-secondary" onClick={startResolve}>Resolve</button>}
        {inc.status === 'resolved' && <button type="button" className="ah-secondary" onClick={reopen}>Reopen</button>}
      </>}
      side={<>
        <Field label="Caller"><p className="rc-ro"><b>{inc.caller}</b><span>{inc.callerMeta}</span></p></Field>
        <Select label="Status" value={STATUS_LABEL[inc.status]} options={Object.values(STATUS_LABEL)} onChange={(v) => { const s = (Object.keys(STATUS_LABEL) as RStatus[]).find((k) => STATUS_LABEL[k] === v)!; if (s === 'resolved') startResolve(); else onPatch({ status: s }); }} />
        <Field label="Priority">
          <select aria-label="Priority" value={inc.priority} onChange={(e) => patch('priority', e.target.value, 'Priority')}>{['P1', 'P2', 'P3', 'P4'].map((o) => <option key={o}>{o}</option>)}</select>
          <button type="button" className="rc-why" aria-expanded={prio} onClick={() => setPrio((o) => !o)}>Impact {imp} × urgency {urg}<Glyph.chevronDown /></button>
          {prio && <p className="rc-why-text">Illuminaite set impact from the number of people affected ({inc.parent ? '14 under MI-0042' : 'one person'}) and urgency from whether work can continue. Change the priority above and it’s noted in the activity.</p>}
        </Field>
        <Select label="Team" value={inc.team} options={TEAMS} onChange={(v) => patch('team', v, 'Team')} />
        <Select label="Owner" value={inc.owner ?? 'Unassigned'} options={OWNERS} onChange={(v) => patch('owner', v, 'Owner')} />
        <Field label="Service"><p className="rc-ro">{inc.service}<span>{inc.category}</span></p></Field>
        <Field label="Major incident"><p className="rc-ro">{inc.parent ?? 'None'}</p></Field>
      </>}>
      <section className="rc-sum" aria-label="Summary">
        <p className="adm-draft-h"><AssistSparkle className="adm-spark" />Summary by Illuminaite</p>
        <p className="rc-sum-text">{inc.summary}</p>
        {inc.status !== 'resolved' && (inc.next.cta ? (
          <div className="rc-next">
            <div><span>Suggested next step</span><p>{inc.next.text}</p></div>
            <button type="button" className="ah-primary" onClick={runNext}>{inc.next.cta}</button>
          </div>
        ) : <p className="rc-next-done"><Glyph.check />{ran ?? inc.next.text}</p>)}
      </section>

      {resolving && (
        <section id="rc-resolve" className="rc-sum rc-resolve" aria-label="Resolve incident">
          <p className="adm-draft-h"><AssistSparkle className="adm-spark" />Resolution drafted from the activity · check and confirm</p>
          <div className="rc-res-grid">
            <label className="rc-field"><span className="rc-field-l">Resolution code</span><select value={resolving.code} onChange={(e) => setResolving({ ...resolving, code: e.target.value })}>{RES_CODES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <div className="rc-field"><span className="rc-field-l">Resolved by</span><p className="rc-ro">{resolving.by}<span>{resolving.at}, set when you confirm</span></p></div>
          </div>
          <label className="rc-field"><span className="rc-field-l">Resolution notes</span><textarea rows={4} value={resolving.notes} onChange={(e) => setResolving({ ...resolving, notes: e.target.value })} /></label>
          <div className="rc-res-grid">
            <div className="rc-field"><span className="rc-field-l">Problem</span><p className="rc-ro">{resolving.problem ?? 'None'}{resolving.problem && <span>Linked automatically</span>}</p></div>
            <div className="rc-field"><span className="rc-field-l">Change</span><p className="rc-ro">{resolving.change ?? 'None'}{resolving.change && <span>The fix that resolved it</span>}</p></div>
          </div>
          <div className="ah-actions"><button type="button" className="ah-primary" onClick={confirmResolve}>Confirm and resolve</button><button type="button" className="ah-secondary" onClick={() => setResolving(null)}>Cancel</button></div>
        </section>
      )}

      {res && (
        <section className="rc-sec" aria-labelledby="rc-res-h">
          <h2 id="rc-res-h" className="rc-h2">Resolution</h2>
          <div className="rc-res">
            <p className="rc-res-code"><Glyph.check />{res.code}</p>
            <p className="rc-sum-text">{res.notes}</p>
            <p className="rc-res-meta">Resolved by {res.by} · {res.at}{res.problem ? ` · Problem ${res.problem}` : ''}{res.change ? ` · Change ${res.change}` : ''}</p>
          </div>
        </section>
      )}

      <Related inc={inc} all={all} onOpenIncident={onOpenIncident} onOpenProblem={onOpenProblem} />
      <Timeline items={inc.activity} onAdd={(a) => onPatch({ activity: [...inc.activity, a] })} />
      <RecordInfo rows={[['Number', inc.id], ['Class', 'Incident'], ['Opened', inc.opened], ['Opened by', inc.caller], ['Channel', 'Illuminaite chat'], ['Last updated', inc.activity.at(-1)?.at ?? inc.opened], ['Updated by', inc.activity.at(-1)?.who ?? 'System'], ['Updates', String(inc.activity.length)], ['Reopen count', String(inc.reopened ?? 0)]]} />
    </RecordShell>
  );
}

/* ================= Problems ================= */

function Spark({ data, label }: { data: number[]; label: string }) {
  const W = 120, H = 32, max = Math.max(...data, 1);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * W},${H - 2 - (v / max) * (H - 4)}`).join(' ');
  return <svg className="rc-sparkline" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}><polyline points={pts} /></svg>;
}

type PView = 'open' | 'known' | 'resolved';
export function ProblemsPage({ items, onOpen, onCreateSuggested, suggestedTaken }: { items: Problem[]; onOpen: (id: string) => void; onCreateSuggested: () => void; suggestedTaken: boolean }) {
  const [view, setView] = useState<PView>('open');
  const groups: Record<PView, Problem[]> = { open: items.filter((p) => p.status !== 'resolved'), known: items.filter((p) => p.status === 'known_error'), resolved: items.filter((p) => p.status === 'resolved') };
  return (
    <div className="mr rc">
      <section className="mr-main" aria-labelledby="rc-prb-h">
        <header className="mr-head"><div><h1 id="rc-prb-h">Problems</h1></div><button type="button" className="ah-secondary mr-new"><Glyph.plus />New problem</button></header>
        {!suggestedTaken && (
          <div className="rc-hint" role="status">
            <AssistSparkle className="rc-spark" />
            <p><b>Suggested problem: {SUGGESTED.title}.</b> {SUGGESTED.why} {SUGGESTED.cause}</p>
            <div className="rc-hint-acts"><button type="button" className="ah-primary" onClick={onCreateSuggested}>Create problem</button></div>
          </div>
        )}
        <Views label="Saved views" value={view} onChange={setView} tabs={[
          { id: 'open', label: 'Open', n: groups.open.length }, { id: 'known', label: 'Known errors', n: groups.known.length }, { id: 'resolved', label: 'Resolved', n: groups.resolved.length },
        ]} />
        <div className="qp-cols rc-pcols" aria-hidden="true"><span>Problem</span><span>Linked incidents</span><span>Status</span><span>Owner</span><span /></div>
        <ul className="mr-list" role="list">
          {groups[view].length === 0 && <li className="mr-empty">Nothing in this view.</li>}
          {groups[view].map((p) => (
            <li key={p.id}>
              <button type="button" className="qp-row rc-prow" onClick={() => onOpen(p.id)}>
                <span className="mr-row-main"><span className="mr-row-title">{p.title}</span><span className="mr-row-meta">{p.id} · {p.service}{p.fix.change ? ` · ${p.fix.change}` : ''}</span></span>
                <span className="rc-trend"><Spark data={p.trend} label={`${p.trend.at(-1)} linked incidents, trend over the day`} /><b>{p.trend.at(-1)}</b></span>
                <span className="mr-status" data-status={p.status === 'known_error' ? 'attention' : p.status === 'resolved' ? 'completed' : 'in_progress'}>{PROBLEM_LABEL[p.status]}</span>
                <span className="qp-with">{p.owner}</span>
                <Glyph.chevronRight className="mr-row-chev" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mr-sim">Sample data.</p>
      </section>
    </div>
  );
}

export function ProblemRecord({ prb, incidents, onBack, onPatch, onOpenIncident, onLog }: { prb: Problem; incidents: Incident[]; onBack: () => void; onPatch: (p: Partial<Problem>) => void; onOpenIncident: (id: string) => void; onLog: (what: string) => void }) {
  const [kb, setKb] = useState<'closed' | 'open' | 'published'>(prb.status === 'known_error' ? 'published' : 'closed');
  const linked = incidents.filter((i) => i.problem === prb.id || (prb.id === 'PRB-0412' && i.parent === 'MI-0042'));
  const total = prb.trend.at(-1) ?? linked.length;
  return (
    <RecordShell back="Problems" onBack={onBack} id={prb.id} kind="Problem" title={prb.title}
      chips={<><span className="mr-status" data-status={prb.status === 'known_error' ? 'attention' : 'in_progress'}>{PROBLEM_LABEL[prb.status]}</span><span className="rc-chip">{prb.priority}</span><span className="rc-chip">{prb.owner}</span><span className="rc-chip">{total} incidents</span></>}
      actions={<>{prb.status !== 'resolved' && <button type="button" className="ah-secondary" onClick={() => { onPatch({ status: 'resolved', activity: [...prb.activity, { at: 'Now', who: ME, kind: 'action', text: 'Resolved. Linked incidents will be asked to confirm.' }] }); onLog(`Resolved ${prb.id}`); }}>Resolve</button>}</>}
      side={<>
        <Select label="Status" value={PROBLEM_LABEL[prb.status]} options={Object.values(PROBLEM_LABEL)} onChange={(v) => onPatch({ status: (Object.keys(PROBLEM_LABEL) as Problem['status'][]).find((k) => PROBLEM_LABEL[k] === v)! })} />
        <Select label="Priority" value={prb.priority} options={['P1', 'P2', 'P3', 'P4']} onChange={(v) => onPatch({ priority: v as Prio })} />
        <Select label="Team" value={prb.team} options={TEAMS} onChange={(v) => onPatch({ team: v })} />
        <Select label="Owner" value={prb.owner} options={OWNERS.slice(1)} onChange={(v) => onPatch({ owner: v })} />
        <Field label="Service"><p className="rc-ro">{prb.service}</p></Field>
        <Field label="Affected items"><p className="rc-ro">{prb.ci}</p></Field>
      </>}>
      <section className="rc-sum" aria-label="Root cause">
        <p className="adm-draft-h"><AssistSparkle className="adm-spark" />Root cause · {prb.confidence}</p>
        <p className="rc-sum-text">{prb.rootCause}</p>
        <div className="rc-grid2">
          <div className="rc-box"><span>Workaround</span><p>{prb.workaround}</p></div>
          <div className="rc-box"><span>Fix{prb.fix.change ? ` · ${prb.fix.change}` : ''}</span><p>{prb.fix.text}</p>{prb.fix.when && <em>{prb.fix.when}</em>}</div>
        </div>
      </section>

      <section className="rc-sec" aria-labelledby="rc-li-h">
        <div className="rc-sec-head"><h2 id="rc-li-h" className="rc-h2">Linked incidents <span>{total}</span></h2><Spark data={prb.trend} label="Linked incidents over the day" /></div>
        <p className="rc-trend-note">{prb.trend.at(-1)! > prb.trend.at(-3)! ? `Still rising: ${prb.trend.at(-1)! - prb.trend.at(-3)!} new in the last hour.` : 'Levelling off: no new reports in the last hour.'}</p>
        <ul className="mr-list">
          {linked.map((i) => (
            <li key={i.id}><button type="button" className="qp-row rc-lrow" onClick={() => onOpenIncident(i.id)}>
              <span className="mr-row-main"><span className="mr-row-title">{i.title}</span><span className="mr-row-meta">{i.id} · {i.caller}</span></span>
              <Status s={i.status} /><Glyph.chevronRight className="mr-row-chev" />
            </button></li>
          ))}
          {total > linked.length && <li className="rc-more">and {total - linked.length} more {prb.id === 'PRB-0412' ? 'under MI-0042' : 'from the last 3 days'}</li>}
        </ul>
      </section>

      <section className="rc-sec" aria-labelledby="rc-kb-h">
        <h2 id="rc-kb-h" className="rc-h2">Known-error article</h2>
        {kb === 'published' ? <p className="rc-next-done"><Glyph.check />Published {prb.id === 'PRB-0409' ? 'as KB-0201' : 'as KB-0215'}. Illuminaite uses it to answer employees straight away.</p>
          : kb === 'closed' ? (
            <div className="rc-next"><div><span>Drafted by Illuminaite</span><p>“VPN says authentication failed on Device CA 1 laptops”: symptoms, the 4-minute workaround, and when the fix lands.</p></div><button type="button" className="ah-secondary" onClick={() => setKb('open')}>Review draft</button></div>
          ) : (
            <div className="rc-kb">
              <h3>VPN says “authentication failed” on older laptops</h3>
              <p><b>Symptoms.</b> VPN fails with “authentication failed” since 07:40 today. Mostly Fundraising laptops.</p>
              <p><b>Cause.</b> {prb.rootCause}</p>
              <p><b>Workaround.</b> {prb.workaround} Ask Illuminaite and it will do it for you.</p>
              <p><b>Fix.</b> {prb.fix.text} {prb.fix.when}</p>
              <div className="ah-actions"><button type="button" className="ah-primary" onClick={() => { setKb('published'); onPatch({ status: prb.status === 'investigating' ? 'known_error' : prb.status }); onLog(`Published the known-error article for ${prb.id}`); }}>Publish article</button><button type="button" className="ah-secondary" onClick={() => setKb('closed')}>Not now</button></div>
            </div>
          )}
      </section>

      <Timeline items={prb.activity} onAdd={(a) => onPatch({ activity: [...prb.activity, a] })} />
      <RecordInfo rows={[['Number', prb.id], ['Class', 'Problem'], ['Opened', prb.opened], ['Opened from', 'Illuminaite suggestion'], ['Last updated', prb.activity.at(-1)?.at ?? prb.opened], ['Updated by', prb.activity.at(-1)?.who ?? 'System'], ['Updates', String(prb.activity.length)]]} />
    </RecordShell>
  );
}

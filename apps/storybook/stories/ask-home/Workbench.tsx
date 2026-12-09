import { useEffect, useRef, useState } from 'react';
import { Glyph } from './icons';
import type { Req } from './requests';
import {
  AGENT, FINDINGS_DRAFT, FIXES, GROUP_CHECK, POLICY_DIFF, REFRESH_STEPS, REPORTS, REQUESTER, TIMELINE, TRACE,
  type Fix, type FixId,
} from './workbench-data';
import './workbench.css';

/*
 * Network support workbench (agent persona). One escalated request, evidence first:
 * the Illuminaite brief, technical evidence, the attempted fix, investigation tools,
 * then resolve: findings, a fix that needs confirmation, status, and a plain-language
 * update that goes back to the employee through Illuminaite. Simulated data.
 *
 * Component seams: RequestHeader, BriefCard, EvidenceStrip, SourceTimeline, TraceLog,
 * PolicyDiff, ReportsTable, FixPicker + ConfirmDialog, RunSteps, OutcomeComposer.
 */

export type Tab = 'trace' | 'policy' | 'reports';
type RunState = { id: FixId; step: number; done: boolean };
const STATUSES = ['In progress', 'Waiting on employee', 'Fix applied, awaiting confirmation', 'Resolved'] as const;
type Status = (typeof STATUSES)[number];

const nowClock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export interface WorkbenchProps {
  req: Req;
  onPatch: (p: Partial<Req>) => void;
  onViewAsEmployee?: () => void;
  onBack?: () => void;
  initialTab?: Tab;
}

export function Workbench({ req, onPatch, onViewAsEmployee, onBack, initialTab = 'trace' }: WorkbenchProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [traceRun, setTraceRun] = useState(0); // lines shown
  const [groupChecked, setGroupChecked] = useState(false);
  const [linked, setLinked] = useState(false);
  const [related, setRelated] = useState(() => Object.fromEntries(REPORTS.map((r) => [r.id, r.related])));
  const [findings, setFindings] = useState('');
  const [findingsSaved, setFindingsSaved] = useState(false);
  const [pick, setPick] = useState<FixId>('cert');
  const [confirming, setConfirming] = useState<Fix | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [applied, setApplied] = useState<FixId[]>([]);
  const [status, setStatus] = useState<Status>('In progress');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, reduce ? Math.min(ms, 200) : ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(t); }, [toast]);

  const relatedCount = Object.values(related).filter(Boolean).length;

  const runTrace = () => {
    setTraceRun(0);
    TRACE.forEach((_, i) => later(350 + i * 420, () => setTraceRun(i + 1)));
  };

  const apply = (f: Fix) => {
    setConfirming(null);
    setRun({ id: f.id, step: 0, done: false });
    let at = 0;
    f.steps.forEach((s, i) => {
      at += s.ms;
      later(at, () => setRun({ id: f.id, step: i + 1, done: i === f.steps.length - 1 }));
    });
    later(at + 150, () => {
      setApplied((a) => [...a, f.id]);
      if (f.id === 'cert') setStatus('Fix applied, awaiting confirmation');
      setToast(f.id === 'cert' ? 'Certificate re-issued. Aisha’s session is out of quarantine.' : 'Exception published. 7 related sessions released.');
      const next = FIXES.find((x) => x.id !== f.id && x.id !== 'rollback' && !applied.includes(x.id));
      if (next) setPick(next.id);
    });
  };

  const certDone = applied.includes('cert');
  const exDone = applied.includes('exception');

  // What Aisha will see. Illuminaite rewrites the technical state into plain language.
  const plain = (() => {
    const lines: string[] = [];
    if (certDone) {
      lines.push('Good news: we found what was blocking your VPN. This morning’s security update needed a newer security certificate on your laptop, and yours was due for an upgrade next week.');
      lines.push('Rahul from Network support has installed the new certificate remotely. You don’t need to restart or change any settings.');
      lines.push('Can you try the intranet or a shared drive now and tell me if it works?');
    } else if (findingsSaved) {
      lines.push('Rahul from Network support has found the cause: this morning’s VPN security update doesn’t recognise your laptop’s current security certificate.');
      lines.push('He’s fixing it now. You don’t need to do anything, and I’ll update you here as soon as it’s done.');
    } else {
      lines.push('Rahul from Network support is looking into your VPN problem now, starting with this morning’s security update.');
      lines.push('You don’t need to do anything yet. I’ll update you here as soon as there’s news.');
    }
    if (note.trim()) lines.push(`Rahul adds: “${note.trim()}”`);
    return lines;
  })();
  const jargon = certDone || findingsSaved ? ['Device CA 2', 'posture check', 'quarantine VLAN 990', 'policy v14'] : ['Change 4471', 'policy v14'];

  const send = () => {
    const at = nowClock();
    const text = plain.join(' ');
    const awaiting = certDone;
    onPatch({
      status: 'in_progress',
      statusText: awaiting ? 'Fixed, please confirm' : 'With Network support',
      latest: awaiting ? 'Rahul installed a new security certificate on your laptop. Please check the VPN works.' : findingsSaved ? 'Rahul found the cause and is fixing it now.' : 'Rahul is investigating this morning’s VPN security update.',
      latestAt: 'Just now',
      conversation: [...req.conversation, { from: 'team', who: 'Rahul, Network support', text, at }],
      progress: req.progress.map((s, i) => ({ ...s, state: awaiting ? (i < 3 ? 'done' : i === 3 ? 'current' : 'todo') : s.state })),
      findings: findingsSaved && !req.findings.some((f) => f.startsWith('Cause:'))
        ? [...req.findings.filter((f) => f !== 'Root cause not yet confirmed'), 'Cause: laptop certificate not trusted by the 07:40 policy']
        : req.findings,
      actions: [
        ...req.actions,
        ...(certDone ? [{ actor: 'team' as const, who: 'Rahul Sharma', text: 'Re-issued your laptop’s security certificate', at }] : []),
        { actor: 'team' as const, who: 'Rahul Sharma', text: 'Sent an update through Illuminaite', at },
      ],
      handoff: req.handoff && (certDone || findingsSaved)
        ? { ...req.handoff, caveat: certDone ? 'Cause found: this morning’s VPN security update didn’t trust your laptop’s certificate. New certificate installed.' : 'Cause found: this morning’s VPN security update didn’t trust your laptop’s certificate. Fix in progress.' }
        : req.handoff,
      next: awaiting
        ? { text: 'Check the intranet or a shared drive. If it works, confirm and this request closes.', cta: { kind: 'confirm', label: 'Yes, it’s working' } }
        : { text: 'Network support is fixing this. You don’t need to do anything yet.', cta: { kind: 'message', label: 'Message Network support' } },
    });
    if (awaiting) setStatus('Waiting on employee');
    setSent(at);
    setToast('Sent. Aisha sees it in My requests and gets a notification.');
  };

  return (
    <div className="wb">
      {/* ---------- Header ---------- */}
      <header className="wb-head">
        <div className="wb-head-main">
          <p className="wb-crumb">{onBack ? <button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button> : 'Home'}<Glyph.chevronRight className="wb-crumb-sep" />Escalations<Glyph.chevronRight className="wb-crumb-sep" />{req.id}</p>
          <h1 className="wb-title">VPN authentication failed after policy change</h1>
          <div className="wb-chips">
            <span className="wb-chip" data-tone="high"><Glyph.alert />High priority</span>
            <span className="wb-chip">Network · VPN</span>
            <span className="wb-chip">Escalated by Illuminaite 09:45</span>
            <span className="wb-chip" data-tone={relatedCount ? 'info' : undefined}><Glyph.link />{relatedCount} related</span>
          </div>
        </div>
      </header>

      <div className="wb-grid">
        <div className="wb-col">
          {/* ---------- Brief ---------- */}
          <section className="wb-card wb-brief" aria-labelledby="wb-brief-h">
            <div className="wb-card-head">
              <h2 id="wb-brief-h">Illuminaite brief</h2>
              <span className="wb-muted">Prepared 09:45 from the conversation and 4 checks</span>
            </div>
            <p className="wb-brief-lead">Aisha can’t reach internal resources over VPN since this morning. Her network is fine and a session refresh brought the tunnel up, but resources still time out.</p>
            <dl className="wb-brief-dl">
              <div><dt>Likely lead</dt><dd>Gateway sign-in policy v14, deployed 07:40, about an hour before her first rejection</dd></div>
              <div><dt>Not the cause</dt><dd>Home broadband (42 ms), password, MFA, VPN client version</dd></div>
              <div><dt>Suggested next</dt><dd>Compare v14 trusted issuers with Aisha’s device certificate</dd></div>
            </dl>
            <p className="wb-unconfirmed"><Glyph.alert />Root cause not confirmed by Illuminaite</p>
          </section>

          {/* ---------- Evidence ---------- */}
          <section className="wb-evidence" aria-label="Key evidence">
            <div><b>12</b><span>VPN reports today</span></div>
            <div data-tone="warn"><b>{relatedCount}</b><span>Potentially related</span></div>
            <div data-tone="warn"><b>07:40</b><span>Policy v14 deployed</span></div>
            <div data-tone="bad"><b>3×</b><span>Sign-in rejected since 08:52</span></div>
          </section>

          {/* ---------- Investigate ---------- */}
          <section className="wb-card" aria-labelledby="wb-inv-h">
            <div className="wb-card-head">
              <h2 id="wb-inv-h">Investigate</h2>
              <div className="wb-tabs" role="tablist" aria-label="Investigation tools">
                {([['trace', 'Sign-in trace', Glyph.terminal], ['policy', 'Policy change', Glyph.diff], ['reports', `Related reports`, Glyph.users]] as const).map(([id, label, Ico]) => (
                  <button key={id} type="button" role="tab" id={`wb-tab-${id}`} aria-selected={tab === id} aria-controls={`wb-panel-${id}`} className="wb-tab" onClick={() => setTab(id)}>
                    <Ico />{label}
                  </button>
                ))}
              </div>
            </div>

            {tab === 'trace' && (
              <div role="tabpanel" id="wb-panel-trace" aria-labelledby="wb-tab-trace" className="wb-panel">
                <div className="wb-panel-bar">
                  <p className="wb-muted">Gateway LON-2 · aisha.khan · BW-LT-0419 · last session 09:44</p>
                  <button type="button" className="ah-secondary wb-sm" onClick={runTrace}>{traceRun ? 'Run again' : 'Run sign-in trace'}</button>
                </div>
                <ol className="wb-log" aria-live="polite">
                  {traceRun === 0 && <li className="wb-log-empty">Replays Aisha’s last sign-in step by step from gateway logs.</li>}
                  {TRACE.slice(0, traceRun).map((l, i) => (
                    <li key={i} data-level={l.level}><time>{l.t}</time><span className="wb-log-k">{l.k}</span><code>{l.text}</code></li>
                  ))}
                </ol>
                {traceRun === TRACE.length && (
                  <p className="wb-insight"><Glyph.check />Token and MFA pass. The device certificate fails the v14 issuer check, so the session is quarantined. That’s why the refresh reconnected but resources stay unreachable.</p>
                )}
              </div>
            )}

            {tab === 'policy' && (
              <div role="tabpanel" id="wb-panel-policy" aria-labelledby="wb-tab-policy" className="wb-panel">
                <div className="wb-panel-bar">
                  <p className="wb-muted">remote-access v13 → v14 · 07:40 · N. Patel · Change 4471</p>
                  <button type="button" className="ah-secondary wb-sm" onClick={() => setGroupChecked(true)} disabled={groupChecked}>{groupChecked ? 'Checked' : 'Check against Aisha’s group'}</button>
                </div>
                <pre className="wb-diff" aria-label="Policy differences">
                  {POLICY_DIFF.map((l, i) => <span key={i} data-k={l.k === '+' ? 'add' : l.k === '-' ? 'del' : undefined}><i aria-hidden>{l.k}</i>{l.text}{'\n'}</span>)}
                </pre>
                {groupChecked && (
                  <dl className="wb-check">
                    {GROUP_CHECK.map((g) => <div key={g.label} data-bad={g.bad || undefined}><dt>{g.label}</dt><dd>{g.value}</dd></div>)}
                  </dl>
                )}
                {groupChecked && <p className="wb-insight"><Glyph.check />v14 went live before Fundraising laptops received Device CA 2 certificates. 31 laptops in Aisha’s group can’t pass the new check.</p>}
              </div>
            )}

            {tab === 'reports' && (
              <div role="tabpanel" id="wb-panel-reports" aria-labelledby="wb-tab-reports" className="wb-panel">
                <div className="wb-panel-bar">
                  <p className="wb-muted">12 VPN reports today · {relatedCount} marked related by pattern: Device CA 1 laptop, failure after 07:40</p>
                  <button type="button" className="ah-secondary wb-sm" onClick={() => { setLinked(true); setToast(`${relatedCount - 1} reports linked to R-2041. They’ll get the same update.`); }} disabled={linked}>
                    <Glyph.link />{linked ? 'Linked' : `Link ${relatedCount - 1} to R-2041`}
                  </button>
                </div>
                <div className="wb-table-wrap">
                  <table className="wb-table">
                    <thead><tr><th scope="col">Related</th><th scope="col">Request</th><th scope="col">Person</th><th scope="col">Team</th><th scope="col">Certificate</th><th scope="col">Reported</th><th scope="col">Symptom</th></tr></thead>
                    <tbody>
                      {REPORTS.map((r) => (
                        <tr key={r.id} data-related={related[r.id] || undefined} data-self={r.id === req.id || undefined}>
                          <td><input type="checkbox" aria-label={`${r.id} related`} checked={!!related[r.id]} disabled={r.id === req.id || linked} onChange={(e) => setRelated((x) => ({ ...x, [r.id]: e.target.checked }))} /></td>
                          <td className="wb-mono">{r.id}</td>
                          <td>{r.who}{r.id === req.id && <span className="wb-tag">This request</span>}</td>
                          <td>{r.group}</td>
                          <td><span className="wb-ca" data-ca={r.ca}>{r.ca}</span></td>
                          <td className="wb-mono">{r.at}</td>
                          <td>{r.symptom}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* ---------- Resolve ---------- */}
          <section className="wb-card" aria-labelledby="wb-res-h">
            <div className="wb-card-head"><h2 id="wb-res-h">Resolve</h2><span className="wb-muted">Nothing changes until you confirm</span></div>

            <div className="wb-findings">
              <div className="wb-label-row">
                <label htmlFor="wb-findings" className="wb-label">Findings</label>
                {!findings && <button type="button" className="wb-link" onClick={() => setFindings(FINDINGS_DRAFT)}>Use Illuminaite draft</button>}
                {findingsSaved && <span className="wb-saved"><Glyph.check />Saved to R-2041</span>}
              </div>
              <textarea id="wb-findings" rows={findings ? 5 : 2} value={findings} placeholder="What you found and why it happened…" onChange={(e) => { setFindings(e.target.value); setFindingsSaved(false); }} />
              <div className="wb-row-end">
                <button type="button" className="ah-secondary wb-sm" disabled={!findings.trim() || findingsSaved} onClick={() => { setFindingsSaved(true); setToast('Findings saved to R-2041.'); }}>Save findings</button>
              </div>
            </div>

            <p className="wb-label" id="wb-fix-l">Fix</p>
            <div className="wb-fixes" role="radiogroup" aria-labelledby="wb-fix-l">
              {FIXES.map((f) => {
                const done = applied.includes(f.id);
                const running = run?.id === f.id && !done;
                return (
                  <button key={f.id} type="button" role="radio" aria-checked={pick === f.id} className="wb-fix" data-done={done || undefined} data-risk={f.risk}
                    disabled={done || f.id === 'rollback' || (!!run && !run.done && !done)} onClick={() => setPick(f.id)}>
                    <span className="wb-fix-top">
                      <span className="wb-radio" aria-hidden>{done ? <Glyph.check /> : null}</span>
                      <span className="wb-fix-title">{f.title}</span>
                      {done ? <span className="wb-badge" data-tone="ok">Applied</span>
                        : running ? <span className="wb-badge">Running</span>
                          : f.recommended ? <span className="wb-badge" data-tone="rec">{f.recommended}</span>
                            : <span className="wb-badge" data-tone="no">Not recommended</span>}
                    </span>
                    <span className="wb-fix-sub">{f.sub}</span>
                    <span className="wb-fix-meta">
                      <span><Glyph.users />{f.scope}</span><span><Glyph.clock />{f.time}</span><span><Glyph.shield />{f.approval}</span><span data-risk={f.risk}>{f.risk} risk</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {run && (() => {
              const f = FIXES.find((x) => x.id === run.id)!;
              return (
                <div className="wb-run" aria-live="polite">
                  <p className="wb-run-title">{f.title}</p>
                  <ol>
                    {f.steps.map((s, i) => {
                      const st = i < run.step ? 'done' : i === run.step ? 'running' : 'todo';
                      return (
                        <li key={s.label} data-status={st}>
                          <span className="wb-run-n" aria-hidden>{st === 'done' ? <Glyph.check /> : i + 1}</span>
                          <span><b>{s.label}</b>{st === 'done' ? <em>{s.detail}</em> : st === 'running' && s.wait ? <em>Waiting for approval…</em> : null}</span>
                        </li>
                      );
                    })}
                  </ol>
                  {run.done && <p className="wb-insight"><Glyph.check />{f.done}</p>}
                </div>
              );
            })()}

            <div className="wb-row-end">
              {(() => {
                const f = FIXES.find((x) => x.id === pick)!;
                const blocked = applied.includes(pick) || (!!run && !run.done) || pick === 'rollback';
                return <button type="button" className="ah-primary" disabled={blocked} onClick={() => setConfirming(f)}>{f.id === 'exception' ? 'Request approval and apply' : 'Apply fix'}</button>;
              })()}
            </div>
          </section>
        </div>

        {/* ---------- Side ---------- */}
        <aside className="wb-side" aria-label="Request context">
          <section className="wb-card wb-meta" aria-label="Status and service levels">
            <label className="wb-status">
              <span>Status</span>
              <select value={status} onChange={(e) => { const v = e.target.value as Status; setStatus(v); onPatch({ statusText: v === 'In progress' ? 'With Network support' : v === 'Waiting on employee' ? 'Waiting for you' : v === 'Resolved' ? 'Completed' : 'Fixed, please confirm', status: v === 'Resolved' ? 'completed' : v === 'Waiting on employee' ? 'attention' : 'in_progress' }); }}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <dl className="wb-kv wb-meta-kv">
              <div><dt>Assignee</dt><dd>{AGENT.name}</dd></div>
              <div><dt>First response</dt><dd className="wb-ok">Met, 13 min</dd></div>
              <div><dt>Resolve by</dt><dd>13:45 <span className="wb-muted">· 3h 20m left</span></dd></div>
            </dl>
            <div className="wb-sla-bar" aria-hidden><span style={{ width: certDone ? '34%' : '28%' }} /></div>
          </section>
          <section className="wb-card wb-person">
            <span className="wb-av wb-av-lg">{REQUESTER.initials}</span>
            <div>
              <p className="wb-person-name">{REQUESTER.name}</p>
              <p className="wb-muted">{REQUESTER.role} · {REQUESTER.site}</p>
            </div>
            <dl className="wb-kv">
              <div><dt>Device</dt><dd>{REQUESTER.device}</dd></div>
              <div><dt>Group</dt><dd className="wb-mono">{REQUESTER.group}</dd></div>
              <div><dt>Enrolled</dt><dd>{REQUESTER.enrolled}</dd></div>
            </dl>
          </section>

          <section className="wb-card" aria-labelledby="wb-tl-h">
            <div className="wb-card-head"><h2 id="wb-tl-h">Timeline</h2></div>
            <ol className="wb-tl">
              {TIMELINE.map((t) => (
                <li key={t.at + t.text} data-source={t.source} data-tone={t.tone}>
                  <time>{t.at}</time>
                  <span className="wb-tl-dotline" aria-hidden />
                  <p><b>{t.who}</b> {t.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="wb-card" aria-labelledby="wb-try-h">
            <div className="wb-card-head"><h2 id="wb-try-h">Attempted fix</h2><span className="wb-badge" data-tone="bad">Didn’t resolve</span></div>
            <p className="wb-try-title">VPN session refresh · 09:44 · approved by Aisha</p>
            <ol className="wb-try">
              {REFRESH_STEPS.map((s) => (
                <li key={s.label} data-ok={s.ok || undefined}>
                  <span aria-hidden>{s.ok ? <Glyph.check /> : <Glyph.close />}</span>
                  <p><b>{s.label}</b><em>{s.detail}</em></p>
                </li>
              ))}
            </ol>
            <p className="wb-muted">Aisha reported “Still not working” at 09:45.</p>
          </section>

          <details className="wb-card wb-convo">
            <summary><h2>Aisha’s conversation</h2><span className="wb-muted">{req.conversation.length} messages</span><Glyph.chevronDown className="wb-sum-chev" /></summary>
            <ol>
              {req.conversation.map((m, i) => (
                <li key={i} data-from={m.from}><p className="wb-msg-meta"><b>{m.from === 'you' ? 'Aisha' : m.from === 'ai' ? 'Illuminaite' : m.who ?? 'Support'}</b> {m.at}</p><p>{m.text}</p></li>
              ))}
            </ol>
          </details>

          {/* ---------- Outcome to employee ---------- */}
          <section className="wb-card wb-out" aria-labelledby="wb-out-h">
            <div className="wb-card-head"><h2 id="wb-out-h">Update Aisha</h2><span className="wb-muted">Sent through Illuminaite</span></div>
            <label htmlFor="wb-note" className="wb-label">Your note (optional)</label>
            <textarea id="wb-note" rows={2} value={note} placeholder="Anything personal to add…" onChange={(e) => setNote(e.target.value)} />
            <p className="wb-label">What Aisha will see</p>
            <div className="wb-preview">
              {plain.map((l) => <p key={l}>{l}</p>)}
            </div>
            <p className="wb-jargon"><span>Jargon removed</span>{jargon.map((j) => <s key={j}>{j}</s>)}</p>
            <div className="wb-row-end">
              {sent && <span className="wb-saved"><Glyph.check />Sent {sent}</span>}
              <button type="button" className="ah-primary" onClick={send}><Glyph.send />{sent ? 'Send another update' : 'Send to Aisha'}</button>
            </div>
            {sent && onViewAsEmployee && <button type="button" className="wb-link wb-view-as" onClick={onViewAsEmployee}>See it as Aisha <Glyph.chevronRight /></button>}
          </section>
        </aside>
      </div>

      {confirming && <ConfirmFix fix={confirming} onCancel={() => setConfirming(null)} onConfirm={() => apply(confirming)} />}
      {toast && <div className="wb-toast" role="status"><Glyph.check />{toast}</div>}
    </div>
  );
}

function ConfirmFix({ fix, onCancel, onConfirm }: { fix: Fix; onCancel: () => void; onConfirm: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ok.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onCancel]);
  return (
    <div className="wb-modal-back" onClick={onCancel}>
      <div className="wb-modal" role="dialog" aria-modal="true" aria-labelledby="wb-m-h" onClick={(e) => e.stopPropagation()}>
        <p className="wb-eyebrow">Confirm fix</p>
        <h2 id="wb-m-h">{fix.title}</h2>
        <p className="wb-muted">{fix.sub}</p>
        <dl className="wb-kv">
          <div><dt>Affects</dt><dd>{fix.scope}</dd></div>
          <div><dt>Approval</dt><dd>{fix.approval}</dd></div>
          <div><dt>Risk</dt><dd>{fix.risk}</dd></div>
          <div><dt>Undo</dt><dd>{fix.id === 'cert' ? 'Revoke the new certificate' : 'Remove the exception, or let it expire on 16 Dec'}</dd></div>
        </dl>
        <div className="wb-row-end">
          <button type="button" className="ah-secondary" onClick={onCancel}>Cancel</button>
          <button ref={ok} type="button" className="ah-primary" onClick={onConfirm}>{fix.id === 'exception' ? 'Request approval' : 'Apply fix'}</button>
        </div>
      </div>
    </div>
  );
}

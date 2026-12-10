import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { AssistDrawer, AssistSparkle, type AssistMsg } from './AssistDrawer';
import { Glyph } from './icons';
import { AffectedPath, CiCard, cmdbAnswer } from './Cmdb';
import type { Req } from './requests';
import {
  AGENT, BASE_ACTIVITY, BASE_RUN, CLUSTER_BARS, EVIDENCE, FIXES, GROUP_CHECK, POLICY_DIFF, REASONING, REFRESH_STEPS, REPORTS, TRACE,
  type Activity, type ActorKind, type EvType, type Evidence, type Fix, type FixId,
} from './workbench-data';
import './workbench.css';

/*
 * R-2041 decision canvas (network support). Top to bottom: the Illuminaite brief with a
 * likely-cause confidence, ONE recommendation to approve, the agent run, typed evidence
 * (verified / hypothesis / action), the related-reports cluster, and one activity timeline
 * of humans and agents. A side assistant answers questions and asks before acting.
 * The recommendation moves through stages: fix Aisha, tell Aisha, fix the cluster.
 * Sending the outcome patches Aisha's request in the shared store. Simulated data.
 */

export type Tab = 'trace' | 'policy' | 'reports';
type RunState = { id: FixId; step: number; done: boolean };
const STATUSES = ['Investigating', 'Fix applied', 'Waiting on employee', 'Resolved'] as const;
type Status = (typeof STATUSES)[number];
type Filter = 'all' | EvType;

/* Story clock: the case is worked from 10:03, one minute per action, so times stay in the R-2041 story. */
let simMin = 10 * 60 + 3;
const nowClock = () => { const m = simMin++; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const TYPE_LABEL: Record<EvType, string> = { verified: 'Verified', hypothesis: 'Hypothesis', action: 'Action' };

export interface WorkbenchProps {
  req: Req;
  onPatch: (p: Partial<Req>) => void;
  onViewAsEmployee?: () => void;
  onBack?: () => void;
  /** Open with this evidence expanded (from the home's shortcuts). */
  initialTab?: Tab;
  /** Open the Infrastructure explorer focused on a CI. */
  onExplore?: (ci?: string) => void;
}

export function Workbench({ req, onPatch, onViewAsEmployee, onBack, initialTab, onExplore }: WorkbenchProps) {
  const [ci, setCi] = useState<string | null>(null);
  const [hl, setHl] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(initialTab === 'policy' ? 'policy' : initialTab === 'trace' ? 'rejected' : null);
  const [clusterOpen, setClusterOpen] = useState(initialTab === 'reports');
  const [filter, setFilter] = useState<Filter>('all');
  const [why, setWhy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [others, setOthers] = useState(false);
  const [traceRun, setTraceRun] = useState(0);
  const [linked, setLinked] = useState(false);
  const [confirming, setConfirming] = useState<Fix | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [applied, setApplied] = useState<FixId[]>([]);
  const [status, setStatus] = useState<Status>('Investigating');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activity, setActivity] = useState<Activity[]>(BASE_ACTIVITY);
  const [panel, setPanel] = useState(false);
  const [msgs, setMsgs] = useState<AssistMsg[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  useState(() => { simMin = 10 * 60 + 3; return 0; });
  const timers = useRef<number[]>([]);
  const evRef = useRef<HTMLElement>(null);
  const clusterRef = useRef<HTMLElement>(null);
  const msgId = useRef(1);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, reduce ? Math.min(ms, 200) : ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (initialTab === 'reports') later(300, () => clusterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    else if (initialTab) later(300, () => evRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    if (initialTab === 'trace') replayTrace();
  }, []);

  const log = (kind: ActorKind, text: string) => setActivity((a) => [{ who: kind === 'agent' ? 'Illuminaite' : kind === 'you' ? AGENT.name : 'Gateway', kind, at: nowClock(), text }, ...a]);

  const certDone = applied.includes('cert');
  const exDone = applied.includes('exception');
  const confirmed = req.status === 'completed';
  const cert = FIXES.find((f) => f.id === 'cert')!;
  const exception = FIXES.find((f) => f.id === 'exception')!;
  const stage: 'cert' | 'update' | 'exception' | 'done' = !certDone ? 'cert' : !sent ? 'update' : !exDone ? 'exception' : 'done';
  const running = !!run && !run.done;

  const replayTrace = () => { setTraceRun(0); TRACE.forEach((_, i) => later(250 + i * 380, () => setTraceRun(i + 1))); };

  const apply = (f: Fix) => {
    setConfirming(null);
    setPreview(false);
    setRun({ id: f.id, step: 0, done: false });
    log('you', f.id === 'cert' ? 'Approved: re-issue Aisha’s device certificate.' : 'Requested approval from Marcus Bell for a temporary Fundraising exception.');
    let at = 0;
    f.steps.forEach((s, i) => { at += s.ms; later(at, () => setRun({ id: f.id, step: i + 1, done: i === f.steps.length - 1 })); });
    later(at + 150, () => {
      setApplied((a) => [...a, f.id]);
      if (f.id === 'cert') { setStatus('Fix applied'); log('agent', 'Certificate re-issued (Device CA 2). Posture check passed; session out of quarantine. Cause confirmed.'); setToast('Certificate re-issued. Aisha’s session is out of quarantine.'); }
      else { log('agent', 'Marcus Bell approved. Exception published until 16 Dec; 7 related sessions released.'); setLinked(true); setToast('Exception published. 7 related sessions released.'); }
    });
  };

  // What Aisha will see. Illuminaite rewrites the technical state into plain language.
  const plain = (() => {
    const lines: string[] = [];
    if (certDone) {
      lines.push('Good news: we found what was blocking your VPN. This morning’s security update needed a newer security certificate on your laptop, and yours was due for an upgrade next week.');
      lines.push('Rahul from Network support has installed the new certificate remotely. You don’t need to restart or change any settings.');
      lines.push('Can you try the intranet or a shared drive now and tell me if it works?');
    } else {
      lines.push('Rahul from Network support is on your VPN problem. It looks linked to this morning’s security update, and he’s confirming the fix now.');
      lines.push('You don’t need to do anything yet. I’ll update you here as soon as it’s done.');
    }
    if (note.trim()) lines.push(`Rahul adds: “${note.trim()}”`);
    return lines;
  })();
  const jargon = certDone ? ['Device CA 2', 'posture check', 'quarantine VLAN 990', 'policy v14'] : ['Change 4471', 'policy v14'];

  const send = () => {
    const at = nowClock();
    const text = plain.join(' ');
    const awaiting = certDone;
    onPatch({
      status: 'in_progress',
      statusText: awaiting ? 'Fixed, please confirm' : 'With Network support',
      latest: awaiting ? 'Rahul installed a new security certificate on your laptop. Please check the VPN works.' : 'Rahul is confirming the fix for this morning’s VPN security update.',
      latestAt: 'Just now',
      conversation: [...req.conversation, { from: 'team', who: 'Rahul, Network support', text, at }],
      progress: req.progress.map((s, i) => ({ ...s, state: awaiting ? (i < 3 ? 'done' : i === 3 ? 'current' : 'todo') : s.state })),
      findings: awaiting && !req.findings.some((f) => f.startsWith('Cause:'))
        ? [...req.findings.filter((f) => f !== 'Root cause not yet confirmed'), 'Cause: laptop certificate not trusted by the 07:40 policy']
        : req.findings,
      actions: [
        ...req.actions,
        ...(awaiting ? [{ actor: 'team' as const, who: 'Rahul Sharma', text: 'Re-issued your laptop’s security certificate', at }] : []),
        { actor: 'team' as const, who: 'Rahul Sharma', text: 'Sent an update through Illuminaite', at },
      ],
      handoff: req.handoff
        ? { ...req.handoff, caveat: awaiting ? 'Cause found: this morning’s VPN security update didn’t trust your laptop’s certificate. New certificate installed.' : 'Likely cause: this morning’s VPN security update. Fix being confirmed.' }
        : req.handoff,
      next: awaiting
        ? { text: 'Check the intranet or a shared drive. If it works, confirm and this request closes.', cta: { kind: 'confirm', label: 'Yes, it’s working' } }
        : { text: 'Network support is fixing this. You don’t need to do anything yet.', cta: { kind: 'message', label: 'Message Network support' } },
    });
    if (awaiting) { setStatus('Waiting on employee'); setSent(at); }
    log('you', awaiting ? 'Sent Aisha the outcome and asked her to confirm.' : 'Sent Aisha an interim update.');
    setToast('Sent. Aisha sees it in My requests and gets a notification.');
  };

  const changeStatus = (v: Status) => {
    setStatus(v);
    onPatch({ statusText: v === 'Investigating' ? 'With Network support' : v === 'Waiting on employee' ? 'Waiting for you' : v === 'Resolved' ? 'Completed' : 'Fixed, please confirm', status: v === 'Resolved' ? 'completed' : v === 'Waiting on employee' ? 'attention' : 'in_progress' });
    log('you', `Status set to ${v}.`);
  };

  /* ---------- Assistant ---------- */
  const reply = (q: string, body: () => ReactNode, think = 'Checking the evidence') => {
    setPanel(true);
    setMsgs((m) => [...m, { id: msgId.current++, from: 'you', body: q }]);
    setThinking(think);
    later(900, () => { setThinking(null); setMsgs((m) => [...m, { id: msgId.current++, from: 'ai', body: body() }]); });
  };
  const jump = (id: string | 'cluster') => {
    if (id === 'cluster') { setClusterOpen(true); later(60, () => clusterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })); return; }
    setFilter('all'); setOpen(id); later(60, () => document.getElementById(`ev-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };
  const counts = { verified: EVIDENCE.filter((e) => typeOf(e) === 'verified').length, hypothesis: EVIDENCE.filter((e) => typeOf(e) === 'hypothesis').length, action: EVIDENCE.filter((e) => typeOf(e) === 'action').length };
  function typeOf(e: Evidence): EvType { return certDone && e.id === 'cause' ? 'verified' : e.type; }

  const prompts = [
    { label: 'Explain the evidence', run: () => reply('Explain the evidence', () => (
      <>
        <p>I’m sure of {counts.verified} things, from 5 sources. The strongest: v14 went live at 07:40, and Aisha’s laptop fails only its certificate check.</p>
        <p>{certDone ? 'The cause is now confirmed: re-issuing her certificate fixed it.' : 'My best explanation is that v14 rejects her CA 1 certificate (82%). It isn’t confirmed until a fix is tested.'}</p>
        <p className="wb-ai-unknown">Unknown: whether CA 1 laptops outside Fundraising are affected.</p>
        <button type="button" className="wb-ai-act" onClick={() => jump('cause')}>Jump to evidence <Glyph.chevronRight /></button>
      </>
    )) },
    { label: 'Draft an update to Aisha', run: () => reply('Draft an update to Aisha', () => (
      <>
        <p>Here’s a plain-language draft. I removed {jargon.length} technical terms.</p>
        <blockquote>{plain.map((l) => <span key={l}>{l} </span>)}</blockquote>
        <button type="button" className="wb-ai-act" data-primary onClick={send}><Glyph.send />Send to Aisha</button>
      </>
    ), 'Writing it in plain language') },
    { label: 'Show the policy diff', run: () => reply('Show the policy diff', () => (
      <>
        <p>v13 to v14, deployed 07:40 by N. Patel (Change 4471). Two lines matter: CA 1 is no longer trusted, and failures now quarantine instead of warn.</p>
        <button type="button" className="wb-ai-act" onClick={() => jump('policy')}>Open in evidence <Glyph.chevronRight /></button>
      </>
    )) },
    { label: 'Merge related incidents', run: () => reply('Merge related incidents', () => (
      linked ? <p>They’re already linked to R-2041 and will get the same updates.</p> : (
        <>
          <p>7 reports match Aisha’s pattern: CA 1 laptops failing after 07:40. Merging links them to R-2041, so they get its updates and close with it. Nothing else changes.</p>
          <button type="button" className="wb-ai-act" data-primary onClick={() => { setLinked(true); log('you', 'Linked 7 matching reports to R-2041.'); setToast('7 reports linked to R-2041.'); }}><Glyph.link />Approve: merge 7 into R-2041</button>
        </>
      )
    ), 'Comparing the 12 reports') },
  ];
  const askWhy = () => reply('Why this recommendation?', () => (
    <>
      <p>Re-issuing her certificate fixes Aisha in about 2 minutes, affects only her laptop and can be undone by revoking it.</p>
      <p>A Fundraising exception would also help the 7 others, but it needs Marcus Bell’s approval. A rollback affects 1,240 people and reopens the security gap v14 closed, so I don’t recommend it.</p>
      <p>If it works, it also confirms the cause, which is still a hypothesis.</p>
    </>
  ), 'Weighing the options');
  const pickCi = (id: string) => { setCi(id); setPanel(true); };
  const submitAsk = (q: string) => {
    const a = cmdbAnswer(q, ci ?? 'gw-lon2', pickCi);
    if (a) { setHl(a.highlight); reply(q, () => a.body, 'Reading the sample CMDB'); return; }
    const p = /diff|policy|change/i.test(q) ? prompts[2] : /draft|update|aisha|message/i.test(q) ? prompts[1] : /link|related|reports|cluster/i.test(q) ? prompts[3] : /why|recommend|option/i.test(q) ? null : /evidence|sure|cause|explain/i.test(q) ? prompts[0] : undefined;
    if (p === null) { askWhy(); return; }
    if (p) { p.run(); return; }
    reply(q, () => <p>In this demo I can explain the evidence, show the policy diff, draft an update to Aisha, or link the matching reports. Try one of those.</p>);
  };

  const rows = EVIDENCE.filter((e) => filter === 'all' || typeOf(e) === filter);
  const fixRunning = run && FIXES.find((f) => f.id === run.id)!;
  const runSteps = [
    ...BASE_RUN.map((s) => ({ label: s.label, meta: s.at, state: s.state as 'done' | 'warn' | 'running' | 'queued' })),
    ...(applied.includes('cert') || run?.id === 'cert' ? cert.steps.map((s, i) => ({ label: s.label, meta: certDone || (run?.id === 'cert' && i < run.step) ? 'done' : run?.id === 'cert' && i === run.step ? 'running' : 'queued', state: (certDone || (run?.id === 'cert' && i < run.step) ? 'done' : run?.id === 'cert' && i === run.step ? 'running' : 'queued') as 'done' | 'running' | 'queued' })) : [{ label: 'Re-issue certificate', meta: 'Waiting for approval', state: 'queued' as const }]),
    ...(exDone || run?.id === 'exception' ? exception.steps.map((s, i) => { const st = (exDone || (run?.id === 'exception' && i < run.step) ? 'done' : run?.id === 'exception' && i === run.step ? 'running' : 'queued') as 'done' | 'running' | 'queued'; return { label: s.label, meta: st === 'running' && s.wait ? 'Waiting for Marcus' : st, state: st }; }) : []),
  ];
  const doneCount = runSteps.filter((s) => s.state === 'done' || s.state === 'warn').length;

  return (
    <div className="wb">
      <div className="wb-canvas">
        {/* ---------- Header ---------- */}
        <header className="wb-head">
          <p className="wb-crumb">{onBack ? <button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button> : 'Home'}<Glyph.chevronRight className="wb-crumb-sep" />Escalations<Glyph.chevronRight className="wb-crumb-sep" />{req.id}</p>
          <div className="wb-title-row">
            <h1 className="wb-title">VPN authentication failing for Aisha Khan</h1>
          </div>
          <div className="wb-sub">
            <span className="wb-prio">High priority</span>
            <span>{req.id} · opened 09:41 by Aisha Khan, Fundraising Lead</span>
            <span>Network support · {AGENT.name}</span>
            <span className="wb-sla"><Glyph.clock />SLA 3h 20m left</span>
            <label className="wb-status"><span className="ah-sr">Status</span>
              <select value={confirmed ? 'Resolved' : status} onChange={(e) => changeStatus(e.target.value as Status)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            </label>
          </div>
        </header>

        {/* ---------- 1. Brief ---------- */}
        <section className="wb-brief" aria-labelledby="wb-brief-h">
          <div className="wb-brief-top">
            <AssistSparkle className="wb-brief-mark" />
            <h2 id="wb-brief-h" className="wb-section-h">Summary</h2>
            <span className="wb-conf" data-ok={certDone || undefined}>{certDone ? 'Cause confirmed' : 'Likely cause, 82% confidence'}</span>
            <button type="button" className="wb-link wb-why" aria-expanded={why} onClick={() => setWhy((w) => !w)}>Why this?</button>
          </div>
          <p className="wb-brief-text">
            Aisha can’t reach internal resources over VPN. Her network is healthy, but the gateway quarantines her session. A sign-in policy changed at <b>07:40</b>, and <b>8 of 12 VPN reports</b> today match her pattern.{' '}
            {certDone ? <>Re-issuing her certificate fixed it, so the policy change <b>is confirmed</b> as the cause.</> : <>Illuminaite rates the policy change as the likely cause. The root cause is <b>not confirmed</b>.</>}
          </p>
          {why && <ul className="wb-why-list">{REASONING.cause!.map((r) => <li key={r}>{r}</li>)}</ul>}
          <div className="wb-brief-foot">
            <span className="wb-unknown"><span aria-hidden className="wb-ring" />Unknown: whether CA 1 laptops outside Fundraising are affected.</span>
            <span className="wb-muted">Updated {certDone ? 'just now' : '10:02'} · Illuminaite</span>
          </div>
        </section>

        {/* ---------- 2. Recommendation ---------- */}
        <section className="wb-rec" aria-labelledby="wb-rec-h" data-stage={stage}>
          <div className="wb-rec-top">
            <span className="wb-section-h">{stage === 'done' ? 'Done' : 'Recommended next step'}</span>
            <span className="wb-muted">{stage === 'done' ? (confirmed ? 'Aisha confirmed it works' : 'Waiting for Aisha to confirm') : running ? 'Running' : stage === 'exception' ? 'Needs Marcus Bell’s approval' : 'Needs your approval'}</span>
          </div>

          {stage === 'cert' && (
            <>
              <h2 id="wb-rec-h" className="wb-rec-title">Re-issue Aisha’s device certificate (Device CA 2)</h2>
              <p className="wb-rec-why">v14 only trusts Device CA 2. Aisha’s laptop still has a CA 1 certificate, so every sign-in is quarantined. A new certificate fixes her now and tests the likely cause.</p>
              <Facts items={[['Impact', 'Unblocks Aisha'], ['Risk', 'Low, revertible'], ['Evidence', 'Sign-in log, policy diff'], ['Time', 'About 2 min']]} />
              {preview && <PreviewChange fix={cert} />}
              <div className="wb-rec-actions">
                <button type="button" className="ah-primary" disabled={running} onClick={() => setConfirming(cert)}>{running ? 'Running…' : 'Approve fix'}</button>
                <button type="button" className="ah-secondary" aria-expanded={preview} onClick={() => setPreview((p) => !p)}>{preview ? 'Hide preview' : 'Preview change'}</button>
                <button type="button" className="wb-link" onClick={askWhy}>Ask why</button>
                <button type="button" className="wb-link wb-others-btn" aria-expanded={others} onClick={() => setOthers((o) => !o)}>Other options (2)<Glyph.chevronDown /></button>
              </div>
              {others && (
                <ul className="wb-others">
                  <li><b>{exception.title}</b><span>Helps the 7 others too. Needs Marcus Bell’s approval. Offered after Aisha is fixed.</span></li>
                  <li data-no><b>Roll back policy to v13</b><span>Not recommended: affects 1,240 people and reopens the gap v14 closed.</span></li>
                </ul>
              )}
              <p className="wb-rec-note">Illuminaite will issue the certificate, push it to BW-LT-0419 and re-check posture. Every step is written to the audit log.</p>
            </>
          )}

          {stage === 'update' && (
            <>
              <h2 id="wb-rec-h" className="wb-rec-title">Tell Aisha it’s fixed and ask her to confirm</h2>
              <p className="wb-rec-why">Her session is out of quarantine. Only Aisha can confirm the intranet and shared drives work for her, so the request stays open until she does.</p>
              <div className="wb-preview" aria-label="What Aisha will see">{plain.map((l) => <p key={l}>{l}</p>)}</div>
              <p className="wb-jargon"><span>Jargon removed</span>{jargon.map((j) => <s key={j}>{j}</s>)}</p>
              <label className="ah-sr" htmlFor="wb-note">Your note</label>
              <textarea id="wb-note" className="wb-note" rows={1} value={note} placeholder="Add a personal note (optional)" onChange={(e) => setNote(e.target.value)} />
              <div className="wb-rec-actions">
                <button type="button" className="ah-primary" onClick={send}><Glyph.send />Approve and send</button>
                <button type="button" className="wb-link" onClick={prompts[1]!.run}>Ask Illuminaite to redraft</button>
              </div>
              <p className="wb-rec-note">Sent through Illuminaite to Aisha’s My requests, with a notification.</p>
            </>
          )}

          {stage === 'exception' && (
            <>
              <h2 id="wb-rec-h" className="wb-rec-title">Fix the 7 matching reports with a temporary exception</h2>
              <p className="wb-rec-why">The same cause blocks 7 more people on CA 1 laptops. Trusting Device CA 1 for GRP-Fundraising-Remote until their CA 2 rollout on 16 Dec releases them all.</p>
              <Facts items={[['Impact', 'unblocks 7 people'], ['Risk', 'medium · expires 16 Dec'], ['Approval', 'Marcus Bell'], ['Time', 'about 5 min']]} />
              {preview && <PreviewChange fix={exception} />}
              <div className="wb-rec-actions">
                <button type="button" className="ah-primary" disabled={running} onClick={() => setConfirming(exception)}>{running ? 'Waiting for Marcus…' : 'Request approval'}</button>
                <button type="button" className="ah-secondary" aria-expanded={preview} onClick={() => setPreview((p) => !p)}>{preview ? 'Hide preview' : 'Preview change'}</button>
                {sent && onViewAsEmployee && <button type="button" className="wb-link" onClick={onViewAsEmployee}>See Aisha’s view <Glyph.chevronRight /></button>}
              </div>
              <p className="wb-rec-note">Sent to Marcus Bell first. Nothing changes on the gateway until he approves.</p>
            </>
          )}

          {stage === 'done' && (
            <>
              <h2 id="wb-rec-h" className="wb-rec-title">{confirmed ? 'Resolved. Aisha confirmed the VPN works.' : 'All fixes applied. Waiting for Aisha to confirm.'}</h2>
              <p className="wb-rec-why">Aisha’s certificate was re-issued, and 7 related sessions were released by the exception (expires 16 Dec). {confirmed ? 'The linked reports can be closed.' : 'The request closes when she confirms.'}</p>
              {onViewAsEmployee && <div className="wb-rec-actions"><button type="button" className="ah-secondary" onClick={onViewAsEmployee}>See Aisha’s view <Glyph.chevronRight /></button></div>}
            </>
          )}
        </section>

        <AffectedPath onPick={pickCi} highlight={hl} selected={ci} onExplore={onExplore ? () => onExplore(ci ?? 'gw-lon2') : undefined} />

        {/* ---------- 3. Agent run ---------- */}
        <section className="wb-sec" aria-labelledby="wb-run-h">
          <div className="wb-sec-head">
            <h2 id="wb-run-h" className="wb-eyebrow">Agent run</h2>
            <span className="wb-muted">Illuminaite ran {doneCount} of {runSteps.length} steps · started 09:41 · <button type="button" className="wb-link wb-inline">audit log</button></span>
          </div>
          <ol className="wb-run" aria-live="polite">
            {runSteps.map((s, i) => (
              <li key={s.label + i} data-state={s.state}>
                <span className="wb-run-mark" aria-hidden />
                <b>{s.label}</b>
                <em>{s.meta}</em>
              </li>
            ))}
          </ol>
          {fixRunning && run && !run.done && <p className="wb-run-now"><ThinkingIndicator words={[fixRunning.steps[run.step]?.wait ? 'Waiting for Marcus Bell' : fixRunning.steps[run.step]?.label ?? 'Finishing']} /></p>}
        </section>

        {/* ---------- 4. Evidence ---------- */}
        <section className="wb-sec" ref={evRef} aria-labelledby="wb-ev-h">
          <div className="wb-sec-head">
            <h2 id="wb-ev-h" className="wb-eyebrow">Evidence</h2>
            <div className="wb-filters" role="tablist" aria-label="Filter evidence">
              {([['all', 'All', EVIDENCE.length], ['verified', 'Verified', counts.verified], ['hypothesis', 'Hypotheses', counts.hypothesis], ['action', 'Actions', counts.action]] as const).map(([id, label, n]) => (
                <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>{label} <span>{n}</span></button>
              ))}
            </div>
          </div>
          <div className="wb-ev" role="table" aria-label="Evidence">
            <div className="wb-ev-row wb-ev-headrow" role="row">
              <span role="columnheader">Signal</span><span role="columnheader">Type</span><span role="columnheader">Source</span><span role="columnheader">Time</span><span aria-hidden />
            </div>
            {rows.map((e) => {
              const t = typeOf(e);
              const isOpen = open === e.id;
              return (
                <div key={e.id} id={`ev-${e.id}`} className="wb-ev-item" data-open={isOpen || undefined} role="rowgroup">
                  <button type="button" className="wb-ev-row" role="row" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : e.id); if (!isOpen && e.detail === 'trace' && traceRun === 0) replayTrace(); }}>
                    <span role="cell" className="wb-ev-sig">{e.signal}{certDone && e.id === 'cause' && <em className="wb-ev-upd">confirmed by fix</em>}{e.id === 'plan' && certDone && <em className="wb-ev-upd">done</em>}</span>
                    <span role="cell"><span className="wb-type" data-type={t}>{TYPE_LABEL[t]}</span></span>
                    <span role="cell" className="wb-ev-src">{e.id === 'plan' && certDone ? 'Illuminaite plan · approved by you' : e.source}{e.confidence && t === 'hypothesis' ? ` · ${e.confidence}%` : ''}</span>
                    <span role="cell" className="wb-mono">{e.at}</span>
                    <Glyph.chevronDown className="wb-ev-chev" />
                  </button>
                  {isOpen && <div className="wb-ev-detail"><EvidenceDetail e={e} traceRun={traceRun} onReplay={replayTrace} onCluster={() => jump('cluster')} /></div>}
                </div>
              );
            })}
          </div>
        </section>

        {/* ---------- 5. Related reports ---------- */}
        <section className="wb-sec" ref={clusterRef} aria-labelledby="wb-rel-h">
          <div className="wb-sec-head">
            <h2 id="wb-rel-h" className="wb-eyebrow">Related reports</h2>
            <span className="wb-muted">12 reports · 8 match · gateways LON-1, LON-2</span>
          </div>
          <div className="wb-cluster">
            <span className="wb-spark" aria-hidden>{CLUSTER_BARS.map((v, i) => <i key={i} style={{ height: `${8 + v * 6}px` }} data-hot={v > 1 || undefined} />)}</span>
            <div>
              <b>VPN sign-in quarantined · CA 1 laptops</b>
              <span className="wb-muted">First report 09:02 · last 10:05 · 7 of 8 are in Fundraising{linked ? ' · linked to R-2041' : ''}</span>
            </div>
            <button type="button" className="ah-secondary wb-sm" aria-expanded={clusterOpen} onClick={() => setClusterOpen((c) => !c)}>{clusterOpen ? 'Hide reports' : 'Open cluster'}</button>
          </div>
          {clusterOpen && (
            <div className="wb-table-wrap">
              <table className="wb-table">
                <thead><tr><th scope="col">Request</th><th scope="col">Person</th><th scope="col">Team</th><th scope="col">Certificate</th><th scope="col">Reported</th><th scope="col">Symptom</th><th scope="col">Match</th></tr></thead>
                <tbody>
                  {REPORTS.map((r) => (
                    <tr key={r.id} data-related={r.related || undefined}>
                      <td className="wb-mono">{r.id}</td>
                      <td>{r.who}{r.id === req.id && <span className="wb-tag">This request</span>}</td>
                      <td>{r.group}</td>
                      <td><span className="wb-ca" data-ca={r.ca}>{r.ca}</span></td>
                      <td className="wb-mono">{r.at}</td>
                      <td>{r.symptom}</td>
                      <td>{r.related ? <span className="wb-type" data-type="verified">{r.id === req.id ? 'Source' : linked ? 'Linked' : 'Match'}</span> : <span className="wb-muted">No</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!linked && <div className="wb-table-foot"><button type="button" className="ah-secondary wb-sm" onClick={() => { setLinked(true); log('you', 'Linked 7 matching reports to R-2041.'); setToast('7 reports linked to R-2041.'); }}><Glyph.link />Link 7 to R-2041</button></div>}
            </div>
          )}
        </section>

        {/* ---------- 6. Activity ---------- */}
        <section className="wb-sec" aria-labelledby="wb-act-h">
          <div className="wb-sec-head"><h2 id="wb-act-h" className="wb-eyebrow">Activity</h2><span className="wb-muted">Humans and agents, in one timeline</span></div>
          <ol className="wb-act">
            {activity.map((a, i) => (
              <li key={a.at + a.text + i} data-kind={a.kind}>
                <span className="wb-act-av" aria-hidden>{a.kind === 'agent' ? <AgentTile /> : a.kind === 'system' ? null : a.who.split(' ').map((w) => w[0]).join('')}</span>
                <div>
                  <p className="wb-act-meta"><b>{a.who}</b><span className="wb-act-kind">{a.kind === 'agent' ? 'Agent' : a.kind === 'you' ? 'You' : a.kind === 'employee' ? 'Employee' : 'System'}</span><span>{a.at}</span></p>
                  <p>{a.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="wb-foot"><span>{req.id} · Illuminaite decision canvas</span><span>Evidence is typed: verified fact, Illuminaite hypothesis, agent action.</span></p>
        </section>
      </div>

      {/* ---------- Assistant (reusable drawer) ---------- */}
      <AssistDrawer
        open={panel}
        onOpenChange={setPanel}
        context={`Working on ${req.id}`}
        intro={<>
          <p>I’ve finished the first pass on <b>{req.id}</b>. {certDone ? 'The certificate fix worked, so the cause is confirmed.' : 'The 07:40 policy change is the best lead, but it isn’t confirmed yet.'}</p>
          <p>I can explain what I found or prepare the next step. Nothing runs until you approve it.</p>
        </>}
        prompts={[...prompts, { label: 'Which systems depend on vpn-lon-2?', run: () => submitAsk('Which systems depend on vpn-lon-2?') }]}
        pinned={ci ? <CiCard id={ci} onPick={pickCi} onClose={() => { setCi(null); setHl([]); }} onAsk={submitAsk} /> : undefined}
        summary={<>
          <p><span className="wb-type" data-type="verified">Verified</span>{counts.verified} facts · 5 sources</p>
          <p><span className="wb-type" data-type="hypothesis">Hypothesis</span>{counts.hypothesis} open{counts.hypothesis ? ` · best at ${certDone ? 76 : 82}%` : ''}</p>
          <button type="button" className="wb-link" onClick={() => jump(certDone ? 'shared' : 'cause')}>Jump to evidence <Glyph.chevronRight /></button>
        </>}
        messages={msgs}
        thinking={thinking}
        onAsk={submitAsk}
      />

      {confirming && <ConfirmFix fix={confirming} onCancel={() => setConfirming(null)} onConfirm={() => apply(confirming)} />}
      {toast && <div className="wb-toast" role="status"><Glyph.check />{toast}</div>}
    </div>
  );
}

function AgentTile() { return <span className="wb-agent-tile" aria-hidden><AssistSparkle /></span>; }

function Facts({ items }: { items: [string, string][] }) {
  return <dl className="wb-facts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function PreviewChange({ fix }: { fix: Fix }) {
  return (
    <div className="wb-prev">
      <p className="wb-prev-h">What will run</p>
      <ol>{fix.steps.map((s, i) => <li key={s.label}><span>{i + 1}</span><b>{s.label}</b><em>{s.detail}</em></li>)}</ol>
      {fix.id === 'cert'
        ? <pre className="wb-diff"><span data-k="del"><i>-</i>BW-LT-0419  issuer: Device CA 1  (12 Sep 2026)</span>{'\n'}<span data-k="add"><i>+</i>BW-LT-0419  issuer: Device CA 2  (valid to Dec 2027)</span></pre>
        : <pre className="wb-diff"><span data-k="add"><i>+</i>exception GRP-Fundraising-Remote: trust ["Device CA 1"] until 16 Dec 18:00</span></pre>}
      <p className="wb-muted">Undo: {fix.id === 'cert' ? 'revoke the new certificate.' : 'remove the exception, or let it expire on 16 Dec.'}</p>
    </div>
  );
}

function EvidenceDetail({ e, traceRun, onReplay, onCluster }: { e: Evidence; traceRun: number; onReplay: () => void; onCluster: () => void }) {
  switch (e.detail) {
    case 'trace':
      return (
        <>
          <div className="wb-det-bar"><span className="wb-muted">Gateway LON-2 · aisha.khan · BW-LT-0419 · last session 09:44</span><button type="button" className="wb-link" onClick={onReplay}>Replay sign-in</button></div>
          <ol className="wb-log" aria-live="polite">
            {TRACE.slice(0, traceRun).map((l, i) => <li key={i} data-level={l.level}><time>{l.t}</time><span className="wb-log-k">{l.k}</span><code>{l.text}</code></li>)}
          </ol>
        </>
      );
    case 'policy':
      return (
        <>
          <div className="wb-det-bar"><span className="wb-muted">remote-access v13 → v14 · 07:40 · N. Patel · Change 4471</span></div>
          <pre className="wb-diff" aria-label="Policy differences">{POLICY_DIFF.map((l, i) => <span key={i} data-k={l.k === '+' ? 'add' : l.k === '-' ? 'del' : undefined}><i aria-hidden>{l.k}</i>{l.text}{'\n'}</span>)}</pre>
        </>
      );
    case 'group':
      return <dl className="wb-check">{GROUP_CHECK.map((g) => <div key={g.label} data-bad={g.bad || undefined}><dt>{g.label}</dt><dd>{g.value}</dd></div>)}</dl>;
    case 'refresh':
      return <ol className="wb-try">{REFRESH_STEPS.map((s) => <li key={s.label} data-ok={s.ok || undefined}><span aria-hidden>{s.ok ? <Glyph.check /> : <Glyph.close />}</span><p><b>{s.label}</b> <em>{s.detail}</em></p></li>)}</ol>;
    case 'reports':
      return <p className="wb-det-p">8 of 12 reports are on Device CA 1 laptops and started after 07:40. The other 4 have CA 2 certificates and unrelated symptoms. <button type="button" className="wb-link wb-inline" onClick={onCluster}>Open the cluster</button></p>;
    case 'probe':
      return <p className="wb-det-p">From BW-LT-0419: home router 3 ms, ISP 18 ms, gateway LON-2 42 ms, no packet loss. Password and MFA both pass.</p>;
    case 'reason':
      return <><p className="wb-det-p">Why Illuminaite thinks so{e.confidence ? ` (${e.confidence}%)` : ''}:</p><ul className="wb-why-list">{(REASONING[e.id] ?? []).map((r) => <li key={r}>{r}</li>)}</ul></>;
    case 'plan':
      return <p className="wb-det-p">Re-issue a Device CA 2 certificate to BW-LT-0419, re-check posture, then ask Aisha to confirm. If it works, it confirms the cause and Illuminaite will offer the same fix for the 7 matching reports.</p>;
  }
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
        <p className="wb-eyebrow">{fix.id === 'exception' ? 'Request approval' : 'Approve fix'}</p>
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
          <button ref={ok} type="button" className="ah-primary" onClick={onConfirm}>{fix.id === 'exception' ? 'Send to Marcus' : 'Approve and run'}</button>
        </div>
      </div>
    </div>
  );
}

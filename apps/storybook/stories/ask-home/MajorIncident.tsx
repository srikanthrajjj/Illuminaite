import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { AssistDrawer, AssistSparkle, type AssistMsg } from './AssistDrawer';
import { Glyph } from './icons';
import type { Req } from './requests';
import { POLICY_DIFF, TRACE } from './workbench-data';
import {
  BASE_TIMELINE, CAUSE_REASONS, CHECKS, FIX_CERTS, FIX_POLICY, GROUPING, LINKED, MI_EVIDENCE, MI_ID, REJECT_REASONS, SERVICES, TEAMS,
  type LinkStatus, type MiEvidence, type MiFix, type TimelineItem,
} from './mi-data';
import './workbench.css';
import './mi.css';

/*
 * Major incident MI-0042 (network support). Illuminaite grouped 12 employee VPN requests that
 * share one pattern. Rahul confirms it as a major incident, Illuminaite investigates and
 * separates verified facts from its hypotheses, then recommends one fix. Rahul approves,
 * rejects with a reason (Illuminaite offers an alternative) or asks for more investigation.
 * Nothing risky runs without approval. Resolving updates all 12 linked requests in plain
 * language; Aisha's R-2041 updates live in her My requests. Simulated data.
 */

export interface MiState {
  declared: boolean;
  dismissed: boolean;
  analysed: boolean;
  analyseStep: number;
  checkStep: number;
  checked: boolean;
  checkedAt: string;
  fix: 'policy' | 'certs';
  rejectReason: string | null;
  run: number;
  runDone: boolean;
  resolved: boolean;
  links: Record<string, LinkStatus>;
  timeline: TimelineItem[];
  clock: number;
}

export const MI_INITIAL: MiState = {
  declared: false, dismissed: false, analysed: false, analyseStep: -1, checkStep: -1, checked: false, checkedAt: '',
  fix: 'policy', rejectReason: null, run: -1, runDone: false, resolved: false,
  links: Object.fromEntries(LINKED.map((l) => [l.id, 'open' as LinkStatus])), timeline: [], clock: 10 * 60 + 30,
};

const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Append a timeline entry on the story clock (one minute per event). */
const note = (s: MiState, who: string, text: string, tone?: TimelineItem['tone']): MiState => ({ ...s, clock: s.clock + 1, timeline: [...s.timeline, { at: fmt(s.clock), who, text, tone }] });

export type MiStage = 'candidate' | 'analysing' | 'decide' | 'running' | 'verify' | 'resolved';
export const miStage = (s: MiState): MiStage =>
  !s.declared ? 'candidate' : !s.analysed ? 'analysing' : s.resolved ? 'resolved' : s.runDone ? 'verify' : s.run >= 0 ? 'running' : 'decide';
export const miStatus = (s: MiState) =>
  ({ candidate: 'Possible major incident', analysing: 'Investigating', decide: 'Investigating', running: 'Mitigating', verify: 'Monitoring', resolved: 'Resolved' })[miStage(s)];

const ANALYSE = ['Reading 12 sign-in logs', 'Comparing policy v13 and v14', 'Checking device certificates'];
const LINK_LABEL: Record<LinkStatus, string> = { open: 'Open', linked: 'Linked', sent: 'Fixed, waiting for employee', confirmed: 'Confirmed by employee' };

export interface MajorIncidentProps {
  state: MiState;
  setState: Dispatch<SetStateAction<MiState>>;
  aisha: Req;
  onPatchAisha: (p: Partial<Req>) => void;
  onBack: () => void;
  onOpenCase: () => void;
  onViewAsEmployee: () => void;
}

export function MajorIncident({ state: s, setState, aisha, onPatchAisha, onBack, onOpenCase, onViewAsEmployee }: MajorIncidentProps) {
  const stage = miStage(s);
  const fix = s.fix === 'policy' ? FIX_POLICY : FIX_CERTS;
  const [filter, setFilter] = useState<'all' | 'verified' | 'hypothesis'>('all');
  const [openEv, setOpenEv] = useState<string | null>(null);
  const [why, setWhy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [panel, setPanel] = useState(s.declared);
  const [msgs, setMsgs] = useState<AssistMsg[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  const msgId = useRef(1);
  const linkedRef = useRef<HTMLElement>(null);
  const evRef = useRef<HTMLElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Timers update the lifted state, so a running step finishes even if Rahul leaves the page.
  const later = (ms: number, fn: () => void) => window.setTimeout(fn, reduce ? Math.min(ms, 200) : ms);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(t); }, [toast]);

  const aishaConfirmed = aisha.status === 'completed';
  const linkOf = (id: string): LinkStatus => (id === 'R-2041' && aishaConfirmed ? 'confirmed' : s.links[id] ?? 'open');
  const confirmedCount = LINKED.filter((l) => linkOf(l.id) === 'confirmed').length;
  const causeType = s.runDone ? 'verified' : 'hypothesis';
  const confidence = s.checked ? 94 : 82;
  const evidence = MI_EVIDENCE.filter((e) => !e.afterCheck || s.checked).map((e) => ({ ...e, type: e.id === 'cause' ? causeType : e.type, at: e.afterCheck ? s.checkedAt : e.at, confidence: e.id === 'cause' ? confidence : e.confidence }) as MiEvidence);
  const counts = { verified: evidence.filter((e) => e.type === 'verified').length, hypothesis: evidence.filter((e) => e.type === 'hypothesis').length };
  const rows = evidence.filter((e) => filter === 'all' || e.type === filter);
  const elapsed = (() => { const m = s.clock - (7 * 60 + 40); return `${Math.floor(m / 60)}h ${m % 60}m`; })();

  /* ---------- Actions ---------- */
  const declare = () => {
    setState((x) => note({ ...x, declared: true, analyseStep: 0, links: Object.fromEntries(LINKED.map((l) => [l.id, 'linked' as LinkStatus])) }, 'Rahul Sharma', `Confirmed ${MI_ID} as a major incident (P1). Linked 12 requests`));
    setPanel(true);
    ANALYSE.forEach((_, i) => later(900 * (i + 1), () => setState((x) => ({ ...x, analyseStep: i + 1 }))));
    later(900 * ANALYSE.length + 300, () => setState((x) => note({ ...x, analysed: true }, 'Illuminaite', 'Investigation done. Likely cause: gateway policy v14 (82%). Recommended a fix')));
  };
  const dismiss = () => { setState((x) => ({ ...x, dismissed: true })); onBack(); };

  const investigate = () => {
    if (s.checkStep >= 0) return;
    setState((x) => ({ ...x, checkStep: 0 }));
    CHECKS.forEach((_, i) => later(1000 * (i + 1), () => setState((x) => ({ ...x, checkStep: i + 1 }))));
    later(1000 * CHECKS.length + 300, () => {
      setState((x) => note({ ...x, checked: true, checkedAt: fmt(x.clock) }, 'Illuminaite', 'Further check: CA 1 test laptop outside Fundraising fails the same way; CA 2 laptops pass. Confidence 82% → 94%'));
      push(<><Tags t="verified" /><p>The test confirms the pattern: a Device CA 1 laptop outside Fundraising is quarantined the same way, and 40 of 40 Device CA 2 sign-ins pass.</p><Tags t="hypothesis" /><p>I now rate the policy change as the cause at <b>94%</b>. It’s confirmed only once a fix works.</p><Src>BW-LT-TEST-07 sign-in log, gateway logs LON-1 and LON-2</Src></>);
      setToast('Further investigation done. 2 new verified facts.');
    });
  };

  const approve = () => {
    setConfirming(false); setPreview(false);
    setState((x) => note({ ...x, run: 0 }, 'Rahul Sharma', `Approved: ${fix.title.toLowerCase()}`));
    let at = 0;
    fix.steps.forEach((st, i) => { at += st.ms; later(at, () => setState((x) => ({ ...x, run: i + 1 }))); });
    later(at + 200, () => {
      setState((x) => note({ ...x, runDone: true }, 'Illuminaite', `${fix.id === 'policy' ? 'Policy v14.1 live.' : 'Certificates installed.'} 12 sessions released, test sign-ins pass. Cause confirmed`, 'ok'));
      setToast('Fix applied and verified. 12 people can sign in again.');
    });
  };

  const reject = () => {
    const r = [reason, reasonText.trim()].filter(Boolean).join('. ');
    setRejecting(false); setReason(null); setReasonText('');
    setState((x) => note({ ...x, fix: 'certs', rejectReason: r || 'No reason given' }, 'Rahul Sharma', `Rejected restoring Device CA 1 trust: ${r || 'no reason given'}`, 'warn'));
    push(<><p>Understood. I won’t change the gateway policy.</p><p>The alternative is to re-issue Device CA 2 certificates to the 12 affected laptops. It fixes these 12 people without touching the policy, but the other 214 CA 1 laptops stay at risk until their rollout.</p></>);
  };
  const reconsider = () => setState((x) => ({ ...x, fix: 'policy', rejectReason: null }));

  const plain = fix.id === 'policy'
    ? ['Good news: the VPN problem affecting you and 11 colleagues this morning is fixed.', 'A security update at 07:40 didn’t accept the certificate on some older laptops. We’ve adjusted it, so you don’t need to restart or change anything.', 'Please try the intranet or a shared drive and tell us if it works.']
    : ['Good news: the VPN problem affecting you and 11 colleagues this morning is fixed.', 'We installed a new security certificate on your laptop remotely. You don’t need to restart or change anything.', 'Please try the intranet or a shared drive and tell us if it works.'];

  const resolveAndNotify = () => {
    const at = fmt(s.clock);
    const text = plain.join(' ');
    onPatchAisha({
      status: 'in_progress', statusText: 'Fixed, please confirm',
      latest: 'The VPN problem affecting you and 11 colleagues is fixed. Please check it works.', latestAt: 'Just now',
      conversation: [...aisha.conversation, { from: 'team', who: 'Rahul, Network support', text, at }],
      progress: aisha.progress.map((st, i) => ({ ...st, state: i < 3 ? 'done' : i === 3 ? 'current' : 'todo' })),
      findings: [...aisha.findings.filter((f) => f !== 'Root cause not yet confirmed' && !f.startsWith('Cause:')), 'Cause: this morning’s VPN security update didn’t accept older laptop certificates'],
      actions: [...aisha.actions, { actor: 'team', who: 'Rahul Sharma', text: `Fixed as part of major incident ${MI_ID}`, at }],
      handoff: aisha.handoff ? { ...aisha.handoff, caveat: 'Cause found: this morning’s VPN security update didn’t accept older laptop certificates. Fixed for everyone affected.' } : aisha.handoff,
      next: { text: 'Check the intranet or a shared drive. If it works, confirm and this request closes.', cta: { kind: 'confirm', label: 'Yes, it’s working' } },
    });
    setState((x) => note({ ...x, resolved: true, links: Object.fromEntries(LINKED.map((l) => [l.id, 'sent' as LinkStatus])) }, 'Rahul Sharma', `Resolved ${MI_ID}. Illuminaite sent a plain-language update to 12 employees`, 'ok'));
    setToast('Resolved. 12 employees notified in their own requests.');
    // Simulated colleagues confirm over the next few seconds. Aisha confirms in her own view.
    ['R-2036', 'R-2037', 'R-2040', 'R-2043', 'R-2049', 'R-2042', 'R-2051'].forEach((id, i) =>
      later(1400 + i * 900, () => setState((x) => ({ ...x, links: { ...x.links, [id]: 'confirmed' } }))));
  };

  /* ---------- Assistant ---------- */
  const push = (body: ReactNode) => setMsgs((m) => [...m, { id: msgId.current++, from: 'ai', body }]);
  const reply = (q: string, body: () => ReactNode, think = 'Checking the evidence') => {
    setPanel(true);
    setMsgs((m) => [...m, { id: msgId.current++, from: 'you', body: q }]);
    setThinking(think);
    later(900, () => { setThinking(null); push(body()); });
  };
  const toLinked = () => linkedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const toEvidence = (id?: string) => { setFilter('all'); if (id) setOpenEv(id); evRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  const answers = {
    who: () => (<><Tags t="verified" /><p><b>12 employees</b> have open requests: {TEAMS}. Over VPN they can’t reach the intranet or file shares.</p><Tags t="hypothesis" /><p>Up to <b>214 more</b> laptops still on Device CA 1 could fail at their next sign-in (70%).</p><Src>Request history, device management</Src><Act onClick={toLinked}>Show the 12 requests</Act></>),
    split: () => (<><Tags t="verified" /><ul className="mi-ai-list">{evidence.filter((e) => e.type === 'verified').map((e) => <li key={e.id}>{e.signal}</li>)}</ul><Tags t="hypothesis" /><ul className="mi-ai-list">{evidence.filter((e) => e.type === 'hypothesis').map((e) => <li key={e.id}>{e.signal}{e.confidence ? ` (${e.confidence}%)` : ''}</li>)}</ul><Src>{counts.verified} facts from 5 sources</Src></>),
    change: () => (<><Tags t="verified" /><p>Policy v14 went live at 07:40 (Change 4471, N. Patel). Two lines matter: Device CA 1 is no longer trusted, and posture failures now quarantine instead of warn. It applies to all 1,240 remote staff.</p><Src>Change log</Src><Act onClick={() => toEvidence('policy')}>Open the diff</Act></>),
    approve: () => (<><p>{fix.title}. Steps: {fix.steps.map((st) => st.label.toLowerCase()).join(', ')}.</p><p>Undo: {fix.undo}</p><Tags t="hypothesis" /><p>I expect all 12 people to recover, because the cause is rated {confidence}%.{!s.checked ? ' If you want more certainty first, I can test a CA 1 laptop outside Fundraising.' : ''}</p>{!s.checked && s.checkStep < 0 && <Act onClick={investigate}>Investigate further</Act>}</>),
    unaffected: () => (<><Tags t="verified" /><p>Device CA 2 laptops aren’t affected: {s.checked ? '40 of 40 sampled sign-ins pass' : 'none of the 12 failures are on CA 2'}. 4 other VPN reports today have different causes (wrong password, hotel Wi-Fi, old client, expired account) and aren’t linked.</p><Src>Gateway logs, request history</Src></>),
    cause: () => (<><Tags t={causeType} /><p>{s.runDone ? 'Confirmed: the fix worked, so policy v14 was the cause.' : `Policy v14 is the likely cause (${confidence}%).`}</p><ul className="mi-ai-list">{CAUSE_REASONS.map((r) => <li key={r}>{r}</li>)}</ul><Src>Gateway logs, change log</Src></>),
  };
  const prompts = [
    { label: 'Who is affected?', run: () => reply('Who is affected?', answers.who, 'Counting affected people') },
    { label: 'What’s confirmed and what’s a guess?', run: () => reply('What’s confirmed and what’s a guess?', answers.split) },
    { label: 'Show the 07:40 change', run: () => reply('Show the 07:40 change', answers.change, 'Reading the change log') },
    { label: 'What happens if I approve?', run: () => reply('What happens if I approve?', answers.approve, 'Reading the plan') },
  ];
  const onAsk = (q: string) => {
    const a = /not affected|unaffected|ca ?2|outside|everyone/i.test(q) ? answers.unaffected
      : /who|affect|users|people|how many|team/i.test(q) ? answers.who
      : /confirm|fact|guess|sure|hypothes|evidence/i.test(q) ? answers.split
      : /change|policy|diff|07:40|v14/i.test(q) ? answers.change
      : /approve|happen|risk|undo|roll ?back|fix/i.test(q) ? answers.approve
      : /why|cause|reason/i.test(q) ? answers.cause : null;
    reply(q, a ?? (() => <p>In this demo I can tell you who is affected, what’s confirmed versus a guess, the 07:40 change, the cause, who isn’t affected, or what approving does.</p>));
  };

  /* ---------- Candidate: Illuminaite's grouping, before Rahul confirms ---------- */
  if (stage === 'candidate') {
    return (
      <div className="wb mi">
        <div className="wb-canvas">
          <header className="wb-head">
            <p className="wb-crumb"><button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button><Glyph.chevronRight className="wb-crumb-sep" />Possible major incident</p>
            <h1 className="wb-title">12 VPN requests look related</h1>
            <div className="wb-sub"><span className="mi-state" data-s="candidate">Not yet a major incident</span><span>Grouped by Illuminaite at 10:26</span><span>{TEAMS}</span></div>
          </header>
          <section className="wb-brief" aria-labelledby="mi-g-h">
            <div className="wb-brief-top"><AssistSparkle className="wb-brief-mark" /><h2 id="mi-g-h" className="wb-section-h">Why Illuminaite grouped them</h2></div>
            <p className="wb-brief-text">Twelve employees reported VPN problems since 09:02, and their requests share one pattern. If you confirm, they’re linked to a new major incident, <b>{MI_ID}</b>. Each employee keeps their own request and hears from you when it’s fixed.</p>
            <dl className="mi-why">{GROUPING.map((g) => <div key={g.label}><dt>{g.label}</dt><dd>{g.value}</dd></div>)}</dl>
            <div className="wb-rec-actions">
              <button type="button" className="ah-primary" onClick={declare}>Confirm as major incident</button>
              <button type="button" className="ah-secondary" onClick={dismiss}>Not one incident</button>
              <span className="wb-muted">Nothing changes for employees until you confirm.</span>
            </div>
          </section>
          <section className="wb-sec" aria-labelledby="mi-req-h">
            <div className="wb-sec-head"><h2 id="mi-req-h" className="wb-eyebrow">Requests in this group</h2><span className="wb-muted">12 employees · first 09:02 · latest 10:26</span></div>
            <LinkedTable linkOf={linkOf} />
          </section>
        </div>
      </div>
    );
  }

  /* ---------- Major incident ---------- */
  const running = stage === 'running';
  return (
    <div className="wb mi">
      <div className="wb-canvas">
        <header className="wb-head">
          <p className="wb-crumb"><button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button><Glyph.chevronRight className="wb-crumb-sep" />Major incidents<Glyph.chevronRight className="wb-crumb-sep" />{MI_ID}</p>
          <h1 className="wb-title">VPN sign-ins failing after gateway policy change</h1>
          <div className="wb-sub">
            <span className="wb-prio">P1 major incident</span>
            <span className="mi-state" data-s={stage}>{miStatus(s)}</span>
            <span>Started 07:40 · {stage === 'resolved' ? `resolved after ${elapsed}` : `ongoing for ${elapsed}`}</span>
            <span>Incident lead Rahul Sharma</span>
          </div>
        </header>

        <dl className="mi-impact" aria-label="Impact">
          <div><dt>Employees affected</dt><dd>12<span>with open requests</span></dd></div>
          <div><dt>Teams</dt><dd>{TEAMS}</dd></div>
          <div><dt>Services</dt><dd>{SERVICES}</dd></div>
          {s.runDone && s.fix === 'policy'
            ? <div><dt>At risk</dt><dd>None now<span>214 CA 1 laptops covered by v14.1 until 31 Jan</span></dd></div>
            : <div><dt>At risk</dt><dd>214 laptops<span><span className="wb-type" data-type="hypothesis">Hypothesis</span> still on Device CA 1</span></dd></div>}
        </dl>

        {/* Summary */}
        <section className="wb-brief" aria-labelledby="mi-sum-h">
          <div className="wb-brief-top">
            <AssistSparkle className="wb-brief-mark" />
            <h2 id="mi-sum-h" className="wb-section-h">Summary</h2>
            {stage !== 'analysing' && <span className="wb-conf">{s.runDone ? 'Cause confirmed by the fix' : `Likely cause, ${confidence}% confidence`}</span>}
            {stage !== 'analysing' && <button type="button" className="wb-link wb-why" aria-expanded={why} onClick={() => setWhy((w) => !w)}>Why this?</button>}
          </div>
          {stage === 'analysing' ? (
            <div className="mi-analyse" aria-live="polite">
              <ThinkingIndicator words={[ANALYSE[Math.min(s.analyseStep, ANALYSE.length - 1)] ?? 'Starting']} />
              <ol>{ANALYSE.map((a, i) => <li key={a} data-done={i < s.analyseStep || undefined}>{a}</li>)}</ol>
            </div>
          ) : (
            <>
              <p className="wb-brief-text">
                Since 07:40, remote staff on older laptops can’t reach internal services over VPN. Passwords, MFA and the network are fine; the gateway quarantines their sessions at the certificate check.{' '}
                {s.runDone ? <>The fix worked, so gateway policy v14 <b>is confirmed</b> as the cause.</> : <>Illuminaite rates gateway policy v14 as the likely cause. It is <b>not confirmed</b> until a fix works.</>}
              </p>
              {why && <ul className="wb-why-list">{CAUSE_REASONS.map((r) => <li key={r}>{r}</li>)}</ul>}
              <div className="wb-brief-foot">
                <span className="wb-unknown"><span aria-hidden className="wb-ring" />{s.checked ? 'Checked: CA 1 laptops outside Fundraising fail the same way.' : 'Unknown: whether CA 1 laptops outside Fundraising fail the same way.'}</span>
                <span className="wb-muted">Updated {s.timeline.at(-1)?.at ?? '10:28'} · Illuminaite</span>
              </div>
            </>
          )}
        </section>

        {/* Recommendation */}
        {stage !== 'analysing' && (
          <section className="wb-rec" aria-labelledby="mi-rec-h">
            <div className="wb-rec-top">
              <span className="wb-section-h">{stage === 'resolved' ? 'Resolved' : stage === 'verify' ? 'Fixed and verified' : 'Recommended next step'}</span>
              <span className="wb-muted">{stage === 'resolved' ? `${confirmedCount} of 12 employees confirmed` : stage === 'verify' ? 'Ready to resolve' : running ? 'Running' : 'Needs your approval'}</span>
            </div>

            {stage === 'decide' && (
              <>
                {s.rejectReason && <p className="mi-rejected"><b>You rejected restoring Device CA 1 trust.</b> {s.rejectReason}. <button type="button" className="wb-link wb-inline" onClick={reconsider}>Reconsider</button></p>}
                <h2 id="mi-rec-h" className="wb-rec-title">{fix.title}</h2>
                <p className="wb-rec-why">{fix.why}</p>
                <Facts items={fix.facts} />
                {preview && <pre className="wb-diff">{fix.diff.map((l, i) => <span key={i} data-k={l.startsWith('+') ? 'add' : l.startsWith('-') ? 'del' : undefined}><i aria-hidden>{l[0] === ' ' ? ' ' : l[0]}</i>{l.slice(1)}{'\n'}</span>)}</pre>}
                {s.checkStep >= 0 && !s.checked && (
                  <div className="mi-check" aria-live="polite">
                    <ThinkingIndicator words={[CHECKS[Math.min(s.checkStep, CHECKS.length - 1)]!]} />
                    <ol>{CHECKS.map((c, i) => <li key={c} data-done={i < s.checkStep || undefined}>{c}</li>)}</ol>
                  </div>
                )}
                {rejecting ? (
                  <form className="mi-reject" onSubmit={(e) => { e.preventDefault(); reject(); }}>
                    <p className="wb-eyebrow">Why are you rejecting it?</p>
                    <div className="mi-reasons" role="radiogroup" aria-label="Reason">
                      {REJECT_REASONS.map((r) => <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => setReason(reason === r ? null : r)}>{r}</button>)}
                    </div>
                    <label className="ah-sr" htmlFor="mi-reason">Add detail</label>
                    <textarea id="mi-reason" rows={2} value={reasonText} placeholder="Add detail for the audit log (optional)" onChange={(e) => setReasonText(e.target.value)} />
                    <div className="wb-rec-actions">
                      <button type="submit" className="ah-primary" disabled={!reason && !reasonText.trim()}>Reject</button>
                      <button type="button" className="ah-secondary" onClick={() => setRejecting(false)}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <div className="wb-rec-actions">
                    <button type="button" className="ah-primary" onClick={() => setConfirming(true)}>Approve</button>
                    {s.fix === 'policy' && <button type="button" className="ah-secondary" onClick={() => setRejecting(true)}>Reject</button>}
                    <button type="button" className="ah-secondary" disabled={s.checkStep >= 0} onClick={investigate}>{s.checked ? 'Investigated' : s.checkStep >= 0 ? 'Investigating…' : 'Investigate further'}</button>
                    <button type="button" className="wb-link" aria-expanded={preview} onClick={() => setPreview((p) => !p)}>{preview ? 'Hide change' : 'Preview change'}</button>
                    <button type="button" className="wb-link" onClick={prompts[3]!.run}>Ask why</button>
                  </div>
                )}
                <p className="wb-rec-note">Nothing changes on the gateway or any laptop until you approve. Every step is written to the audit log.</p>
              </>
            )}

            {running && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">{fix.title}</h2>
                <ol className="wb-run" aria-live="polite">
                  {fix.steps.map((st, i) => {
                    const state = i < s.run ? 'done' : i === s.run ? 'running' : 'queued';
                    return <li key={st.label} data-state={state}><span className="wb-run-mark" aria-hidden /><b>{st.label}</b><em>{state === 'done' ? st.detail : state}</em></li>;
                  })}
                </ol>
              </>
            )}

            {stage === 'verify' && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">Resolve the incident and tell the 12 employees</h2>
                <p className="wb-rec-why">Test sign-ins pass and all 12 sessions are out of quarantine. Illuminaite will post this update in each employee’s own request. Each request closes when its employee confirms.</p>
                <div className="wb-preview" aria-label="What employees will see">{plain.map((l) => <p key={l}>{l}</p>)}</div>
                <div className="wb-rec-actions">
                  <button type="button" className="ah-primary" onClick={resolveAndNotify}><Glyph.send />Resolve and notify 12 employees</button>
                </div>
              </>
            )}

            {stage === 'resolved' && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">{MI_ID} is resolved. {confirmedCount} of 12 employees have confirmed.</h2>
                <p className="wb-rec-why">Each employee’s request stays open until they confirm. {aishaConfirmed ? 'Aisha has confirmed R-2041.' : 'Aisha’s R-2041 is waiting for her.'}{s.fix === 'policy' ? ' Device CA 1 is trusted until 31 Jan; remove it when the CA 2 rollout is done.' : ''}</p>
                <div className="wb-rec-actions">
                  <button type="button" className="ah-secondary" onClick={onViewAsEmployee}>See Aisha’s view <Glyph.chevronRight /></button>
                  <button type="button" className="wb-link" onClick={toLinked}>Linked requests</button>
                </div>
              </>
            )}
          </section>
        )}

        {/* Linked employee requests: separate from the incident itself */}
        <section className="wb-sec" ref={linkedRef} aria-labelledby="mi-req-h">
          <div className="wb-sec-head">
            <h2 id="mi-req-h" className="wb-eyebrow">Linked employee requests</h2>
            <span className="wb-muted">12 requests · each stays open for its employee and closes when they confirm</span>
          </div>
          <LinkedTable linkOf={linkOf} onOpen={(id) => id === 'R-2041' && onOpenCase()} />
        </section>

        {/* Evidence */}
        {stage !== 'analysing' && (
          <section className="wb-sec" ref={evRef} aria-labelledby="mi-ev-h">
            <div className="wb-sec-head">
              <h2 id="mi-ev-h" className="wb-eyebrow">Evidence</h2>
              <div className="wb-filters" role="tablist" aria-label="Filter evidence">
                {([['all', 'All', evidence.length], ['verified', 'Verified', counts.verified], ['hypothesis', 'Hypotheses', counts.hypothesis]] as const).map(([id, label, n]) => (
                  <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>{label} <span>{n}</span></button>
                ))}
              </div>
            </div>
            <div className="wb-ev" role="table" aria-label="Evidence">
              <div className="wb-ev-row wb-ev-headrow" role="row"><span role="columnheader">Signal</span><span role="columnheader">Type</span><span role="columnheader">Source</span><span role="columnheader">Time</span><span aria-hidden /></div>
              {rows.map((e) => {
                const isOpen = openEv === e.id;
                return (
                  <div key={e.id} className="wb-ev-item" data-open={isOpen || undefined} role="rowgroup">
                    <button type="button" className="wb-ev-row" role="row" aria-expanded={isOpen} onClick={() => setOpenEv(isOpen ? null : e.id)}>
                      <span role="cell" className="wb-ev-sig">{e.signal}{e.id === 'cause' && s.runDone && <em className="wb-ev-upd">confirmed by fix</em>}{e.afterCheck && <em className="wb-ev-upd">new</em>}</span>
                      <span role="cell"><span className="wb-type" data-type={e.type}>{e.type === 'verified' ? 'Verified' : 'Hypothesis'}</span></span>
                      <span role="cell" className="wb-ev-src">{e.source}{e.type === 'hypothesis' && e.confidence ? ` · ${e.confidence}%` : ''}</span>
                      <span role="cell" className="wb-mono">{e.at}</span>
                      <Glyph.chevronDown className="wb-ev-chev" />
                    </button>
                    {isOpen && <div className="wb-ev-detail"><EvDetail e={e} /></div>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Timeline */}
        <section className="wb-sec" aria-labelledby="mi-tl-h">
          <div className="wb-sec-head"><h2 id="mi-tl-h" className="wb-eyebrow">Timeline</h2><span className="wb-muted">Gateway, employees, Illuminaite and you</span></div>
          <ol className="mi-tl">
            {[...BASE_TIMELINE, ...s.timeline].map((t, i) => (
              <li key={t.at + t.text + i} data-tone={t.tone}><span className="mi-tl-mark" aria-hidden /><time>{t.at}</time><p><b>{t.who}</b> {t.text}</p></li>
            ))}
          </ol>
          <p className="wb-foot"><span>{MI_ID} · major incident</span><span>Evidence is typed: verified fact or Illuminaite hypothesis.</span></p>
        </section>
      </div>

      <AssistDrawer
        open={panel}
        onOpenChange={setPanel}
        context={`Working on ${MI_ID}`}
        intro={stage === 'analysing'
          ? <><p>I’m investigating <b>{MI_ID}</b>: reading the 12 sign-in logs, the 07:40 policy change and the device certificates.</p><p>I’ll show facts and my hypotheses separately.</p></>
          : <><p>{s.runDone ? <>The fix worked, so the cause of <b>{MI_ID}</b> is confirmed.</> : <>First pass on <b>{MI_ID}</b> is done. The 07:40 policy change is the best lead ({confidence}%), but it isn’t confirmed.</>}</p><p>Ask me anything about the incident. Nothing runs until you approve it.</p></>}
        prompts={prompts}
        summary={stage === 'analysing' ? undefined : <>
          <p><span className="wb-type" data-type="verified">Verified</span>{counts.verified} facts · 5 sources</p>
          <p><span className="wb-type" data-type="hypothesis">Hypothesis</span>{counts.hypothesis} open · best at {confidence}%</p>
          <button type="button" className="wb-link" onClick={() => toEvidence()}>Jump to evidence <Glyph.chevronRight /></button>
        </>}
        messages={msgs}
        thinking={thinking}
        onAsk={onAsk}
      />

      {confirming && <ConfirmFix fix={fix} onCancel={() => setConfirming(false)} onConfirm={approve} />}
      {toast && <div className="wb-toast" role="status"><Glyph.check />{toast}</div>}
    </div>
  );
}

function LinkedTable({ linkOf, onOpen }: { linkOf: (id: string) => LinkStatus; onOpen?: (id: string) => void }) {
  return (
    <div className="wb-table-wrap">
      <table className="wb-table mi-table">
        <thead><tr><th scope="col">Request</th><th scope="col">Employee</th><th scope="col">Team</th><th scope="col">Reported</th><th scope="col">What they see</th><th scope="col">Request status</th></tr></thead>
        <tbody>
          {LINKED.map((r) => {
            const st = linkOf(r.id);
            return (
              <tr key={r.id} data-related>
                <td className="wb-mono">{onOpen && r.id === 'R-2041' ? <button type="button" className="wb-link wb-inline" onClick={() => onOpen(r.id)}>{r.id}</button> : r.id}</td>
                <td>{r.who}{r.id === 'R-2041' && <span className="wb-tag">Your case</span>}</td>
                <td>{r.team}</td>
                <td className="wb-mono">{r.at}</td>
                <td>{r.symptom}</td>
                <td><span className="mi-st" data-s={st}>{LINK_LABEL[st]}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EvDetail({ e }: { e: MiEvidence }) {
  if (e.detail === 'policy') return <><div className="wb-det-bar"><span className="wb-muted">remote-access v13 → v14 · 07:40 · N. Patel · Change 4471</span></div><pre className="wb-diff" aria-label="Policy differences">{POLICY_DIFF.map((l, i) => <span key={i} data-k={l.k === '+' ? 'add' : l.k === '-' ? 'del' : undefined}><i aria-hidden>{l.k}</i>{l.text}{'\n'}</span>)}</pre></>;
  if (e.detail === 'trace') return <><div className="wb-det-bar"><span className="wb-muted">Sample: gateway LON-2 · aisha.khan · 09:44. The other 11 match.</span></div><ol className="wb-log">{TRACE.map((l, i) => <li key={i} data-level={l.level}><time>{l.t}</time><span className="wb-log-k">{l.k}</span><code>{l.text}</code></li>)}</ol></>;
  if (e.detail === 'reason') return <ul className="wb-why-list">{CAUSE_REASONS.map((r) => <li key={r}>{r}</li>)}</ul>;
  return <p className="wb-det-p">{e.detail}</p>;
}

function Facts({ items }: { items: [string, string][] }) {
  return <dl className="wb-facts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
function Tags({ t }: { t: 'verified' | 'hypothesis' }) {
  return <p className="mi-ai-tag"><span className="wb-type" data-type={t}>{t === 'verified' ? 'Fact' : 'Hypothesis'}</span></p>;
}
function Src({ children }: { children: ReactNode }) { return <p className="mi-src">Sources: {children}</p>; }
function Act({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <button type="button" className="wb-ai-act" onClick={onClick}>{children} <Glyph.chevronRight /></button>;
}

function ConfirmFix({ fix, onCancel, onConfirm }: { fix: MiFix; onCancel: () => void; onConfirm: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ok.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onCancel]);
  return (
    <div className="wb-modal-back" onClick={onCancel}>
      <div className="wb-modal" role="dialog" aria-modal="true" aria-labelledby="mi-m-h" onClick={(e) => e.stopPropagation()}>
        <p className="wb-eyebrow">Approve fix</p>
        <h2 id="mi-m-h">{fix.title}</h2>
        <p className="wb-muted">{fix.why}</p>
        <dl className="wb-kv">{fix.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="wb-row-end">
          <button type="button" className="ah-secondary" onClick={onCancel}>Cancel</button>
          <button ref={ok} type="button" className="ah-primary" onClick={onConfirm}>Approve and run</button>
        </div>
      </div>
    </div>
  );
}

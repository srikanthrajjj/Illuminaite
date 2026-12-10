import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { ThinkingIndicator } from '@illuminaite/ai';
import { AssistDrawer, AssistSparkle, type AssistMsg } from './AssistDrawer';
import { Glyph } from './icons';
import { AffectedPath, CiCard, cmdbAnswer } from './Cmdb';
import type { Req } from './requests';
import type { Update } from './employee-data';
import { POLICY_DIFF, TRACE } from './workbench-data';
import {
  BASE_TIMELINE, CAUSE_REASONS, CHECKS, ESCALATE_AT, GROUPING, IT_MANAGER, MAX_LINKED, MI_ID, PEOPLE, PILOT, REJECT_REASONS, SERVICES, START_LINKED,
  breakdown, fixFor, miEvidence, type LinkStatus, type LinkedReq, type MiEvidence, type MiFix, type TimelineItem,
} from './mi-data';
import './workbench.css';
import './mi.css';

/*
 * Major incident MI-0042 at scale (about 200 people). Illuminaite groups matching VPN requests,
 * Rahul confirms, and it auto-escalates to P1 above 100 affected. New matching requests link
 * themselves; employees who ask about VPN get the known-issue answer instead of a new ticket.
 * Rahul approves one fix, which rolls out to a pilot group first, then everyone (with pause).
 * One broadcast reaches everyone affected; "Resolve all linked" closes them in bulk and each
 * person can reopen their own. Aisha's R-2041 is one of the 200. Simulated data.
 */

export type Phase = 'idle' | 'pilot' | 'pilot-done' | 'all' | 'done';
export interface Broadcast { at: string; text: string; to: number }
export interface MiState {
  declared: boolean;
  dismissed: boolean;
  escalated: boolean;
  analysed: boolean;
  analyseStep: number;
  checkStep: number;
  checked: boolean;
  checkedAt: string;
  fix: 'policy' | 'certs';
  rejectReason: string | null;
  phase: Phase;
  pilotDone: number;
  done: number;
  paused: boolean;
  resolved: boolean;
  resolvedAt: number;
  reopened: string[];
  count: number;
  deflected: number;
  tick: number;
  broadcasts: Broadcast[];
  timeline: TimelineItem[];
  clock: number;
}

export const MI_INITIAL: MiState = {
  declared: false, dismissed: false, escalated: false, analysed: false, analyseStep: -1, checkStep: -1, checked: false, checkedAt: '',
  fix: 'policy', rejectReason: null, phase: 'idle', pilotDone: 0, done: 0, paused: false, resolved: false, resolvedAt: 0, reopened: [],
  count: START_LINKED, deflected: 0, tick: 0, broadcasts: [], timeline: [], clock: 10 * 60 + 30,
};

export const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Append a timeline entry on the story clock (one minute per event). */
const note = (s: MiState, who: string, text: string, tone?: TimelineItem['tone']): MiState => ({ ...s, clock: s.clock + 1, timeline: [...s.timeline, { at: fmt(s.clock), who, text, tone }] });

export type MiStage = 'candidate' | 'analysing' | 'decide' | 'rolling' | 'verify' | 'resolved';
export const miStage = (s: MiState): MiStage =>
  !s.declared ? 'candidate' : !s.analysed ? 'analysing' : s.resolved ? 'resolved' : s.phase === 'done' ? 'verify' : s.phase !== 'idle' ? 'rolling' : 'decide';
export const miStatus = (s: MiState) =>
  ({ candidate: 'Possible major incident', analysing: 'Investigating', decide: 'Investigating', rolling: 'Mitigating', verify: 'Monitoring', resolved: 'Resolved' })[miStage(s)];
/** True while employees should get the known-issue answer instead of a new ticket. */
export const miKnown = (s: MiState) => s.declared && !s.dismissed && !s.resolved;

const REOPEN = ['R-2112', 'R-2160', 'R-2079'];
const reopenName = (id: string) => PEOPLE.find((p) => p.id === id)?.who ?? id;

/** Background clock for the incident: auto-linking, rollout waves and reopen events. Lives in AskHome so it runs on any page. */
export function useMiTicker(s: MiState, set: Dispatch<SetStateAction<MiState>>) {
  const growing = !s.dismissed && !s.resolved && s.count < MAX_LINKED && (s.phase === 'idle' || s.phase === 'pilot' || s.phase === 'pilot-done');
  const rolling = !s.paused && (s.phase === 'pilot' || s.phase === 'all');
  const reopening = s.resolved && s.reopened.length < REOPEN.length;
  const active = growing || rolling || reopening;
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => set((x) => {
      let y: MiState = { ...x, tick: x.tick + 1 };
      if (!y.dismissed && !y.resolved && y.count < MAX_LINKED && (y.phase === 'idle' || y.phase === 'pilot' || y.phase === 'pilot-done') && y.tick % 6 === 0) {
        y.count += 1;
        if (y.declared && y.tick % 4 === 0) y.deflected += 1;
      }
      if (!y.paused && y.phase === 'pilot') {
        y.pilotDone = Math.min(PILOT, y.pilotDone + 2);
        if (y.pilotDone >= PILOT) y = note({ ...y, phase: 'pilot-done' }, 'Illuminaite', `Pilot done: ${PILOT} of ${PILOT} IT laptops sign in. No errors. Waiting for you to continue`, 'ok');
      } else if (!y.paused && y.phase === 'all') {
        y.done = Math.min(y.count, y.done + 9);
        if (y.done >= y.count) y = note({ ...y, phase: 'done' }, 'Illuminaite', `Rollout done. ${y.count} sessions released and test sign-ins pass. Cause confirmed`, 'ok');
      }
      if (y.resolved && y.reopened.length < REOPEN.length && y.tick - y.resolvedAt === 10 * (y.reopened.length + 1)) {
        const id = REOPEN[y.reopened.length]!;
        y = note({ ...y, reopened: [...y.reopened, id] }, reopenName(id), `Reopened ${id}: still can’t reach the file share. Illuminaite is checking it on its own, outside ${MI_ID}`, 'warn');
      }
      return y;
    }), 400);
    return () => window.clearInterval(t);
  }, [active, set]);
}

/** Status of one person's request, derived from the incident state. */
export const linkOf = (s: MiState, id: string, aisha?: Req): LinkStatus => {
  if (id === 'R-2041' && aisha?.statusText === 'Reopened') return 'reopened';
  if (s.resolved) return s.reopened.includes(id) ? 'reopened' : 'resolved';
  return s.declared ? 'linked' : 'open';
};
const LINK_LABEL: Record<LinkStatus, string> = { open: 'Open', linked: 'Linked', resolved: 'Resolved', reopened: 'Reopened' };

const draftFor = (s: MiState, stage: MiStage) => stage === 'rolling' || stage === 'verify'
  ? `Update on the VPN problem: we’ve found the cause and a fix is rolling out now. Most people will be able to connect again within 15 minutes. You don’t need to restart or raise a new request. Next update by ${fmt(s.clock + 30)}.`
  : `We know the VPN isn’t working for some laptops since 07:40, and we’re working on a fix. You don’t need to raise a new request; your existing one is linked. Next update by ${fmt(s.clock + 30)}.`;

export interface MajorIncidentProps {
  state: MiState;
  setState: Dispatch<SetStateAction<MiState>>;
  aisha: Req;
  onPatchAisha: (p: Partial<Req>) => void;
  onUpdate: (u: Update) => void;
  onBack: () => void;
  onOpenCase: () => void;
  onViewAsEmployee: () => void;
  onExplore?: (ci?: string) => void;
}

export function MajorIncident({ state: s, setState, aisha, onPatchAisha, onUpdate, onBack, onOpenCase, onViewAsEmployee, onExplore }: MajorIncidentProps) {
  const [ci, setCi] = useState<string | null>(null);
  const [hl, setHl] = useState<string[]>([]);
  const stage = miStage(s);
  const n = s.count;
  const fix = fixFor(s.fix, n);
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
  const [draft, setDraft] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const msgId = useRef(1);
  const linkedRef = useRef<HTMLElement>(null);
  const evRef = useRef<HTMLElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Timers update the lifted state, so a running step finishes even if Rahul leaves the page.
  const later = (ms: number, fn: () => void) => window.setTimeout(fn, reduce ? Math.min(ms, 200) : ms);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(t); }, [toast]);

  const people = PEOPLE.slice(0, n);
  const teams = breakdown(people, 'team');
  const teamLine = `${teams.slice(0, 3).map(([t]) => t).join(', ')} and ${teams.length - 3} more teams`;
  const resolvedCount = s.resolved ? n - s.reopened.length - (aisha.statusText === 'Reopened' ? 1 : 0) : 0;
  const causeType = s.phase === 'done' || s.resolved ? 'verified' : 'hypothesis';
  const confidence = s.checked ? 94 : 82;
  const evidence = miEvidence(n).filter((e) => !e.afterCheck || s.checked).map((e) => ({ ...e, type: e.id === 'cause' ? causeType : e.type, at: e.afterCheck ? s.checkedAt : e.at, confidence: e.id === 'cause' ? confidence : e.confidence }) as MiEvidence);
  const counts = { verified: evidence.filter((e) => e.type === 'verified').length, hypothesis: evidence.filter((e) => e.type === 'hypothesis').length };
  const rows = evidence.filter((e) => filter === 'all' || e.type === filter);
  const elapsed = (() => { const m = s.clock - (7 * 60 + 40); return `${Math.floor(m / 60)}h ${m % 60}m`; })();
  const analyse = [`Reading ${n} sign-in logs`, 'Comparing policy v13 and v14', 'Checking device certificates'];
  const live = n - START_LINKED;

  /* ---------- Actions ---------- */
  const declare = () => {
    setState((x) => {
      let y = note({ ...x, declared: true, analyseStep: 0 }, 'Rahul Sharma', `Confirmed ${MI_ID} as a major incident. Linked ${x.count} requests`);
      if (x.count > ESCALATE_AT) y = note({ ...y, escalated: true }, 'Illuminaite', `Auto-escalated to P1: more than ${ESCALATE_AT} people affected. Notified ${IT_MANAGER}`, 'bad');
      return y;
    });
    setPanel(true);
    analyse.forEach((_, i) => later(900 * (i + 1), () => setState((x) => ({ ...x, analyseStep: i + 1 }))));
    later(900 * analyse.length + 300, () => setState((x) => note({ ...x, analysed: true }, 'Illuminaite', 'Investigation done. Likely cause: gateway policy v14 (82%). Recommended a fix')));
  };
  const dismiss = () => { setState((x) => ({ ...x, dismissed: true })); onBack(); };

  const investigate = () => {
    if (s.checkStep >= 0) return;
    setState((x) => ({ ...x, checkStep: 0 }));
    CHECKS.forEach((_, i) => later(1000 * (i + 1), () => setState((x) => ({ ...x, checkStep: i + 1 }))));
    later(1000 * CHECKS.length + 300, () => {
      setState((x) => note({ ...x, checked: true, checkedAt: fmt(x.clock) }, 'Illuminaite', 'Further check: a CA 1 test laptop outside the affected teams fails the same way; CA 2 laptops pass. Confidence 82% → 94%'));
      push(<><Tags t="verified" /><p>The test confirms the pattern: a Device CA 1 laptop outside the affected teams is quarantined the same way, and 40 of 40 Device CA 2 sign-ins pass.</p><Tags t="hypothesis" /><p>I now rate the policy change as the cause at <b>94%</b>. It’s confirmed only once a fix works.</p><Src>BW-LT-TEST-07 sign-in log, gateway logs LON-1 and LON-2</Src></>);
      setToast('Further investigation done. 2 new verified facts.');
    });
  };

  const approve = () => {
    setConfirming(false); setPreview(false);
    setState((x) => note({ ...x, phase: 'pilot', pilotDone: 0, done: 0, paused: false }, 'Rahul Sharma', `Approved: ${fix.title.toLowerCase()}. Started the pilot (${PILOT} laptops)`));
  };
  const continueAll = () => setState((x) => note({ ...x, phase: 'all', paused: false }, 'Rahul Sharma', `Pilot looked good. Continued the rollout to all ${x.count} people`));
  const togglePause = () => setState((x) => note({ ...x, paused: !x.paused }, 'Rahul Sharma', x.paused ? 'Resumed the rollout' : 'Paused the rollout', x.paused ? undefined : 'warn'));

  const reject = () => {
    const r = [reason, reasonText.trim()].filter(Boolean).join('. ');
    setRejecting(false); setReason(null); setReasonText('');
    setState((x) => note({ ...x, fix: 'certs', rejectReason: r || 'No reason given' }, 'Rahul Sharma', `Rejected restoring Device CA 1 trust: ${r || 'no reason given'}`, 'warn'));
    push(<><p>Understood. I won’t change the gateway policy.</p><p>The alternative is to re-issue Device CA 2 certificates to the {n} affected laptops, pilot first. It fixes these people without touching the policy, but the other {412 - n} CA 1 laptops stay at risk until their rollout.</p></>);
  };
  const reconsider = () => setState((x) => ({ ...x, fix: 'policy', rejectReason: null }));

  /* One message to everyone affected: their request, their Updates, and the home banner. */
  const sendBroadcast = (text: string) => {
    const at = fmt(s.clock);
    setState((x) => note({ ...x, broadcasts: [{ at, text, to: x.count }, ...x.broadcasts] }, 'Rahul Sharma', `Sent an update to ${x.count} people`));
    onUpdate({ id: `mi-${Date.now()}`, kind: 'notice', title: `${MI_ID} · VPN known issue`, body: text, at, group: 'Today', unread: true, requestId: 'R-2041' });
    onPatchAisha({
      statusText: 'Known issue, being fixed', latest: text, latestAt: 'Just now',
      conversation: [...aisha.conversation, { from: 'team', who: 'Rahul, Network support', text, at }],
    });
    setDraft(null);
    setToast(`Update sent to ${n} people.`);
  };

  const plain = [
    `Good news: the VPN problem affecting you and ${n - 1} colleagues this morning is fixed.`,
    fix.id === 'policy' ? 'A security update at 07:40 didn’t accept the certificate on some older laptops. We’ve adjusted it, so you don’t need to restart or change anything.' : 'We installed a new security certificate on your laptop remotely. You don’t need to restart or change anything.',
    'We’ve closed your request. If it still doesn’t work, reopen it and we’ll look at your laptop on its own.',
  ];

  const resolveAll = () => {
    const at = fmt(s.clock);
    const text = plain.join(' ');
    onPatchAisha({
      status: 'completed', statusText: 'Resolved',
      latest: `Fixed as part of ${MI_ID}. Reopen it if it still doesn’t work.`, latestAt: 'Just now',
      conversation: [...aisha.conversation, { from: 'team', who: 'Rahul, Network support', text, at }],
      progress: aisha.progress.map((st) => ({ ...st, state: 'done' })),
      findings: [...aisha.findings.filter((f) => f !== 'Root cause not yet confirmed' && !f.startsWith('Cause:')), 'Cause: this morning’s VPN security update didn’t accept older laptop certificates'],
      actions: [...aisha.actions, { actor: 'team', who: 'Rahul Sharma', text: `Resolved as part of major incident ${MI_ID}`, at }],
      handoff: aisha.handoff ? { ...aisha.handoff, caveat: 'Cause found: this morning’s VPN security update didn’t accept older laptop certificates. Fixed for everyone affected.' } : aisha.handoff,
      next: { text: 'Nothing else to do. If the VPN still fails for you, reopen this request.', cta: { kind: 'reopen', label: 'Still not working? Reopen' } },
    });
    onUpdate({ id: `mi-done-${Date.now()}`, kind: 'request', title: 'R-2041 · VPN fixed', body: text, at, group: 'Today', unread: true, requestId: 'R-2041' });
    setState((x) => note({ ...x, resolved: true, resolvedAt: x.tick, broadcasts: [{ at, text, to: x.count }, ...x.broadcasts] }, 'Rahul Sharma', `Resolved ${MI_ID} and closed all ${x.count} linked requests. Each employee can reopen their own`, 'ok'));
    setToast(`Resolved. ${n} requests closed and everyone notified.`);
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
    who: () => (<><Tags t="verified" /><p><b>{n} employees</b> have linked requests, most in {teamLine}. Over VPN they can’t reach the intranet or file shares. {s.deflected > 0 && <>Another <b>{s.deflected}</b> asked Illuminaite and got the known-issue answer, without a new request.</>}</p><Tags t="hypothesis" /><p>Up to <b>{412 - n} more</b> laptops still on Device CA 1 could fail at their next sign-in (70%).</p><Src>Request history, device management</Src><Act onClick={toLinked}>Show who is affected</Act></>),
    split: () => (<><Tags t="verified" /><ul className="mi-ai-list">{evidence.filter((e) => e.type === 'verified').map((e) => <li key={e.id}>{e.signal}</li>)}</ul><Tags t="hypothesis" /><ul className="mi-ai-list">{evidence.filter((e) => e.type === 'hypothesis').map((e) => <li key={e.id}>{e.signal}{e.confidence ? ` (${e.confidence}%)` : ''}</li>)}</ul><Src>{counts.verified} facts from 5 sources</Src></>),
    change: () => (<><Tags t="verified" /><p>Policy v14 went live at 07:40 (Change 4471, N. Patel). Two lines matter: Device CA 1 is no longer trusted, and posture failures now quarantine instead of warn. It applies to all 1,240 remote staff.</p><Src>Change log</Src><Act onClick={() => toEvidence('policy')}>Open the diff</Act></>),
    approve: () => (<><p>{fix.title}. It runs in two stages: {fix.pilot.toLowerCase()}, then {fix.all.toLowerCase()}. You can pause at any point.</p><p>Undo: {fix.undo}</p><Tags t="hypothesis" /><p>I expect everyone to recover, because the cause is rated {confidence}%.{!s.checked ? ' If you want more certainty first, I can test a CA 1 laptop outside the affected teams.' : ''}</p>{!s.checked && s.checkStep < 0 && <Act onClick={investigate}>Investigate further</Act>}</>),
    unaffected: () => (<><Tags t="verified" /><p>Device CA 2 laptops aren’t affected: {s.checked ? '40 of 40 sampled sign-ins pass' : `none of the ${n} failures are on CA 2`}. 4 other VPN reports today have different causes (wrong password, hotel Wi-Fi, old client, expired account) and aren’t linked.</p><Src>Gateway logs, request history</Src></>),
    cause: () => (<><Tags t={causeType} /><p>{causeType === 'verified' ? 'Confirmed: the fix worked, so policy v14 was the cause.' : `Policy v14 is the likely cause (${confidence}%).`}</p><ul className="mi-ai-list">{CAUSE_REASONS.map((r) => <li key={r}>{r}</li>)}</ul><Src>Gateway logs, change log</Src></>),
  };
  const prompts = [
    { label: 'Who is affected?', run: () => reply('Who is affected?', answers.who, 'Counting affected people') },
    { label: 'What’s confirmed and what’s a guess?', run: () => reply('What’s confirmed and what’s a guess?', answers.split) },
    { label: 'Show the 07:40 change', run: () => reply('Show the 07:40 change', answers.change, 'Reading the change log') },
    { label: 'What happens if I approve?', run: () => reply('What happens if I approve?', answers.approve, 'Reading the plan') },
  ];
  const pickCi = (id: string) => { setCi(id); setPanel(true); };
  const onAsk = (q: string) => {
    const cm = cmdbAnswer(q, ci ?? 'gw-lon2', pickCi);
    if (cm) { setHl(cm.highlight); reply(q, () => cm.body, 'Reading the sample CMDB'); return; }
    const a = /not affected|unaffected|ca ?2|outside|everyone/i.test(q) ? answers.unaffected
      : /who|affect|users|people|how many|team/i.test(q) ? answers.who
      : /confirm|fact|guess|sure|hypothes|evidence/i.test(q) ? answers.split
      : /change|policy|diff|07:40|v14/i.test(q) ? answers.change
      : /approve|happen|risk|undo|roll ?back|fix/i.test(q) ? answers.approve
      : /why|cause|reason/i.test(q) ? answers.cause : null;
    reply(q, a ?? (() => <p>In this demo I can tell you who is affected, what’s confirmed versus a guess, the 07:40 change, the cause, who isn’t affected, or what approving does.</p>));
  };

  const peopleSection = (
    <section className="wb-sec" ref={linkedRef} aria-labelledby="mi-req-h">
      <div className="wb-sec-head">
        <h2 id="mi-req-h" className="wb-eyebrow">Who is affected</h2>
        <span className="wb-muted">{n} linked requests · each employee keeps their own request</span>
      </div>
      <People people={people} status={(id) => linkOf(s, id, aisha)} onOpen={(id) => id === 'R-2041' && onOpenCase()} />
    </section>
  );

  /* ---------- Candidate: Illuminaite's grouping, before Rahul confirms ---------- */
  if (stage === 'candidate') {
    return (
      <div className="wb mi">
        <div className="wb-canvas">
          <header className="wb-head">
            <p className="wb-crumb"><button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button><Glyph.chevronRight className="wb-crumb-sep" />Possible major incident</p>
            <h1 className="wb-title">{n} VPN requests look related</h1>
            <div className="wb-sub"><span className="mi-state" data-s="candidate">Not yet a major incident</span><span>Grouped by Illuminaite at 10:26</span><span>{teamLine}</span></div>
          </header>
          <section className="wb-brief" aria-labelledby="mi-g-h">
            <div className="wb-brief-top"><AssistSparkle className="wb-brief-mark" /><h2 id="mi-g-h" className="wb-section-h">Why Illuminaite grouped them</h2></div>
            <p className="wb-brief-text">{n} employees reported VPN problems since 08:58, and their requests share one pattern. If you confirm, they’re linked to a new major incident, <b>{MI_ID}</b>, and new matching requests link automatically. Above {ESCALATE_AT} people it becomes P1 and {IT_MANAGER.split(',')[0]} is told.</p>
            <dl className="mi-why">{GROUPING.map((g) => <div key={g.label}><dt>{g.label}</dt><dd>{g.value}</dd></div>)}</dl>
            <div className="wb-rec-actions">
              <button type="button" className="ah-primary" onClick={declare}>Confirm as major incident</button>
              <button type="button" className="ah-secondary" onClick={dismiss}>Not one incident</button>
              <span className="wb-muted">Nothing changes for employees until you confirm.</span>
            </div>
          </section>
          {peopleSection}
        </div>
      </div>
    );
  }

  /* ---------- Major incident ---------- */
  const rolling = stage === 'rolling';
  const atRiskNone = (s.phase === 'done' || s.resolved) && s.fix === 'policy';
  const bcText = draft ?? draftFor(s, stage);
  return (
    <div className="wb mi">
      <div className="wb-canvas">
        <header className="wb-head">
          <p className="wb-crumb"><button type="button" className="wb-back" onClick={onBack}><Glyph.arrowUp className="wb-back-ico" />Home</button><Glyph.chevronRight className="wb-crumb-sep" />Major incidents<Glyph.chevronRight className="wb-crumb-sep" />{MI_ID}</p>
          <h1 className="wb-title">VPN sign-ins failing after gateway policy change</h1>
          <div className="wb-sub">
            <span className="wb-prio">{s.escalated ? 'P1 major incident' : 'P2 major incident'}</span>
            <span className="mi-state" data-s={stage}>{miStatus(s)}</span>
            <span>Started 07:40 · {stage === 'resolved' ? `resolved after ${elapsed}` : `ongoing for ${elapsed}`}</span>
            <span>Incident lead Rahul Sharma</span>
          </div>
        </header>

        {s.escalated && !s.resolved && (
          <p className="mi-escalate" role="status"><span className="mi-escalate-mark" aria-hidden /><span><b>Auto-escalated to P1.</b> More than {ESCALATE_AT} people are affected, so Illuminaite raised the priority and notified {IT_MANAGER}.</span></p>
        )}

        <dl className="mi-impact" aria-label="Impact">
          <div><dt>Employees affected</dt><dd><span className="mi-big">{n}</span>{!s.resolved && s.phase !== 'all' && s.phase !== 'done' && n < MAX_LINKED
            ? <span className="mi-live"><span className="mi-live-mark" aria-hidden />Live · +{live} since 10:26</span>
            : <span>{live > 0 ? `+${live} linked automatically` : 'linked requests'}</span>}</dd></div>
          <div><dt>Answered without a ticket</dt><dd><span className="mi-big">{s.deflected}</span><span>got the known-issue answer</span></dd></div>
          <div><dt>Teams</dt><dd><span className="mi-big">{teams.length}</span><span>{teams.slice(0, 2).map(([t]) => t).join(', ')} most</span></dd></div>
          <div><dt>Services</dt><dd>{SERVICES}</dd></div>
          {atRiskNone
            ? <div><dt>At risk</dt><dd>None now<span>{412 - n} CA 1 laptops covered until 31 Jan</span></dd></div>
            : <div><dt>At risk</dt><dd>{412 - n} laptops<span><span className="wb-type" data-type="hypothesis">Hypothesis</span> still on Device CA 1</span></dd></div>}
        </dl>

        {/* Summary */}
        <section className="wb-brief" aria-labelledby="mi-sum-h">
          <div className="wb-brief-top">
            <AssistSparkle className="wb-brief-mark" />
            <h2 id="mi-sum-h" className="wb-section-h">Summary</h2>
            {stage !== 'analysing' && <span className="wb-conf">{causeType === 'verified' ? 'Cause confirmed by the fix' : `Likely cause, ${confidence}% confidence`}</span>}
            {stage !== 'analysing' && <button type="button" className="wb-link wb-why" aria-expanded={why} onClick={() => setWhy((w) => !w)}>Why this?</button>}
          </div>
          {stage === 'analysing' ? (
            <div className="mi-analyse" aria-live="polite">
              <ThinkingIndicator words={[analyse[Math.min(s.analyseStep, analyse.length - 1)] ?? 'Starting']} />
              <ol>{analyse.map((a, i) => <li key={a} data-done={i < s.analyseStep || undefined}>{a}</li>)}</ol>
            </div>
          ) : (
            <>
              <p className="wb-brief-text">
                Since 07:40, remote staff on older laptops can’t reach internal services over VPN. Passwords, MFA and the network are fine; the gateway quarantines their sessions at the certificate check.{' '}
                {causeType === 'verified' ? <>The fix worked, so gateway policy v14 <b>is confirmed</b> as the cause.</> : <>Illuminaite rates gateway policy v14 as the likely cause. It is <b>not confirmed</b> until a fix works.</>}
              </p>
              {why && <ul className="wb-why-list">{CAUSE_REASONS.map((r) => <li key={r}>{r}</li>)}</ul>}
              <div className="wb-brief-foot">
                <span className="wb-unknown"><span aria-hidden className="wb-ring" />{s.checked ? 'Checked: CA 1 laptops outside the affected teams fail the same way.' : 'Unknown: whether CA 1 laptops outside the affected teams fail the same way.'}</span>
                <span className="wb-muted">Updated {s.timeline.at(-1)?.at ?? '10:28'} · Illuminaite</span>
              </div>
            </>
          )}
        </section>

        {/* Recommendation, rollout, resolve */}
        {stage !== 'analysing' && (
          <section className="wb-rec" aria-labelledby="mi-rec-h">
            <div className="wb-rec-top">
              <span className="wb-section-h">{stage === 'resolved' ? 'Resolved' : stage === 'verify' ? 'Fixed and verified' : rolling ? 'Rolling out' : 'Recommended next step'}</span>
              <span className="wb-muted">{stage === 'resolved' ? `${resolvedCount} of ${n} requests closed` : stage === 'verify' ? 'Ready to resolve' : rolling ? (s.paused ? 'Paused' : s.phase === 'pilot-done' ? 'Pilot passed, waiting for you' : 'Running') : 'Needs your approval'}</span>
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
                <p className="wb-rec-note">Nothing changes on the gateway or any laptop until you approve. It runs on a pilot group first, and every step is written to the audit log.</p>
              </>
            )}

            {rolling && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">{fix.title}</h2>
                <ol className="mi-waves" aria-live="polite">
                  <Wave label={fix.pilot} done={s.pilotDone} total={PILOT} state={s.phase === 'pilot' ? (s.paused ? 'paused' : 'running') : 'done'} note={s.phase === 'pilot' ? 'Checking each laptop signs in before moving on' : `${PILOT} of ${PILOT} sign in, no errors`} />
                  <Wave label={`Everyone affected: ${n} laptops`} done={s.done} total={n} state={s.phase === 'all' ? (s.paused ? 'paused' : 'running') : 'queued'} note={s.phase === 'all' ? 'Releasing quarantined sessions as each laptop updates' : 'Starts when you continue'} />
                </ol>
                <div className="wb-rec-actions">
                  {s.phase === 'pilot-done' && <button type="button" className="ah-primary" onClick={continueAll}>Continue to everyone</button>}
                  {s.phase !== 'pilot-done' && <button type="button" className="ah-secondary" onClick={togglePause}>{s.paused ? 'Resume' : 'Pause'}</button>}
                  <span className="wb-muted">Undo: {fix.undo}</span>
                </div>
              </>
            )}

            {stage === 'verify' && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">Resolve all {n} linked requests</h2>
                <p className="wb-rec-why">Test sign-ins pass and all {n} sessions are out of quarantine. Resolving closes every linked request and sends this message to each person. Anyone it didn’t fix can reopen their own request, and Illuminaite checks it separately.</p>
                <div className="wb-preview" aria-label="What employees will see">{plain.map((l) => <p key={l}>{l}</p>)}</div>
                <div className="wb-rec-actions">
                  <button type="button" className="ah-primary" onClick={resolveAll}><Glyph.send />Resolve all linked</button>
                </div>
              </>
            )}

            {stage === 'resolved' && (
              <>
                <h2 id="mi-rec-h" className="wb-rec-title">{MI_ID} is resolved. {resolvedCount} of {n} requests closed.</h2>
                <p className="wb-rec-why">
                  {s.reopened.length + (aisha.statusText === 'Reopened' ? 1 : 0) > 0 ? `${s.reopened.length + (aisha.statusText === 'Reopened' ? 1 : 0)} reopened; Illuminaite is checking those laptops one by one. ` : 'No one has reopened a request yet. '}
                  {aisha.statusText === 'Reopened' ? 'Aisha reopened R-2041.' : 'Aisha’s R-2041 is closed.'}{s.fix === 'policy' ? ' Device CA 1 is trusted until 31 Jan; remove it when the CA 2 rollout is done.' : ''}
                </p>
                <div className="wb-rec-actions">
                  <button type="button" className="ah-secondary" onClick={onViewAsEmployee}>See Aisha’s view <Glyph.chevronRight /></button>
                  <button type="button" className="wb-link" onClick={toLinked}>Who is affected</button>
                </div>
              </>
            )}
          </section>
        )}

        {/* One update to everyone affected */}
        {stage !== 'analysing' && (
          <section className="wb-sec mi-bcs" aria-labelledby="mi-bc-h">
            <div className="wb-sec-head">
              <h2 id="mi-bc-h" className="wb-eyebrow">Updates to people affected</h2>
              {!s.resolved && !composing && <button type="button" className="ah-secondary wb-sm" onClick={() => setComposing(true)}>Write update</button>}
            </div>
            {composing && !s.resolved && (
              <div className="mi-bc">
                <label className="ah-sr" htmlFor="mi-bc-text">Message</label>
                <textarea id="mi-bc-text" rows={3} value={bcText} onChange={(e) => setDraft(e.target.value)} autoFocus />
                <div className="mi-bc-foot">
                  <span className="wb-muted">Drafted by Illuminaite. Shows in each person’s request and on their home.</span>
                  <span className="mi-bc-btns">
                    <button type="button" className="wb-link" onClick={() => { setComposing(false); setDraft(null); }}>Cancel</button>
                    <button type="button" className="ah-primary" disabled={!bcText.trim()} onClick={() => { sendBroadcast(bcText.trim()); setComposing(false); }}>Send to {n} people</button>
                  </span>
                </div>
              </div>
            )}
            {!composing && (
              <div className="mi-last-panel">
                {s.broadcasts.length > 0
                  ? <><p className="mi-last-meta">Last sent {s.broadcasts[0]!.at} to {s.broadcasts[0]!.to} people{s.broadcasts.length > 1 ? ` · ${s.broadcasts.length - 1} earlier` : ''}</p><p className="mi-last-text">{s.broadcasts[0]!.text}</p></>
                  : <><p className="mi-last-meta">Nothing sent yet</p><p className="mi-last-text mi-last-none">People affected haven’t heard from IT about this incident. Illuminaite has a draft ready.</p></>}
              </div>
            )}
          </section>
        )}

        <AffectedPath onPick={pickCi} highlight={hl} selected={ci} onExplore={onExplore ? () => onExplore(ci ?? 'gw-lon2') : undefined} />

        {peopleSection}

        {/* Evidence */}
        {stage !== 'analysing' && (
          <section className="wb-sec" ref={evRef} aria-labelledby="mi-ev-h">
            <div className="wb-sec-head">
              <h2 id="mi-ev-h" className="wb-eyebrow">Evidence</h2>
              <div className="wb-filters" role="tablist" aria-label="Filter evidence">
                {([['all', 'All', evidence.length], ['verified', 'Verified', counts.verified], ['hypothesis', 'Hypotheses', counts.hypothesis]] as const).map(([id, label, c]) => (
                  <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>{label} <span>{c}</span></button>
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
                      <span role="cell" className="wb-ev-sig">{e.signal}{e.id === 'cause' && causeType === 'verified' && <em className="wb-ev-upd">confirmed by fix</em>}{e.afterCheck && <em className="wb-ev-upd">new</em>}</span>
                      <span role="cell"><span className="wb-type" data-type={e.type}>{e.type === 'verified' ? 'Verified' : 'Hypothesis'}</span></span>
                      <span role="cell" className="wb-ev-src">{e.source}{e.type === 'hypothesis' && e.confidence ? ` · ${e.confidence}%` : ''}</span>
                      <span role="cell" className="wb-mono">{e.at}</span>
                      <Glyph.chevronDown className="wb-ev-chev" />
                    </button>
                    {isOpen && <div className="wb-ev-detail"><EvDetail e={e} n={n} /></div>}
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
          ? <><p>I’m investigating <b>{MI_ID}</b>: reading {n} sign-in logs, the 07:40 policy change and the device certificates.</p><p>I’ll show facts and my hypotheses separately.</p></>
          : <><p>{causeType === 'verified' ? <>The fix worked, so the cause of <b>{MI_ID}</b> is confirmed.</> : <>First pass on <b>{MI_ID}</b> is done. The 07:40 policy change is the best lead ({confidence}%), but it isn’t confirmed.</>}</p><p>Ask me anything about the incident. Nothing runs until you approve it.</p></>}
        prompts={[...prompts, { label: 'What could be affected if we modify this policy?', run: () => onAsk('What could be affected if we modify this policy?') }]}
        pinned={ci ? <CiCard id={ci} onPick={pickCi} onClose={() => { setCi(null); setHl([]); }} onAsk={onAsk} /> : undefined}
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

function Wave({ label, done, total, state, note: text }: { label: string; done: number; total: number; state: 'queued' | 'running' | 'paused' | 'done'; note: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <li className="mi-wave" data-state={state}>
      <div className="mi-wave-top"><b>{label}</b><span className="wb-mono">{done} / {total}</span><em>{state === 'queued' ? 'Waiting' : state === 'paused' ? 'Paused' : state === 'done' ? 'Done' : 'Running'}</em></div>
      <div className="mi-prog" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><i style={{ width: `${pct}%` }} /></div>
      <p className="wb-muted">{text}</p>
    </li>
  );
}

const PAGE = 25;
const STATUS_TABS: [LinkStatus | 'all', string][] = [['all', 'All'], ['linked', 'Linked'], ['resolved', 'Resolved'], ['reopened', 'Reopened']];

/** Impact by team, location and device, a short preview, then a searchable, filterable, paged list. */
function People({ people, status, onOpen }: { people: LinkedReq[]; status: (id: string) => LinkStatus; onOpen: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const [q, setQ] = useState('');
  const [team, setTeam] = useState('all');
  const [st, setSt] = useState<LinkStatus | 'all'>('all');
  const [page, setPage] = useState(0);
  const groups = ([['team', 'By team'], ['location', 'By location'], ['device', 'By device']] as const).map(([k, h]) => ({ k, h, rows: breakdown(people, k) }));
  const teams = groups[0]!.rows.map(([t]) => t);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...people].reverse().filter((p) => (!t || p.who.toLowerCase().includes(t) || p.id.toLowerCase().includes(t)) && (team === 'all' || p.team === team) && (st === 'all' || status(p.id) === st || (st === 'linked' && status(p.id) === 'open')));
  }, [people, q, team, st, status]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const pg = Math.min(page, pages - 1);
  const shown = all ? list.slice(pg * PAGE, pg * PAGE + PAGE) : [...people].reverse().slice(0, 6);
  const aisha = people.find((p) => p.id === 'R-2041');
  if (!all && aisha && !shown.includes(aisha)) shown.splice(5, 1, aisha);
  const counts: Record<string, number> = { all: people.length };
  people.forEach((p) => { const k = status(p.id) === 'open' ? 'linked' : status(p.id); counts[k] = (counts[k] ?? 0) + 1; });

  return (
    <>
      <div className="mi-break">
        {groups.map((g) => {
          const top = g.rows.slice(0, 4);
          const rest = g.rows.slice(4).reduce((a, [, c]) => a + c, 0);
          const rowsShown: [string, number][] = rest ? [...top, ['Others', rest]] : top;
          const max = Math.max(...rowsShown.map(([, c]) => c));
          return (
            <div key={g.k}>
              <h3 className="mi-break-h">{g.h}</h3>
              <ul>{rowsShown.map(([k, c]) => <li key={k}><span className="mi-break-k">{k}</span><span className="mi-break-bar" aria-hidden><i style={{ width: `${(c / max) * 100}%` }} /></span><span className="mi-break-n">{c}</span></li>)}</ul>
            </div>
          );
        })}
      </div>

      {all && (
        <div className="mi-tools">
          <label className="mi-search"><Glyph.search className="mi-search-ico" /><span className="ah-sr">Search people</span><input type="search" value={q} placeholder="Search by name or request" onChange={(e) => { setQ(e.target.value); setPage(0); }} /></label>
          <label className="mi-select"><span className="ah-sr">Team</span><select value={team} onChange={(e) => { setTeam(e.target.value); setPage(0); }}><option value="all">All teams</option>{teams.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
          <div className="wb-filters" role="tablist" aria-label="Request status">
            {STATUS_TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={st === id} onClick={() => { setSt(id); setPage(0); }}>{label} <span>{counts[id] ?? 0}</span></button>)}
          </div>
        </div>
      )}

      <div className="wb-table-wrap">
        <table className="wb-table mi-table">
          <thead><tr><th scope="col">Request</th><th scope="col">Employee</th><th scope="col">Team</th><th scope="col">Location</th><th scope="col">Reported</th><th scope="col">What they see</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {shown.map((r) => {
              const v = status(r.id);
              return (
                <tr key={r.id}>
                  <td className="wb-mono">{r.id === 'R-2041' ? <button type="button" className="wb-link wb-inline" onClick={() => onOpen(r.id)}>{r.id}</button> : r.id}</td>
                  <td>{r.who}{r.id === 'R-2041' && <span className="wb-tag">Your case</span>}</td>
                  <td>{r.team}</td>
                  <td>{r.location}</td>
                  <td className="wb-mono">{r.at}</td>
                  <td>{r.symptom}</td>
                  <td><span className="mi-st" data-s={v}>{LINK_LABEL[v]}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {all && list.length === 0 && <p className="mi-empty">No one matches. Try another name, team or status.</p>}
      </div>

      <div className="mi-foot">
        {all ? (
          <>
            <span className="wb-muted">{list.length ? `${pg * PAGE + 1}–${Math.min(list.length, pg * PAGE + PAGE)} of ${list.length}` : '0 results'}</span>
            <div className="mi-pager">
              <button type="button" className="ah-secondary wb-sm" disabled={pg === 0} onClick={() => setPage(pg - 1)}>Previous</button>
              <span className="wb-mono">{pg + 1} / {pages}</span>
              <button type="button" className="ah-secondary wb-sm" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}>Next</button>
            </div>
            <button type="button" className="wb-link" onClick={() => { setAll(false); setQ(''); setTeam('all'); setSt('all'); setPage(0); }}>Show less</button>
          </>
        ) : (
          <>
            <span className="wb-muted">Latest 6 of {people.length}</span>
            <button type="button" className="ah-secondary wb-sm" onClick={() => setAll(true)}>View all {people.length}</button>
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Employee side ---------- */

export interface KnownIssueProps { ask: string; mi: MiState; request?: Req; onOpenRequest: () => void; onHome: () => void }
/** What an affected employee sees when they ask about VPN during the incident: no questions, no new ticket. */
export function KnownIssue({ ask, mi, request, onOpenRequest, onHome }: KnownIssueProps) {
  const stage = miStage(mi);
  const latest = mi.broadcasts[0];
  const fixing = stage === 'rolling' || stage === 'verify';
  return (
    <div className="vj mi-known">
      <section className="vj-convo" aria-label="Conversation with Illuminaite">
        <div className="vj-log" role="log" aria-live="polite">
          <div className="vj-me"><p>{ask}</p></div>
          <div className="vj-ai">
            <AssistSparkle className="mi-known-ai" />
            <div className="vj-ai-body mi-known-body">
              <p className="mi-known-h"><span className="mi-known-mark" aria-hidden />This is a known issue and we’re fixing it</p>
              <p>Since 07:40 the VPN has been failing on some older laptops. You’re one of {mi.count} people affected, so there’s nothing to troubleshoot on your side and no need to raise a new request.</p>
              <dl className="mi-known-facts">
                <div><dt>Status</dt><dd>{fixing ? 'Fix rolling out' : 'Cause found, fix being prepared'}</dd></div>
                <div><dt>Incident</dt><dd>{MI_ID}, led by Network support</dd></div>
                <div><dt>Your request</dt><dd>{request ? `${request.id} is linked and updates automatically` : 'Linked automatically'}</dd></div>
              </dl>
              {latest && <p className="mi-known-latest"><b>Latest update, {latest.at}.</b> {latest.text}</p>}
              <div className="vj-choices" role="group" aria-label="What next">
                <button type="button" className="vj-choice" onClick={onOpenRequest}>View my request</button>
                <button type="button" className="vj-choice" onClick={onHome}>Back to home</button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Banner on the employee home while the incident affects them, and once it is fixed. */
export function KnownIssueBanner({ mi, onOpen }: { mi: MiState; onOpen: () => void }) {
  if (!mi.declared || mi.dismissed) return null;
  const latest = mi.broadcasts[0];
  return (
    <div className="mi-ebanner" data-resolved={mi.resolved || undefined} role="status">
      <span className="mi-ebanner-mark" aria-hidden />
      <p>{mi.resolved
        ? <><b>VPN problem fixed.</b> Your request is closed. If it still fails, reopen it.</>
        : <><b>Known issue: VPN not connecting on some laptops.</b> {latest ? latest.text : 'We’re working on a fix. No need to raise a new request.'}</>}</p>
      <button type="button" className="ah-secondary wb-sm" onClick={onOpen}>View request</button>
    </div>
  );
}

function EvDetail({ e, n }: { e: MiEvidence; n: number }) {
  if (e.detail === 'policy') return <><div className="wb-det-bar"><span className="wb-muted">remote-access v13 → v14 · 07:40 · N. Patel · Change 4471</span></div><pre className="wb-diff" aria-label="Policy differences">{POLICY_DIFF.map((l, i) => <span key={i} data-k={l.k === '+' ? 'add' : l.k === '-' ? 'del' : undefined}><i aria-hidden>{l.k}</i>{l.text}{'\n'}</span>)}</pre></>;
  if (e.detail === 'trace') return <><div className="wb-det-bar"><span className="wb-muted">Sample: gateway LON-2 · aisha.khan · 09:44. The other {n - 1} match.</span></div><ol className="wb-log">{TRACE.map((l, i) => <li key={i} data-level={l.level}><time>{l.t}</time><span className="wb-log-k">{l.k}</span><code>{l.text}</code></li>)}</ol></>;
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

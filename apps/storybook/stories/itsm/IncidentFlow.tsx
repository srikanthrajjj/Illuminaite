import { useState, type ReactNode } from 'react';
import { Button, IconTile, PageHeader, Chip, Tag, ActivityFeed, KeyValueList, type ActivityTone } from '@illuminaite/react';
import { AskEcho, AgentByline, PlanCard, PlanStep, AnswerCard, ApprovalChain, TeamList, type PlanStepStatus, type ApprovalStepData } from '@illuminaite/ai';
import { I, useTimers } from '../home/shell';

/*
 * The incident flow end to end, one screen per stage and per person:
 * 1 Report (employee) → 2 Triage (agent) → 3 Plan and approve (agent + change owner)
 * → 4 Run (Illuminaite) → 5 Resolve and learn (everyone).
 */

export type Stage = 0 | 1 | 2 | 3 | 4;
const STAGES: { t: string; p: string }[] = [
  { t: 'Report', p: 'Employee · Priya' },
  { t: 'Triage', p: 'Service desk · Meera' },
  { t: 'Plan and approve', p: 'Meera + change owner' },
  { t: 'Run', p: 'Illuminaite, supervised' },
  { t: 'Resolve and learn', p: 'Everyone' },
];

type StepId = 'link' | 'pause' | 'rollback' | 'notify';
interface Step { id: StepId; icon: ReactNode; title: string; detail: string; status: PlanStepStatus; statusLabel?: string; owner: string; undone?: boolean }
const PLAN: Step[] = [
  { id: 'link', icon: I.route, title: 'Link 7 reports to one incident', detail: 'Everyone gets updates from one place', status: 'ready', owner: 'Illuminaite' },
  { id: 'pause', icon: I.clock, title: 'Pause VPN client 6.2 rollout', detail: 'Stops 340 more laptops getting it tonight · device management', status: 'ready', owner: 'Illuminaite' },
  { id: 'rollback', icon: I.undo, title: 'Roll back 7 laptops to 6.1', detail: 'Silent reinstall, about 4 minutes each · needs change owner', status: 'review', statusLabel: 'Needs approval', owner: 'Endpoint team' },
  { id: 'notify', icon: I.megaphone, title: 'Tell the 7 people what happened', detail: 'In chat and email, with a "still broken?" button', status: 'ready', owner: 'Illuminaite' },
];

export function IncidentFlow({ initialStage = 0 }: { initialStage?: Stage }) {
  const at = useTimers();
  const [stage, setStage] = useState<Stage>(initialStage);
  const [reached, setReached] = useState<Stage>(initialStage);
  const go = (s: Stage) => { setStage(s); setReached((r) => (s > r ? s : r)); document.querySelector('.it-flow')?.scrollIntoView({ behavior: 'smooth' }); };

  /* stage 1 */
  const [fixTried, setFixTried] = useState<'no' | 'failed'>('no');
  const [submitted, setSubmitted] = useState(false);
  /* stage 2 */
  const [triaged, setTriaged] = useState(false);
  /* stage 3 */
  const [plan, setPlan] = useState<Step[]>(PLAN);
  const [chain, setChain] = useState<ApprovalStepData['state'][] | null>(null);
  /* stage 4 */
  const [running, setRunning] = useState<'idle' | 'running' | 'done'>('idle');
  const [progress, setProgress] = useState<number | undefined>();
  const [feed, setFeed] = useState<{ id: number; time: string; text: ReactNode; tone?: ActivityTone }[]>([]);
  /* stage 5 */
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const [kb, setKb] = useState<'draft' | 'published'>('draft');

  const approved = plan.every((s) => s.status !== 'review');
  const patch = (id: StepId, p: Partial<Step>) => setPlan((all) => all.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const log = (text: ReactNode, tone?: ActivityTone) => setFeed((f) => [{ id: Date.now() + Math.random(), time: `10:${String(14 + f.length).padStart(2, '0')}`, text, tone }, ...f]);

  const requestApproval = () => {
    setChain(['done', 'current']);
    at(1800, () => { setChain(['done', 'done']); patch('rollback', { status: 'ready', statusLabel: 'Approved', detail: 'Silent reinstall, about 4 minutes each · approved by Arjun P' }); });
  };
  const run = () => {
    setRunning('running'); setProgress(0.05);
    const order = plan.map((s) => s.id);
    order.forEach((id, i) => {
      at(300 + i * 1500, () => { patch(id, { status: 'running', statusLabel: undefined }); });
      at(300 + i * 1500 + 1200, () => {
        patch(id, { status: 'done', statusLabel: { link: 'Linked', pause: 'Paused', rollback: '7 of 7 done', notify: 'Sent' }[id] });
        setProgress((i + 1) / order.length);
        log({ link: <>Linked <b>7 reports</b> to INC-4131</>, pause: <>Paused rollout of <b>VPN client 6.2</b></>, rollback: <>Rolled back <b>7 laptops</b>; connections stable for 5 min</>, notify: <>Sent update to <b>7 people</b></> }[id], id === 'rollback' ? 'success' : 'agent');
      });
    });
    at(300 + order.length * 1500, () => setRunning('done'));
  };
  const undo = (id: StepId) => { patch(id, { status: 'skipped', statusLabel: 'Undone', undone: true }); log(<>Undid step: <b>{plan.find((s) => s.id === id)?.title}</b></>, 'warning'); };

  return (
    <div className="it-flow">
      <PageHeader eyebrow="User flow · Incident" title="From “my VPN keeps dropping” to fixed for everyone."
        subtitle="Each stage shows who is in the loop. Illuminaite does the legwork; people decide where it matters." />

      <ol className="it-rail" aria-label="Incident stages">
        {STAGES.map((s, i) => (
          <li key={s.t}>
            <button type="button" disabled={i > reached} aria-current={stage === i ? 'step' : undefined} data-done={i < reached && stage !== i ? true : undefined} onClick={() => go(i as Stage)}>
              <span className="it-rail-n">{i < reached && stage !== i ? I.check : i + 1}</span>
              <span className="it-rail-t">{s.t}</span>
              <span className="it-rail-p">{s.p}</span>
            </button>
          </li>
        ))}
      </ol>

      {stage === 0 && (
        <div className="it-stage" key="s0">
          <div className="it-stage-main">
            <span className="it-persona"><span className="it-av">PN</span><span>Seen by <b>Priya</b>, sales rep, in Illuminaite chat or Slack</span></span>
            <AskEcho>My VPN keeps dropping every few minutes since this morning. I have a client call at 11.</AskEcho>
            <AgentByline name="Illuminaite" context="Checked your laptop, the VPN service and similar reports" state="idle">
              {fixTried === 'no'
                ? <>Sorry about that. Your laptop got VPN client <b>6.2</b> yesterday, and 6 colleagues on 6.2 report the same thing. There’s a quick fix that works for most people. Want to try it first?</>
                : <>Thanks for trying. I’ve drafted an incident with everything I know, so nobody needs to ask you again. Check it and send.</>}
            </AgentByline>
            {fixTried === 'no' && (
              <AnswerCard icon={I.wrench} title="Quick fix: switch the VPN gateway to Mumbai" confidence={{ label: 'Worked for 71%', tone: 'success' }}
                sources={[{ id: 'KB-0412', title: 'VPN drops on client 6.2', kind: 'Knowledge' }]}
                actions={<><Button size="sm" variant="highlight">That fixed it</Button><Button size="sm" variant="secondary" onPress={() => setFixTried('failed')}>Still dropping</Button></>}>
                <ol className="it-steps"><li>Open the VPN app and choose <b>Gateway</b>.</li><li>Pick <b>Mumbai</b> instead of Auto.</li><li>Reconnect. Illuminaite checks the line for 2 minutes.</li></ol>
              </AnswerCard>
            )}
            {fixTried === 'failed' && (
              <section className="it-preview" aria-label="Incident preview">
                <div className="it-preview-head"><IconTile tone="highlight">{I.siren}</IconTile><div><b>VPN drops every few minutes</b>Preview · nothing is sent until you confirm</div><Tag tone="warning">Linked to 6 similar</Tag></div>
                <dl className="it-fields">
                  <div><dt>Service <span className="it-auto">auto</span></dt><dd>Remote access · VPN</dd></div>
                  <div><dt>Priority <span className="it-auto">auto</span></dt><dd>P2 · client call at 11:00</dd></div>
                  <div><dt>Device <span className="it-auto">auto</span></dt><dd>LT-2291 · VPN client 6.2</dd></div>
                  <div><dt>Diagnostics <span className="it-auto">auto</span></dt><dd>Drop log, 14 events, attached</dd></div>
                  <div><dt>Already tried</dt><dd>Gateway switch (KB-0412)</dd></div>
                  <div><dt>Expected fix</dt><dd>Within 1 hour</dd></div>
                </dl>
                <div className="it-preview-foot"><span>Illuminaite keeps you updated here. You can reply any time.</span><Button size="sm" variant="ghost">Edit</Button>
                  <Button size="sm" variant="highlight" iconEnd={I.arrow} isDisabled={submitted} onPress={() => { setSubmitted(true); at(500, () => go(1)); }}>{submitted ? 'Sent' : 'Send to IT'}</Button></div>
              </section>
            )}
          </div>
          <Side title="Why this beats a portal form" items={[
            ['No form', 'Priya wrote one sentence. Service, device, priority and logs were filled for her.'],
            ['Fix first', 'Known fixes are offered before a ticket exists, and deflections are counted.'],
            ['Context', 'Illuminaite already knew 6 colleagues had the same problem.'],
          ]} />
        </div>
      )}

      {stage === 1 && (
        <div className="it-stage" key="s1">
          <div className="it-stage-main">
            <span className="it-persona"><span className="it-av">MK</span><span>Seen by <b>Meera</b>, service desk, in the case view</span></span>
            <AgentByline name="Illuminaite" context="INC-4131 · arrived 2 minutes ago" state="idle">
              This isn’t one person’s problem. <b>7 reports in 2 hours</b>, all on VPN client 6.2, which device management pushed to 340 laptops yesterday. I’d treat it as one incident with one fix.
            </AgentByline>
            <AnswerCard icon={I.compass} title="Suggested triage" confidence={{ label: '88% confident', tone: 'success' }}
              sources={[{ id: 'CHG-0198', title: 'VPN client 6.2 rollout', kind: 'Change' }, { id: 'INC-3990', title: 'VPN drops after 5.9 update', kind: 'Past incident' }]}
              actions={triaged ? <Tag tone="success">Triage accepted</Tag> : <><Button size="sm" variant="highlight" onPress={() => { setTriaged(true); at(500, () => go(2)); }}>Accept and plan the fix</Button><Button size="sm" variant="secondary">Change something</Button></>}>
              <KeyValueList items={[
                { label: 'Category', value: 'Remote access · VPN client' },
                { label: 'Priority', value: 'P2 · 7 people, 2 with client calls today' },
                { label: 'Likely cause', value: 'VPN client 6.2 rollout (change CHG-0198)' },
                { label: 'Assign to', value: 'Endpoint team, with Illuminaite running the steps' },
              ]} />
            </AnswerCard>
          </div>
          <Side title="Why this beats manual triage" items={[
            ['Pattern, not tickets', 'Similar reports are grouped before seven agents work seven tickets.'],
            ['Cause, not category', 'Illuminaite links the recent change, with sources, instead of only a category.'],
            ['One click', 'Accept or correct. Corrections improve the next triage.'],
          ]} />
        </div>
      )}

      {stage === 2 && (
        <div className="it-stage" key="s2">
          <div className="it-stage-main">
            <span className="it-persona"><span className="it-av">MK</span><span>Seen by <b>Meera</b>; approval goes to <b>Arjun</b>, endpoint change owner</span></span>
            <PlanCard title="Fix it for all 7, stop it reaching 340 more" meta={['P2', 'Remote access', '7 people']} badge={approved ? 'Ready to run' : 'Draft plan'}
              noteIcon={I.clock} note="Usual time to resolve a VPN incident: 4 hours"
              action={approved
                ? <Button variant="highlight" iconEnd={I.arrow} onPress={() => { go(3); run(); }}>Run plan</Button>
                : <Button variant="highlight" iconEnd={I.arrow} isLoading={chain !== null} onPress={requestApproval}>Request approval</Button>}>
              {plan.map((s, i) => <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel} owner={s.owner} />)}
            </PlanCard>
            <section className="hm-panel" aria-label="Approval">
              <div className="hm-panel-head"><span className="ill-eyebrow">Approval, only for step 3</span><Tag>Reversible</Tag></div>
              <ApprovalChain steps={[
                { id: 'm', name: 'Meera K', role: 'Proposed the plan', initials: 'MK', state: chain?.[0] ?? 'current' },
                { id: 'a', name: 'Arjun P', role: 'Endpoint change owner · one tap in Slack', initials: 'AP', state: chain?.[1] ?? 'pending', time: chain?.[1] === 'done' ? 'Approved 10:13' : chain ? 'Notified' : 'Usually 6 min' },
              ]} />
            </section>
          </div>
          <Side title="Why this beats a change form" items={[
            ['Plan, then approve', 'Steps, systems touched and owners are visible before anything runs.'],
            ['Approval only where needed', 'Steps 1, 2 and 4 are low risk and pre-approved by policy.'],
            ['Approver gets context', 'Arjun sees cause, scope and undo in one card.'],
          ]} />
        </div>
      )}

      {stage === 3 && (
        <div className="it-stage" key="s3">
          <div className="it-stage-main">
            <span className="it-persona"><span className="it-av" data-agent>I</span><span>Illuminaite runs it; <b>Meera</b> watches and can stop or undo</span></span>
            <PlanCard title={running === 'done' ? 'Fixed for all 7' : 'Running the plan'} meta={['INC-4131', '7 laptops']} badge={running === 'done' ? 'Done' : 'Running'} progress={progress}
              noteIcon={I.clock} note={running === 'done' ? 'Resolved in 18 minutes' : 'Live'}
              action={running === 'done' ? <Button variant="highlight" iconEnd={I.arrow} onPress={() => go(4)}>Close and learn</Button> : <Button variant="secondary">Stop</Button>}>
              {plan.map((s, i) => <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel} owner={s.owner} />)}
            </PlanCard>
            {running === 'done' && (
              <div className="it-row">
                {plan.filter((s) => s.id !== 'notify').map((s) => <Chip key={s.id} icon={I.undo} disabled={s.undone} onPress={() => undo(s.id)}>{s.undone ? 'Undone' : { link: 'Undo: unlink reports', pause: 'Undo: resume rollout', rollback: 'Undo: reinstall 6.2', notify: '' }[s.id]}</Chip>)}
              </div>
            )}
          </div>
          <aside className="it-card" aria-label="Live">
            <div className="it-card-head"><h2>Live log</h2></div>
            <TeamList teams={[
              { name: 'Device management', role: 'Rollout paused', icon: I.device, state: plan[1]!.status === 'done' ? 'done' : plan[1]!.status === 'running' ? 'working' : 'idle' },
              { name: 'Endpoint team', role: 'Rollback', icon: I.laptop, state: plan[2]!.status === 'done' ? 'done' : plan[2]!.status === 'running' ? 'working' : 'idle' },
            ]} />
            {feed.length > 0 ? <ActivityFeed items={feed} /> : <span className="it-count">Starting…</span>}
          </aside>
        </div>
      )}

      {stage === 4 && (
        <div className="it-stage" key="s4">
          <div className="it-stage-main">
            <div className="it-compare">
              <div><b>18 min</b><span>to resolve · usual 4 h</span></div>
              <div><b>0</b><span>questions asked twice</span></div>
              <div><b>340</b><span>laptops protected</span></div>
            </div>
            <span className="it-persona"><span className="it-av">PN</span><span><b>Priya</b> gets this in chat</span></span>
            <AgentByline name="Illuminaite" context="INC-4131 · resolved" state="idle">Your VPN is fixed. We rolled your laptop back to version 6.1, and your connection has been stable for 5 minutes. You’re good for your 11:00 call.</AgentByline>
            <div className="it-row"><span className="it-count">Was this sorted?</span>
              <div className="it-thumbs" role="group" aria-label="Rate the fix"><Chip selected={rating === 'up'} onPress={() => setRating('up')}>Yes, all good</Chip><Chip selected={rating === 'down'} onPress={() => setRating('down')}>Still a problem</Chip></div>
              {rating === 'down' && <Tag tone="warning">Reopened and sent to Meera</Tag>}
            </div>
            <section className="hm-doc" aria-label="Knowledge draft">
              <div className="hm-doc-head"><span className="ill-eyebrow">Illuminaite drafted from this case · for Meera</span><Tag tone={kb === 'published' ? 'success' : 'neutral'}>{kb === 'published' ? 'Published' : 'Draft'}</Tag></div>
              <h3>VPN drops every few minutes after client 6.2</h3>
              <dl><dt>Symptom</dt><dd>Connection drops every 3 to 5 minutes on client 6.2.</dd><dt>Fix</dt><dd>Roll back to 6.1. Illuminaite can do this for you; just ask.</dd><dt>Follow-up</dt><dd>Problem PRB-0077 opened for the vendor fix. 6.2 rollout stays paused.</dd></dl>
              <div className="hm-review-actions">{kb === 'draft' ? <><Button size="sm" variant="ghost">Edit</Button><Button size="sm" variant="highlight" onPress={() => setKb('published')}>Publish</Button></> : <Tag tone="success">Next VPN report is answered from this</Tag>}</div>
            </section>
          </div>
          <Side title="Why this beats closing a ticket" items={[
            ['The person hears it first', 'A plain-language fix note, not a state change email.'],
            ['Learning is built in', 'Knowledge and the problem record are drafted from the case.'],
            ['Value is measured', 'Time saved and people protected show on the dashboard.'],
          ]} />
        </div>
      )}
    </div>
  );
}

function Side({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <aside className="it-card" aria-label={title}>
      <div className="it-card-head"><h2>{title}</h2></div>
      <dl className="it-why">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </aside>
  );
}

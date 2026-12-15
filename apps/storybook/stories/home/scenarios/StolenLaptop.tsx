import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, IconTile, PageHeader, Eyebrow, Stat, StatCard, KeyValueList, Chip } from '@illuminaite/react';
import { AskEcho, AgentByline, PlanCard, PlanStep, TeamList, ControlNote, AskDock, type PlanStepStatus } from '@illuminaite/ai';
import { I, useRun, type ScenarioProps } from '../shell';

type StepId = 'secure' | 'device' | 'replace';
interface Step { id: StepId; icon: ReactNode; title: string; detail: string; status: PlanStepStatus; statusLabel?: string; owner: string; rev: number }
const START: Step[] = [
  { id: 'secure', icon: I.lock, title: 'Secure your accounts', detail: 'Sign out 6 sessions · reset MFA · send a temporary password', status: 'ready', owner: 'Security', rev: 0 },
  { id: 'device', icon: I.laptop, title: 'Lock and wipe the laptop', detail: 'Remote wipe through device management · FileVault is on', status: 'review', owner: 'Endpoint', rev: 0 },
  { id: 'replace', icon: I.box, title: 'Get you a replacement', detail: 'MacBook Pro 14" · courier to your office by Thursday', status: 'ready', owner: 'IT Services', rev: 0 },
];

export function StolenLaptop({ onStatus }: ScenarioProps) {
  const r = useRun<Step>(START);
  const { steps, phase, progress, patch } = r;
  const [selected, setSelected] = useState<StepId | null>(null);
  const [hotel, setHotel] = useState(false);
  const [lockOnly, setLockOnly] = useState(false);
  const [full, setFull] = useState(false);
  const [teams, setTeams] = useState<('idle' | 'working' | 'done')[]>(['idle', 'idle', 'idle']);
  const [nudge, setNudge] = useState(0);
  const reviewRef = useRef<HTMLDivElement>(null);
  const pending = steps.filter((s) => s.status === 'review').length;

  useEffect(() => {
    onStatus(phase === 'running' ? { status: 'working', label: 'Running' } : phase === 'done' ? { status: 'success', label: 'Done' } : { status: 'attention', label: pending ? 'Needs your review' : 'Ready to launch' });
  }, [phase, pending]); // eslint-disable-line react-hooks/exhaustive-deps

  const shipToHotel = () => {
    const on = !hotel; setHotel(on);
    patch('replace', { detail: on ? 'MacBook Pro 14" · courier to Hotel Nikko, San Francisco by tomorrow 10:00' : 'MacBook Pro 14" · courier to your office by Thursday' });
  };
  const toggleLockOnly = () => {
    const on = !lockOnly; setLockOnly(on); setSelected(null);
    patch('device', on
      ? { title: 'Lock and track the laptop', detail: 'Lock now and keep tracking · wipe stays one tap away for 72 hours', status: 'ready', statusLabel: undefined }
      : { title: 'Lock and wipe the laptop', detail: 'Remote wipe through device management · FileVault is on', status: 'review', statusLabel: undefined });
  };
  const approveWipe = () => { patch('device', { status: 'ready', statusLabel: 'Approved' }); setSelected(null); };
  const order: StepId[] = ['secure', 'device', 'replace'];
  const launch = () => {
    if (phase !== 'draft') return;
    const review = r.firstReview();
    if (review) {
      setSelected(review.id); setNudge((n) => n + 1);
      requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    setSelected(null);
    r.run({
      labels: { device: lockOnly ? 'Locked' : 'Wipe queued', replace: 'Ordered' },
      onStart: (id) => setTeams((t) => t.map((x, j) => (j === order.indexOf(id as StepId) ? 'working' : x))),
      onDone: (id) => setTeams((t) => t.map((x, j) => (j === order.indexOf(id as StepId) ? 'done' : x))),
    });
  };

  const device = [
    { label: 'Device', value: 'MacBook Pro 14" (2024)' },
    { label: 'Asset tag', value: <span className="hm-mono">ASSET-48213</span> },
    { label: 'Last seen', value: 'SFO Terminal 2 · 08:42' },
    { label: 'Encryption', value: 'FileVault on' },
    { label: 'Deliver to', value: hotel ? 'Hotel Nikko, SF' : 'Your office', changed: hotel },
  ];
  const message = phase === 'done'
    ? <>Done. Your accounts are secure, the laptop is {lockOnly ? 'locked and being tracked' : 'queued for a wipe the moment it comes online'}, and a replacement is on its way. I’ve logged it as <b className="hm-mono">REQ-4821</b>.</>
    : phase === 'running'
      ? <>Working on it with Security, Endpoint and IT Services. You can keep going, I’ll let you know when it’s done.</>
      : <>I’ve drafted a plan with three teams. Two steps are ready. The wipe can’t be undone, so it needs your OK first.</>;
  const sel = steps.find((s) => s.id === selected);

  return (
    <>
      <main className="hm-main">
        <PageHeader eyebrow="Request · Lost or stolen device" meta="Today, 09:12" title="Let’s get you back to work." subtitle="Illuminaite plans the steps with every team. You make the calls." />
        <AskEcho>My laptop was stolen at the airport this morning.</AskEcho>
        <AgentByline context="Working with Security, Endpoint and IT Services" state={phase === 'running' ? 'working' : 'idle'}>{message}</AgentByline>

        <PlanCard
          title={phase === 'done' ? 'You’re covered' : 'Back up and running'}
          meta={['Stolen laptop', 'MacBook Pro 14"', 'Reported 09:12']}
          badge={phase === 'done' ? 'Launched' : phase === 'running' ? 'Running' : 'Draft plan'}
          noteIcon={I.clock}
          note={phase === 'done' ? 'Done in 5 seconds · REQ-4821' : 'About 40 minutes saved'}
          progress={progress}
          action={phase === 'done'
            ? <Button variant="highlight" iconEnd={I.ext}>Open the request</Button>
            : <Button variant="highlight" iconEnd={I.arrow} isLoading={phase === 'running'} onPress={launch}>{pending ? 'Review and launch' : 'Launch plan'}</Button>}
        >
          {steps.map((s, i) => (
            <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel}
              owner={s.owner} revision={s.rev} selected={selected === s.id}
              onPress={phase === 'draft' ? () => setSelected(selected === s.id ? null : s.id) : undefined} />
          ))}
        </PlanCard>

        {selected === 'device' && sel?.status === 'review' && (
          <div ref={reviewRef} className="hm-review" key={nudge} data-nudge={nudge > 0 || undefined} role="region" aria-label="Review the wipe">
            <IconTile tone="warning" size="lg">{I.laptop}</IconTile>
            <div className="hm-review-text">
              <b>A remote wipe erases everything on the laptop and can’t be undone.</b>
              <span>Files in Google Drive and iCloud are safe. If the laptop turns up, it can be restored from backup in about an hour.</span>
            </div>
            <div className="hm-review-actions">
              <Button variant="ghost" size="sm" onPress={toggleLockOnly}>Lock only</Button>
              <Button variant="highlight" size="sm" onPress={approveWipe}>Approve wipe</Button>
            </div>
          </div>
        )}
        {sel && selected !== 'device' && (
          <div className="hm-review" data-tone="info" role="region" aria-label="Step details">
            <IconTile tone="neutral" size="lg">{sel.icon}</IconTile>
            <div className="hm-review-text">
              <b>{sel.title}</b>
              <span>{selected === 'secure' ? 'Signs you out of Google, Slack, GitHub and 3 more. You’ll get a temporary password by text to the number ending 42.' : `Ordered from IT stock. ${hotel ? 'Courier to Hotel Nikko, room details from your trip.' : 'Courier to your office, desk 4.12.'} Your files restore on first sign-in.`}</span>
            </div>
            <div className="hm-review-actions"><Button variant="ghost" size="sm" onPress={() => setSelected(null)}>Close</Button></div>
          </div>
        )}

        {full && (
          <section className="hm-full" aria-label="Full plan">
            <Eyebrow>Full plan · 9 actions</Eyebrow>
            <ol>
              <li><b>Security</b> Revoke 6 sessions (Google, Slack, GitHub, Zoom, Figma, VPN) · reset MFA · temporary password by SMS</li>
              <li><b>Endpoint</b> {lockOnly ? 'Lock and track · keep wipe available for 72 hours' : 'Lock now · wipe when it next connects · remove from trusted devices'}</li>
              <li><b>IT Services</b> Reserve MacBook Pro 14" from stock · restore profile · courier to {hotel ? 'Hotel Nikko by tomorrow 10:00' : 'your office by Thursday'}</li>
              <li><b>Illuminaite</b> Open a request · attach police report placeholder · notify your manager</li>
            </ol>
          </section>
        )}

        <AskDock
          onSubmit={() => {}}
          onVoice={() => {}}
          isWorking={phase === 'running'}
          scope={{ icon: I.laptop, label: 'Stolen laptop' }}
          sources={['Okta', 'Jamf', 'Google']}
          tools={<button type="button" className="hm-iconbtn" aria-label="Attach a file">{I.clip}</button>}
          placeholder={phase === 'running' ? 'Add detail or change course…' : 'Ask a follow-up, or tell Illuminaite what to change'}
          suggestions={<>
            <Chip icon={I.hotel} selected={hotel} onPress={shipToHotel} disabled={phase !== 'draft'}>Ship it to my hotel</Chip>
            <Chip icon={I.lock} selected={lockOnly} onPress={toggleLockOnly} disabled={phase !== 'draft'}>Lock only, don’t wipe</Chip>
            <Chip icon={I.list} selected={full} onPress={() => setFull((f) => !f)}>Show the full plan</Chip>
          </>}
        />
      </main>

      <aside className="hm-aside" aria-label="In this request">
        <div className="hm-aside-head"><h2>In this request</h2></div>
        <StatCard eyebrow={phase === 'done' ? 'Resolved' : 'Live request'} title={phase === 'done' ? <>All three teams done.<br />You’re covered.</> : <>One stolen laptop.<br />Three teams on it.</>}>
          <Stat value={3} label="Teams connected" />
          <Stat value={phase === 'done' ? 0 : pending} label="Review needed" />
        </StatCard>
        <section className="hm-aside-sec"><Eyebrow>The device</Eyebrow><KeyValueList items={device} /></section>
        <section className="hm-aside-sec">
          <Eyebrow>Working together</Eyebrow>
          <TeamList teams={[
            { name: 'Security', role: 'Accounts and sign-in', icon: I.shield, state: teams[0] },
            { name: 'Endpoint', role: 'Device lock and wipe', icon: I.device, state: teams[1] },
            { name: 'IT Services', role: 'Replacement hardware', icon: I.wrench, state: teams[2] },
          ]} />
        </section>
        <ControlNote>Nothing runs until you launch. The wipe needs your explicit OK, and every action is logged to the request.</ControlNote>
      </aside>
    </>
  );
}

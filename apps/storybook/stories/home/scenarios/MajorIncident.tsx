import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, IconTile, PageHeader, Eyebrow, Stat, StatCard, KeyValueList, Chip, Tag, ActivityFeed, DataTable, type ActivityTone } from '@illuminaite/react';
import { AskEcho, AgentByline, PlanCard, PlanStep, TeamList, ControlNote, AskDock, AnswerCard, ApprovalChain, Cite, type PlanStepStatus, type ApprovalStepData } from '@illuminaite/ai';
import { I, useRun, useTimers, clock, type ScenarioProps } from '../shell';

/*
 * Major incident: an alert becomes a P1 with a bridge, a rollback behind emergency approval,
 * and a customer update, with the error rate falling live once the fix lands.
 */

type StepId = 'declare' | 'rollback' | 'comms';
interface Step { id: StepId; icon: ReactNode; title: string; detail: string; status: PlanStepStatus; statusLabel?: string; owner: string; rev: number }
const START: Step[] = [
  { id: 'declare', icon: I.siren, title: 'Declare P1 and open a bridge', detail: 'Page Payments SRE and Network on-call · Zoom bridge · #inc-91234', status: 'ready', owner: 'Major Incident', rev: 0 },
  { id: 'rollback', icon: I.undo, title: 'Roll back CHG0031877', detail: 'Revert the gateway TLS change on eu-west-2 · needs emergency CAB', status: 'review', statusLabel: 'Needs approval', owner: 'Payments SRE', rev: 0 },
  { id: 'comms', icon: I.megaphone, title: 'Update the status page', detail: 'Draft ready: “Some EU customers can’t complete checkout”', status: 'ready', owner: 'Comms', rev: 0 },
];
type Feed = { id: number; time: string; text: ReactNode; tone?: ActivityTone };
const T0 = '10:19';

export function MajorIncident({ onStatus }: ScenarioProps) {
  const r = useRun<Step>(START);
  const { steps, phase, progress, patch } = r;
  const at = useTimers();
  const [selected, setSelected] = useState<StepId | null>(null);
  const [evidence, setEvidence] = useState(false);
  const [changes, setChanges] = useState(false);
  const [chain, setChain] = useState<ApprovalStepData['state'][] | null>(null);
  const [errorRate, setErrorRate] = useState(18.4);
  const [failed, setFailed] = useState(2140);
  const [teams, setTeams] = useState<('idle' | 'working' | 'done' | 'waiting')[]>(['waiting', 'idle', 'idle']);
  const [nudge, setNudge] = useState(0);
  const [feed, setFeed] = useState<Feed[]>([
    { id: 3, time: '10:18', text: <>Mitra matched the spike to <b>CHG0031877</b> (92%)</>, tone: 'agent' },
    { id: 2, time: '09:44', text: <>Alert: <b>checkout-eu 5xx above 5%</b></>, tone: 'danger' },
    { id: 1, time: '09:38', text: <>CHG0031877 deployed to eu-west-2</> },
  ]);
  const minute = useRef(0);
  const log = (text: ReactNode, tone?: ActivityTone) => { minute.current += 1; setFeed((f) => [{ id: Date.now() + Math.random(), time: clock(T0, minute.current), text, tone }, ...f]); };
  const reviewRef = useRef<HTMLDivElement>(null);
  const rollback = steps.find((s) => s.id === 'rollback')!;
  const needsApproval = rollback.status === 'review';

  useEffect(() => {
    onStatus(phase === 'running' ? { status: 'working', label: 'Mitigating' } : phase === 'done' ? { status: 'success', label: 'Mitigated' } : { status: 'error', label: 'P1, needs approval' });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const requestApproval = () => {
    setChain(['done', 'current', 'pending']);
    log(<>Emergency CAB request sent to <b>Dana Ortiz</b></>, 'agent');
    at(2200, () => {
      setChain(['done', 'done', 'current']);
      log(<><b>Dana Ortiz</b> approved the rollback</>, 'success');
      patch('rollback', { status: 'ready', statusLabel: 'Approved', detail: 'Revert the gateway TLS change on eu-west-2 · approved by Dana Ortiz' });
      setTeams((t) => t.map((x, j) => (j === 1 ? 'idle' : x)));
    });
  };
  const hold = () => {
    patch('rollback', rollback.status === 'skipped'
      ? { status: 'review', statusLabel: 'Needs approval', detail: 'Revert the gateway TLS change on eu-west-2 · needs emergency CAB' }
      : { status: 'skipped', statusLabel: 'On hold', detail: 'Held while the team investigates · bridge stays open' });
    setSelected(null);
  };

  const launch = () => {
    if (phase !== 'draft') return;
    if (needsApproval) {
      setSelected('rollback'); setNudge((n) => n + 1);
      requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    setSelected(null);
    const idx: Record<string, number> = { declare: 0, rollback: 1, comms: 2 };
    r.run({
      dur: 1500,
      labels: { declare: 'Bridge open', rollback: 'Rolled back', comms: 'Posted' },
      onStart: (id) => {
        setTeams((t) => t.map((x, j) => (j === idx[id] ? 'working' : x)));
        if (id === 'declare') log(<>P1 declared · paged <b>Payments SRE</b> and <b>Network</b></>, 'agent');
        if (id === 'rollback') { log(<>Rollback pipeline started for <b>CHG0031877</b></>, 'agent'); setChain((c) => (c ? ['done', 'done', 'current'] : c)); }
        if (id === 'comms') log(<>Status page update posted</>, 'agent');
      },
      onDone: (id) => {
        setTeams((t) => t.map((x, j) => (j === idx[id] ? 'done' : x)));
        if (id === 'rollback') {
          setChain((c) => (c ? ['done', 'done', 'done'] : c));
          [9.2, 3.1, 0.6, 0.3].forEach((v, i) => at(350 * (i + 1), () => { setErrorRate(v); setFailed((f) => f + Math.round(v * 3)); }));
          log(<>Error rate back under <b>1%</b></>, 'success');
        }
      },
    });
  };

  const message = phase === 'done'
    ? <>Mitigated. The rollback landed and checkout errors are back to <b>{errorRate}%</b>. I’ve kept the incident open for monitoring and drafted the post-incident review for tomorrow.</>
    : phase === 'running'
      ? <>On it. The bridge is open and the teams are paged. I’ll post here as each step lands.</>
      : <>This looks like a P1. EU checkout errors jumped to 18% three minutes after <b>CHG0031877</b> went out. Rolling it back is the fastest fix, and it needs emergency approval.</>;

  const approvals: ApprovalStepData[] = [
    { id: 'ic', name: 'You', role: 'Incident commander', initials: 'SR', state: chain?.[0] ?? 'current', time: chain ? clock(T0, 1) : undefined },
    { id: 'cab', name: 'Dana Ortiz', role: 'Change manager · emergency CAB', initials: 'DO', state: chain?.[1] ?? 'pending', time: chain?.[1] === 'done' ? clock(T0, 3) : chain ? 'Paged' : 'Usually 5 min' },
    { id: 'pipe', name: 'Rollback pipeline', role: 'Payments Platform · eu-west-2', icon: I.server, state: chain?.[2] ?? 'pending', time: chain?.[2] === 'done' ? clock(T0, 6) : undefined },
  ];
  const sel = steps.find((s) => s.id === selected);

  return (
    <>
      <main className="hm-main">
        <PageHeader eyebrow="Incident · INC0091234" meta="Opened 09:44 · 38 min" title="Checkout is failing in the EU." subtitle="Mitra pulled the alert, the recent changes and past incidents into one plan." />
        <AskEcho>Checkout is throwing 502s for EU customers since about 09:40. Can you take it?</AskEcho>
        <AgentByline context="Working with Payments SRE, Network and Comms" state={phase === 'running' ? 'working' : 'idle'}>{message}</AgentByline>

        <PlanCard
          title={phase === 'done' ? 'Checkout is recovering' : 'Stop the bleeding'}
          meta={['P1', 'Checkout API (EU)', 'pay-gw-eu-west-2']}
          badge={phase === 'done' ? 'Mitigated' : phase === 'running' ? 'Running' : 'Draft plan'}
          noteIcon={I.clock}
          note={phase === 'done' ? 'Mitigated in 7 minutes' : 'Usual time to mitigate: 52 minutes'}
          progress={progress}
          action={phase === 'done'
            ? <Button variant="highlight" iconEnd={I.ext}>Open the incident</Button>
            : <Button variant="highlight" iconEnd={I.arrow} isLoading={phase === 'running'} onPress={launch}>{needsApproval ? 'Review and launch' : 'Launch plan'}</Button>}
        >
          {steps.map((s, i) => (
            <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel}
              owner={s.owner} revision={s.rev} selected={selected === s.id}
              onPress={phase === 'draft' ? () => setSelected(selected === s.id ? null : s.id) : undefined} />
          ))}
        </PlanCard>

        {selected === 'rollback' && (
          <section ref={reviewRef} key={nudge} className="hm-stack" data-nudge={nudge > 0 || undefined} aria-label="Approve the rollback">
            <AnswerCard
              icon={I.undo}
              title="Why Mitra points at CHG0031877"
              confidence={{ label: '92% match', tone: 'success' }}
              sources={[
                { id: 'CHG0031877', title: 'Gateway TLS config, eu-west-2', kind: 'Change' },
                { id: 'INC0087711', title: 'EU checkout 502s after TLS change', kind: 'Past incident' },
                { id: 'MON-4471', title: 'checkout-eu 5xx rate', kind: 'Monitor' },
              ]}
              footnote="Rollback takes about 3 minutes. The change can be re-applied after a fix."
              actions={needsApproval
                ? <><Button variant="ghost" size="sm" onPress={hold}>Hold, investigate first</Button><Button variant="highlight" size="sm" onPress={requestApproval} isDisabled={!!chain}>{chain ? 'Waiting for Dana…' : 'Request emergency approval'}</Button></>
                : <Button variant="ghost" size="sm" onPress={() => setSelected(null)}>Close</Button>}
            >
              <p>Errors started at <b>09:41</b>, three minutes after the change went out<Cite n={1} />. Only the EU gateway is affected, which is the only region that got it. The same change pattern caused <b>INC0087711</b> in August, fixed by a rollback in 4 minutes<Cite n={2} />.</p>
            </AnswerCard>
            <div className="hm-panel">
              <div className="hm-panel-head"><Eyebrow>Emergency approval</Eyebrow>{!needsApproval && <Tag tone="success">Approved</Tag>}</div>
              <ApprovalChain steps={approvals} label="Emergency change approval" />
            </div>
          </section>
        )}
        {sel && selected === 'comms' && (
          <div className="hm-review" data-tone="info" role="region" aria-label="Status page draft">
            <IconTile tone="neutral" size="lg">{I.megaphone}</IconTile>
            <div className="hm-review-text">
              <b>Some EU customers can’t complete checkout</b>
              <span>We’re seeing errors at checkout for some customers in Europe since 09:41 UTC. Our team is rolling back a recent change. Next update in 30 minutes.</span>
            </div>
            <div className="hm-review-actions"><Button variant="ghost" size="sm" iconStart={I.pen}>Edit</Button><Button variant="ghost" size="sm" onPress={() => setSelected(null)}>Close</Button></div>
          </div>
        )}
        {sel && selected === 'declare' && (
          <div className="hm-review" data-tone="info" role="region" aria-label="Step details">
            <IconTile tone="neutral" size="lg">{I.siren}</IconTile>
            <div className="hm-review-text">
              <b>Declare P1 and open a bridge</b>
              <span>Pages Aisha Khan (Payments SRE) and Tomás Ruiz (Network), starts a Zoom bridge, opens #inc-91234 and sets you as incident commander.</span>
            </div>
            <div className="hm-review-actions"><Button variant="ghost" size="sm" onPress={() => setSelected(null)}>Close</Button></div>
          </div>
        )}

        {changes && (
          <AnswerCard icon={I.route} title="3 changes in the last 2 hours" confidence={{ label: 'From the change table', tone: 'neutral' }} footnote="Only changes on services in the checkout path.">
            <DataTable
              columns={[{ key: 'id', label: 'Change' }, { key: 'what', label: 'What' }, { key: 'when', label: 'When', align: 'end' }, { key: 'risk', label: 'Link to errors', align: 'end' }]}
              rows={[
                { id: <span className="hm-mono">CHG0031877</span>, what: 'Gateway TLS config, eu-west-2', when: '09:38', risk: <Tag tone="danger">Strong</Tag> },
                { id: <span className="hm-mono">CHG0031869</span>, what: 'Feature flag: new basket UI (5%)', when: '08:55', risk: <Tag tone="neutral">Weak</Tag> },
                { id: <span className="hm-mono">CHG0031850</span>, what: 'CDN cache rules, global', when: '08:20', risk: <Tag tone="neutral">None</Tag> },
              ]}
            />
          </AnswerCard>
        )}

        <AskDock
          onSubmit={() => {}}
          onVoice={() => {}}
          isWorking={phase === 'running'}
          scope={{ icon: I.siren, label: 'INC0091234' }}
          sources={['ServiceNow', 'Datadog', 'PagerDuty']}
          tools={<button type="button" className="hm-iconbtn" aria-label="Attach a file">{I.clip}</button>}
          placeholder={phase === 'running' ? 'Add detail or change course…' : 'Ask about the incident, or tell Mitra what to change'}
          suggestions={<>
            <Chip icon={I.search} selected={selected === 'rollback'} onPress={() => setSelected(selected === 'rollback' ? null : 'rollback')}>Show the evidence</Chip>
            <Chip icon={I.route} selected={changes} onPress={() => setChanges((c) => !c)}>What changed in the last 2 hours?</Chip>
            <Chip icon={I.megaphone} selected={selected === 'comms'} onPress={() => setSelected(selected === 'comms' ? null : 'comms')} disabled={phase !== 'draft'}>Preview the customer update</Chip>
          </>}
        />
      </main>

      <aside className="hm-aside" aria-label="In this incident">
        <div className="hm-aside-head"><h2>In this incident</h2><Tag tone={phase === 'done' ? 'success' : 'danger'}>{phase === 'done' ? 'Mitigated' : 'P1 · Critical'}</Tag></div>
        <StatCard tone={phase === 'done' ? 'highlight' : 'panel'} eyebrow={phase === 'done' ? 'Recovering' : 'Customer impact'} title={phase === 'done' ? <>Checkout is back.<br />Monitoring for 1 hour.</> : <>EU checkout failing<br />for 1 in 5 customers.</>}>
          <Stat value={`${errorRate}%`} label="Error rate" />
          <Stat value={failed.toLocaleString('en-GB')} label="Failed checkouts" />
        </StatCard>
        <section className="hm-aside-sec">
          <Eyebrow>Details</Eyebrow>
          <KeyValueList items={[
            { label: 'Service', value: 'Checkout API (EU)' },
            { label: 'Config item', value: <span className="hm-mono">pay-gw-eu-west-2</span> },
            { label: 'Started', value: '09:41 UTC' },
            { label: 'Likely cause', value: phase === 'done' ? 'CHG0031877, rolled back' : 'CHG0031877 · 92% match', changed: phase === 'done' },
            { label: 'Commander', value: 'You' },
          ]} />
        </section>
        <section className="hm-aside-sec">
          <Eyebrow>On the bridge</Eyebrow>
          <TeamList teams={[
            { name: 'Payments SRE', role: 'Aisha Khan, on call', icon: I.server, state: teams[0] === 'waiting' ? 'idle' : teams[0] },
            { name: 'Network', role: 'Tomás Ruiz, on call', icon: I.route, state: teams[1] },
            { name: 'Comms', role: 'Status page and support', icon: I.megaphone, state: teams[2] },
          ]} />
        </section>
        <section className="hm-aside-sec">
          <Eyebrow>Timeline</Eyebrow>
          <ActivityFeed items={feed.slice(0, 6)} />
        </section>
        <ControlNote>Mitra can propose a rollback, but it only runs after an approved emergency change. Every step is written to INC0091234.</ControlNote>
      </aside>
    </>
  );
}

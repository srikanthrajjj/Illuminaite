import { useEffect, useState, type ReactNode } from 'react';
import { Button, PageHeader, Eyebrow, Stat, StatCard, KeyValueList, Chip, Tag, BarList, DataTable, type BarListItem } from '@illuminaite/react';
import { AskEcho, AgentByline, PlanCard, PlanStep, ControlNote, AskDock, AnswerCard, Cite, type PlanStepStatus } from '@illuminaite/ai';
import { I, useRun, type ScenarioProps } from '../shell';

/*
 * Data answers: a plain question about SLAs becomes a grounded answer with a chart,
 * a table view, a comparison, and a plan to fix the worst offender.
 */

interface Group { label: string; value: number; previous: number; tickets: number; breached: number; why: string }
const ALL: Group[] = [
  { label: 'Network L2', value: 30, previous: 14, tickets: 104, breached: 31, why: 'VPN drops after the client update' },
  { label: 'Service Desk EMEA', value: 22, previous: 9, tickets: 412, breached: 91, why: 'Monday backlog after the holiday' },
  { label: 'Identity and Access', value: 9, previous: 11, tickets: 188, breached: 17, why: 'Within target' },
  { label: 'Payments SRE', value: 6, previous: 7, tickets: 66, breached: 4, why: 'Within target' },
  { label: 'Facilities', value: 3, previous: 4, tickets: 97, breached: 3, why: 'Within target' },
];
const P1P2: Group[] = [
  { label: 'Network L2', value: 38, previous: 12, tickets: 21, breached: 8, why: 'Two VPN P2s waited overnight' },
  { label: 'Service Desk EMEA', value: 11, previous: 8, tickets: 27, breached: 3, why: 'Slight miss' },
  { label: 'Payments SRE', value: 8, previous: 0, tickets: 12, breached: 1, why: 'Within target' },
  { label: 'Identity and Access', value: 5, previous: 6, tickets: 19, breached: 1, why: 'Within target' },
  { label: 'Facilities', value: 0, previous: 0, tickets: 3, breached: 0, why: 'Within target' },
];
const TARGET = 10;

type StepId = 'rebalance' | 'kb' | 'notify';
interface Step { id: StepId; icon: ReactNode; title: string; detail: string; status: PlanStepStatus; statusLabel?: string; owner: string; rev: number }
const START: Step[] = [
  { id: 'rebalance', icon: I.route, title: 'Move 12 VPN tickets', detail: 'From Network L2 to Network L1, who own the VPN runbook', status: 'ready', owner: 'Network', rev: 0 },
  { id: 'kb', icon: I.book, title: 'Publish a known error', detail: 'KB draft: “VPN drops after client 5.2” with the workaround', status: 'review', owner: 'Knowledge', rev: 0 },
  { id: 'notify', icon: I.users, title: 'Tell the two managers', detail: 'Short note with the numbers and the plan, to Lena and Arjun', status: 'ready', owner: 'Illuminaite', rev: 0 },
];

export function SlaInsights({ onStatus }: ScenarioProps) {
  const r = useRun<Step>(START);
  const { steps, phase, progress, patch } = r;
  const [table, setTable] = useState(false);
  const [compare, setCompare] = useState(false);
  const [urgent, setUrgent] = useState(false);
  const [kbOpen, setKbOpen] = useState(false);
  const data = urgent ? P1P2 : ALL;
  const breaching = data.filter((g) => g.value > TARGET);
  const [top, second] = [data[0]!, data[1]!];
  const pending = steps.some((s) => s.status === 'review');

  useEffect(() => {
    onStatus(phase === 'running' ? { status: 'working', label: 'Running fixes' } : phase === 'done' ? { status: 'success', label: 'Fixes applied' } : { status: undefined, label: undefined });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const items: BarListItem[] = data.map((g) => ({
    label: g.label, value: g.value, previous: g.previous,
    flag: g.value > TARGET ? <Tag tone="danger">Breaching</Tag> : undefined,
    detail: <>{g.breached} of {g.tickets} tickets · {g.why}</>,
  }));
  const launch = () => {
    if (phase !== 'draft') return;
    if (pending) { setKbOpen(true); return; }
    setKbOpen(false);
    r.run({ labels: { rebalance: '12 moved', kb: 'Published', notify: 'Sent' } });
  };

  return (
    <>
      <main className="hm-main">
        <PageHeader eyebrow="Insight · Service levels" meta="Mon 1 – Sun 7 Dec" title="Who’s missing SLA this week?" subtitle="Ask in plain words. Illuminaite reads the records you can see and shows its working." />
        <AskEcho>Which teams are breaching SLA this week, and why?</AskEcho>
        <AgentByline context="Read 1,284 incidents and their SLA records">
          {phase === 'done' ? <>Done. 12 tickets moved, the known error is live, and both managers have the numbers. I’ll check the breach rate again on Wednesday.</> : <>Two groups are over the 10% target. Network L2 is the outlier, and most of it is one problem.</>}
        </AgentByline>

        <AnswerCard
          icon={I.chart}
          title={`${breaching.length} of ${data.length} groups are over the ${TARGET}% target`}
          confidence={{ label: 'Live data · 5 min ago', tone: 'neutral' }}
          sources={[
            { id: 'PRB-441', title: 'VPN drops after client 5.2', kind: 'Problem' },
            { id: 'incidents', title: 'Incidents, this week', kind: 'Dataset' },
            { id: 'sla-timers', title: 'SLA timers and targets', kind: 'Dataset' },
          ]}
          footnote={<>Breach rate = tickets past their resolution SLA ÷ tickets closed or open this week.{urgent ? ' Showing P1 and P2 only.' : ''}</>}
          actions={<Button variant="ghost" size="sm" iconEnd={I.ext}>Open as a report</Button>}
          visual={table
            ? <DataTable caption="Breach rate by assignment group"
                columns={[{ key: 'g', label: 'Group' }, { key: 't', label: 'Tickets', align: 'end' }, { key: 'b', label: 'Breached', align: 'end' }, { key: 'r', label: 'Rate', align: 'end' }, ...(compare ? [{ key: 'p', label: 'Last week', align: 'end' as const }] : [])]}
                rows={data.map((g) => ({ g: g.label, t: g.tickets, b: g.breached, r: <b>{g.value}%</b>, p: `${g.previous}%` }))} />
            : <BarList label="SLA breach rate by assignment group" items={items} format={(v) => `${v}%`} target={{ value: TARGET, label: 'Target 10%' }}
                showPrevious={compare} currentLabel="This week" previousLabel="Last week" />}
        >
          <p><b>Network L2</b> breached {top.breached} of {top.tickets} tickets. {urgent ? 'Two VPN P2s waited overnight without an owner.' : <>Most are VPN drops since client 5.2 rolled out on Tuesday<Cite n={1} />, and they sit in L2 although L1 owns the runbook.</>}</p>
          <p><b>Service Desk EMEA</b> is at {second.value}%, mostly Monday’s backlog after the holiday{compare ? `, up from ${second.previous}% last week` : ''}<Cite n={2} />.</p>
        </AnswerCard>

        <PlanCard
          title={phase === 'done' ? 'Fixes applied' : 'Get Network L2 back under target'}
          meta={['Suggested by Illuminaite', '3 actions', 'Est. breach rate after: 12%']}
          badge={phase === 'done' ? 'Done' : phase === 'running' ? 'Running' : 'Suggested'}
          noteIcon={I.clock}
          note={phase === 'done' ? 'Next check: Wednesday 09:00' : 'About 2 hours of triage saved'}
          progress={progress}
          action={phase === 'done'
            ? <Button variant="highlight" iconEnd={I.ext}>See what changed</Button>
            : <Button variant="highlight" iconEnd={I.arrow} isLoading={phase === 'running'} onPress={launch}>{pending ? 'Review and run' : 'Run fixes'}</Button>}
        >
          {steps.map((s, i) => (
            <PlanStep key={s.id} index={i + 1} icon={s.icon} title={s.title} detail={s.detail} status={s.status} statusLabel={s.statusLabel}
              owner={s.owner} revision={s.rev} selected={s.id === 'kb' && kbOpen} onPress={phase === 'draft' && s.id === 'kb' ? () => setKbOpen((o) => !o) : undefined} />
          ))}
        </PlanCard>

        {kbOpen && (
          <section className="hm-doc" aria-label="Knowledge article draft">
            <div className="hm-doc-head">
              <Eyebrow>Draft · Known error</Eyebrow>
              <Tag tone="warning">Visible to all employees</Tag>
            </div>
            <h3>VPN disconnects every few minutes after updating to client 5.2</h3>
            <dl>
              <dt>Symptoms</dt><dd>The VPN connects, then drops every 3 to 5 minutes. Started after the 5.2 update on Tuesday.</dd>
              <dt>Workaround</dt><dd>Open the VPN client, go to Settings, and turn off “Use UDP”. Reconnect. A fix is coming in 5.2.1.</dd>
              <dt>Linked</dt><dd><span className="hm-mono">PRB-441</span> · 41 incidents</dd>
            </dl>
            <div className="hm-review-actions">
              <Button variant="ghost" size="sm" iconStart={I.pen}>Edit</Button>
              <Button variant="highlight" size="sm" onPress={() => { patch('kb', { status: 'ready', statusLabel: 'Approved' }); setKbOpen(false); }}>Approve article</Button>
            </div>
          </section>
        )}

        <AskDock
          onSubmit={() => {}}
          onVoice={() => {}}
          isWorking={phase === 'running'}
          scope={{ icon: I.chart, label: 'SLA, this week' }}
          sources={['Illuminaite records', 'Slack']}
          placeholder="Ask a follow-up, like “only the EMEA desk”"
          suggestions={<>
            <Chip icon={I.table} selected={table} onPress={() => setTable((t) => !t)}>Show as a table</Chip>
            <Chip icon={I.compare} selected={compare} onPress={() => setCompare((c) => !c)}>Compare with last week</Chip>
            <Chip icon={I.filter} selected={urgent} onPress={() => setUrgent((u) => !u)}>Only P1 and P2</Chip>
          </>}
        />
      </main>

      <aside className="hm-aside" aria-label="About this answer">
        <div className="hm-aside-head"><h2>About this answer</h2></div>
        <StatCard eyebrow="This week" title={<>{urgent ? '82' : '1,284'} tickets.<br />{urgent ? '13' : '146'} breached.</>}>
          <Stat value={urgent ? '16%' : '11%'} label="Overall breach rate" />
          <Stat value={phase === 'done' ? 35 : 47} label="At risk in 24 h" />
        </StatCard>
        <section className="hm-aside-sec">
          <Eyebrow>How it was worked out</Eyebrow>
          <KeyValueList items={[
            { label: 'Data', value: 'Incidents, SLA timers' },
            { label: 'Period', value: 'Mon 1 – Sun 7 Dec' },
            { label: 'Target', value: 'Under 10% breached' },
            { label: 'Priority', value: urgent ? 'P1 and P2' : 'All', changed: urgent },
            { label: 'Left out', value: 'HR cases (you can’t see them)' },
          ]} />
        </section>
        <ControlNote>Illuminaite only reads records you’re allowed to see, and shows the query behind every number. Nothing changes until you run the fixes.</ControlNote>
      </aside>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Button, PageHeader, Eyebrow, Stat, StatCard, KeyValueList, Chip, Tag, IconTile } from '@illuminaite/react';
import { AskEcho, AgentByline, ControlNote, AskDock, AnswerCard, ApprovalChain, Cite, type ApprovalStepData, type ApprovalState } from '@illuminaite/ai';
import { I, useTimers, type ScenarioProps } from '../shell';

/*
 * Access request: a question gets a policy answer with sources, then a pre-filled request
 * whose approval chain moves live once it is submitted.
 */

type Phase = 'draft' | 'submitted' | 'done';

export function AccessRequest({ onStatus }: ScenarioProps) {
  const at = useTimers();
  const [phase, setPhase] = useState<Phase>('draft');
  const [days, setDays] = useState(30);
  const [edit, setEdit] = useState(false);
  const [peers, setPeers] = useState(false);
  const [chain, setChain] = useState<ApprovalState[]>([]);

  const steps: ApprovalStepData[] = [
    { id: 'you', name: 'You', role: 'Requested', initials: 'SR', state: phase === 'draft' ? 'current' : 'done', time: phase === 'draft' ? undefined : '10:31' },
    { id: 'mgr', name: 'Jordan Lee', role: 'Your manager', initials: 'JL', state: chain[0] ?? 'pending', time: chain[0] === 'done' ? '10:33' : 'Usually 1 h' },
    { id: 'own', name: 'Mei Tan', role: 'Salesforce owner · Sales Ops', initials: 'MT', state: chain[1] ?? 'pending', time: chain[1] === 'done' ? '10:36' : 'Usually 3 h' },
    ...(edit ? [{ id: 'sec', name: 'Security review', role: 'Edit access to customer data', icon: I.shield, state: chain[2] ?? 'pending', time: chain[2] === 'done' ? '10:38' : 'Usually 1 day' } as ApprovalStepData] : []),
    { id: 'prov', name: 'Okta', role: 'Adds you to the Salesforce app', icon: I.key, state: chain[edit ? 3 : 2] ?? 'pending', time: chain[edit ? 3 : 2] === 'done' ? '10:39' : 'Automatic' },
  ];

  useEffect(() => {
    onStatus(phase === 'submitted' ? { status: 'working', label: 'Waiting on approvals' } : phase === 'done' ? { status: 'success', label: 'Access ready' } : { status: 'attention', label: 'Ready to submit' });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    setPhase('submitted');
    const n = edit ? 4 : 3;
    const seq: ApprovalState[] = Array(n).fill('pending');
    seq[0] = 'current';
    setChain([...seq]);
    for (let i = 0; i < n; i++) {
      at(1800 * (i + 1), () => setChain((c) => c.map((s, j) => (j === i ? 'done' : j === i + 1 ? 'current' : s))));
    }
    at(1800 * n + 300, () => setPhase('done'));
  };

  const request = [
    { label: 'Item', value: 'Salesforce · Standard user' },
    { label: 'Access', value: edit ? 'Read and edit' : 'Read only', changed: edit },
    { label: 'For', value: `${days} days`, changed: days !== 30 },
    { label: 'Ends', value: days === 30 ? 'Thu 7 Jan' : 'Tue 22 Dec', changed: days !== 30 },
    { label: 'Reason', value: 'Q1 SOX audit of renewals' },
    { label: 'Cost centre', value: <span className="hm-mono">CC-4410</span> },
  ];
  const message = phase === 'done'
    ? <>You’re in. Salesforce is on your Okta dashboard now, and access ends on {days === 30 ? '7 January' : '22 December'}. I’ll remind you two days before.</>
    : phase === 'submitted'
      ? <>Submitted as <b className="hm-mono">REQ-4910</b>. Jordan has it now. I’ll keep this updated, you don’t need to chase anyone.</>
      : <>Yes. Audit access is read only and needs two approvals. I’ve filled in the request from your profile and the audit ticket, so you only need to check it.</>;

  return (
    <>
      <main className="hm-main">
        <PageHeader eyebrow="Request · Software access" meta="Today, 10:30" title="Salesforce for the Q1 audit." subtitle="One question. Illuminaite finds the policy, fills the form and follows up for you." />
        <AskEcho>I need Salesforce access for the Q1 audit. What do I need to do?</AskEcho>
        <AgentByline context="Checked the access policy and the app catalog" state={phase === 'submitted' ? 'working' : 'idle'}>{message}</AgentByline>

        <AnswerCard
          icon={I.book}
          title={edit ? 'Edit access needs a security review' : 'Audit access is read only, for up to 90 days'}
          confidence={{ label: 'From policy', tone: 'success' }}
          sources={[
            { id: 'KB-1204', title: 'Requesting access to Salesforce', kind: 'Knowledge' },
            { id: 'AP-07', title: 'Access to customer data', kind: 'Policy' },
            { id: 'CAT-1182', title: 'Salesforce · Standard user', kind: 'Catalog' },
          ]}
        >
          <p>Auditors get <b>read-only</b> access to accounts, opportunities and contracts<Cite n={1} />. It needs your manager and the app owner to approve, and ends automatically<Cite n={2} />.{edit && <> Editing customer records also needs <b>Security</b> to sign off, which usually takes a day.</>}</p>
        </AnswerCard>

        <section className="hm-form" aria-label="Your request">
          <header className="hm-form-head">
            <IconTile tone="panel" size="md">{I.key}</IconTile>
            <div className="hm-form-title"><b>Your request</b><span>{phase === 'draft' ? 'Filled in by Illuminaite. Check it, then submit.' : <>Submitted · <span className="hm-mono">REQ-4910</span></>}</span></div>
            <Tag tone={phase === 'done' ? 'success' : phase === 'submitted' ? 'highlight' : 'neutral'}>{phase === 'done' ? 'Access granted' : phase === 'submitted' ? 'In approval' : 'Draft'}</Tag>
          </header>
          <div className="hm-form-grid">
            <KeyValueList items={request} />
            <div className="hm-form-chain">
              <Eyebrow>Who approves</Eyebrow>
              <ApprovalChain steps={steps} label="Approvals for this request" />
            </div>
          </div>
          <footer className="hm-form-foot">
            <span className="hm-form-note">{phase === 'draft' ? 'You can withdraw it any time before access is granted.' : phase === 'done' ? 'Open Okta to sign in to Salesforce.' : 'Approvers are notified in Slack and email.'}</span>
            {phase === 'draft' && <Button variant="highlight" iconEnd={I.arrow} onPress={submit}>Submit request</Button>}
            {phase === 'submitted' && <Button variant="ghost" isDisabled>Waiting on approvals…</Button>}
            {phase === 'done' && <Button variant="highlight" iconEnd={I.ext}>Open Salesforce</Button>}
          </footer>
        </section>

        {peers && (
          <div className="hm-review" data-tone="info" role="region" aria-label="Who else has this">
            <IconTile tone="neutral" size="lg">{I.users}</IconTile>
            <div className="hm-review-text">
              <b>6 people in Internal Audit have this access</b>
              <span>All read only. Priya Nair and Ben Cho set it up for the Q4 audit and can show you the saved views.</span>
            </div>
            <div className="hm-review-actions"><Button variant="ghost" size="sm" onPress={() => setPeers(false)}>Close</Button></div>
          </div>
        )}

        <AskDock
          onSubmit={() => {}}
          onVoice={() => {}}
          isWorking={phase === 'submitted'}
          workingLabel="Waiting on approvals. Ask anything meanwhile."
          scope={{ icon: I.key, label: 'Salesforce access' }}
          sources={['Okta', 'Salesforce', 'Slack']}
          placeholder="Ask a follow-up, or change the request"
          suggestions={<>
            <Chip icon={I.clock} selected={days === 14} onPress={() => setDays((d) => (d === 30 ? 14 : 30))} disabled={phase !== 'draft'}>Make it 14 days</Chip>
            <Chip icon={I.pen} selected={edit} onPress={() => setEdit((e) => !e)} disabled={phase !== 'draft'}>I need edit access</Chip>
            <Chip icon={I.users} selected={peers} onPress={() => setPeers((p) => !p)}>Who else has this?</Chip>
          </>}
        />
      </main>

      <aside className="hm-aside" aria-label="In this request">
        <div className="hm-aside-head"><h2>In this request</h2></div>
        <StatCard eyebrow={phase === 'done' ? 'Done' : 'Typical wait'} title={phase === 'done' ? <>Approved in 8 minutes.<br />No chasing needed.</> : <>{edit ? 'About a day' : 'About 4 hours'}<br />from submit to access.</>}>
          <Stat value={edit ? 3 : 2} label="Approvals" />
          <Stat value={phase === 'done' ? steps.length : steps.filter((s) => s.state === 'done').length} label="Done" />
        </StatCard>
        <section className="hm-aside-sec">
          <Eyebrow>Filled in from</Eyebrow>
          <KeyValueList items={[
            { label: 'Your profile', value: 'Internal Audit · Jordan Lee' },
            { label: 'Audit ticket', value: <span className="hm-mono">AUD-2291</span> },
            { label: 'Policy', value: <span className="hm-mono">AP-07</span> },
          ]} />
        </section>
        <ControlNote>Illuminaite fills in the form, but people approve access. Nothing is granted without the approvals above.</ControlNote>
      </aside>
    </>
  );
}

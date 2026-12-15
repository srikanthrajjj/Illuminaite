import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Chip, IconTile, Tag, type TagTone } from '@illuminaite/react';
import { AskEcho, AgentByline, AgentMark } from '@illuminaite/ai';
import { I } from '../home/shell';
import { CASES, CALL, type Case } from './data';
import { useApp, type Lens } from './store';
import { Brief, Inbox, LensHead, Meter, Steps } from './parts';

/* ================================================================ The thinking */

const SHIFTS: [string, string, string][] = [
  ['Tickets', 'Intents', 'People state the outcome they need. The platform works out whether that means an incident, a request, a change or nothing at all, and plans the work.'],
  ['Modules', 'Lenses', 'One surface, shaped to each person. An employee sees their day; an operations lead sees services; a CIO sees outcomes. Nobody navigates the software’s internal structure.'],
  ['Queues', 'Agents with oversight', 'Specialist AI agents investigate and act within guardrails. People approve what matters, handle exceptions and improve services.'],
  ['Configuration', 'Conversation', 'Administrators describe what they want. The platform builds, tests and publishes it, then monitors its own configuration and fixes drift.'],
  ['SLAs', 'Outcomes', 'Success is employee hours given back, incidents prevented and cost to serve, not tickets closed on time.'],
];
const TOUR: [Lens, string, string, string, 'ok' | 'warn'][] = [
  ['home', 'Intelligent home', 'Priya’s day, already sorted', 'Buildable now', 'ok'],
  ['concierge', 'AI service concierge', '“My laptop is slow and I present in an hour”', 'Buildable now', 'ok'],
  ['workbench', 'Service desk workbench', 'A briefed, ranked queue instead of a ticket list', 'Buildable now', 'ok'],
  ['command', 'Operations command', 'Service health without the modules', 'Buildable now', 'ok'],
  ['situations', 'Situations, not tickets', '37 reports become one situation with a cause', 'Partly: correlation now, autonomous fixes need guardrails', 'warn'],
  ['agents', 'Agent workspace', 'A digital workforce, supervised', 'Buildable now, with human approval', 'ok'],
  ['change', 'Intelligent change', 'Describe a change, get a governed plan', 'Buildable now', 'ok'],
  ['platform', 'Self-maintaining platform', 'Build by conversation; the platform tidies itself', 'Partly: self-maintenance needs R&D', 'warn'],
  ['briefing', 'Executive briefing', 'What is happening, why it matters, what to do', 'Buildable now', 'ok'],
];

export function ThinkingLens() {
  const { go } = useApp();
  return (
    <div className="ap-page">
      <section className="in-hero">
        <div>
          <p className="in-eyebrow">Illuminaite · working name “Intent”</p>
          <h1 className="in-h1">What if the ticket was never the point?</h1>
          <p className="in-lead">Traditional ITSM is built around the records IT needs to manage its work. Illuminaite is built around the outcome a person needs, and lets specialist AI agents, people and workflows deliver it. Employees never see a module. IT teams supervise rather than process. The platform looks after itself.</p>
          <div className="it-row"><Button variant="highlight" iconEnd={I.arrow} onPress={() => go('home')}>Start the tour</Button><Button variant="secondary" onPress={() => go('concierge')}>Try the concierge</Button></div>
        </div>
        <div className="in-flow" aria-label="How an intent flows">
          <ul className="in-flow-col">
            <li><b>“My laptop is slow and I present in an hour”</b><span>Priya, in plain words</span></li>
            <li><b>Disk above 95% on 38 laptops</b><span>Telemetry, before anyone notices</span></li>
            <li><b>New starter confirmed for Monday</b><span>HR system event</span></li>
          </ul>
          <span className="in-flow-arr" aria-hidden>{I.arrow}</span>
          <div className="in-flow-core"><AgentMark size="lg" /><b>Intent engine</b><span>Understands the outcome, plans the work, assigns agents and people, verifies the result</span></div>
          <span className="in-flow-arr" aria-hidden>{I.arrow}</span>
          <ul className="in-flow-col">
            <li><b>Device Doctor</b><span>AI agent · acts</span></li>
            <li><b>Access agent</b><span>AI agent · within policy</span></li>
            <li><b>Jordan, service desk</b><span>Person · exceptions only</span></li>
            <li><b>Onboarding flow</b><span>Built by conversation</span></li>
          </ul>
          <p className="in-flow-out">Outcome delivered, measured in time given back, and fed back so the next one is faster.</p>
        </div>
      </section>

      <section className="it-card" aria-labelledby="in-shifts">
        <div className="it-card-head"><h2 id="in-shifts">Five shifts away from traditional ITSM</h2></div>
        <table className="it-table in-shifts">
          <thead><tr><th>From</th><th>To</th><th>What it means</th></tr></thead>
          <tbody>{SHIFTS.map(([a, b, c]) => <tr key={a}><td className="in-from">{a}</td><td><b>{b}</b></td><td>{c}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="in-sec" aria-labelledby="in-tour">
        <h2 id="in-tour" className="in-h2">The tour</h2>
        <div className="in-tour">
          {TOUR.map(([id, t, d, f, tone]) => (
            <button key={id} type="button" className="in-tour-card" onClick={() => go(id)}>
              <Tag tone={tone === 'ok' ? 'success' : 'warning'}>{f}</Tag>
              <b>{t}</b><span>{d}</span>
            </button>
          ))}
        </div>
        <p className="ap-src">Brightwater Foundation is a fictional UK charity with 2,400 staff in London, Manchester and Glasgow. Every figure and AI response here is simulated to show the experience; none comes from a live system. Outcome figures are illustrative ambitions, not performance claims.</p>
      </section>
    </div>
  );
}

/* ================================================================ Home: Priya */

export function HomeLens() {
  const { tom, s204, approveTom, declineTom, go, setPendingAsk, laptopFixed, now } = useApp();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const ask = (text: string) => { if (!text.trim()) return; setPendingAsk(text.trim()); go('concierge'); };
  const mark = (k: string) => setDone((s) => new Set(s).add(k));
  const needs = (s204 !== 'fixed' ? 1 : 0) + (tom.status === 'approval' ? 1 : 0);

  return (
    <div className="ap-page">
      <div className="in-home-top">
        <LensHead eyebrow="Thursday 3 December · Manchester office" title="Good morning, Priya.">
          <p className="in-sub">{needs ? `${needs === 1 ? 'One thing is' : 'Two things are'} worth your attention. Everything else is handled.` : 'Nothing needs you. Everything is handled.'}</p>
        </LensHead>
        <div className="in-device">
          <span className="in-ring" style={{ ['--v' as string]: laptopFixed ? 94 : 82 }}><b>{laptopFixed ? 94 : 82}</b></span>
          <span><b>Your laptop</b><small>{laptopFixed ? `Healthy · fixed at ${now}` : 'Healthy · cleaned up at 07:10'}</small><small>Latitude 7440 · Windows 11</small></span>
        </div>
      </div>
      <Inbox who="priya" />
      <Brief>Overnight I fixed two things on your laptop, tested Board room 2 for your 14:00 and removed a phishing email aimed at you. {s204 === 'fixed' ? 'Salesforce was slow in Manchester this morning; it’s fixed now.' : 'Salesforce is slow in Manchester, so I’ve prepared a workaround for your 11:00 call.'} {tom.status === 'approval' ? 'The only thing I can’t do for you is approve Tom’s licence.' : ''}</Brief>

      <form className="in-ask" onSubmit={(e: FormEvent) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need? Describe it however you like." aria-label="What do you need?" />
        <Button type="submit" variant="highlight">Ask</Button>
        <div className="in-chips">
          {['My laptop is running slowly, and I have an important presentation in an hour', 'Got a new phone and now I can’t sign in', 'I need access to the donor database', 'The printer on floor 3 isn’t working'].map((c) => <Chip key={c} onPress={() => ask(c)}>{c}</Chip>)}
        </div>
      </form>

      <div className="ap-two">
        <div className="it-col">
          <section className="it-card" aria-labelledby="in-needs">
            <div className="it-card-head"><h2 id="in-needs">Needs you</h2><span className="hm-grow" /><span className="it-count">{needs}</span></div>
            <article className="in-need">
              <IconTile size="sm" tone={s204 === 'fixed' ? 'success' : 'warning'}>{s204 === 'fixed' ? I.check : I.pulse}</IconTile>
              <div>
                <h3>{s204 === 'fixed' ? 'Salesforce is back to normal in Manchester.' : 'Salesforce is slow in Manchester. We’re already fixing it.'}</h3>
                <p>{s204 === 'fixed' ? 'Fixed in 4 minutes once IT Operations approved it. Nothing for you to do.' : '212 people are affected and a likely cause has been found. Your 11:00 donor call uses Salesforce, so I’ve exported today’s call sheet so you aren’t blocked.'}</p>
                {s204 !== 'fixed' && <div className="it-row"><Button size="sm" variant="secondary" onPress={() => mark('sheet')}>{done.has('sheet') ? 'Call sheet opened' : 'Open call sheet'}</Button><Button size="sm" variant="ghost" onPress={() => go('situations')}>Follow the fix</Button></div>}
              </div>
            </article>
            <article className="in-need">
              <IconTile size="sm" tone="highlight">{I.users}</IconTile>
              <div>
                <h3>{tom.status === 'approval' ? 'Approve Tom Reid’s software' : 'Tom Reid starts Monday'}</h3>
                {tom.status === 'approval'
                  ? <><p>Tom starts Monday. His laptop, email and Teams are set by role. Raiser’s Edge is a paid licence (£38 a month), so it needs your OK.</p>
                      <div className="it-row"><Button size="sm" variant="highlight" onPress={approveTom}>Approve</Button><Button size="sm" variant="secondary" onPress={declineTom}>Not needed yet</Button></div></>
                  : <><Steps steps={tom.steps} /><p className="ap-last"><b>{tom.updates.at(-1)!.time}</b> {tom.updates.at(-1)!.text}</p></>}
              </div>
            </article>
          </section>

          <section className="it-card" aria-labelledby="in-handled">
            <div className="it-card-head"><h2 id="in-handled">Handled while you were away</h2></div>
            <ul className="in-done">
              {[['Cleared 11 GB on your laptop at 07:10', 'You allowed automatic clean-ups in March. Start-up is 40% faster.'],
                ['Board room 2 is ready for your 14:00', 'Display firmware updated overnight. HDMI and Teams Room both tested.'],
                ['Removed a fake JustGiving email from 46 inboxes', 'You received it too. Nothing was clicked.']].map(([t, d]) => <li key={t}><span className="in-ok">{I.check}</span><span><b>{t}</b><small>{d}</small></span></li>)}
            </ul>
          </section>
        </div>

        <div className="it-col">
          <section className="it-card" aria-labelledby="in-pred">
            <div className="it-card-head"><h2 id="in-pred">Illuminaite predicts</h2><span className="hm-grow" /><Tag tone="highlight">From your patterns</Tag></div>
            <ul className="in-pred">
              {([['bat', 'Your battery is at 71% health and falling', 'A replacement in March avoids a mid-appeal failure.', 84, 'Book replacement'],
                ['re', 'You’ll want Raiser’s Edge reports for the January appeal', 'You requested them in early January last year.', 76, 'Request now'],
                ['room', 'Board room 2’s Teams Room may need a restart', 'Firmware updates have caused a freeze there twice.', 62, 'Auto-fix at 13:40']] as const).map(([k, t, d, c, a]) => (
                <li key={k}>
                  <b>{t}</b><small>{d}</small>
                  <div className="in-pred-f"><Meter value={c} label={`${c}% confident`} /><span>{c}% confident</span><Button size="sm" variant={done.has(k) ? 'ghost' : 'secondary'} onPress={() => mark(k)}>{done.has(k) ? 'Done' : a}</Button></div>
                </li>
              ))}
            </ul>
          </section>
          <section className="it-card" aria-labelledby="in-day">
            <div className="it-card-head"><h2 id="in-day">Your day</h2></div>
            <ul className="in-day">
              <li><time>11:00</time><span><b>Donor call with the Hartley Trust</b><small>{s204 === 'fixed' ? 'Salesforce is fine again' : 'Salesforce workaround ready'}</small></span></li>
              <li><time>14:00</time><span><b>Board presentation · Board room 2</b><small>Room tested · laptop check at 13:30</small></span></li>
              <li><time>16:30</time><span><b>1:1 with Tom (pre-start)</b><small>{tom.status === 'done' ? 'Tom is all set for Monday' : 'Nothing for IT to do'}</small></span></li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Concierge */

type Tone = 'ok' | 'warn' | 'bad' | 'ai' | undefined;
interface Msg { id: number; who: 'me' | 'ai'; body: ReactNode; working?: boolean }
interface PStep { t: string; d: string; s: 'done' | 'run' | '' }
interface Ev { title: string; rows: [string, string, Tone][] }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function ConciergeLens() {
  const { pendingAsk, setPendingAsk, markLaptopFixed, log, tom, approveTom, go } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [choices, setChoices] = useState<string[] | null>(null);
  const [plan, setPlan] = useState<PStep[]>([]);
  const [pstate, setPstate] = useState<[string, TagTone]>(['Waiting', 'neutral']);
  const [evid, setEvid] = useState<Ev[]>([]);
  const [compare, setCompare] = useState<null | boolean>(null);
  const [q, setQ] = useState('');
  const run = useRef(0);
  const resolver = useRef<((v: string) => void) | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => () => { run.current++; }, []);
  useEffect(() => { thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: 'smooth' }); }, [msgs, choices]);

  const alive = (id: number) => run.current === id;
  const me = (body: ReactNode) => setMsgs((m) => [...m, { id: Math.random(), who: 'me', body }]);
  const say = async (id: number, body: ReactNode, wait = 1000) => {
    const k = Math.random();
    setMsgs((m) => [...m, { id: k, who: 'ai', body: null, working: true }]);
    await sleep(wait); if (!alive(id)) return false;
    setMsgs((m) => m.map((x) => (x.id === k ? { ...x, body, working: false } : x)));
    return true;
  };
  const choose = (opts: string[]) => new Promise<string>((res) => { setChoices(opts); resolver.current = (v) => { setChoices(null); me(v); res(v); }; });
  const evidence = async (id: number, title: string, rows: [string, string, Tone][]) => {
    setEvid((e) => [...e, { title, rows: [] }]);
    for (const r of rows) {
      await sleep(380); if (!alive(id)) return false;
      setEvid((e) => e.map((g, i) => (i === e.length - 1 ? { ...g, rows: [...g.rows, r] } : g)));
    }
    return true;
  };
  const P = (steps: PStep[], state: [string, TagTone]) => { setPlan(steps.map((s) => ({ ...s }))); setPstate(state); };

  async function laptop(id: number) {
    const S: PStep[] = [
      { t: 'Understand', d: 'Restore laptop performance before 14:00', s: 'run' },
      { t: 'Investigate', d: 'Telemetry, recent changes, similar devices', s: '' },
      { t: 'Fix', d: 'Actions you’ve allowed, or approve now', s: '' },
      { t: 'Verify and follow up', d: 'Measure the result; check again at 13:45', s: '' },
    ];
    P(S, ['Understanding', 'highlight']);
    if (!await say(id, <>Understood: an hour until you present, so I’ll stick to fixes that are quick and safe. I can already see your laptop (Latitude 7440, BW-LT-0412). One question so I prioritise the right things: what will you present from?</>, 1100)) return;
    await choose(['PowerPoint and Teams', 'Browser only', 'Not sure']); if (!alive(id)) return;
    S[0] = { ...S[0]!, s: 'done', d: 'Restore performance before 14:00 · PowerPoint and Teams matter most' }; S[1]!.s = 'run'; P(S, ['Investigating', 'highlight']);
    if (!await evidence(id, 'What I checked (live device data)', [['CPU', '94%', 'bad'], ['Teams (cache 3.1 GB)', '41% CPU', 'warn'], ['OneDrive re-syncing 6,200 files', '33% CPU', 'warn'], ['Memory', '15.1 of 16 GB', 'warn'], ['Disk free', '3.8 GB', 'bad'], ['Restart pending for update', '9 days', 'warn'], ['Wider issue? 412 similar laptops', 'No', 'ok']])) return;
    if (!await say(id, <>
      Found it. Three things are fighting for your laptop: an oversized Teams cache, OneDrive re-syncing 6,200 files, and a nearly full disk. A restart has also been pending for 9 days. This isn’t a hardware fault and doesn’t need an engineer. Here’s what I’ll do:
      <span className="in-acts">{[['Clear the Teams cache', 'Allowed'], ['Pause OneDrive sync until 15:00', 'Allowed'], ['Clear 11 GB of temporary files', 'Allowed'], ['Move the Windows update to 18:00 tonight', 'Allowed'], ['Restart now (about 2 minutes). Your files are saved to OneDrive first.', 'Needs your OK']].map(([t, p]) => <span key={t} className="in-act"><span>{t}</span><Tag tone={p === 'Allowed' ? 'success' : 'warning'}>{p}</Tag></span>)}</span>
    </>, 1300)) return;
    const r = await choose(['Go ahead, including the restart', 'Skip the restart']); if (!alive(id)) return;
    S[1] = { ...S[1]!, s: 'done', d: 'Teams cache, OneDrive re-sync, full disk, pending restart' }; S[2]!.s = 'run'; P(S, ['Fixing', 'highlight']);
    const acts = ['Teams cache cleared', 'OneDrive paused until 15:00', '11.2 GB freed', 'Update moved to 18:00'];
    if (!/skip/i.test(r)) acts.push('Restarted and signed back in');
    if (!await evidence(id, 'Actions taken', acts.map((x) => [x, 'Done', 'ok']))) return;
    S[2] = { ...S[2]!, s: 'done', d: `${acts.length} actions · nothing needed an engineer` }; S[3]!.s = 'run'; P(S, ['Verifying', 'highlight']);
    if (!await evidence(id, 'After', [['CPU', '23%', 'ok'], ['Memory', '7.9 of 16 GB', 'ok'], ['Disk free', '15 GB', 'ok'], ['PowerPoint opens in', '2.1 s (was 19 s)', 'ok']])) return;
    S[3] = { ...S[3]!, s: 'done', d: 'Back to normal · I’ll check again at 13:45' }; P(S, ['Resolved', 'success']);
    if (!await evidence(id, 'Outcome', [['Time to resolve', '6 min', 'ok'], ['Tickets raised', '0', undefined], ['People involved', '0', undefined], ['Learning shared', '38 laptops, same pattern', 'ai']])) return;
    markLaptopFixed();
    await say(id, <>
      All done in 6 minutes. PowerPoint now opens in about 2 seconds instead of 19. Just in case, I’ve reserved a backup laptop at Manchester reception with your deck already synced. I’ll check your laptop again at 13:45, before you head to Board room 2.
      <span className="in-learn">Device Doctor spotted the same Teams cache pattern on 38 Fundraising laptops and has proposed fixing them all overnight. Marcus approves that in Agents.</span>
    </>);
    setCompare(false);
  }

  async function signin(id: number) {
    const S: PStep[] = [
      { t: 'Understand', d: 'New phone; sign-in codes still go to the old one', s: 'done' },
      { t: 'Verify it’s you', d: 'HR record and a code to your personal email', s: 'run' },
      { t: 'Move sign-in to the new phone', d: '', s: '' },
      { t: 'Confirm', d: '', s: '' },
    ];
    P(S, ['Checking', 'highlight']);
    if (!await say(id, <>That happens after a new phone. You’re asking from your laptop, which is still signed in, so I can check it’s really you without a call. It takes about 2 minutes.</>)) return;
    if (!await evidence(id, 'Identity check', [['Signed-in device', 'BW-LT-0412, yours', 'ok'], ['HR record', 'Matches', 'ok'], ['Code to personal email', 'Entered correctly', 'ok']])) return;
    S[1]!.s = 'done'; S[2] = { ...S[2]!, s: 'run', d: 'Old phone removed · QR code sent' }; P(S, ['Fixing', 'highlight']);
    if (!await evidence(id, 'Actions taken', [['Old phone removed from MFA', 'Done', 'ok'], ['QR code sent to your personal email', 'Done', 'ok']])) return;
    S[2]!.s = 'done'; S[3] = { ...S[3]!, s: 'done', d: 'Signed in on the new phone' }; P(S, ['Resolved', 'success']);
    log('Access agent', 'Re-enrolled MFA for Priya Shah after a phone upgrade', true);
    await say(id, <>All sorted. Scan the QR code I sent to your personal email with the new phone, and you’re in. Your old phone can no longer approve sign-ins. No ticket, and nobody had to call you.</>);
  }

  async function access(id: number) {
    P([{ t: 'Understand', d: 'Access to Raiser’s Edge (donor database)', s: 'done' }, { t: 'Check policy', d: 'Fundraising Leads get it by role', s: 'run' }, { t: 'Provision', d: '', s: '' }], ['Checking', 'highlight']);
    if (!await evidence(id, 'Policy check', [['Your role', 'Fundraising Lead', undefined], ['Role policy', 'Pre-approved', 'ok'], ['Licences free', '4 of 120', 'ok']])) return;
    P([{ t: 'Understand', d: 'Access to Raiser’s Edge (donor database)', s: 'done' }, { t: 'Check policy', d: 'Pre-approved for your role', s: 'done' }, { t: 'Provision', d: 'Licence assigned · sign-in link sent', s: 'done' }], ['Done', 'success']);
    log('Access agent', 'Gave Priya Shah Raiser’s Edge by role policy', true);
    await say(id, <>Raiser’s Edge is pre-approved for Fundraising Leads, so nobody needs to sign this off. I’ve assigned a licence and you’ll get a sign-in link by email within about 10 minutes. No ticket, no approval chain. Logged for the audit trail, and IT can undo it.</>);
  }

  async function starter(id: number) {
    P([{ t: 'Understand', d: 'New starter: Tom Reid, Monday', s: 'done' }, { t: 'Plan', d: 'Laptop, identity, software by role', s: 'done' }, { t: 'In progress', d: `${tom.steps.filter((s) => s.state === 'done').length} of 5 steps complete`, s: tom.status === 'done' ? 'done' : 'run' }], [tom.status === 'done' ? 'Done' : 'In progress', tom.status === 'done' ? 'success' : 'highlight']);
    if (tom.status === 'approval') {
      if (!await say(id, <>Tom Reid’s set-up is already under way. HR confirmed his start on Monday, so his laptop is imaged and his email and Teams are ready. One thing needs you: Raiser’s Edge is a paid licence (£38 a month).</>)) return;
      await choose(['Approve the licence']); if (!alive(id)) return;
      approveTom();
      await say(id, <>Approved. The Access agent is assigning it now, and Device Doctor will check his laptop before the courier collects it on Friday. I’ll tell you if anything needs you.</>);
    } else {
      await say(id, <>Tom Reid’s set-up is {tom.status === 'done' ? 'complete. Everything is ready for Monday 08:30.' : `in progress: ${tom.updates.at(-1)!.text}`}</>);
    }
  }

  async function printer(id: number) {
    P([{ t: 'Understand', d: 'Floor 3 printer, Manchester', s: 'done' }, { t: 'Investigate', d: 'Device status', s: 'done' }, { t: 'Resolve', d: 'Toner ordered · redirect set', s: 'done' }], ['Handled', 'success']);
    await say(id, <>The floor 3 printer is out of toner. Device Doctor ordered some yesterday and it arrives Friday. Until then I’ve added the floor 2 printer to your laptop. It’s 20 metres from your desk, by the kitchen.</>);
  }

  async function general(id: number, text: string) {
    P([{ t: 'Understand', d: `“${text.slice(0, 60)}”`, s: 'done' }, { t: 'Match', d: 'No safe automatic fix found', s: 'done' }, { t: 'Hand over', d: 'Jordan Ellis, service desk, with full context', s: 'run' }], ['With a person', 'warning']);
    await say(id, <>I couldn’t find a safe automatic fix for this, so I’ve handed it to Jordan on the service desk with everything I know: your device, what you said and what I’ve already checked. You won’t need to repeat yourself. Jordan usually picks these up within 20 minutes, and I’ll keep you posted here.</>);
  }

  const converse = (text: string) => {
    const id = ++run.current;
    setMsgs([]); setEvid([]); setChoices(null); setCompare(null);
    me(text);
    if (/slow|laptop|present|sluggish|freez/i.test(text)) laptop(id);
    else if (/phone|sign ?in|mfa|authenticator|code/i.test(text)) signin(id);
    else if (/access|database|raiser|permission|licen/i.test(text)) access(id);
    else if (/starter|onboard|new hire|tom/i.test(text)) starter(id);
    else if (/print/i.test(text)) printer(id);
    else general(id, text);
  };
  useEffect(() => { if (pendingAsk) { const p = pendingAsk; setPendingAsk(null); setTimeout(() => converse(p), 250); } }, [pendingAsk]); // eslint-disable-line react-hooks/exhaustive-deps

  const DEMO = 'My laptop is running slowly, and I have an important presentation in an hour';
  return (
    <div className="ap-page">
      <LensHead eyebrow="Concierge" title="Describe what you need, in your own words.">
        <p className="in-sub">Talking to Priya · knows her laptop, role, calendar and permissions. No categories, no forms.</p>
      </LensHead>
      <div className="in-conc">
        <section className="in-thread" aria-label="Conversation">
          <div className="in-thread-b" ref={thread}>
            {!msgs.length && (
              <div className="in-empty">
                <p>Try the example, or type your own.</p>
                <div className="in-chips">
                  <Chip icon={I.laptop} onPress={() => converse(DEMO)}>{DEMO}</Chip>
                  <Chip icon={I.device} onPress={() => converse('Got a new phone and now I can’t sign in')}>New phone, can’t sign in</Chip>
                  <Chip icon={I.users} onPress={() => converse('Set up everything for my new starter')}>Set up my new starter</Chip>
                </div>
              </div>
            )}
            {msgs.map((m) => m.who === 'me'
              ? <AskEcho key={m.id} label="Priya">{m.body}</AskEcho>
              : <AgentByline key={m.id} name="Illuminaite" state={m.working ? 'working' : 'idle'}>{m.working ? 'Thinking…' : m.body}</AgentByline>)}
            {choices && <div className="in-choices" role="group" aria-label="Choose an answer">{choices.map((c, i) => <Button key={c} size="sm" variant={i === 0 ? 'highlight' : 'secondary'} onPress={() => resolver.current?.(c)}>{c}</Button>)}</div>}
            {compare !== null && (
              <div className="it-row">
                <Button size="sm" variant="secondary" iconStart={I.compare} onPress={() => setCompare((c) => !c)}>{compare ? 'Hide the comparison' : 'Compare with the traditional way'}</Button>
                <Button size="sm" variant="ghost" iconEnd={I.arrow} onPress={() => go('agents', 'marcus')}>See the fleet fix</Button>
              </div>
            )}
            {compare && (
              <div className="in-compare">
                <div className="in-old">
                  <p className="in-label">The traditional way · raise a ticket</p>
                  <dl>{[['Category', 'Hardware'], ['Subcategory', 'Laptop / Desktop'], ['Impact', '3 - Moderate'], ['Urgency', '2 - High'], ['Configuration item', 'Search…'], ['Description', 'my laptop is really slow, presenting at 2!!']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
                  <p className="in-muted">Then: queued as P3, triaged, assigned, “have you tried restarting?”, remote session booked. Typically hours, often after the presentation (illustrative).</p>
                </div>
                <div className="in-new">
                  <p className="in-label">With Illuminaite · say what you need</p>
                  <ul>{[['6 minutes', 'from asking to fixed, with no queue'], ['1 question', 'instead of a six-field form, because the platform already knows the device'], ['0 people', 'involved, with the outcome still verified and recorded'], ['38 more laptops', 'fixed before their owners notice, because the platform learned from this one']].map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>
                </div>
              </div>
            )}
          </div>
          <form className="in-thread-f" onSubmit={(e: FormEvent) => { e.preventDefault(); if (q.trim()) { converse(q.trim()); setQ(''); } }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe what you need…" aria-label="Describe what you need" />
            <Button type="submit" variant="highlight">Send</Button>
          </form>
        </section>

        <aside className="in-side" aria-label="Live plan">
          <section className="it-card">
            <div className="it-card-head"><h2>Live plan</h2><span className="hm-grow" /><Tag tone={pstate[1]}>{pstate[0]}</Tag></div>
            {plan.length ? (
              <ol className="in-plan">{plan.map((s) => <li key={s.t} data-s={s.s || 'todo'}><span className="ap-dot" aria-hidden>{s.s === 'done' ? I.check : null}</span><span><b>{s.t}</b>{s.d && <small>{s.d}</small>}</span></li>)}</ol>
            ) : <p className="in-muted">As soon as you ask, the plan appears here: what I understood, what I’m checking, what I’ll do and what I need from you.</p>}
          </section>
          {evid.map((g) => (
            <section key={g.title} className="it-card in-evid">
              <div className="it-card-head"><h2>{g.title}</h2></div>
              <dl>{g.rows.map(([k, v, t]) => <div key={k}><dt>{k}</dt><dd data-tone={t}>{v}</dd></div>)}</dl>
            </section>
          ))}
        </aside>
      </div>
    </div>
  );
}

/* ================================================================ Workbench: Jordan */

const GROUP: Record<Case['u'], string> = { now: 'Do now', today: 'Today', wait: 'Waiting on others' };
const CLASSIC = [['INC0048213', 'Unable to post journals in Sage', '3 - Moderate', 'In Progress', 'Jordan Ellis', '26h'], ['INC0048251', 'Board room screen issue', '2 - High', 'New', '(empty)', '12m'], ['INC0048240', 'printer not working', '4 - Low', 'New', '(empty)', '1h'], ['INC0048241', 'Printer issue Glasgow', '4 - Low', 'New', '(empty)', '1h'], ['INC0048244', 'cant print', '4 - Low', 'New', '(empty)', '58m'], ['INC0048239', 'Password reset', '3 - Moderate', 'Resolved', 'Virtual Agent', '2h'], ['INC0048236', 'Outlook not syncing', '3 - Moderate', 'In Progress', 'Ben Ross', '3h']];

export function WorkbenchLens() {
  const { tom, resolveTom } = useApp();
  const TOM: Case | null = tom.status === 'exception' || tom.status === 'done' || tom.updates.some((u) => u.text.includes('Jordan')) ? {
    id: 'TR', u: 'now', t: 'Tom Reid’s laptop failed its pre-delivery check', who: 'Tom Reid (new starter)', ini: 'TR', role: 'Fundraising · starts Monday', clock: 'Courier Friday',
    chips: ['From Priya’s approval', 'Hardware', 'Battery 61%'], mood: 'Calm', conf: 88,
    brief: 'Priya approved Tom’s software and the Access agent finished his accounts and licence. Device Doctor’s pre-delivery check found the laptop’s battery at 61% health, below the 80% policy for new starters. Manchester has 3 imaged spares. Choose how Tom gets a healthy laptop; Device Doctor does the rest and tells Priya.',
    tried: ['Accounts, Teams and Raiser’s Edge licence done', 'Battery calibrated and re-tested: still 61%', 'Checked Manchester stock: 3 imaged spares'],
    next: [], reply: '', sim: ['New starter laptop, battery 58%, 12 Oct: swapped from stock, 20 min'],
  } : null;
  const cases = useMemo(() => (TOM ? [TOM, ...CASES] : CASES), [TOM?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState<string>(cases[0]!.id);
  const [filter, setFilter] = useState<'all' | 'now' | 'wait'>('all');
  const [view, setView] = useState<'smart' | 'classic'>('smart');
  const [q, setQ] = useState('');
  const [done, setDone] = useState<Set<string>>(new Set());
  const [nba, setNba] = useState(0);
  const [tone, setTone] = useState<'std' | 'brief' | 'warm'>('std');
  const [call, setCall] = useState<[string, string][] | null>(null);
  const [kb, setKb] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { if (TOM && tom.status === 'exception') setSel('TR'); }, [tom.status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setNba(0); setTone('std'); setCall(null); }, [sel]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2800); return () => clearTimeout(t); }, [toast]);

  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const vis = cases.filter((c) => (filter === 'all' || c.u === filter) && (!words.length || words.some((w) => `${c.t} ${c.who} ${c.role} ${c.chips.join(' ')}`.toLowerCase().includes(w))));
  const c = cases.find((x) => x.id === sel) ?? cases[0]!;
  const tomDone = c.id === 'TR' && tom.status !== 'exception';
  const isDone = done.has(c.id) || tomDone;
  const open = cases.filter((x) => !done.has(x.id) && !(x.id === 'TR' && tom.status !== 'exception')).length;

  const reply = tone === 'brief' ? `${c.reply.split('. ')[0]}. Jordan` : tone === 'warm' ? c.reply.replace(/^Hi (\w+), /, 'Hi $1, thanks so much for flagging this. ').replace(/Jordan$/, 'Any problems at all, just reply here. Jordan') : c.reply;
  const finish = () => {
    setDone((s) => new Set(s).add(c.id));
    setToast(`Done: ${c.live && call ? 'identity verified and temporary code sent' : (c.next[nba] ?? '').replace(/ \(.*\)/, '')}. Reply sent${kb ? ' and a knowledge article drafted' : ''}.`);
    const nxt = cases.find((x) => x.id !== c.id && !done.has(x.id) && x.id !== 'TR'); if (nxt) setSel(nxt.id);
  };
  const joinCall = async () => {
    setCall([]);
    for (const line of CALL) { await sleep(1100); setCall((x) => (x ? [...x, line] : x)); }
  };

  return (
    <div className="ap-page">
      <LensHead eyebrow="Workbench · Jordan Ellis, service desk" title={`${open} cases need you. Agents handled the other 214.`} />
      <Inbox who="jordan" />
      <Brief>{TOM && tom.status === 'exception' ? <>Start with Tom Reid’s laptop: it failed a battery check and the courier collects on Friday. Then Board room 2, because Helen’s trustee meeting is in 40 minutes. </> : <>Start with Board room 2: Helen’s trustee meeting is in 40 minutes and Sam is 12 minutes away with a spare. Then Lewis Grant’s Sage access, because month-end closes in 2 days. </>}Six replies are already drafted. Your queue is about 2 hours of work.</Brief>
      <div className="in-kpis">{[[String(open), 'Need you'], ['214', 'Resolved by agents today'], ['23', 'Duplicates merged'], ['7 min', 'Your average per case'], ['4.7/5', 'Happiness with your cases']].map(([v, l]) => <div key={l}><b>{v}</b><span>{l}</span></div>)}</div>

      <div className="in-wbbar">
        <div className="in-seg" role="tablist" aria-label="Filter">{([['all', 'All', cases.length], ['now', 'Do now', cases.filter((x) => x.u === 'now').length], ['wait', 'Waiting', cases.filter((x) => x.u === 'wait').length]] as const).map(([k, l, n]) => <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>{l} <b>{n}</b></button>)}</div>
        <label className="in-search">{I.search}<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask your queue: “anything affecting finance”, “Glasgow”…" aria-label="Search your queue" /></label>
        <div className="in-seg" role="tablist" aria-label="View">{([['smart', 'Smart queue'], ['classic', 'Classic list']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}>{l}</button>)}</div>
      </div>

      {view === 'classic' ? (
        <section className="it-card">
          <p className="in-muted">This is how most service desks start the day: 241 rows sorted by date, priorities set by whoever filled in the form, duplicates listed separately and every row needing to be opened and read.</p>
          <table className="it-table in-classic"><thead><tr><th>Number</th><th>Short description</th><th>Priority</th><th>State</th><th>Assigned to</th><th>Updated</th></tr></thead>
            <tbody>{CLASSIC.map((r) => <tr key={r[0]}>{r.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody></table>
          <div className="in-kpis in-vs">{[['241', 'rows to read', String(open), 'cases that need you'], ['3', 'separate printer tickets', '1', 'merged case'], ['0', 'tickets with context', String(open), 'cases fully briefed'], ['~7 h', 'of triage', '~2 h', 'of real work']].map(([a, b, x, d]) => <div key={b}><span><s>{a}</s> {b}</span><b>{x}</b><span>{d}</span></div>)}</div>
        </section>
      ) : (
        <div className="in-wb">
          <div className="in-cases" role="listbox" aria-label="Cases">
            {(['now', 'today', 'wait'] as const).map((g) => {
              const cs = vis.filter((x) => x.u === g); if (!cs.length) return null;
              return (
                <div key={g} className="in-cgroup">
                  <p className="in-label">{GROUP[g]} <span>{cs.length}</span></p>
                  {cs.map((x) => {
                    const xd = done.has(x.id) || (x.id === 'TR' && tom.status !== 'exception');
                    return (
                      <button key={x.id} type="button" role="option" aria-selected={sel === x.id} className="in-case" data-done={xd || undefined} onClick={() => setSel(x.id)}>
                        <span className="in-case-t"><b>{x.t}</b><span className="in-case-clock" data-now={x.u === 'now' || undefined}>{xd ? 'Resolved' : x.clock}</span></span>
                        <span className="in-case-w">{x.who} · {x.role}<span className="hm-grow" /><span className="in-mood">{x.mood}</span></span>
                        <span className="in-case-c">{x.chips.map((ch) => <Tag key={ch}>{ch}</Tag>)}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {!vis.length && <p className="in-muted">Nothing matches. Try “finance”, “Glasgow” or “access”.</p>}
            <p className="in-agentdone"><AgentMark size="sm" /> 214 resolved by agents since 08:00 without reaching you: password resets, Outlook sync, SharePoint access, slow laptops.</p>
          </div>

          <article className="in-detail" aria-label="Case detail">
            <header className="in-detail-h">
              <Tag tone={c.u === 'now' ? 'warning' : 'neutral'}>{GROUP[c.u]}</Tag>
              {c.live && <Tag tone="warning">Caller waiting</Tag>}
              <span className="hm-grow" /><span className="it-count">{c.conf}% confident</span>
            </header>
            <h2>{c.t}</h2>
            <p className="in-who"><span className="hm-avatar ap-av">{c.ini}</span><span><b>{c.who}</b><small>{c.role} · mood: {c.mood.toLowerCase()}</small></span></p>
            <Brief>{c.brief}</Brief>
            <div><p className="in-label">Already done for you</p><ul className="in-done in-tight">{c.tried.map((t) => <li key={t}><span className="in-ok">{I.check}</span><span>{t}</span></li>)}</ul></div>

            {c.id === 'TR' ? (
              tom.status === 'exception'
                ? <div className="ap-options">
                    <button type="button" onClick={() => resolveTom('swap')}><b>Swap for a healthy spare from Manchester stock</b><span>£0 · still couriered Friday · recommended</span></button>
                    <button type="button" onClick={() => resolveTom('ship')}><b>Ship as is and book a battery swap for 14 Dec</b><span>£64 battery · Tom works plugged in for a week</span></button>
                  </div>
                : <span className="it-decision-done">{I.check}{tom.status === 'done' ? 'Sorted. Device Doctor is couriering it and Priya has been told.' : 'Booking it now…'}</span>
            ) : (
              <>
                {c.live && (
                  <div className="in-call">
                    <div className="it-card-head"><h3>Live call assist</h3><span className="hm-grow" />{!call && <Button size="sm" variant="highlight" iconStart={I.device} onPress={joinCall}>Join call</Button>}{call && <Tag tone="success">On call</Tag>}</div>
                    {!call ? <p className="in-muted">Transcript and prompts appear here when you join.</p>
                      : <ul>{call.map(([w, t], i) => <li key={i} data-cue={w === 'cue' || undefined}>{w === 'cue' ? <><AgentMark size="sm" /><span>{t}</span></> : <><b>{w}</b><span>{t}</span></>}</li>)}</ul>}
                  </div>
                )}
                <div><p className="in-label">Next best action</p><div className="in-nba" role="radiogroup" aria-label="Next best action">{c.next.map((n, i) => <button key={n} type="button" role="radio" aria-checked={nba === i} onClick={() => setNba(i)}>{n}</button>)}</div></div>
                <div>
                  <div className="in-reply-h"><p className="in-label">Reply, drafted for you</p><span className="hm-grow" /><div className="in-seg in-seg-sm" role="radiogroup" aria-label="Tone">{([['std', 'Standard'], ['brief', 'Brief'], ['warm', 'Warmer']] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={tone === k} onClick={() => setTone(k)}>{l}</button>)}</div></div>
                  <textarea className="in-reply" key={`${c.id}-${tone}`} defaultValue={reply} aria-label="Reply" rows={4} />
                </div>
                <label className="in-check"><input type="checkbox" checked={kb} onChange={(e) => setKb(e.target.checked)} /> Turn this resolution into a knowledge article and teach Device Doctor</label>
                <div className="it-row"><Button variant="highlight" isDisabled={isDone} onPress={finish}>{isDone ? 'Resolved' : c.live && call?.length === CALL.length ? 'Send code and close the call' : 'Do it and send reply'}</Button><Button variant="secondary" onPress={() => setToast('Handed to a specialist with the full brief.')}>Hand to a specialist</Button></div>
              </>
            )}
            <div><p className="in-label">Similar cases solved before</p><ul className="in-sim">{c.sim.map((s) => <li key={s}>{I.undo}<span>{s}</span></li>)}</ul></div>
          </article>
        </div>
      )}
      {toast && <div className="in-toast in-toast-fixed" role="status">{toast}</div>}
    </div>
  );
}

import type { ReactNode } from 'react';
import type { DuoIconName } from './icons';
import { vpnHandoff, type HandoffData } from './HandoffCard';

/*
 * Playbooks drive the conversation engine (Journey). Each one is simulated content:
 * questions, checks, findings, a proposed action that needs the employee's OK,
 * the fix steps, verification wording, the resolution summary and the handoff packet.
 */

export type Answers = Record<string, string | undefined>;
export interface TaskDef { id: string; label: string; detail?: string; tone?: 'ok' | 'warn' }
export interface Question { key: string; text: string; options: { value: string; label: string }[] }

export interface Playbook {
  key: 'vpn' | 'device' | 'access' | 'general';
  title: string;
  ref: string;
  team: string;
  questions: Question[];
  investigateIntro: string;
  tasks: (a: Answers) => TaskDef[];
  taskMs: number[];
  findings: string[];
  /** findings visible after each task finishes */
  findingAt: number[];
  explain: (a: Answers) => ReactNode;
  suggestIntro: string;
  action: { icon: DuoIconName; title: string; sub: string; traits: { label: string; tone?: 'warn' }[]; confirm: string };
  /** Empty = the action itself is the handoff (route to a team). */
  fixTitle: string;
  fix: TaskDef[];
  fixMs: number[];
  fixingLabel: string;
  verify: { question: string; yes: string; no: string; thinking: string };
  resolved: { title: string; rows: [string, string][]; note: string };
  handoff: (a: Answers, ask: string, fixTried: boolean) => HandoffData;
  declineText: string;
}

const label = (q: Question[], key: string, v?: string) => q.find((x) => x.key === key)?.options.find((o) => o.value === v)?.label ?? v ?? '';
const WHEN: Question = { key: 'when', text: 'When did the problem start?', options: [{ value: 'now', label: 'Just now' }, { value: 'today', label: 'Earlier today' }, { value: 'days', label: 'A few days ago' }] };

/* ---------------- VPN ---------------- */
const vpnQ: Question[] = [
  { key: 'where', text: 'Where are you connecting from?', options: [{ value: 'home', label: 'Working from home' }, { value: 'office', label: 'In the office' }, { value: 'travel', label: 'Travelling' }] },
  WHEN,
  { key: 'others', text: 'Are other work services, such as email, working?', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unsure', label: 'Not sure' }] },
];
const NET: Record<string, string> = { home: 'Home broadband is stable, 42 ms to the gateway', office: 'Office network is stable, 8 ms to the gateway', travel: 'Hotel network is stable, 96 ms to the gateway' };

export const VPN: Playbook = {
  key: 'vpn', title: 'VPN won’t connect', ref: 'R-2041', team: 'Network support', questions: vpnQ,
  investigateIntro: 'Thanks. I’ll check your VPN connection and look for any related issues.',
  tasks: (a) => [
    { id: 'net', label: 'Checking network connection', detail: NET[a.where ?? 'home'], tone: 'ok' },
    { id: 'auth', label: 'Reviewing VPN authentication', detail: 'Sign-in token rejected 3 times since 08:52', tone: 'warn' },
    { id: 'similar', label: 'Looking for similar incidents', detail: '12 VPN reports today, 8 look like yours', tone: 'warn' },
    { id: 'change', label: 'Checking recent gateway changes', detail: 'Gateway sign-in policy changed at 07:40', tone: 'warn' },
  ],
  taskMs: [1300, 1900, 1600, 1400],
  findings: ['12 VPN reports detected', '8 potentially related', 'Recent gateway policy change identified', 'Root cause not yet confirmed'],
  findingAt: [0, 1, 2, 4],
  explain: (a) => {
    const net = a.others === 'no'
      ? 'Email isn’t working either, but your network checks out, so this points to sign-in rather than your connection.'
      : a.others === 'unsure' ? 'I checked for you: email and chat respond normally, so your connection is fine.'
        : 'Since email works and your network checks out, your internet connection is fine.';
    const timing = a.when === 'days'
      ? 'The gateway’s sign-in policy changed at 07:40 today. That may not explain a problem from a few days ago, so I’m treating it as one lead, not the answer.'
      : 'The gateway’s sign-in policy changed at 07:40 today, which lines up with when this started and could have invalidated existing sessions.';
    return <>
      <p>{net} The VPN itself is turning your sign-in away: your session token was rejected 3 times since 08:52.</p>
      <p>You’re not the only one. 12 people reported VPN problems today and 8 look like yours. {timing}</p>
      <p className="vj-muted">I haven’t confirmed the root cause yet.</p>
    </>;
  },
  suggestIntro: 'I found a possible connection issue. Let’s try refreshing your VPN authentication session first.',
  action: { icon: 'wifi', title: 'Refresh VPN session', sub: 'Ends your current VPN sign-in and starts a fresh one.', traits: [{ label: 'Low impact' }, { label: 'Reversible' }, { label: 'Brief disconnection possible', tone: 'warn' }, { label: 'No password or configuration changes' }], confirm: 'Refresh my session' },
  fixTitle: 'Refreshing your VPN session',
  fix: [
    { id: 'authz', label: 'Authorization checked', detail: 'You can refresh your own session' },
    { id: 'refresh', label: 'Authentication refreshed', detail: 'Old session ended, new token issued' },
    { id: 'reconnect', label: 'VPN reconnecting', detail: 'Connected to gateway LON-2' },
    { id: 'verify', label: 'Connectivity verified', detail: 'Gateway answers test traffic from your device' },
  ],
  fixMs: [700, 1500, 2100, 1300],
  fixingLabel: 'Refreshing your session',
  verify: { question: 'Your VPN connection is responding. Can you access your company resources now?', yes: 'Yes, it’s working.', no: 'Still not working.', thinking: 'Testing the connection' },
  resolved: {
    title: 'You’re back online',
    rows: [['Problem', 'VPN showed “authentication failed”'], ['Likely cause', 'Your session was invalidated by this morning’s gateway policy change'], ['What I did', 'Refreshed your VPN sign-in session. No password or settings changed.']],
    note: 'I’ve linked this to the 8 related reports so the network team can confirm the root cause. Request R-2041 is closed.',
  },
  handoff: (a, ask, tried) => vpnHandoff({ where: label(vpnQ, 'where', a.where), when: label(vpnQ, 'when', a.when), others: label(vpnQ, 'others', a.others) }, ask, tried),
  declineText: 'No problem, nothing has been changed. You can refresh when you’re ready, or I can pass this to the support team with everything I’ve found.',
};

/* ---------------- Device ---------------- */
const devQ: Question[] = [
  { key: 'what', text: 'What are you noticing most?', options: [{ value: 'slow', label: 'Slow to start or open apps' }, { value: 'battery', label: 'Battery drains fast' }, { value: 'freeze', label: 'Freezes or crashes' }] },
  WHEN,
  { key: 'work', text: 'Can you keep working for now?', options: [{ value: 'yes', label: 'Yes, but it’s painful' }, { value: 'barely', label: 'Barely' }, { value: 'no', label: 'No' }] },
];
export const DEVICE: Playbook = {
  key: 'device', title: 'Laptop running slow', ref: 'R-2044', team: 'Device support', questions: devQ,
  investigateIntro: 'Thanks. I’ll run a health check on your laptop and look for anything similar.',
  tasks: () => [
    { id: 'health', label: 'Running a device health check', detail: 'Latitude 7440, CPU at 92% while idle', tone: 'warn' },
    { id: 'updates', label: 'Checking system updates', detail: '2 updates stuck installing for 9 days', tone: 'warn' },
    { id: 'battery', label: 'Checking battery and disk', detail: 'Battery health 61%, disk 54% full', tone: 'warn' },
    { id: 'similar', label: 'Looking for similar reports', detail: '3 reports this week, same stuck update', tone: 'warn' },
  ],
  taskMs: [1700, 1400, 1300, 1200],
  findings: ['CPU at 92% while idle', '2 stuck updates found', 'Battery health 61%', 'Stuck updates are the likely cause'],
  findingAt: [1, 2, 3, 4],
  explain: (a) => <>
    <p>Your laptop is working much harder than it should: the processor sits at 92% even when you’re not doing anything. Two system updates have been stuck installing for 9 days and keep retrying in the background.</p>
    <p>{a.what === 'battery' ? 'That constant retrying also drains the battery. Separately, battery health is 61%, which is below our replacement threshold.' : 'Three other people hit the same stuck update this week, and clearing it fixed their speed. Battery health is also 61%, which I’ll note separately.'}</p>
  </>,
  suggestIntro: 'This looks fixable now. Let’s clear the stuck updates and reinstall them cleanly.',
  action: { icon: 'laptop', title: 'Clear stuck updates', sub: 'Stops the stuck installs, reinstalls them cleanly, then restarts.', traits: [{ label: 'Low impact' }, { label: 'Reversible' }, { label: 'Restart needed, about 4 minutes', tone: 'warn' }, { label: 'Your files and apps stay as they are' }], confirm: 'Clear and restart' },
  fixTitle: 'Clearing stuck updates',
  fix: [
    { id: 'authz', label: 'Authorization checked', detail: 'Managed device, you can run this fix' },
    { id: 'stop', label: 'Stuck installs stopped', detail: '2 update jobs cancelled' },
    { id: 'reinstall', label: 'Updates reinstalled', detail: 'Installed in 2 min 10 s' },
    { id: 'verify', label: 'Performance verified', detail: 'CPU at 9% while idle after restart' },
  ],
  fixMs: [700, 1300, 2200, 1500],
  fixingLabel: 'Clearing stuck updates',
  verify: { question: 'Your laptop is back to normal in my checks. Does it feel faster now?', yes: 'Yes, much better.', no: 'Still slow.', thinking: 'Checking performance' },
  resolved: {
    title: 'Your laptop is back up to speed',
    rows: [['Problem', 'Laptop slow, CPU at 92% while idle'], ['Cause', 'Two system updates stuck for 9 days'], ['What I did', 'Cleared and reinstalled the updates, then restarted. Files and apps unchanged.']],
    note: 'Battery health is 61%. I’ve opened a separate request so Device support can offer a replacement. Request R-2044 is closed.',
  },
  handoff: (a, ask, tried) => ({
    team: 'Device support', teamInitials: 'DS', assignee: 'Jordan Ellis', ref: 'R-2044', priority: a.work === 'no' ? 'High priority' : 'Normal priority', eta: 'within 2 hours',
    steps: [{ label: 'Reported', detail: 'Just now', icon: 'chatLine' }, { label: 'Diagnosed', detail: '4 checks', icon: 'searchSm' }, { label: 'Tried', detail: tried ? 'Cleared updates' : 'Skipped by you', icon: 'refreshLine' }, { label: 'Handed off', detail: 'Now', icon: 'peopleLine' }],
    evidence: [{ value: '92%', label: 'CPU while idle' }, { value: '9 days', label: 'Updates stuck installing' }, { value: '61%', label: 'Battery health' }],
    caveat: tried ? 'Updates reinstalled and CPU dropped, but you still find it slow.' : 'No fix attempted yet.',
    quote: ask, context: [label(devQ, 'what', a.what), `Started ${label(devQ, 'when', a.when).toLowerCase()}`, `Can work: ${label(devQ, 'work', a.work).toLowerCase()}`],
    suggested: 'Hands-on check at the IT desk; consider a battery swap at the same time.',
  }),
  declineText: 'No problem, nothing has been changed. You can run the fix later, or I can pass this to Device support with everything I found.',
};

/* ---------------- Access ---------------- */
export function appFrom(ask: string) {
  const m = ask.match(/(?:access to|access for|licen[cs]e for|use)\s+([A-Z][\w.-]*|[a-z][\w.-]{2,})/i);
  const raw = m?.[1] ?? 'the app';
  return raw === 'the app' ? raw : raw.charAt(0).toUpperCase() + raw.slice(1);
}
export function accessPlaybook(app: string): Playbook {
  const q: Question[] = [
    { key: 'level', text: `What do you need to do in ${app}?`, options: [{ value: 'view', label: 'View and comment' }, { value: 'edit', label: 'Edit and create' }, { value: 'admin', label: 'Manage the workspace' }] },
    { key: 'length', text: 'How long do you need it?', options: [{ value: 'month', label: 'Less than a month' }, { value: 'months', label: 'A few months' }, { value: 'ongoing', label: 'Ongoing' }] },
    { key: 'project', text: 'Is this for a specific project?', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, general use' }] },
  ];
  return {
    key: 'access', title: `Access to ${app}`, ref: 'R-2045', team: 'Access team', questions: q,
    investigateIntro: `Thanks. I’ll check ${app} in the catalogue and work out who needs to approve it.`,
    tasks: (a) => [
      { id: 'cat', label: `Finding ${app} in the catalogue`, detail: 'Approved software, paid licence', tone: 'ok' },
      { id: 'role', label: 'Checking your role', detail: a.level === 'view' ? 'Viewing is free, no approval needed' : 'Marketing, editing needs manager approval', tone: a.level === 'view' ? 'ok' : 'warn' },
      { id: 'lic', label: 'Checking licences', detail: '3 of 40 team licences free, no purchase needed', tone: 'ok' },
      { id: 'appr', label: 'Finding your approver', detail: 'Grace Liu, your manager, usually replies in 2 hours', tone: 'ok' },
    ],
    taskMs: [1100, 1300, 1200, 1100],
    findings: [`${app} is approved software`, 'A free team licence is available', 'Your manager needs to approve', 'Access can end automatically'],
    findingAt: [1, 1, 3, 4],
    explain: (a) => <>
      <p>{app} is on our approved list and there’s a free team licence, so nothing needs to be bought. {a.level === 'view' ? 'View access doesn’t need approval, but I’ll still note it on your record.' : 'Because you need to edit, your manager Grace Liu has to approve it.'}</p>
      <p>{a.length === 'ongoing' ? 'You asked for ongoing access, so I’ll set it to review in 12 months.' : 'I’ll set the access to end automatically when you no longer need it.'}</p>
    </>,
    suggestIntro: `I’ve drafted the request. Want me to send it to Grace for approval?`,
    action: { icon: 'key', title: `Request ${app} access`, sub: 'Sends a pre-filled request to your manager.', traits: [{ label: 'Goes to Grace Liu for approval' }, { label: 'Uses a free team licence, no cost' }, { label: 'Nothing changes until approved', tone: 'warn' }, { label: 'Ends automatically if temporary' }], confirm: 'Send for approval' },
    fixTitle: `Getting you into ${app}`,
    fix: [
      { id: 'draft', label: 'Request created', detail: 'Reason and duration filled in' },
      { id: 'sent', label: 'Sent to Grace Liu', detail: 'Approval requested' },
      { id: 'appr', label: 'Approved by Grace', detail: 'Approved from her phone' },
      { id: 'lic', label: 'Licence assigned', detail: `${app} licence active on your account` },
    ],
    fixMs: [800, 1100, 2600, 1200],
    fixingLabel: 'Waiting for approval',
    verify: { question: `Your ${app} licence is active. Can you sign in now?`, yes: 'Yes, I’m in.', no: 'It still won’t let me in.', thinking: 'Checking your licence' },
    resolved: {
      title: `You’re in ${app}`,
      rows: [['Request', `${app} access`], ['Approved by', 'Grace Liu, your manager'], ['What I did', 'Assigned a free team licence. No cost.']],
      note: 'Request R-2045 is closed. I’ll remind you before any temporary access ends.',
    },
    handoff: (a, ask, tried) => ({
      team: 'Access team', teamInitials: 'AT', assignee: 'Leah Morgan', ref: 'R-2045', priority: 'Normal priority', eta: 'within 4 hours',
      steps: [{ label: 'Requested', detail: 'Just now', icon: 'chatLine' }, { label: 'Checked', detail: '4 checks', icon: 'searchSm' }, { label: 'Approved', detail: tried ? 'Grace Liu' : 'Not sent', icon: 'refreshLine' }, { label: 'Handed off', detail: 'Now', icon: 'peopleLine' }],
      evidence: [{ value: tried ? 'Approved' : 'Pending', label: 'Manager approval' }, { value: '3 free', label: 'Team licences' }, { value: label(q, 'level', a.level) || 'Edit', label: 'Access level needed' }],
      caveat: tried ? 'Licence is assigned, but sign-in still fails.' : 'Not sent for approval yet.',
      quote: ask, context: [label(q, 'level', a.level), label(q, 'length', a.length), label(q, 'project', a.project) === 'Yes' ? 'For a project' : 'General use'],
      suggested: 'Check the SSO group sync for this user.',
    }),
    declineText: 'No problem, nothing has been sent. You can send it later, or I can pass this to the Access team.',
  };
}

/* ---------------- General ---------------- */
const genQ: Question[] = [
  { key: 'kind', text: 'What kind of help do you need?', options: [{ value: 'broken', label: 'Something isn’t working' }, { value: 'new', label: 'I need something new' }, { value: 'question', label: 'I have a question' }] },
  { key: 'urgency', text: 'How urgent is it?', options: [{ value: 'blocking', label: 'It’s blocking my work' }, { value: 'soon', label: 'Soon, this week' }, { value: 'whenever', label: 'Whenever' }] },
  { key: 'others', text: 'Is anyone else affected?', options: [{ value: 'me', label: 'Just me' }, { value: 'team', label: 'My team' }, { value: 'unsure', label: 'Not sure' }] },
];
export const GENERAL: Playbook = {
  key: 'general', title: 'New request', ref: 'R-2046', team: 'IT support', questions: genQ,
  investigateIntro: 'Thanks. I’ll look for a quick answer first and find the right team if I can’t fix it.',
  tasks: () => [
    { id: 'read', label: 'Understanding your request', detail: 'Matched to IT support', tone: 'ok' },
    { id: 'kb', label: 'Searching the knowledge base', detail: '2 articles, none a clear fix', tone: 'warn' },
    { id: 'out', label: 'Checking open incidents', detail: 'No related outages right now', tone: 'ok' },
    { id: 'team', label: 'Finding the right team', detail: 'IT support, replies in about an hour', tone: 'ok' },
  ],
  taskMs: [900, 1300, 1100, 1000],
  findings: ['No known outage', 'No self-service fix found', 'IT support is the right team'],
  findingAt: [0, 1, 2, 3],
  explain: (a) => <p>I couldn’t find a fix I’m confident in, and there’s no outage that explains it. {a.urgency === 'blocking' ? 'Since it’s blocking your work, I’ll mark it high priority.' : 'A person in IT support is the best next step.'}</p>,
  suggestIntro: 'I’ve drafted a request with everything so far. Want me to send it to IT support?',
  action: { icon: 'requests', title: 'Create a request for IT support', sub: 'Sends your description, answers and my checks.', traits: [{ label: 'No changes to your device or accounts' }, { label: 'You can add details any time' }, { label: 'A person will pick it up', tone: 'warn' }, { label: 'Tracked in My requests' }], confirm: 'Create request' },
  fixTitle: '', fix: [], fixMs: [], fixingLabel: 'Creating your request',
  verify: { question: '', yes: '', no: '', thinking: '' },
  resolved: { title: '', rows: [], note: '' },
  handoff: (a, ask) => ({
    team: 'IT support', teamInitials: 'IT', ref: 'R-2046', priority: a.urgency === 'blocking' ? 'High priority' : 'Normal priority', eta: 'within 1 hour',
    steps: [{ label: 'Reported', detail: 'Just now', icon: 'chatLine' }, { label: 'Checked', detail: '4 checks', icon: 'searchSm' }, { label: 'Drafted', detail: 'By Illuminaite', icon: 'refreshLine' }, { label: 'Handed off', detail: 'Now', icon: 'peopleLine' }],
    evidence: [{ value: label(genQ, 'urgency', a.urgency) || 'Soon', label: 'Urgency' }, { value: label(genQ, 'others', a.others) || 'Just me', label: 'Who’s affected' }, { value: 'None', label: 'Related outages' }],
    quote: ask, context: [label(genQ, 'kind', a.kind), label(genQ, 'urgency', a.urgency), label(genQ, 'others', a.others)],
    suggested: 'Triage and contact the employee.',
  }),
  declineText: 'No problem, nothing has been sent. You can create it later from here.',
};

export function playbookFor(key: string, ask: string): Playbook {
  if (key === 'vpn') return VPN;
  if (key === 'device') return DEVICE;
  if (key === 'access') return accessPlaybook(appFrom(ask));
  return GENERAL;
}

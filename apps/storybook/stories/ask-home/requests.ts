import { vpnHandoff, type HandoffData } from './HandoffCard';

/* Aisha's requests. Simulated data for the concept; times are relative to "now". */

export type ReqStatus = 'in_progress' | 'attention' | 'completed';
export type ReqIcon = 'wifiLine' | 'keyLine' | 'laptopLine' | 'badgeLine' | 'mailLine';
export type Actor = 'you' | 'ai' | 'team' | 'manager';

export interface Msg { from: 'you' | 'ai' | 'team'; who?: string; text: string; at: string }
export interface Step { label: string; state: 'done' | 'current' | 'todo' }
export interface Action { actor: Actor; who: string; text: string; at: string }
export interface Req {
  id: string;
  title: string;
  category: string;
  icon: ReqIcon;
  status: ReqStatus;
  statusText: string;
  latest: string;
  latestAt: string;
  opened: string;
  owner: string;
  conversation: Msg[];
  progress: Step[];
  findings: string[];
  actions: Action[];
  handoff?: HandoffData;
  next: { text: string; cta?: { kind: 'reason' | 'message' | 'reschedule' | 'reopen' | 'confirm'; label: string } };
}

const steps = (labels: string[], current: number): Step[] =>
  labels.map((label, i) => ({ label, state: i < current ? 'done' : i === current ? 'current' : 'todo' }));
const FLOW = ['Reported', 'Investigated', 'Fix in progress', 'Verified', 'Closed'];

export const REQUESTS: Req[] = [
  {
    id: 'R-2041',
    title: 'VPN authentication issue',
    category: 'Network',
    icon: 'wifiLine',
    status: 'in_progress',
    statusText: 'With Network support',
    latest: 'Rahul from Network support is checking the 07:40 gateway policy change for your group.',
    latestAt: '12 min ago',
    opened: 'Today, 09:41',
    owner: 'Network support · Rahul Sharma',
    conversation: [
      { from: 'you', text: 'My company VPN isn’t connecting. It keeps showing authentication failed.', at: '09:41' },
      { from: 'ai', text: 'I can help with that. Where are you connecting from?', at: '09:41' },
      { from: 'you', text: 'Working from home', at: '09:41' },
      { from: 'ai', text: 'When did the problem start?', at: '09:42' },
      { from: 'you', text: 'Earlier today', at: '09:42' },
      { from: 'ai', text: 'Are other work services, such as email, working?', at: '09:42' },
      { from: 'you', text: 'Yes', at: '09:42' },
      { from: 'ai', text: 'Your network is fine, but the VPN rejected your sign-in token 3 times since 08:52. 8 of today’s 12 VPN reports look like yours, and the gateway sign-in policy changed at 07:40. Let’s try refreshing your VPN session first.', at: '09:43' },
      { from: 'you', text: 'Refresh my session', at: '09:43' },
      { from: 'ai', text: 'Your VPN connection is responding. Can you access your company resources now?', at: '09:44' },
      { from: 'you', text: 'Still not working.', at: '09:45' },
      { from: 'ai', text: 'I’ve sent everything to Network support so you won’t have to explain it again.', at: '09:45' },
      { from: 'team', who: 'Rahul, Network support', text: 'Thanks Aisha, I can see the full history. Looking at the policy change now.', at: '09:58' },
    ],
    progress: steps(FLOW, 2),
    findings: ['Home network stable, 42 ms to the gateway', 'Sign-in token rejected 3 times since 08:52', '12 VPN reports today, 8 potentially related', 'Gateway sign-in policy changed at 07:40', 'Root cause not yet confirmed'],
    actions: [
      { actor: 'ai', who: 'Illuminaite', text: 'Ran 4 checks: network, VPN sign-in, similar reports, gateway changes', at: '09:43' },
      { actor: 'you', who: 'You', text: 'Approved a VPN session refresh', at: '09:43' },
      { actor: 'ai', who: 'Illuminaite', text: 'Refreshed the session and reconnected to LON-2', at: '09:44' },
      { actor: 'ai', who: 'Illuminaite', text: 'Handed over to Network support with the full history', at: '09:45' },
      { actor: 'team', who: 'Rahul Sharma', text: 'Picked up the request', at: '09:58' },
    ],
    handoff: vpnHandoff({ where: 'Working from home', when: 'Earlier today', others: 'Yes' }, 'My company VPN isn’t connecting. It keeps showing authentication failed.', true),
    next: { text: 'Network support is confirming whether the policy change caused this. You’ll get an update here within 30 minutes.', cta: { kind: 'message', label: 'Message Network support' } },
  },
  {
    id: 'R-2038',
    title: 'Figma application access',
    category: 'Access',
    icon: 'keyLine',
    status: 'attention',
    statusText: 'Needs your reply',
    latest: 'Your manager asked for a short business reason before approving the licence.',
    latestAt: '1 hr ago',
    opened: 'Yesterday, 16:20',
    owner: 'Approval · Grace Liu (manager)',
    conversation: [
      { from: 'you', text: 'I need access to Figma for the new campaign designs.', at: 'Yesterday 16:20' },
      { from: 'ai', text: 'Figma needs a paid licence, so your manager has to approve it. I’ve drafted the request. Want me to send it?', at: 'Yesterday 16:20' },
      { from: 'you', text: 'Yes, send it.', at: 'Yesterday 16:21' },
      { from: 'team', who: 'Grace Liu', text: 'Happy to approve. Can you add a line on what you’ll use it for and for how long?', at: '09:05' },
    ],
    progress: steps(['Requested', 'Manager approval', 'Licence assigned', 'Ready to use'], 1),
    findings: ['Figma is in the approved software catalogue', '3 of 40 team licences free, no purchase needed', 'Your role needs manager approval for paid apps'],
    actions: [
      { actor: 'ai', who: 'Illuminaite', text: 'Checked the catalogue and licence pool', at: 'Yesterday 16:20' },
      { actor: 'you', who: 'You', text: 'Sent the request for approval', at: 'Yesterday 16:21' },
      { actor: 'manager', who: 'Grace Liu', text: 'Asked for a business reason', at: '09:05' },
    ],
    next: { text: 'Add a short reason so Grace can approve. The licence is assigned automatically after that.', cta: { kind: 'reason', label: 'Add a reason' } },
  },
  {
    id: 'R-2035',
    title: 'Laptop performance issue',
    category: 'Device',
    icon: 'laptopLine',
    status: 'in_progress',
    statusText: 'Repair booked',
    latest: 'Battery replacement booked for Thursday at 10:00, IT desk, 2nd floor.',
    latestAt: 'Yesterday',
    opened: 'Mon, 11:02',
    owner: 'Device support · Jordan Ellis',
    conversation: [
      { from: 'you', text: 'My laptop has been really slow and the battery dies by lunchtime.', at: 'Mon 11:02' },
      { from: 'ai', text: 'I ran a health check. Battery health is 61% and two updates were stuck. I can clear the updates now and book a battery swap.', at: 'Mon 11:03' },
      { from: 'you', text: 'Go ahead.', at: 'Mon 11:03' },
      { from: 'ai', text: 'Updates cleared. Battery swap booked for Thursday at 10:00.', at: 'Mon 11:05' },
    ],
    progress: steps(['Reported', 'Diagnosed', 'Partly fixed', 'Repair', 'Closed'], 3),
    findings: ['Battery health 61%, below the 70% replacement threshold', '2 system updates stuck for 9 days', 'Disk 54% full, no issue', 'Under warranty until March'],
    actions: [
      { actor: 'ai', who: 'Illuminaite', text: 'Ran a device health check', at: 'Mon 11:03' },
      { actor: 'you', who: 'You', text: 'Approved the fix', at: 'Mon 11:03' },
      { actor: 'ai', who: 'Illuminaite', text: 'Cleared 2 stuck updates, speed back to normal', at: 'Mon 11:05' },
      { actor: 'team', who: 'Jordan Ellis', text: 'Reserved a replacement battery', at: 'Yesterday' },
    ],
    next: { text: 'Bring your laptop and charger to the IT desk on Thursday at 10:00. It takes about 30 minutes.', cta: { kind: 'reschedule', label: 'Change the time' } },
  },
  {
    id: 'R-2029',
    title: 'HR portal access',
    category: 'People',
    icon: 'badgeLine',
    status: 'completed',
    statusText: 'Completed',
    latest: 'Access granted. Sign in to the HR portal with your work account.',
    latestAt: '2 days ago',
    opened: 'Fri, 14:10',
    owner: 'Closed by you',
    conversation: [
      { from: 'you', text: 'I can’t open the HR portal, it says I don’t have permission.', at: 'Fri 14:10' },
      { from: 'ai', text: 'You moved teams last week and your HR portal group wasn’t updated. I can add you to the Marketing group, which your new role already allows.', at: 'Fri 14:11' },
      { from: 'you', text: 'Yes please.', at: 'Fri 14:11' },
      { from: 'ai', text: 'Done. Can you open the portal now?', at: 'Fri 14:13' },
      { from: 'you', text: 'Yes, it works.', at: 'Fri 14:15' },
    ],
    progress: steps(['Reported', 'Investigated', 'Fixed', 'Verified', 'Closed'], 5),
    findings: ['Team change on 28 Nov not synced to the HR portal', 'New role allows the Marketing group', 'No approval needed'],
    actions: [
      { actor: 'ai', who: 'Illuminaite', text: 'Compared your role with portal groups', at: 'Fri 14:11' },
      { actor: 'you', who: 'You', text: 'Approved the change', at: 'Fri 14:11' },
      { actor: 'ai', who: 'Illuminaite', text: 'Added you to HR portal · Marketing', at: 'Fri 14:13' },
      { actor: 'you', who: 'You', text: 'Confirmed it works', at: 'Fri 14:15' },
    ],
    next: { text: 'Nothing else to do. Reopen it if the problem comes back.', cta: { kind: 'reopen', label: 'Reopen request' } },
  },
  {
    id: 'R-2017',
    title: 'Shared mailbox for the Events team',
    category: 'Email',
    icon: 'mailLine',
    status: 'completed',
    statusText: 'Completed',
    latest: 'events@ mailbox created and added to your Outlook.',
    latestAt: 'Last week',
    opened: '27 Nov',
    owner: 'Closed by you',
    conversation: [
      { from: 'you', text: 'Can we get a shared mailbox for the Events team?', at: '27 Nov' },
      { from: 'ai', text: 'Sure. Who should have access?', at: '27 Nov' },
      { from: 'you', text: 'Me, Priya and Tom.', at: '27 Nov' },
      { from: 'ai', text: 'Created events@ and gave all three of you access. It appears in Outlook within an hour.', at: '27 Nov' },
    ],
    progress: steps(['Requested', 'Created', 'Verified', 'Closed'], 4),
    findings: ['Name events@ was free', 'All three people are in the Marketing department'],
    actions: [
      { actor: 'ai', who: 'Illuminaite', text: 'Created the mailbox and set access for 3 people', at: '27 Nov' },
      { actor: 'you', who: 'You', text: 'Confirmed it appears in Outlook', at: '27 Nov' },
    ],
    next: { text: 'Nothing else to do.', cta: { kind: 'reopen', label: 'Reopen request' } },
  },
];

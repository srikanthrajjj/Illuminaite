/* Brightwater sample data, adapted from the client's Intent prototype. Every figure is illustrative. */

export interface Case {
  id: string; u: 'now' | 'today' | 'wait'; live?: number; t: string; who: string; ini: string; role: string;
  clock: string; chips: string[]; mood: string; conf: number; brief: string; tried: string[]; next: string[]; reply: string; sim: string[];
}
export const CASES: Case[] = [
 {
  "id": "B2",
  "u": "now",
  "t": "Board room 2 screen won’t share; trustee meeting at 14:00",
  "who": "Helen Marsh",
  "ini": "HM",
  "role": "CIO · Manchester",
  "clock": "Meeting in 40 min",
  "chips": [
   "Tried 2 fixes",
   "Hardware likely",
   "VIP"
  ],
  "mood": "Calm",
  "conf": 86,
  "brief": "The Teams Room in Board room 2 sees Helen’s laptop but drops the HDMI signal after 3 seconds. Device Doctor reset the receiver and switched inputs remotely; neither helped. The same receiver logged 2 similar faults in November, so the receiver itself is the likely cause.",
  "tried": [
   "Reset the receiver firmware (09:58)",
   "Switched the input source remotely (10:02)",
   "Confirmed the laptop’s output works on another display"
  ],
  "next": [
   "Dispatch Sam Okafor with a spare receiver (12 minutes away)",
   "Move the meeting to Board room 3 and update the invite",
   "Send Helen a wireless casting workaround now"
  ],
  "reply": "Hi Helen, the screen in Board room 2 has a faulty receiver. Sam is bringing a replacement and will be there by 13:40, well before your 14:00. If you need to share before then, tap “Cast” on the room panel. Jordan",
  "sim": [
   "Board room 2 receiver fault, 14 Nov: replaced in 18 min",
   "Glasgow Teams Room HDMI drop, 2 Oct: cable, 9 min"
  ]
 },
 {
  "id": "LG",
  "u": "now",
  "t": "Can’t post month-end journals in Sage",
  "who": "Lewis Grant",
  "ini": "LG",
  "role": "Finance Analyst · London",
  "clock": "Month-end in 2 days",
  "chips": [
   "Access",
   "Waiting on approval",
   "3 messages"
  ],
  "mood": "Frustrated",
  "conf": 91,
  "brief": "Lewis needs the “Journal poster” role in Sage, which is above his role’s default. The Access agent requested approval from his manager (approved) and the Finance system owner (no reply for 26 hours). Lewis has messaged 3 times and month-end closes on Thursday.",
  "tried": [
   "Cleared his Sage session and re-synced permissions",
   "Manager approval received (yesterday 15:12)",
   "Reminder sent to the Finance system owner (09:00)"
  ],
  "next": [
   "Call the Finance system owner, Rachel Moss, now (free until 11:30)",
   "Grant temporary access for 72 hours under the month-end policy",
   "Ask Lewis’s manager to post the journals today"
  ],
  "reply": "Hi Lewis, sorry for the wait. Your manager has approved access and I’m speaking to Rachel Moss, who owns Sage, this morning. You’ll have access before lunch, and I’ll message you the moment it’s live. Jordan",
  "sim": [
   "Sage poster role, Sept month-end: temporary access granted, 12 min",
   "Sage access, June: owner on leave; deputy approved"
  ]
 },
 {
  "id": "DP",
  "u": "now",
  "live": 1,
  "t": "Live call: volunteer locked out, no phone for sign-in codes",
  "who": "Daniel Price",
  "ini": "DP",
  "role": "Volunteer · Glasgow shop",
  "clock": "On hold 1 min",
  "chips": [
   "Identity check",
   "Live call"
  ],
  "mood": "Anxious",
  "conf": 74,
  "brief": "Daniel lost his phone, so he can’t complete multi-factor sign-in. Resetting it needs a person to verify who he is. His volunteer record, rota and email on file are ready for you to check. His shift starts at 15:00.",
  "tried": [
   "Self-service reset blocked: no second factor",
   "Pulled his volunteer record and today’s rota",
   "Prepared a temporary access code, waiting for verification"
  ],
  "next": [
   "Join the call and verify Daniel’s identity",
   "Send a video verification link instead",
   "Ask his shop manager to vouch for him in Teams"
  ],
  "reply": "Hi Daniel, you’re all set. Use the temporary code sent to your personal email to sign in, then add your new phone when you have it. Have a good shift this afternoon. Jordan",
  "sim": [
   "Volunteer MFA reset, 28 Nov: verified by rota and manager, 6 min"
  ]
 },
 {
  "id": "GP",
  "u": "today",
  "t": "4 people in Glasgow can’t print to the floor 1 printer",
  "who": "4 people, merged",
  "ini": "4",
  "role": "Facilities · Glasgow",
  "clock": "Today",
  "chips": [
   "Merged 4 reports",
   "Policy conflict"
  ],
  "mood": "Calm",
  "conf": 93,
  "brief": "Device Doctor pushed the printer driver to 4 laptops and it failed on all of them. A device policy from last week blocks unsigned drivers, and this printer’s driver is unsigned. The fix is a one-off policy exception for this driver.",
  "tried": [
   "Pushed the driver to 4 laptops: failed (policy block)",
   "Confirmed the printer is online and others can print",
   "Found the signed version is not available from the vendor"
  ],
  "next": [
   "Approve a policy exception for this driver only",
   "Replace the printer with the floor 2 model on the next order",
   "Redirect the 4 people to the floor 2 printer for now"
  ],
  "reply": "Hi all, printing on floor 1 should now work. A security setting was blocking the printer’s software, so I’ve made an exception for it. You don’t need to do anything; just print as normal. Jordan",
  "sim": [
   "Unsigned driver blocked, Leeds, Oct: exception approved, 4 min"
  ]
 },
 {
  "id": "SP",
  "u": "today",
  "t": "Suspicious email reported, not in the phishing feed yet",
  "who": "Sarah Ahmed",
  "ini": "SA",
  "role": "Supporter Care · Manchester",
  "clock": "Today",
  "chips": [
   "92% likely phishing",
   "18 inboxes"
  ],
  "mood": "Calm",
  "conf": 92,
  "brief": "Sarah reported an email claiming to be from a major donor asking for bank details to be updated. The sender domain was registered 2 days ago and the reply-to address differs. 18 people received it; nobody has replied or clicked.",
  "tried": [
   "Checked sender, links and domain age",
   "Found the same email in 18 inboxes",
   "Confirmed nobody clicked or replied"
  ],
  "next": [
   "Confirm as phishing and remove it from all 18 inboxes",
   "Send it to the security team for review first",
   "Mark it as safe"
  ],
  "reply": "Hi Sarah, thank you, you were right. It was a phishing email and it has now been removed from everyone’s inbox. Nobody was affected. Jordan",
  "sim": [
   "Fake donor bank-change email, Nov: removed from 31 inboxes"
  ]
 },
 {
  "id": "AO",
  "u": "today",
  "t": "Monitor flickers; hardware fault, needs a desk visit",
  "who": "Ama Owusu",
  "ini": "AO",
  "role": "Grants Officer · London",
  "clock": "Today",
  "chips": [
   "Escalated by Device Doctor",
   "Replacement ordered"
  ],
  "mood": "Calm",
  "conf": 95,
  "brief": "Device Doctor ruled out drivers and the cable remotely. The monitor is 5 years old and the fault pattern matches a failing backlight. A replacement arrives tomorrow; it just needs someone to swap it.",
  "tried": [
   "Updated display driver",
   "Tested with a different cable via Ama",
   "Ordered a replacement monitor (arrives Thu)"
  ],
  "next": [
   "Book a desk visit for Thursday at 10:00",
   "Ask Ama to swap it herself with a guide",
   "Lend her a spare monitor today"
  ],
  "reply": "Hi Ama, your new monitor arrives tomorrow. I’ve booked Sam to swap it at your desk on Thursday at 10:00; it takes about 10 minutes. Jordan",
  "sim": [
   "Backlight failure, Sept: replaced at desk, 12 min"
  ]
 },
 {
  "id": "AD",
  "u": "today",
  "t": "Adobe Creative Cloud for 3 people in Comms",
  "who": "Priti Nair",
  "ini": "PN",
  "role": "Head of Comms · London",
  "clock": "Today",
  "chips": [
   "Paid request",
   "Cheaper option found"
  ],
  "mood": "Calm",
  "conf": 81,
  "brief": "Priti asked for 3 full Adobe licences (£2,100 a year). Usage data shows 2 of the 3 only edit social images, which Canva (already licensed) covers. One full licence and two Adobe Express licences would cost £840 a year.",
  "tried": [
   "Checked what each person does today",
   "Confirmed Canva licences are available",
   "Priced both options"
  ],
  "next": [
   "Recommend 1 full licence and 2 Express licences",
   "Approve 3 full licences as requested",
   "Ask Priti to confirm what each person needs"
  ],
  "reply": "Hi Priti, I can get this sorted today. Based on what the team does, one full Adobe licence plus two Adobe Express licences covers everything for £840 a year instead of £2,100. Shall I go ahead? Jordan",
  "sim": [
   "Design software request, Fundraising, Aug: mixed licences, saved £900"
  ]
 },
 {
  "id": "TL",
  "u": "wait",
  "t": "Teams calls dropping for a home worker in Leeds",
  "who": "Tom Hughes",
  "ini": "TH",
  "role": "Data Analyst · home",
  "clock": "Waiting on Tom",
  "chips": [
   "Home network",
   "Reply drafted"
  ],
  "mood": "Calm",
  "conf": 78,
  "brief": "Tom’s laptop is healthy but his home Wi-Fi drops for 2–3 seconds every few minutes. It’s probably his router. I’ve drafted simple steps for him; we’re waiting for him to try them.",
  "tried": [
   "Ran a network test on Tom’s laptop",
   "Ruled out VPN and Teams service issues"
  ],
  "next": [
   "Send the drafted router steps",
   "Offer a 4G backup dongle",
   "Schedule a call with Tom"
  ],
  "reply": "Hi Tom, your laptop is fine, but your home Wi-Fi is briefly dropping. Try restarting your router and moving the laptop closer to it. If it keeps happening, I can send you a 4G backup. Jordan",
  "sim": [
   "Home Wi-Fi drops, Oct: router restart fixed it"
  ]
 },
 {
  "id": "GM",
  "u": "wait",
  "t": "New starter missing the “Grants” shared mailbox",
  "who": "Ellie Shaw",
  "ini": "ES",
  "role": "Grants Assistant · London",
  "clock": "Waiting on owner",
  "chips": [
   "Owner approval",
   "Reply drafted"
  ],
  "mood": "Calm",
  "conf": 89,
  "brief": "Ellie’s role template doesn’t include the Grants mailbox. Its owner needs to approve; the request went out at 09:20.",
  "tried": [
   "Checked her role template",
   "Requested owner approval"
  ],
  "next": [
   "Add the mailbox to the Grants Assistant template for future starters",
   "Chase the mailbox owner",
   "Wait for approval"
  ],
  "reply": "Hi Ellie, the Grants mailbox needs its owner’s OK, which I’ve requested. It’ll appear in Outlook automatically once approved, usually within the hour. Jordan",
  "sim": [
   "Shared mailbox for new starter, Nov: template updated"
  ]
 }
];

export const CALL: [string, string][] = [["Daniel", "Hi, I’m locked out and I’ve got a shift this afternoon."], ["cue", "Verify: ask for his volunteer ID and the shop he works at. Rota shows Glasgow, Byres Road, 15:00."], ["You", "No problem, Daniel. Can you tell me your volunteer ID and which shop you’re at today?"], ["Daniel", "It’s V-20417, and I’m at Byres Road."], ["cue", "Both match his record. Identity verified to policy level 2. Temporary code ready to send."], ["cue", "He sounds anxious about his shift. Reassure him it will be sorted in a minute."], ["You", "That all matches. I’m sending a code to your personal email now. You’ll be in well before 3."]];

export interface Agent { name: string; does: string; level: 1 | 2 | 3 | 4; now: string; week: string; success: string }
export const AGENTS: Agent[] = [
  { name: 'Sentinel', does: 'Listens to every signal; triages and merges duplicates', level: 4, now: 'Merging reports into S-204', week: '2,310', success: '99%' },
  { name: 'Device Doctor', does: 'Laptop and endpoint health', level: 3, now: 'Clearing disk on 3 laptops', week: '412', success: '94%' },
  { name: 'Access agent', does: 'Accounts, licences, permissions', level: 3, now: 'Provisioning Tom Reid', week: '236', success: '98%' },
  { name: 'Network Watch', does: 'Network, Wi-Fi, firewalls', level: 2, now: 'Waiting for approval on S-204', week: '41', success: '91%' },
  { name: 'Change Advisor', does: 'Risk, plans, scheduling, monitoring', level: 2, now: 'Assessing CHG-311', week: '18', success: '96%' },
  { name: 'Knowledge Curator', does: 'Writes, updates and retires articles', level: 3, now: 'Rewriting 19 articles', week: '64', success: '97%' },
  { name: 'CMDB Steward', does: 'Discovery, data quality, dependencies', level: 4, now: 'Merging duplicate records', week: '1,120', success: '99%' },
  { name: 'Comms', does: 'Tells affected people what is happening', level: 4, now: 'Updating 212 people on S-204', week: '38', success: '100%' },
  { name: 'Platform Steward', does: 'Configuration health and technical debt', level: 1, now: 'Reviewing unused workflows', week: '12', success: 'New' },
];
export const LEVELS = ['', 'Observes and suggests', 'Acts on standard changes, asks otherwise', 'Acts within policy; fleet-wide actions need approval', 'Autonomous within guardrails'];
export const GUARDRAILS: Record<string, string[]> = {
  default: ['Prefers actions that can be undone, and snapshots before it changes anything', 'Never touches personal data or spends money without a person', 'Stops and hands over with full context when confidence drops below 70%'],
  'Device Doctor': ['Restarts only with the owner’s OK, and never during a meeting in their calendar', 'Fleet actions over 25 devices need approval from IT Operations', 'Never wipes a device or deletes user files'],
  'Network Watch': ['Firewall changes only from the pre-approved standard change list', 'Rolls back automatically if latency or sign-in success gets worse', 'Anything outside a maintenance window needs approval'],
};

export const FEED: [string, string, 'ai' | 'warn' | 'ok'][] = [
  ['Sentinel', '14 concierge conversations mention Salesforce. Merged into situation S-204.', 'ai'],
  ['Network Watch', 'Latency to Salesforce from MAN-EDGE-02 is 1.9 s (normally 180 ms).', 'warn'],
  ['Device Doctor', 'Fixed Teams cache bloat on 6 laptops before their owners noticed.', 'ok'],
  ['Access agent', 'Granted “Grants 2027” SharePoint to 3 people by role. No approval needed.', 'ok'],
  ['Knowledge Curator', 'Drafted “Working from the call sheet export while Salesforce is slow”.', 'ai'],
  ['CMDB Steward', 'Discovered 2 new printers in Glasgow and linked them to Facilities.', 'ok'],
  ['Change Advisor', 'CHG-311 Wi-Fi firmware: risk lowered after a successful pilot.', 'ai'],
  ['Security', 'Blocked a sign-in from an unusual location. User verified via the app.', 'warn'],
  ['Comms', 'Sent a status update to 212 affected people about S-204.', 'ai'],
  ['Device Doctor', 'Predicted SSD failure on BW-LT-0219 within 30 days. Replacement ordered.', 'ok'],
];

export const SERVICES: [string, 'ok' | 'warn' | 'blip', string][] = [
  ['Fundraising and CRM', 'warn', 'Degraded · Manchester · 41 min'], ['Email and collaboration', 'ok', 'Healthy'], ['Website and donations', 'blip', 'Healthy · 1 blip at 03:10'],
  ['Finance and payroll', 'ok', 'Healthy · month-end 28 Dec'], ['Case management', 'ok', 'Healthy'], ['Network and identity', 'warn', 'Manchester edge latency'], ['HR and people', 'ok', 'Healthy'],
];

/* ---------------------------------------------------------------- understanding a request */
export type Lens = 'thinking' | 'home' | 'concierge' | 'workbench' | 'command' | 'situations' | 'agents' | 'change' | 'platform' | 'briefing';
const KIND: [RegExp, string, string, Lens][] = [
  [/ticket|queue|my cases|workbench|backlog/, 'Work my queue', 'Workbench triage', 'workbench'],
  [/slow|laptop|freez|crash|broken|not working|error|print|wifi|password|locked|sign ?in|mfa|phone/, 'Fix a problem', 'Device Doctor', 'concierge'],
  [/access|licen|permission|database/, 'Get access', 'Access agent', 'concierge'],
  [/starter|onboard|new hire/, 'Set someone up', 'Access agent and Device Doctor', 'concierge'],
  [/change|upgrade|firmware|deploy|patch/, 'Make a change', 'Change Advisor', 'change'],
  [/workflow|process|catalogue|configure|build|create a/, 'Build or configure', 'Platform Steward', 'platform'],
  [/cost|board|briefing|budget|trend|roi/, 'Understand performance', 'Executive briefing', 'briefing'],
  [/salesforce|outage|incident|root cause|down/, 'Investigate an issue', 'Sentinel and Network Watch', 'situations'],
  [/agent|approv/, 'Supervise agents', 'Agent workspace', 'agents'],
  [/health|operations|service status/, 'Check service health', 'Sentinel', 'command'],
];
export interface Reading { kind: string; who: string; lens: Lens; confidence: number }
export function interpret(q: string): Reading {
  const t = q.toLowerCase();
  // “change” also matches plain requests such as “change my password”; prefer the fix reading there.
  const order = /password|laptop|phone/.test(t) ? KIND.filter((k) => k[3] !== 'change') : KIND;
  for (const [re, kind, who, lens] of order) if (re.test(t)) return { kind, who, lens, confidence: Math.min(97, 80 + Math.round(t.length / 5)) };
  return { kind: 'Ask for help', who: 'Concierge, then a person if needed', lens: 'concierge', confidence: 70 };
}
export const SUGGESTIONS = [
  'My laptop is running slowly, and I have an important presentation in an hour',
  'Why is Salesforce slow in Manchester?',
  'Upgrade the Manchester Wi-Fi controllers next week',
  'Create an onboarding process for our UK offices',
  'How has cost to serve changed this year?',
];

/* ---------------------------------------------------------------- Ask drawer, per lens */
export const COPILOT: Record<Lens, { ctx: string; q: [string, string][] }> = {
  thinking: { ctx: 'the product thinking', q: [
    ['How is this different from ServiceNow?', 'ServiceNow organises work around tables and modules: incident, request and change, each with its own forms and queues. Illuminaite organises work around the outcome a person asked for, and decides which processes run underneath. Agents do the routine work and the platform maintains its own configuration, so you need far fewer specialists to run it.'],
    ['What could we build first?', 'The concierge and the agent workspace, on top of endpoint management and identity APIs. They show value within weeks through fewer tickets and faster fixes. Self-maintenance is the long-term moat and needs R&D.']] },
  home: { ctx: 'Priya’s day', q: [
    ['What did you do for me overnight?', 'Three things: cleared 11 GB on your laptop at 07:10, updated and tested Board room 2’s display, and removed a phishing email from your inbox and 45 others. None of it needed you.'],
    ['Will anything affect my presentation?', 'Unlikely. Salesforce is slow in Manchester, but your deck doesn’t use it. Board room 2 tested fine. I’ll check your laptop at 13:30 and there’s a backup ready at reception.']] },
  concierge: { ctx: 'a conversation with Priya', q: [
    ['What can you fix without a person?', 'On a laptop I can clear caches and disk space, pause sync, schedule updates, restart with your OK, reinstall approved apps and grant access your role allows. Anything risky, paid or unusual goes to a person with full context.'],
    ['Why didn’t you raise a ticket?', 'Nothing needed a queue. The work is still recorded with every action I took, so IT has a full audit trail, any action can be undone, and Device Doctor learns from it.']] },
  workbench: { ctx: 'Jordan’s queue', q: [
    ['What should I do first?', 'Board room 2 first: Helen’s trustee meeting starts in 40 minutes and Sam is 12 minutes away with a spare. Then Lewis Grant’s Sage access, because month-end closes in 2 days. Daniel is waiting on the phone for an identity check, which takes about 3 minutes.'],
    ['Why are there so few tickets?', 'Agents resolved 214 of 241 items since 08:00 and merged 23 duplicates. What reaches you is what needs judgement: hardware, money, identity checks and unhappy people.']] },
  command: { ctx: '1 situation, 3 decisions waiting', q: [
    ['What should I worry about today?', 'Only S-204. Fundraising in Manchester is degraded, the likely cause is last night’s firewall rule and the fix is reversible. Approving it takes one click.'],
    ['What did agents prevent today?', '14 incidents: 6 laptops with Teams cache bloat, 4 near-full disks, 2 expiring certificates, 1 predicted SSD failure and 1 suspicious sign-in. Roughly 40 hours of disruption avoided.']] },
  situations: { ctx: 'situation S-204', q: [
    ['How confident are you in the cause?', '78%. Only Manchester is affected, the slowdown started at the morning peak after the firewall change, and it matches problem P-041 from August. If the fix doesn’t work within 2 minutes, I’ll test the Salesforce hypothesis next.'],
    ['Who else should know?', 'Fundraising leadership, because 9 donor calls are at risk this morning. I’ve drafted a two-line update for the Fundraising Director, ready to send when you are.']] },
  agents: { ctx: '9 agents, decisions waiting', q: [
    ['Which agent has earned more autonomy?', 'Device Doctor: 412 fixes this week at 94% success, and every fleet action you approved last month succeeded. Raising its approval threshold from 25 to 100 devices would remove about 6 approvals a week.'],
    ['Where are agents struggling?', 'Network Watch is at 91% success, mostly because firewall knowledge sits with one engineer. Documenting it would help both the agent and your resilience.']] },
  change: { ctx: 'planning CHG-311', q: [
    ['Why isn’t CAB needed?', 'Your change policy lets reversible changes with a risk score under 40 skip CAB. This one scores 28. The Network lead still approves it and everything is logged.'],
    ['What went wrong last time?', 'CHG-212 failed because the controller certificate expired mid-upgrade. This plan renews the certificate first, which removes that failure mode.']] },
  platform: { ctx: 'platform health', q: [
    ['What’s our biggest technical debt?', 'Two custom scripts that duplicate built-in features, and 7 unused workflows. Fixing them adds 3 points of platform health and removes about 2 hours of maintenance a month.'],
    ['How long would this take on a traditional platform?', 'An onboarding workflow like this is usually a multi-week project with a developer, a process analyst and testing. Here it takes minutes and is tested and monitored automatically. Treat that as an illustrative comparison.']] },
  briefing: { ctx: 'the December briefing', q: [
    ['Summarise this for the board in two sentences', 'IT cost per employee is down 23% this year while service availability rose to 99.6%, because AI agents now resolve most routine issues. The main risk is dependence on one network engineer, which we are addressing this month.'],
    ['What’s the return so far?', 'Roughly £210,000 a year lower cost to serve and about 13,000 employee hours given back. These are illustrative figures from sample data.']] },
};

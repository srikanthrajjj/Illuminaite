/*
 * Platform admin (Daniel Price, Head of IT Operations). Simulated data for the admin console:
 * attention items, AI agents and their autonomy, rules, the audit log, integrations.
 */

export const ADMIN = { name: 'Daniel Price', initials: 'DP', role: 'Head of IT Operations', short: 'Platform admin' };

/* ---------------- AI agents ---------------- */

export type Level = 'suggest' | 'ask' | 'do';
export const LEVELS: { id: Level; label: string; help: string }[] = [
  { id: 'suggest', label: 'Suggest', help: 'Shows a recommendation. A person does the work.' },
  { id: 'ask', label: 'Ask first', help: 'Prepares the action and waits for a person to approve it.' },
  { id: 'do', label: 'Do it', help: 'Acts on its own, logs it, and it can be undone.' },
];
export const levelLabel = (l: Level) => LEVELS.find((x) => x.id === l)!.label;

export interface AgentAction { id: string; label: string; level: Level; risk: 'low' | 'medium' | 'high'; stat: string; doNote?: string }
export interface Guardrail { id: string; label: string; on: boolean }
export interface Run { at: string; text: string; result: string }
export interface Agent { id: string; name: string; does: string; active: boolean; actions7d: number; asked7d: number; undone7d: number; actions: AgentAction[]; guardrails: Guardrail[]; runs: Run[] }

export const AGENTS: Agent[] = [
  {
    id: 'n-triage', name: 'Network triage', active: true, actions7d: 2410, asked7d: 38, undone7d: 0,
    does: 'Reads new network and VPN requests, checks sign-in traces and gateway health, and proposes a fix.',
    actions: [
      { id: 'group', label: 'Group similar requests', level: 'do', risk: 'low', stat: '1,906 runs in 30 days · 2 undone' },
      { id: 'reset', label: 'Reset a person’s VPN session', level: 'ask', risk: 'low', stat: 'You approved 38 of 38 this week', doNote: 'Illuminaite will reset VPN sessions without asking. In the last 30 days, 214 resets were approved and none were undone.' },
      { id: 'cert', label: 'Re-issue a device certificate', level: 'ask', risk: 'medium', stat: '21 approved, 1 declined in 30 days', doNote: 'Illuminaite will re-issue device certificates on its own. The employee is told first, and you can undo it from the Audit log.' },
      { id: 'notify', label: 'Message affected employees', level: 'ask', risk: 'medium', stat: '9 messages in 30 days', doNote: 'Illuminaite will message employees about network issues without review.' },
      { id: 'rollback', label: 'Roll back a gateway policy', level: 'suggest', risk: 'high', stat: 'High risk: always needs a change approval' },
    ],
    guardrails: [
      { id: 'vip', label: 'Never act on executive or VIP devices', on: true },
      { id: 'blast', label: 'Stop and ask if more than 50 people would be affected', on: true },
      { id: 'hours', label: 'Only act between 08:00 and 18:00', on: false },
      { id: 'tell', label: 'Tell the employee before changing their device', on: true },
    ],
    runs: [
      { at: '10:26', text: 'Grouped 14 VPN requests into a possible major incident', result: 'Done' },
      { at: '09:58', text: 'Reset the VPN session for Ben Hughes', result: 'Approved by Rahul Sharma' },
      { at: '09:41', text: 'Proposed a certificate re-issue for BW-LT-0419', result: 'Waiting for Rahul Sharma' },
      { at: '09:12', text: 'Reset the VPN session for Hannah Clarke', result: 'Approved by Rahul Sharma' },
      { at: '08:50', text: 'Checked gateway health after Change 4471', result: 'Done' },
    ],
  },
  {
    id: 'access', name: 'Access requests', active: true, actions7d: 1730, asked7d: 96, undone7d: 1,
    does: 'Checks licences and approvers for app access, then sets up access once it’s approved.',
    actions: [
      { id: 'check', label: 'Check licence and approver', level: 'do', risk: 'low', stat: '1,212 runs in 30 days' },
      { id: 'grant', label: 'Grant standard app access after approval', level: 'do', risk: 'low', stat: '388 runs · 1 undone' },
      { id: 'remove', label: 'Remove licences unused for 90 days', level: 'ask', risk: 'medium', stat: '9 removed yesterday', doNote: 'Illuminaite will remove unused licences after telling the owner 14 days ahead.' },
      { id: 'admin', label: 'Grant admin rights', level: 'suggest', risk: 'high', stat: 'High risk: always needs a person' },
    ],
    guardrails: [
      { id: 'sod', label: 'Never grant access the requester’s manager hasn’t approved', on: true },
      { id: 'fin', label: 'Ask first for finance and payroll systems', on: true },
    ],
    runs: [
      { at: '10:12', text: 'Set up Salesforce access for Tom Reid', result: 'Done after Aisha Khan approved' },
      { at: 'Yesterday', text: 'Removed 9 unused Figma licences', result: 'Approved by you' },
    ],
  },
  {
    id: 'device', name: 'Device health', active: true, actions7d: 1650, asked7d: 61, undone7d: 2,
    does: 'Runs health checks on laptops and fixes common problems like full disks and stuck updates.',
    actions: [
      { id: 'health', label: 'Run a health check', level: 'do', risk: 'low', stat: '1,402 runs in 30 days' },
      { id: 'disk', label: 'Clear temporary files', level: 'ask', risk: 'low', stat: '58 approved, 0 declined', doNote: 'Illuminaite will clear temporary files without asking. Personal files are never touched.' },
      { id: 'reinstall', label: 'Reinstall an app', level: 'ask', risk: 'medium', stat: '33 approved, 2 undone', doNote: 'Illuminaite will reinstall apps on its own while the person is signed in.' },
      { id: 'wipe', label: 'Wipe a device', level: 'suggest', risk: 'high', stat: 'High risk: always needs a person' },
    ],
    guardrails: [{ id: 'tell', label: 'Tell the employee before changing their device', on: true }],
    runs: [{ at: '10:02', text: 'Health check on BW-LT-0388', result: 'Done' }],
  },
  {
    id: 'kb', name: 'Knowledge upkeep', active: true, actions7d: 120, asked7d: 14, undone7d: 0,
    does: 'Spots articles that give wrong answers, drafts updates and keeps sources fresh.',
    actions: [
      { id: 'flag', label: 'Flag out-of-date articles', level: 'do', risk: 'low', stat: '19 flagged in 30 days' },
      { id: 'draft', label: 'Draft article updates', level: 'do', risk: 'low', stat: '14 drafts in 30 days' },
      { id: 'publish', label: 'Publish article updates', level: 'ask', risk: 'medium', stat: '12 published, 2 edited first', doNote: 'Illuminaite will publish its own updates. Authors are told and can roll back.' },
    ],
    guardrails: [{ id: 'policy', label: 'Never change HR or policy articles', on: true }],
    runs: [{ at: '10:41', text: 'Flagged KB-0112 “Connect to the VPN” as out of date', result: 'Waiting for you' }],
  },
  {
    id: 'mi', name: 'Major incident watch', active: true, actions7d: 330, asked7d: 3, undone7d: 0,
    does: 'Watches for many people reporting the same thing and helps run the incident.',
    actions: [
      { id: 'group', label: 'Group related requests', level: 'do', risk: 'low', stat: '330 runs this week' },
      { id: 'declare', label: 'Declare a possible major incident', level: 'ask', risk: 'medium', stat: '1 this week', doNote: 'Illuminaite will declare major incidents and page the on-call lead without asking.' },
      { id: 'p1', label: 'Raise to P1 when more than 100 people are affected', level: 'do', risk: 'medium', stat: '1 this week' },
      { id: 'broadcast', label: 'Send a broadcast update', level: 'ask', risk: 'high', stat: 'High risk: always needs a person' },
    ],
    guardrails: [{ id: 'notify', label: 'Always tell Marcus Bell when an incident goes to P1', on: true }],
    runs: [{ at: '10:26', text: 'Flagged a possible major incident: VPN sign-ins', result: 'Taken by Rahul Sharma' }],
  },
];

/* ---------------- Rules ---------------- */

export interface Rule { id: string; text: string; kind: string; state: 'on' | 'pilot' | 'draft' | 'off'; hits: string; by: string }
export const RULES: Rule[] = [
  { id: 'r1', kind: 'Assignment', text: 'When a request is about VPN or Wi-Fi, assign it to Service desk L1.', state: 'on', hits: '312 in 30 days', by: 'Grace Liu' },
  { id: 'r2', kind: 'Approval', text: 'When someone requests software, ask their manager to approve.', state: 'on', hits: '196 in 30 days', by: 'Daniel Price' },
  { id: 'r3', kind: 'Escalation', text: 'When a P1 incident is open for 30 minutes, page the on-call lead.', state: 'on', hits: '2 in 30 days', by: 'Marcus Bell' },
  { id: 'r4', kind: 'Workflow', text: 'When a new starter joins, create laptop, email and Okta tasks.', state: 'on', hits: '18 in 30 days', by: 'Leah Morgan' },
  { id: 'r5', kind: 'SLA', text: 'When an employee confirms a fix, close the request after 24 hours.', state: 'on', hits: '540 in 30 days', by: 'Daniel Price' },
  { id: 'r6', kind: 'Assignment', text: 'When a request mentions printers in Leeds, assign it to Facilities.', state: 'off', hits: '0 in 30 days', by: 'Grace Liu' },
];

/** Sample requests from the last 7 days, used to preview a rule. */
export interface Sample { id: string; who: string; title: string; cat: string; office: string; team: string; cost?: number; app?: string }
export const SAMPLES: Sample[] = [
  { id: 'R-2041', who: 'Aisha Khan', title: 'VPN not connecting, authentication failed', cat: 'VPN / remote access', office: 'Manchester', team: 'Service desk L1' },
  { id: 'R-2036', who: 'Ben Hughes', title: 'VPN drops every 10 minutes', cat: 'VPN / remote access', office: 'Manchester', team: 'Service desk L1' },
  { id: 'R-2033', who: 'Hannah Clarke', title: 'Can’t reach shared drives on VPN', cat: 'VPN / remote access', office: 'Manchester', team: 'Service desk L1' },
  { id: 'R-2027', who: 'Omar Siddiqui', title: 'VPN slow from home', cat: 'VPN / remote access', office: 'London', team: 'Service desk L1' },
  { id: 'R-2025', who: 'Chloe Evans', title: 'Wi-Fi keeps dropping on floor 3', cat: 'Wi-Fi', office: 'Manchester', team: 'Service desk L1' },
  { id: 'R-2022', who: 'Jack Turner', title: 'Wi-Fi asks me to sign in every hour', cat: 'Wi-Fi', office: 'London', team: 'Service desk L1' },
  { id: 'R-2019', who: 'Sofia Martins', title: 'Need access to Tableau', cat: 'Application access', office: 'Leeds', team: 'Service desk L1' },
  { id: 'R-2018', who: 'Ravi Patel', title: 'Need access to the Finance SharePoint', cat: 'Application access', office: 'Manchester', team: 'Service desk L1' },
  { id: 'R-2015', who: 'Ella Wright', title: 'Laptop fan is very loud', cat: 'Device', office: 'Leeds', team: 'Service desk L1' },
  { id: 'R-2012', who: 'Noah Baker', title: 'Outlook won’t open', cat: 'Email', office: 'London', team: 'Service desk L1' },
];
export const SOFTWARE: Sample[] = [
  { id: 'R-2038', who: 'Aisha Khan', title: 'Figma Professional', cat: 'Software', office: 'Manchester', team: 'Waiting for manager · 2 days', cost: 12, app: 'Figma' },
  { id: 'R-2031', who: 'Ravi Patel', title: 'Adobe Acrobat Pro', cat: 'Software', office: 'Manchester', team: 'Waiting for manager · 1 day', cost: 16, app: 'Acrobat' },
  { id: 'R-2024', who: 'Sofia Martins', title: 'Miro', cat: 'Software', office: 'Leeds', team: 'Approved after 3 days', cost: 8, app: 'Miro' },
  { id: 'R-2017', who: 'Jack Turner', title: 'Adobe Creative Cloud', cat: 'Software', office: 'London', team: 'Declined', cost: 85, app: 'Creative Cloud' },
];

export const CATS = ['VPN / remote access', 'Wi-Fi', 'Application access', 'Device', 'Email', 'Any topic'];
export const OFFICES = ['Manchester', 'London', 'Leeds', 'Any office'];
export const TEAMS = ['Network support', 'Service desk L1', 'Access and identity', 'Endpoints', 'Applications'];
export const LIMITS = [25, 50, 100];

/* ---------------- Audit log ---------------- */

export interface AuditEntry { id: string; at: string; day: 'Today' | 'Yesterday'; who: string; ai?: boolean; what: string; why: string; area: string; undo?: 'yes' | 'done' }
export const AUDIT: AuditEntry[] = [
  { id: 'a1', day: 'Today', at: '10:41', who: 'Illuminaite · Knowledge upkeep', ai: true, area: 'Knowledge', what: 'Flagged KB-0112 “Connect to the VPN” as out of date', why: 'Gateway policy v14 changed the sign-in steps. 12 answers this week used the old steps.' },
  { id: 'a2', day: 'Today', at: '10:26', who: 'Illuminaite · Major incident watch', ai: true, area: 'Incidents', what: 'Grouped 14 VPN requests into a possible major incident', why: 'Same error on the same gateway within 45 minutes.', undo: 'yes' },
  { id: 'a3', day: 'Today', at: '09:58', who: 'Illuminaite · Network triage', ai: true, area: 'AI agents', what: 'Reset the VPN session for Ben Hughes', why: 'Approved by Rahul Sharma.' },
  { id: 'a4', day: 'Today', at: '09:12', who: 'Grace Liu', area: 'Rules', what: 'Changed the P3 resolution target from 8 hours to 6 hours', why: 'Q4 service review.', undo: 'yes' },
  { id: 'a5', day: 'Today', at: '07:40', who: 'Marcus Bell', area: 'Changes', what: 'Published gateway sign-in policy v14 (Change 4471)', why: 'Planned Device CA 2 migration. Roll back from Change events, not here.' },
  { id: 'a6', day: 'Yesterday', at: '17:05', who: 'Daniel Price', area: 'AI agents', what: 'Device health: “Run a health check” moved from Ask first to Do it', why: '1,402 runs in 30 days and none undone.', undo: 'yes' },
  { id: 'a7', day: 'Yesterday', at: '14:20', who: 'Illuminaite · Access requests', ai: true, area: 'People & access', what: 'Removed 9 unused Figma licences', why: 'Not opened in 90 days. Owners were told 14 days ago. Approved by Daniel Price.', undo: 'yes' },
  { id: 'a8', day: 'Yesterday', at: '11:02', who: 'Leah Morgan', area: 'Catalog & forms', what: 'Added “Travel laptop loan” to the catalog', why: 'Requested by the Fundraising team.', undo: 'yes' },
];

/* ---------------- Placeholder pages ---------------- */

export const INTEGRATIONS = [
  { id: 'okta', name: 'Okta', what: 'People, groups and sign-in', state: 'failed' as const, note: 'Sync failed at 06:10. Okta limited the number of requests.' },
  { id: 'intune', name: 'Microsoft Intune', what: 'Devices and compliance', state: 'ok' as const, note: 'Synced 4 minutes ago · 2,318 devices' },
  { id: 'teams', name: 'Microsoft Teams', what: 'Ask Illuminaite in chat, updates', state: 'ok' as const, note: 'Healthy · 1,140 conversations this week' },
  { id: 'slack', name: 'Slack', what: 'Ask Illuminaite in chat, updates', state: 'ok' as const, note: 'Healthy · 212 conversations this week' },
  { id: 'cmdb', name: 'Infrastructure discovery', what: 'Servers, gateways and dependencies', state: 'ok' as const, note: 'Last scan 02:00 · 1,036 items' },
  { id: 'hr', name: 'Workday', what: 'Joiners, movers and leavers', state: 'ok' as const, note: 'Synced at 06:00 · 4 joiners today' },
];

export const CATALOG = [
  { title: 'Request app access', meta: 'Access and apps · 3 fields · 412 requests in 30 days' },
  { title: 'New starter setup', meta: 'People and HR · 4 fields · 18 requests' },
  { title: 'Travel laptop loan', meta: 'Devices · 3 fields · added yesterday' },
  { title: 'Report a problem', meta: 'IT support · 1 field, Illuminaite fills the rest · 1,204 requests' },
  { title: 'Book a desk', meta: 'Workplace · 2 fields · 96 requests' },
];

export const KNOWLEDGE = [
  { title: 'Connect to the VPN', meta: 'KB-0112 · Out of date · 12 wrong answers this week', flag: true },
  { title: 'Set up work email on a new phone', meta: 'KB-0087 · Used in 64 answers · Reviewed 2 weeks ago' },
  { title: 'Report a phishing email', meta: 'KB-0041 · Used in 31 answers · Reviewed last month' },
  { title: 'Move your MFA app to a new phone', meta: 'KB-0066 · Used in 28 answers · Reviewed 3 months ago' },
  { title: 'Sources Illuminaite reads', meta: 'Knowledge base, IT policies (SharePoint), Intune device notes · 3 sources' },
];

export const PEOPLE = [
  { title: 'Rahul Sharma', meta: 'Network support · Agent · Manchester' },
  { title: 'Aisha Khan', meta: 'Fundraising · Employee · Manchester' },
  { title: 'Marcus Bell', meta: 'IT operations · Change approver, on-call lead' },
  { title: 'Grace Liu', meta: 'Service desk · Admin (rules and SLAs)' },
  { title: 'Leah Morgan', meta: 'Access and identity · Admin (catalog and access)' },
];

export const SETTINGS = [
  { id: 'brand', title: 'Branding', items: ['Logo and colours', 'Name shown to employees', 'Email footer'] },
  { id: 'lang', title: 'Language and tone', items: ['Languages offered', 'How Illuminaite writes to employees', 'Words to avoid'] },
  { id: 'notify', title: 'Notifications', items: ['Email and chat updates', 'Quiet hours', 'Broadcast approvers'] },
  { id: 'data', title: 'Data and retention', items: ['Keep conversations for', 'Attachments', 'Delete a person’s data'] },
  { id: 'sec', title: 'Security', items: ['Single sign-on', 'API keys', 'IP allow list'] },
  { id: 'adv', title: 'Advanced', items: ['High-risk actions', 'Rule order', 'Export configuration'] },
];

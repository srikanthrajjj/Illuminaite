/*
 * Records (incidents and problems) for the platform admin. One shape so incident, problem and,
 * later, change share the same list and record layout. Simulated data; story clock is today.
 */

export type RStatus = 'new' | 'in_progress' | 'on_hold' | 'resolved';
export const STATUS_LABEL: Record<RStatus, string> = { new: 'New', in_progress: 'In progress', on_hold: 'On hold', resolved: 'Resolved' };
export type Prio = 'P1' | 'P2' | 'P3' | 'P4';

export interface Activity { at: string; who: string; ai?: boolean; kind: 'note' | 'message' | 'system' | 'action'; text: string }

export const RES_CODES = ['Solved (permanently)', 'Solved (workaround)', 'Duplicate of another incident', 'Not reproducible', 'Cancelled by caller'];
export interface Resolution { code: string; notes: string; by: string; at: string; problem?: string; change?: string }

/** What Illuminaite knows about each affected item (from infrastructure discovery). */
export const CI_INFO: Record<string, { type: string; owner: string; state: string; note: string }> = {
  'BW-LT-0419': { type: 'Laptop · Dell Latitude 7440', owner: 'Aisha Khan', state: 'Device CA 1 certificate', note: 'Connects through vpn-man-1. Certificate expires 2027.' },
  'vpn-man-1': { type: 'VPN gateway · Manchester', owner: 'Network support', state: 'Healthy · policy v14', note: '312 active sessions. Rejecting Device CA 1 since 07:40.' },
  'payroll-db-01': { type: 'Database · PostgreSQL 15', owner: 'Applications', state: 'Connection pool at 300 of 300', note: 'Used by Payroll & HR portal. Change CHG-4476 on Saturday.' },
  'PRN-LDS-02': { type: 'Printer · Leeds floor 2', owner: 'Facilities', state: 'Offline since 06:12', note: 'Lost its network address overnight.' },
};
export const CHANGE_FOR: Record<string, string> = { 'PRB-0412': 'CHG-4480', 'PRB-0409': 'CHG-4476' };

export interface Incident {
  id: string; title: string; caller: string; callerMeta: string; status: RStatus; priority: Prio; slaMins: number;
  owner: string | null; team: string; service: string; ci: string; category: string; opened: string; parent?: string; problem?: string;
  /** Network incident that matches the MI-0042 pattern but isn't linked yet. */
  likeMi?: boolean;
  /** Set when resolved: what fixed it, by whom, and the linked problem or change. */
  resolution?: Resolution;
  reopened?: number;
  summary: string; next: { text: string; cta: string };
  activity: Activity[];
}

const vpnActivity = (who: string, at: string): Activity[] => [
  { at, who, kind: 'message', text: 'VPN says “authentication failed” since I got in this morning.' },
  { at, who: 'Illuminaite', ai: true, kind: 'system', text: 'Checked the sign-in trace: device certificate issued by Device CA 1 was rejected by gateway vpn-man-1.' },
  { at, who: 'Illuminaite', ai: true, kind: 'system', text: 'Matched the MI-0042 pattern (policy v14, 07:40). Suggested linking.' },
];

export const INCIDENTS: Incident[] = [
  { id: 'INC-3107', title: 'VPN not connecting since this morning', caller: 'Aisha Khan', callerMeta: 'Fundraising · Manchester', status: 'in_progress', priority: 'P2', slaMins: 200, owner: 'Rahul Sharma', team: 'Network support', service: 'Remote access (VPN)', ci: 'BW-LT-0419 · vpn-man-1', category: 'Network', opened: '09:12', parent: 'MI-0042', problem: 'PRB-0412',
    summary: 'Aisha’s laptop still has a Device CA 1 certificate. Gateway policy v14 (07:40) only trusts Device CA 2, so every sign-in is rejected. This is one of 14 reports under MI-0042.',
    next: { text: 'Re-issue her device certificate. It takes about 4 minutes and she stays signed in.', cta: 'Re-issue certificate' },
    activity: [
      ...vpnActivity('Aisha Khan', '09:12'),
      { at: '09:41', who: 'Rahul Sharma', kind: 'note', text: 'Confirmed on the gateway log. Waiting for Marcus on the wider rollback decision.' },
    ] },
  { id: 'INC-3112', title: 'VPN drops every 10 minutes', caller: 'Ben Hughes', callerMeta: 'Finance · Manchester', status: 'new', priority: 'P3', slaMins: 45, owner: null, team: 'Service desk L1', service: 'Remote access (VPN)', ci: 'BW-LT-0388', category: 'Network', opened: '10:02', likeMi: true,
    summary: 'Same gateway and the same certificate error as MI-0042, but this one isn’t linked yet, so the caller won’t get incident updates.',
    next: { text: 'Link it to MI-0042 and assign it to Network support.', cta: 'Link to MI-0042' }, activity: vpnActivity('Ben Hughes', '10:02') },
  { id: 'INC-3113', title: 'Can’t reach shared drives on VPN', caller: 'Hannah Clarke', callerMeta: 'Fundraising · Manchester', status: 'new', priority: 'P3', slaMins: 70, owner: null, team: 'Service desk L1', service: 'Remote access (VPN)', ci: 'BW-LT-0402', category: 'Network', opened: '10:09', likeMi: true,
    summary: 'Matches the MI-0042 pattern. Not linked yet.', next: { text: 'Link it to MI-0042.', cta: 'Link to MI-0042' }, activity: vpnActivity('Hannah Clarke', '10:09') },
  { id: 'INC-3114', title: 'VPN authentication failed on new laptop', caller: 'Chloe Evans', callerMeta: 'Marketing · Manchester', status: 'new', priority: 'P3', slaMins: 95, owner: null, team: 'Service desk L1', service: 'Remote access (VPN)', ci: 'BW-LT-0455', category: 'Network', opened: '10:14', likeMi: true,
    summary: 'Matches the MI-0042 pattern. Not linked yet.', next: { text: 'Link it to MI-0042.', cta: 'Link to MI-0042' }, activity: vpnActivity('Chloe Evans', '10:14') },
  { id: 'INC-3115', title: 'Teams calls drop when on VPN', caller: 'Ravi Patel', callerMeta: 'Finance · Manchester', status: 'in_progress', priority: 'P3', slaMins: 130, owner: 'Rahul Sharma', team: 'Network support', service: 'Remote access (VPN)', ci: 'BW-LT-0371', category: 'Network', opened: '10:18', likeMi: true,
    summary: 'Teams drops when the VPN session is quarantined. Same root cause as MI-0042.', next: { text: 'Link it to MI-0042.', cta: 'Link to MI-0042' }, activity: vpnActivity('Ravi Patel', '10:18') },
  { id: 'INC-3116', title: 'VPN keeps asking me to sign in', caller: 'Omar Siddiqui', callerMeta: 'Programmes · Manchester', status: 'new', priority: 'P3', slaMins: 150, owner: null, team: 'Service desk L1', service: 'Remote access (VPN)', ci: 'BW-LT-0466', category: 'Network', opened: '10:22', likeMi: true,
    summary: 'Matches the MI-0042 pattern. Not linked yet.', next: { text: 'Link it to MI-0042.', cta: 'Link to MI-0042' }, activity: vpnActivity('Omar Siddiqui', '10:22') },
  { id: 'INC-3117', title: 'Can’t open intranet from home', caller: 'Jack Turner', callerMeta: 'Operations · Manchester', status: 'new', priority: 'P3', slaMins: 170, owner: null, team: 'Service desk L1', service: 'Remote access (VPN)', ci: 'BW-LT-0470', category: 'Network', opened: '10:25', likeMi: true,
    summary: 'The intranet needs VPN; this person’s VPN is failing with the MI-0042 error.', next: { text: 'Link it to MI-0042.', cta: 'Link to MI-0042' }, activity: vpnActivity('Jack Turner', '10:25') },
  { id: 'INC-3098', title: 'Payroll portal times out at login', caller: 'Sofia Martins', callerMeta: 'HR · Leeds', status: 'on_hold', priority: 'P2', slaMins: -20, owner: 'Grace Liu', team: 'Applications', service: 'Payroll & HR portal', ci: 'payroll-db-01', category: 'Application', opened: 'Yesterday', problem: 'PRB-0409',
    summary: 'The payroll database hits its connection limit during the month-end run. It’s on hold for PRB-0409, but the resolution target passed 20 minutes ago.',
    next: { text: 'Tell Sofia about the workaround (log in before 08:00 or after 10:00) and extend the target.', cta: 'Send workaround' },
    activity: [
      { at: 'Yesterday 15:10', who: 'Sofia Martins', kind: 'message', text: 'Payroll portal spins and then times out.' },
      { at: 'Yesterday 15:30', who: 'Grace Liu', kind: 'note', text: 'Database at max connections. Put on hold for PRB-0409.' },
      { at: '08:05', who: 'Illuminaite', ai: true, kind: 'system', text: 'Resolution target is 1 hour away. Workaround in KB-0201 applies.' },
    ] },
  { id: 'INC-3101', title: 'Outlook closes when opening attachments', caller: 'Noah Baker', callerMeta: 'Legal · London', status: 'in_progress', priority: 'P3', slaMins: 240, owner: 'Leah Morgan', team: 'Endpoints', service: 'Email', ci: 'BW-LT-0291', category: 'Software', opened: 'Yesterday',
    summary: 'Outlook crashes on PDF previews after Office update 2412. It’s the 5th report in 3 days, so Illuminaite suggested a problem record.',
    next: { text: 'Turn off the PDF preview handler for now (fixes it on 4 of 4 laptops tested).', cta: 'Apply workaround' },
    activity: [{ at: 'Yesterday 16:20', who: 'Noah Baker', kind: 'message', text: 'Outlook closes as soon as I open a PDF.' }, { at: '09:00', who: 'Illuminaite', ai: true, kind: 'system', text: '5 similar crashes since update 2412. Suggested a problem record.' }] },
  { id: 'INC-3104', title: 'Printer on floor 2 shows offline', caller: 'Ella Wright', callerMeta: 'Finance · Leeds', status: 'in_progress', priority: 'P4', slaMins: 600, owner: 'Grace Liu', team: 'Service desk L1', service: 'Printing', ci: 'PRN-LDS-02', category: 'Hardware', opened: '08:40',
    summary: 'The printer lost its network lease overnight. A restart usually fixes it.', next: { text: 'Ask Facilities to power-cycle it, or restart it remotely.', cta: 'Restart remotely' },
    activity: [{ at: '08:40', who: 'Ella Wright', kind: 'message', text: 'Floor 2 printer offline again.' }] },
  { id: 'INC-3090', title: 'Salesforce access missing after team move', caller: 'Tom Reid', callerMeta: 'Fundraising · Manchester', status: 'resolved', priority: 'P3', slaMins: 0, owner: 'Illuminaite', team: 'Access and identity', service: 'Salesforce', ci: '—', category: 'Access', opened: 'Yesterday',
    summary: 'Access set up automatically after Aisha Khan approved it.', next: { text: 'Nothing to do. It closes in 24 hours unless Tom reopens it.', cta: '' },
    resolution: { code: 'Solved (permanently)', notes: 'Tom moved to Fundraising and lost his Salesforce role. Aisha Khan approved the Fundraising user role, and Illuminaite set it up. Tom confirmed he can sign in.', by: 'Illuminaite (approved by Aisha Khan)', at: 'Today 10:12' },
    activity: [{ at: '10:12', who: 'Illuminaite', ai: true, kind: 'action', text: 'Set up Salesforce access after approval.' }] },
];

export interface Problem {
  id: string; title: string; status: 'investigating' | 'known_error' | 'fix_in_progress' | 'resolved'; priority: Prio; owner: string; team: string;
  rootCause: string; confidence: 'Confirmed' | 'Likely'; workaround: string; fix: { text: string; change?: string; when?: string };
  linked: string[]; trend: number[]; service: string; ci: string; opened: string; activity: Activity[];
}
export const PROBLEM_LABEL: Record<Problem['status'], string> = { investigating: 'Investigating', known_error: 'Known error', fix_in_progress: 'Fix in progress', resolved: 'Resolved' };

export const PROBLEMS: Problem[] = [
  { id: 'PRB-0412', title: 'VPN sign-ins fail for laptops on Device CA 1', status: 'fix_in_progress', priority: 'P2', owner: 'Rahul Sharma', team: 'Network support', service: 'Remote access (VPN)', ci: 'vpn-man-1, vpn-lon-2', opened: 'Today 10:40',
    rootCause: 'Gateway policy v14 (Change 4471, 07:40) only trusts Device CA 2. 212 laptops, mostly Fundraising, still have Device CA 1 certificates, and their rollout isn’t until 16 Dec.',
    confidence: 'Confirmed', workaround: 'Re-issue the laptop’s certificate from Device CA 2 (about 4 minutes, no restart).',
    fix: { text: 'Restore trust for Device CA 1 on the gateway until the 16 Dec rollout.', change: 'CHG-4480', when: 'Staged: pilot done, 50% now, rest by 12:30' },
    linked: ['INC-3107', 'INC-3115'], trend: [0, 0, 0, 0, 2, 6, 14, 22, 31, 38, 41, 43],
    activity: [
      { at: '10:40', who: 'Illuminaite', ai: true, kind: 'system', text: 'Suggested this problem: 14 incidents in 45 minutes with the same error and gateway.' },
      { at: '10:44', who: 'Rahul Sharma', kind: 'note', text: 'Created from the suggestion. Root cause confirmed against Change 4471.' },
      { at: '11:05', who: 'Marcus Bell', kind: 'action', text: 'Approved CHG-4480: restore Device CA 1 trust, staged rollout.' },
    ] },
  { id: 'PRB-0409', title: 'Payroll portal times out during month-end run', status: 'known_error', priority: 'P2', owner: 'Grace Liu', team: 'Applications', service: 'Payroll & HR portal', ci: 'payroll-db-01', opened: '3 Dec',
    rootCause: 'The month-end payroll job opens up to 400 database connections and the pool limit is 300, so logins queue and time out between 08:00 and 10:00.',
    confidence: 'Confirmed', workaround: 'Log in before 08:00 or after 10:00 on month-end days (KB-0201).',
    fix: { text: 'Raise the pool limit and move the job to 06:00.', change: 'CHG-4476', when: 'Scheduled for Saturday 22:00' },
    linked: ['INC-3098'], trend: [3, 1, 0, 0, 0, 0, 0, 4, 6, 2, 1, 1],
    activity: [{ at: '3 Dec', who: 'Grace Liu', kind: 'note', text: 'Known error published as KB-0201.' }] },
];

/** Repeated incidents Illuminaite thinks deserve a problem record. */
export const SUGGESTED = { title: 'Outlook closes when opening PDF attachments', why: '5 incidents in 3 days, all after Office update 2412, all on PDF previews.', incidents: ['INC-3101'], count: 5, cause: 'Likely the PDF preview handler in update 2412.' };

export const slaLeft = (m: number, s: RStatus) => s === 'resolved' ? 'Met' : m < 0 ? `Breached ${Math.abs(m)}m ago` : m < 60 ? `${m}m left` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m left`;
export const slaTone = (m: number, s: RStatus) => s === 'resolved' ? undefined : m < 0 ? 'bad' : m <= 60 ? 'warn' : undefined;

/* Network support workbench: simulated technical data for R-2041. Illustrative only. */

export const REQUESTER = {
  name: 'Aisha Khan', initials: 'AK', role: 'Fundraising Lead', team: 'Fundraising', site: 'Manchester, working from home',
  device: 'BW-LT-0419 · Latitude 7440 · Windows 11 23H2', enrolled: 'Enrolled 12 Sep 2026', group: 'GRP-Fundraising-Remote',
};

export const AGENT = { name: 'Rahul Sharma', initials: 'RS', role: 'Network Support Engineer' };

export type Source = 'gateway' | 'ai' | 'employee' | 'agent';
export const TIMELINE: { at: string; source: Source; who: string; text: string; tone?: 'warn' | 'bad' }[] = [
  { at: '07:40', source: 'gateway', who: 'Gateway', text: 'Sign-in policy v14 deployed to All-Remote-Staff (Change 4471)', tone: 'warn' },
  { at: '08:52', source: 'gateway', who: 'Gateway', text: 'First sign-in rejection for aisha.khan (3 by 09:40)', tone: 'bad' },
  { at: '09:41', source: 'employee', who: 'Aisha Khan', text: 'Reported “authentication failed” to Illuminaite' },
  { at: '09:43', source: 'ai', who: 'Illuminaite', text: 'Ran 4 checks. Linked 8 of 12 VPN reports today' },
  { at: '09:44', source: 'ai', who: 'Illuminaite', text: 'Session refresh approved by Aisha. Tunnel up, resources unreachable', tone: 'bad' },
  { at: '09:45', source: 'ai', who: 'Illuminaite', text: 'Escalated to Network support, high priority' },
  { at: '09:58', source: 'agent', who: 'Rahul Sharma', text: 'Picked up the request' },
];

export const REFRESH_STEPS = [
  { label: 'Authorization checked', detail: 'Self-service refresh allowed', ok: true },
  { label: 'Authentication refreshed', detail: 'New token issued 09:44:11', ok: true },
  { label: 'VPN reconnected', detail: 'Tunnel up on LON-2', ok: true },
  { label: 'Resources reachable', detail: 'Intranet and file shares time out', ok: false },
];

export const TRACE = [
  { t: '09:44:11', k: 'auth', text: 'user=aisha.khan token=valid mfa=push-approved', level: 'ok' },
  { t: '09:44:12', k: 'posture', text: 'device=BW-LT-0419 os=compliant disk=encrypted', level: 'ok' },
  { t: '09:44:12', k: 'posture', text: 'cert.issuer="Device CA 1" trusted=["Device CA 2"] result=FAIL', level: 'bad' },
  { t: '09:44:13', k: 'policy', text: 'rule=v14/trusted-issuers on_fail=quarantine vlan=990', level: 'bad' },
  { t: '09:44:13', k: 'route', text: '10.20.0.0/16 blocked from quarantine vlan', level: 'warn' },
] as const;

export const POLICY_DIFF = [
  { k: ' ', text: 'policy "remote-access"' },
  { k: ' ', text: '  applies_to: All-Remote-Staff   # 1,240 people' },
  { k: '-', text: '  device_cert.trusted_issuers: ["Device CA 1", "Device CA 2"]' },
  { k: '+', text: '  device_cert.trusted_issuers: ["Device CA 2"]' },
  { k: '-', text: '  on_posture_fail: warn' },
  { k: '+', text: '  on_posture_fail: quarantine' },
  { k: ' ', text: '  session.max_age: 12h' },
  { k: '+', text: '  session.revoke_on_policy_change: true' },
] as const;

export const GROUP_CHECK = [
  { label: 'Aisha’s group', value: 'GRP-Fundraising-Remote, 46 people' },
  { label: 'Still on Device CA 1', value: '31 of 46 laptops, including Aisha’s', bad: true },
  { label: 'Aisha’s certificate', value: 'Device CA 1, issued 12 Sep 2026', bad: true },
  { label: 'CA 2 rollout for Fundraising', value: 'Scheduled 16 Dec, after this policy went live', bad: true },
];

export interface Report { id: string; who: string; group: string; ca: 'CA 1' | 'CA 2' | '—'; at: string; symptom: string; related: boolean }
export const REPORTS: Report[] = [
  { id: 'R-2041', who: 'Aisha Khan', group: 'Fundraising', ca: 'CA 1', at: '09:41', symptom: 'Authentication failed', related: true },
  { id: 'R-2036', who: 'Tom Reid', group: 'Fundraising', ca: 'CA 1', at: '09:02', symptom: 'Connected, no intranet', related: true },
  { id: 'R-2037', who: 'Priya Desai', group: 'Fundraising', ca: 'CA 1', at: '09:10', symptom: 'Authentication failed', related: true },
  { id: 'R-2039', who: 'Ben Carter', group: 'Fundraising', ca: 'CA 1', at: '09:18', symptom: 'File share times out', related: true },
  { id: 'R-2040', who: 'Nadia Hussain', group: 'Fundraising', ca: 'CA 1', at: '09:33', symptom: 'Authentication failed', related: true },
  { id: 'R-2042', who: 'Owen Price', group: 'Events', ca: 'CA 1', at: '09:47', symptom: 'Connected, no intranet', related: true },
  { id: 'R-2043', who: 'Lucy Grant', group: 'Fundraising', ca: 'CA 1', at: '09:52', symptom: 'Authentication failed', related: true },
  { id: 'R-2047', who: 'Ellie Ward', group: 'Fundraising', ca: 'CA 1', at: '10:05', symptom: 'Keeps disconnecting', related: true },
  { id: 'R-2031', who: 'Helen Marsh', group: 'Leadership', ca: 'CA 2', at: '08:15', symptom: 'Wrong password, locked', related: false },
  { id: 'R-2033', who: 'Jordan Ellis', group: 'IT', ca: 'CA 2', at: '08:40', symptom: 'Hotel Wi-Fi login page', related: false },
  { id: 'R-2034', who: 'Marcus Bell', group: 'IT', ca: 'CA 2', at: '08:44', symptom: 'Old VPN client', related: false },
  { id: 'R-2044', who: 'Grace Liu', group: 'Marketing', ca: '—', at: '10:11', symptom: 'Account expired', related: false },
];

export type FixId = 'cert' | 'exception' | 'rollback';
export interface Fix {
  id: FixId; title: string; sub: string; scope: string; time: string; approval: string; risk: 'Low' | 'Medium' | 'High';
  recommended?: string; steps: { label: string; detail: string; ms: number; wait?: boolean }[]; done: string;
}
export const FIXES: Fix[] = [
  {
    id: 'cert', title: 'Re-issue Aisha’s device certificate', sub: 'Installs a Device CA 2 certificate on BW-LT-0419 over the management channel.',
    scope: '1 person', time: 'About 2 min', approval: 'None, within your role', risk: 'Low', recommended: 'Fixes Aisha now',
    steps: [
      { label: 'Authorization checked', detail: 'Network support can re-issue device certificates', ms: 700 },
      { label: 'Certificate issued', detail: 'Device CA 2, valid to Dec 2027', ms: 1300 },
      { label: 'Pushed to BW-LT-0419', detail: 'Installed, VPN client restarted', ms: 1600 },
      { label: 'Posture check passed', detail: 'LON-2 moved the session out of quarantine', ms: 1200 },
    ],
    done: 'Aisha’s laptop now has a Device CA 2 certificate and passes the posture check.',
  },
  {
    id: 'exception', title: 'Temporary exception for Fundraising', sub: 'Trusts Device CA 1 for GRP-Fundraising-Remote until the CA 2 rollout on 16 Dec.',
    scope: '31 laptops', time: 'About 5 min', approval: 'Marcus Bell, Head of IT Ops', risk: 'Medium', recommended: 'Fixes the 7 related reports',
    steps: [
      { label: 'Approval requested', detail: 'Sent to Marcus Bell', ms: 900 },
      { label: 'Approved by Marcus', detail: 'Expires 16 Dec, 18:00', ms: 2200, wait: true },
      { label: 'Exception published', detail: 'remote-access v14.1 on LON-1 and LON-2', ms: 1400 },
      { label: 'Related sessions released', detail: '7 people out of quarantine', ms: 1300 },
    ],
    done: 'Device CA 1 is trusted for GRP-Fundraising-Remote until 16 Dec. 7 related reports can be closed.',
  },
  {
    id: 'rollback', title: 'Roll back policy to v13', sub: 'Restores warn-only posture checks for everyone.',
    scope: '1,240 people', time: 'About 10 min', approval: 'Change board', risk: 'High',
    steps: [], done: '',
  },
];

export const FINDINGS_DRAFT =
  'Root cause: remote-access policy v14 (07:40, Change 4471) trusts only Device CA 2 and quarantines failures. Aisha’s laptop BW-LT-0419 has a Device CA 1 certificate (issued 12 Sep), so posture fails and the session lands in quarantine VLAN 990. The session refresh could not help because the certificate, not the token, is rejected. 8 of today’s 12 reports match (CA 1 laptops, mostly Fundraising, whose CA 2 rollout is scheduled for 16 Dec).';

/* ---------- Decision canvas ---------- */

export type EvType = 'verified' | 'hypothesis' | 'action';
export type EvDetail = 'trace' | 'policy' | 'group' | 'refresh' | 'reports' | 'probe' | 'reason' | 'plan';
export interface Evidence { id: string; signal: string; type: EvType; source: string; at: string; detail: EvDetail; confidence?: number }
export const EVIDENCE: Evidence[] = [
  { id: 'reports', signal: '12 VPN reports today, 8 share one pattern', type: 'verified', source: 'Request history · 12 reports', at: '09:43', detail: 'reports' },
  { id: 'policy', signal: 'Gateway sign-in policy v14 deployed at 07:40', type: 'verified', source: 'Change log · Change 4471', at: '07:40', detail: 'policy' },
  { id: 'rejected', signal: 'Aisha’s laptop fails the certificate check', type: 'verified', source: 'Gateway LON-2 · sign-in log', at: '09:44', detail: 'trace' },
  { id: 'cert', signal: 'Her laptop still has a Device CA 1 certificate', type: 'verified', source: 'Device management · BW-LT-0419', at: '09:58', detail: 'group' },
  { id: 'path', signal: 'Network path is healthy (42 ms)', type: 'verified', source: 'Illuminaite probe · 3 endpoints', at: '09:43', detail: 'probe' },
  { id: 'refresh', signal: 'Session refresh tried with Aisha’s consent, didn’t help', type: 'verified', source: 'Illuminaite action · Aisha approved', at: '09:44', detail: 'refresh' },
  { id: 'cause', signal: 'v14 rejects CA 1 certificates and quarantines the session', type: 'hypothesis', source: 'Illuminaite reasoning', at: '10:01', detail: 'reason', confidence: 82 },
  { id: 'shared', signal: 'The 8 matching reports share this cause', type: 'hypothesis', source: 'Illuminaite reasoning', at: '10:01', detail: 'reason', confidence: 76 },
  { id: 'plan', signal: 'Re-issue Aisha’s certificate, then confirm with her', type: 'action', source: 'Illuminaite plan · needs approval', at: '10:02', detail: 'plan' },
];

export const REASONING: Record<string, string[]> = {
  cause: [
    'Token and MFA pass; only the certificate issuer check fails (sign-in log).',
    'v14 removed Device CA 1 from trusted issuers and switched failures to quarantine (change log).',
    'Her first rejection came 72 minutes after v14 went live; none before.',
    'Not yet confirmed: no certificate has been re-issued to test it.',
  ],
  shared: [
    '8 of 12 reports are on CA 1 laptops and started after 07:40.',
    '7 of the 8 are in Fundraising, whose CA 2 rollout is 16 Dec.',
    'The other 4 reports have CA 2 certificates and different symptoms.',
  ],
};

export interface RunStep { label: string; at: string; state: 'done' | 'warn' }
export const BASE_RUN: RunStep[] = [
  { label: 'Took Aisha’s request', at: '09:41', state: 'done' },
  { label: 'Ran 4 checks', at: '09:43', state: 'done' },
  { label: 'Matched 8 of 12 reports', at: '09:43', state: 'done' },
  { label: 'Session refresh · Aisha approved', at: '09:44', state: 'warn' },
  { label: 'Escalated to Network support', at: '09:45', state: 'done' },
  { label: 'Compared policy v13 and v14', at: '10:01', state: 'done' },
];

export type ActorKind = 'agent' | 'employee' | 'you' | 'system';
export interface Activity { who: string; kind: ActorKind; at: string; text: string }
export const BASE_ACTIVITY: Activity[] = [
  { who: 'Illuminaite', kind: 'agent', at: '10:02', text: 'Evidence points to the 07:40 policy change. Recommended re-issuing Aisha’s certificate. Waiting for approval.' },
  { who: 'Rahul Sharma', kind: 'you', at: '09:58', text: 'Picked up the request and added it to the VPN cluster.' },
  { who: 'Aisha Khan', kind: 'employee', at: '09:45', text: '“Still not working. I can connect but nothing loads.”' },
  { who: 'Illuminaite', kind: 'agent', at: '09:44', text: 'Refreshed the VPN session with Aisha’s consent. Tunnel came up, resources still unreachable.' },
  { who: 'Gateway', kind: 'system', at: '07:40', text: 'Sign-in policy v14 deployed to All-Remote-Staff (Change 4471).' },
];

/* Hourly VPN failures, 06:00 to 11:00, for the cluster sparkline. */
export const CLUSTER_BARS = [0, 0, 1, 0, 2, 4, 3, 5, 2, 1, 1];

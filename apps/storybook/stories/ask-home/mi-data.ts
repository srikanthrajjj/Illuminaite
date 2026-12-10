/* Major incident MI-0042: simulated data for the VPN outage scenario. Illustrative only. */

export const MI_ID = 'MI-0042';

export type LinkStatus = 'open' | 'linked' | 'sent' | 'confirmed';
export interface LinkedReq { id: string; who: string; team: string; at: string; symptom: string; owner: string }

/* Twelve employee requests Illuminaite grouped. R-2041 is Aisha's; the rest are simulated colleagues. */
export const LINKED: LinkedReq[] = [
  { id: 'R-2036', who: 'Tom Reid', team: 'Fundraising', at: '09:02', symptom: 'Connected, no intranet', owner: 'Service desk' },
  { id: 'R-2037', who: 'Priya Desai', team: 'Fundraising', at: '09:10', symptom: 'Authentication failed', owner: 'Service desk' },
  { id: 'R-2039', who: 'Ben Carter', team: 'Fundraising', at: '09:18', symptom: 'File share times out', owner: 'Service desk' },
  { id: 'R-2040', who: 'Nadia Hussain', team: 'Fundraising', at: '09:33', symptom: 'Authentication failed', owner: 'Service desk' },
  { id: 'R-2041', who: 'Aisha Khan', team: 'Fundraising', at: '09:41', symptom: 'Authentication failed', owner: 'Rahul Sharma' },
  { id: 'R-2042', who: 'Owen Price', team: 'Events', at: '09:47', symptom: 'Connected, no intranet', owner: 'Service desk' },
  { id: 'R-2043', who: 'Lucy Grant', team: 'Fundraising', at: '09:52', symptom: 'Authentication failed', owner: 'Service desk' },
  { id: 'R-2047', who: 'Ellie Ward', team: 'Fundraising', at: '10:05', symptom: 'Keeps disconnecting', owner: 'Service desk' },
  { id: 'R-2049', who: 'Sam Patel', team: 'Finance', at: '10:12', symptom: 'Authentication failed', owner: 'Service desk' },
  { id: 'R-2050', who: 'Chloe Martin', team: 'Events', at: '10:18', symptom: 'Connected, no intranet', owner: 'Service desk' },
  { id: 'R-2051', who: 'Daniel Okoye', team: 'Fundraising', at: '10:21', symptom: 'File share times out', owner: 'Service desk' },
  { id: 'R-2052', who: 'Zara Ahmed', team: 'Finance', at: '10:26', symptom: 'Authentication failed', owner: 'Service desk' },
];

export const TEAMS = 'Fundraising 8 · Events 2 · Finance 2';
export const SERVICES = 'VPN, intranet, file shares';

/* Why Illuminaite grouped them: shown before Rahul confirms the major incident. */
export const GROUPING = [
  { label: 'Same symptom', value: 'VPN sign-in quarantined, or connected with no internal access' },
  { label: 'Same device type', value: 'All 12 laptops still have a Device CA 1 certificate' },
  { label: 'Same start', value: 'All after 07:40, when gateway policy v14 went live' },
  { label: 'Same gateways', value: 'LON-1 and LON-2' },
];

export type EvType = 'verified' | 'hypothesis';
export interface MiEvidence { id: string; signal: string; type: EvType; source: string; at: string; detail: string; confidence?: number; afterCheck?: boolean }
export const MI_EVIDENCE: MiEvidence[] = [
  { id: 'pattern', signal: '12 requests since 09:02 share one pattern', type: 'verified', source: 'Request history · 12 requests', at: '10:26', detail: 'All 12 started after 07:40, all on Device CA 1 laptops, all on gateways LON-1 or LON-2. 4 other VPN reports today have different causes and are not linked.' },
  { id: 'policy', signal: 'Gateway sign-in policy v14 went live at 07:40', type: 'verified', source: 'Change log · Change 4471', at: '07:40', detail: 'policy' },
  { id: 'certfail', signal: 'Every failing sign-in fails the certificate check', type: 'verified', source: 'Gateway logs LON-1, LON-2 · 12 of 12', at: '10:27', detail: 'trace' },
  { id: 'ca1', signal: 'All 12 laptops have Device CA 1 certificates', type: 'verified', source: 'Device management · 12 devices', at: '10:27', detail: '214 laptops across the organisation still have Device CA 1. The CA 2 rollout reaches Fundraising on 16 Dec, and Events and Finance in January.' },
  { id: 'healthy', signal: 'Network path and identity provider are healthy', type: 'verified', source: 'Illuminaite probes · 3 endpoints', at: '10:27', detail: 'Gateway latency 38 to 44 ms, no packet loss. Passwords and MFA pass for all 12 people.' },
  { id: 'labtest', signal: 'A CA 1 test laptop outside Fundraising fails the same way', type: 'verified', source: 'Illuminaite test · BW-LT-TEST-07', at: '', detail: 'Test sign-in from a Device CA 1 lab laptop in the IT group was quarantined by rule v14/trusted-issuers. A CA 2 laptop on the same gateway signed in normally.', afterCheck: true },
  { id: 'ca2ok', signal: 'Device CA 2 laptops sign in normally', type: 'verified', source: 'Gateway logs · sample of 40 sign-ins', at: '', detail: '40 of 40 sampled CA 2 sign-ins since 07:40 passed posture and reached internal resources.', afterCheck: true },
  { id: 'cause', signal: 'v14 rejects Device CA 1 certificates and quarantines the session', type: 'hypothesis', source: 'Illuminaite reasoning', at: '10:28', detail: 'reason', confidence: 82 },
  { id: 'risk', signal: 'Up to 214 more CA 1 laptops will fail at their next sign-in', type: 'hypothesis', source: 'Illuminaite estimate', at: '10:28', detail: 'Based on 214 laptops still on Device CA 1. Many have not signed in since 07:40, so they have not hit the rule yet.', confidence: 70 },
];

export const CAUSE_REASONS = [
  'Passwords and MFA pass; only the certificate issuer check fails (gateway logs).',
  'v14 removed Device CA 1 from trusted issuers and switched failures to quarantine (change log).',
  'No failures on CA 1 laptops before 07:40; 12 after.',
];

export interface FixStep { label: string; detail: string; ms: number }
export interface MiFix { id: 'policy' | 'certs'; title: string; why: string; facts: [string, string][]; steps: FixStep[]; undo: string; diff: string[] }

export const FIX_POLICY: MiFix = {
  id: 'policy',
  title: 'Restore trust for Device CA 1 on the VPN gateway',
  why: 'Publishes policy v14.1, which puts Device CA 1 back on the trusted list until the CA 2 rollout finishes. Quarantine for other posture failures stays on, so most of v14 is kept.',
  facts: [['Impact', 'Releases 12 people, protects 214 laptops'], ['Risk', 'Medium, reverts one line of v14'], ['Undo', 'Republish v14, under a minute'], ['Time', 'About 4 min']],
  steps: [
    { label: 'Emergency change EC-118 logged', detail: 'Approved by Rahul Sharma', ms: 800 },
    { label: 'Policy v14.1 published', detail: 'LON-1 and LON-2', ms: 1500 },
    { label: 'Quarantined sessions released', detail: '12 of 12', ms: 1300 },
    { label: 'Test sign-ins passed', detail: '3 affected laptops reach the intranet', ms: 1400 },
  ],
  undo: 'Republish v14. Device CA 1 laptops would be quarantined again.',
  diff: ['- device_cert.trusted_issuers: ["Device CA 2"]', '+ device_cert.trusted_issuers: ["Device CA 1", "Device CA 2"]   # until 31 Jan', '  on_posture_fail: quarantine   # unchanged'],
};

export const FIX_CERTS: MiFix = {
  id: 'certs',
  title: 'Re-issue Device CA 2 certificates to the 12 affected laptops',
  why: 'Fixes the 12 people without touching the gateway policy. The other 214 CA 1 laptops stay at risk until their rollout.',
  facts: [['Impact', 'Releases 12 people'], ['Risk', 'Low, per device'], ['Undo', 'Revoke the new certificates'], ['Time', 'About 15 min']],
  steps: [
    { label: 'Certificates issued', detail: '12 × Device CA 2', ms: 1200 },
    { label: 'Pushed to 12 laptops', detail: 'VPN clients restarted', ms: 1800 },
    { label: 'Posture checks passed', detail: '12 of 12', ms: 1200 },
    { label: 'Test sign-ins passed', detail: '3 laptops reach the intranet', ms: 1000 },
  ],
  undo: 'Revoke the 12 new certificates.',
  diff: ['- 12 laptops  issuer: Device CA 1', '+ 12 laptops  issuer: Device CA 2  (valid to Dec 2027)'],
};

export const CHECKS = ['Signing in from a CA 1 test laptop outside Fundraising', 'Sampling 40 Device CA 2 sign-ins', 'Comparing results with the 12 failures'];

export const REJECT_REASONS = ['Security team must review first', 'Prefer fixing devices, not the policy', 'Not convinced of the cause'];

export interface TimelineItem { at: string; who: string; text: string; tone?: 'warn' | 'bad' | 'ok' }
export const BASE_TIMELINE: TimelineItem[] = [
  { at: '07:40', who: 'Gateway', text: 'Sign-in policy v14 went live (Change 4471)', tone: 'warn' },
  { at: '09:02', who: 'Tom Reid', text: 'First request: connected, no intranet', tone: 'bad' },
  { at: '09:43', who: 'Illuminaite', text: 'Matched 8 VPN requests to one pattern' },
  { at: '10:26', who: 'Illuminaite', text: '12th matching request. Flagged a possible major incident' },
];

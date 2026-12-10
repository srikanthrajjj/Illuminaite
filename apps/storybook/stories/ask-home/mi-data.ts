/* Major incident MI-0042: simulated data for the VPN outage scenario. Illustrative only. */

export const MI_ID = 'MI-0042';

export type LinkStatus = 'open' | 'linked' | 'resolved' | 'reopened';
export interface LinkedReq { id: string; who: string; team: string; location: string; device: string; at: string; symptom: string }

/* The first 12 requests (R-2041 is Aisha's), then simulated colleagues, generated deterministically. */
const FIRST: [string, string, string, string, string][] = [
  ['R-2036', 'Tom Reid', 'Fundraising', 'Manchester', '09:02'], ['R-2037', 'Priya Desai', 'Fundraising', 'Home, remote', '09:10'],
  ['R-2039', 'Ben Carter', 'Fundraising', 'Manchester', '09:18'], ['R-2040', 'Nadia Hussain', 'Fundraising', 'London', '09:33'],
  ['R-2041', 'Aisha Khan', 'Fundraising', 'Manchester', '09:41'], ['R-2042', 'Owen Price', 'Events', 'Bristol', '09:47'],
  ['R-2043', 'Lucy Grant', 'Fundraising', 'Home, remote', '09:52'], ['R-2047', 'Ellie Ward', 'Fundraising', 'London', '10:05'],
  ['R-2049', 'Sam Patel', 'Finance', 'Manchester', '10:12'], ['R-2050', 'Chloe Martin', 'Events', 'Home, remote', '10:18'],
  ['R-2051', 'Daniel Okoye', 'Fundraising', 'Manchester', '10:21'], ['R-2052', 'Zara Ahmed', 'Finance', 'London', '10:26'],
];
const FN = ['Amira', 'James', 'Sophie', 'Ravi', 'Hannah', 'Liam', 'Grace', 'Noah', 'Isla', 'Arjun', 'Freya', 'Oliver', 'Maya', 'Ethan', 'Leah', 'Kwame', 'Ruby', 'Hassan', 'Megan', 'Callum', 'Anya', 'Joe', 'Fatima', 'Rory'];
const LN = ['Shah', 'Wilson', 'Evans', 'Murphy', 'Ali', 'Brown', 'Jones', 'Taylor', 'Mensah', 'Clarke', 'Hughes', 'Nowak', 'Begum', 'Walsh', 'Kaur', 'Fraser', 'Lewis', 'Mitchell', 'Osei', 'Reid'];
const TEAM_W: [string, number][] = [['Fundraising', 38], ['Supporter care', 18], ['Events', 14], ['Finance', 10], ['Retail', 10], ['Communications', 6], ['HR', 4]];
const LOC_W: [string, number][] = [['Manchester', 34], ['Home, remote', 30], ['London', 22], ['Bristol', 14]];
export const DEVICE_W: [string, number][] = [['Latitude 7440', 52], ['Latitude 5430', 30], ['Surface Laptop 5', 18]];
const SYMPTOMS = ['Authentication failed', 'Connected, no intranet', 'File share times out', 'Keeps disconnecting'];
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (w: [string, number][]) => { let r = rnd() * w.reduce((a, [, n]) => a + n, 0); for (const [k, n] of w) { if ((r -= n) < 0) return k; } return w[0]![0]; };
export const MAX_LINKED = 214;
export const PEOPLE: LinkedReq[] = Array.from({ length: MAX_LINKED }, (_, i) => {
  const f = FIRST[i];
  const sym = SYMPTOMS[Math.floor(rnd() * SYMPTOMS.length)]!;
  const dev = pick(DEVICE_W);
  if (f) return { id: f[0], who: f[1], team: f[2], location: f[3], device: f[1] === 'Aisha Khan' ? 'Latitude 7440' : dev, at: f[4], symptom: f[1] === 'Aisha Khan' ? 'Connected, no intranet' : sym };
  const m = i < 188 ? 8 * 60 + 58 + Math.floor((i / 188) * 88) : 10 * 60 + 27 + (i - 188);
  return {
    id: `R-${2053 + i}`, who: `${FN[Math.floor(rnd() * FN.length)]} ${LN[Math.floor(rnd() * LN.length)]}`, team: pick(TEAM_W), location: pick(LOC_W), device: dev,
    at: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, symptom: sym,
  };
});
/* At detection (10:26) Illuminaite has grouped this many; more join live. */
export const START_LINKED = 188;
export const PILOT = 20;
export const ESCALATE_AT = 100;
export const SERVICES = 'VPN, intranet, file shares';
export const IT_MANAGER = 'Marcus Bell, Head of IT Ops';

/** Count people by a field, largest first. */
export const breakdown = (list: LinkedReq[], key: 'team' | 'location' | 'device') => {
  const m = new Map<string, number>();
  list.forEach((p) => m.set(p[key], (m.get(p[key]) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

/* Why Illuminaite grouped them: shown before Rahul confirms the major incident. */
export const GROUPING = [
  { label: 'Same symptom', value: 'VPN sign-in quarantined, or connected with no internal access' },
  { label: 'Same device type', value: 'Every laptop still has a Device CA 1 certificate' },
  { label: 'Same start', value: 'All after 07:40, when gateway policy v14 went live' },
  { label: 'Same gateways', value: 'LON-1 and LON-2' },
];

export type EvType = 'verified' | 'hypothesis';
export interface MiEvidence { id: string; signal: string; type: EvType; source: string; at: string; detail: string; confidence?: number; afterCheck?: boolean }
export const miEvidence = (n: number): MiEvidence[] => [
  { id: 'pattern', signal: `${n} requests since 08:58 share one pattern`, type: 'verified', source: `Request history · ${n} requests`, at: '10:26', detail: `All ${n} started after 07:40, all on Device CA 1 laptops, all on gateways LON-1 or LON-2. 4 other VPN reports today have different causes and are not linked.` },
  { id: 'policy', signal: 'Gateway sign-in policy v14 went live at 07:40', type: 'verified', source: 'Change log · Change 4471', at: '07:40', detail: 'policy' },
  { id: 'certfail', signal: 'Every failing sign-in fails the certificate check', type: 'verified', source: `Gateway logs LON-1, LON-2 · ${n} of ${n}`, at: '10:27', detail: 'trace' },
  { id: 'ca1', signal: 'Every affected laptop has a Device CA 1 certificate', type: 'verified', source: 'Device management', at: '10:27', detail: '412 laptops across the organisation still have Device CA 1. The CA 2 rollout reaches Fundraising on 16 Dec, and other teams in January.' },
  { id: 'healthy', signal: 'Network path and identity provider are healthy', type: 'verified', source: 'Illuminaite probes · 3 endpoints', at: '10:27', detail: 'Gateway latency 38 to 44 ms, no packet loss. Passwords and MFA pass for everyone affected.' },
  { id: 'labtest', signal: 'A CA 1 test laptop outside the affected teams fails the same way', type: 'verified', source: 'Illuminaite test · BW-LT-TEST-07', at: '', detail: 'Test sign-in from a Device CA 1 lab laptop in the IT group was quarantined by rule v14/trusted-issuers. A CA 2 laptop on the same gateway signed in normally.', afterCheck: true },
  { id: 'ca2ok', signal: 'Device CA 2 laptops sign in normally', type: 'verified', source: 'Gateway logs · sample of 40 sign-ins', at: '', detail: '40 of 40 sampled CA 2 sign-ins since 07:40 passed posture and reached internal resources.', afterCheck: true },
  { id: 'cause', signal: 'v14 rejects Device CA 1 certificates and quarantines the session', type: 'hypothesis', source: 'Illuminaite reasoning', at: '10:28', detail: 'reason', confidence: 82 },
  { id: 'risk', signal: `Up to ${412 - n} more CA 1 laptops will fail at their next sign-in`, type: 'hypothesis', source: 'Illuminaite estimate', at: '10:28', detail: 'Based on 412 laptops still on Device CA 1. Many have not signed in since 07:40, so they have not hit the rule yet.', confidence: 70 },
];

export const CAUSE_REASONS = [
  'Passwords and MFA pass; only the certificate issuer check fails (gateway logs).',
  'v14 removed Device CA 1 from trusted issuers and switched failures to quarantine (change log).',
  'No failures on CA 1 laptops before 07:40; 12 after.',
];

export interface MiFix { id: 'policy' | 'certs'; title: string; why: string; facts: [string, string][]; pilot: string; all: string; undo: string; diff: string[] }

export const fixFor = (id: 'policy' | 'certs', n: number): MiFix => id === 'policy' ? {
  id,
  title: 'Restore trust for Device CA 1 on the VPN gateway',
  why: 'Publishes policy v14.1, which puts Device CA 1 back on the trusted list until the CA 2 rollout finishes. Quarantine for other posture failures stays on. It rolls out in two stages: a 20-laptop IT pilot first, then everyone.',
  facts: [['Impact', `Releases ${n} people, protects ${412 - n} more`], ['Risk', 'Medium, reverts one line of v14'], ['Undo', 'Republish v14, under a minute'], ['Time', 'About 10 min, staged']],
  pilot: 'Pilot: IT group, 20 laptops', all: `Everyone affected: ${n} laptops`,
  undo: 'Republish v14. Device CA 1 laptops would be quarantined again.',
  diff: ['- device_cert.trusted_issuers: ["Device CA 2"]', '+ device_cert.trusted_issuers: ["Device CA 1", "Device CA 2"]   # until 31 Jan', '  on_posture_fail: quarantine   # unchanged'],
} : {
  id,
  title: `Re-issue Device CA 2 certificates to the ${n} affected laptops`,
  why: `Fixes the ${n} people without touching the gateway policy, in two stages: a 20-laptop pilot, then the rest. The other ${412 - n} CA 1 laptops stay at risk until their rollout.`,
  facts: [['Impact', `Releases ${n} people`], ['Risk', 'Low, per device'], ['Undo', 'Revoke the new certificates'], ['Time', 'About 40 min, staged']],
  pilot: 'Pilot: 20 laptops', all: `Everyone affected: ${n} laptops`,
  undo: 'Revoke the new certificates.',
  diff: [`- ${n} laptops  issuer: Device CA 1`, `+ ${n} laptops  issuer: Device CA 2  (valid to Dec 2027)`],
};

export const CHECKS = ['Signing in from a CA 1 test laptop outside the affected teams', 'Sampling 40 Device CA 2 sign-ins', 'Comparing results with the failing sign-ins'];

export const REJECT_REASONS = ['Security team must review first', 'Prefer fixing devices, not the policy', 'Not convinced of the cause'];

export interface TimelineItem { at: string; who: string; text: string; tone?: 'warn' | 'bad' | 'ok' }
export const BASE_TIMELINE: TimelineItem[] = [
  { at: '07:40', who: 'Gateway', text: 'Sign-in policy v14 went live (Change 4471)', tone: 'warn' },
  { at: '08:58', who: 'Employees', text: 'First VPN requests: connected, no intranet', tone: 'bad' },
  { at: '09:43', who: 'Illuminaite', text: 'Matched 60 VPN requests to one pattern' },
  { at: '10:26', who: 'Illuminaite', text: '188 matching requests. Flagged a possible major incident' },
];

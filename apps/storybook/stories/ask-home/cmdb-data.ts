/*
 * Sample CMDB for the Illuminaite concept: configuration items (CIs) behind the VPN story,
 * how they depend on each other, recent changes and incident links. Illustrative only.
 * Nothing here comes from a live system; the UI labels it "Sample data".
 */

export type CiType = 'Laptop' | 'Device group' | 'Software' | 'VPN gateway' | 'Policy' | 'Certificate authority' | 'Identity' | 'Platform' | 'Firewall' | 'Network' | 'Network service' | 'Application' | 'Server' | 'Monitoring';
export type CiStatus = 'healthy' | 'degraded' | 'at-risk';
export type Criticality = 'Critical' | 'High' | 'Medium' | 'Low';

export interface CiEvent { at: string; kind: 'change' | 'incident'; text: string; ref?: string }
export interface Ci {
  id: string;
  name: string;
  type: CiType;
  owner: string;
  status: CiStatus;
  criticality: Criticality;
  summary: string;
  facts: [string, string][];
  incidents: string[];
  history: CiEvent[];
}

export const STATUS_LABEL: Record<CiStatus, string> = { healthy: 'Healthy', degraded: 'Degraded', 'at-risk': 'At risk' };

const today = (t: string) => `Today ${t}`;

export const CIS: Ci[] = [
  { id: 'lt-0419', name: 'BW-LT-0419', type: 'Laptop', owner: 'Endpoint team', status: 'degraded', criticality: 'Medium', summary: 'Aisha Khan’s laptop. Its device certificate is from Device CA 1, which the gateway stopped trusting at 07:40.', facts: [['Model', 'Latitude 7440'], ['User', 'Aisha Khan, Fundraising'], ['Certificate', 'Device CA 1, valid to Mar 2027'], ['Last seen', today('09:44')]], incidents: ['R-2041', 'MI-0042'], history: [{ at: today('09:41'), kind: 'incident', text: 'R-2041 opened: VPN connects, no intranet', ref: 'R-2041' }, { at: '2 Dec', kind: 'change', text: 'Windows update 24H2 installed' }] },
  { id: 'dg-ca1', name: 'Laptops on Device CA 1', type: 'Device group', owner: 'Endpoint team', status: 'at-risk', criticality: 'High', summary: '412 laptops still have a Device CA 1 certificate. The CA 2 rollout reaches Fundraising on 16 Dec and other teams in January.', facts: [['Members', '412 laptops'], ['Teams', 'Fundraising, Events, Finance, Supporter care and 3 more'], ['CA 2 rollout', 'Fundraising 16 Dec, others Jan']], incidents: ['MI-0042'], history: [{ at: '1 Dec', kind: 'change', text: 'CA 2 rollout started with IT and HR', ref: 'CHG-4402' }] },
  { id: 'dg-pilot', name: 'IT pilot group', type: 'Device group', owner: 'Endpoint team', status: 'healthy', criticality: 'Low', summary: '20 IT laptops used to try changes before everyone gets them.', facts: [['Members', '20 laptops'], ['Certificates', '10 on CA 1, 10 on CA 2']], incidents: [], history: [] },
  { id: 'vpn-client', name: 'VPN client 6.2', type: 'Software', owner: 'Endpoint team', status: 'healthy', criticality: 'High', summary: 'The VPN app on every laptop. It presents the device certificate when it connects.', facts: [['Version', '6.2.1'], ['Installed on', '1,240 laptops']], incidents: [], history: [{ at: '18 Nov', kind: 'change', text: 'Updated from 6.1 to 6.2', ref: 'CHG-4371' }] },
  { id: 'gw-lon1', name: 'vpn-lon-1', type: 'VPN gateway', owner: 'Network team', status: 'degraded', criticality: 'Critical', summary: 'One of two remote-access gateways. It enforces the sign-in policy and quarantines laptops that fail it.', facts: [['Location', 'London data centre'], ['Sessions now', '612'], ['Quarantined', '96 since 07:40'], ['Policy', 'Remote access v14']], incidents: ['MI-0042'], history: [{ at: today('07:40'), kind: 'change', text: 'Policy v14 published', ref: 'CHG-4471' }, { at: '14 Nov', kind: 'incident', text: 'Failover test caused 6 minutes of drops (resolved)', ref: 'INC-1934' }] },
  { id: 'gw-lon2', name: 'vpn-lon-2', type: 'VPN gateway', owner: 'Network team', status: 'degraded', criticality: 'Critical', summary: 'The second remote-access gateway. Aisha’s sessions land here. Same policy as vpn-lon-1.', facts: [['Location', 'London data centre'], ['Sessions now', '598'], ['Quarantined', '102 since 07:40'], ['Policy', 'Remote access v14']], incidents: ['MI-0042', 'R-2041'], history: [{ at: today('07:40'), kind: 'change', text: 'Policy v14 published', ref: 'CHG-4471' }, { at: '14 Nov', kind: 'incident', text: 'Failover test caused 6 minutes of drops (resolved)', ref: 'INC-1934' }, { at: '3 Oct', kind: 'incident', text: 'Certificate expiry warning on the gateway itself (resolved)', ref: 'INC-1802' }] },
  { id: 'pol-v14', name: 'Remote access policy v14', type: 'Policy', owner: 'Network team', status: 'degraded', criticality: 'Critical', summary: 'Sign-in rules for both gateways. v14 trusts only Device CA 2 and quarantines any posture failure.', facts: [['Applies to', 'vpn-lon-1, vpn-lon-2'], ['Trusted issuers', 'Device CA 2 only'], ['On failure', 'Quarantine (was: warn)'], ['Changed', 'Today 07:40 by N. Patel']], incidents: ['MI-0042'], history: [{ at: today('07:40'), kind: 'change', text: 'v13 → v14: removed Device CA 1, failures now quarantine', ref: 'CHG-4471' }, { at: '6 Oct', kind: 'change', text: 'v12 → v13: added OS version check', ref: 'CHG-4290' }] },
  { id: 'ca1', name: 'Device CA 1', type: 'Certificate authority', owner: 'Security team', status: 'at-risk', criticality: 'High', summary: 'The old device certificate authority, being retired. Still used by 412 laptops.', facts: [['Retire by', '31 Jan'], ['Certificates live', '412']], incidents: ['MI-0042'], history: [{ at: '1 Dec', kind: 'change', text: 'Retirement plan approved', ref: 'CHG-4402' }] },
  { id: 'ca2', name: 'Device CA 2', type: 'Certificate authority', owner: 'Security team', status: 'healthy', criticality: 'High', summary: 'The new device certificate authority.', facts: [['Certificates live', '828']], incidents: [], history: [] },
  { id: 'idp', name: 'Identity provider (SSO)', type: 'Identity', owner: 'Identity team', status: 'healthy', criticality: 'Critical', summary: 'Single sign-on for staff. Passwords and MFA pass for everyone affected today.', facts: [['Sign-ins today', '3,904'], ['Failures', '0.4%, normal']], incidents: [], history: [] },
  { id: 'mfa', name: 'MFA service', type: 'Identity', owner: 'Identity team', status: 'healthy', criticality: 'Critical', summary: 'Second factor for every staff sign-in.', facts: [['Prompts today', '2,140']], incidents: [], history: [] },
  { id: 'mdm', name: 'Device management', type: 'Platform', owner: 'Endpoint team', status: 'healthy', criticality: 'High', summary: 'Issues device certificates and pushes settings to laptops.', facts: [['Managed devices', '1,262']], incidents: [], history: [] },
  { id: 'fw-core', name: 'FW-CORE-1', type: 'Firewall', owner: 'Network team', status: 'healthy', criticality: 'Critical', summary: 'Core firewall between the networks and the data centre.', facts: [['Rules', '1,184']], incidents: [], history: [{ at: 'Tomorrow 19:00', kind: 'change', text: 'London printer rule update (scheduled)', ref: 'CHG-4482' }] },
  { id: 'seg-remote', name: 'Remote access network', type: 'Network', owner: 'Network team', status: 'degraded', criticality: 'High', summary: 'Where VPN sessions land (10.40.0.0/16). Remote staff reach internal services from here.', facts: [['Range', '10.40.0.0/16'], ['Users now', '1,210']], incidents: ['MI-0042'], history: [] },
  { id: 'lan-man', name: 'Manchester office network', type: 'Network', owner: 'Network team', status: 'healthy', criticality: 'High', summary: 'Office network. Staff in the office are not affected by the VPN issue.', facts: [['Users now', '310']], incidents: [], history: [] },
  { id: 'dns', name: 'Internal DNS', type: 'Network service', owner: 'Network team', status: 'healthy', criticality: 'Critical', summary: 'Name lookups for internal services.', facts: [['Queries/min', '18k']], incidents: [], history: [] },
  { id: 'app-intranet', name: 'Intranet (SharePoint)', type: 'Application', owner: 'Digital workplace', status: 'degraded', criticality: 'High', summary: 'Unreachable for quarantined VPN users. Fine in the office.', facts: [['Users today', '1,630']], incidents: ['MI-0042', 'R-2048'], history: [{ at: today('09:14'), kind: 'incident', text: 'R-2048 intermittent SharePoint access (Vikram Rao)', ref: 'R-2048' }, { at: 'Yesterday', kind: 'change', text: 'Proxy certificate renewed', ref: 'CHG-4468' }] },
  { id: 'srv-proxy', name: 'SP-PROXY-01', type: 'Server', owner: 'Infrastructure team', status: 'healthy', criticality: 'High', summary: 'Reverse proxy in front of the intranet.', facts: [['OS', 'Linux'], ['CPU', '22%']], incidents: [], history: [{ at: 'Yesterday', kind: 'change', text: 'Certificate renewed', ref: 'CHG-4468' }] },
  { id: 'app-files', name: 'File shares', type: 'Application', owner: 'Digital workplace', status: 'degraded', criticality: 'High', summary: 'Team drives. Unreachable for quarantined VPN users.', facts: [['Shares', '64']], incidents: ['MI-0042'], history: [] },
  { id: 'srv-fs', name: 'FS-MAN-01', type: 'Server', owner: 'Infrastructure team', status: 'healthy', criticality: 'High', summary: 'File server for the team drives.', facts: [['Disk', '71% used']], incidents: [], history: [] },
  { id: 'app-fin', name: 'Finance system', type: 'Application', owner: 'Business apps', status: 'degraded', criticality: 'High', summary: 'Only reachable on the internal network, so VPN users are affected.', facts: [['Users today', '86']], incidents: ['MI-0042'], history: [] },
  { id: 'srv-fin', name: 'APP-FIN-02', type: 'Server', owner: 'Infrastructure team', status: 'healthy', criticality: 'High', summary: 'Application server for the finance system.', facts: [['CPU', '31%']], incidents: [], history: [] },
  { id: 'app-email', name: 'Email', type: 'Application', owner: 'Digital workplace', status: 'healthy', criticality: 'Critical', summary: 'Cloud email. Reached over the internet, not the VPN, so not affected.', facts: [['Route', 'Internet, SSO']], incidents: [], history: [] },
  { id: 'app-sf', name: 'Salesforce', type: 'Application', owner: 'Business apps', status: 'healthy', criticality: 'High', summary: 'Cloud CRM. Reached over the internet, not the VPN, so not affected.', facts: [['Route', 'Internet, SSO']], incidents: [], history: [] },
  { id: 'mon', name: 'Network probes', type: 'Monitoring', owner: 'Network team', status: 'healthy', criticality: 'Medium', summary: 'Synthetic checks against the gateways every minute.', facts: [['Latency', '38–44 ms'], ['Packet loss', '0%']], incidents: [], history: [] },
];

/** "from depends on to", with the reason as read from `from`. */
export interface Rel { from: string; to: string; label: string }
export const RELS: Rel[] = [
  { from: 'lt-0419', to: 'vpn-client', label: 'runs' },
  { from: 'lt-0419', to: 'ca1', label: 'certificate from' },
  { from: 'lt-0419', to: 'dg-ca1', label: 'member of' },
  { from: 'lt-0419', to: 'mdm', label: 'managed by' },
  { from: 'dg-ca1', to: 'ca1', label: 'certificates from' },
  { from: 'dg-ca1', to: 'mdm', label: 'managed by' },
  { from: 'dg-pilot', to: 'mdm', label: 'managed by' },
  { from: 'vpn-client', to: 'gw-lon1', label: 'connects to' },
  { from: 'vpn-client', to: 'gw-lon2', label: 'connects to' },
  { from: 'gw-lon1', to: 'pol-v14', label: 'enforces' },
  { from: 'gw-lon2', to: 'pol-v14', label: 'enforces' },
  { from: 'gw-lon1', to: 'idp', label: 'signs in with' },
  { from: 'gw-lon2', to: 'idp', label: 'signs in with' },
  { from: 'pol-v14', to: 'ca2', label: 'trusts' },
  { from: 'idp', to: 'mfa', label: 'uses' },
  { from: 'seg-remote', to: 'gw-lon1', label: 'entered through' },
  { from: 'seg-remote', to: 'gw-lon2', label: 'entered through' },
  { from: 'seg-remote', to: 'fw-core', label: 'protected by' },
  { from: 'seg-remote', to: 'dns', label: 'resolves with' },
  { from: 'lan-man', to: 'fw-core', label: 'protected by' },
  { from: 'lan-man', to: 'dns', label: 'resolves with' },
  { from: 'app-intranet', to: 'srv-proxy', label: 'runs on' },
  { from: 'app-intranet', to: 'seg-remote', label: 'reached by remote staff through' },
  { from: 'app-files', to: 'srv-fs', label: 'runs on' },
  { from: 'app-files', to: 'seg-remote', label: 'reached by remote staff through' },
  { from: 'app-fin', to: 'srv-fin', label: 'runs on' },
  { from: 'app-fin', to: 'seg-remote', label: 'reached by remote staff through' },
  { from: 'app-email', to: 'idp', label: 'signs in with' },
  { from: 'app-sf', to: 'idp', label: 'signs in with' },
  { from: 'mon', to: 'gw-lon1', label: 'watches' },
  { from: 'mon', to: 'gw-lon2', label: 'watches' },
];

export const ciById = (id: string) => CIS.find((c) => c.id === id);
/** What this CI depends on (one hop). */
export const needs = (id: string) => RELS.filter((r) => r.from === id);
/** What depends on this CI (one hop). */
export const usedBy = (id: string) => RELS.filter((r) => r.to === id);
/** Everything that depends on this CI, directly or through others. */
export const dependantsDeep = (id: string): string[] => {
  const seen = new Set<string>(); const q = [id];
  while (q.length) { const x = q.shift()!; usedBy(x).forEach((r) => { if (!seen.has(r.from) && r.from !== id) { seen.add(r.from); q.push(r.from); } }); }
  return [...seen];
};

/** The path for R-2041 / MI-0042, left to right. `broken` marks the link that fails. */
export const AFFECTED_PATH: { id: string; label: string; sub: string }[] = [
  { id: 'lt-0419', label: 'Aisha’s laptop', sub: 'BW-LT-0419 · CA 1 certificate' },
  { id: 'vpn-client', label: 'VPN client', sub: '6.2 · connects' },
  { id: 'gw-lon2', label: 'vpn-lon-2', sub: 'Gateway · quarantines session' },
  { id: 'seg-remote', label: 'Remote access network', sub: 'Never reached' },
];
export const PATH_SERVICES = ['app-intranet', 'app-files', 'app-fin'];
export const PATH_BROKEN_AFTER = 'vpn-client';
export const PATH_PASSING = ['idp', 'mfa'];

/* ---------- Changes ---------- */
export type ChangeState = 'Implemented' | 'Awaiting approval' | 'Scheduled' | 'Approved';
export interface Check { id: string; text: string; auto?: string }
export interface Change {
  id: string; title: string; state: ChangeState; when: string; by: string; risk: 'High' | 'Medium' | 'Low';
  cis: string[];
  services: string[];
  users: string;
  insight: { type: 'verified' | 'hypothesis'; text: string; confidence?: number };
  checks: Check[];
}
export const CHANGES: Change[] = [
  {
    id: 'CHG-4479', title: 'Publish remote access policy v14.1 (trust Device CA 1 until 31 Jan)', state: 'Awaiting approval', when: 'Requested today 10:34', by: 'Rahul Sharma', risk: 'Medium',
    cis: ['pol-v14', 'gw-lon1', 'gw-lon2', 'ca1'], services: ['Intranet', 'File shares', 'Finance system'], users: 'Restores about 200 people; covers 412 CA 1 laptops',
    insight: { type: 'hypothesis', text: 'Should end MI-0042: every failing sign-in fails only the Device CA 1 check that v14.1 restores.', confidence: 94 },
    checks: [
      { id: 'c1', text: 'Test sign-in from a CA 1 laptop in the IT pilot group', auto: 'Passed: BW-LT-TEST-07 signed in and reached the intranet (simulated).' },
      { id: 'c2', text: 'Confirm quarantine still applies to other posture failures', auto: 'Passed: an out-of-date OS test laptop is still quarantined (simulated).' },
      { id: 'c3', text: 'Security team accepts the CA 1 exception until 31 Jan' },
      { id: 'c4', text: 'Rollback ready: republish v14, under a minute', auto: 'Ready: v14 is saved and can be republished in one step.' },
    ],
  },
  {
    id: 'CHG-4471', title: 'Remote access policy v13 → v14', state: 'Implemented', when: 'Today 07:40', by: 'N. Patel', risk: 'Medium',
    cis: ['pol-v14', 'gw-lon1', 'gw-lon2'], services: ['Intranet', 'File shares', 'Finance system'], users: '1,240 remote staff; about 200 affected so far',
    insight: { type: 'hypothesis', text: 'Likely cause of MI-0042. It removed Device CA 1 from trusted issuers, and 412 laptops still use it.', confidence: 94 },
    checks: [],
  },
  {
    id: 'CHG-4482', title: 'FW-CORE-1: allow London printers to the print server', state: 'Scheduled', when: 'Tomorrow 19:00', by: 'Leah Morgan', risk: 'Low',
    cis: ['fw-core', 'lan-man'], services: ['Printing (London)'], users: 'About 90 London office staff',
    insight: { type: 'hypothesis', text: 'Low risk: it adds one allow rule and touches no VPN or remote-access rules.', confidence: 88 },
    checks: [
      { id: 'c1', text: 'Rule doesn’t overlap existing deny rules', auto: 'Passed: no overlap with the 1,184 current rules (simulated).' },
      { id: 'c2', text: 'Outside business hours', auto: 'Passed: 19:00, after the London office closes.' },
    ],
  },
  {
    id: 'CHG-4485', title: 'Device CA 2 certificates for Fundraising laptops', state: 'Scheduled', when: '16 Dec 08:00', by: 'Endpoint team', risk: 'Medium',
    cis: ['dg-ca1', 'mdm', 'ca2'], services: ['VPN for Fundraising'], users: '140 Fundraising laptops',
    insight: { type: 'hypothesis', text: 'Moving these laptops to CA 2 removes their exposure to v14. Could be brought forward to cut MI-0042 risk.', confidence: 76 },
    checks: [
      { id: 'c1', text: 'Pilot on 10 Fundraising laptops first' },
      { id: 'c2', text: 'Laptops online to receive the certificate', auto: '128 of 140 were online in the last day (simulated).' },
    ],
  },
  {
    id: 'CHG-4468', title: 'Renew TLS certificate on SP-PROXY-01', state: 'Implemented', when: 'Yesterday 18:10', by: 'Infrastructure team', risk: 'Low',
    cis: ['srv-proxy', 'app-intranet'], services: ['Intranet'], users: 'All intranet users',
    insight: { type: 'verified', text: 'No errors since renewal. Not related to the VPN issue: office users reach the intranet normally.' },
    checks: [],
  },
];

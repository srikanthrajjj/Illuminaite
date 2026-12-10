/* Rahul's queue and escalations. Sample data for the concept; clock is "now" ≈ 10:30. */

export type Priority = 'P1' | 'High' | 'Medium' | 'Low';
export type QStatus = 'new' | 'in_progress' | 'waiting' | 'resolved';
/** Where a row opens: the R-2041 case, the MI-0042 page, or the lean item page. */
export type QOpen = 'case' | 'mi' | 'item';

export interface QItem {
  id: string;
  title: string;
  requester: string;
  team: string;
  location: string;
  priority: Priority;
  /** Minutes left on the SLA. Negative = breached. */
  slaMins: number;
  status: QStatus;
  statusText: string;
  /** Who holds the next step. */
  withWho: string;
  opened: string;
  open: QOpen;
  summary: string;
  next: string;
  latest: { at: string; who: string; text: string };
  linked?: string;
}

export const QUEUE: QItem[] = [
  { id: 'R-2041', title: 'VPN connects but no intranet', requester: 'Aisha Khan', team: 'Fundraising', location: 'Manchester', priority: 'High', slaMins: 200, status: 'in_progress', statusText: 'Investigating', withWho: 'You', opened: '10:03', open: 'case', linked: 'MI-0042',
    summary: 'Aisha’s laptop is quarantined by the VPN gateway after policy v14.', next: 'Re-issue the device certificate.', latest: { at: '10:09', who: 'Illuminaite', text: 'Checked 6 things. Certificate rejected at vpn-lon-2.' } },
  { id: 'R-2049', title: 'VPN drops after sign-in', requester: 'Sam Patel', team: 'Finance', location: 'Manchester', priority: 'High', slaMins: 165, status: 'in_progress', statusText: 'Linked to MI-0042', withWho: 'You', opened: '10:12', open: 'mi', linked: 'MI-0042',
    summary: 'Same pattern as R-2041: CA 1 certificate rejected by policy v14.', next: 'Resolves with MI-0042.', latest: { at: '10:13', who: 'Illuminaite', text: 'Linked to MI-0042 automatically.' } },
  { id: 'R-2050', title: 'Can’t reach file shares from home', requester: 'Chloe Martin', team: 'Events', location: 'Home, remote', priority: 'High', slaMins: 172, status: 'in_progress', statusText: 'Linked to MI-0042', withWho: 'You', opened: '10:18', open: 'mi', linked: 'MI-0042',
    summary: 'Same pattern as R-2041.', next: 'Resolves with MI-0042.', latest: { at: '10:18', who: 'Illuminaite', text: 'Linked to MI-0042 automatically.' } },
  { id: 'R-2053', title: 'Guest Wi-Fi portal not loading', requester: 'Reception', team: 'Facilities', location: 'London', priority: 'Medium', slaMins: -20, status: 'in_progress', statusText: 'In progress', withWho: 'You', opened: 'Yesterday', open: 'item',
    summary: 'The guest captive portal times out for visitors at the London office. Staff Wi-Fi is fine.', next: 'Restart the portal service on wlc-lon-1 and check the certificate on the portal page.', latest: { at: '09:40', who: 'Rahul Sharma', text: 'Portal certificate expires today. Renewal requested.' } },
  { id: 'R-2054', title: 'Slow file share access from Bristol', requester: 'Owen Price', team: 'Supporter Care', location: 'Bristol', priority: 'Medium', slaMins: 45, status: 'in_progress', statusText: 'In progress', withWho: 'You', opened: '08:55', open: 'item',
    summary: 'Opening files on the Bristol share takes 20 to 30 seconds since this morning. Latency on the Bristol WAN link is 4 times normal.', next: 'Ask the carrier to check the Bristol circuit, and move the team to the London mirror meanwhile.', latest: { at: '09:20', who: 'Jordan Ellis', text: 'Escalated from the service desk: beyond L1, needs a WAN check.' } },
  { id: 'R-2055', title: 'Wi-Fi drops in meeting room 3', requester: 'Helen Marsh', team: 'Leadership', location: 'Manchester', priority: 'Medium', slaMins: 290, status: 'in_progress', statusText: 'In progress', withWho: 'You', opened: '09:12', open: 'item',
    summary: 'Calls drop every few minutes in meeting room 3. The access point there restarted 14 times overnight.', next: 'Swap access point ap-man-3-07; a spare is in the Manchester store room.', latest: { at: '09:30', who: 'Illuminaite', text: 'Access point ap-man-3-07 reports power faults.' } },
  { id: 'R-2056', title: 'Firewall rule for the donations API', requester: 'Ben Carter', team: 'Digital', location: 'London', priority: 'Medium', slaMins: 360, status: 'waiting', statusText: 'Waiting on approval', withWho: 'Marcus Bell', opened: 'Yesterday', open: 'item',
    summary: 'Digital needs outbound HTTPS from the web tier to the new payments provider.', next: 'Marcus Bell approves CHG-4485, then the rule goes live in tonight’s window.', latest: { at: '08:10', who: 'Rahul Sharma', text: 'Sent to Marcus Bell for approval.' } },
  { id: 'R-2057', title: 'Salesforce feels slow on the office network', requester: 'Grace Liu', team: 'Fundraising', location: 'Manchester', priority: 'Medium', slaMins: 240, status: 'waiting', statusText: 'Waiting on requester', withWho: 'Grace Liu', opened: '08:30', open: 'item',
    summary: 'DNS lookups for Salesforce take up to 2 seconds from Manchester. We need a time it happened to match the logs.', next: 'Grace sends the time of the next slow load.', latest: { at: '09:05', who: 'Rahul Sharma', text: 'Asked Grace for the time of the next slow load.' } },
  { id: 'R-2058', title: 'Leeds printers unreachable on VLAN 40', requester: 'Leeds office', team: 'Operations', location: 'Leeds', priority: 'Low', slaMins: 1380, status: 'new', statusText: 'New', withWho: 'You', opened: '10:05', open: 'item',
    summary: 'Printers on VLAN 40 stopped answering after last night’s switch update.', next: 'Check the trunk config on sw-lds-2 against yesterday’s backup.', latest: { at: '10:05', who: 'Illuminaite', text: 'Routed to Network. Switch sw-lds-2 changed at 22:10.' } },
  { id: 'R-2059', title: 'VPN profile for a new starter', requester: 'Ella Shah', team: 'Finance', location: 'London', priority: 'Low', slaMins: 2600, status: 'new', statusText: 'New', withWho: 'You', opened: '09:48', open: 'item',
    summary: 'Ella starts on Monday and needs remote access. Her laptop is enrolled with a Device CA 2 certificate.', next: 'Add Ella to the Finance VPN group.', latest: { at: '09:48', who: 'Illuminaite', text: 'Manager approval is in. Ready to set up.' } },
  { id: 'R-2060', title: 'Port security alert on desk 4.12', requester: 'Network monitoring', team: 'IT', location: 'London', priority: 'Low', slaMins: 1100, status: 'new', statusText: 'New', withWho: 'You', opened: '07:55', open: 'item',
    summary: 'An unknown device was plugged into desk port 4.12 and the port shut itself down.', next: 'Confirm with the desk owner, then re-enable the port.', latest: { at: '07:55', who: 'Illuminaite', text: 'Port shut down automatically. Nothing else was reached.' } },
  { id: 'R-2061', title: 'Home router blocks the VPN', requester: 'Tom Reid', team: 'Fundraising', location: 'Home, remote', priority: 'Low', slaMins: 600, status: 'waiting', statusText: 'Waiting on requester', withWho: 'Tom Reid', opened: 'Yesterday', open: 'item',
    summary: 'Tom’s new home router blocks the VPN protocol. Changing one router setting fixes it.', next: 'Tom tries the router setting from the guide we sent.', latest: { at: 'Yesterday', who: 'Rahul Sharma', text: 'Sent Tom the router guide.' } },
  /* Resolved today */
  { id: 'R-2047', title: 'Teams calls choppy on office Wi-Fi', requester: 'Lucy Grant', team: 'Events', location: 'London', priority: 'Medium', slaMins: 0, status: 'resolved', statusText: 'Resolved 09:15', withWho: '—', opened: 'Yesterday', open: 'item',
    summary: 'Channel overlap on the 3rd floor. Moved two access points to clear channels.', next: 'Nothing. Lucy confirmed calls are clear.', latest: { at: '09:15', who: 'Lucy Grant', text: 'Confirmed: calls are clear now.' } },
  { id: 'R-2048', title: 'Can’t print from the Manchester office', requester: 'Mo Hussain', team: 'Finance', location: 'Manchester', priority: 'Low', slaMins: 0, status: 'resolved', statusText: 'Resolved 08:40', withWho: '—', opened: 'Yesterday', open: 'item',
    summary: 'Print server certificate renewed.', next: 'Nothing.', latest: { at: '08:40', who: 'Illuminaite', text: 'Fix verified. Mo printed a test page.' } },
];

export type EscBucket = 'you' | 'team' | 'out' | 'closed';
export interface Escalation {
  id: string;
  ref: string;
  title: string;
  bucket: EscBucket;
  from: string;
  to: string;
  at: string;
  reason: string;
  priority: Priority;
  slaMins: number;
  open: QOpen;
  state: string;
}

export const ESCALATIONS: Escalation[] = [
  { id: 'e1', ref: 'MI-0042', title: 'Remote access outage, VPN', bucket: 'you', from: 'Illuminaite (auto)', to: 'You', at: '10:24', priority: 'P1', slaMins: 55, open: 'mi', state: 'Open',
    reason: 'More than 100 people affected, so it became a P1. Marcus Bell has been told.' },
  { id: 'e2', ref: 'R-2054', title: 'Slow file share access from Bristol', bucket: 'you', from: 'Jordan Ellis, Service desk', to: 'You', at: '09:20', priority: 'Medium', slaMins: 45, open: 'item', state: 'Open',
    reason: 'Beyond L1: needs a WAN latency check, and the SLA is at risk.' },
  { id: 'e3', ref: 'R-2062', title: 'Intermittent drops on the Leeds WAN link', bucket: 'team', from: 'Network monitoring', to: 'Network team', at: '09:58', priority: 'Medium', slaMins: 230, open: 'item', state: 'Unassigned',
    reason: 'Packet loss above 2% for 30 minutes on wan-lds-1.' },
  { id: 'e4', ref: 'R-2063', title: 'Donor events site unreachable from Bristol', bucket: 'team', from: 'Jordan Ellis, Service desk', to: 'Network team', at: '10:15', priority: 'Low', slaMins: 900, open: 'item', state: 'Unassigned',
    reason: 'Three reports from one office. Desk checks found nothing local.' },
  { id: 'e5', ref: 'R-2056', title: 'Firewall rule for the donations API', bucket: 'out', from: 'You', to: 'Marcus Bell', at: '08:10', priority: 'Medium', slaMins: 360, open: 'item', state: 'Waiting on approval',
    reason: 'Opens a new outbound path from the web tier, so it needs Head of IT Ops approval.' },
  { id: 'e6', ref: 'R-2047', title: 'Teams calls choppy on office Wi-Fi', bucket: 'closed', from: 'Jordan Ellis, Service desk', to: 'You', at: 'Yesterday', priority: 'Medium', slaMins: 0, open: 'item', state: 'Resolved 09:15',
    reason: 'Needed a wireless survey of the 3rd floor.' },
];

/** Extra items behind team escalations, opened when Rahul takes one. */
export const TEAM_ITEMS: QItem[] = [
  { id: 'R-2062', title: 'Intermittent drops on the Leeds WAN link', requester: 'Network monitoring', team: 'IT', location: 'Leeds', priority: 'Medium', slaMins: 230, status: 'new', statusText: 'New', withWho: 'Network team', opened: '09:58', open: 'item',
    summary: 'wan-lds-1 has shown more than 2% packet loss for 30 minutes. Leeds users have not reported it yet.', next: 'Open a fault with the carrier and fail over to the backup link if loss passes 5%.', latest: { at: '09:58', who: 'Illuminaite', text: 'Escalated to Network team automatically.' } },
  { id: 'R-2063', title: 'Donor events site unreachable from Bristol', requester: 'Owen Price', team: 'Supporter Care', location: 'Bristol', priority: 'Low', slaMins: 900, status: 'new', statusText: 'New', withWho: 'Network team', opened: '10:15', open: 'item',
    summary: 'The events site times out from Bristol only. It may be the same WAN issue as R-2054.', next: 'Check against R-2054 before working it separately.', latest: { at: '10:15', who: 'Jordan Ellis', text: 'Escalated: desk checks found nothing local.' } },
];

export const slaText = (m: number, status?: QStatus) => {
  if (status === 'resolved') return 'Met';
  if (m < 0) return `Breached ${fmt(-m)}`;
  return `${fmt(m)} left`;
};
export const slaTone = (m: number, status?: QStatus) => (status === 'resolved' ? undefined : m < 0 ? 'bad' : m <= 60 ? 'warn' : undefined);
const fmt = (m: number) => (m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`);

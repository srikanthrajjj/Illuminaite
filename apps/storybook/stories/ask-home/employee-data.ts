/* Aisha Khan's Approvals, Updates, Recent and Knowledge. Simulated data for the concept. */

export type ApprovalState = 'waiting' | 'approved' | 'declined';
export interface Approval {
  id: string;
  title: string;
  who: string;            // who it is for / who asked
  role: string;
  reason: string;
  facts: { label: string; value: string }[];
  asked: string;
  state: ApprovalState;
  mine?: boolean;         // Aisha asked for it; someone else approves
  approver?: string;
  decidedAt?: string;
  requestId?: string;
}

export const APPROVALS: Approval[] = [
  {
    id: 'A-311', title: 'Salesforce access for Tom Reid', who: 'Tom Reid', role: 'Fundraising Officer, your team',
    reason: 'Tom starts managing the spring appeal donors on Monday and needs to see and update donor records.',
    facts: [{ label: 'Access', value: 'Salesforce Nonprofit, Fundraising user' }, { label: 'Cost', value: 'No new cost, from the team’s licence pool' }, { label: 'Ends', value: 'No end date' }],
    asked: 'Today, 08:55', state: 'waiting',
  },
  {
    id: 'A-309', title: 'Figma access for you', who: 'You', role: 'Fundraising Lead',
    reason: 'For the spring appeal campaign designs with the Brand team.',
    facts: [{ label: 'Approver', value: 'Grace Liu, your manager' }, { label: 'Licence', value: 'Figma Professional, £12 a month' }],
    asked: 'Yesterday, 16:20', state: 'waiting', mine: true, approver: 'Grace Liu', requestId: 'R-2038',
  },
  {
    id: 'A-305', title: 'Replacement laptop for Lena Ortiz', who: 'Lena Ortiz', role: 'Donor Care Officer, your team',
    reason: 'Battery fails after an hour; the laptop is out of warranty.',
    facts: [{ label: 'Device', value: 'Standard laptop from stock' }, { label: 'Cost', value: '£780, Fundraising budget' }],
    asked: 'Mon, 10:12', state: 'approved', decidedAt: 'Mon, 10:40',
  },
  {
    id: 'A-298', title: 'Eventbrite Pro for the Events team', who: 'Sam Patel', role: 'Events Coordinator, your team',
    reason: 'Ticketing for the summer gala.',
    facts: [{ label: 'Cost', value: '£59 a month' }],
    asked: '2 Dec', state: 'declined', decidedAt: '3 Dec',
  },
];

export type UpdateKind = 'request' | 'approval' | 'notice' | 'change';
export interface Update {
  id: string;
  kind: UpdateKind;
  title: string;
  body: string;
  at: string;
  group: 'Today' | 'Earlier this week';
  unread: boolean;
  requestId?: string;
  articleId?: string;
}

export const UPDATES: Update[] = [
  { id: 'u1', kind: 'request', title: 'R-2041 · VPN authentication issue', body: 'Rahul Sharma: we found the likely cause. Your laptop needs a new device certificate. I’ll let you know when it’s done.', at: '10:14', group: 'Today', unread: true, requestId: 'R-2041' },
  { id: 'u2', kind: 'request', title: 'R-2041 · VPN authentication issue', body: 'Passed to Network support with everything Illuminaite checked, so you won’t need to explain it again.', at: '09:45', group: 'Today', unread: true, requestId: 'R-2041' },
  { id: 'u3', kind: 'request', title: 'R-2038 · Figma application access', body: 'Grace Liu asked which project this is for. Reply to keep it moving.', at: '09:10', group: 'Today', unread: true, requestId: 'R-2038' },
  { id: 'u4', kind: 'change', title: 'VPN sign-in policy updated', body: 'The VPN now checks device certificates more strictly (Change 4471). If you see “authentication failed”, follow the certificate guide.', at: '07:40', group: 'Today', unread: true, articleId: 'k-cert' },
  { id: 'u5', kind: 'notice', title: 'Fundraising laptops move to the new certificate on 16 Dec', body: 'Your laptop will update itself overnight. Leave it on and connected that evening.', at: 'Tue', group: 'Earlier this week', unread: true },
  { id: 'u6', kind: 'request', title: 'R-2035 · Laptop performance issue', body: 'Jordan Ellis booked a repair for Thursday at 11:00 at the Manchester IT desk.', at: 'Tue', group: 'Earlier this week', unread: true, requestId: 'R-2035' },
  { id: 'u7', kind: 'notice', title: 'Fake parcel delivery emails', body: 'People across Brightwater received emails about a missed parcel. Don’t click the link. Report them with the Report button in Outlook.', at: 'Tue', group: 'Earlier this week', unread: true, articleId: 'k-phish' },
  { id: 'u8', kind: 'change', title: 'Salesforce maintenance, Sat 13 Dec 22:00 to 23:00', body: 'Salesforce will be unavailable for up to an hour. Save your work before 22:00.', at: 'Mon', group: 'Earlier this week', unread: true },
  { id: 'u9', kind: 'request', title: 'R-2029 · HR portal access', body: 'Completed. You can now sign in to the HR portal.', at: 'Mon', group: 'Earlier this week', unread: true, requestId: 'R-2029' },
  { id: 'u10', kind: 'notice', title: 'New printers on the Manchester 2nd floor', body: 'Two new printers are ready. Your laptop adds them automatically next time you’re in the office.', at: 'Mon', group: 'Earlier this week', unread: true, articleId: 'k-print' },
  { id: 'u11', kind: 'approval', title: 'Tom Reid needs your approval', body: 'Salesforce access for Tom Reid is waiting on you.', at: 'Today, 08:55', group: 'Today', unread: true },
  { id: 'u12', kind: 'notice', title: 'Password expiry reminder', body: 'Your password expires in 9 days. Change it any time from the sign-in page.', at: 'Mon', group: 'Earlier this week', unread: true, articleId: 'k-pass' },
];

export type RecentKind = 'conversation' | 'request' | 'article' | 'approval';
export interface RecentItem { id: string; kind: RecentKind; title: string; meta: string; group: 'Today' | 'Yesterday' | 'This week'; requestId?: string; articleId?: string }

export const RECENT: RecentItem[] = [
  { id: 'r1', kind: 'conversation', title: 'My VPN isn’t connecting', meta: 'Conversation with Illuminaite · became R-2041', group: 'Today', requestId: 'R-2041' },
  { id: 'r2', kind: 'article', title: 'Fix “authentication failed” on the VPN', meta: 'Knowledge article · Network and VPN', group: 'Today', articleId: 'k-vpn' },
  { id: 'r3', kind: 'approval', title: 'Salesforce access for Tom Reid', meta: 'Approval · waiting on you', group: 'Today' },
  { id: 'r4', kind: 'request', title: 'Figma application access', meta: 'R-2038 · needs your reply', group: 'Yesterday', requestId: 'R-2038' },
  { id: 'r5', kind: 'conversation', title: 'Laptop running slowly', meta: 'Conversation with Illuminaite · became R-2035', group: 'This week', requestId: 'R-2035' },
  { id: 'r6', kind: 'article', title: 'Set up work email on your phone', meta: 'Knowledge article · Email and calendar', group: 'This week', articleId: 'k-mail' },
  { id: 'r7', kind: 'request', title: 'HR portal access', meta: 'R-2029 · completed', group: 'This week', requestId: 'R-2029' },
];

export interface Article {
  id: string;
  title: string;
  summary: string;
  category: string;
  minutes: number;
  updated: string;
  intro: string;
  steps: string[];
  note?: string;
  ask: string;            // what to ask Illuminaite if still stuck
}

export const CATEGORIES = ['All', 'Network and VPN', 'Accounts and access', 'Devices', 'Email and calendar', 'Security'] as const;

export const ARTICLES: Article[] = [
  {
    id: 'k-vpn', title: 'Fix “authentication failed” on the VPN', category: 'Network and VPN', minutes: 3, updated: 'Today',
    summary: 'What the error means and the three things to check before you raise a request.',
    intro: 'This message means the VPN gateway didn’t accept your laptop, not your password. Most of the time the laptop’s device certificate is out of date.',
    steps: ['Restart the VPN app and try once more.', 'Check your laptop is connected to the internet without the VPN.', 'Open Company Portal and check “Device certificate” says Valid.', 'If it says Expired or Old, follow “Renew your device certificate”.'],
    note: 'Since 07:40 today the VPN checks certificates more strictly. Fundraising laptops move to the new certificate on 16 Dec.',
    ask: 'My VPN keeps saying authentication failed.',
  },
  {
    id: 'k-cert', title: 'Renew your device certificate', category: 'Network and VPN', minutes: 4, updated: 'Today',
    summary: 'Get a new certificate so the VPN and Wi-Fi trust your laptop again.',
    intro: 'Your laptop proves who it is with a device certificate. If it’s old, the VPN and office Wi-Fi turn it away.',
    steps: ['Connect to the internet (home Wi-Fi is fine).', 'Open Company Portal and select Sync.', 'Wait about five minutes, then restart your laptop.', 'Check “Device certificate” now says Valid, then connect to the VPN.'],
    note: 'If Sync doesn’t help, ask Illuminaite. Network support can issue a certificate remotely in a couple of minutes.',
    ask: 'Can you renew my device certificate?',
  },
  {
    id: 'k-access', title: 'Request access to an app', category: 'Accounts and access', minutes: 2, updated: '28 Nov',
    summary: 'Who approves what, and how long access usually takes.',
    intro: 'Most apps need your manager’s approval. Apps with a licence cost may also need budget sign-off.',
    steps: ['Ask Illuminaite for the app by name, for example “I need Figma”.', 'Say what you need it for. Approvers see this.', 'Your approver gets a notification. Most approve within a day.', 'Once approved, the app appears in Company Portal or your sign-in page.'],
    ask: 'I need access to an app.',
  },
  {
    id: 'k-pass', title: 'Reset your password and sign-in', category: 'Accounts and access', minutes: 2, updated: '2 Dec',
    summary: 'Change your password or set up the authenticator on a new phone.',
    intro: 'You can change your password yourself at any time. You’ll need your authenticator app to confirm it’s you.',
    steps: ['Go to the Brightwater sign-in page and select “Change password”.', 'Approve the request in your authenticator app.', 'Choose a passphrase of at least 14 characters.', 'Sign in again on your phone and laptop with the new password.'],
    ask: 'I need to reset my password.',
  },
  {
    id: 'k-slow', title: 'Speed up a slow laptop', category: 'Devices', minutes: 3, updated: '1 Dec',
    summary: 'Quick checks that fix most slow laptops in under ten minutes.',
    intro: 'A slow laptop is usually waiting on updates, short of disk space, or running something heavy in the background.',
    steps: ['Restart. If it’s been on for days, this often fixes it.', 'Install waiting updates from Settings.', 'Free up space if the disk is more than 90% full.', 'Close browser tabs you don’t need.'],
    ask: 'My laptop is running slowly.',
  },
  {
    id: 'k-print', title: 'Add a printer in the Manchester office', category: 'Devices', minutes: 2, updated: 'Mon',
    summary: 'Printers add themselves in the office. Here’s what to do if they don’t.',
    intro: 'When you’re on office Wi-Fi, your laptop adds the floor’s printers automatically within a few minutes.',
    steps: ['Connect to Brightwater Wi-Fi in the office.', 'Open Settings, then Printers, and look for “MAN-2F”.', 'If it’s missing, open Company Portal and install “Manchester printers”.'],
    ask: 'The printer isn’t working.',
  },
  {
    id: 'k-mail', title: 'Set up work email on your phone', category: 'Email and calendar', minutes: 3, updated: '20 Nov',
    summary: 'Use the Outlook app to get email and calendar on iPhone or Android.',
    intro: 'Brightwater email works in the Outlook app. Other mail apps aren’t supported.',
    steps: ['Install Outlook from the App Store or Google Play.', 'Sign in with your Brightwater email.', 'Approve the sign-in in your authenticator app.', 'Allow Company Portal to protect work data when asked.'],
    ask: 'How do I set up work email on my new phone?',
  },
  {
    id: 'k-phish', title: 'Spot and report phishing emails', category: 'Security', minutes: 2, updated: 'Tue',
    summary: 'Signs an email is fake, and the one button to press.',
    intro: 'Phishing emails try to get you to click a link or share details. When in doubt, report it. It’s never a bother.',
    steps: ['Check the sender’s address, not just the name.', 'Be wary of urgency, parcels, invoices or password warnings.', 'Don’t click links or open attachments you weren’t expecting.', 'Select Report in Outlook. Security checks it and removes copies.'],
    ask: 'I think I got a phishing email.',
  },
];

import type { ReactNode, SVGProps } from 'react';

/*
 * Illuminaite duotone icons.
 * 24px grid, filled shapes, two tones:
 *   .duo-a  primary  -> var(--duo-a)  deep forest (the "meaning" of the icon)
 *   .duo-b  support  -> var(--duo-b)  sage (the body / container)
 * Colours come from CSS variables, so the set re-themes with the brand and dark mode.
 * Every icon is decorative by default (aria-hidden). Pass `title` to make it meaningful.
 * Ready to move into @illuminaite/react as <Icon name="..."/> once the set settles.
 */

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number; title?: string };

function make(name: string, paths: ReactNode) {
  const Icon = ({ size = 20, title, className, ...rest }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={['duo', className].filter(Boolean).join(' ')}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {paths}
    </svg>
  );
  Icon.displayName = `Duo${name}`;
  return Icon;
}

const A = 'duo-a';
const B = 'duo-b';

export const DuoIcon = {
  home: make('Home', <>
    <rect className={A} x="3" y="3" width="7.5" height="18" rx="2.6" />
    <rect className={B} x="13" y="3" width="8" height="8" rx="2.6" />
    <rect className={B} x="13" y="13" width="8" height="8" rx="2.6" />
  </>),
  requests: make('Requests', <>
    <path className={B} d="M5 3h14a2 2 0 0 1 2 2v3.2a2.6 2.6 0 0 0 0 5.2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5.6a2.6 2.6 0 0 0 0-5.2V5a2 2 0 0 1 2-2Z" />
    <rect className={A} x="7.5" y="8" width="9" height="2.2" rx="1.1" />
    <rect className={A} x="7.5" y="13.4" width="6" height="2.2" rx="1.1" />
  </>),
  approvals: make('Approvals', <>
    <path className={B} d="M12 2.5 20 5.6v6.1c0 4.7-3.3 8.4-8 9.8-4.7-1.4-8-5.1-8-9.8V5.6Z" />
    <path className={A} d="M10.6 15.4 7.4 12.2l1.6-1.6 1.6 1.6 4.4-4.4 1.6 1.6Z" />
  </>),
  inbox: make('Inbox', <>
    <path className={B} d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 17h-9l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 4 4Z" />
    <rect className={A} x="6.5" y="8" width="11" height="2" rx="1" />
    <rect className={A} x="6.5" y="11.6" width="7" height="2" rx="1" />
  </>),
  recent: make('Recent', <>
    <circle className={B} cx="12" cy="12" r="9.5" />
    <path className={A} d="M11 6.5h2v5.1l3.4 2-1 1.7L11 12.8Z" />
  </>),
  knowledge: make('Knowledge', <>
    <path className={B} d="M4 4.5A1.5 1.5 0 0 1 5.5 3H11v18H5.5A1.5 1.5 0 0 1 4 19.5Z" />
    <path className={A} d="M13 3h5.5A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5H13Z" />
    <rect className={B} x="15" y="7" width="3" height="1.8" rx=".9" />
  </>),
  services: make('Services', <>
    <rect className={B} x="3" y="3" width="8" height="8" rx="2.4" />
    <rect className={A} x="13" y="3" width="8" height="8" rx="2.4" />
    <rect className={B} x="3" y="13" width="8" height="8" rx="2.4" />
    <rect className={B} x="13" y="13" width="8" height="8" rx="2.4" />
  </>),
  folder: make('Folder', <>
    <path className={B} d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.2h7A2.5 2.5 0 0 1 21 8.7v9.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5Z" />
    <rect className={A} x="8" y="14" width="5" height="2" rx="1" />
  </>),
  folderOutline: make('FolderOutline', <>
    <path className={A} fillRule="evenodd" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.2h7A2.5 2.5 0 0 1 21 8.7v9.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5Zm2.5-.7a.7.7 0 0 0-.7.7v12c0 .4.3.7.7.7h13c.4 0 .7-.3.7-.7V8.7a.7.7 0 0 0-.7-.7h-7.8l-2-2.2Z" />
    <rect className={A} x="8" y="14" width="5" height="1.8" rx=".9" />
  </>),
  people: make('People', <>
    <circle className={B} cx="15.5" cy="8" r="3.6" />
    <path className={B} d="M10 20a5.5 5.5 0 0 1 11 0Z" />
    <circle className={A} cx="9" cy="8.5" r="4" />
    <path className={A} d="M2.5 21a6.5 6.5 0 0 1 13 0Z" />
  </>),
  // Service icons (home cards + nav)
  wifi: make('Wifi', <>
    <path className={B} d="M12 4.5c3.9 0 7.4 1.5 10 4l-1.9 1.9A11.4 11.4 0 0 0 12 7.2a11.4 11.4 0 0 0-8.1 3.2L2 8.5c2.6-2.5 6.1-4 10-4Z" />
    <path className={A} d="M12 10c2.4 0 4.6.9 6.2 2.5l-1.9 1.9A6 6 0 0 0 12 12.7a6 6 0 0 0-4.3 1.7l-1.9-1.9A8.8 8.8 0 0 1 12 10Z" />
    <circle className={A} cx="12" cy="18" r="2.2" />
  </>),
  key: make('Key', <>
    <circle className={B} cx="8" cy="12" r="5.5" />
    <path className={A} d="M12 10.9h9v3h-1.8v2.6h-2.6v-2.6H12Z" />
    <circle className={A} cx="8" cy="12" r="2" />
  </>),
  laptop: make('Laptop', <>
    <rect className={B} x="4" y="4" width="16" height="11.5" rx="2" />
    <rect className={A} x="7" y="8" width="7" height="2" rx="1" />
    <path className={A} d="M1.5 17h21l-.9 1.8a2 2 0 0 1-1.8 1.2H4.2a2 2 0 0 1-1.8-1.2Z" />
  </>),
  plusTile: make('PlusTile', <>
    <rect className={B} x="3" y="3" width="18" height="18" rx="5" />
    <path className={A} d="M10.8 7h2.4v3.8H17v2.4h-3.8V17h-2.4v-3.8H7v-2.4h3.8Z" />
  </>),
  people2: make('Person', <>
    <circle className={A} cx="12" cy="8" r="4.2" />
    <path className={B} d="M4 21a8 8 0 0 1 16 0Z" />
  </>),
  building: make('Building', <>
    <path className={B} d="M4 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16H4Z" />
    <path className={A} d="M16 9h2.5A1.5 1.5 0 0 1 20 10.5V21h-4Z" />
    <rect className={A} x="7" y="6.5" width="2.2" height="2.2" rx=".6" />
    <rect className={A} x="10.8" y="6.5" width="2.2" height="2.2" rx=".6" />
    <rect className={A} x="7" y="11" width="2.2" height="2.2" rx=".6" />
    <rect className={A} x="10.8" y="11" width="2.2" height="2.2" rx=".6" />
    <rect className={A} x="8.5" y="16" width="3" height="5" rx=".6" />
  </>),
  settings: make('Settings', <>
    <path className={B} d="m13.6 2.5.5 2.4 1.7.7 2-1.4 2.3 2.3-1.4 2 .7 1.7 2.4.5v3.2l-2.4.5-.7 1.7 1.4 2-2.3 2.3-2-1.4-1.7.7-.5 2.4h-3.2l-.5-2.4-1.7-.7-2 1.4-2.3-2.3 1.4-2-.7-1.7-2.4-.5v-3.2l2.4-.5.7-1.7-1.4-2 2.3-2.3 2 1.4 1.7-.7.5-2.4Z" />
    <circle className={A} cx="12" cy="12" r="3.2" />
  </>),
  bell: make('Bell', <>
    <path className={B} d="M12 2.5a6.5 6.5 0 0 1 6.5 6.5v4.3l1.8 3.2a1 1 0 0 1-.9 1.5H4.6a1 1 0 0 1-.9-1.5l1.8-3.2V9A6.5 6.5 0 0 1 12 2.5Z" />
    <path className={A} d="M9 19h6a3 3 0 0 1-6 0Z" />
  </>),
  person: make('Person', <>
    <path className={B} d="M3.5 20.5c.6-4.2 4-6.8 8.5-6.8s7.9 2.6 8.5 6.8a1 1 0 0 1-1 1.1H4.5a1 1 0 0 1-1-1.1Z" />
    <circle className={A} cx="12" cy="7.6" r="4.6" />
  </>),
  bolt: make('Bolt', <>
    <rect className={B} x="2.5" y="2.5" width="19" height="19" rx="5.5" />
    <path className={A} d="M13.2 4.8 7 13.2h4.3l-1 6 6.2-8.4h-4.3Z" />
  </>),
  investigate: make('Investigate', <>
    <circle className={B} cx="10.5" cy="10.5" r="7.5" />
    <path className={A} d="m15.6 17.7 2.1-2.1 3.6 3.6a1.5 1.5 0 0 1-2.1 2.1Z" />
    <circle className={A} cx="10.5" cy="10.5" r="3.2" />
  </>),
  change: make('Change', <>
    <rect className={B} x="2.5" y="2.5" width="19" height="19" rx="5.5" />
    <path className={A} d="M7 9.2h7.6l-1.8-1.8 1.5-1.5 4.3 4.3-4.3 4.3-1.5-1.5 1.8-1.8H7Zm10 5.6H9.4l1.8 1.8-1.5 1.5-4.3-4.3" />
  </>),
  chart: make('Chart', <>
    <rect className={B} x="2.5" y="2.5" width="19" height="19" rx="5.5" />
    <rect className={A} x="6.5" y="12" width="2.6" height="6" rx="1.3" />
    <rect className={A} x="10.7" y="7" width="2.6" height="11" rx="1.3" />
    <rect className={A} x="14.9" y="10" width="2.6" height="8" rx="1.3" />
  </>),
  automation: make('Automation', <>
    <circle className={B} cx="12" cy="12" r="9.5" />
    <path className={A} d="M12 6.2a5.8 5.8 0 0 1 5.4 3.7l1.5-.6-.6 4-3.4-2.2 1.3-.5A3.8 3.8 0 0 0 8.4 11H6.3A5.8 5.8 0 0 1 12 6.2Zm-5.4 7.9 3.4 2.2-1.3.5a3.8 3.8 0 0 0 7.8-1.8h2.1a5.8 5.8 0 0 1-11.1 2.1l-1.5.6Z" />
  </>),
  team: make('Team', <>
    <path className={B} d="M1.8 19.5c.5-3.4 3.1-5.5 6.7-5.5s6.2 2.1 6.7 5.5a1 1 0 0 1-1 1.1H2.8a1 1 0 0 1-1-1.1Z" />
    <circle className={A} cx="8.5" cy="8" r="3.9" />
    <path className={B} d="M16 4.4a3.8 3.8 0 1 1 0 7.5 5.5 5.5 0 0 0 0-7.5Zm.3 9.8c3.2.3 5.5 2.4 5.9 5.3a1 1 0 0 1-1 1.1h-4.3a7 7 0 0 0-.6-6.4Z" />
  </>),
  infra: make('Infrastructure', <>
    <rect className={B} x="3" y="3.5" width="18" height="7" rx="2" />
    <rect className={B} x="3" y="13.5" width="18" height="7" rx="2" />
    <circle className={A} cx="7" cy="7" r="1.3" /><circle className={A} cx="7" cy="17" r="1.3" />
  </>),
  help: make('Help', <>
    <circle className={B} cx="12" cy="12" r="9.5" />
    <path className={A} d="M12 6.3c2.2 0 3.8 1.4 3.8 3.3 0 1.5-.9 2.3-1.9 3-.7.5-.9.8-.9 1.5v.5h-2.3V14c0-1.4.6-2 1.5-2.7.8-.6 1.3-1 1.3-1.7 0-.8-.6-1.3-1.5-1.3s-1.6.6-1.7 1.6L8 9.7C8.2 7.7 9.8 6.3 12 6.3Z" />
    <circle className={A} cx="12" cy="17.2" r="1.4" />
  </>),
};

export type DuoIconName = keyof typeof DuoIcon;

/* Single-tone UI glyphs (chevrons, arrows, list marks). Stroke-based, use currentColor. */
const line = (d: ReactNode, size = 16) => ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);

export const Glyph = {
  arrowUp: line(<><path d="M12 19V5" /><path d="m5.5 11.5 6.5-6.5 6.5 6.5" /></>, 20),
  chevronDown: line(<path d="m6 9 6 6 6-6" />),
  chevronUp: line(<path d="m6 15 6-6 6 6" />),
  selector: line(<><path d="m8 9.5 4-4 4 4" /><path d="m8 14.5 4 4 4-4" /></>),
  plus: line(<><path d="M12 5v14" /><path d="M5 12h14" /></>),
  lines: line(<><path d="M6 10h12" /><path d="M6 14h12" /></>),
  sidebar: line(<><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M9.5 4.5v15" /></>, 18),
  check: line(<path d="m5 12.5 4.5 4.5L19 7.5" />),
  close: line(<><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>),
  mic: line(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5V21" /></>, 18),
  moon: line(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />, 20),
  sun: line(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>, 20),
  chevronRight: line(<path d="m9 6 6 6-6 6" />),
  wifiLine: line(<><path d="M2.5 9a14 14 0 0 1 19 0" /><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" /><path d="M8.7 16a5 5 0 0 1 6.6 0" /><path d="M12 19.5h.01" /></>, 20),
  keyLine: line(<><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9" /><path d="m16.5 6.5 2.5 2.5" /><path d="m14 9 2 2" /></>, 20),
  laptopLine: line(<><rect x="4" y="5" width="16" height="11" rx="2" /><path d="M2 19h20" /></>, 20),
  badgeLine: line(<><rect x="4" y="3" width="16" height="18" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M8 17a4 4 0 0 1 8 0" /></>, 20),
  mailLine: line(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></>, 20),
  progress: line(<><path d="M12 3a9 9 0 1 1-9 9" /></>, 14),
  alert: line(<><path d="M12 8v5" /><path d="M12 16.5h.01" /><circle cx="12" cy="12" r="9" /></>, 14),
  clock: line(<><circle cx="12" cy="12" r="9" /><path d="M12 7.5V12l3 2" /></>, 14),
  search: line(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>, 18),
  chatLine: line(<><path d="M4 5h16v11H9l-5 4Z" /></>, 16),
  refreshLine: line(<><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" /><path d="M20 20v-4h-4" /></>, 16),
  peopleLine: line(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7" /><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></>, 16),
  bellLine: line(<><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z" /><path d="M10 21h4" /></>, 16),
  searchSm: line(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>, 16),
  listCheck: line(<><rect x="4" y="3.5" width="16" height="17" rx="3" /><path d="M8 8.5h8" /><path d="M8 12h8" /><path d="M8 15.5h5" /></>, 24),
  boltLine: line(<path d="M13 2.8 5.5 13h5.8l-1 8.2L18.5 11h-5.8Z" />, 24),
  loader: line(<><path d="M12 3.5a8.5 8.5 0 1 1-7.4 4.3" /><path d="M4 4v4h4" /></>, 24),
  checkCircle: line(<><circle cx="12" cy="12" r="8.5" /><path d="m8.3 12.2 2.5 2.5 5-5.2" /></>, 24),
  terminal: line(<><rect x="3" y="4.5" width="18" height="15" rx="3" /><path d="m7.5 10 2.5 2-2.5 2" /><path d="M12.5 14.5h4" /></>),
  diff: line(<><circle cx="6.5" cy="6" r="2.2" /><circle cx="17.5" cy="18" r="2.2" /><path d="M6.5 8.2v4.3a4 4 0 0 0 4 4h4.8" /><path d="M17.5 15.8v-4.3a4 4 0 0 0-4-4H8.7" /></>),
  link: line(<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  send: line(<><path d="M4 12 20 4l-6 16-3-7-7-1Z" /></>),
  shield: line(<><path d="M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>),
  users: line(<><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6" /><path d="M15.5 5a3.2 3.2 0 0 1 0 6.2" /><path d="M17.5 14.6c1.6.6 2.7 2 3 4.4" /></>),
  swap: line(<><path d="M7 4 3.5 7.5 7 11" /><path d="M3.5 7.5H16" /><path d="m17 13 3.5 3.5L17 20" /><path d="M20.5 16.5H8" /></>),
  pulse: line(<path d="M2.5 12.5h4l2.5-6 4 12 2.8-7.5 1.7 1.5h4" />, 24),
  layers: line(<><path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8Z" /><path d="m3.5 12 8.5 4.5 8.5-4.5" /><path d="m3.5 16 8.5 4.5 8.5-4.5" /></>, 24),
  calendar: line(<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17" /><path d="M8 3v4M16 3v4" /></>, 18),
  play: line(<path d="M7.5 5.5v13l10.5-6.5Z" />, 20),
  flask: line(<><path d="M9.5 3.5h5" /><path d="M10 3.5v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.5v-6" /><path d="M7.5 14.5h9" /></>, 20),
  nodes: line(<><circle cx="12" cy="6" r="2.6" /><circle cx="5.5" cy="17.5" r="2.6" /><circle cx="18.5" cy="17.5" r="2.6" /><path d="m10.6 8.3-3.7 6.8M13.4 8.3l3.7 6.8M8.1 17.5h7.8" /></>, 20),
  fileDoc: line(<><path d="M6 3.5h8l4.5 4.5v12.5H6Z" /><path d="M14 3.5V8h4.5" /><path d="M9 12.5h6M9 16h6" /></>, 20),
  trendUp: line(<path d="M12 19V5M6 11l6-6 6 6" />, 14),
  trendDown: line(<path d="M12 5v14M6 13l6 6 6-6" />, 14),
  paperclip: line(<path d="m20 11.5-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7" />, 18),
};

/* Navigation glyphs: single-colour line icons at 18px, the size Claude/ChatGPT-style sidebars use. */
const nav = (d: ReactNode) => ({ size = 18, className }: { size?: number; className?: string }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
export const NavIcon: Partial<Record<DuoIconName, ReturnType<typeof nav>>> = {
  home: nav(<><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-3.5v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19Z" /></>),
  requests: nav(<><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" /><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" /></>),
  approvals: nav(<><path d="M12 3.5 5 6.5v5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9v-5Z" /><path d="m9 12 2.2 2.2L15.5 10" /></>),
  inbox: nav(<><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15Z" /><path d="M10 21h4" /></>),
  recent: nav(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  knowledge: nav(<><path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h5v16H6a1.5 1.5 0 0 1-1.5-1.5Z" /><path d="M13 4h5a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 18 20h-5Z" /></>),
  folder: nav(<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.5l2 2.5H19A1.5 1.5 0 0 1 20.5 9.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z" />),
  folderOutline: nav(<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h4.5l2 2.5H19A1.5 1.5 0 0 1 20.5 9.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z" />),
  person: nav(<><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>),
  bolt: nav(<path d="M13 3 5.5 13.5h6l-1 7.5L18.5 10.5h-6Z" />),
  investigate: nav(<><circle cx="10.5" cy="10.5" r="6" /><path d="m20 20-5-5" /></>),
  change: nav(<><path d="M4 8h13l-3.5-3.5" /><path d="M20 16H7l3.5 3.5" /></>),
  chart: nav(<><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8.5 16v-4M12.5 16V8M16.5 16v-6" /></>),
  automation: nav(<><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1" /><path d="M4.5 12a7.5 7.5 0 0 1 13-5.1" /><path d="M17.5 3.5v3.4h-3.4M6.5 20.5v-3.4h3.4" /></>),
  infra: nav(<><rect x="4" y="4" width="16" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="16" height="6.5" rx="1.8" /><path d="M7.5 7.25h.01M7.5 16.75h.01M11 7.25h5M11 16.75h5" /></>),
  team: nav(<><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19.5c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6" /><path d="M15.5 5.5a3.2 3.2 0 0 1 0 6.2" /><path d="M17.5 15c1.6.6 2.7 2 3 4.5" /></>),
  wifi: nav(<><path d="M2.5 9a14 14 0 0 1 19 0" /><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" /><path d="M8.7 16a5 5 0 0 1 6.6 0" /><path d="M12 19.5h.01" /></>),
  key: nav(<><circle cx="8" cy="15" r="4" /><path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14.5 8.5l2 2" /></>),
  laptop: nav(<><rect x="4.5" y="5" width="15" height="10.5" rx="1.5" /><path d="M2.5 19h19" /></>),
  services: nav(<><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>),
  settings: nav(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>),
  plusTile: nav(<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8.5v7M8.5 12h7" /></>),
};
/** Line icon by name, falling back to the two-tone set only for names without a line version. */
export const LineIcon = (n: DuoIconName) => NavIcon[n] ?? DuoIcon[n];

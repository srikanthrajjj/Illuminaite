import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DuoIcon, Glyph, NavIcon, type DuoIconName } from './icons';

const navIcon = (n: DuoIconName) => NavIcon[n] ?? DuoIcon[n];

/*
 * AskSidebar: light sage panel with two states.
 *   expanded  - labels, badges, collapsible groups, workspace footer
 *   rail      - icons only; plain items show a tooltip, groups open a flyout on hover or focus
 * Data-driven so it can be lifted into @illuminaite/react as <NavRail /> without changing call sites.
 */

export interface NavLink { id: string; label: string; icon: DuoIconName; badge?: number; badgeTone?: 'neutral' | 'attention' }
export interface NavGroup { id: string; label: string; icon: DuoIconName; iconClosed?: DuoIconName; items: { id: string; label: string }[]; addLabel?: string }

export interface AskSidebarProps {
  collapsed: boolean;
  onCollapsedChange: (next: boolean) => void;
  links: NavLink[];
  groups: NavGroup[];
  active: string;
  onNavigate: (id: string) => void;
  /** Footer: signed-in person (name and title). Pass onClick + menu for an account menu. */
  workspace: { name: string; initial: string; title?: string; onClick?: () => void; menuOpen?: boolean; menu?: ReactNode };
  brand?: ReactNode;
  /** Small control beside the logo, such as notifications. Hidden when the sidebar is a rail. */
  headerAction?: ReactNode;
  /** Illuminaite conversations, ChatGPT-style: grouped by day, each group collapsible. Hidden on the rail. */
  recents?: Recent[];
  activeRecent?: string | null;
  onOpenRecent?: (id: string) => void;
  onRenameRecent?: (id: string, title: string) => void;
  onDeleteRecent?: (id: string) => void;
}

export interface Recent { id: string; title: string }

const badgeText = (n: number) => (n > 99 ? '99+' : String(n));

export function AskSidebar({ collapsed: railed, onCollapsedChange, links, groups, active, onNavigate, workspace, brand, headerAction, recents, activeRecent, onOpenRecent, onRenameRecent, onDeleteRecent }: AskSidebarProps) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g, i) => [g.id, i === 0 && !recents && false])));
  const [fly, setFly] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const flyId = useId();
  // Hover a collapsed rail to open it. It stays open; only the toggle collapses it.
  const peekTimer = useRef<number | undefined>(undefined);
  const collapsed = railed;
  const enter = () => { if (!railed) return; window.clearTimeout(peekTimer.current); peekTimer.current = window.setTimeout(() => onCollapsedChange(false), 80); };
  const leave = () => { window.clearTimeout(peekTimer.current); };

  const openFly = (id: string) => { window.clearTimeout(closeTimer.current); setFly(id); };
  const closeFly = () => { closeTimer.current = window.setTimeout(() => setFly(null), 140); };

  useEffect(() => {
    if (!fly) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setFly(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fly]);
  useEffect(() => setFly(null), [collapsed]);
  useEffect(() => () => { window.clearTimeout(peekTimer.current); window.clearTimeout(closeTimer.current); }, []);

  // Claude/ChatGPT-style: the first few links, then "More" for the rest and the groups, so Recents has room.
  const PRIMARY = 4;
  const folds = !!recents && links.length > PRIMARY;
  const hiddenActive = links.slice(PRIMARY).some((l) => l.id === active) || groups.some((g) => g.items.some((i) => i.id === active));
  const [moreState, setMore] = useState(false);
  const moreOpen = moreState || hiddenActive;
  const hiddenBadges = links.slice(PRIMARY).reduce((a, l) => a + (l.badge ?? 0), 0);
  const renderLink = (l: NavLink) => {
    const Icon = navIcon(l.icon);
    const label = l.badge ? `${l.label}, ${l.badge} new` : l.label;
    return (
      <li key={l.id}>
        <button
          type="button"
          className="as-item"
          aria-current={active === l.id ? 'page' : undefined}
          aria-label={collapsed ? label : undefined}
          data-tip={collapsed ? l.label : undefined}
          onClick={() => onNavigate(l.id)}
        >
          <span className="as-ico"><Icon size={18} />{collapsed && l.badge ? <span className="as-rail-badge" data-tone={l.badgeTone}>{badgeText(l.badge)}</span> : null}</span>
          {!collapsed && <span className="as-label">{l.label}</span>}
          {!collapsed && l.badge ? <span className="as-badge" data-tone={l.badgeTone} aria-hidden>{badgeText(l.badge)}</span> : null}
        </button>
      </li>
    );
  };

  return (
    <div className="as-slot" data-railed={railed || undefined} onMouseEnter={enter} onMouseLeave={leave}>
    <nav className="as" data-collapsed={collapsed || undefined} aria-label="Main">
      <div className="as-head">
        {brand && !collapsed ? <span className="as-brand">{brand}</span> : null}
        {headerAction && !collapsed ? <span className="as-head-action">{headerAction}</span> : null}
        <button
          type="button"
          className="as-toggle"
          aria-label={railed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!railed}
          data-tip={collapsed ? 'Expand' : undefined}
          onClick={() => { window.clearTimeout(peekTimer.current); onCollapsedChange(!railed); }}
        >
          <Glyph.sidebar />
        </button>
      </div>

      <ul className="as-list">
        {(collapsed || !folds ? links : links.slice(0, PRIMARY)).map(renderLink)}
        {!collapsed && folds && (
          <li>
            <button type="button" className="as-item as-more" aria-expanded={moreOpen} onClick={() => setMore(!moreOpen)}>
              <span className="as-ico"><Dots className="as-more-ico" /></span>
              <span className="as-label">{moreOpen ? 'Less' : 'More'}</span>
              {!moreOpen && hiddenBadges > 0 && <span className="as-badge" aria-hidden>{badgeText(hiddenBadges)}</span>}
            </button>
          </li>
        )}
        {!collapsed && folds && moreOpen && links.slice(PRIMARY).map(renderLink)}
      </ul>

      {(collapsed || !folds || moreOpen) && <hr className="as-rule" />}

      {(collapsed || !folds || moreOpen) && <ul className="as-list">
        {groups.map((g) => {
          const isOpen = !!open[g.id];
          const Icon = navIcon(collapsed || isOpen ? g.icon : g.iconClosed ?? g.icon);
          const childActive = g.items.some((i) => i.id === active);

          if (collapsed) {
            const shown = fly === g.id;
            return (
              <li key={g.id} className="as-flywrap" onMouseEnter={() => openFly(g.id)} onMouseLeave={closeFly}>
                <button
                  type="button"
                  className="as-item"
                  aria-label={g.label}
                  aria-haspopup="true"
                  aria-expanded={shown}
                  aria-controls={shown ? `${flyId}-${g.id}` : undefined}
                  data-active-child={childActive || undefined}
                  data-open={shown || undefined}
                  onClick={() => setFly(shown ? null : g.id)}
                  onFocus={() => openFly(g.id)}
                >
                  <span className="as-ico"><Icon size={18} /></span>
                </button>
                {shown && (
                  <div className="as-fly" id={`${flyId}-${g.id}`} role="group" aria-label={g.label} onMouseEnter={() => openFly(g.id)} onMouseLeave={closeFly}>
                    <p className="as-fly-title">{g.label}</p>
                    <ul>
                      {g.items.map((i) => (
                        <li key={i.id}>
                          <button type="button" className="as-sub" aria-current={active === i.id ? 'page' : undefined} onClick={() => { onNavigate(i.id); setFly(null); }}>
                            <Glyph.lines className="as-sub-mark" />{i.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                    {g.addLabel && <><hr /><button type="button" className="as-sub as-add"><Glyph.plus className="as-sub-mark" />{g.addLabel}</button></>}
                  </div>
                )}
              </li>
            );
          }

          return (
            <li key={g.id} className="as-group" data-open={isOpen || undefined}>
              <div className="as-sec">
                <button type="button" className="as-sec-btn" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                  <span className="as-label">{g.label}</span>
                  <Glyph.chevronDown className="as-sec-chev" />
                </button>
                {g.addLabel && <button type="button" className="as-mini" aria-label={g.addLabel} data-tip={g.addLabel}><Glyph.plus /></button>}
              </div>
              {isOpen && (
                <ul className="as-subs">
                  {g.items.map((i) => (
                    <li key={i.id}>
                      <button type="button" className="as-sub" aria-current={active === i.id ? 'page' : undefined} onClick={() => onNavigate(i.id)}>{i.label}</button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>}

      {!collapsed && recents && onOpenRecent && (
        <Recents items={recents} active={activeRecent ?? null} onOpen={onOpenRecent} onRename={onRenameRecent} onDelete={onDeleteRecent} />
      )}

      <div className="as-foot">
        <button type="button" className="as-account" onClick={workspace.onClick} aria-haspopup={workspace.menu ? 'menu' : undefined} aria-expanded={workspace.menu ? !!workspace.menuOpen : undefined}
          aria-label={collapsed ? `${workspace.name}${workspace.title ? `, ${workspace.title}` : ''}` : undefined} data-tip={collapsed ? workspace.name : undefined}>
          <span className="as-ws-tile" aria-hidden>{workspace.initial}</span>
          {!collapsed && (
            <span className="as-ws-name">
              <b>{workspace.name}</b>
              {workspace.title && <em>{workspace.title}</em>}
            </span>
          )}
          {!collapsed && workspace.menu && <Glyph.selector className="as-acc-chev" />}
        </button>
      </div>
    </nav>
    {workspace.menuOpen && workspace.menu}
    </div>
  );
}

const RECENT_LIMIT = 8;
function Recents({ items, active, onOpen, onRename, onDelete }: { items: Recent[]; active: string | null; onOpen: (id: string) => void; onRename?: (id: string, t: string) => void; onDelete?: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  useEffect(() => {
    if (!menu) return;
    const off = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest?.('.as-rc-menu, .as-rc-more')) setMenu(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    window.addEventListener('mousedown', off); window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('mousedown', off); window.removeEventListener('keydown', esc); };
  }, [menu]);
  const save = (id: string) => { const t = draft.trim(); if (t) onRename?.(id, t); setEditing(null); };
  const shown = all ? items : items.slice(0, RECENT_LIMIT);
  return (
    <section className="as-recents" aria-label="Recents">
      <p className="as-rc-title">Recents</p>
      {items.length === 0 && <p className="as-rc-empty">Your conversations with Illuminaite show here.</p>}
      <ul className="as-subs">
        {shown.map((r) => (
          <li key={r.id} className="as-rc" data-menu={menu === r.id || undefined}>
            {editing === r.id ? (
              <input className="as-rc-input" aria-label="Rename conversation" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
                onBlur={() => save(r.id)} onKeyDown={(e) => { if (e.key === 'Enter') save(r.id); if (e.key === 'Escape') setEditing(null); }} />
            ) : (
              <button type="button" className="as-sub as-rc-btn" aria-current={active === r.id ? 'page' : undefined} title={r.title} onClick={() => onOpen(r.id)}>{r.title}</button>
            )}
            {editing !== r.id && (onRename || onDelete) && (
              <button type="button" className="as-rc-more" aria-label={`Options for ${r.title}`} aria-haspopup="menu" aria-expanded={menu === r.id} onClick={() => setMenu(menu === r.id ? null : r.id)}><Dots /></button>
            )}
            {menu === r.id && (
              <div className="as-rc-menu" role="menu">
                {onRename && <button type="button" role="menuitem" onClick={() => { setDraft(r.title); setEditing(r.id); setMenu(null); }}>Rename</button>}
                {onDelete && <button type="button" role="menuitem" data-danger onClick={() => { onDelete(r.id); setMenu(null); }}>Delete</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {items.length > RECENT_LIMIT && (
        <button type="button" className="as-sub as-rc-toggle" aria-expanded={all} onClick={() => setAll((a) => !a)}>{all ? 'Show less' : 'Show more'}</button>
      )}
    </section>
  );
}

function Dots({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 16 16" width="16" height="16" aria-hidden><circle cx="3.5" cy="8" r="1.2" fill="currentColor" /><circle cx="8" cy="8" r="1.2" fill="currentColor" /><circle cx="12.5" cy="8" r="1.2" fill="currentColor" /></svg>;
}

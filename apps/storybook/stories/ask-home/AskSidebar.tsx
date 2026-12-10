import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { DuoIcon, Glyph, type DuoIconName } from './icons';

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
}

const badgeText = (n: number) => (n > 99 ? '99+' : String(n));

export function AskSidebar({ collapsed: railed, onCollapsedChange, links, groups, active, onNavigate, workspace, brand, headerAction }: AskSidebarProps) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g, i) => [g.id, i === 0])));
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

  const renderLink = (l: NavLink) => {
    const Icon = DuoIcon[l.icon];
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
          <span className="as-ico"><Icon size={23} />{collapsed && l.badge ? <span className="as-rail-badge" data-tone={l.badgeTone}>{badgeText(l.badge)}</span> : null}</span>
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

      <ul className="as-list">{links.map(renderLink)}</ul>

      <hr className="as-rule" />

      <ul className="as-list">
        {groups.map((g) => {
          const isOpen = !!open[g.id];
          const Icon = DuoIcon[collapsed || isOpen ? g.icon : g.iconClosed ?? g.icon];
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
                  <span className="as-ico"><Icon size={23} /></span>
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
              <div className="as-group-head">
                <button
                  type="button"
                  className="as-item as-group-btn"
                  aria-expanded={isOpen}
                  onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}
                >
                  <span className="as-ico"><Icon size={23} /></span>
                  <span className="as-label as-strong">{g.label}</span>
                  {isOpen ? <Glyph.chevronUp className="as-chev" /> : <Glyph.chevronDown className="as-chev" />}
                </button>
                {isOpen && g.addLabel && (
                  <button type="button" className="as-mini" aria-label={g.addLabel}><Glyph.plus /></button>
                )}
              </div>
              {isOpen && (
                <ul className="as-subs">
                  {g.items.map((i) => (
                    <li key={i.id}>
                      <button type="button" className="as-sub" aria-current={active === i.id ? 'page' : undefined} onClick={() => onNavigate(i.id)}>
                        <Glyph.lines className="as-sub-mark" />{i.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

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
          {!collapsed && workspace.menu && <Glyph.chevronUp className="as-acc-chev" />}
        </button>
      </div>
    </nav>
    {workspace.menuOpen && workspace.menu}
    </div>
  );
}

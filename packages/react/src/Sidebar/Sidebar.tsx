import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type FocusEvent as ReactFocusEvent, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent, type ReactNode,
} from 'react';

/*
 * Sidebar
 * A navigation sidebar that collapses to an icon rail, peeks open on hover, resizes by drag (snapping
 * to the rail), and becomes a drawer on small screens. Items get a sliding active indicator, a hover
 * follower, live status, animated badges, nested groups and type-to-filter.
 *
 * Layout state lives in SidebarProvider so a trigger elsewhere (a top bar) can drive it.
 * A Sidebar used without a provider creates its own.
 */

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* ------------------------------------------------------------------ state */

export interface SidebarProviderProps {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  width?: number;
  defaultWidth?: number;
  onWidthChange?: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
  collapsedWidth?: number;
  /** Persists collapsed state and width in localStorage under this key. */
  storageKey?: string;
  /** Media query that switches the sidebar into a drawer. */
  mobileQuery?: string;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  /** Keyboard shortcut to toggle. `mod` is Cmd on Apple platforms and Ctrl elsewhere. Pass false to disable. */
  shortcut?: string | false;
  children?: ReactNode;
}

interface SidebarState {
  collapsed: boolean;
  setCollapsed: (c: boolean) => void;
  toggle: () => void;
  width: number;
  setWidth: (w: number) => void;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  collapsedWidth: number;
  isMobile: boolean;
  mobileOpen: boolean;
  setMobileOpen: (o: boolean) => void;
  shortcutLabel: string | null;
  panelId: string;
}
const SidebarStateContext = createContext<SidebarState | null>(null);

/** Read and drive the nearest sidebar (collapse, width, mobile drawer). */
export function useSidebar(): SidebarState {
  const ctx = useContext(SidebarStateContext);
  if (!ctx) throw new Error('useSidebar must be used inside <SidebarProvider>');
  return ctx;
}

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  const set = useCallback((v: T) => { if (!controlled) setInner(v); onChange?.(v); }, [controlled, onChange]);
  return [controlled ? value : inner, set];
}

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, [query]);
  return match;
}

const isApple = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function SidebarProvider({
  collapsed: collapsedProp, defaultCollapsed = false, onCollapsedChange,
  width: widthProp, defaultWidth = 264, onWidthChange, minWidth = 208, maxWidth = 420, collapsedWidth = 56,
  storageKey, mobileQuery = '(max-width: 720px)', mobileOpen: mobileOpenProp, onMobileOpenChange,
  shortcut = 'mod+\\', children,
}: SidebarProviderProps) {
  const [collapsed, setCollapsed] = useControllable(collapsedProp, defaultCollapsed, onCollapsedChange);
  const [width, setWidthRaw] = useControllable(widthProp, defaultWidth, onWidthChange);
  const [mobileOpen, setMobileOpen] = useControllable(mobileOpenProp, false, onMobileOpenChange);
  const isMobile = useMedia(mobileQuery);
  const panelId = `ill-sb-${useId().replace(/:/g, '')}`;
  const setWidth = useCallback((w: number) => setWidthRaw(clamp(Math.round(w), minWidth, maxWidth)), [setWidthRaw, minWidth, maxWidth]);

  // Restore after mount so server and client markup match.
  const restored = useRef(false);
  useEffect(() => {
    if (!storageKey || restored.current) return;
    restored.current = true;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const s = JSON.parse(raw) as { c?: boolean; w?: number };
      if (typeof s.c === 'boolean' && collapsedProp === undefined) setCollapsed(s.c);
      if (typeof s.w === 'number' && widthProp === undefined) setWidth(s.w);
    } catch { /* storage unavailable or corrupt: keep defaults */ }
  }, [storageKey, collapsedProp, widthProp, setCollapsed, setWidth]);
  useEffect(() => {
    if (!storageKey || !restored.current) return;
    try { window.localStorage.setItem(storageKey, JSON.stringify({ c: collapsed, w: width })); } catch { /* ignore */ }
  }, [storageKey, collapsed, width]);

  const toggle = useCallback(() => (isMobile ? setMobileOpen(!mobileOpen) : setCollapsed(!collapsed)), [isMobile, mobileOpen, collapsed, setMobileOpen, setCollapsed]);

  // Close the drawer when leaving mobile.
  useEffect(() => { if (!isMobile && mobileOpen) setMobileOpen(false); }, [isMobile, mobileOpen, setMobileOpen]);

  useEffect(() => {
    if (!shortcut) return;
    const parts = shortcut.toLowerCase().split('+');
    const key = parts.pop();
    const mod = parts.includes('mod');
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== key) return;
      if (mod && !(isApple() ? e.metaKey : e.ctrlKey)) return;
      if (parts.includes('shift') !== e.shiftKey) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut, toggle]);

  const shortcutLabel = shortcut ? shortcut.replace('mod', isApple() ? '⌘' : 'Ctrl').replace(/\+/g, isApple() ? '' : '+').replace('shift', '⇧') : null;

  const value = useMemo<SidebarState>(() => ({
    collapsed, setCollapsed, toggle, width, setWidth, defaultWidth, minWidth, maxWidth, collapsedWidth,
    isMobile, mobileOpen, setMobileOpen, shortcutLabel, panelId,
  }), [collapsed, setCollapsed, toggle, width, setWidth, defaultWidth, minWidth, maxWidth, collapsedWidth, isMobile, mobileOpen, setMobileOpen, shortcutLabel, panelId]);

  return <SidebarStateContext.Provider value={value}>{children}</SidebarStateContext.Provider>;
}

/* ------------------------------------------------------------------ view context */

interface ViewCtx {
  rail: boolean; // icons only (collapsed and not peeking, and not mobile)
  query: string;
  tip: (el: HTMLElement | null, label?: ReactNode, hint?: ReactNode) => void;
  peek: () => void;
}
const ViewContext = createContext<ViewCtx>({ rail: false, query: '', tip: () => {}, peek: () => {} });

/* ------------------------------------------------------------------ Sidebar */

export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'children'>, Omit<SidebarProviderProps, 'children'> {
  /** Accessible name of the navigation landmark. */
  label?: string;
  resizable?: boolean;
  /** When collapsed, hovering the rail opens it over the content without moving the layout. */
  peekOnHover?: boolean;
  /** Delay before a hover peek opens, in milliseconds. */
  peekDelay?: number;
  /** Filters items by label. Pair with <SidebarSearch>. */
  query?: string;
  /** `brand` paints the sidebar in the deep brand panel colour. */
  appearance?: 'default' | 'brand';
  children?: ReactNode;
}

export function Sidebar(props: SidebarProps) {
  const ctx = useContext(SidebarStateContext);
  if (ctx) return <SidebarView {...props} />;
  const {
    collapsed, defaultCollapsed, onCollapsedChange, width, defaultWidth, onWidthChange, minWidth, maxWidth, collapsedWidth,
    storageKey, mobileQuery, mobileOpen, onMobileOpenChange, shortcut, ...view
  } = props;
  return (
    <SidebarProvider {...{ collapsed, defaultCollapsed, onCollapsedChange, width, defaultWidth, onWidthChange, minWidth, maxWidth, collapsedWidth, storageKey, mobileQuery, mobileOpen, onMobileOpenChange, shortcut }}>
      <SidebarView {...view} />
    </SidebarProvider>
  );
}

function SidebarView({ label = 'Main', resizable = true, peekOnHover = true, peekDelay = 280, query = '', appearance = 'default', className, style, children, ...rest }: SidebarProps) {
  const s = useSidebar();
  const [peeking, setPeeking] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [snap, setSnap] = useState(false);
  const [tip, setTip] = useState<{ y: number; label: ReactNode; hint?: ReactNode } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const peekTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const returnFocus = useRef<HTMLElement | null>(null);

  const collapsedDesktop = s.collapsed && !s.isMobile;
  const rail = (collapsedDesktop && !peeking) || snap;
  const visualWidth = s.isMobile ? Math.max(s.width, 280) : rail ? s.collapsedWidth : s.width;

  useEffect(() => { if (!collapsedDesktop) setPeeking(false); }, [collapsedDesktop]);
  useEffect(() => () => clearTimeout(peekTimer.current), []);

  const onEnter = () => {
    if (!peekOnHover || !collapsedDesktop || resizing) return;
    clearTimeout(peekTimer.current);
    peekTimer.current = setTimeout(() => { setTip(null); setPeeking(true); }, peekDelay);
  };
  const onLeave = () => {
    clearTimeout(peekTimer.current);
    if (peeking) peekTimer.current = setTimeout(() => setPeeking(false), 180);
    setTip(null);
  };
  // Leaving the peek by keyboard closes it too.
  const onBlur = (e: ReactFocusEvent) => {
    if (peeking && !e.currentTarget.contains(e.relatedTarget as Node)) setPeeking(false);
  };

  /* Mobile drawer: focus in on open, Escape closes, focus returns. */
  useEffect(() => {
    if (!s.isMobile) return;
    if (s.mobileOpen) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      const first = panel.current?.querySelector<HTMLElement>('[data-sb-focus]');
      requestAnimationFrame(() => first?.focus());
    } else if (returnFocus.current) {
      returnFocus.current.focus?.();
      returnFocus.current = null;
    }
  }, [s.isMobile, s.mobileOpen]);
  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (s.isMobile && s.mobileOpen) { e.stopPropagation(); s.setMobileOpen(false); }
    else if (peeking) { setPeeking(false); }
  };

  /* Resize by drag, with snap-to-rail below the minimum. */
  const rtl = () => (root.current ? getComputedStyle(root.current).direction === 'rtl' : false);
  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const start = e.clientX;
    const startW = rail ? s.collapsedWidth : s.width;
    const dir = rtl() ? -1 : 1;
    const snapAt = s.minWidth - 48;
    setResizing(true);
    setTip(null);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    let last = startW;
    const move = (ev: PointerEvent) => {
      last = startW + (ev.clientX - start) * dir;
      const shouldSnap = last < snapAt;
      setSnap(shouldSnap);
      if (!shouldSnap) {
        if (s.collapsed) s.setCollapsed(false);
        setPeeking(false);
        s.setWidth(last);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setResizing(false);
      setSnap(false);
      if (last < snapAt) { s.setCollapsed(true); setPeeking(false); }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 48 : 16;
    const dir = rtl() ? -1 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const delta = (e.key === 'ArrowRight' ? step : -step) * dir;
      if (s.collapsed && delta > 0) { s.setCollapsed(false); return; }
      if (!s.collapsed && s.width + delta < s.minWidth) { s.setCollapsed(true); return; }
      s.setWidth(s.width + delta);
    } else if (e.key === 'Enter') { e.preventDefault(); s.toggle(); }
    else if (e.key === 'Home') { e.preventDefault(); s.setCollapsed(false); s.setWidth(s.minWidth); }
    else if (e.key === 'End') { e.preventDefault(); s.setCollapsed(false); s.setWidth(s.maxWidth); }
  };

  const showTip = useCallback((el: HTMLElement | null, l?: ReactNode, hint?: ReactNode) => {
    if (!el || !panel.current) { setTip(null); return; }
    const r = el.getBoundingClientRect();
    const p = panel.current.getBoundingClientRect();
    setTip({ y: r.top - p.top + r.height / 2, label: l, hint });
  }, []);
  const view = useMemo<ViewCtx>(() => ({ rail, query: query.trim().toLowerCase(), tip: showTip, peek: () => setPeeking(true) }), [rail, query, showTip]);

  const state = s.isMobile ? (s.mobileOpen ? 'open' : 'closed') : rail ? 'rail' : peeking ? 'peek' : 'open';

  return (
    <ViewContext.Provider value={view}>
      <aside
        {...rest}
        ref={root}
        className={['ill-sb', className].filter(Boolean).join(' ')}
        data-state={state}
        data-appearance={appearance}
        data-mobile={s.isMobile || undefined}
        data-resizing={resizing || undefined}
        data-snap={snap || undefined}
        style={{ ...style, '--sb-w': `${visualWidth}px`, '--sb-layout-w': `${s.isMobile ? 0 : collapsedDesktop ? s.collapsedWidth : s.width}px`, '--sb-rail-w': `${s.collapsedWidth}px` } as CSSProperties}
        onKeyDown={onKeyDown}
      >
        {s.isMobile && <div className="ill-sb-scrim" aria-hidden onClick={() => s.setMobileOpen(false)} />}
        <nav
          ref={panel}
          id={s.panelId}
          className="ill-sb-panel"
          aria-label={label}
          aria-hidden={s.isMobile && !s.mobileOpen ? true : undefined}
          inert={s.isMobile && !s.mobileOpen ? true : undefined}
          onPointerEnter={onEnter}
          onPointerLeave={onLeave}
          onBlur={onBlur}
        >
          {children}
          {resizable && !s.isMobile && (
            <div
              className="ill-sb-handle"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sidebar"
              aria-controls={s.panelId}
              aria-valuemin={s.collapsedWidth}
              aria-valuemax={s.maxWidth}
              aria-valuenow={collapsedDesktop ? s.collapsedWidth : s.width}
              tabIndex={0}
              onPointerDown={onHandleDown}
              onKeyDown={onHandleKey}
              onDoubleClick={() => { s.setCollapsed(false); s.setWidth(s.defaultWidth); }}
              onPointerEnter={(e) => { e.stopPropagation(); clearTimeout(peekTimer.current); }}
            />
          )}
          {tip && rail && (
            <div className="ill-sb-tip" role="presentation" aria-hidden style={{ '--sb-tip-y': `${tip.y}px` } as CSSProperties}>
              <span>{tip.label}</span>{tip.hint && <kbd>{tip.hint}</kbd>}
            </div>
          )}
        </nav>
      </aside>
    </ViewContext.Provider>
  );
}

/* ------------------------------------------------------------------ slots */

export function SidebarHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={['ill-sb-header', className].filter(Boolean).join(' ')} />;
}
export function SidebarFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={['ill-sb-footer', className].filter(Boolean).join(' ')} />;
}

/** Collapses or expands the sidebar (opens the drawer on mobile). Place it inside the sidebar or in a top bar. */
export function SidebarTrigger({ className, label, ...rest }: Omit<HTMLAttributes<HTMLButtonElement>, 'children'> & { label?: string }) {
  const s = useSidebar();
  const { tip, rail } = useContext(ViewContext);
  const expanded = s.isMobile ? s.mobileOpen : !s.collapsed;
  const name = label ?? (s.isMobile ? (s.mobileOpen ? 'Close sidebar' : 'Open sidebar') : s.collapsed ? 'Expand sidebar' : 'Collapse sidebar');
  return (
    <button
      type="button"
      {...rest}
      className={['ill-sb-trigger', className].filter(Boolean).join(' ')}
      aria-label={name}
      aria-expanded={expanded}
      aria-controls={s.panelId}
      data-expanded={expanded || undefined}
      onClick={(e) => { rest.onClick?.(e); tip(null); s.toggle(); }}
      onPointerEnter={(e) => rail && tip(e.currentTarget, name, s.shortcutLabel)}
      onPointerLeave={() => tip(null)}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path className="ill-sb-trigger-bar" d="M9 4v16" />
        <path className="ill-sb-trigger-chev" d="m14 10 2 2-2 2" />
      </svg>
    </button>
  );
}

/** Type-to-filter input. Controlled: pass the same value to <Sidebar query>. */
export function SidebarSearch({ value, onChange, placeholder = 'Filter', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const { rail, peek } = useContext(ViewContext);
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={['ill-sb-search', className].filter(Boolean).join(' ')} data-filled={value ? true : undefined}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden onClick={() => { if (rail) peek(); ref.current?.focus(); }}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
      <input
        ref={ref}
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        tabIndex={rail ? -1 : 0}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) { e.stopPropagation(); onChange(''); }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.currentTarget.closest('.ill-sb-panel')?.querySelector<HTMLElement>('.ill-sb-content [data-sb-focus]:not([data-hidden] *)')?.focus();
          }
        }}
      />
      {value && <button type="button" className="ill-sb-search-clear" aria-label="Clear filter" onClick={() => { onChange(''); ref.current?.focus(); }}>×</button>}
    </div>
  );
}

/* ------------------------------------------------------------------ content */

export interface SidebarContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Shown when a filter matches nothing. */
  emptyFilter?: ReactNode;
}

/** The scrolling area. Draws the sliding active indicator and the hover follower, and handles arrow-key navigation. */
export function SidebarContent({ className, children, emptyFilter = 'Nothing matches', ...rest }: SidebarContentProps) {
  const { query } = useContext(ViewContext);
  const scroller = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const active = useRef<HTMLSpanElement>(null);
  const hover = useRef<HTMLSpanElement>(null);
  const prevTop = useRef<number | null>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });

  const place = useCallback(() => {
    const el = inner.current?.querySelector<HTMLElement>('[data-sb-row][data-active]:not([data-hidden])');
    const ind = active.current;
    if (!ind || !inner.current) return;
    if (!el || el.offsetParent === null || el.closest('[data-sb-closed]')) { ind.dataset.show = ''; delete ind.dataset.show; return; }
    const top = el.offsetTop;
    const h = el.offsetHeight;
    // Stretch toward the target: the leading edge moves first, the trailing edge follows.
    const down = prevTop.current !== null && top > prevTop.current;
    ind.style.setProperty('--sb-ind-top', `${top}px`);
    ind.style.setProperty('--sb-ind-bottom', `${inner.current.offsetHeight - top - h}px`);
    ind.style.setProperty('--sb-lead', down ? '0s' : '0.06s');
    ind.style.setProperty('--sb-trail', down ? '0.06s' : '0s');
    if (prevTop.current === null) ind.dataset.instant = '';
    else delete ind.dataset.instant;
    ind.dataset.show = '';
    prevTop.current = top;
  }, []);

  useIsoLayoutEffect(place);
  useEffect(() => {
    if (!inner.current || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => place());
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, [place]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const top = el.scrollTop > 2;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setEdges((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }));
  };
  useEffect(onScroll, [children]);

  const onPointerOver = (e: ReactMouseEvent) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-sb-row]');
    const h = hover.current;
    if (!h || !inner.current) return;
    if (!row || row.hasAttribute('data-disabled')) { delete h.dataset.show; return; }
    h.style.setProperty('--sb-hov-top', `${row.offsetTop}px`);
    h.style.setProperty('--sb-hov-h', `${row.offsetHeight}px`);
    if (h.dataset.show === undefined) h.dataset.instant = ''; else delete h.dataset.instant;
    h.dataset.show = '';
  };
  const onPointerLeave = () => { if (hover.current) delete hover.current.dataset.show; };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = Array.from(inner.current?.querySelectorAll<HTMLElement>('[data-sb-focus]') ?? []).filter((x) => x.offsetParent !== null && !x.closest('[data-sb-closed]'));
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
    items[next]?.focus();
  };

  return (
    <div
      {...rest}
      ref={scroller}
      className={['ill-sb-content', className].filter(Boolean).join(' ')}
      data-edge-top={edges.top || undefined}
      data-edge-bottom={edges.bottom || undefined}
      data-filtering={query ? true : undefined}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
    >
      <div ref={inner} className="ill-sb-inner" onPointerOver={onPointerOver} onPointerLeave={onPointerLeave}>
        <span ref={hover} className="ill-sb-hover" aria-hidden />
        <span ref={active} className="ill-sb-active" aria-hidden />
        {children}
        <p className="ill-sb-empty" role="status">{query ? emptyFilter : null}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ section */

export interface SidebarSectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Appears on hover beside the title, e.g. a "New" button. */
  action?: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

export function SidebarSection({ title, action, collapsible = false, defaultOpen = true, className, children, ...rest }: SidebarSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const { query } = useContext(ViewContext);
  const id = useId();
  const isOpen = open || !!query;
  return (
    <section {...rest} className={['ill-sb-section', className].filter(Boolean).join(' ')} aria-labelledby={title ? `${id}-t` : undefined}>
      {title && (
        <div className="ill-sb-section-head">
          {collapsible ? (
            <button type="button" id={`${id}-t`} className="ill-sb-section-title" aria-expanded={isOpen} aria-controls={`${id}-b`} onClick={() => setOpen((o) => !o)}>
              {title}<Chevron />
            </button>
          ) : <h2 id={`${id}-t`} className="ill-sb-section-title">{title}</h2>}
          {action && <span className="ill-sb-section-action">{action}</span>}
        </div>
      )}
      <div id={`${id}-b`} className="ill-sb-collapse" data-sb-closed={!isOpen || undefined}>
        <ul className="ill-sb-list" role="list">{children}</ul>
      </div>
    </section>
  );
}

const Chevron = () => (
  <svg className="ill-sb-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
);

/* ------------------------------------------------------------------ item */

export type SidebarItemStatus = 'working' | 'attention' | 'error' | 'success';

export interface SidebarItemProps {
  label: string;
  icon?: ReactNode;
  href?: string;
  onPress?: () => void;
  active?: boolean;
  disabled?: boolean;
  /** A number animates when it changes and caps at 99+. */
  badge?: number | ReactNode;
  /** Live state, e.g. an agent run that is working or waiting on you. */
  status?: SidebarItemStatus;
  /** Announced with the label, e.g. "Waiting on Priya". */
  statusLabel?: string;
  /** Secondary line, shown when expanded. */
  description?: ReactNode;
  /** Shown on hover at the end of the row, e.g. a menu button. */
  trailing?: ReactNode;
  /** Keyboard hint shown in the tooltip. */
  shortcut?: string;
  /** Nested items make this a group. */
  children?: ReactNode;
  defaultOpen?: boolean;
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

function matchesDeep(node: ReactNode, q: string): boolean {
  let hit = false;
  const visit = (n: ReactNode) => {
    if (hit || n == null || typeof n === 'boolean') return;
    if (Array.isArray(n)) { n.forEach(visit); return; }
    if (typeof n === 'object' && 'props' in (n as object)) {
      const p = (n as { props: { label?: unknown; children?: ReactNode } }).props;
      if (typeof p.label === 'string' && p.label.toLowerCase().includes(q)) { hit = true; return; }
      visit(p.children);
    }
  };
  visit(node);
  return hit;
}

export function SidebarItem({
  label, icon, href, onPress, active = false, disabled = false, badge, status, statusLabel, description, trailing, shortcut, children, defaultOpen = false,
}: SidebarItemProps) {
  const { rail, query, tip, peek } = useContext(ViewContext);
  const hasChildren = !!children;
  const [open, setOpen] = useState(defaultOpen);
  const labelRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  const selfMatch = !query || label.toLowerCase().includes(query);
  const childMatch = hasChildren && !!query && matchesDeep(children, query);
  const hidden = !selfMatch && !childMatch;
  const isOpen = hasChildren && (open || childMatch);

  const badgeText = typeof badge === 'number' ? (badge > 99 ? '99+' : badge > 0 ? String(badge) : null) : badge;
  const a11yLabel = [label, typeof badge === 'number' && badge > 0 ? `${badge} new` : null, statusLabel].filter(Boolean).join(', ');

  const onClick = (e: ReactMouseEvent) => {
    if (disabled) { e.preventDefault(); return; }
    if (hasChildren) {
      if (rail) { peek(); setOpen(true); return; }
      setOpen((o) => !o);
      if (!onPress && !href) return;
    }
    onPress?.();
  };
  const showTip = (el: HTMLElement) => {
    const truncated = labelRef.current ? labelRef.current.scrollWidth > labelRef.current.clientWidth + 1 : false;
    if (rail || truncated) tip(el, statusLabel ? <>{label}<span className="ill-sb-tip-sub">{statusLabel}</span></> : label, shortcut);
  };

  const common = {
    className: 'ill-sb-item',
    'data-sb-focus': '',
    'aria-label': rail || statusLabel || typeof badge === 'number' ? a11yLabel : undefined,
    'aria-current': active ? ('page' as const) : undefined,
    'aria-disabled': disabled || undefined,
    'aria-expanded': hasChildren ? isOpen : undefined,
    'aria-controls': hasChildren ? `${id}-c` : undefined,
    onClick,
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => showTip(e.currentTarget),
    onPointerLeave: () => tip(null),
    onFocus: (e: ReactFocusEvent<HTMLElement>) => { if (e.currentTarget.matches(':focus-visible')) showTip(e.currentTarget); },
    onBlur: () => tip(null),
  };
  const inner = (
    <>
      <span className="ill-sb-icon">
        {icon}
        {status && <span className="ill-sb-status" data-status={status} aria-hidden />}
        {badgeText && rail && <span className="ill-sb-badge-mini" key={String(badgeText)} aria-hidden>{badgeText}</span>}
      </span>
      <span className="ill-sb-text">
        <span ref={labelRef} className="ill-sb-label"><Highlight text={label} q={query} /></span>
        {description && <span className="ill-sb-desc">{description}</span>}
      </span>
      {badgeText && <span className="ill-sb-badge" key={String(badgeText)} aria-hidden>{badgeText}</span>}
      {hasChildren && <Chevron />}
    </>
  );

  return (
    <li
      className="ill-sb-li"
      data-sb-row=""
      data-active={active || undefined}
      data-disabled={disabled || undefined}
      data-hidden={hidden || undefined}
      data-open={isOpen || undefined}
      data-has-desc={description ? true : undefined}
      hidden={hidden}
    >
      <div className="ill-sb-row">
        {href && !disabled ? <a href={href} {...common}>{inner}</a> : <button type="button" {...common}>{inner}</button>}
        {trailing && !rail && <span className="ill-sb-trailing">{trailing}</span>}
      </div>
      {hasChildren && (
        <div id={`${id}-c`} className="ill-sb-collapse" data-sb-closed={!isOpen || rail || undefined}>
          <ul className="ill-sb-list ill-sb-nested" role="list">{children}</ul>
        </div>
      )}
    </li>
  );
}

/** Placeholder rows while items load. */
export function SidebarSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="ill-sb-skeleton" aria-hidden style={{ '--sb-sk': `${62 + ((i * 23) % 30)}%`, animationDelay: `${i * 0.08}s` } as CSSProperties}>
          <span /><span />
        </li>
      ))}
      <li className="ill-sb-sr">Loading</li>
    </>
  );
}

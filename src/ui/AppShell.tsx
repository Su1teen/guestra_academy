import { LangSwitch } from "@/i18n/LangSwitch";
import { CoachLauncher, COACH_OPEN } from "@/features/guide/CoachLauncher";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import * as DM from "@radix-ui/react-dropdown-menu";
import { Check, ChatsCircle, Monitor, Moon, Search, Sun, X } from "@/ui/icons";
import { useApp, storageIsPersistent } from "@/store/store";
import { staff } from "@/data/org";
import type { DemoRole } from "@/domain/types";
import { talentBadge } from "@/engine/talent";
import { NAV, ROLE_HOME, ROLE_LABEL, isNavActive, type NavItem } from "./nav";
import { cx } from "./primitives";
import { Drawer } from "./dialog";
import { Orb } from "./Orb";
import { WaterOrb } from "./WaterOrb";
import { MASK_COLORS, setMask, setTheme, useAppearance, type ThemePref } from "./theme";
import { InboxButton } from "@/features/rhythm/Inbox";

/* Shell — docs/redesign/DESIGN-SYSTEM.md §12: sidebar on desktop, glass tab capsule + round search on the phone. */

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="group flex shrink-0 items-center gap-2.5 rounded-full" aria-label="Guestra — на главную">
      <Orb size={compact ? 26 : 28} />
      <span className="font-display text-[19px] font-bold leading-none tracking-[-0.03em] text-ink">guestra</span>
    </Link>
  );
}

function useAccount() {
  const s = useApp();
  const role = s.role;
  const persona = staff.find((p) => p.role === role)!;
  const displayName = role === "learner" ? s.profile.fullName : persona.name;
  return { role, displayName, firstName: displayName.split(/\s+/)[0], city: s.profile.city };
}

/* ---------- search palette (⌘K) ---------- */
function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => ref.current?.focus(), 30);
    else setQ("");
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] bg-overlay/60 px-4 pt-[12vh] anim-pop-in" onMouseDown={onClose}>
      <form
        role="search"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`/search?q=${encodeURIComponent(q.trim())}`);
          onClose();
        }}
        className="glass mx-auto flex max-w-[560px] items-center gap-3 rounded-full px-5"
      >
        <Search className="size-5 shrink-0 text-ink-subtle" aria-hidden />
        <input
          ref={ref}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          type="search"
          autoComplete="off"
          placeholder="Вакансии, курсы, стандарты…"
          aria-label="Поиск"
          className="h-14 min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-subtle focus-visible:outline-none"
        />
        <button type="button" onClick={onClose} aria-label="Закрыть поиск" className="grid size-8 place-items-center rounded-full text-ink-subtle hover:bg-surface-muted hover:text-ink">
          <X className="size-4" />
        </button>
      </form>
    </div>
  );
}

/* ---------- appearance controls (theme + mask colour) ---------- */
export function AppearanceControls({ showMask = true }: { showMask?: boolean }) {
  const a = useAppearance();
  const opts: { v: ThemePref; label: string; icon: typeof Sun }[] = [
    { v: "auto", label: "Авто", icon: Monitor },
    { v: "light", label: "Светлая", icon: Sun },
    { v: "dark", label: "Тёмная", icon: Moon },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Тема" className="grid grid-cols-3 gap-1 rounded-full bg-surface-muted p-1">
        {opts.map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={a.theme === o.v}
            onClick={() => setTheme(o.v)}
            className={cx(
              "inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-semibold transition-colors",
              a.theme === o.v ? "bg-surface text-ink shadow-card" : "text-ink-muted hover:text-ink",
            )}
          >
            <o.icon className="size-3.5" aria-hidden weight={a.theme === o.v ? "fill" : "regular"} />
            {o.label}
          </button>
        ))}
      </div>
      {showMask && (
        <div role="radiogroup" aria-label="Цвет маски" className="flex items-center justify-between gap-1 px-1">
          {MASK_COLORS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={a.mask === m.id}
              aria-label={m.label}
              title={m.label}
              onClick={() => setMask(m.id)}
              className={cx("size-7 rounded-full transition-shadow", a.mask === m.id && "shadow-[0_0_0_2px_var(--color-surface),0_0_0_4px_var(--color-ink)]")}
              style={{ background: m.hex }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- account menu (sidebar bottom / phone top) ---------- */
function AccountMenu({ variant }: { variant: "sidebar" | "phone" }) {
  const { role, displayName, firstName, city } = useAccount();
  const setRole = useApp((x) => x.setRole);
  const navigate = useNavigate();
  const chooseRole = (r: DemoRole) => {
    setRole(r);
    navigate(ROLE_HOME[r]);
  };
  const item = "flex cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-[13.5px] outline-none data-[highlighted]:bg-surface-muted";
  return (
    <DM.Root>
      <DM.Trigger
        aria-label={`Аккаунт: ${displayName} (${ROLE_LABEL[role].short})`}
        className={cx(
          "flex items-center gap-3 rounded-[16px] text-left transition-colors",
          variant === "sidebar" ? "w-full p-2.5 hover:bg-sidebar-hover" : "rounded-full p-0.5",
        )}
      >
        <Orb size={variant === "sidebar" ? 38 : 34} />
        {variant === "sidebar" && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold text-ink">{firstName}</span>
            <span className="block truncate text-[12.5px] text-ink-subtle">{role === "learner" ? city : ROLE_LABEL[role].short}</span>
          </span>
        )}
      </DM.Trigger>
      <DM.Portal>
        <DM.Content
          side={variant === "sidebar" ? "top" : "bottom"}
          align={variant === "sidebar" ? "start" : "end"}
          sideOffset={8}
          className="z-50 w-[300px] rounded-[22px] border border-line bg-surface p-2 shadow-pop anim-pop-in"
        >
          <div className="px-3 pb-3 pt-2">
            <p className="truncate text-[15px] font-bold text-ink">{displayName}</p>
            <p className="truncate text-[12.5px] text-ink-subtle">{ROLE_LABEL[role].long}</p>
          </div>
          <div className="px-1 pb-2">
            <AppearanceControls showMask={role === "learner"} />
          </div>
          <DM.Separator className="my-1.5 h-px bg-line" />
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => (
            <DM.Item key={r} onSelect={() => chooseRole(r)} className={item}>
              <span className={cx(r === role ? "font-semibold text-ink" : "font-medium text-ink-muted")}>{ROLE_LABEL[r].long}</span>
              {r === role && <Check className="size-4 text-ink" aria-hidden />}
            </DM.Item>
          ))}
          <DM.Separator className="my-1.5 h-px bg-line" />
          <DM.Item onSelect={() => navigate("/settings")} className={item}>
            <span className="font-medium text-ink">Настройки</span>
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

function NavRow({ item, pathname, badge, small }: { item: NavItem; pathname: string; badge: number; small?: boolean }) {
  const active = isNavActive(item, pathname);
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex items-center gap-3 rounded-[12px] px-3 transition-colors",
        small ? "h-9 text-[13.5px]" : "h-10 text-[14.5px]",
        active ? "bg-sidebar-active font-semibold text-sidebar-text-strong" : "font-medium text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-text-strong",
      )}
    >
      {item.water ? (
        <WaterOrb size={small ? 20 : 24} interactive={false} className="-m-0.5" />
      ) : item.orb ? (
        <Orb size={20} className={cx(active && "ring-2 ring-ink")} />
      ) : (
        <Icon className={small ? "size-[18px]" : "size-5"} weight={active ? "fill" : "regular"} aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge && badge > 0 && (
        <span className="grid min-w-[20px] place-items-center rounded-full bg-accent px-1.5 text-[11.5px] font-bold leading-5 text-accent-ink" aria-label={`новых: ${badge}`}>
          {badge}
        </span>
      )}
    </NavLink>
  );
}

function Sidebar({ onSearch }: { onSearch: () => void }) {
  const role = useApp((s) => s.role);
  const badge = useApp(talentBadge);
  const { pathname } = useLocation();
  const nav = NAV[role];
  const hasSearchItem = nav.primary.some((i) => i.search);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-line bg-sidebar px-3 pb-3 pt-5 print:hidden lg:flex">
      <div className="flex items-center justify-between pl-1 pb-5">
        <Logo />
        <div className="flex items-center">
          <LangSwitch />
          <InboxButton />
        </div>
      </div>
      <nav aria-label="Основная навигация" className="flex flex-col gap-0.5">
        {!hasSearchItem && (
          <button type="button" onClick={onSearch} className="mb-1 flex h-10 items-center gap-3 rounded-[12px] px-3 text-[14.5px] font-medium text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-text-strong">
            <Search className="size-5" aria-hidden />
            <span className="flex-1 text-left">Поиск</span>
            <kbd className="text-[11px] font-semibold text-ink-subtle">⌘K</kbd>
          </button>
        )}
        {nav.primary.map((item) => (
          <NavRow key={item.to} item={item} pathname={pathname} badge={badge} />
        ))}
      </nav>
      <nav aria-label="Ещё" className="mt-6 flex flex-col gap-0.5 border-t border-line pt-4">
        {nav.secondary.map((item) => (
          <NavRow key={item.to} item={item} pathname={pathname} badge={badge} small />
        ))}
      </nav>
      <div className="mt-auto">
        <AccountMenu variant="sidebar" />
      </div>
    </aside>
  );
}

function PhoneTopBar({ onMenu }: { onMenu: () => void }) {
  const role = useApp((s) => s.role);
  const badge = useApp(talentBadge);
  const { pathname } = useLocation();
  const searchItem = NAV[role].primary.find((i) => i.search);
  const hasWater = NAV[role].primary.some((i) => i.water);
  return (
    <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between bg-canvas/80 px-4 backdrop-blur-xl print:hidden lg:hidden">
      <Logo compact />
      <div className="flex items-center gap-0.5 sm:gap-1.5">
        <LangSwitch compact />
        <InboxButton />
        {role === "learner" && <Link to="/talent/chat" aria-label={badge ? "Чаты, новых: " + badge : "Чаты"} aria-current={pathname.startsWith("/talent/chat") ? "page" : undefined} className="relative grid size-9 place-items-center rounded-full text-ink-muted hover:bg-surface-muted">
          <ChatsCircle className="size-[21px]" aria-hidden />
          {badge > 0 && <span className="absolute right-1 top-1 size-2.5 rounded-full bg-accent ring-2 ring-canvas" aria-hidden />}
        </Link>}
        {hasWater && searchItem && (
          <Link
            to={searchItem.to}
            aria-label="Поиск"
            aria-current={isNavActive(searchItem, pathname) ? "page" : undefined}
            className={cx("grid size-9 place-items-center rounded-full", isNavActive(searchItem, pathname) ? "bg-ink/[0.07] text-ink" : "text-ink-muted")}
          >
            <Search className="size-[21px]" aria-hidden />
          </Link>
        )}
        <button type="button" onClick={onMenu} aria-label="Меню и оформление" className="rounded-full p-0.5">
          <Orb size={32} />
        </button>
      </div>
    </header>
  );
}

function TabCapsule({ onSearch }: { onSearch: () => void }) {
  const role = useApp((s) => s.role);
  const badge = useApp(talentBadge);
  const { pathname } = useLocation();
  const nav = NAV[role].primary;
  const items = nav.filter((i) => i.mobile).slice(0, 4);
  const searchItem = nav.find((i) => i.search);
  const searchActive = searchItem ? isNavActive(searchItem, pathname) : pathname.startsWith("/search");
  const water = nav.find((i) => i.water);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-end gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] print:hidden lg:hidden">
      <nav aria-label="Мобильная навигация" className="glass pointer-events-auto flex h-[62px] min-w-0 flex-1 items-center justify-around rounded-full px-1.5">
        {items.map((item) => {
          const active = isNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative flex h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-semibold transition-colors",
                active ? "bg-ink/[0.07] text-ink" : "text-ink-subtle",
              )}
            >
              {item.orb ? (
                <Orb size={22} className={cx(active && "ring-2 ring-ink")} />
              ) : (
                <Icon className="size-[22px]" weight={active ? "fill" : "regular"} aria-hidden />
              )}
              <span className="max-w-full truncate px-1">{item.label}</span>
              {item.badge && badge > 0 && <span className="absolute right-[22%] top-1.5 size-2.5 rounded-full bg-accent ring-2 ring-surface" aria-label={`новых: ${badge}`} />}
            </NavLink>
          );
        })}
      </nav>
      {water ? (
        // one tap on the orb opens the quick chat over the page; on the Coach pages the orb is just the page itself
        pathname.startsWith("/guide") ? (
          <Link
            to={water.to}
            aria-label={water.label}
            aria-current="page"
            className="glass pointer-events-auto mb-[3px] grid size-[56px] shrink-0 place-items-center rounded-full transition-transform active:scale-95"
          >
            <WaterOrb size={50} interactive={false} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(COACH_OPEN))}
            aria-label="Coach: открыть чат"
            className="glass pointer-events-auto mb-[3px] grid size-[56px] shrink-0 place-items-center rounded-full transition-transform active:scale-95"
          >
            <WaterOrb size={50} interactive={false} />
          </button>
        )
      ) : searchItem ? (
        <Link
          to={searchItem.to}
          aria-label="Поиск"
          aria-current={searchActive ? "page" : undefined}
          className={cx("glass pointer-events-auto mb-[5px] grid size-[52px] shrink-0 place-items-center rounded-full", searchActive ? "text-ink" : "text-ink-muted")}
        >
          <Search className="size-[22px]" weight={searchActive ? "bold" : "regular"} aria-hidden />
        </Link>
      ) : (
        <button type="button" onClick={onSearch} aria-label="Поиск" className="glass pointer-events-auto mb-[5px] grid size-[52px] shrink-0 place-items-center rounded-full text-ink-muted">
          <Search className="size-[22px]" aria-hidden />
        </button>
      )}
    </div>
  );
}

function MenuSheet({ open, onOpenChange, onSearch }: { open: boolean; onOpenChange: (o: boolean) => void; onSearch: () => void }) {
  const role = useApp((s) => s.role);
  const setRole = useApp((x) => x.setRole);
  const navigate = useNavigate();
  const { displayName } = useAccount();
  const hidden = [...NAV[role].primary.filter((i) => !i.mobile && !i.search), ...NAV[role].secondary];
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Меню" side="bottom">
      <div className="px-4 pb-6 pt-3">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
        <div className="mb-4 flex items-center gap-3">
          <Orb size={44} />
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold text-ink">{displayName}</p>
            <p className="text-[13px] text-ink-subtle">{ROLE_LABEL[role].long}</p>
          </div>
        </div>
        <AppearanceControls showMask={role === "learner"} />
        <button
          type="button"
          onClick={() => {
            onOpenChange(false);
            onSearch();
          }}
          className="mt-4 flex h-11 w-full items-center gap-3 rounded-full bg-surface-muted px-4 text-[14.5px] text-ink-subtle"
        >
          <Search className="size-4" aria-hidden />
          Вакансии, курсы, стандарты…
        </button>
        <ul className="mt-3 flex flex-col">
          {hidden.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink to={item.to} className="flex items-center gap-3 rounded-[14px] px-3 py-3 text-[15px] font-medium text-ink hover:bg-surface-muted">
                  <Icon className="size-5 text-ink-muted" aria-hidden />
                  {item.label}
                </NavLink>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-4">
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r);
                navigate(ROLE_HOME[r]);
                onOpenChange(false);
              }}
              aria-pressed={r === role}
              className={cx("h-9 rounded-full px-4 text-[13px] font-semibold", r === role ? "bg-brand-900 text-on-brand" : "bg-surface-muted text-ink-muted")}
            >
              {ROLE_LABEL[r].short}
            </button>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenu(false);
    setSearch(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
      if (e.key === "Escape") setSearch(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only z-[60] rounded-full bg-surface px-4 py-2 font-semibold shadow-pop focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        К основному содержимому
      </a>
      <Sidebar onSearch={() => setSearch(true)} />
      <div className="lg:pl-[240px]">
        <PhoneTopBar onMenu={() => setMenu(true)} />
        {!storageIsPersistent && (
          <div role="status" className="bg-warning-soft px-4 py-2 text-center text-[13px] font-semibold text-warning">
            Хранилище браузера недоступно: прогресс сохраняется только до перезагрузки страницы.
          </div>
        )}
        <main id="main" className="mx-auto max-w-[1320px] px-4 pb-32 pt-3 md:px-6 lg:px-9 lg:pb-14 lg:pt-8">
          {children}
        </main>
      </div>
      <TabCapsule onSearch={() => setSearch(true)} />
      <CoachLauncher />
      <MenuSheet open={menu} onOpenChange={setMenu} onSearch={() => setSearch(true)} />
      <SearchPalette open={search} onClose={() => setSearch(false)} />
    </div>
  );
}

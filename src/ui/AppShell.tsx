import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import * as DM from "@radix-ui/react-dropdown-menu";
import { Check, ChevronsUpDown, Menu, MoreHorizontal, Search, X } from "lucide-react";
import { useApp, storageIsPersistent } from "@/store/store";
import { staff, organization } from "@/data/org";
import type { DemoRole } from "@/domain/types";
import { NAV, ROLE_HOME, ROLE_LABEL, type NavItem } from "./nav";
import { cx } from "./primitives";
import { Drawer } from "./dialog";

export function Logo({ inverted }: { inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" fill={inverted ? "var(--color-surface-muted)" : "var(--color-sidebar)"} />
        <path d="M21.5 11.2A7 7 0 1 0 23 16h-6.5" fill="none" stroke={inverted ? "var(--color-sidebar)" : "var(--color-surface-muted)"} strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <span className="leading-none">
        <span className={cx("block text-[15px] font-bold tracking-tight", inverted ? "text-sidebar-text-strong" : "text-ink")}>Guestra</span>
        <span className={cx("mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.14em]", inverted ? "text-brass" : "text-brand-600")}>Academy</span>
      </span>
    </span>
  );
}

function SideLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          "group flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors duration-150",
          isActive ? "bg-sidebar-active text-sidebar-text-strong" : "text-sidebar-text hover:bg-sidebar-hover hover:text-sidebar-text-strong",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cx("size-[18px] shrink-0", isActive ? "text-brass" : "text-sidebar-text/80")} aria-hidden />
          <span className="min-w-0">
            <span className="block font-semibold leading-tight">{item.label}</span>
            {item.caption && <span className="block truncate text-[12px] leading-tight text-sidebar-text/70">{item.caption}</span>}
          </span>
        </>
      )}
    </NavLink>
  );
}

function RoleSwitcher({ compact }: { compact?: boolean }) {
  const role = useApp((s) => s.role);
  const setRole = useApp((s) => s.setRole);
  const navigate = useNavigate();
  const persona = staff.find((p) => p.role === role)!;
  const choose = (r: DemoRole) => {
    setRole(r);
    navigate(ROLE_HOME[r]);
  };
  return (
    <DM.Root>
      <DM.Trigger
        className={cx(
          "flex w-full items-center gap-3 rounded-lg text-left transition-colors",
          compact ? "p-1.5 hover:bg-surface-muted" : "p-2.5 hover:bg-sidebar-hover",
        )}
        aria-label={`Демо-роль: ${ROLE_LABEL[role].long}. Сменить роль`}
      >
        <span
          className={cx(
            "grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold",
            compact ? "bg-brand-900 text-white" : "bg-brand-100 text-brand-900",
          )}
          aria-hidden
        >
          {persona.name
            .split(" ")
            .map((x) => x[0])
            .join("")}
        </span>
        {!compact && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold text-sidebar-text-strong">{persona.name}</span>
            <span className="block truncate text-[12px] text-sidebar-text/75">{ROLE_LABEL[role].long}</span>
          </span>
        )}
        {!compact && <ChevronsUpDown className="size-4 shrink-0 text-sidebar-text/70" aria-hidden />}
      </DM.Trigger>
      <DM.Portal>
        <DM.Content
          side={compact ? "bottom" : "top"}
          align={compact ? "end" : "start"}
          sideOffset={8}
          className="z-50 w-[300px] rounded-xl border border-line bg-surface p-1.5 shadow-pop data-[state=open]:animate-in"
        >
          <DM.Label className="px-3 pb-1 pt-2 text-[12px] font-semibold text-ink-subtle">
            Демонстрационное представление — не авторизация
          </DM.Label>
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => {
            const p = staff.find((x) => x.role === r)!;
            return (
              <DM.Item
                key={r}
                onSelect={() => choose(r)}
                className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 outline-none data-[highlighted]:bg-surface-muted"
              >
                <span className="mt-0.5 size-4 shrink-0 text-brand-600">{r === role && <Check className="size-4" aria-hidden />}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">{ROLE_LABEL[r].long}</span>
                  <span className="block text-[12.5px] text-ink-muted">
                    {p.name} · {ROLE_LABEL[r].hint}
                  </span>
                </span>
              </DM.Item>
            );
          })}
          <DM.Separator className="my-1 h-px bg-line" />
          <DM.Item
            onSelect={() => navigate("/settings")}
            className="cursor-pointer rounded-lg px-3 py-2 text-[13.5px] font-semibold text-ink-muted outline-none data-[highlighted]:bg-surface-muted data-[highlighted]:text-ink"
          >
            Настройки и сброс демо
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const role = useApp((s) => s.role);
  const nav = NAV[role];
  return (
    <div className="flex h-full flex-col bg-sidebar px-3 pb-3 pt-5">
      <div className="px-2.5 pb-6">
        <Logo inverted />
      </div>
      <nav aria-label="Основная навигация" className="flex flex-col gap-0.5">
        {nav.primary.map((item) => (
          <SideLink key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="mt-6 border-t border-white/10 pt-4">
        <nav aria-label="Дополнительно" className="flex flex-col gap-0.5">
          {nav.secondary.map((item) => (
            <SideLink key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </nav>
      </div>
      <div className="mt-auto pt-4">
        <div className="mb-2 px-3 text-[12px] leading-snug text-sidebar-text/70">
          {organization.name}
          <span className="block text-sidebar-text/50">Учебная среда · данные вымышлены</span>
        </div>
        <RoleSwitcher />
      </div>
    </div>
  );
}

function GlobalSearch({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className={cx("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/learning?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
      <input
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        autoComplete="off"
        placeholder="Поиск по урокам и статьям…"
        aria-label="Поиск по каталогу"
        className="h-10 w-full rounded-[9px] border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle hover:border-line-strong focus:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-600"
      />
    </form>
  );
}

function BottomNav({ onMore }: { onMore: () => void }) {
  const role = useApp((s) => s.role);
  const items = NAV[role].primary.filter((i) => i.mobile).slice(0, 4);
  return (
    <nav aria-label="Основная навигация" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx("flex h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-semibold", isActive ? "text-brand-900" : "text-ink-subtle")
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cx("size-5", isActive && "text-brand-600")} aria-hidden />
                    <span className="max-w-full truncate px-1">{item.label === "Skills Passport" ? "Skills" : item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
        <li>
          <button onClick={onMore} className="flex h-[58px] w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-ink-subtle">
            <MoreHorizontal className="size-5" aria-hidden />
            Ещё
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);
  const role = useApp((s) => s.role);
  const location = useLocation();
  useEffect(() => {
    setDrawer(false);
    setMore(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const allMobileHidden = [...NAV[role].primary.filter((i) => !i.mobile), ...NAV[role].secondary];

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-[60] rounded-md bg-surface px-3 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        К основному содержимому
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] lg:block">
        <SidebarContent />
      </aside>

      <div className="lg:pl-[240px]">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-line bg-canvas/92 backdrop-blur">
          <div className="mx-auto flex h-[60px] max-w-[1280px] items-center gap-3 px-4 md:px-6 lg:px-8">
            <button
              onClick={() => setDrawer(true)}
              className="-ml-1 hidden rounded-md p-2 text-ink-muted hover:bg-surface-muted md:block lg:hidden"
              aria-label="Открыть меню"
            >
              <Menu className="size-5" />
            </button>
            <span className="lg:hidden">
              <Logo />
            </span>
            <GlobalSearch className="ml-auto hidden w-full max-w-[360px] sm:block lg:ml-0" />
            <span className="ml-auto hidden items-center gap-2 text-[12.5px] font-semibold text-ink-subtle xl:flex">
              <span className="size-1.5 rounded-full bg-brass" aria-hidden />
              Учебная среда
            </span>
            <span className="ml-auto sm:ml-0 lg:hidden">
              <RoleSwitcher compact />
            </span>
          </div>
          {!storageIsPersistent && (
            <div role="status" className="border-t border-warning/30 bg-warning-soft px-4 py-2 text-center text-[13px] font-semibold text-warning">
              Хранилище браузера недоступно: прогресс сохраняется только до перезагрузки страницы.
            </div>
          )}
        </header>

        <main id="main" className="mx-auto max-w-[1280px] px-4 pb-28 pt-6 md:px-6 md:pb-16 md:pt-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Tablet drawer */}
      <Drawer open={drawer} onOpenChange={setDrawer} title="Меню">
        <div className="relative h-full">
          <button onClick={() => setDrawer(false)} className="absolute right-3 top-5 z-10 rounded-md p-1.5 text-sidebar-text hover:bg-sidebar-hover" aria-label="Закрыть меню">
            <X className="size-5" />
          </button>
          <SidebarContent onNavigate={() => setDrawer(false)} />
        </div>
      </Drawer>

      {/* Mobile */}
      <BottomNav onMore={() => setMore(true)} />
      <Drawer open={more} onOpenChange={setMore} title="Ещё" side="bottom">
        <div className="px-4 pb-6 pt-3">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
          <GlobalSearch className="mb-4" />
          <ul className="flex flex-col">
            {allMobileHidden.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} className="flex items-center gap-3 rounded-lg px-2 py-3 text-[15px] font-semibold text-ink hover:bg-surface-muted">
                    <Icon className="size-5 text-brand-600" aria-hidden />
                    <span>
                      {item.label}
                      {item.caption && <span className="block text-[12.5px] font-medium text-ink-muted">{item.caption}</span>}
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-ink-subtle">{organization.name} · учебная среда, данные вымышлены</p>
        </div>
      </Drawer>
    </div>
  );
}

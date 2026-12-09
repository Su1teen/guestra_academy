import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import * as DM from "@radix-ui/react-dropdown-menu";
import { Award, Check, ChevronsUpDown, Menu, MoreHorizontal, Search, X } from "lucide-react";
import { useApp, storageIsPersistent } from "@/store/store";
import { LEARNER_ID, organization, staff } from "@/data/org";
import { ratingSummary } from "@/engine/rating";
import type { DemoRole } from "@/domain/types";
import { NAV, ROLE_HOME, ROLE_LABEL, type NavItem } from "./nav";
import { cx } from "./primitives";
import { Drawer } from "./dialog";

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-brand-900">
      <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-gradient-to-br from-brand-900 to-emerald-500 shadow-[0_3px_10px_-2px_rgb(0_86_210_/_0.35)] transition-transform duration-200 group-hover:scale-[1.03]">
        <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
          <path d="M22 11a7.5 7.5 0 1 0 1.5 5H16.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block text-[16px] font-extrabold tracking-tight text-ink">Guestra</span>
        <span className="mt-0.5 block text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-600">Academy</span>
      </span>
    </Link>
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
          "group relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[14px] transition-all duration-150",
          isActive
            ? "bg-brand-50 text-brand-900 shadow-[inset_0_0_0_1px_rgb(0_86_210_/_0.12)]"
            : "text-sidebar-text hover:bg-sidebar-hover hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cx("size-[18px] shrink-0 transition-colors", isActive ? "text-brand-900" : "text-ink-subtle group-hover:text-ink")} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className={cx("block leading-tight", isActive ? "font-bold" : "font-semibold")}>{item.label}</span>
            {item.caption && <span className={cx("block truncate text-[11.5px] leading-tight mt-0.5", isActive ? "text-brand-700/80" : "text-ink-subtle")}>{item.caption}</span>}
          </span>
        </>
      )}
    </NavLink>
  );
}

function RoleSwitcher({ compact }: { compact?: boolean }) {
  const role = useApp((s) => s.role);
  const profileName = useApp((s) => s.profile.fullName);
  const setRole = useApp((s) => s.setRole);
  const navigate = useNavigate();
  const persona = staff.find((p) => p.role === role)!;
  const displayName = role === "learner" ? profileName : persona.name;
  const initials = displayName
    .split(/\s+/)
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const choose = (r: DemoRole) => {
    setRole(r);
    navigate(ROLE_HOME[r]);
  };
  return (
    <DM.Root>
      <DM.Trigger
        className={cx(
          "flex w-full items-center gap-3 rounded-[12px] text-left transition-colors",
          compact ? "p-1 hover:bg-surface-muted" : "border border-line bg-surface-sunken/70 p-2.5 hover:border-line-strong hover:bg-surface-muted",
        )}
        aria-label={`Демо-роль: ${ROLE_LABEL[role].long}. Сменить роль`}
      >
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-900 to-emerald-500 text-[12.5px] font-bold text-white shadow-sm"
          aria-hidden
        >
          {initials}
        </span>
        {!compact && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-bold text-ink">{displayName}</span>
            <span className="block truncate text-[12px] text-ink-muted">{ROLE_LABEL[role].short}</span>
          </span>
        )}
        {!compact && <ChevronsUpDown className="size-4 shrink-0 text-ink-subtle" aria-hidden />}
      </DM.Trigger>
      <DM.Portal>
        <DM.Content
          side={compact ? "bottom" : "top"}
          align={compact ? "end" : "start"}
          sideOffset={8}
          className="z-50 w-[308px] rounded-[16px] border border-line bg-surface p-1.5 shadow-pop data-[state=open]:animate-in"
        >
          <DM.Label className="px-3 pb-1 pt-2 text-[11.5px] font-semibold text-ink-subtle">
            Переключение роли (демо-режим)
          </DM.Label>
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => {
            const p = staff.find((x) => x.role === r)!;
            const n = r === "learner" ? profileName : p.name;
            return (
              <DM.Item
                key={r}
                onSelect={() => choose(r)}
                className="flex cursor-pointer items-start gap-3 rounded-[10px] px-3 py-2.5 outline-none data-[highlighted]:bg-surface-muted"
              >
                <span className="mt-0.5 size-4 shrink-0 text-brand-900">{r === role && <Check className="size-4" aria-hidden />}</span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-ink">{ROLE_LABEL[r].long}</span>
                  <span className="block text-[12.5px] text-ink-muted">
                    {n} · {ROLE_LABEL[r].hint}
                  </span>
                </span>
              </DM.Item>
            );
          })}
          <DM.Separator className="my-1.5 h-px bg-line" />
          <DM.Item
            onSelect={() => navigate("/settings")}
            className="cursor-pointer rounded-[10px] px-3 py-2 text-[13.5px] font-semibold text-ink-muted outline-none data-[highlighted]:bg-surface-muted data-[highlighted]:text-ink"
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
    <div className="flex h-full flex-col border-r border-line bg-sidebar px-3.5 pb-4 pt-5">
      <div className="px-2 pb-6">
        <Logo />
      </div>
      <nav aria-label="Основная навигация" className="flex flex-col gap-1">
        {nav.primary.map((item) => (
          <SideLink key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="mt-6 border-t border-line pt-4">
        <nav aria-label="Дополнительно" className="flex flex-col gap-1">
          {nav.secondary.map((item) => (
            <SideLink key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </nav>
      </div>
      <div className="mt-auto pt-4">
        <RoleSwitcher />
        <p className="mt-2.5 px-2 text-[11.5px] text-ink-subtle">{organization.name}</p>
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
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
      <input
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        autoComplete="off"
        placeholder="Найти курс, навык или симуляцию…"
        aria-label="Поиск по каталогу"
        className="h-10 w-full rounded-full border border-line bg-surface-sunken pl-10 pr-4 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-line-strong focus:border-brand-900 focus:bg-surface focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-900"
      />
    </form>
  );
}

function TopRatingPill() {
  const s = useApp();
  if (s.role !== "learner") return null;
  const rt = ratingSummary(s, LEARNER_ID);
  return (
    <Link
      to="/skills"
      className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/80 px-3 py-1.5 text-[12.5px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100/70 sm:inline-flex"
      title="Рейтинг Guestra и профиль компетенций"
    >
      <Award className="size-3.5 text-emerald-600" aria-hidden />
      <span className="tabular">{rt.score}</span>
      <span className="font-medium text-emerald-700/75">· {rt.level}</span>
    </Link>
  );
}

function BottomNav({ onMore }: { onMore: () => void }) {
  const role = useApp((s) => s.role);
  const items = NAV[role].primary.filter((i) => i.mobile).slice(0, 4);
  return (
    <nav aria-label="Основная навигация" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx("flex h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors", isActive ? "text-brand-900" : "text-ink-subtle")
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cx("size-5", isActive && "text-brand-900")} aria-hidden />
                    <span className="max-w-full truncate px-1">{item.label === "Профиль и CV" ? "Профиль" : item.label}</span>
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
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only z-[60] rounded-lg bg-surface px-3 py-2 font-semibold shadow-pop focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        К основному содержимому
      </a>

      {/* Desktop airy sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] lg:block">
        <SidebarContent />
      </aside>

      <div className="lg:pl-[252px]">
        {/* Topbar — frosted Apple/Coursera glass */}
        <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/82 backdrop-blur-md">
          <div className="mx-auto flex h-[64px] max-w-[1280px] items-center gap-3 px-4 md:px-6 lg:px-8">
            <button
              onClick={() => setDrawer(true)}
              className="-ml-1 hidden rounded-lg p-2 text-ink-muted hover:bg-surface-muted md:block lg:hidden"
              aria-label="Открыть меню"
            >
              <Menu className="size-5" />
            </button>
            <span className="lg:hidden">
              <Logo />
            </span>
            <GlobalSearch className="ml-auto hidden w-full max-w-[380px] sm:block lg:ml-0" />
            <div className="ml-auto flex items-center gap-2.5">
              <TopRatingPill />
              <span className="hidden items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-[12px] font-semibold text-ink-muted xl:inline-flex">
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                Демо-среда
              </span>
              <span className="lg:hidden">
                <RoleSwitcher compact />
              </span>
            </div>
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
        <div className="relative h-full bg-sidebar">
          <button onClick={() => setDrawer(false)} className="absolute right-3 top-5 z-10 rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted" aria-label="Закрыть меню">
            <X className="size-5" />
          </button>
          <SidebarContent onNavigate={() => setDrawer(false)} />
        </div>
      </Drawer>

      {/* Mobile More sheet */}
      <BottomNav onMore={() => setMore(true)} />
      <Drawer open={more} onOpenChange={setMore} title="Ещё" side="bottom">
        <div className="px-4 pb-6 pt-3">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
          <GlobalSearch className="mb-4" />
          <ul className="flex flex-col gap-0.5">
            {allMobileHidden.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-ink hover:bg-surface-muted">
                    <Icon className="size-5 text-brand-900" aria-hidden />
                    <span>
                      {item.label}
                      {item.caption && <span className="block text-[12.5px] font-medium text-ink-muted">{item.caption}</span>}
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      </Drawer>
    </div>
  );
}

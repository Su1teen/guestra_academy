import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import * as DM from "@radix-ui/react-dropdown-menu";
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  FileText,
  Gamepad2,
  MoreHorizontal,
  PenLine,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";
import { useApp, storageIsPersistent } from "@/store/store";
import { LEARNER_ID, staff } from "@/data/org";
import { ratingSummary } from "@/engine/rating";
import type { DemoRole } from "@/domain/types";
import { NAV, ROLE_HOME, ROLE_LABEL } from "./nav";
import { cx } from "./primitives";
import { Drawer } from "./dialog";

export function Logo() {
  return (
    <Link to="/" className="group flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-brand-900">
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand-900 text-white shadow-[0_2px_10px_-2px_rgb(41_82_255_/_0.45)] transition-transform duration-200 group-hover:scale-[1.03]">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden>
          <path d="M22 11a7.5 7.5 0 1 0 1.5 5H16.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="flex items-baseline gap-1.5 leading-none">
        <span className="text-[16px] font-extrabold tracking-tight text-ink">Guestra</span>
        <span className="text-[12px] font-semibold text-brand-900">Academy</span>
      </span>
    </Link>
  );
}

function SearchButton() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40);
  }, [open]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        aria-label="Поиск по каталогу"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface-sunken/70 px-3 text-[13px] font-medium text-ink-muted transition-colors hover:border-line-strong hover:bg-surface hover:text-ink"
      >
        <Search className="size-3.5 text-ink-subtle" aria-hidden />
        <span className="hidden lg:inline">Поиск</span>
        <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[10px] font-semibold text-ink-subtle xl:inline">⌘K</kbd>
      </button>
    );
  }

  return (
    <form
      role="search"
      className="relative flex items-center"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/learning?q=${encodeURIComponent(q.trim())}`);
        setOpen(false);
      }}
    >
      <Search className="pointer-events-none absolute left-3 size-3.5 text-ink-subtle" aria-hidden />
      <input
        ref={inputRef}
        name="q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        autoComplete="off"
        placeholder="Курс, навык или симуляция…"
        aria-label="Поиск по каталогу"
        className="h-9 w-[200px] rounded-lg border border-brand-900 bg-surface pl-8 pr-8 text-[13.5px] text-ink placeholder:text-ink-subtle shadow-sm focus-visible:outline-none sm:w-[260px]"
      />
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Закрыть поиск"
        className="absolute right-2 rounded p-1 text-ink-subtle hover:bg-surface-sunken hover:text-ink"
      >
        <X className="size-3.5" />
      </button>
    </form>
  );
}

function TopRatingBadge() {
  const s = useApp();
  if (s.role !== "learner") return null;
  const rt = ratingSummary(s, LEARNER_ID);
  return (
    <Link
      to="/skills"
      className="hidden items-center gap-1.5 rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-1.5 text-[12.5px] font-bold text-brand-900 transition-colors hover:bg-brand-100/70 sm:inline-flex"
      title="Рейтинг и профиль компетенций"
    >
      <span className="size-1.5 rounded-full bg-brand-900" aria-hidden />
      <span className="tabular">{rt.score}</span>
    </Link>
  );
}

/** Crisp top-right Account dropdown menu. */
function AccountMenu() {
  const s = useApp();
  const role = s.role;
  const setRole = useApp((x) => x.setRole);
  const navigate = useNavigate();

  const persona = staff.find((p) => p.role === role)!;
  const displayName = role === "learner" ? s.profile.fullName : persona.name;
  const firstName = displayName.split(/\s+/)[0];
  const initials = displayName
    .split(/\s+/)
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const rating = role === "learner" ? ratingSummary(s, LEARNER_ID) : null;

  const chooseRole = (r: DemoRole) => {
    setRole(r);
    navigate(ROLE_HOME[r]);
  };

  const itemCls =
    "flex cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium text-ink outline-none transition-colors data-[highlighted]:bg-surface-sunken";

  return (
    <DM.Root>
      <DM.Trigger
        aria-label={`Аккаунт: ${displayName} (${ROLE_LABEL[role].short})`}
        className="group inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface p-1 pr-2.5 transition-colors hover:border-line-strong"
      >
        <span
          className="grid size-7 shrink-0 place-items-center rounded-md bg-brand-900 text-[11px] font-bold text-white"
          aria-hidden
        >
          {initials}
        </span>
        <span className="hidden max-w-[96px] truncate text-[13px] font-semibold text-ink md:inline">{firstName}</span>
        <ChevronDown className="size-3.5 text-ink-subtle transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </DM.Trigger>

      <DM.Portal>
        <DM.Content
          side="bottom"
          align="end"
          sideOffset={8}
          className="z-50 w-[292px] rounded-[16px] border border-line bg-surface p-1.5 shadow-pop data-[state=open]:animate-in"
        >
          <div className="mb-1 rounded-[12px] bg-surface-sunken px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-900 text-[12px] font-bold text-white">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold text-ink">{displayName}</p>
                <p className="truncate text-[12px] text-ink-muted">
                  {role === "learner" ? `${s.profile.city} · ${ROLE_LABEL[role].short}` : ROLE_LABEL[role].long}
                </p>
              </div>
            </div>
            {rating && (
              <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[12px]">
                <span className="text-ink-muted">Рейтинг Guestra</span>
                <span className="font-bold text-brand-900 tabular">
                  {rating.score} / 1000 · {rating.level}
                </span>
              </div>
            )}
          </div>

          {role === "learner" ? (
            <>
              <DM.Item onSelect={() => navigate("/skills")} className={itemCls}>
                <User className="size-4 text-ink-subtle" aria-hidden />
                Мой профиль и навыки
              </DM.Item>
              <DM.Item onSelect={() => navigate("/skills?tab=certificates")} className={itemCls}>
                <Award className="size-4 text-brass" aria-hidden />
                Сертификаты
              </DM.Item>
              <DM.Item onSelect={() => navigate("/skills?tab=cv")} className={itemCls}>
                <FileText className="size-4 text-ink-subtle" aria-hidden />
                Моё резюме (CV)
              </DM.Item>
              <DM.Item onSelect={() => navigate("/skills?tab=edit")} className={itemCls}>
                <PenLine className="size-4 text-ink-subtle" aria-hidden />
                Личные и профданные
              </DM.Item>
              <DM.Item onSelect={() => navigate("/intelligence")} className={itemCls}>
                <BarChart3 className="size-4 text-ink-subtle" aria-hidden />
                Моя динамика
              </DM.Item>
            </>
          ) : (
            <>
              <DM.Item onSelect={() => navigate("/learning")} className={itemCls}>
                <BookOpen className="size-4 text-ink-subtle" aria-hidden />
                Каталог курсов
              </DM.Item>
              <DM.Item onSelect={() => navigate("/simulation")} className={itemCls}>
                <Gamepad2 className="size-4 text-ink-subtle" aria-hidden />
                Тренажёры
              </DM.Item>
              <DM.Item onSelect={() => navigate("/skills")} className={itemCls}>
                <User className="size-4 text-ink-subtle" aria-hidden />
                Модель компетенций
              </DM.Item>
            </>
          )}

          <DM.Separator className="my-1.5 h-px bg-line" />

          <DM.Label className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle">
            Режим роли
          </DM.Label>
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => (
            <DM.Item
              key={r}
              onSelect={() => chooseRole(r)}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-[10px] px-3 py-1.5 text-[13px] outline-none data-[highlighted]:bg-surface-sunken"
            >
              <span className={cx(r === role ? "font-bold text-ink" : "font-medium text-ink-muted")}>{ROLE_LABEL[r].long}</span>
              {r === role && <Check className="size-3.5 text-brand-900" aria-hidden />}
            </DM.Item>
          ))}

          <DM.Separator className="my-1.5 h-px bg-line" />

          <DM.Item onSelect={() => navigate("/settings")} className={itemCls}>
            <Settings className="size-4 text-ink-subtle" aria-hidden />
            Настройки и сброс демо
          </DM.Item>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

function BottomNav({ onMore }: { onMore: () => void }) {
  const role = useApp((s) => s.role);
  const items = NAV[role].primary.filter((i) => i.mobile).slice(0, 4);
  return (
    <nav
      aria-label="Мобильная навигация"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx("flex h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors", isActive ? "text-brand-900" : "text-ink-subtle")
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cx("size-[19px]", isActive && "text-brand-900")} aria-hidden />
                    <span className="max-w-full truncate px-1">{item.label}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
        <li>
          <button onClick={onMore} className="flex h-[56px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-ink-subtle">
            <MoreHorizontal className="size-[19px]" aria-hidden />
            Ещё
          </button>
        </li>
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [more, setMore] = useState(false);
  const role = useApp((s) => s.role);
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileQ, setMobileQ] = useState("");

  useEffect(() => {
    setMore(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const primary = NAV[role].primary;
  const allMobileHidden = [...NAV[role].primary.filter((i) => !i.mobile), ...NAV[role].secondary];

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#main" className="sr-only z-[60] rounded-lg bg-surface px-3 py-2 font-semibold shadow-pop focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        К основному содержимому
      </a>

      {/* Crisp Vercel / Linear / Stripe Top Bar with active Cobalt underline */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/92 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-[62px] max-w-[1180px] items-center justify-between gap-4 px-4 md:px-6 lg:px-8">
          <div className="flex h-full items-center gap-7 lg:gap-9">
            <Logo />
            <nav aria-label="Основная навигация" className="hidden h-full items-center gap-1 lg:flex">
              {primary.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      "relative inline-flex h-full items-center px-3 text-[14px] transition-colors after:absolute after:inset-x-2.5 after:bottom-0 after:h-[2.5px] after:rounded-t-full after:transition-opacity",
                      isActive
                        ? "font-bold text-ink after:bg-brand-900 after:opacity-100"
                        : "font-medium text-ink-muted hover:text-ink after:opacity-0",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <SearchButton />
            <TopRatingBadge />
            <AccountMenu />
          </div>
        </div>

        {!storageIsPersistent && (
          <div role="status" className="border-t border-warning/30 bg-warning-soft px-4 py-2 text-center text-[13px] font-semibold text-warning">
            Хранилище браузера недоступно: прогресс сохраняется только до перезагрузки страницы.
          </div>
        )}
      </header>

      <main id="main" className="mx-auto max-w-[1180px] px-4 pb-28 pt-7 md:px-6 md:pb-20 md:pt-8 lg:px-8">
        {children}
      </main>

      <BottomNav onMore={() => setMore(true)} />
      <Drawer open={more} onOpenChange={setMore} title="Меню" side="bottom">
        <div className="px-4 pb-6 pt-3">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
          <form
            role="search"
            className="relative mb-4"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/learning?q=${encodeURIComponent(mobileQ.trim())}`);
              setMore(false);
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
            <input
              value={mobileQ}
              onChange={(e) => setMobileQ(e.target.value)}
              type="search"
              placeholder="Найти курс или навык…"
              className="h-10 w-full rounded-lg border border-line bg-surface-sunken pl-10 pr-4 text-sm text-ink"
            />
          </form>
          <ul className="flex flex-col gap-0.5">
            {allMobileHidden.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-ink hover:bg-surface-sunken">
                    <Icon className="size-5 text-brand-900" aria-hidden />
                    <span>{item.label}</span>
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

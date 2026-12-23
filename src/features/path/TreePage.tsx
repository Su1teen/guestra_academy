import { locale } from "@/i18n/runtime";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";
import { useApp } from "@/store/store";
import { usePath } from "./pathStore";
import { ROLES, SPHERES, STEP_TITLES, archetypeById, roleById, type Role, type RoleId } from "@/data/paths";
import { fitRoles, recommended, roleVacancies, salaryRange } from "@/engine/path";
import { Drawer } from "@/ui/dialog";
import { Orb } from "@/ui/Orb";
import { Button, ButtonLink, cx } from "@/ui/primitives";
import { Bed, ChartLineUp, Coffee, Confetti, ForkKnife, Key, Mountains, Pause, X } from "@/ui/icons";

const SPHERE_ICON = { Key, ForkKnife, Coffee, Bed, Confetti, Mountains, ChartLineUp };

const mq = "(min-width: 1024px)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(mq);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const useDesktop = () => useSyncExternalStore(subscribe, () => window.matchMedia(mq).matches, () => true);

export const money = (n: number) => new Intl.NumberFormat(locale).format(n);

/** «Дерево направлений»: spheres branch off a trunk, roles are the leaves. Pick one or two. */
export function TreePage() {
  const st = usePath();
  const fits = useMemo(() => fitRoles(st.portrait, st.archetype), [st.portrait, st.archetype]);
  const rec = useMemo(() => new Set(recommended(fits).map((f) => f.role.id)), [fits]);
  const [open, setOpen] = useState<RoleId | null>(null);
  const desktop = useDesktop();
  const arch = st.archetype ? archetypeById[st.archetype.id] : undefined;

  return (
    <div className="mx-auto max-w-[980px] pb-28">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[31px] font-bold tracking-tight lg:text-[34px]">Направления</h1>
          <p className="mt-1 max-w-[60ch] text-[14.5px] text-ink-muted">
            {st.portraitDone ? "Выбери один или два пути. Подсвечены те, что подходят по твоим ответам." : "Выбери один или два пути. После знакомства подсвечу, что подходит тебе."}
          </p>
        </div>
        {!st.portraitDone && (
          <ButtonLink to="/start" variant="secondary">
            Пройти знакомство · 2 мин
          </ButtonLink>
        )}
      </header>

      <div className="relative">
        {/* Trunk */}
        <span aria-hidden className="absolute top-6 bottom-6 left-[27px] w-[2px] rounded-full bg-line-strong lg:left-1/2 lg:-translate-x-1/2" />

        <div className="relative mb-10 flex items-center gap-4 lg:flex-col lg:gap-3 lg:text-center">
          <Orb size={56} className="shrink-0" label="Ты" />
          <div>
            <p className="font-display text-[19px] font-bold tracking-tight">{st.account?.name ?? "Ты"}</p>
            {arch && <p className="text-[13.5px] text-ink-muted">{arch.name}</p>}
          </div>
        </div>

        <ol className="relative flex flex-col gap-9">
          {SPHERES.map((sp, k) => {
            const Icon = SPHERE_ICON[sp.icon];
            const right = k % 2 === 0;
            return (
              <li key={sp.id} className="relative grid grid-cols-[56px_1fr] items-start gap-x-4 lg:grid-cols-[1fr_56px_1fr]">
                {/* One branch in the DOM: phone — right of the trunk; desktop — alternating sides. */}
                <span className="relative z-10 col-start-1 row-start-1 grid size-14 place-items-center rounded-full bg-surface text-ink shadow-card lg:col-start-2">
                  <Icon className="size-6" />
                </span>
                <div className={cx("col-start-2 row-start-1 min-w-0", right ? "lg:col-start-3" : "lg:col-start-1")}>
                  <Branch sphereName={sp.name} roles={sp.roles} align={right ? "start" : "end"} rec={rec} onOpen={setOpen} />
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <SelectedBar />

      <Drawer open={!!open} onOpenChange={(o) => !o && setOpen(null)} title={open ? roleById[open].title : "Направление"} side={desktop ? "right" : "bottom"}>
        {open && <RoleSheet role={roleById[open]} reasons={fits.find((f) => f.role.id === open)?.reasons ?? []} fit={rec.has(open)} onClose={() => setOpen(null)} />}
      </Drawer>
    </div>
  );
}

function Branch({ sphereName, roles, align, rec, onOpen }: { sphereName: string; roles: RoleId[]; align: "start" | "end"; rec: Set<RoleId>; onOpen: (id: RoleId) => void }) {
  const st = usePath();
  return (
    <div className={cx("flex flex-col items-start gap-3 pt-3", align === "end" && "lg:items-end lg:text-right")}>
      <h2 className="text-[15px] font-bold text-ink">{sphereName}</h2>
      <ul className={cx("flex flex-wrap gap-2", align === "end" && "lg:justify-end")}>
        {roles.map((id) => {
          const r = roleById[id];
          const active = st.active.includes(id);
          const paused = st.paused[id];
          const fit = rec.has(id);
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onOpen(id)}
                className={cx(
                  "group flex items-center gap-3 rounded-[18px] p-1.5 pr-4 text-left transition-[background-color,transform] duration-200 active:scale-[0.98]",
                  active ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
                  fit && !active && "anim-leaf [animation-iteration-count:3]",
                )}
              >
                <img src={r.photo} alt="" className="size-12 shrink-0 rounded-[13px] object-cover" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-[15px] font-semibold">{r.title}</span>
                  <span className={cx("flex items-center gap-1.5 text-[12.5px]", active ? "text-on-brand/75" : "text-ink-subtle")}>
                    {active ? (
                      "Твой путь"
                    ) : paused ? (
                      paused.notMine ? "Уже пробовали" : "На паузе"
                    ) : fit ? (
                      <>
                        <span aria-hidden className="size-2 rounded-full bg-accent" />
                        <span className="font-semibold text-ink-muted">Подходит</span>
                      </>
                    ) : (
                      "Посмотреть"
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RoleSheet({ role, reasons, fit, onClose }: { role: Role; reasons: string[]; fit: boolean; onClose: () => void }) {
  const st = usePath();
  const vacancies = useApp((s) => s.vacancies);
  const nav = useNavigate();
  const range = salaryRange(role, vacancies);
  const count = roleVacancies(role, vacancies).length;
  const active = st.active.includes(role.id);
  const full = !active && st.active.length >= 2;
  const paused = st.paused[role.id];

  const choose = () => {
    if (st.choose(role.id) === "ok") {
      st.focus(role.id);
      onClose();
      nav("/path/role");
    }
  };

  return (
    <div className="flex flex-col">
      <div className="relative">
        <img src={role.photo} alt="" className="aspect-[16/9] w-full object-cover" />
        <button type="button" onClick={onClose} aria-label="Закрыть" className="glass absolute top-3 right-3 grid size-10 place-items-center rounded-full text-ink">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex flex-col gap-6 p-6">
        <div>
          <h2 className="font-display text-[26px] leading-tight font-bold tracking-tight">{role.title}</h2>
          {fit && reasons[0] && (
            <p className="mt-2 flex items-start gap-2 text-[14px] text-ink-muted">
              <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
              {reasons.join(". ")}
            </p>
          )}
        </div>

        <section>
          <h3 className="mb-2 text-[15px] font-bold">Как проходит смена</h3>
          <ul className="flex flex-col gap-1.5 text-[14.5px] text-ink-muted">
            {role.day.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="mb-1 text-[15px] font-bold">Сколько платят</h3>
          {range ? (
            <p className="text-[14.5px] text-ink-muted">
              <span className="font-semibold text-ink tabular-nums">
                {money(range.min)}–{money(range.max)} ₸
              </span>{" "}
              · по {range.count} {range.count === 1 ? "вакансии" : "вакансиям"} в Guestra
            </p>
          ) : (
            <p className="text-[14.5px] text-ink-subtle">Нет данных — пока нет открытых вакансий</p>
          )}
          {count > 0 && (
            <Link to="/talent" className="mt-1 inline-block text-[14px] font-semibold text-ink underline-offset-4 hover:underline">
              Открытых вакансий: {count}
            </Link>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-[15px] font-bold">Путь из пяти шагов</h3>
          <ol className="flex flex-col gap-1.5 text-[14.5px] text-ink-muted">
            {STEP_TITLES.map((t, k) => (
              <li key={t} className="flex gap-3">
                <span className="w-4 shrink-0 font-semibold text-ink-subtle tabular-nums">{k + 1}</span>
                {k === 4 ? <span className="font-semibold text-ink">{role.pointB}</span> : t}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[13.5px] text-ink-subtle">Дальше: {role.nextB.join(" → ")} (точка Б)</p>
        </section>

        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-col gap-2 bg-surface/90 p-6 pt-3 backdrop-blur-xl">
          {active ? (
            <Button size="lg" onClick={() => { st.focus(role.id); onClose(); nav("/path/role"); }}>
              Открыть путь
            </Button>
          ) : full ? (
            <>
              <p className="text-[14px] text-ink-muted">Уже два пути. Чтобы взять этот, поставь один на паузу — прогресс сохранится.</p>
              {st.active.map((id) => (
                <Button key={id} variant="secondary" onClick={() => { st.drop(id, undefined, false); choose(); }}>
                  <Pause className="size-4" /> Пауза: {roleById[id].title}
                </Button>
              ))}
            </>
          ) : (
            <Button size="lg" onClick={choose}>
              {paused ? "Вернуться к этому пути" : "Выбрать этот путь"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SelectedBar() {
  const st = usePath();
  if (!st.active.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-20 flex justify-center px-4 lg:bottom-6 lg:left-[240px]">
      <div className="glass pointer-events-auto flex items-center gap-3 rounded-full py-2 pr-2 pl-5 shadow-pop">
        <span className="text-[14px] font-semibold">
          {st.active.length === 1 ? `Выбран: ${roleById[st.active[0]].title}` : `Выбрано 2 из 2`}
        </span>
        <ButtonLink to="/path/role" size="md">
          К пути
        </ButtonLink>
      </div>
    </div>
  );
}

export { ROLES };

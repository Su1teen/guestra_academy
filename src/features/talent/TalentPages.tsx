import { lower } from "@/i18n/runtime";
import { docsText, missingDocs } from "@/engine/documents";
import { useDocs } from "@/features/documents/docsStore";
import { useState } from "react";
import { Gallery } from "@/ui/Gallery";
import { Link, useLocation, useParams } from "react-router";
import { Lock,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleDot,
  MapPin,
  MessageCircle,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { employerById } from "@/data/hiring";
import { skillById } from "@/data/skills";
import {
  EMPLOYMENT_LABEL,
  LINK_LABEL,
  fmtSalary,
  vacancyCard,
} from "@/engine/talent";
import { Button, ButtonLink, EmptyState, Panel, cx } from "@/ui/primitives";
import { EvidenceMark } from "../careers/CareersPage";
import { similarVacancies } from "@/engine/pipeline";
import { ApplicationTrack } from "./ApplicationTrack";
import { useApply } from "./MatchFeed";
import { PrepFor } from "./prep";
import { VacancyBody } from "./VacancyBody";
import { EmployerMark, MatchDialog, PerkList, StateTag, VacancyTile, useSelf, vacancyPhotos } from "./ui";

const BackLink = ({
  to,
  children,
}: {
  to: string;
  children: React.ReactNode;
}) => (
  <Link
    to={to}
    className="mb-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink"
  >
    <ArrowLeft className="size-4" aria-hidden />
    {children}
  </Link>
);

/** Full vacancy for the candidate: conditions against own requirements, role requirements against own evidence. */
export function VacancyPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const fromSearch = (location.state as { fromSearch?: string } | null)?.fromSearch;
  const backToSearch = typeof fromSearch === "string" && (fromSearch === "/talent" || fromSearch.startsWith("/talent?")) ? fromSearch : "/talent?tab=all";
  const s = useApp();
  const act = useApp((x) => x.talentAct);
  const self = useSelf();
  const [match, setMatch] = useState<string | null>(null);
  const apply = useApply((_, r) => r.matched && setMatch(r.appId));
  const granted = useDocs((x) => x.granted);
  const v = s.vacancies.find((x) => x.id === id);
  if (!v)
    return (
      <EmptyState
        title="Вакансия не найдена"
        text="Возможно, её сняли с публикации."
        action={<ButtonLink to="/talent">К подбору</ButtonLink>}
      />
    );
  const c = vacancyCard(v, self, s.applications);
  const e = c.employer;
  const miss = missingDocs(v, granted);
  const similar = similarVacancies(v, s.vacancies.filter((x) => !self.talent.excludedEmployerIds.includes(x.employerId)));
  const hidden = self.talent.excludedEmployerIds.includes(e.id) && !v.internal;
  const doAct = (a: "saved" | "undo" | "declined") => act("candidate", v.id, self.id, a);

  return (
    <div className="animate-in">
      <BackLink to={backToSearch}>{fromSearch ? "Результаты поиска" : "Вакансии"}</BackLink>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-7">
          <Gallery photos={vacancyPhotos(v, e)} rounded="rounded-[28px]" className="min-h-[420px] md:min-h-[480px]">
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
              aria-hidden
            />
            <div className="relative flex h-full min-h-[420px] flex-col justify-between p-6 text-white md:min-h-[480px] md:p-8">
              <div className="flex justify-end">
                <StateTag state={c.state} side="candidate" />
              </div>
              <div>
                <Link
                  to={`/talent/company/${e.id}`}
                  className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-white/90 hover:text-white"
                >
                  <EmployerMark
                    employer={e}
                    className="size-9 rounded-[10px] text-[13px]"
                  />
                  {e.name}
                </Link>
                <h1 className="mt-3 text-[32px] font-bold leading-[1.1] tracking-tight md:text-[42px]">
                  {v.title}
                </h1>
                <p className="mt-2 text-[20px] font-bold tabular">
                  {fmtSalary(v)}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[15px] text-white/85">
                  <MapPin className="size-4" aria-hidden />
                  {v.city} · {v.schedule} ·{" "}
                  {lower(EMPLOYMENT_LABEL[v.employment])} · выход{" "}
                  {v.startWhen}
                </p>
              </div>
            </div>
          </Gallery>

          {!hidden && ["none", "saved", "skipped", "incoming"].includes(c.state) && (
            <div className="-mt-3 lg:hidden">
              <Button size="lg" className="w-full" icon={miss.length ? Lock : undefined} onClick={() => apply.open(c)}>{miss.length ? "Подключить и откликнуться" : "Откликнуться"}</Button>
              {miss.length > 0 && <p className="mt-2 text-center text-[14px] text-ink-muted">Нужны справки: {docsText(miss)}</p>}
            </div>
          )}
          {c.app && c.state !== "saved" && c.state !== "skipped" && c.state !== "none" && c.state !== "incoming" && (
            <Panel className="p-5 md:p-6"><ApplicationTrack app={c.app} /></Panel>
          )}
          <VacancyBody v={v} />
          {!hidden && v.status === "open" && <PrepFor c={c} />}
          <section>
            <h2 className="mb-2.5 text-[19px] font-bold text-ink">Компания даёт</h2>
            <PerkList perks={v.perks} highlight={[...self.talent.mustHave, ...self.talent.niceToHave].filter((p) => v.perks.includes(p))} />
          </section>

          <section aria-labelledby="cond-t">
            <h2 id="cond-t" className="mb-3 text-[19px] font-bold text-ink">
              Твои условия
            </h2>
            <ul className="flex flex-wrap gap-2">
              {c.cond.rows.map((r) => (
                <li
                  key={r.key}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold",
                    r.status === "ok"
                      ? "bg-emerald-50 text-emerald-700"
                      : r.status === "discuss"
                        ? "bg-brand-50 text-brand-900"
                        : "bg-brass-soft text-brass-ink",
                  )}
                >
                  {r.status === "ok" ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : r.status === "discuss" ? (
                    <CircleDot className="size-3.5" aria-hidden />
                  ) : (
                    <CircleAlert className="size-3.5" aria-hidden />
                  )}
                  {r.label}
                </li>
              ))}
            </ul>
          </section>

          {c.req.total > 0 && (
          <details className="group rounded-[24px] bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-[17px] font-bold text-ink">
                  Требования роли
                </span>
                <span className="text-[13.5px] text-ink-muted tabular">
                  Подтверждено {c.req.confirmed} из {c.req.total}
                  {v.trains && c.req.gaps.length > 0
                    ? " · работодатель обучает недостающему"
                    : ""}
                </span>
              </span>
              <ChevronDown
                className="size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="border-t border-line px-5 pb-5 pt-3">
              <ul className="flex flex-col gap-1.5">
                {c.req.rows.map((r) => (
                  <li
                    key={r.skillId}
                    className="flex items-center justify-between gap-3 border-b border-line/70 py-1 text-[13.5px]"
                  >
                    <span className="min-w-0 text-ink">
                      {skillById[r.skillId].name}
                    </span>
                    <EvidenceMark level={r.level} />
                  </li>
                ))}
              </ul>
              {c.req.gaps.length > 0 && c.req.programs.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-[13px] text-ink-muted">
                    Подготовиться:
                  </span>
                  {c.req.programs.slice(0, 3).map((p) => (
                    <ButtonLink
                      key={p.id}
                      to={`/learning/program/${p.id}`}
                      variant="secondary"
                      size="sm"
                    >
                      {p.title}
                    </ButtonLink>
                  ))}
                </div>
              )}
            </div>
          </details>
          )}

          {similar.length > 0 && (
            <section aria-labelledby="sim-t">
              <h2 id="sim-t" className="mb-3 text-[19px] font-bold text-ink">Похожие вакансии</h2>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {similar.map((x) => <VacancyTile key={x.id} c={vacancyCard(x, self, s.applications)} />)}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[86px] lg:self-start">
          <Panel className="p-5">
            {hidden ? (
              <p className="text-[14px] text-ink-muted">
                Вы скрыли профиль от {e.name}. Чтобы откликнуться, уберите
                компанию из исключений в анкете.
              </p>
            ) : c.state === "match" && c.app ? (
              <>
                <p className="text-[15px] font-bold text-emerald-700">
                  Взаимный интерес
                </p>
                <p className="mt-1 text-[13.5px] text-ink-muted">
                  Можно обсудить детали в чате.
                </p>
                <ButtonLink
                  to={`/talent/chat/${c.app.id}`}
                  icon={MessageCircle}
                  className="mt-4 w-full"
                >
                  Открыть чат
                </ButtonLink>
              </>
            ) : c.state === "closed" || c.state === "declined" ? (
              <p className="text-[14px] font-semibold text-ink-muted">
                {LINK_LABEL.candidate[c.state]}
              </p>
            ) : (
              <>
                {c.state === "incoming" && (
                  <p className="mb-3 text-[14px] font-semibold text-brass-ink">
                    {e.name} заинтересованы в вас. Ответьте интересом —
                    откроется чат.
                  </p>
                )}
                {c.state === "outgoing" && (
                  <p className="mb-3 text-[14px] text-ink-muted">
                    Вы откликнулись. Ждём ответа работодателя.
                  </p>
                )}
                <div className="flex flex-col gap-2">
                  {c.state !== "outgoing" && !!v.requires?.length && (
                    <p className="mb-1 text-[14.5px] leading-snug text-ink-muted">
                      {miss.length ? <><b className="font-semibold text-ink">Нужны справки:</b> {docsText(miss)}. Доступ дашь прямо здесь.</> : <><b className="font-semibold text-ink">Справки подключены.</b> Запросим их, когда откликнешься.</>}
                    </p>
                  )}
                  {c.state !== "outgoing" && (
                    <Button
                      size="lg"
                      icon={miss.length ? Lock : undefined}
                      onClick={() => apply.open(c)}
                    >
                      {miss.length ? "Подключить и откликнуться" : "Откликнуться"}
                    </Button>
                  )}
                  {c.state === "saved" ? (
                    <Button
                      variant="secondary"
                      icon={BookmarkCheck}
                      onClick={() => doAct("undo")}
                    >
                      Сохранено
                    </Button>
                  ) : c.state === "outgoing" ? (
                    <Button variant="secondary" onClick={() => doAct("undo")}>
                      Отозвать отклик
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      icon={Bookmark}
                      onClick={() => doAct("saved")}
                    >
                      Сохранить
                    </Button>
                  )}
                  {c.state === "incoming" && (
                    <Button variant="ghost" onClick={() => doAct("declined")}>
                      Не сейчас
                    </Button>
                  )}
                </div>
                {c.state !== "outgoing" && self.talent.visibility === "anonymous" && (
                  <p className="mt-3 text-[12.5px] text-ink-subtle">
                    При отклике выберешь: отправить имя и резюме или
                    остаться «{self.talent.alias}».
                  </p>
                )}
              </>
            )}
          </Panel>
          <Link
            to={`/talent/company/${e.id}`}
            className="card-interactive flex items-center gap-3 p-4"
          >
            <EmployerMark employer={e} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-ink">{e.name}</span>
              <span className="block truncate text-[13px] text-ink-muted">
                {e.kind} · {e.city}
              </span>
            </span>
            <ChevronRight className="size-4 text-ink-subtle" aria-hidden />
          </Link>
        </aside>
      </div>
      {apply.dialog}
      {match && (
        <MatchDialog
          open
          onOpenChange={(o) => !o && setMatch(null)}
          appId={match}
          title={`${e.name} и вы`}
          subtitle={`${v.title} · ${v.place}`}
          anonymous={self.talent.visibility === "anonymous"}
        />
      )}
    </div>
  );
}

/** Employer profile: the real working environment, conditions, growth and open roles. */
export function CompanyPage() {
  const { id = "" } = useParams();
  const s = useApp();
  const toggleWishlist = useApp((x) => x.toggleWishlist);
  const e = employerById[id];
  if (!e)
    return (
      <EmptyState
        title="Компания не найдена"
        action={<ButtonLink to="/talent">К подбору</ButtonLink>}
      />
    );
  const open = s.vacancies.filter(
    (v) =>
      v.employerId === e.id &&
      v.status === "open" &&
      (!v.internal || s.role !== "learner"),
  );
  const wished = s.profile.talent.wishlistEmployerIds.includes(e.id);
  const isLearner = s.role === "learner";

  return (
    <div className="animate-in">
      <BackLink to="/talent">Talent</BackLink>
      <section className="relative overflow-hidden rounded-[24px] bg-video-bg">
        <img
          src={e.photo}
          alt=""
          className="absolute inset-0 size-full object-cover opacity-55"
        />
        <div className="relative flex min-h-[280px] flex-col justify-end gap-3 p-6 text-white md:p-9">
          <p className="text-[13.5px] font-semibold text-white/80">
            {e.kind} · {e.city}
          </p>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight md:text-[44px]">
            {e.name}
          </h1>
          <p className="max-w-[60ch] text-[15.5px] text-white/90">{e.about}</p>
          {isLearner && (
            <div>
              <Button
                variant="secondary"
                icon={wished ? BookmarkCheck : Bookmark}
                onClick={() => toggleWishlist(e.id)}
              >
                {wished ? "В списке желаемых" : "Хочу здесь работать"}
              </Button>
            </div>
          )}
        </div>
      </section>
      {isLearner && (
        <p className="mt-2 text-[12.5px] text-ink-subtle">
          Список желаемых работодателей виден только вам: сообщим, когда здесь
          откроется подходящая роль.
        </p>
      )}
      {e.own && !isLearner && (
        <p className="mt-2 text-[12.5px] text-ink-subtle">
          Так кандидаты видят вашу компанию.
        </p>
      )}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Команда и работа</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
            {e.team}
          </p>
        </Panel>
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Развитие</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">
            {e.growth}
          </p>
          {e.usesAcademy && (
            <p className="mt-3 text-[13px] font-semibold text-emerald-700">
              Адаптация и обучение — в Guestra Academy
            </p>
          )}
        </Panel>
        <Panel className="p-5 md:p-6">
          <h2 className="text-[16px] font-bold text-ink">Условия</h2>
          <div className="mt-3">
            <PerkList perks={e.perks} />
          </div>
        </Panel>
      </div>

      <section className="mt-8" aria-labelledby="places-t">
        <h2 id="places-t" className="mb-3 text-[19px] font-bold text-ink">
          Объекты
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {e.places.map((p) => (
            <li
              key={p.name}
              className="rounded-[20px] bg-surface p-4 shadow-card"
            >
              <p className="font-bold text-ink">{p.name}</p>
              <p className="text-[13.5px] text-ink-muted">
                {p.format} · {p.city}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" aria-labelledby="vac-t">
        <h2 id="vac-t" className="mb-3 text-[19px] font-bold text-ink">
          Открытые вакансии · {open.length}
        </h2>
        {open.length === 0 ? (
          <p className="text-[14px] text-ink-muted">
            Сейчас открытых ролей нет.
          </p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {open.map((v) => (
              <li key={v.id}>
                <Link
                  to={
                    isLearner
                      ? `/talent/vacancy/${v.id}`
                      : `/talent?vacancy=${v.id}`
                  }
                  className={cx(
                    "flex items-center gap-3.5 rounded-[20px] bg-surface p-3.5 shadow-card hover:border-line-strong",
                  )}
                >
                  <img
                    src={v.photo}
                    alt=""
                    className="size-16 rounded-[12px] object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-bold text-ink">
                      {v.title}
                    </span>
                    <span className="block truncate text-[13px] text-ink-muted tabular">
                      {v.place} · {fmtSalary(v)} · {v.schedule}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

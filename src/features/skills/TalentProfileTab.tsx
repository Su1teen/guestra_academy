import { useState } from "react";
import { Link } from "react-router";
import { BadgeCheck, Eye, EyeOff, Plus, X } from "@/ui/icons";
import { useApp } from "@/store/store";
import { employers } from "@/data/hiring";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { ENDORSEMENT_LABEL, PERK_KEYS, PERK_LABEL, SCHEDULE_OPTIONS, SEARCH_STATUS, WORK_STYLE_OPTIONS, employerView } from "@/engine/talent";
import type { AvailabilityStatus, EndorsementKind, PerkKey, TalentPrefs } from "@/domain/types";
import { Button, Panel, cx } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";

const ALIASES = ["Мята", "Латте", "Эспрессо", "Барбарис", "Шалфей", "Специалист #2041"];
const CITIES = ["Астана", "Алматы", "Бурабай", "Шымкент", "Актау", "Караганда", "Атырау", "Туркестан"];
const field = "h-10 rounded-[14px] border border-line-strong bg-surface px-3 text-[14px]";
const chip = (on: boolean) =>
  cx("rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors", on ? "border-ink bg-ink text-on-brand" : "border-line-strong bg-surface text-ink-muted hover:text-ink");

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Panel className="p-5 md:p-6">
      <h2 className="text-[18px] font-bold text-ink">{title}</h2>
      {hint && <p className="mt-0.5 text-[13.5px] text-ink-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </Panel>
  );
}

/** The marketplace side of the profile. Changes apply immediately and stay editable. */
export function TalentProfileTab() {
  const s = useApp();
  const update = useApp((x) => x.updateProfile);
  const toggleWishlist = useApp((x) => x.toggleWishlist);
  const t = s.profile.talent;
  const setT = (patch: Partial<TalentPrefs>) => update({ talent: { ...t, ...patch } });
  const toggle = <K extends keyof TalentPrefs>(k: K, v: string) => {
    const arr = t[k] as unknown as string[];
    setT({ [k]: arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v] } as Partial<TalentPrefs>);
  };
  const [preview, setPreview] = useState<"before" | "after">("before");
  const [reqOpen, setReqOpen] = useState(false);
  const self = learnerAsTalentCandidate(s);
  const view = employerView(self, preview === "after" ? { id: "", vacancyId: "", candidateId: self.id, stage: "new", createdAt: "", updatedAt: "", source: "applied", revealed: true, candidateAction: "interested", employerAction: "interested" } : undefined);

  const perkLevel = (p: PerkKey) => (t.mustHave.includes(p) ? "must" : t.niceToHave.includes(p) ? "nice" : "none");
  const cyclePerk = (p: PerkKey) => {
    const lvl = perkLevel(p);
    const must = t.mustHave.filter((x) => x !== p);
    const nice = t.niceToHave.filter((x) => x !== p);
    if (lvl === "none") setT({ niceToHave: [...nice, p], mustHave: must });
    else if (lvl === "nice") setT({ mustHave: [...must, p], niceToHave: nice });
    else setT({ mustHave: must, niceToHave: nice });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-6">
        <Section title="Поиск работы" hint="Можно поменять в любой момент. Обучение и навыки от этого не зависят.">
          <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Статус поиска">
            {(Object.keys(SEARCH_STATUS) as AvailabilityStatus[]).map((k) => (
              <label
                key={k}
                className={cx("cursor-pointer rounded-[14px] border p-3.5 transition-colors", s.profile.availability === k ? "border-brand-900 bg-brand-50/60" : "border-line hover:border-line-strong")}
              >
                <input type="radio" name="search" className="sr-only" checked={s.profile.availability === k} onChange={() => update({ availability: k })} />
                <span className="block text-[14.5px] font-bold text-ink">{SEARCH_STATUS[k].label}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-muted">{SEARCH_STATUS[k].hint}</span>
              </label>
            ))}
          </div>
        </Section>

        <Section title="Приватность" hint="Анонимность — по умолчанию. Профиль открывается только той компании, которой вы сами разрешите.">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Как вас видят">
            <button type="button" role="radio" aria-checked={t.visibility === "anonymous"} className={chip(t.visibility === "anonymous")} onClick={() => setT({ visibility: "anonymous" })}>
              <EyeOff className="mr-1.5 inline size-3.5" aria-hidden />
              Анонимно
            </button>
            <button type="button" role="radio" aria-checked={t.visibility === "named"} className={chip(t.visibility === "named")} onClick={() => setT({ visibility: "named" })}>
              <Eye className="mr-1.5 inline size-3.5" aria-hidden />
              С именем
            </button>
          </div>
          {t.visibility === "anonymous" && (
            <div className="mt-4">
              <label className="flex flex-col gap-1.5 text-[13.5px]">
                <span className="font-semibold text-ink">Псевдоним</span>
                <input value={t.alias} onChange={(e) => setT({ alias: e.target.value.slice(0, 24) || "Специалист" })} className={cx(field, "max-w-[280px]")} />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ALIASES.filter((a) => a !== t.alias).map((a) => (
                  <button key={a} type="button" onClick={() => setT({ alias: a })} className="rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px] font-semibold text-ink-muted hover:text-ink">
                    {a}
                  </button>
                ))}
              </div>
            </div>
          )}
          <fieldset className="mt-5">
            <legend className="text-[13.5px] font-semibold text-ink">Не показывать профиль</legend>
            <p className="mb-2 text-[12.5px] text-ink-muted">Например, текущему работодателю. Это снижает риск, но не исключает узнавания по косвенным деталям.</p>
            <div className="flex flex-wrap gap-2">
              {employers.map((e) => (
                <label key={e.id} className={chip(t.excludedEmployerIds.includes(e.id))}>
                  <input type="checkbox" className="sr-only" checked={t.excludedEmployerIds.includes(e.id)} onChange={() => toggle("excludedEmployerIds", e.id)} />
                  {e.name}
                </label>
              ))}
            </div>
          </fieldset>
        </Section>

        <Section title="Условия" hint="По ним подбираются вакансии. Причины совпадения и несовпадения видны в каждой карточке.">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="font-semibold text-ink">Оплата от, ₸ на руки</span>
              <input type="number" step={10000} min={0} value={t.salaryMin} onChange={(e) => setT({ salaryMin: Math.max(0, Number(e.target.value)) })} className={cx(field, "w-[180px] tabular")} />
            </label>
            <label className="flex items-center gap-2 pb-2.5 text-[13.5px] font-semibold text-ink">
              <input type="checkbox" checked={t.salaryFlexible} onChange={(e) => setT({ salaryFlexible: e.target.checked })} className="size-4 accent-[var(--color-brand-900)]" />
              Готов(а) обсуждать
            </label>
            <label className="flex flex-col gap-1.5 text-[13.5px]">
              <span className="font-semibold text-ink">Когда готовы выйти</span>
              <select value={t.startWhen} onChange={(e) => setT({ startWhen: e.target.value })} className={field}>
                {["сразу", "через 2 недели", "через месяц", "с января", "с февраля"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="mt-5">
            <legend className="mb-2 text-[13.5px] font-semibold text-ink">График</legend>
            <div className="flex flex-wrap gap-2">
              {SCHEDULE_OPTIONS.map((x) => (
                <label key={x} className={chip(t.schedules.includes(x))}>
                  <input type="checkbox" className="sr-only" checked={t.schedules.includes(x)} onChange={() => toggle("schedules", x)} />
                  {x}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="mb-2 text-[13.5px] font-semibold text-ink">Города</legend>
            <div className="flex flex-wrap gap-2">
              {CITIES.map((x) => (
                <label key={x} className={chip(t.cities.includes(x))}>
                  <input type="checkbox" className="sr-only" checked={t.cities.includes(x)} onChange={() => toggle("cities", x)} />
                  {x}
                </label>
              ))}
              <label className={chip(s.profile.relocationReady)}>
                <input type="checkbox" className="sr-only" checked={s.profile.relocationReady} onChange={(e) => update({ relocationReady: e.target.checked })} />
                Готов(а) к переезду
              </label>
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="text-[13.5px] font-semibold text-ink">Что важно в работе</legend>
            <p className="mb-2 text-[12.5px] text-ink-muted">Нажатие: желательно → обязательно → не важно.</p>
            <div className="flex flex-wrap gap-2">
              {PERK_KEYS.map((p) => {
                const lvl = perkLevel(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => cyclePerk(p)}
                    aria-label={`${PERK_LABEL[p]}: ${lvl === "must" ? "обязательно" : lvl === "nice" ? "желательно" : "не важно"}`}
                    className={cx(
                      "rounded-full border px-3 py-1.5 text-[13px] font-semibold",
                      lvl === "must" ? "border-ink bg-ink text-on-brand" : lvl === "nice" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-line-strong text-ink-muted",
                    )}
                  >
                    {PERK_LABEL[p]}
                    {lvl === "must" ? " · обязательно" : lvl === "nice" ? " · желательно" : ""}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </Section>

        <Section title="Рабочая среда и системы" hint="Это ваши предпочтения, а не оценка личности. Работодатель видит их, чтобы честно описать условия.">
          <div className="flex flex-wrap gap-2">
            {WORK_STYLE_OPTIONS.map((x) => (
              <label key={x} className={chip(t.workStyle.includes(x))}>
                <input type="checkbox" className="sr-only" checked={t.workStyle.includes(x)} onChange={() => toggle("workStyle", x)} />
                {x}
              </label>
            ))}
          </div>
          <ToolsInput tools={t.tools} onChange={(tools) => setT({ tools })} />
        </Section>

        <Section title="Рекомендации" hint="Подтверждения от людей, с которыми вы работали. Отрицательных отзывов и оценок здесь нет.">
          <ul className="flex flex-col gap-3">
            {s.profile.endorsements.map((e) => (
              <li key={e.id} className="rounded-[14px] bg-surface-sunken p-4">
                <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink-subtle">
                  {ENDORSEMENT_LABEL[e.kind]} · {e.org}
                  {e.status === "requested" ? (
                    <span className="text-brass-ink">запрос отправлен {fmtDate(e.date)}, ждём автора</span>
                  ) : (
                    e.verified && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <BadgeCheck className="size-3.5" aria-hidden />
                        автор подтверждён организацией
                      </span>
                    )
                  )}
                </p>
                {e.text && <p className="mt-1.5 text-[14.5px] text-ink">«{e.text}»</p>}
                <p className="mt-1 text-[12.5px] text-ink-muted">
                  {e.author}, {e.authorRole}
                </p>
              </li>
            ))}
          </ul>
          <Button variant="secondary" icon={Plus} className="mt-4" onClick={() => setReqOpen(true)}>
            Запросить рекомендацию
          </Button>
        </Section>
      </div>

      <aside className="flex flex-col gap-6 xl:sticky xl:top-[86px] xl:self-start">
        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-[15px] font-bold text-ink">Глазами работодателя</h2>
            <div className="flex rounded-full bg-surface-muted p-0.5 text-[12.5px] font-semibold" role="tablist" aria-label="Режим предпросмотра">
              {(["before", "after"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={preview === m}
                  onClick={() => setPreview(m)}
                  className={cx("rounded-full px-3 py-1", preview === m ? "bg-surface text-ink shadow-card" : "text-ink-muted")}
                >
                  {m === "before" ? "До раскрытия" : "После"}
                </button>
              ))}
            </div>
          </div>
          <div className="p-5">
            <div className="flex items-center gap-3">
              <span className={cx("grid size-12 place-items-center rounded-full text-[17px] font-bold", view.anonymous ? "bg-brass-soft text-brass-ink" : "bg-brand-50 text-brand-900")} aria-hidden>
                {view.mark}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[17px] font-bold text-ink">{view.anonymous ? `Специалист «${view.name}»` : view.name}</p>
                <p className="truncate text-[13px] text-ink-muted">{view.headline}</p>
              </div>
            </div>
            <dl className="mt-4 flex flex-col gap-2.5 text-[13px]">
              <div>
                <dt className="text-ink-subtle">Опыт</dt>
                <dd className="text-ink">{view.experience.map((x) => `${x.title}, ${x.where}${x.when ? ` (${x.when})` : ""}`).join("; ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Образование</dt>
                <dd className="text-ink">{view.education.map((x) => x.title).join("; ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Подтверждено навыков</dt>
                <dd className="text-ink">{Object.values(self.skillEvidence).filter((x) => x === "confirmed").length} экзаменом в Guestra Academy</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Рекомендации</dt>
                <dd className="text-ink">{view.endorsements.length ? (view.anonymous ? `${view.endorsements.length}, тексты скрыты` : view.endorsements.map((e) => e.source).join(", ")) : "нет"}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Контакты</dt>
                <dd className="text-ink">{view.contacts ? [view.contacts.phone, view.contacts.email].filter(Boolean).join(", ") : "скрыты"}</dd>
              </div>
            </dl>
            {preview === "after" && t.visibility === "anonymous" && <p className="mt-4 text-[12.5px] text-ink-subtle">Так вас увидит только компания, которой вы откроете профиль в чате.</p>}
          </div>
        </Panel>

        <Panel className="p-5">
          <h2 className="text-[15px] font-bold text-ink">Хочу здесь работать</h2>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">Видно только вам. Сообщим, когда откроется подходящая роль.</p>
          {t.wishlistEmployerIds.length === 0 ? (
            <p className="mt-3 text-[13.5px] text-ink-muted">Пока пусто — добавьте компанию на её странице.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {t.wishlistEmployerIds.map((id) => {
                const e = employers.find((x) => x.id === id);
                if (!e) return null;
                return (
                  <li key={id} className="flex items-center justify-between gap-2 text-[14px]">
                    <Link to={`/talent/company/${id}`} className="font-semibold text-ink hover:underline">
                      {e.name}
                    </Link>
                    <button type="button" onClick={() => toggleWishlist(id)} aria-label={`Убрать ${e.name}`} className="grid size-7 place-items-center rounded-full text-ink-subtle hover:bg-surface-sunken hover:text-ink">
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </aside>

      <RequestEndorsement open={reqOpen} onOpenChange={setReqOpen} />
    </div>
  );
}

function ToolsInput({ tools, onChange }: { tools: string[]; onChange: (t: string[]) => void }) {
  const [v, setV] = useState("");
  const add = () => {
    const x = v.trim();
    if (x && !tools.includes(x)) onChange([...tools, x]);
    setV("");
  };
  return (
    <div className="mt-5">
      <p className="mb-2 text-[13.5px] font-semibold text-ink">Системы: PMS, CRM, POS</p>
      <div className="flex flex-wrap gap-1.5">
        {tools.map((x) => (
          <span key={x} className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px] font-semibold text-ink">
            {x}
            <button type="button" onClick={() => onChange(tools.filter((y) => y !== x))} aria-label={`Удалить ${x}`} className="text-ink-subtle hover:text-danger">
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} placeholder="Например, Opera PMS" className={cx(field, "min-w-0 max-w-[260px] flex-1")} />
        <Button variant="secondary" onClick={add} className="shrink-0">
          Добавить
        </Button>
      </div>
    </div>
  );
}

function RequestEndorsement({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const request = useApp((x) => x.requestEndorsement);
  const exp = useApp((x) => x.profile.experience);
  const [author, setAuthor] = useState("");
  const [role, setRole] = useState("");
  const [orgIdx, setOrgIdx] = useState(0);
  const [kind, setKind] = useState<EndorsementKind>("recommendation");
  const org = exp[orgIdx];
  const valid = author.trim().length > 1 && role.trim().length > 1 && !!org;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Запросить рекомендацию"
      description="Автор получит запрос и сам решит, что написать. Рекомендация появится после его подтверждения."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button
            disabled={!valid}
            onClick={() => {
              request({ author: author.trim(), authorRole: role.trim(), org: org.company, orgType: org.companyType ?? "Отель", kind });
              setAuthor("");
              setRole("");
              onOpenChange(false);
            }}
          >
            Отправить запрос
          </Button>
        </>
      }
    >
      <div className="grid gap-3 text-[14px] sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Кто подтверждает</span>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Имя и первая буква фамилии" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Должность автора</span>
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Например, руководитель смены" className={field} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Где работали вместе</span>
          <select value={orgIdx} onChange={(e) => setOrgIdx(Number(e.target.value))} className={field}>
            {exp.map((x, i) => (
              <option key={x.id} value={i}>
                {x.company}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Что подтвердить</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as EndorsementKind)} className={field}>
            {(Object.keys(ENDORSEMENT_LABEL) as EndorsementKind[]).map((k) => (
              <option key={k} value={k}>
                {ENDORSEMENT_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </Modal>
  );
}

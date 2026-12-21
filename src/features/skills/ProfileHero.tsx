import { useState } from "react";
import { useNavigate } from "react-router";
import { Check, EyeOff, FileText, MapPin, PenLine } from "@/ui/icons";
import { useApp } from "@/store/store";
import { skillById } from "@/data/skills";
import { employerById } from "@/data/hiring";
import { skillStates } from "@/engine/derive";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { employerView } from "@/engine/talent";
import { LEARNER_ID } from "@/data/org";
import { Button, cx } from "@/ui/primitives";
import { Orb } from "@/ui/Orb";
import { AVAILABILITY_META } from "./ProfileEditorAndCv";

/*
 * Personal page hero — docs/redesign/PLAN.md §4.5.
 * «Вижу я» shows the real profile; «Видят компании» renders employerView() — the same function companies get,
 * so the preview cannot drift from what is actually shown.
 */
export function ProfileHero({ certificates }: { certificates: number }) {
  const navigate = useNavigate();
  const onTab = (t: string) => navigate(`/skills/${t}`);
  const s = useApp();
  const [lens, setLens] = useState<"me" | "them">("me");
  const candidate = learnerAsTalentCandidate(s);
  const view = employerView(candidate);
  const t = s.profile.talent;
  const states = skillStates(s, LEARNER_ID);
  const av = AVAILABILITY_META[s.profile.availability];
  const confirmed = states.filter((x) => x.status === "confirmed");
  const them = lens === "them";
  const hidden = s.profile.availability === "not_looking";


  return (
    <section aria-label="Профиль" className="overflow-hidden rounded-[32px] bg-surface shadow-card">
      <div className="relative h-[132px] overflow-hidden bg-video-bg md:h-[168px]">
        <img src="/assets/photos/dining-evening.webp" alt="" className={cx("size-full object-cover transition-[filter,transform] duration-500", them && "scale-105 blur-[14px]")} />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/25" aria-hidden />
        <div role="radiogroup" aria-label="Чей взгляд" className="glass absolute right-3 top-3 flex rounded-full p-1">
          {(
            [
              { v: "me", label: "Вижу я" },
              { v: "them", label: "Видят компании" },
            ] as const
          ).map((o) => (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={lens === o.v}
              onClick={() => setLens(o.v)}
              className={cx("h-8 rounded-full px-3.5 text-[13px] font-semibold transition-colors", lens === o.v ? "bg-brand-900 text-on-brand" : "text-ink")}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 pb-6 md:px-8">
        <div className="-mt-12 flex items-end justify-between gap-3 md:-mt-14">
          <Orb size={104} follow className="ring-4 ring-surface md:!size-[120px]">
            {them && view.anonymous && <EyeOff className="size-7 text-ink/70" aria-hidden />}
          </Orb>
          <div className="flex gap-2 pb-1">
            <Button variant="secondary" size="sm" icon={PenLine} onClick={() => onTab("edit")} aria-label="Изменить профиль">
              <span className="hidden sm:inline">Изменить</span>
            </Button>
            <Button size="sm" icon={FileText} onClick={() => onTab("cv")}>
              Резюме
            </Button>
          </div>
        </div>

        <div className="mt-3 anim-pop-in" key={lens}>
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight text-ink md:text-[34px]">
            {them ? (view.anonymous ? `«${view.name}»` : view.name) : s.profile.fullName}
          </h1>
          <p className="mt-0.5 text-[15px] text-ink-muted">{them ? view.headline : s.profile.headline}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-subtle">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-4" aria-hidden />
              {them ? view.city : s.profile.city}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={cx("size-2 rounded-full", hidden ? "bg-ink-subtle" : "bg-success")} aria-hidden />
              {av.label}
            </span>
          </p>
          {them && (
            <p className="mt-3 rounded-[16px] bg-surface-muted px-4 py-3 text-[13.5px] text-ink-muted">
              {hidden
                ? "Сейчас компании тебя не видят: поиск выключен."
                : view.anonymous
                  ? "Имя, контакты и места работы скрыты. Ты откроешь их сам — одной компании, в чате."
                  : "Профиль виден с именем. Контакты — только после взаимного интереса."}
              {t.excludedEmployerIds.length > 0 && !hidden && (
                <> Не видят: {t.excludedEmployerIds.map((id) => employerById[id]?.name).filter(Boolean).join(", ")}.</>
              )}
            </p>
          )}
        </div>

        {/* what companies see: confirmed skills only, in the mask colour */}
        {them && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {confirmed.map((x) => (
              <li key={x.skillId} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink">
                <Check className="size-3.5" weight="bold" aria-hidden />
                {skillById[x.skillId]?.name}
              </li>
            ))}
            {confirmed.length === 0 && <li className="text-[13.5px] text-ink-subtle">Пока нет подтверждённых навыков — нет данных для компаний.</li>}
            <li className="text-[13px] text-ink-subtle self-center">
              {certificates > 0 && `+ ${certificates} ${certificates === 1 ? "сертификат" : certificates <= 4 ? "сертификата" : "сертификатов"}`}
            </li>
          </ul>
        )}
      </div>
    </section>
  );
}

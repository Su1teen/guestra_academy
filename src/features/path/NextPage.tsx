import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { stepAfter, type JourneyId } from "@/engine/journey";
import { STEP_PHOTO, useJourney } from "@/features/discover/JourneyCard";
import { Stage, StageSteps } from "@/features/discover/Stage";
import { useDocs } from "@/features/documents/docsStore";
import { Confetti } from "@/features/progress/Celebrate";
import { reduced } from "@/features/start/chat";
import { usePath } from "./pathStore";
import { WaterOrb } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { ArrowRight, Clock } from "@/ui/icons";

const HEAD: Record<JourneyId, string> = {
  profile: "Узнаем, что тебе подходит",
  cv: "Теперь резюме",
  day: "Теперь попробуй профессию",
  docs: "Хочешь открыть больше вакансий?",
  jobs: "Осталось выбрать работу",
};

/** Перебивка между шагами пути: что позади, что дальше и сколько займёт. Одна кнопка, без прыжков из экрана в экран. */
export function NextPage() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const hasAccount = usePath((s) => !!s.account);
  const { steps } = useJourney();
  const docs = useDocs((s) => s.granted.length > 0);
  const id = params.get("after") as JourneyId;
  const past = steps.find((s) => s.id === id);
  const next = past && stepAfter(steps, id);
  const [cheer, setCheer] = useState(!reduced() && !!past?.done);
  useEffect(() => {
    const t = window.setTimeout(() => setCheer(false), 2600);
    return () => clearTimeout(t);
  }, []);
  if (!hasAccount) return <Navigate to="/start" replace />;
  if (!next) return <Navigate to="/talent?tab=match" replace />;
  const said: Record<JourneyId, string> = {
    profile: "Портрет готов",
    cv: "Резюме готово",
    day: "Смена позади",
    docs: docs ? "Справки подключены" : "Можно и без справок",
    jobs: "Отклик отправлен",
  };
  return (
    <Stage
      photo={STEP_PHOTO[next.id]}
      aside={<StageSteps items={steps.map((s) => ({ id: s.id, label: s.title, meta: s.done ? undefined : s.time, state: s.id === next.id ? "now" : s.done ? "done" : "next" }))} />}
    >
      <main className="anim-screen mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 lg:justify-center">
        <div className="-mx-5 h-[36dvh] min-h-[180px] overflow-hidden rounded-b-[32px] bg-video-bg lg:hidden">
          <img src={STEP_PHOTO[next.id]} alt="" className="anim-photo-in size-full object-cover" />
        </div>
        <div className="relative pt-6 pb-8 lg:pt-0">
          {cheer && <Confetti />}
          <div className="flex items-center gap-3">
            <WaterOrb size={52} face interactive={false} mood={cheer ? "celebrate" : "happy"} className="shrink-0" />
            <p className="anim-bubble-pop rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-2.5 text-[16.5px] font-semibold shadow-card">{past.done || id === "docs" ? said[id] : "Идём дальше"}</p>
          </div>
          <h1 className="anim-rise mt-7 font-display text-[38px] leading-[1.04] font-bold tracking-tight text-balance sm:text-[52px]" style={{ animationDelay: "160ms" }}>{HEAD[next.id]}</h1>
          <p className="anim-rise mt-4 max-w-[44ch] text-[17.5px] leading-relaxed text-ink-muted" style={{ animationDelay: "260ms" }}>{next.text}.</p>
          {next.time && <p className="anim-rise mt-3 inline-flex items-center gap-2 text-[16.5px] font-semibold" style={{ animationDelay: "320ms" }}><Clock className="size-5" aria-hidden />{next.time}</p>}
          <div className="mt-6 flex max-w-[320px] gap-1.5" role="img" aria-label={`Пройдено шагов: ${steps.filter((s) => s.done).length} из ${steps.length}`}>
            {steps.map((s) => <span key={s.id} className={cx("h-2 flex-1 overflow-hidden rounded-full", s.done && s.id !== id ? "bg-ink" : "bg-line-strong")}>{s.done && s.id === id && <span className="anim-fill block h-full rounded-full bg-accent" />}</span>)}
          </div>
        </div>
        <div className="sticky bottom-0 -mx-5 mt-auto flex flex-col gap-1 bg-canvas/85 px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-xl sm:flex-row-reverse lg:static lg:mt-0 lg:bg-transparent lg:backdrop-blur-none">
          <Button size="lg" className="sm:flex-1" iconRight={ArrowRight} onClick={() => nav(next.to)}>{next.cta}</Button>
          <Link to="/path" className="grid min-h-12 place-items-center rounded-full px-6 text-[15.5px] font-semibold text-ink-muted hover:text-ink">Позже</Link>
        </div>
      </main>
    </Stage>
  );
}

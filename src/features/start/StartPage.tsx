import { LangSwitch } from "@/i18n/LangSwitch";
import { Stage, StageSteps } from "@/features/discover/Stage";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft } from "@/ui/icons";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { resetAll } from "@/features/discover/resetAll";
import { AGES, COURSES, SUBJECTS, isStudying, stagesFor, type AgeBand } from "@/data/discovery";
import { FIRST_OPEN_KEY } from "./firstOpen";
import { signInReturning } from "./returning";
import { peerByCode } from "@/engine/friends";
import { useSocial } from "@/features/friends/socialStore";
import { Ask, Chips, NextBar, reduced, replyHoldMs, type EchoMsg } from "./chat";

/**
 * Entry (phase 18d): name → age, then study or work depending on it → level 1 of «Открытия». Two short screens, few choices.
 * No phone, code or birth year (owner, 21.12.2026). Spec: docs/research/proforientation/02-milestones.md §2.
 */

type Stage = "intro" | "name" | "study";
const STEPS: Stage[] = ["name", "study"];

export function StartPage() {
  const nav = useNavigate();
  const st = usePath();
  const d = useDiscovery();
  const updateProfile = useApp((s) => s.updateProfile);
  const resumeAt = (): Stage => (st.stage && STEPS.includes(st.stage as Stage) ? (st.stage as Stage) : "study");
  const [stage, setStageLocal] = useState<Stage>("intro");
  const [echo, setEcho] = useState<EchoMsg | null>(null);
  useEffect(() => localStorage.setItem(FIRST_OPEN_KEY, "1"), []);

  const go = (s: Stage) => {
    setEcho(null);
    setStageLocal(s);
    st.setStage(s === "intro" ? undefined : s);
    window.scrollTo({ top: 0 });
  };
  const flow = () => STEPS;
  const next = () => {
    const f = flow();
    const i = f.indexOf(stage);
    if (i >= 0 && i < f.length - 1) go(f[i + 1]);
    else begin();
  };
  const back = () => {
    const f = flow();
    const i = f.indexOf(stage);
    if (i > 0) go(f[i - 1]);
    else go("intro");
  };
  const answer = (you: string | undefined, coach: string) => {
    setEcho({ you, coach });
    window.setTimeout(next, replyHoldMs(coach));
  };
  /** The entry ends at level 1: the first result comes in under two minutes. */
  const begin = () => {
    st.setStage(undefined);
    nav("/discover/spark");
  };

  const name = st.account?.name ?? "";
  const stepIndex = flow().indexOf(stage);

  return (
    <Entry
      intro={stage === "intro"}
      at={stepIndex}
      header={
        stage !== "intro" && (
          <>
            <button type="button" onClick={back} aria-label="Назад" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
              <ArrowLeft className="size-5" />
            </button>
            <ol className="flex flex-1 gap-1.5" aria-label="Знакомство">
              {flow().map((s, i) => (
                <li key={s} className="flex-1" aria-current={i === stepIndex ? "step" : undefined}>
                  <span className={cx("block h-1 rounded-full transition-colors duration-500", i < stepIndex ? "bg-ink" : i === stepIndex ? "bg-accent" : "bg-line-strong")} />
                </li>
              ))}
            </ol>
            <span className="w-10 shrink-0 text-right text-[12.5px] font-semibold tabular-nums text-ink-subtle">{stepIndex + 1}/{flow().length}</span>
          </>
        )
      }
    >

      {stage === "intro" && (
        <Intro
          hasAccount={!!st.account}
          onStart={() => go(st.account ? resumeAt() : "name")}
          onLogin={() => {
            // A returning person on a new device: their account, levels and path come back.
            signInReturning();
            nav("/");
          }}
          onRestart={resetAll}
          onHome={() => nav("/")}
          resumable={!!st.account && !d.done.spark}
          onResume={() => (st.stage ? go(resumeAt()) : begin())}
        />
      )}

      {stage !== "intro" && (
        <main key={stage} className="anim-screen mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[640px] flex-col px-5 pt-8 pb-10 lg:pt-[12vh]">
          {stage === "name" && (
            <NameStep
              onNext={(n) => {
                st.setAccount({ name: n, consentEmployers: false, at: new Date().toISOString() });
                // Skills stay under the mask until the person opens them; the portrait never goes to employers.
                const profile = useApp.getState().profile;
                updateProfile({ availability: "not_looking", talent: { ...profile.talent, visibility: "anonymous" } });
                const inv = peerByCode(new URLSearchParams(location.search).get("invite") ?? "");
                if (inv) {
                  useSocial.getState().addFriend(inv.id);
                  useSocial.getState().patch({ invitedBy: inv.id });
                }
                go("study");
              }}
            />
          )}
          {stage === "study" && <StudyStep name={name} echo={echo} onNext={answer} />}
        </main>
      )}
    </Entry>
  );
}

/** Первый экран — на всё окно; вопросы — сцена с фото и маршрутом слева на ПК. */
function Entry({ intro, at, header, children }: { intro: boolean; at: number; header: ReactNode; children: ReactNode }) {
  if (intro) return <div className="relative min-h-dvh overflow-x-clip bg-canvas text-ink"><LangSwitch className="absolute top-4 right-4 z-10 shadow-card" />{children}</div>;
  const steps = ["Имя", "Пара слов о тебе", "Интересы и ценности", "Резюме", "Один день в профессии", "Вакансии"];
  return (
    <Stage
      photo={at === 0 ? "/assets/photos/stock-lobby-bright.webp" : "/assets/jobs/street-terrace.webp"}
      header={header}
      aside={
        <>
          <p className="mb-3 font-display text-[28px] leading-[1.06] font-bold tracking-tight">Что будет дальше</p>
          <StageSteps items={steps.map((label, i) => ({ id: label, label, state: i < at ? "done" : i === at ? "now" : "next" }))} />
        </>
      }
    >
      {children}
    </Stage>
  );
}

function NameStep({ onNext }: { onNext: (name: string) => void }) {
  const [n, setN] = useState(usePath.getState().account?.name ?? "");
  const ok = n.trim().length >= 2;
  return (
    <Ask lines={["Привет! Я Coach.", "Давай узнаем, кем тебе интересно стать. Пара минут — и первый результат.", "Как тебя зовут?"]} echo={null}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onNext(n.trim());
        }}
      >
        <label className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold text-ink-muted">Имя</span>
          <input
            autoFocus
            value={n}
            onChange={(e) => setN(e.target.value.slice(0, 40))}
            autoComplete="given-name"
            placeholder="Например, Дана"
            className="h-14 rounded-[18px] bg-surface px-4 text-[17px] text-ink shadow-card outline-none placeholder:text-ink-subtle focus-visible:ring-3 focus-visible:ring-accent"
          />
        </label>
        <p className="text-[13px] leading-snug text-ink-subtle">Ответы видишь только ты, работодатели — нет.</p>
        <div className="flex justify-end">
          <Button size="lg" type="submit" disabled={!ok}>
            Дальше
          </Button>
        </div>
      </form>
    </Ask>
  );
}

function StudyStep({ name, echo, onNext }: { name: string; echo: EchoMsg | null; onNext: (you: string | undefined, coach: string) => void }) {
  const d = useDiscovery();
  const st = usePath();
  const [subject, setSubject] = useState(d.subject ?? "");
  const age = AGES.find((a) => a === d.age);
  const stages = age ? stagesFor(age) : [];
  const stage = stages.find((s) => s.v === d.stage);
  const needsCourse = d.stage === "college" || d.stage === "uni";
  const ok = !!stage && (!needsCourse || (!!d.course && !!subject.trim()));
  return (
    <Ask lines={[name ? `${name}, приятно познакомиться!` : "Приятно познакомиться!", "Сколько тебе лет?"]} echo={echo}>
      <Chips
        options={AGES.map((a) => ({ v: a, label: a }))}
        value={age ? [age] : []}
        onChange={(v) => {
          const next = v.filter((x) => x !== age)[0] as AgeBand | undefined;
          // Другая ветка — прежний ответ про занятие к ней может не относиться.
          if (next) d.patch({ age: next, stage: stagesFor(next).some((s) => s.v === d.stage) ? d.stage : undefined });
        }}
      />
      {age && (
        <section className="anim-screen flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold text-ink-muted">Чем сейчас занимаешься?</h2>
          <Chips options={stages} value={stage ? [stage.v] : []} onChange={(v) => d.patch({ stage: v.filter((x) => x !== d.stage)[0] ?? d.stage, course: undefined })} />
        </section>
      )}
      {needsCourse && (
        <section className="anim-screen flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold text-ink-muted">Курс</h2>
          <Chips options={COURSES.map((c) => ({ v: c, label: `${c} курс` }))} value={d.course ? [d.course] : []} onChange={(v) => d.patch({ course: v.filter((x) => x !== d.course)[0] ?? d.course })} />
        </section>
      )}
      {needsCourse && (
        <section className="anim-screen flex flex-col gap-3">
          <label htmlFor="subject" className="text-[14px] font-semibold text-ink-muted">
            Что изучаешь?
          </label>
          <input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value.slice(0, 80))}
            placeholder="Например: гостиничное дело"
            className="h-13 rounded-[18px] bg-surface px-4 py-3 text-[16px] text-ink shadow-card outline-none placeholder:text-ink-subtle focus-visible:ring-3 focus-visible:ring-accent"
          />
          <div className="flex flex-wrap gap-1.5">
            {SUBJECTS.filter((x) => x !== subject).map((x) => (
              <button key={x} type="button" onClick={() => setSubject(x)} className="h-9 rounded-full bg-surface-muted px-3 text-[13.5px] font-semibold text-ink-muted hover:text-ink">
                {x}
              </button>
            ))}
          </div>
        </section>
      )}
      {stage?.v === "school" && <p className="text-[13.5px] text-ink-subtle">Покажи потом результат родителям — решать вместе проще.</p>}
      <NextBar
        disabled={!ok}
        label="Поехали"
        onNext={() => {
          const subj = needsCourse ? subject.trim() : "";
          d.patch({ subject: subj || undefined });
          st.setPortrait({ field: subj || undefined, year: needsCourse ? d.course : undefined, status: isStudying(stage!.v) ? "study" : "work" });
          const label = [age, stage?.label, needsCourse && d.course && `${d.course} курс`, subj].filter(Boolean).join(", ");
          onNext(label, "Поехали! Первый раздел — 12 вопросов. Отвечай сердцем, а не головой.");
        }}
      />
    </Ask>
  );
}

// ── Intro ───────────────────────────────────────────────────────────────────

function Intro(props: { hasAccount: boolean; resumable: boolean; onStart: () => void; onLogin: () => void; onRestart: () => void; onResume: () => void; onHome: () => void }) {
  const invitedBy = peerByCode(new URLSearchParams(location.search).get("invite") ?? "")?.name;
  const word = "Guestra";
  // The drop falls in, says hi with a hop, then breathes; a tap makes it jump.
  const [mood, setMood] = useState<OrbMood>(reduced() ? "idle" : "happy");
  useEffect(() => {
    if (reduced()) return;
    const t = window.setTimeout(() => setMood("idle"), 3200);
    return () => clearTimeout(t);
  }, []);
  const poke = () => {
    if (reduced()) return;
    setMood("celebrate");
    window.setTimeout(() => setMood("idle"), 1800);
  };
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70 [background:radial-gradient(60%_45%_at_50%_38%,color-mix(in_srgb,var(--color-accent)_22%,transparent),transparent_70%)]" />
      <div className="relative flex flex-col items-center text-center">
        <div className="relative">
          <button type="button" onClick={poke} aria-label="Coach" className="anim-drop-in block rounded-full outline-none focus-visible:ring-3 focus-visible:ring-accent">
            <WaterOrb size={200} interactive={false} mood={mood} face level={0.46} />
          </button>
          <span aria-hidden className="anim-bubble-pop absolute -top-2 -right-10 rounded-[18px] rounded-bl-[6px] bg-surface px-3.5 py-2 text-[15px] font-semibold text-ink shadow-card sm:-right-14" style={{ animationDelay: "950ms" }}>
            Привет!
          </span>
        </div>
        <h1 className="mt-6 font-display text-[56px] leading-none font-bold tracking-[-0.04em] sm:text-[76px]" aria-label={word}>
          {word.split("").map((ch, i) => (
            <span key={i} aria-hidden className="anim-letter" style={{ animationDelay: `${450 + i * 70}ms` }}>
              {ch}
            </span>
          ))}
        </h1>
        <p className="anim-bubble mt-4 max-w-[30ch] text-[17px] text-ink-muted" style={{ animationDelay: "1050ms" }}>
          Найди своё место в сервисе. Мы проведём.
        </p>
        {invitedBy && (
          <p className="anim-bubble mt-4 rounded-full bg-surface px-4 py-2 text-[15px] font-semibold shadow-card" style={{ animationDelay: "1200ms" }}>
            Приглашение от: {invitedBy}
          </p>
        )}
        <div className="anim-bubble mt-9 flex w-full max-w-[340px] flex-col gap-2" style={{ animationDelay: "1300ms" }}>
          {props.hasAccount ? (
            <>
              {props.resumable ? (
                <Button size="lg" onClick={props.onResume}>
                  Продолжить знакомство
                </Button>
              ) : (
                <Button size="lg" onClick={props.onHome}>
                  На главную
                </Button>
              )}
              <Button size="lg" variant="ghost" onClick={props.onRestart}>
                Пройти знакомство заново
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" onClick={props.onStart}>
                Начать
              </Button>
              <Button size="lg" variant="ghost" onClick={props.onLogin}>
                У меня уже есть аккаунт
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}


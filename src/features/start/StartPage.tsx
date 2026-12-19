import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Check, Heart, X } from "@/ui/icons";
import { WaterOrb, type OrbMood } from "@/ui/WaterOrb";
import { Button, cx } from "@/ui/primitives";
import { useApp } from "@/store/store";
import { usePath } from "@/features/path/pathStore";
import { archetypeOf } from "@/engine/path";
import { FIELDS, GOALS, INSTITUTIONS, INTERESTS, LANGUAGES, LANG_LEVELS, LANG_LEVEL_HINT, PAIRS, PROFESSION_CARDS, SITUATION, STATUS_OPTIONS, YEARS } from "@/data/paths";
import { Reveal } from "./Reveal";
import { FIRST_OPEN_KEY } from "./firstOpen";
import { signInReturning } from "./returning";
import { peerByCode } from "@/engine/friends";
import { useSocial } from "@/features/friends/socialStore";

/**
 * Entry: animated start → phone and code → name, year, consents → «Знакомство» in three blocks → reveal.
 * Product spec: docs/research/retention/03-onboarding.md, 04-vision.md §1.
 */

type Stage = "intro" | "phone" | "code" | "me" | "status" | "study" | "goals" | "langs" | "interests" | "pairs" | "situation" | "tempo" | "cards" | "reveal";
const FLOW: Stage[] = ["status", "study", "goals", "langs", "interests", "pairs", "situation", "tempo", "cards"];
const BLOCK: Partial<Record<Stage, number>> = { status: 0, study: 0, goals: 0, langs: 0, interests: 0, pairs: 1, situation: 1, tempo: 1, cards: 2 };
const BLOCK_NAMES = ["О тебе", "Как ты действуешь", "Что тебе интересно"];
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const fmtPhone = (d: string) => {
  const x = d.padEnd(10, "_");
  return `+7 (${x.slice(0, 3)}) ${x.slice(3, 6)}-${x.slice(6, 8)}-${x.slice(8, 10)}`;
};

export function StartPage() {
  const nav = useNavigate();
  const st = usePath();
  const updateProfile = useApp((s) => s.updateProfile);
  const profileLangs = useApp((s) => s.profile.languages);
  const [stage, setStageLocal] = useState<Stage>(() => (st.account && st.stage && st.stage !== "reveal" ? (st.stage as Stage) : st.account && st.portraitDone && st.stage === "reveal" ? "reveal" : "intro"));
  const [login, setLogin] = useState(false);
  const [phone, setPhone] = useState(st.account?.phone ?? "");
  const [echo, setEcho] = useState<{ you?: string; coach: string } | null>(null);
  useEffect(() => localStorage.setItem(FIRST_OPEN_KEY, "1"), []);

  const go = (s: Stage) => {
    setEcho(null);
    setStageLocal(s);
    if (FLOW.includes(s) || s === "reveal") st.setStage(s);
    window.scrollTo({ top: 0 });
  };
  /** Read the status from the store at call time: the answer was saved a moment ago. */
  const flowNow = () => {
    const status = usePath.getState().portrait.status;
    return FLOW.filter((s) => s !== "study" || status === "study" || status === "both");
  };
  const next = () => {
    const flow = flowNow();
    const i = flow.indexOf(stage);
    if (i >= 0 && i < flow.length - 1) go(flow[i + 1]);
    else if (stage === "cards") finish();
  };
  const back = () => {
    const flow = flowNow();
    const i = flow.indexOf(stage);
    if (i > 0) go(flow[i - 1]);
    else if (stage === "status") go("me");
    else if (stage === "me" || stage === "code") go("phone");
    else go("intro");
  };
  /** Echo the answer, let Coach react, then move on. */
  const answer = (you: string | undefined, coach: string) => {
    setEcho({ you, coach });
    window.setTimeout(next, replyHoldMs(coach));
  };

  const finish = () => {
    const p = usePath.getState().portrait;
    const result = archetypeOf(p);
    st.finishPortrait(result);
    const add = p.languages
      .map((l) => LANGUAGES.find((x) => x.v === l.code))
      .filter((x): x is (typeof LANGUAGES)[number] => !!x)
      .filter((x) => !profileLangs.some((pl) => pl.startsWith(x.label)))
      .map((x) => `${x.label} (${LANG_LEVELS[p.languages.find((l) => l.code === x.v)!.level].toLowerCase()})`);
    if (add.length) updateProfile({ languages: [...profileLangs, ...add] });
    go("reveal");
  };

  if (stage === "reveal") return <Reveal onDone={() => { st.setStage(undefined); nav("/path/tree"); }} />;

  const block = BLOCK[stage];
  const name = st.account?.name ?? "";

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-canvas text-ink">
      {stage !== "intro" && (
        <header className="fixed inset-x-0 top-0 z-20 bg-canvas/80 backdrop-blur-xl">
          <div className="mx-auto flex h-14 w-full max-w-[640px] items-center gap-3 px-4">
            <button type="button" onClick={back} aria-label="Назад" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink">
              <ArrowLeft className="size-5" />
            </button>
            {block !== undefined ? (
              <ol className="flex min-w-0 flex-1 gap-1.5" aria-label="Знакомство">
                {BLOCK_NAMES.map((b, i) => (
                  <li key={b} className="min-w-0 flex-1" aria-current={i === block ? "step" : undefined}>
                    <span className={cx("block h-1 rounded-full transition-colors duration-500", i < block ? "bg-ink" : i === block ? "bg-accent" : "bg-line-strong")} />
                    <span className={cx("mt-1.5 block truncate text-[11.5px] font-semibold", i === block ? "text-ink" : "text-ink-subtle")}>{b}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="flex-1 text-[14px] font-semibold text-ink-muted">{login ? "Вход" : "Регистрация"}</p>
            )}
            {block !== undefined && (
              <button type="button" onClick={() => (stage === "cards" ? finish() : next())} className="h-10 shrink-0 rounded-full px-3 text-[14px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
                Пропустить
              </button>
            )}
          </div>
        </header>
      )}

      {stage === "intro" && (
        <Intro
          hasAccount={!!st.account}
          onStart={() => go(st.account ? "status" : "phone")}
          onLogin={() => {
            setLogin(true);
            go("phone");
          }}
          onRestart={() => {
            st.restart();
            go("status");
          }}
          onHome={() => nav("/")}
          resumable={!!st.account && !!st.stage}
          onResume={() => go((st.stage as Stage) ?? "status")}
        />
      )}

      {stage !== "intro" && (
        <main key={stage} className="anim-screen mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 pb-10 pt-24">
          {stage === "phone" && (
            <PhoneStep
              login={login}
              phone={phone}
              onPhone={setPhone}
              onNext={() => go("code")}
            />
          )}
          {stage === "code" && (
            <CodeStep
              phone={phone}
              login={login}
              onChange={() => go("phone")}
              onOk={() => {
                if (login && st.account?.phone === phone) {
                  if (st.portraitDone) nav("/");
                  else go("status");
                } else if (login) {
                  // A returning person on a new device: their account and path come back, «Знакомство» is not repeated.
                  signInReturning(phone);
                  nav("/");
                } else go("me");
              }}
              notFound={false}
            />
          )}
          {stage === "me" && (
            <MeStep
              onNext={(a) => {
                st.setAccount({ ...a, phone, at: new Date().toISOString() });
                const inv = peerByCode(new URLSearchParams(location.search).get("invite") ?? "");
                if (inv) {
                  useSocial.getState().addFriend(inv.id);
                  useSocial.getState().patch({ invitedBy: inv.id });
                }
                go("status");
              }}
            />
          )}
          {stage === "status" && (
            <Ask lines={[name ? `${name}, приятно! Дальше — знакомство: три коротких блока, около двух минут.` : "Дальше — знакомство: три коротких блока, около двух минут.", "Ты сейчас…"]} echo={echo}>
              <Options
                options={STATUS_OPTIONS.map((o) => ({ v: o.v, label: o.label }))}
                value={st.portrait.status}
                onPick={(v, label) => {
                  st.setPortrait({ status: v });
                  answer(label, v === "exploring" ? "Отлично, как раз поищем вместе." : v === "work" ? "Понял. Значит, есть с чем сравнивать." : "Учёба — лучшее время пробовать.");
                }}
              />
            </Ask>
          )}
          {stage === "study" && <StudyStep onNext={next} />}
          {stage === "goals" && (
            <Ask lines={["Что тебе нужно сейчас? Можно несколько."]} echo={echo}>
              <Chips options={GOALS.map((g) => ({ v: g.v, label: g.label }))} value={st.portrait.goals} onChange={(goals) => st.setPortrait({ goals })} />
              <NextBar disabled={!st.portrait.goals.length} onNext={() => answer(GOALS.filter((g) => st.portrait.goals.includes(g.v)).map((g) => g.label).join(", "), "Запомнил. Под это и подберу путь.")} />
            </Ask>
          )}
          {stage === "langs" && <LangStep onNext={(label) => answer(label, "Языки в сервисе открывают двери. Отмечу в Паспорте.")} echo={echo} />}
          {stage === "interests" && (
            <Ask lines={["Что любишь вне учёбы и работы? Выбери от трёх."]} echo={echo}>
              <Chips options={INTERESTS.map((x) => ({ v: x, label: x }))} value={st.portrait.interests} onChange={(interests) => st.setPortrait({ interests })} />
              <NextBar
                hint={st.portrait.interests.length ? `Выбрано: ${st.portrait.interests.length}` : undefined}
                disabled={st.portrait.interests.length < 1}
                onNext={() => {
                  const top = st.portrait.interests.slice(0, 3);
                  answer(top.join(", "), `${top.join(" + ")}. Запомню 😉`);
                }}
              />
            </Ask>
          )}
          {stage === "pairs" && (
            <PairsStep
              echo={echo}
              onDone={(people) => answer(undefined, people ? "Интересно: тебя заряжают люди больше, чем порядок." : "Порядок и точность для тебя важнее суеты. Это редкость.")}
            />
          )}
          {stage === "situation" && (
            <Ask lines={[SITUATION.text]} echo={echo}>
              <Options
                stacked
                options={SITUATION.options.map((o) => ({ v: o.v, label: o.label }))}
                value={st.portrait.situation}
                onPick={(v, label) => {
                  st.setPortrait({ situation: v });
                  answer(label, "Хороший ход. Через пару дней дам похожий кейс — сравним.");
                }}
              />
            </Ask>
          )}
          {stage === "tempo" && <TempoStep echo={echo} onNext={(t) => answer(undefined, t > 60 ? "Тебе нужен драйв. Учту при выборе смены." : t < 40 ? "Спокойный ритм — тоже сила. Учту." : "Гибко — отлично, вариантов больше.")} />}
          {stage === "cards" && <CardsStep onDone={finish} />}
        </main>
      )}
    </div>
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
            Тебя позвал(а) {invitedBy}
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

// ── Coach chat bits ─────────────────────────────────────────────────────────

/** How long Coach "types" a line: longer lines take longer, within reason. */
const typeMs = (text: string) => Math.max(750, Math.min(1600, 500 + text.length * 16));
/** How long the screen holds after an answer: the person reads the reply before moving on. */
const replyHoldMs = (coach: string) => (reduced() ? 300 : 900 + 1800 + Math.min(coach.length * 20, 1200));

/** Words appear one after another, like speech. */
function Words({ text, base = 0 }: { text: string; base?: number }) {
  if (reduced()) return <>{text}</>;
  const words = text.split(/(\s+)/);
  let n = 0;
  return (
    <>
      {words.map((w, i) =>
        /^\s+$/.test(w) ? (
          w
        ) : (
          <span key={i} className="anim-word" style={{ animationDelay: `${base + Math.min(n++ * 38, 900)}ms` }}>
            {w}
          </span>
        ),
      )}
    </>
  );
}

function Dots() {
  return (
    <span className="anim-bubble-pop flex w-fit gap-1.5 rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-4 shadow-card" aria-label="Coach печатает">
      {[0, 1, 2].map((d) => (
        <span key={d} className="typing-dot size-1.5 rounded-full bg-ink-subtle" style={{ animationDelay: `${d * 170}ms` }} />
      ))}
    </span>
  );
}

function Ask({ lines, echo, children }: { lines: string[]; echo: { you?: string; coach: string } | null; children: ReactNode }) {
  const [shown, setShown] = useState(() => (reduced() ? lines.length : 0));
  useEffect(() => {
    if (reduced()) return;
    let i = 0;
    let t = 0;
    const tick = () => {
      i++;
      setShown(i);
      // a short beat to read, then the next line is typed
      if (i < lines.length) t = window.setTimeout(tick, 450 + typeMs(lines[i]));
    };
    t = window.setTimeout(tick, 250 + typeMs(lines[0]));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines.length]);
  const ready = shown >= lines.length;
  return (
    <section className="flex flex-1 flex-col">
      <h1 className="sr-only">{lines[lines.length - 1]}</h1>
      <div className="flex items-end gap-3" aria-live="polite">
        <WaterOrb size={44} mood={!ready ? "speaking" : echo ? "happy" : "idle"} face interactive={false} className="shrink-0" />
        <div className="flex min-w-0 flex-col gap-2">
          {lines.slice(0, shown).map((l, i) => (
            <p key={i} className="anim-bubble-pop w-fit max-w-[52ch] rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] leading-snug text-ink shadow-card sm:text-[17px]">
              <Words text={l} />
            </p>
          ))}
          {!ready && <Dots />}
        </div>
      </div>
      {echo ? <Echo echo={echo} /> : (
        <div className={cx("mt-7 flex flex-col gap-5 transition-[opacity,transform] duration-500", ready ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0")} aria-hidden={!ready}>
          {children}
        </div>
      )}
    </section>
  );
}

/** The person's answer, then Coach types and replies; the reply stays long enough to read. */
function Echo({ echo }: { echo: { you?: string; coach: string } }) {
  const [typed, setTyped] = useState(reduced());
  useEffect(() => {
    if (reduced()) return;
    const t = window.setTimeout(() => setTyped(true), 900);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="mt-6 flex flex-col gap-3" aria-live="polite">
      {echo.you && <p className="anim-bubble-pop-r ml-auto w-fit max-w-[44ch] rounded-[20px] rounded-br-[6px] bg-brand-900 px-4 py-3 text-[15px] text-on-brand">{echo.you}</p>}
      <div className="flex items-end gap-3">
        <span className="size-11 shrink-0" />
        {typed ? (
          <p className="anim-bubble-pop w-fit max-w-[52ch] rounded-[20px] rounded-bl-[6px] bg-surface px-4 py-3 text-[16px] text-ink shadow-card">
            <Words text={echo.coach} />
          </p>
        ) : (
          <span className="anim-fade" style={{ animationDelay: "250ms" }}>
            <Dots />
          </span>
        )}
      </div>
    </div>
  );
}

function Options({ options, value, onPick, stacked }: { options: { v: string; label: string }[]; value?: string; onPick: (v: string, label: string) => void; stacked?: boolean }) {
  return (
    <div className={cx("grid gap-2", stacked ? "grid-cols-1" : "grid-cols-2")}>
      {options.map((o, i) => (
        <button
          key={o.v}
          type="button"
          onClick={() => onPick(o.v, o.label)}
          aria-pressed={value === o.v}
          className={cx(
            "anim-bubble min-h-14 rounded-[18px] px-4 py-3 text-left text-[15.5px] font-semibold transition-[background-color,transform] duration-200 active:scale-[0.98]",
            value === o.v ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
          )}
          style={{ animationDelay: `${i * 50}ms` }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Chips({ options, value, onChange }: { options: { v: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o, i) => {
        const on = value.includes(o.v);
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o.v) : [...value, o.v])}
            className={cx(
              "anim-bubble inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors duration-200",
              on ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card hover:bg-surface-sunken",
            )}
            style={{ animationDelay: `${Math.min(i, 14) * 30}ms` }}
          >
            {on && <Check className="size-4" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function NextBar({ onNext, disabled, hint, label = "Дальше" }: { onNext: () => void; disabled?: boolean; hint?: string; label?: string }) {
  return (
    <div className="sticky bottom-4 mt-2 flex items-center justify-end gap-3">
      {hint && <span className="text-[13px] font-semibold text-ink-subtle">{hint}</span>}
      <Button size="lg" onClick={onNext} disabled={disabled}>
        {label}
      </Button>
    </div>
  );
}

// ── Registration ────────────────────────────────────────────────────────────

function PhoneStep({ login, phone, onPhone, onNext }: { login: boolean; phone: string; onPhone: (v: string) => void; onNext: () => void }) {
  const ok = /^7\d{9}$/.test(phone);
  return (
    <Ask lines={[login ? "С возвращением! Введи номер — пришлём код." : "Твой номер — это твой вход. Без паролей."]} echo={null}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onNext();
        }}
      >
        <label className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold text-ink-muted">Номер телефона</span>
          <input
            autoFocus
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={phone ? fmtPhone(phone) : ""}
            placeholder="+7 (7__) ___-__-__"
            onChange={(e) => {
              let d = e.target.value.replace(/\D/g, "");
              if (d.startsWith("7") && d.length > 10) d = d.slice(1);
              if (d.startsWith("8")) d = d.slice(1);
              onPhone(d.slice(0, 10));
            }}
            className="h-14 rounded-[18px] bg-surface px-5 font-display text-[22px] font-semibold tracking-[0.02em] tabular-nums text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent"
          />
        </label>
        <p className="text-[13px] text-ink-subtle">Номер видишь только ты. Работодатели его не получают, пока ты сам не откроешь профиль.</p>
        <NextBar label="Получить код" disabled={!ok} onNext={onNext} />
      </form>
    </Ask>
  );
}

function CodeStep({ phone, onOk, onChange, notFound, login }: { phone: string; login: boolean; onOk: () => void; onChange: () => void; notFound: boolean }) {
  const [code, setCode] = useState(["", "", "", ""]);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [left, setLeft] = useState(30);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const set = (i: number, v: string) => {
    const digits = v.replace(/\D/g, "");
    if (digits.length > 1) {
      const all = digits.slice(0, 4).split("");
      const nx = [0, 1, 2, 3].map((k) => all[k] ?? "");
      setCode(nx);
      refs.current[Math.min(all.length, 3)]?.focus();
      if (all.length === 4) window.setTimeout(onOk, 250);
      return;
    }
    const nx = [...code];
    nx[i] = digits;
    setCode(nx);
    if (digits && i < 3) refs.current[i + 1]?.focus();
    if (nx.every(Boolean)) window.setTimeout(onOk, 250);
  };
  return (
    <Ask lines={[`Отправили код на ${fmtPhone(phone)}`, ...(login && notFound ? ["Аккаунта с этим номером пока нет — после кода создадим."] : [])]} echo={null}>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-[14px] font-semibold text-ink-muted">Код из SMS</legend>
        <div className="flex gap-3">
          {code.map((c, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              autoFocus={i === 0}
              value={c}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Цифра ${i + 1}`}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !c && i > 0) refs.current[i - 1]?.focus();
              }}
              className="size-16 rounded-[18px] bg-surface text-center font-display text-[28px] font-bold tabular-nums text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent"
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-semibold">
          <button type="button" disabled={left > 0} onClick={() => setLeft(30)} className="text-ink-muted tabular-nums disabled:text-ink-subtle enabled:hover:text-ink">
            {left > 0 ? `Отправить ещё раз через 0:${String(left).padStart(2, "0")}` : "Отправить ещё раз"}
          </button>
          <button type="button" onClick={onChange} className="text-ink-muted hover:text-ink">
            Изменить номер
          </button>
        </div>
      </fieldset>
    </Ask>
  );
}

function MeStep({ onNext }: { onNext: (a: { name: string; birthYear?: number; consentEmployers: boolean }) => void }) {
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [consent, setConsent] = useState(false);
  const [employers, setEmployers] = useState(false);
  const y = Number(year);
  const yearOk = /^\d{4}$/.test(year) && y >= 1950 && y <= 2012;
  const minor = yearOk && 2026 - y < 18;
  const ok = name.trim().length > 0 && yearOk && consent;
  return (
    <Ask lines={["Код подошёл 👌", "Как к тебе обращаться?"]} echo={null}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onNext({ name: name.trim(), birthYear: y, consentEmployers: employers });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <label className="flex flex-col gap-2">
            <span className="text-[14px] font-semibold text-ink-muted">Имя</span>
            <input autoFocus value={name} maxLength={30} autoComplete="given-name" onChange={(e) => setName(e.target.value)} className="h-14 rounded-[18px] bg-surface px-5 text-[17px] font-semibold text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent" />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-[14px] font-semibold text-ink-muted">Год рождения</span>
            <input value={year} inputMode="numeric" maxLength={4} placeholder="2006" autoComplete="bday-year" onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} className="h-14 rounded-[18px] bg-surface px-5 text-[17px] font-semibold tabular-nums text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent" />
          </label>
        </div>
        {minor && <p className="anim-bubble text-[14px] text-ink-muted">Часть вакансий откроется с 18 лет. Учиться и пробовать — можно всё.</p>}
        <Toggle checked={consent} onChange={setConsent} label="Согласен(на) на обработку данных, чтобы Guestra подбирала обучение и работу" sub="Без этого сохранить путь не получится" />
        <Toggle checked={employers} onChange={setEmployers} label="Показывать мои навыки работодателям под маской" sub="Имя они увидят, только когда ты откроешь его сам. Можно включить позже" />
        <NextBar disabled={!ok} onNext={() => ok && onNext({ name: name.trim(), birthYear: y, consentEmployers: employers })} />
      </form>
    </Ask>
  );
}

function Toggle({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-[18px] bg-surface p-4 shadow-card">
      <input type="checkbox" checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={cx("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-accent", checked ? "bg-brand-900 text-on-brand" : "bg-surface-muted")}>
        {checked && <Check className="size-4" />}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[13px] text-ink-subtle">{sub}</span>
      </span>
    </label>
  );
}

// ── Блок «О тебе» ───────────────────────────────────────────────────────────

function StudyStep({ onNext }: { onNext: () => void }) {
  const st = usePath();
  const [q, setQ] = useState(st.portrait.institution ?? "");
  const [open, setOpen] = useState(false);
  const hits = q.trim() ? INSTITUTIONS.filter((x) => x.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 5) : [];
  return (
    <Ask lines={["Где учишься?"]} echo={null}>
      <div className="relative">
        <label className="sr-only" htmlFor="inst">
          Учебное заведение
        </label>
        <input
          id="inst"
          value={q}
          maxLength={120}
          placeholder="Начни вводить название"
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls="inst-list"
          aria-autocomplete="list"
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            st.setPortrait({ institution: e.target.value });
          }}
          className="h-14 w-full rounded-[18px] bg-surface px-5 text-[16px] font-semibold text-ink shadow-card outline-none focus-visible:ring-3 focus-visible:ring-accent"
        />
        {open && hits.length > 0 && (
          <ul id="inst-list" role="listbox" className="absolute inset-x-0 top-16 z-10 overflow-hidden rounded-[18px] bg-surface shadow-pop">
            {hits.map((h) => (
              <li key={h} role="option" aria-selected={h === q}>
                <button
                  type="button"
                  onClick={() => {
                    setQ(h);
                    setOpen(false);
                    st.setPortrait({ institution: h });
                  }}
                  className="w-full px-5 py-3 text-left text-[15px] hover:bg-surface-sunken"
                >
                  {h}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold text-ink-muted">Что изучаешь</span>
        <Chips options={FIELDS.map((f) => ({ v: f, label: f }))} value={st.portrait.field ? [st.portrait.field] : []} onChange={(v) => st.setPortrait({ field: v[v.length - 1] })} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold text-ink-muted">Курс</span>
        <Chips options={YEARS.map((f) => ({ v: f, label: f }))} value={st.portrait.year ? [st.portrait.year] : []} onChange={(v) => st.setPortrait({ year: v[v.length - 1] })} />
      </div>
      <NextBar onNext={onNext} />
    </Ask>
  );
}

function LangStep({ onNext, echo }: { onNext: (label: string) => void; echo: { you?: string; coach: string } | null }) {
  const st = usePath();
  const langs = st.portrait.languages;
  const toggle = (code: string) => st.setPortrait({ languages: langs.some((l) => l.code === code) ? langs.filter((l) => l.code !== code) : [...langs, { code, level: 1 }] });
  const level = (code: string, lv: number) => st.setPortrait({ languages: langs.map((l) => (l.code === code ? { ...l, level: lv } : l)) });
  return (
    <Ask lines={["На каких языках говоришь?"]} echo={echo}>
      <Chips options={LANGUAGES.map((l) => ({ v: l.v, label: l.label }))} value={langs.map((l) => l.code)} onChange={(v) => {
        const added = v.find((x) => !langs.some((l) => l.code === x));
        const removed = langs.find((l) => !v.includes(l.code));
        toggle((added ?? removed?.code)!);
      }} />
      {langs.length > 0 && (
        <ul className="flex flex-col gap-2">
          {langs.map((l) => (
            <li key={l.code} className="anim-bubble flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 rounded-[18px] bg-surface px-4 py-3 shadow-card">
              <span className="flex min-w-0 flex-col">
                <span className="text-[15px] font-semibold">{LANGUAGES.find((x) => x.v === l.code)?.label}</span>
                <span key={l.level} className="anim-why text-[12.5px] text-ink-subtle">{LANG_LEVEL_HINT[l.level]}</span>
              </span>
              <div role="radiogroup" aria-label={`Уровень: ${LANGUAGES.find((x) => x.v === l.code)?.label}`} className="flex rounded-full bg-surface-muted p-1">
                {LANG_LEVELS.map((name, i) => (
                  <button key={name} type="button" role="radio" aria-checked={l.level === i} onClick={() => level(l.code, i)} className={cx("h-8 rounded-full px-2.5 text-[13px] font-semibold transition-[color,background-color,box-shadow] duration-200 sm:px-3", l.level === i ? "bg-surface text-ink shadow-card" : "text-ink-subtle hover:text-ink")}>
                    {name}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <NextBar disabled={!langs.length} onNext={() => onNext(langs.map((l) => LANGUAGES.find((x) => x.v === l.code)?.label).join(", "))} />
    </Ask>
  );
}

// ── Блок «Как ты действуешь» ────────────────────────────────────────────────

function PairsStep({ onDone, echo }: { onDone: (people: boolean) => void; echo: { you?: string; coach: string } | null }) {
  const st = usePath();
  const [i, setI] = useState(0);
  const [leaving, setLeaving] = useState<"a" | "b" | null>(null);
  const pair = PAIRS[i];
  const pick = (side: "a" | "b") => {
    if (leaving || !pair) return;
    const pairs = { ...usePath.getState().portrait.pairs, [pair.id]: side };
    st.setPortrait({ pairs });
    const after = () => {
      setLeaving(null);
      if (i < PAIRS.length - 1) setI(i + 1);
      else {
        const people = Object.values(pairs).filter((x) => x === "a").length >= 2;
        onDone(people);
      }
    };
    if (reduced()) return after();
    setLeaving(side);
    window.setTimeout(after, 360);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") pick("a");
      if (e.key === "ArrowRight") pick("b");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <Ask lines={["Мини-игра. Две карточки — выбери ту, что ближе. Не думай долго."]} echo={echo}>
      {pair && (
        <div key={pair.id} className="anim-screen flex flex-col gap-3">
          <p className="text-[13px] font-semibold tabular-nums text-ink-subtle">
            {i + 1} из {PAIRS.length}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["a", "b"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => pick(side)}
                className={cx(
                  "flex min-h-[132px] items-end rounded-[26px] p-5 text-left font-display text-[21px] leading-tight font-bold tracking-tight transition-[transform,opacity,background-color] duration-300 hover:-translate-y-0.5 sm:min-h-[200px] sm:text-[24px]",
                  side === "a" ? "bg-brand-900 text-on-brand" : "bg-surface text-ink shadow-card",
                  leaving === side && "anim-out-right",
                  leaving && leaving !== side && "opacity-30",
                )}
              >
                {pair[side]}
              </button>
            ))}
          </div>
          <p className="hidden text-[13px] text-ink-subtle sm:block">Можно стрелками ← →</p>
        </div>
      )}
    </Ask>
  );
}

function TempoStep({ onNext, echo }: { onNext: (t: number) => void; echo: { you?: string; coach: string } | null }) {
  const st = usePath();
  const [t, setT] = useState(st.portrait.tempo ?? 50);
  const warm = `color-mix(in srgb, #ff9a52 ${t}%, #5cc8ff)`;
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 opacity-50 transition-[background] duration-500" style={{ background: `radial-gradient(70% 50% at 50% 85%, color-mix(in srgb, ${warm} 45%, transparent), transparent 70%)` }} />
      <div className="relative flex flex-1 flex-col">
        <Ask lines={["Какая смена тебе по душе?"]} echo={echo}>
          <div className="rounded-[26px] bg-surface p-5 shadow-card">
            <p className="font-display text-[24px] font-bold tracking-tight">{t < 34 ? "Тихое утро" : t > 66 ? "Пятничный вечер, полный зал" : "Как пойдёт"}</p>
            <input
              type="range"
              min={0}
              max={100}
              value={t}
              aria-label="Темп смены"
              aria-valuetext={t < 34 ? "Тихое утро" : t > 66 ? "Пятничный вечер" : "Как пойдёт"}
              onChange={(e) => setT(Number(e.target.value))}
              className="mt-5 w-full accent-[var(--color-ink)]"
            />
            <div className="mt-2 flex justify-between text-[13px] font-semibold text-ink-subtle">
              <span>Тихо</span>
              <span>Драйв</span>
            </div>
          </div>
          <NextBar
            onNext={() => {
              st.setPortrait({ tempo: t });
              onNext(t);
            }}
          />
        </Ask>
      </div>
    </>
  );
}

// ── Блок «Что тебе интересно» ───────────────────────────────────────────────

function CardsStep({ onDone }: { onDone: () => void }) {
  const st = usePath();
  const [i, setI] = useState(0);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [dx, setDx] = useState(0);
  const start = useRef<number | null>(null);
  const card = PROFESSION_CARDS[i];
  const pick = (a: "yes" | "maybe" | "no") => {
    if (!card || leaving) return;
    st.setPortrait({ cards: { ...usePath.getState().portrait.cards, [card.id]: a } });
    const after = () => {
      setLeaving(null);
      setDx(0);
      if (i < PROFESSION_CARDS.length - 1) setI(i + 1);
      else onDone();
    };
    if (reduced() || a === "maybe") return after();
    setLeaving(a === "yes" ? "right" : "left");
    window.setTimeout(after, 340);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") pick("no");
      if (e.key === "ArrowRight") pick("yes");
      if (e.key === "ArrowDown") pick("maybe");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <Ask lines={["Последний блок. Смотри карточки: попробовал(а) бы?"]} echo={null}>
      {card && (
        <div className="flex flex-col items-center gap-4">
          <p className="self-start text-[13px] font-semibold tabular-nums text-ink-subtle">
            {i + 1} из {PROFESSION_CARDS.length}
          </p>
          <div className="relative aspect-[4/5] w-full max-w-[420px]">
            {PROFESSION_CARDS[i + 1] && <img src={PROFESSION_CARDS[i + 1].photo} alt="" aria-hidden className="absolute inset-0 size-full scale-[0.94] rounded-[30px] object-cover opacity-60" />}
            <figure
              key={card.id}
              className={cx("anim-card-in absolute inset-0 touch-pan-y overflow-hidden rounded-[30px] bg-surface shadow-pop select-none", leaving === "right" && "anim-out-right", leaving === "left" && "anim-out-left")}
              style={dx ? { transform: `translateX(${dx}px) rotate(${dx / 22}deg)`, transition: "none" } : undefined}
              onPointerDown={(e) => {
                start.current = e.clientX;
                (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => start.current !== null && setDx(e.clientX - start.current)}
              onPointerUp={() => {
                if (dx > 90) pick("yes");
                else if (dx < -90) pick("no");
                else setDx(0);
                start.current = null;
              }}
              onPointerCancel={() => {
                setDx(0);
                start.current = null;
              }}
            >
              <img src={card.photo} alt="" className="size-full object-cover" draggable={false} />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 pt-24 font-display text-[26px] leading-tight font-bold tracking-tight text-white">{card.text}</figcaption>
            </figure>
          </div>
          <div className="flex items-center gap-4">
            <RoundPick label="Нет" onClick={() => pick("no")} className="size-[60px] bg-surface text-ink shadow-card">
              <X className="size-6" />
            </RoundPick>
            <button type="button" onClick={() => pick("maybe")} className="h-11 rounded-full bg-surface px-5 text-[14px] font-semibold text-ink-muted shadow-card hover:text-ink">
              Не знаю
            </button>
            <RoundPick label="Да" onClick={() => pick("yes")} className="size-[68px] bg-accent text-accent-ink shadow-card">
              <Heart className="size-7" weight="fill" />
            </RoundPick>
          </div>
          <p className="hidden text-[13px] text-ink-subtle sm:block">← нет · ↓ не знаю · → да</p>
        </div>
      )}
    </Ask>
  );
}

function RoundPick({ label, onClick, className, children }: { label: string; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cx("grid place-items-center rounded-full transition-transform duration-200 active:scale-90", className)}>
      {children}
    </button>
  );
}

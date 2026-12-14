import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { ArrowRight, ArrowUpRight, Award, Check, ChevronRight, Images, MapPin, Plus } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { Lightbox } from "@/ui/Gallery";
import { WaterOrb } from "@/ui/WaterOrb";
import {
  ASTANA,
  AWARDS,
  BRAND,
  FIRST_DAYS,
  HISTORY,
  KAZAKHSTAN,
  ORG,
  PHOTOS,
  SOURCES,
  WORDMARK,
  WORLD,
  type PhotoKey,
  type SourceId,
} from "@/data/onboarding";
import { CoachPanel, useCoachChat } from "./CoachPanel";
import { COACH_OPEN } from "../guide/CoachLauncher";

/*
 * Onboarding: Rixos Hotels and Rixos President Astana (docs/handoff/PHASE-9.md, PHASE-10.md).
 * Chapters a new employee reads before the first shift. Every fact links to its public source;
 * photos open full screen and carry their licence credit. Coach sits beside the page (wide screens)
 * or in a sheet (phone, tablet) and answers from the same content.
 */

const CHAPTERS = [
  { id: "brand", label: "Бренд" },
  { id: "history", label: "История" },
  { id: "kazakhstan", label: "В Казахстане" },
  { id: "astana", label: "Отель в Астане" },
  { id: "awards", label: "Награды" },
  { id: "org", label: "Структура" },
  { id: "first-days", label: "Первые дни" },
];

const KEYS = Object.keys(PHOTOS) as PhotoKey[];
const ViewCtx = createContext<(k: PhotoKey) => void>(() => {});

function useMedia(q: string) {
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

export function OnboardingPage() {
  const xl = useMedia("(min-width: 1280px)");
  const lg = useMedia("(min-width: 1024px)");
  const chat = useCoachChat();
  const [sheet, setSheet] = useState(false);
  const [dock, setDock] = useState(true); // wide screens: the side panel can be tucked away into the orb
  const [view, setView] = useState<number | null>(null);
  const { hash } = useLocation();

  const askCoach = (q?: string) => {
    if (q) chat.send(q);
    if (xl) setDock(true);
    else setSheet(true);
  };

  // the orb in the tab bar opens this page's Coach
  useEffect(() => {
    const on = () => (xl ? setDock(true) : setSheet(true));
    window.addEventListener(COACH_OPEN, on);
    return () => window.removeEventListener(COACH_OPEN, on);
  }, [xl]);

  // links from Coach point at chapters: /onboarding#history
  useEffect(() => {
    const id = hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    return () => window.clearTimeout(t);
  }, [hash]);

  return (
    <ViewCtx.Provider value={(k) => setView(KEYS.indexOf(k))}>
      <div className={cx("mx-auto max-w-[1320px] pb-10 xl:grid xl:gap-8", xl && dock ? "xl:grid-cols-[minmax(0,1fr)_340px]" : "xl:grid-cols-[minmax(0,1fr)]")}>
        <div className="min-w-0">
          <Hero onAsk={() => askCoach("Расскажи про Rixos")} />

          <nav aria-label="Разделы онбординга" className="no-scrollbar sticky top-[52px] z-10 -mx-4 mt-4 overflow-x-auto bg-canvas/80 px-4 py-2 backdrop-blur-xl lg:top-0 lg:mx-0 lg:rounded-full lg:px-2">
            <ul className="flex w-max gap-1.5">
              {CHAPTERS.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} className="inline-flex h-9 items-center rounded-full bg-surface px-3.5 text-[13.5px] font-semibold text-ink shadow-card hover:bg-surface-muted">
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <Brand />
          <History />
          <Kazakhstan />
          <Astana />
          <Awards />
          <Org />
          <FirstDays />
          <Sources />
        </div>

        {xl && dock && (
          <aside aria-label="Coach" className="sticky top-6 h-[calc(100dvh-48px)] self-start anim-pop-in">
            <CoachPanel chat={chat} onClose={() => setDock(false)} className="h-full overflow-hidden rounded-[28px] bg-surface shadow-card" />
          </aside>
        )}
      </div>

      {xl && !dock && (
        <button
          type="button"
          onClick={() => setDock(true)}
          aria-label="Coach: открыть чат"
          title="Coach"
          className="glass fixed bottom-6 right-6 z-40 grid size-[68px] place-items-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 anim-pop-in"
        >
          <WaterOrb size={60} mood={chat.mood} interactive={false} />
        </button>
      )}
      {!xl && !sheet && (
        <button
          type="button"
          onClick={() => askCoach()}
          className="glass fixed bottom-[92px] right-4 z-40 flex h-14 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-5 text-[14.5px] font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-95 anim-pop-in lg:bottom-6 lg:right-6"
        >
          <WaterOrb size={44} mood={chat.mood} interactive={false} />
          Спросить Coach
        </button>
      )}
      {!xl && (
        <Drawer open={sheet} onOpenChange={setSheet} title="Coach" side={lg ? "right" : "bottom"}>
          <CoachPanel chat={chat} onClose={() => setSheet(false)} className="h-[82dvh] lg:h-dvh" />
        </Drawer>
      )}

      <Lightbox
        photos={KEYS.map((k) => PHOTOS[k].src)}
        captions={KEYS.map((k) => `${PHOTOS[k].alt} · Фото: ${PHOTOS[k].credit}`)}
        index={view}
        onClose={() => setView(null)}
      />
    </ViewCtx.Provider>
  );
}

/* ---------- pieces ---------- */

/** A photo that opens full screen. The licence credit stays on it. */
function Img({ k, className, small }: { k: PhotoKey; className?: string; small?: boolean }) {
  const view = useContext(ViewCtx);
  const photo = PHOTOS[k];
  return (
    <button
      type="button"
      onClick={() => view(k)}
      aria-label={`Открыть фото: ${photo.alt}`}
      className={cx("group relative block overflow-hidden rounded-[28px] bg-surface-muted text-left", className)}
    >
      <img src={photo.src} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
      <span className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/15" aria-hidden />
      <span className="glass absolute right-3 top-3 grid size-9 scale-90 place-items-center rounded-full text-ink opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
        <Images className="size-[18px]" aria-hidden />
      </span>
      {!small && <span className="absolute bottom-2 right-3 rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {photo.credit}</span>}
    </button>
  );
}

function Src({ id }: { id: SourceId }) {
  const s = SOURCES[id];
  return (
    <a href={s.url} target="_blank" rel="noreferrer" title={`Источник: ${s.title}`} className="ml-1 inline-flex align-middle text-ink-subtle hover:text-ink">
      <ArrowUpRight className="size-3.5" aria-hidden />
      <span className="sr-only">Источник: {s.title}</span>
    </a>
  );
}

function Chapter({ id, kicker, title, children, className }: { id: string; kicker: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cx("scroll-mt-28 pt-14 lg:scroll-mt-20", className)}>
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">{kicker}</p>
      <h2 id={`${id}-h`} className="mt-1 font-display text-[28px] font-bold leading-tight tracking-tight text-ink md:text-[34px]">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Facts({ items }: { items: { k: string; v: string; src: SourceId; note?: string }[] }) {
  return (
    <dl className="divide-y divide-line rounded-[24px] bg-surface px-5 shadow-card">
      {items.map((f) => (
        <div key={f.k} className="grid gap-0.5 py-3.5 sm:grid-cols-[140px_1fr] sm:gap-4">
          <dt className="text-[13.5px] font-semibold text-ink-subtle">{f.k}</dt>
          <dd className="text-[15px] text-ink">
            {f.v}
            <Src id={f.src} />
            {f.note && <span className="block text-[12.5px] text-ink-subtle">{f.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- hero ---------- */

function Hero({ onAsk }: { onAsk: () => void }) {
  const view = useContext(ViewCtx);
  return (
    <header className="relative overflow-hidden rounded-[32px] bg-video-bg">
      <img src={PHOTOS.astana.src} alt={PHOTOS.astana.alt} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" aria-hidden />
      <span className="absolute bottom-2 right-3 z-[1] rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {PHOTOS.astana.credit}</span>
      <div className="relative flex min-h-[440px] flex-col justify-between p-5 pb-8 md:min-h-[480px] md:p-9">
        <div className="flex items-center justify-between gap-3">
          <span className="glass inline-flex items-center gap-2 rounded-full py-1.5 pl-3 pr-3.5 text-[13px] font-semibold text-ink">
            <span className="size-2 rounded-full bg-accent" aria-hidden />
            Онбординг
          </span>
          <button type="button" onClick={() => view("astana")} aria-label="Открыть фото" className="glass grid size-10 place-items-center rounded-full text-ink transition-transform hover:scale-105">
            <Images className="size-5" aria-hidden />
          </button>
        </div>
        <div className="max-w-[640px] text-white">
          <span className="mb-5 inline-flex rounded-[16px] bg-white/95 px-4 py-2.5 shadow-card">
            <img src={WORDMARK} alt="Rixos Hotels" className="h-9 w-auto md:h-11" />
          </span>
          <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight md:text-[52px]">Добро пожаловать в Rixos</h1>
          <p className="mt-3 max-w-[52ch] text-[15.5px] leading-snug text-white/85 md:text-[17px]">
            Всё, что стоит знать до первой смены: бренд, история, отель в Астане, кто за что отвечает и как пройдут первые дни.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#first-days" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-black">
              Мои первые дни
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <button type="button" onClick={onAsk} className="glass inline-flex h-11 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14.5px] font-semibold text-ink">
              <WaterOrb size={32} interactive={false} />
              Спросить Coach
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ---------- chapters ---------- */

function Brand() {
  return (
    <Chapter id="brand" kicker="Бренд" title="Rixos Hotels">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink md:text-[30px]">«{BRAND.idea}»</p>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-muted">{BRAND.lead}</p>
          <div className="mt-5">
            <Facts items={BRAND.facts} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Img k="sea" className="col-span-2 aspect-[16/10]" />
          <Img k="resort" className="aspect-square" small />
          <Img k="atrium" className="aspect-square" small />
        </div>
      </div>

      <h3 className="mt-12 font-display text-[22px] font-bold tracking-tight text-ink">Что это значит для тебя</h3>
      <p className="mt-1 text-[14px] text-ink-muted">Нажми на карточку или наведи курсор, чтобы раскрыть.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {BRAND.forYou.map((p, i) => (
          <RevealCard key={p.title} n={i + 1} item={p} />
        ))}
      </ul>
    </Chapter>
  );
}

/** Photo card: the title rests on glass; opening blurs the photo and lets the meaning come forward. */
function RevealCard({ n, item }: { n: number; item: (typeof BRAND.forYou)[number] }) {
  const [open, setOpen] = useState(false);
  const hover = useRef(false); // a mouse already opened it: the click must not close it again
  const photo = PHOTOS[item.photo];
  return (
    <li
      onPointerEnter={(e) => e.pointerType === "mouse" && ((hover.current = true), setOpen(true))}
      onPointerLeave={(e) => e.pointerType === "mouse" && ((hover.current = false), setOpen(false))}
      className="relative aspect-[5/4] overflow-hidden rounded-[28px] bg-video-bg sm:aspect-[4/3] md:aspect-[4/5]"
    >
      <img
        src={photo.src}
        alt=""
        loading="lazy"
        className={cx("absolute inset-0 size-full object-cover transition-all duration-700 ease-out", open && "scale-110 blur-md brightness-[0.45]")}
      />
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => (hover.current ? true : !o))} className="absolute inset-0 z-[1] block text-left outline-offset-[-3px]">
        <span className="sr-only">{item.title}</span>
        {/* resting state */}
        <span
          aria-hidden
          className={cx(
            "glass absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-[22px] p-3.5 text-ink transition-all duration-500",
            open && "translate-y-3 opacity-0",
          )}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-[14px] font-bold text-accent-ink">{n}</span>
          <span className="min-w-0 flex-1 text-[16px] font-semibold leading-tight">{item.title}</span>
          <Plus className="size-5 shrink-0" />
        </span>
        {/* open state */}
        <span
          aria-hidden={!open}
          className={cx(
            "absolute inset-0 flex flex-col justify-end gap-3 p-5 text-white transition-all duration-500 ease-out",
            open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
          )}
        >
          <span className="grid size-9 place-items-center rounded-full bg-accent text-[15px] font-bold text-accent-ink">{n}</span>
          <span className="font-display text-[22px] font-bold leading-tight">{item.title}</span>
          <span className="text-[14.5px] leading-relaxed text-white/90">{item.text}</span>
          <span className="w-fit rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold backdrop-blur">{item.tip}</span>
        </span>
      </button>
    </li>
  );
}

function History() {
  const [open, setOpen] = useState<number | null>(1);
  const [all, setAll] = useState(false);
  const FIRST = 3;
  const row = (h: (typeof HISTORY)[number], i: number) => (
    <Milestone key={h.year} h={h} open={open === i} onOpen={() => setOpen(i)} onToggle={() => setOpen(open === i ? null : i)} />
  );
  return (
    <Chapter id="history" kicker="История" title="От Антальи до Астаны">
      <ol className="relative ml-2 border-l-2 border-line pl-6">{HISTORY.slice(0, FIRST).map((h, i) => row(h, i))}</ol>
      <div className={cx("relative overflow-hidden transition-[max-height] duration-700 ease-out", all ? "max-h-[1600px]" : "max-h-[150px]")}>
        <ol
          inert={!all}
          aria-hidden={!all}
          className={cx("relative ml-2 border-l-2 border-line pl-6 transition-[filter,opacity] duration-700", !all && "select-none opacity-70 blur-[7px]")}
        >
          {HISTORY.slice(FIRST).map((h, i) => row(h, i + FIRST))}
        </ol>
        {!all && (
          <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-canvas via-canvas/40 to-transparent pb-4">
            <button
              type="button"
              onClick={() => setAll(true)}
              className="glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14.5px] font-semibold text-ink transition-transform hover:scale-[1.03] active:scale-95"
            >
              Показать всю историю
              <ChevronRight className="size-4 rotate-90" aria-hidden />
            </button>
          </div>
        )}
      </div>
      {all && (
        <button type="button" onClick={() => (setAll(false), setOpen(1))} className="ml-8 mt-1 text-[13.5px] font-semibold text-ink-muted hover:text-ink">
          Свернуть
        </button>
      )}
    </Chapter>
  );
}

function Milestone({ h, open, onOpen, onToggle }: { h: (typeof HISTORY)[number]; open: boolean; onOpen: () => void; onToggle: () => void }) {
  const hover = useRef(false);
  return (
    <li
      className="relative pb-5"
      onPointerEnter={(e) => e.pointerType === "mouse" && ((hover.current = true), onOpen())}
      onPointerLeave={(e) => e.pointerType === "mouse" && (hover.current = false)}
    >
      <span
        className={cx("absolute -left-[33px] top-2 size-4 rounded-full border-[3px] border-canvas transition-all duration-300", open ? "scale-125 bg-accent" : "bg-line-strong")}
        aria-hidden
      />
      <button type="button" aria-expanded={open} onClick={() => (hover.current ? onOpen() : onToggle())} className="flex w-full items-baseline gap-3 rounded-[14px] py-1 text-left">
        <span className="font-display text-[22px] font-bold tabular text-ink">{h.year}</span>
        <span className={cx("min-w-0 flex-1 text-[15.5px] font-semibold transition-colors", open ? "text-ink" : "text-ink-muted")}>{h.title}</span>
        <ChevronRight className={cx("size-4 shrink-0 text-ink-subtle transition-transform duration-300", open && "rotate-90")} aria-hidden />
      </button>
      <div className={cx("grid transition-[grid-template-rows,opacity] duration-500 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <div className="overflow-hidden" inert={!open}>
          <div className={cx("mt-2 grid gap-4 pb-1", h.photo && "sm:grid-cols-[1fr_minmax(0,230px)]")}>
            <p className="max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
              {h.text}
              <Src id={h.src} />
            </p>
            {h.photo && <Img k={h.photo} className="aspect-[4/3] rounded-[20px]" small />}
          </div>
        </div>
      </div>
    </li>
  );
}

function Kazakhstan() {
  return (
    <Chapter id="kazakhstan" kicker="География" title="Rixos в Казахстане">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <ul className="divide-y divide-line rounded-[24px] bg-surface shadow-card">
          {KAZAKHSTAN.map((h) => (
            <li key={h.name} className="flex gap-3 px-5 py-4">
              <MapPin className="mt-0.5 size-5 shrink-0 text-accent-text" aria-hidden />
              <div className="min-w-0">
                <p className="text-[15.5px] font-semibold text-ink">
                  {h.name} <span className="font-normal text-ink-subtle">· {h.city}</span>
                </p>
                <p className="text-[14px] text-ink-muted">{h.note}</p>
              </div>
            </li>
          ))}
          <li className="px-5 py-3 text-[12.5px] text-ink-subtle">
            Источник: rixos.com
            <Src id="rixos-kz" />
          </li>
        </ul>
        <div>
          <Img k="city" className="aspect-[4/3]" />
          <p className="mt-4 text-[14px] font-semibold text-ink-subtle">Rixos в мире</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {WORLD.map((c) => (
              <li key={c} className="rounded-full bg-surface px-3 py-1.5 text-[13.5px] font-medium text-ink shadow-card">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Chapter>
  );
}

function Astana() {
  return (
    <Chapter id="astana" kicker="Твой отель" title={ASTANA.name}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr] lg:grid-cols-[minmax(0,340px)_1fr]">
        <Img k="astanaLobby" className="aspect-[4/5] md:aspect-auto md:h-full md:max-h-[560px] md:min-h-[420px]" />
        <div>
          <p className="text-[16px] leading-relaxed text-ink-muted">{ASTANA.lead}</p>
          <div className="mt-5">
            <Facts items={ASTANA.facts} />
          </div>
        </div>
      </div>
    </Chapter>
  );
}

function Awards() {
  return (
    <Chapter id="awards" kicker="Достижения" title="Награды отеля">
      <ul className="grid gap-3 md:grid-cols-2">
        {AWARDS.map((a) => (
          <li key={a.title + a.years} className="flex gap-4 rounded-[24px] bg-surface p-5 shadow-card">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-ink">
              <Award className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold leading-snug text-ink">{a.title}</p>
              <p className="mt-0.5 text-[14px] text-ink-muted">
                <span className="font-semibold text-ink tabular">{a.years}</span> · {a.by}
                <Src id={a.src} />
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

function Org() {
  return (
    <Chapter id="org" kicker="Кто за что отвечает" title="Оргструктура отеля">
      <p className="-mt-2 mb-6 max-w-[64ch] text-[14.5px] text-ink-muted">
        Типовая структура пятизвёздочного отеля. Точную схему и имя своего руководителя тебе дадут в HR в первый день.
      </p>
      <div className="flex flex-col items-center">
        <OrgNode title={ORG.top} strong />
        <span className="h-5 w-0.5 bg-line-strong" aria-hidden />
        <OrgNode title={ORG.second} />
        <span className="h-5 w-0.5 bg-line-strong" aria-hidden />
      </div>
      <ul className="grid gap-3 border-t-2 border-line-strong pt-5 sm:grid-cols-2 lg:grid-cols-3">
        {ORG.depts.map((d) => (
          <li key={d.id} className={cx("rounded-[24px] p-5 shadow-card", d.you ? "bg-accent-soft ring-2 ring-accent" : "bg-surface")}>
            <p className="text-[16px] font-semibold text-ink">{d.name}</p>
            <p className="text-[13px] text-ink-subtle">{d.head}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {d.teams.map((t) => (
                <li key={t} className="rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px] font-medium text-ink">
                  {t}
                </li>
              ))}
            </ul>
            {d.you && <p className="mt-3 text-[13px] font-semibold text-ink">{d.you}</p>}
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

function OrgNode({ title, strong }: { title: string; strong?: boolean }) {
  return (
    <p className={cx("rounded-full px-5 py-2.5 text-center text-[14.5px] font-semibold shadow-card", strong ? "bg-brand-900 text-on-brand" : "bg-surface text-ink")}>
      {title}
    </p>
  );
}

function FirstDays() {
  return (
    <Chapter id="first-days" kicker="План" title="Первые дни">
      <ol className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {FIRST_DAYS.map((d, i) => (
          <li key={d.when} className="rounded-[24px] bg-surface p-5 shadow-card">
            <p className="text-[12.5px] font-semibold text-ink-subtle">Шаг {i + 1}</p>
            <p className="font-display text-[19px] font-bold text-ink">{d.when}</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {d.items.map((it) => (
                <li key={it.text} className="flex gap-2 text-[14px] leading-snug text-ink">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent-text" weight="bold" aria-hidden />
                  {it.to ? (
                    <Link to={it.to} className="underline decoration-line-strong underline-offset-2 hover:decoration-ink">
                      {it.text}
                    </Link>
                  ) : (
                    <span>{it.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </Chapter>
  );
}

function Sources() {
  return (
    <footer className="mt-12 border-t border-line pt-6 text-[12.5px] text-ink-subtle">
      <p className="font-semibold text-ink-muted">Источники</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {Object.values(SOURCES).map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline">
              {s.title}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3">Фото — Wikimedia Commons, свободные лицензии; авторы указаны на снимках. Логотип Rixos — товарный знак владельца.</p>
    </footer>
  );
}

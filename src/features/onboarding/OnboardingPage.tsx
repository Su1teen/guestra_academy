import { Link } from "react-router";
import { ArrowRight, ArrowUpRight, Award, Check, MapPin } from "@/ui/icons";
import { cx } from "@/ui/primitives";
import { WaterOrb } from "@/ui/WaterOrb";
import {
  ASTANA,
  AWARDS,
  BRAND,
  FIRST_DAYS,
  HISTORY,
  KAZAKHSTAN,
  WORDMARK,
  ORG,
  PHOTOS,
  SOURCES,
  WORLD,
  type Photo,
  type SourceId,
} from "@/data/onboarding";

/*
 * Onboarding: Rixos Hotels and Rixos President Astana (docs/handoff/PHASE-9.md).
 * One long page in chapters a new employee reads before the first shift. Every fact links to its
 * public source; photos carry their licence credit. The navigator answers the same content in chat.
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

const ask = (q: string) => `/guide?ask=${encodeURIComponent(q)}`;

export function OnboardingPage() {
  return (
    <div className="mx-auto max-w-[1080px] pb-10">
      <Hero />

      <nav aria-label="Разделы онбординга" className="sticky top-[52px] z-10 -mx-4 mt-4 overflow-x-auto bg-canvas/80 px-4 py-2 backdrop-blur-xl lg:top-0 lg:mx-0 lg:rounded-full lg:px-2">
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
      <AskNavigator />
      <Sources />
    </div>
  );
}

/* ---------- pieces ---------- */

function Img({ photo, className, imgClass }: { photo: Photo; className?: string; imgClass?: string }) {
  return (
    <figure className={cx("relative overflow-hidden rounded-[28px] bg-surface-muted", className)}>
      <img src={photo.src} alt={photo.alt} loading="lazy" className={cx("size-full object-cover", imgClass)} />
      <figcaption className="absolute bottom-2 right-3 rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {photo.credit}</figcaption>
    </figure>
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

function Hero() {
  return (
    <header className="relative overflow-hidden rounded-[32px] bg-video-bg">
      <img src={PHOTOS.astana.src} alt={PHOTOS.astana.alt} className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" aria-hidden />
      <span className="absolute bottom-2 right-3 z-[1] rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {PHOTOS.astana.credit}</span>
      <div className="relative flex min-h-[440px] flex-col justify-between p-5 pb-8 md:min-h-[480px] md:p-9">
        <div className="flex items-center justify-between gap-3">
          <span className="glass inline-flex items-center gap-2 rounded-full py-1.5 pl-3 pr-3.5 text-[13px] font-semibold text-ink">
            <span className="size-2 rounded-full bg-accent" aria-hidden />
            Онбординг для новых сотрудников
          </span>
        </div>
        <div className="max-w-[640px] text-white">
          <span className="mb-5 inline-flex rounded-[16px] bg-white/95 px-4 py-2.5 shadow-card"><img src={WORDMARK} alt="Rixos Hotels" className="h-9 w-auto md:h-11" /></span>
          <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight md:text-[52px]">Добро пожаловать в Rixos</h1>
          <p className="mt-3 max-w-[52ch] text-[15.5px] leading-snug text-white/85 md:text-[17px]">
            Всё, что стоит знать до первой смены: бренд, история, отель в Астане, кто за что отвечает и как пройдут первые дни.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#first-days" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-black">
              Мои первые дни
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <Link to={ask("Расскажи про Rixos")} className="glass inline-flex h-11 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14.5px] font-semibold text-ink">
              <WaterOrb size={32} interactive={false} />
              Спросить навигатора
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ---------- chapters ---------- */

function Brand() {
  return (
    <Chapter id="brand" kicker="Бренд" title={BRAND.name}>
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink md:text-[30px]">«{BRAND.idea}»</p>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-muted">{BRAND.lead}</p>
          <div className="mt-5">
            <Facts items={BRAND.facts} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Img photo={PHOTOS.sea} className="col-span-2 aspect-[16/10]" />
          <Img photo={PHOTOS.resort} className="aspect-square" />
          <Img photo={PHOTOS.atrium} className="aspect-square" />
        </div>
      </div>
      <h3 className="mt-10 text-[18px] font-bold text-ink">Что это значит для тебя</h3>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {BRAND.forYou.map((p, i) => (
          <li key={p.title} className="rounded-[24px] bg-surface p-5 shadow-card">
            <span className="grid size-8 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-ink">{i + 1}</span>
            <p className="mt-3 text-[16px] font-semibold text-ink">{p.title}</p>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{p.text}</p>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

function History() {
  return (
    <Chapter id="history" kicker="История" title="От Антальи до Астаны">
      <ol className="relative ml-2 border-l-2 border-line pl-6">
        {HISTORY.map((h) => (
          <li key={h.year} className="relative pb-7 last:pb-0">
            <span className="absolute -left-[33px] top-1 size-4 rounded-full border-[3px] border-canvas bg-accent" aria-hidden />
            <p className="font-display text-[20px] font-bold text-ink">{h.year}</p>
            <p className="mt-0.5 max-w-[62ch] text-[15px] leading-relaxed text-ink-muted">
              {h.text}
              <Src id={h.src} />
            </p>
          </li>
        ))}
      </ol>
    </Chapter>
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
          <Img photo={PHOTOS.city} className="aspect-[4/3]" />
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
      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr] lg:grid-cols-[minmax(0,380px)_1fr]">
        <Img photo={PHOTOS.astanaLobby} className="aspect-[4/5] md:aspect-auto md:h-full md:max-h-[560px] md:min-h-[420px]" />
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
      <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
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

function AskNavigator() {
  const qs = ["Rixos: история", "Rixos: отель в Астане", "Rixos: оргструктура", "Rixos: первые дни"];
  return (
    <section aria-label="Спросить навигатора" className="mt-14 flex flex-col items-center gap-5 rounded-[32px] bg-surface p-6 text-center shadow-card md:flex-row md:p-8 md:text-left">
      <WaterOrb size={96} label="Навигатор" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[22px] font-bold leading-tight text-ink">Остались вопросы? Спроси навигатора</p>
        <p className="mt-1 text-[14.5px] text-ink-muted">Он знает всё с этой страницы и подскажет, что почитать и пройти перед выходом.</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
          {qs.map((q) => (
            <li key={q}>
              <Link to={ask(q)} className="inline-flex h-9 items-center rounded-full bg-surface-muted px-3.5 text-[13.5px] font-semibold text-ink hover:bg-accent hover:text-accent-ink">
                {q.replace("Rixos: ", "")}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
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

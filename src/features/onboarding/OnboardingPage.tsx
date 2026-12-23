import { lower } from "@/i18n/runtime";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ArrowRight, ArrowUpRight, Award, Briefcase, Check, ChevronRight, Images, MapPin, Plus } from "@/ui/icons";
import { cx, EmptyState } from "@/ui/primitives";
import { Drawer } from "@/ui/dialog";
import { Lightbox } from "@/ui/Gallery";
import { WaterOrb } from "@/ui/WaterOrb";
import { ASTANA, AWARDS, BRAND, FIRST_DAYS, HISTORY, KAZAKHSTAN, PHOTOS, SOURCES, WORLD, type PhotoKey, type SourceId } from "@/data/onboarding";
import {
  HOTELS,
  RIXOS_ASTANA_ID,
  brandOf,
  cityById,
  groupOf,
  hotelById,
  CITY_PHOTOS,
  cityPhotos,
  hotelPhotos,
  ownPhotos,
  hotelRoles,
  type Hotel,
  type Photo,
} from "@/data/hotels";
import { CoachPanel, useCoachChat } from "./CoachPanel";
import { COACH_OPEN } from "../guide/CoachLauncher";
import { BrandLogo, GroupLogo } from "../brands/BrandLogo";
import { HotelOrg } from "../brands/HotelOrg";
import { KzMap, areaOfCity } from "../brands/KzMap";
import { VacancyCard, VacancyList } from "../brands/Vacancies";

/*
 * Hotel onboarding (docs/handoff/PHASE-9.md, PHASE-10.md, PHASE-11.md). One template for every hotel
 * of «Бренды»; Rixos President Astana (/onboarding) adds its own chapters: brand, history, awards.
 * Chapters a new employee reads before the first shift; every fact links to its source; photos open
 * full screen with their credit. Beside the page (wide screens): the hotel's vacancies and Coach.
 * Smaller screens: vacancies and Coach open in sheets, so the landing itself stays short.
 */

const ViewCtx = createContext<(p: Photo) => void>(() => {});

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

/** /onboarding — Rixos President Astana, the hotel this onboarding started with. */
export function OnboardingPage() {
  return <HotelOnboarding hotel={hotelById[RIXOS_ASTANA_ID]} />;
}

/** /brands/:id — any hotel of «Бренды». */
export function HotelPage() {
  const { id = "" } = useParams();
  const hotel = hotelById[id];
  if (!hotel)
    return (
      <EmptyState
        title="Отель не найден"
        text="Возможно, ссылка устарела. Все отели — в разделе «Бренды»."
        action={
          <Link to="/brands" className="font-semibold text-accent-text">
            К брендам
          </Link>
        }
      />
    );
  return <HotelOnboarding key={hotel.id} hotel={hotel} />;
}

function HotelOnboarding({ hotel }: { hotel: Hotel }) {
  const rixos = hotel.id === RIXOS_ASTANA_ID;
  const xl = useMedia("(min-width: 1280px)");
  const lg = useMedia("(min-width: 1024px)");
  const chat = useCoachChat(rixos ? "onboard" : "general");
  const [sheet, setSheet] = useState(false);
  const [vacSheet, setVacSheet] = useState(false);
  const [dock, setDock] = useState(true); // wide screens: Coach can be tucked away into the orb
  const [vacOpen, setVacOpen] = useState(false); // vacancies are optional: closed until asked for
  const [view, setView] = useState<number | null>(null);
  const { hash } = useLocation();
  const roles = hotelRoles(hotel);
  const own = hotelPhotos(hotel);
  // Rixos Astana opens with the city it stands in; other hotels with their own photo, if there is one
  const hero = rixos ? CITY_PHOTOS.astana!.find((p) => p.src.includes("bayterek")) : ownPhotos(hotel)[0];
  // Rixos: the hotel first, then the brand, then the city
  const gallery: Photo[] = rixos ? [...own.slice(0, 2), ...Object.values(PHOTOS), ...own.slice(2)] : own;

  const chapters = [
    ...(rixos
      ? [
          { id: "brand", label: "Бренд" },
          { id: "history", label: "История" },
          { id: "kazakhstan", label: "В Казахстане" },
          { id: "astana", label: "Отель в Астане" },
          { id: "awards", label: "Награды" },
        ]
      : [
          { id: "about", label: "Об отеле" },
          { id: "brand", label: "Бренд и сеть" },
        ]),
    { id: "org", label: "Структура" },
    { id: "first-days", label: "Первые дни" },
    { id: "map", label: "Карта" },
    ...(own.length ? [{ id: "media", label: "Медиа" }] : []),
  ];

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
    if (!id) {
      window.scrollTo({ top: 0 });
      return;
    }
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    return () => window.clearTimeout(t);
  }, [hash, hotel.id]);

  return (
    <ViewCtx.Provider value={(p) => setView(gallery.findIndex((g) => g.src === p.src))}>
      <div className="mx-auto max-w-[1360px] pb-10 xl:grid xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
        <div className="min-w-0">
          <Crumbs hotel={hotel} />
          <Hero hotel={hotel} rixos={rixos} photo={hero} onAsk={() => askCoach(rixos ? "Расскажи про Rixos" : undefined)} />

          <nav aria-label="Разделы онбординга" className="no-scrollbar sticky top-[52px] z-10 -mx-4 mt-4 overflow-x-auto bg-canvas/80 px-4 py-2 backdrop-blur-xl lg:top-0 lg:mx-0 lg:rounded-full lg:px-2">
            <ul className="flex w-max gap-1.5">
              {chapters.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} className="inline-flex h-9 items-center rounded-full bg-surface px-3.5 text-[13.5px] font-semibold text-ink shadow-card hover:bg-surface-muted">
                    {c.label}
                  </a>
                </li>
              ))}
              {!xl && (
                <li>
                  <button
                    type="button"
                    onClick={() => setVacSheet(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13.5px] font-semibold text-ink-muted shadow-card hover:bg-surface-muted"
                  >
                    <Briefcase className="size-4" aria-hidden />
                    Вакансии · {roles.length}
                  </button>
                </li>
              )}
            </ul>
          </nav>

          {rixos ? (
            <>
              <Brand />
              <History />
              <Kazakhstan />
              <Astana />
              <Awards />
            </>
          ) : (
            <>
              <About hotel={hotel} />
              <BrandAndChain hotel={hotel} />
            </>
          )}
          <Chapter id="org" kicker="Кто за что отвечает" title="Оргструктура отеля">
            <p className="-mt-2 mb-6 max-w-[64ch] text-[14.5px] text-ink-muted">
              Базовая схема отеля. Точную структуру и имя своего руководителя тебе дадут в HR в первый день.
            </p>
            <HotelOrg roles={roles} />
          </Chapter>
          <FirstDays />
          <MapChapter hotel={hotel} />
          <Welcome hotel={hotel} rixos={rixos} photo={own.find((p) => p.src.includes("aerial") || p.src.includes("sunset")) ?? own[1] ?? own[0]} onAsk={() => askCoach()} />
          {own.length > 0 && <Media photos={rixos ? gallery.filter((p) => p !== PHOTOS.astana && p !== PHOTOS.astanaLobby) : own} name={rixos ? "Rixos" : hotel.name} />}
          <Sources hotel={hotel} rixos={rixos} />
        </div>

        {xl && (
          <aside aria-label="Вакансии и Coach" className="sticky top-6 flex h-[calc(100dvh-48px)] flex-col gap-4 self-start">
            <VacancyCard hotel={hotel} roles={roles} open={vacOpen} onOpen={setVacOpen} className={vacOpen ? "max-h-[58%] shrink" : "shrink-0"} />
            {dock && (
              <div className="min-h-[240px] flex-1 anim-pop-in">
                <CoachPanel chat={chat} onClose={() => setDock(false)} className="h-full overflow-hidden rounded-[28px] bg-surface shadow-card" />
              </div>
            )}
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
        <>
          <Drawer open={sheet} onOpenChange={setSheet} title="Coach" side={lg ? "right" : "bottom"}>
            <CoachPanel chat={chat} onClose={() => setSheet(false)} className="h-[82dvh] lg:h-dvh" />
          </Drawer>
          <Drawer open={vacSheet} onOpenChange={setVacSheet} title={`Вакансии · ${hotel.name}`} side={lg ? "right" : "bottom"}>
            <div className="max-h-[82dvh] overflow-y-auto px-3 pb-6 pt-2 lg:max-h-none">
              <p className="px-3 pb-2 text-[13.5px] text-ink-muted">Кого набирает {hotel.name}</p>
              <VacancyList hotel={hotel} roles={roles} />
            </div>
          </Drawer>
        </>
      )}

      <Lightbox photos={gallery.map((p) => p.src)} captions={gallery.map((p) => `${p.alt} · Фото: ${p.credit}`)} index={view} onClose={() => setView(null)} />
    </ViewCtx.Provider>
  );
}

/* ---------- pieces ---------- */

/** A photo that opens full screen. The credit stays on it. */
function Pic({ photo, className, small }: { photo: Photo; className?: string; small?: boolean }) {
  const view = useContext(ViewCtx);
  return (
    <button
      type="button"
      onClick={() => view(photo)}
      aria-label={`Открыть фото: ${photo.alt}`}
      className={cx("group relative block overflow-hidden rounded-[28px] bg-surface-muted text-left", className)}
    >
      <img src={photo.src} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
      <span className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/15" aria-hidden />
      <span className="glass absolute right-3 top-3 grid size-9 scale-90 place-items-center rounded-full text-ink opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
        <Images className="size-[18px]" aria-hidden />
      </span>
      {!small && <span className="absolute bottom-2 right-3 max-w-[90%] truncate rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {photo.credit}</span>}
    </button>
  );
}

const Img = ({ k, className, small }: { k: PhotoKey; className?: string; small?: boolean }) => <Pic photo={PHOTOS[k]} className={className} small={small} />;

function Src({ id, url, title }: { id?: SourceId; url?: string; title?: string }) {
  const s = id ? SOURCES[id] : { url: url!, title: title ?? "источник" };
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

function Facts({ items }: { items: { k: string; v: string; src?: SourceId; url?: string; note?: string }[] }) {
  return (
    <dl className="divide-y divide-line rounded-[24px] bg-surface px-5 shadow-card">
      {items.map((f) => (
        <div key={f.k} className="grid gap-0.5 py-3.5 sm:grid-cols-[140px_1fr] sm:gap-4">
          <dt className="text-[13.5px] font-semibold text-ink-subtle">{f.k}</dt>
          <dd className="text-[15px] text-ink">
            {f.v}
            {(f.src || f.url) && <Src id={f.src} url={f.url} />}
            {f.note && <span className="block text-[12.5px] text-ink-subtle">{f.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Crumbs({ hotel }: { hotel: Hotel }) {
  const g = groupOf(hotel);
  return (
    <nav aria-label="Путь" className="mb-3 flex flex-wrap items-center gap-1 text-[13.5px] text-ink-subtle">
      <Link to="/brands" className="font-semibold hover:text-ink">
        Бренды
      </Link>
      <ChevronRight className="size-3.5" aria-hidden />
      <Link to={`/brands?group=${g.id}`} className="font-semibold hover:text-ink">
        {g.name}
      </Link>
      <ChevronRight className="size-3.5" aria-hidden />
      <span className="truncate text-ink-muted">{hotel.name}</span>
    </nav>
  );
}

/* ---------- hero ---------- */

function Hero({ hotel, rixos, photo, onAsk }: { hotel: Hotel; rixos: boolean; photo?: Photo; onAsk: () => void }) {
  const view = useContext(ViewCtx);
  const g = groupOf(hotel);
  const b = brandOf(hotel);
  return (
    <header className="relative overflow-hidden rounded-[32px] bg-video-bg" style={photo ? undefined : { background: `linear-gradient(135deg, ${g.color}, #0b0b0f 85%)` }}>
      {photo && <img src={photo.src} alt={photo.alt} className="absolute inset-0 size-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10" aria-hidden />
      {photo && <span className="absolute bottom-2 right-3 z-[1] max-w-[70%] truncate rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {photo.credit}</span>}
      <div className="relative flex min-h-[440px] flex-col justify-between gap-8 p-5 pb-8 md:min-h-[480px] md:p-9">
        <div className="flex items-center justify-between gap-3">
          <span className="glass inline-flex items-center gap-2 rounded-full py-1.5 pl-3 pr-3.5 text-[13px] font-semibold text-ink">
            <span className="size-2 rounded-full bg-accent" aria-hidden />
            Онбординг · {cityById[hotel.city].name}
          </span>
          {photo && (
            <button type="button" onClick={() => view(photo)} aria-label="Открыть фото" className="glass grid size-10 place-items-center rounded-full text-ink transition-transform hover:scale-105">
              <Images className="size-5" aria-hidden />
            </button>
          )}
        </div>
        <div className="max-w-[680px] text-white">
          <BrandLogo brand={hotel.brand} size="lg" className="mb-5 inline-flex w-auto min-w-[150px] max-w-[260px] px-5 shadow-card" />
          <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight md:text-[52px]">{rixos ? "Добро пожаловать в Rixos" : hotel.name}</h1>
          <p className="mt-3 max-w-[54ch] text-[15.5px] leading-snug text-white/85 md:text-[17px]">
            {rixos
              ? "Всё, что стоит знать до первой смены: бренд, история, отель в Астане, кто за что отвечает и как пройдут первые дни."
              : `${b.name} · ${g.name}. Что стоит знать до первой смены: отель, бренд и сеть, кто за что отвечает и как пройдут первые дни.`}
          </p>
          {hotel.status === "soon" && (
            <p className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-[13.5px] font-semibold backdrop-blur">Открытие: {hotel.opens ?? "срок уточняется"}</p>
          )}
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

/* ---------- chapters: any hotel ---------- */

function About({ hotel }: { hotel: Hotel }) {
  const g = groupOf(hotel);
  const b = brandOf(hotel);
  const photo = ownPhotos(hotel)[1] ?? cityPhotos(hotel)[0];
  const items = [
    { k: "Сеть", v: `${g.name} (${g.country})` },
    { k: "Бренд", v: `${b.name} · ${lower(b.segment)} сегмент` },
    { k: "Город", v: cityById[hotel.city].name },
    { k: "Статус", v: hotel.status === "open" ? "работает" : `открытие: ${hotel.opens ?? "срок уточняется"}`, url: hotel.src },
    ...(hotel.facts ?? []).map((f, i) => ({ k: i === 0 ? "Что известно" : " ", v: f })),
  ];
  return (
    <Chapter id="about" kicker="Твой отель" title={hotel.name}>
      <div className={cx("grid gap-6", photo && "md:grid-cols-[1fr_minmax(0,340px)]")}>
        <div>
          <p className="max-w-[60ch] text-[16px] leading-relaxed text-ink-muted">{b.lead}</p>
          <div className="mt-5">
            <Facts items={items} />
          </div>
        </div>
        {photo && <Pic photo={photo} className="aspect-[4/5] md:aspect-auto md:h-full md:max-h-[460px]" />}
      </div>
    </Chapter>
  );
}

function BrandAndChain({ hotel }: { hotel: Hotel }) {
  const g = groupOf(hotel);
  const b = brandOf(hotel);
  const sameBrand = HOTELS.filter((h) => h.brand === hotel.brand && h.id !== hotel.id);
  const sameGroup = HOTELS.filter((h) => groupOf(h).id === g.id && h.brand !== hotel.brand);
  return (
    <Chapter id="brand" kicker="Кто в какой сети" title={`${b.name} в ${g.name}`}>
      <ol className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <li className="flex-1 rounded-[24px] bg-surface p-4 shadow-card">
          <p className="text-[12.5px] font-semibold text-ink-subtle">Сеть</p>
          <GroupLogo group={g.id} className="mt-2 w-full" />
          <p className="mt-2 text-[14px] text-ink-muted">{g.lead}</p>
        </li>
        <ChevronRight className="size-5 shrink-0 rotate-90 self-center text-ink-subtle sm:rotate-0" aria-hidden />
        <li className="flex-1 rounded-[24px] bg-surface p-4 shadow-card">
          <p className="text-[12.5px] font-semibold text-ink-subtle">Бренд · {b.segment}</p>
          <BrandLogo brand={b.id} className="mt-2 w-full" />
          <p className="mt-2 text-[14px] text-ink-muted">{b.lead}</p>
        </li>
        <ChevronRight className="size-5 shrink-0 rotate-90 self-center text-ink-subtle sm:rotate-0" aria-hidden />
        <li className="flex-1 rounded-[24px] bg-accent-soft p-4 ring-2 ring-accent">
          <p className="text-[12.5px] font-semibold text-ink-subtle">Твой отель</p>
          <p className="mt-2 font-display text-[19px] font-bold leading-tight text-ink">{hotel.name}</p>
          <p className="mt-1 text-[14px] text-ink-muted">{cityById[hotel.city].name}</p>
        </li>
      </ol>
      {(sameBrand.length > 0 || sameGroup.length > 0) && (
        <div className="mt-8">
          <p className="text-[14px] font-semibold text-ink">Соседи по сети в Казахстане</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {[...sameBrand, ...sameGroup].map((h) => (
              <li key={h.id}>
                <Link
                  to={`/brands/${h.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pl-3 pr-3.5 text-[13.5px] font-medium text-ink shadow-card hover:bg-surface-muted"
                >
                  <MapPin className="size-3.5 text-ink-subtle" aria-hidden />
                  {h.name}
                  <span className="text-ink-subtle">· {cityById[h.city].name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Chapter>
  );
}

function MapChapter({ hotel }: { hotel: Hotel }) {
  return (
    <Chapter id="map" kicker="География" title={areaOfCity(hotel.city).name}>
      <div className="rounded-[28px] bg-surface p-3 shadow-card sm:p-4">
        <KzMap hotels={HOTELS} current={hotel.id} area={areaOfCity(hotel.city).id} />
      </div>
      <Link to="/brands" className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-text hover:underline">
        Все бренды и отели
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Chapter>
  );
}

function Welcome({ hotel, rixos, photo, onAsk }: { hotel: Hotel; rixos: boolean; photo?: Photo; onAsk: () => void }) {
  const g = groupOf(hotel);
  const b = brandOf(hotel);
  return (
    <section aria-labelledby="welcome-h" className="relative mt-16 overflow-hidden rounded-[32px] bg-video-bg" style={photo ? undefined : { background: `linear-gradient(135deg, ${g.color}, #0b0b0f 85%)` }}>
      {photo && <img src={photo.src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/10" aria-hidden />
      <div className="relative flex min-h-[340px] flex-col justify-end gap-4 p-6 text-white md:p-10">
        <BrandLogo brand={hotel.brand} className="w-[180px]" />
        <h2 id="welcome-h" className="max-w-[18ch] font-display text-[32px] font-bold leading-[1.05] tracking-tight md:text-[46px]">
          Добро пожаловать в {rixos ? "Rixos" : b.name}
        </h2>
        <p className="max-w-[52ch] text-[15.5px] leading-snug text-white/85">
          Команда {hotel.name} ждёт тебя. Пройди первые дни по плану, а если что-то непонятно — спроси Coach или своего наставника.
        </p>
        <div className="flex flex-wrap gap-2">
          <a href="#first-days" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-black">
            План первых дней
            <ArrowRight className="size-4" aria-hidden />
          </a>
          <button type="button" onClick={onAsk} className="glass inline-flex h-11 items-center gap-2 rounded-full pl-1.5 pr-4 text-[14.5px] font-semibold text-ink">
            <WaterOrb size={32} interactive={false} />
            Спросить Coach
          </button>
        </div>
      </div>
      {photo && <span className="absolute bottom-2 right-3 max-w-[60%] truncate rounded-full bg-black/35 px-2 py-0.5 text-[10.5px] text-white/85 backdrop-blur">Фото: {photo.credit}</span>}
    </section>
  );
}

function Media({ photos, name }: { photos: Photo[]; name: string }) {
  const [all, setAll] = useState(false);
  const FIRST = 5;
  const shown = all ? photos : photos.slice(0, FIRST);
  return (
    <Chapter id="media" kicker="Медиа" title={`${name} в фотографиях`}>
      <ul className="grid auto-rows-[150px] grid-cols-2 gap-3 md:auto-rows-[180px] md:grid-cols-4">
        {shown.map((p, i) => (
          <li key={p.src} className={cx(i === 0 && "col-span-2 row-span-2")}>
            <Pic photo={p} className="size-full rounded-[22px]" small={i !== 0} />
          </li>
        ))}
      </ul>
      {photos.length > FIRST && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold text-ink shadow-card hover:bg-surface-muted">
          {all ? "Свернуть" : `Все фото · ${photos.length}`}
        </button>
      )}
      <p className="mt-3 text-[12.5px] text-ink-subtle">Нажми на фото, чтобы открыть его на весь экран. Автор и лицензия — на каждом снимке.</p>
    </Chapter>
  );
}

/* ---------- chapters: Rixos ---------- */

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
          {KAZAKHSTAN.map((h) => {
            const id = HOTELS.find((x) => x.name === h.name)?.id;
            return (
              <li key={h.name}>
                <Link to={id ? `/brands/${id}` : "/brands"} className="flex gap-3 px-5 py-4 transition-colors hover:bg-surface-muted">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-accent-text" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-semibold text-ink">
                      {h.name} <span className="font-normal text-ink-subtle">· {h.city}</span>
                    </span>
                    <span className="block text-[14px] text-ink-muted">{h.note}</span>
                  </span>
                  <ChevronRight className="mt-1 size-4 shrink-0 text-ink-subtle" aria-hidden />
                </Link>
              </li>
            );
          })}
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
  const [ext, int] = hotelPhotos(hotelById[RIXOS_ASTANA_ID]);
  return (
    <Chapter id="astana" kicker="Твой отель" title={ASTANA.name}>
      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr] lg:grid-cols-[minmax(0,340px)_1fr]">
        <Pic photo={int} className="aspect-[4/5] md:aspect-auto md:h-full md:max-h-[560px] md:min-h-[420px]" />
        <div>
          <p className="text-[16px] leading-relaxed text-ink-muted">{ASTANA.lead}</p>
          <div className="mt-5">
            <Facts items={ASTANA.facts} />
          </div>
          <Pic photo={ext} className="mt-5 aspect-[2/1]" />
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

/* ---------- shared ---------- */

function FirstDays() {
  return (
    <Chapter id="first-days" kicker="План" title="Первые дни">
      <p className="-mt-2 mb-5 max-w-[64ch] text-[14.5px] text-ink-muted">
        Здесь — что тебя ждёт. Отрабатывается это в <Link to="/adaptation" className="font-semibold text-accent-text underline underline-offset-2">плане адаптации</Link>: разговоры с гостем своими словами, вопросы и разбор смены с наставником.
      </p>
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

function Sources({ hotel, rixos }: { hotel: Hotel; rixos: boolean }) {
  return (
    <footer className="mt-12 border-t border-line pt-6 text-[12.5px] text-ink-subtle">
      <p className="font-semibold text-ink-muted">Источники</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {rixos ? (
          Object.values(SOURCES).map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline">
                {s.title}
              </a>
            </li>
          ))
        ) : (
          <li>
            <a href={hotel.src} target="_blank" rel="noreferrer" className="hover:text-ink hover:underline">
              {new URL(hotel.src).hostname.replace(/^www\./, "")}: {hotel.name}
            </a>
          </li>
        )}
      </ul>
      <p className="mt-3">
        Фото — Wikimedia Commons и Unsplash, свободные лицензии; авторы указаны на снимках. Логотипы и названия отелей — товарные знаки их владельцев.
      </p>
    </footer>
  );
}

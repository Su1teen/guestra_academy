import type { Employer, PerkKey, Vacancy } from "@/domain/types";
import { MARKET_JOBS, type ProfId } from "./discovery";

/**
 * Другие компании на бирже: вымышленные работодатели и их вакансии (из MARKET_JOBS).
 * roleProfileId «mk-…» — у этих ролей нет модели навыков Guestra, поэтому требования не показываем.
 */
type Mk = Omit<Employer, "id" | "name" | "places"> & { slug: string; format: string };
const E = (slug: string, kind: string, city: string, format: string, photo: string, perks: PerkKey[], about: string, team: string, growth: string): Mk => ({ slug, kind, city, format, photo: `/assets/${photo}.webp`, perks, about, team, growth });
const COMPANIES: Record<string, Mk> = {
  "Отель «Степной ветер»": E("step", "Городской отель 3★", "Шымкент", "Отель, 70 номеров", "photos/stock-night-lobby", ["official", "meals"], "Отель у вокзала: много поздних заездов и командировочных.", "По двое в смене, управляющий на связи.", "Администратор → старший смены."),
  "Сеть отелей «Номад Сити»": E("ncity", "Сеть отелей", "Астана · Алматы", "Три городских отеля", "photos/stock-reception-lobby", ["official", "meals", "training", "bonus"], "Три бизнес-отеля в двух городах с общим офисом.", "Отдельные команды продаж, бронирования и HR.", "Можно перейти из отеля в офис сети."),
  "Курорт «Каспий Бриз»": E("kbriz", "Курорт", "Актау", "Курорт на берегу", "cities/aktau-coast", ["housing", "meals", "transfer"], "Семейный курорт на Каспии, сезон с мая по сентябрь.", "Сезонная команда живёт рядом с курортом.", "Лучших зовут на следующий сезон старшими."),
  "Ресторан «Оранжерея»": E("oranj", "Ресторан", "Алматы", "Ресторан с террасой", "photos/dining-evening", ["official", "meals", "tips"], "Сезонная кухня и летняя терраса в центре.", "Шеф сам ведёт брифинг перед сменой.", "Официант → старший зала, помощник → повар."),
  "Бар «Полка»": E("polka", "Бар", "Алматы", "Коктейльный бар", "photos/stock-bartender", ["meals", "tips", "training"], "Небольшой бар с авторской картой.", "Четыре бармена и наставник.", "Стажёр → бармен."),
  "Сеть кофеен «Бархан»": E("barkhan", "Сеть кофеен", "Астана", "Городские кофейни", "photos/restaurant-welcome", ["official", "training"], "Кофейни рядом с вузами и офисами.", "Молодая команда, много студентов.", "Бариста → старший → управляющий точкой."),
  "Кофейня «Тёплый угол»": E("ugol", "Кофейня", "Шымкент", "Кофейня у парка", "photos/dining-evening", ["official", "meals"], "Кофейня с постоянными гостями.", "Пять бариста и пекарь.", "Старший бариста учит новичков."),
  "Агентство событий «Той»": E("toi", "Ивент-агентство", "Шымкент", "Свадьбы и юбилеи", "photos/stock-ballroom", ["bonus"], "Организуют свадьбы и юбилеи под ключ.", "Координаторы работают в парах.", "Координатор → продюсер события."),
  "Кейтеринг «Казан»": E("kazan", "Кейтеринг", "Астана", "Выездные банкеты", "photos/stock-banquet-hall", ["official", "meals", "transfer"], "Банкеты для компаний на выезде.", "Кухня и зал работают одной бригадой.", "Помощник → повар, координатор → менеджер."),
  "Турагентство «Шёлковый маршрут»": E("silk", "Турагентство", "Алматы · Астана", "Туры по Казахстану", "cities/turkistan-aerial", ["official", "training"], "Туры по Чарыну, Кольсаю, Бурабаю и Туркестану.", "Гиды и менеджеры собирают маршруты вместе.", "Гид → автор маршрутов."),
  "Студия контента «Кадр»": E("kadr", "Контент-студия", "Алматы", "Съёмка для отелей", "cities/almaty-deck", ["official"], "Снимают и ведут соцсети отелей и ресторанов.", "Оператор, дизайнер и редактор.", "SMM → ведущий проекта."),
  "Кадровое агентство «Команда»": E("komanda", "Кадровое агентство", "Алматы", "Подбор в сервис", "photos/shift-briefing", ["official", "bonus"], "Подбирают людей для ресторанов и отелей.", "Рекрутеры по направлениям.", "Рекрутер → ведущий рекрутер."),
};
const empId = (name: string) => `emp-mk-${COMPANIES[name].slug}`;

export const marketEmployers: Employer[] = Object.entries(COMPANIES).map(([name, { slug, format, ...e }]) => ({ ...e, id: `emp-mk-${slug}`, name, places: [{ name, city: e.city, format }] }));

const DEPT: Partial<Record<ProfId, string>> = { fo: "fo", concierge: "fo", reservations: "res", waiter: "fb", bartender: "fb", barista: "fb", housekeeping: "hk", cook: "kitchen", banquet: "events", guide: "travel", resort: "travel", tour: "travel", sales: "office", smm: "office", hr: "office", revenue: "office" };
const PHOTO: Partial<Record<ProfId, string>> = { housekeeping: "/assets/photos/stock-housekeeping-towels.webp", reservations: "/assets/photos/stock-reservations-headset.webp", concierge: "/assets/photos/stock-luggage-desk.webp", barista: "/assets/photos/restaurant-welcome.webp", guide: "/assets/cities/burabay-forest.webp", revenue: "/assets/photos/crm-desk.webp", hr: "/assets/photos/hotel-team-mosaic.webp" };
const OFFICE = new Set(["res", "office"]);

export const marketVacancies: Vacancy[] = MARKET_JOBS.map((j, i) => {
  const season = /сезон|летн/i.test(j.title);
  const intern = /стаж|помощник/i.test(j.title);
  const dept = DEPT[j.prof] ?? "ops";
  const perks = COMPANIES[j.company].perks;
  const schedule = season ? "6/1" : OFFICE.has(dept) ? "5/2" : "2/2";
  return {
    id: `mk-${j.id}`,
    employerId: empId(j.company),
    title: j.title,
    roleProfileId: `mk-${j.prof}`,
    siteId: "",
    departmentId: dept,
    place: j.company,
    city: j.city,
    openedAt: `2026-12-0${1 + (i % 6)}`,
    shift: schedule,
    schedule,
    salary: `${j.min / 1000}–${j.max / 1000} тыс. ₸`,
    salaryMin: j.min,
    salaryMax: j.max,
    summary: j.summary,
    status: "open",
    perks,
    trains: intern || perks.includes("training") || /обуч|учат|наставник|без опыта/i.test(j.summary),
    employment: season ? "seasonal" : intern ? "internship" : "full",
    startWhen: season ? "к началу сезона" : "по договорённости",
    photo: PHOTO[j.prof] ?? COMPANIES[j.company].photo,
  };
});

/**
 * Hotel chains in Kazakhstan (Phase 11): group → brand → hotel → city.
 * Research and sources: docs/research/hotel-chains-kz.md. Only hotels confirmed by the chain's own site,
 * a chain press release or several independent sources are listed; uncertain ones stay in the research doc.
 * «Скоро» hotels carry the date the chain or the city published; where it is unknown we say «срок уточняется».
 * Photos: hotels from Wikimedia Commons where an open-licence photo exists, city views from Unsplash (credits in each photo).
 * Logos: Wikimedia Commons (public-domain text logos); a brand without one is drawn as a wordmark plate.
 */

export type CityId = "almaty" | "astana" | "shymkent" | "turkistan" | "aktau" | "atyrau" | "burabay" | "aktobe" | "kostanay";
export type GroupId = "accor" | "marriott" | "hilton" | "ihg" | "radisson" | "wyndham" | "bestwestern" | "louvre" | "kazzhol";
export type Segment = "Люкс" | "Премиум" | "Выше среднего" | "Средний" | "Эконом";

export interface City {
  id: CityId;
  name: string;
  lat: number;
  lng: number;
}

export const CITIES: City[] = [
  { id: "almaty", name: "Алматы", lat: 43.24, lng: 76.89 },
  { id: "astana", name: "Астана", lat: 51.17, lng: 71.45 },
  { id: "shymkent", name: "Шымкент", lat: 42.32, lng: 69.59 },
  { id: "turkistan", name: "Туркестан", lat: 43.3, lng: 68.25 },
  { id: "aktau", name: "Актау", lat: 43.65, lng: 51.2 },
  { id: "atyrau", name: "Атырау", lat: 47.11, lng: 51.92 },
  { id: "burabay", name: "Бурабай", lat: 53.08, lng: 70.3 },
  { id: "aktobe", name: "Актобе", lat: 50.28, lng: 57.17 },
  { id: "kostanay", name: "Костанай", lat: 53.21, lng: 63.62 },
];
export const cityById = Object.fromEntries(CITIES.map((c) => [c.id, c])) as Record<CityId, City>;

export interface Photo {
  src: string;
  alt: string;
  credit: string;
}

const U = (file: string, alt: string, author: string): Photo => ({ src: `/assets/cities/${file}.webp`, alt, credit: `${author} · Unsplash` });

/** City views: used where the hotel itself has no open-licence photo. Captions say what is in the frame. */
export const CITY_PHOTOS: Partial<Record<CityId, Photo[]>> = {
  astana: [
    U("astana-night", "Астана ночью: Ак Орда и левый берег", "Snowscat"),
    U("astana-aerial", "Астана с высоты: левый берег", "Andrey Olesko"),
    U("astana-bayterek", "Байтерек и фонтаны", "Viktor Hesse"),
    U("astana-fountains", "Фонтаны в центре Астаны", "paws and prints"),
  ],
  almaty: [
    U("almaty-mountains", "Алматы и Заилийский Алатау", "Ilyas Dautov"),
    U("almaty-sunset", "Алматы на закате", "Andrey Olesko"),
    U("almaty-lake", "Большое Алматинское озеро", "Konstantin Dyadyun"),
    U("almaty-deck", "Терраса в горах над Алматы", "Daniyar Orazov"),
  ],
  shymkent: [U("shymkent-square", "Центральная площадь Шымкента", "Etienne Dayer"), U("shymkent-citadel", "Цитадель Шымкента", "Etienne Dayer")],
  turkistan: [U("turkistan-aerial", "Туркестан: мавзолей Ходжи Ахмеда Яссауи", "Andrey Olesko"), U("turkistan-canal", "Туркестан: канал и караван-сарай", "Esten Erbol")],
  aktau: [U("aktau-coast", "Скалистый берег Каспия в Актау", "Dmitriy Panchenko"), U("aktau-sunset", "Закат над Каспием", "GWANGJIN GO")],
  burabay: [U("burabay-lake", "Озеро в Бурабае", "Igor Ladigin"), U("burabay-forest", "Сосны и озеро Бурабая", "Evgeniy Emelyanov")],
};

export const RIXOS_ASTANA_PHOTOS: Photo[] = [
  { src: "/assets/rixos/astana-exterior-hd.webp", alt: "Rixos President Astana, вид с улицы", credit: "Kayhan Ertugrul · CC BY-SA 3.0 · Wikimedia Commons" },
  { src: "/assets/rixos/astana-interior-hd.webp", alt: "Rixos President Astana, парадная лестница в лобби", credit: "RG72 · CC BY-SA 4.0 · Wikimedia Commons" },
];

export interface Group {
  id: GroupId;
  name: string;
  country: string;
  lead: string;
  color: string;
  logo?: string;
  careers?: string;
}

export const GROUPS: Group[] = [
  {
    id: "accor",
    name: "Accor",
    country: "Франция",
    lead: "Самая широкая линейка в стране: от люкса Rixos и Swissôtel до ibis. Rixos входит в Ennismore — совместное предприятие Accor.",
    color: "#3D3A8C",
    logo: "/assets/brands/accor.svg",
    careers: "https://careers.accor.com/",
  },
  {
    id: "marriott",
    name: "Marriott International",
    country: "США",
    lead: "Главные люксовые адреса Астаны и Алматы: The Ritz-Carlton, St. Regis, а также Marriott, Sheraton и Renaissance.",
    color: "#B32134",
    logo: "/assets/brands/marriott.svg",
    careers: "https://careers.marriott.com/",
  },
  {
    id: "hilton",
    name: "Hilton",
    country: "США",
    lead: "Быстрее всех растёт в Казахстане: Астана, Алматы, Шымкент и Туркестан, ещё два отеля открываются в Алматы.",
    color: "#1F5FBF",
    logo: "/assets/brands/hilton.svg",
    careers: "https://jobs.hilton.com/",
  },
  {
    id: "ihg",
    name: "IHG Hotels & Resorts",
    country: "Великобритания",
    lead: "InterContinental в Алматы и Holiday Inn в Алматы, Астане и на Каспии.",
    color: "#E0702A",
    logo: "/assets/brands/ihg.svg",
    careers: "https://careers.ihg.com/",
  },
  {
    id: "radisson",
    name: "Radisson Hotel Group",
    country: "Бельгия",
    lead: "Деловые отели в Астане и новый Radisson Blu у аэропорта Алматы (2026).",
    color: "#0E8577",
    careers: "https://careers.radissonhotels.com/",
  },
  {
    id: "wyndham",
    name: "Wyndham Hotels & Resorts",
    country: "США",
    lead: "Wyndham Garden и Ramada: отели среднего сегмента в Астане, Алматы и Шымкенте.",
    color: "#2E8B3E",
    careers: "https://careers.wyndhamhotels.com/",
  },
  {
    id: "bestwestern",
    name: "Best Western",
    country: "США",
    lead: "Объединение независимых отелей под общим брендом. В Алматы — отель у выставочного центра «Атакент».",
    color: "#B08A00",
  },
  {
    id: "louvre",
    name: "Louvre Hotels Group",
    country: "Франция",
    lead: "Бренды Golden Tulip и Royal Tulip. В Алматы — Royal Tulip в предгорьях, у Медеу.",
    color: "#7B4FB0",
  },
  {
    id: "kazzhol",
    name: "Kazzhol",
    country: "Казахстан",
    lead: "Казахстанская гостиничная сеть: отели в Алматы и Астане.",
    color: "#0096B4",
  },
];
export const groupById = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<GroupId, Group>;

export interface Brand {
  id: string;
  group: GroupId;
  name: string;
  segment: Segment;
  logo?: string;
  /** Logo drawn on a dark plate (white artwork). */
  dark?: boolean;
  lead: string;
}

export const BRANDS: Brand[] = [
  // Accor
  { id: "rixos", group: "accor", name: "Rixos", segment: "Люкс", logo: "/assets/rixos/logo-wordmark.svg", lead: "Турецкий люкс: «всё включено» на уровне пятизвёздочного сервиса — кухня, развлечения, спа. Девиз — All Inclusive, All Exclusive." },
  { id: "swissotel", group: "accor", name: "Swissôtel", segment: "Люкс", logo: "/assets/brands/swissotel.svg", lead: "Швейцарский бренд с упором на велнес и баланс: спа, здоровое питание, спокойный ритм." },
  { id: "novotel", group: "accor", name: "Novotel", segment: "Выше среднего", logo: "/assets/brands/novotel.png", lead: "Отели для деловых поездок и семей: просторные номера, ресторан и залы для встреч." },
  { id: "mercure", group: "accor", name: "Mercure", segment: "Средний", logo: "/assets/brands/mercure.svg", lead: "Отели с местным характером: интерьер и кухня рассказывают о городе." },
  { id: "ibis", group: "accor", name: "ibis", segment: "Эконом", logo: "/assets/brands/ibis.svg", lead: "Самый большой эконом-бренд Accor: простой, понятный сервис 24/7." },
  // Marriott
  { id: "ritz", group: "marriott", name: "The Ritz-Carlton", segment: "Люкс", lead: "Легендарный люкс. Девиз сотрудников: «Мы — леди и джентльмены, которые служат леди и джентльменам»." },
  { id: "stregis", group: "marriott", name: "St. Regis", segment: "Люкс", logo: "/assets/brands/st-regis.svg", lead: "Нью-йоркский люкс с традициями: батлер-сервис и вечерние ритуалы." },
  { id: "marriott-hotels", group: "marriott", name: "Marriott Hotels", segment: "Премиум", logo: "/assets/brands/marriott.svg", lead: "Флагманский бренд группы: деловые и городские отели." },
  { id: "sheraton", group: "marriott", name: "Sheraton", segment: "Премиум", logo: "/assets/brands/sheraton.svg", lead: "Отели как место встреч: лобби, рестораны и залы для мероприятий." },
  { id: "renaissance", group: "marriott", name: "Renaissance", segment: "Премиум", logo: "/assets/brands/renaissance.svg", lead: "Отели с характером города: с них Marriott начинал в Казахстане — Атырау и Актау." },
  { id: "jw", group: "marriott", name: "JW Marriott", segment: "Люкс", lead: "Люксовый бренд Marriott." },
  { id: "courtyard", group: "marriott", name: "Courtyard", segment: "Выше среднего", lead: "Деловые отели Marriott." },
  // Hilton
  { id: "hilton-hotels", group: "hilton", name: "Hilton", segment: "Премиум", logo: "/assets/brands/hilton.svg", lead: "Флагманский бренд, с которого в 1919 году началась компания." },
  { id: "doubletree", group: "hilton", name: "DoubleTree by Hilton", segment: "Выше среднего", lead: "Тёплый приём: гостю при заселении дарят фирменное печенье." },
  { id: "hgi", group: "hilton", name: "Hilton Garden Inn", segment: "Выше среднего", lead: "Отели для деловых поездок: всё нужное без лишнего." },
  { id: "hampton", group: "hilton", name: "Hampton by Hilton", segment: "Средний", logo: "/assets/brands/hampton.png", lead: "Средний сегмент: бесплатный завтрак и простой сервис." },
  // IHG
  { id: "intercontinental", group: "ihg", name: "InterContinental", segment: "Люкс", lead: "Люкс для тех, кто много путешествует: знание города и консьерж-сервис." },
  { id: "holiday-inn", group: "ihg", name: "Holiday Inn", segment: "Выше среднего", logo: "/assets/brands/holiday-inn.svg", lead: "Один из самых известных брендов в мире: отели для семей и деловых поездок." },
  { id: "hi-express", group: "ihg", name: "Holiday Inn Express", segment: "Средний", logo: "/assets/brands/holiday-inn-express.svg", lead: "Средний сегмент: быстрое заселение и завтрак включён." },
  // Radisson
  { id: "radisson-blu", group: "radisson", name: "Radisson Blu", segment: "Премиум", logo: "/assets/brands/radisson-blu.svg", lead: "Премиальный бренд группы: стильные отели в центре и у аэропортов." },
  { id: "radisson", group: "radisson", name: "Radisson", segment: "Выше среднего", lead: "Отели для деловых поездок." },
  { id: "park-inn", group: "radisson", name: "Park Inn by Radisson", segment: "Средний", lead: "Яркие отели среднего сегмента." },
  { id: "radisson-individuals", group: "radisson", name: "Radisson Individuals", segment: "Выше среднего", lead: "Коллекция независимых отелей, которые работают с системой Radisson." },
  // Wyndham
  { id: "wyndham-garden", group: "wyndham", name: "Wyndham Garden", segment: "Выше среднего", lead: "Отели для деловых поездок и отдыха." },
  { id: "ramada", group: "wyndham", name: "Ramada by Wyndham", segment: "Средний", lead: "Один из крупнейших брендов среднего сегмента в мире." },
  // Others
  { id: "bw-plus", group: "bestwestern", name: "Best Western Plus", segment: "Выше среднего", lead: "Отели Best Western с расширенным сервисом." },
  { id: "royal-tulip", group: "louvre", name: "Royal Tulip", segment: "Люкс", lead: "Верхний сегмент Louvre Hotels Group." },
  { id: "kazzhol", group: "kazzhol", name: "Kazzhol", segment: "Средний", lead: "Казахстанская сеть отелей среднего сегмента." },
];
export const brandById = Object.fromEntries(BRANDS.map((b) => [b.id, b])) as Record<string, Brand>;

export interface Hotel {
  id: string;
  name: string;
  brand: string;
  city: CityId;
  /** Open, or announced with a date the chain or the city published. */
  status: "open" | "soon";
  opens?: string;
  /** One or two confirmed facts; nothing invented. */
  facts?: string[];
  src: string;
}

const S = {
  accor: "https://all.accor.com/a/en/destination/country/hotels-kazakhstan-pkz.html",
  marriott: "https://www.marriott.com/en-us/destinations/kazakhstan.mi",
  hilton: "https://www.hilton.com/en/locations/kazakhstan/",
  ihg: "https://www.ihg.com/kazakhstan",
  radisson: "https://www.tripadvisor.com/Hotels-g293943-zfb9232-Kazakhstan-Hotels.html",
  wyndham: "https://www.tripadvisor.com/Hotels-g293943-zfb9199-Kazakhstan-Hotels.html",
  almatyNew: "https://kazlenta.kz/124554-hilton-marriott-i-radisson-kakie-novye-oteli-planiruyut-otkryt-v-almaty.html",
};

export const HOTELS: Hotel[] = [
  // Accor · Rixos
  { id: "rixos-president-astana", name: "Rixos President Astana", brand: "rixos", city: "astana", status: "open", facts: ["Открыт в 2005 году — первый пятизвёздочный отель Казахстана", "190 номеров и сюитов"], src: "https://en.wikipedia.org/wiki/Rixos_President_Astana" },
  { id: "rixos-almaty", name: "Rixos Almaty", brand: "rixos", city: "almaty", status: "open", facts: ["237 номеров и сюитов, рядом с парком в центре"], src: S.accor },
  { id: "rixos-borovoe", name: "Rixos Borovoe", brand: "rixos", city: "burabay", status: "open", facts: ["Курорт на озере Щучье, 190 номеров и сюитов"], src: S.accor },
  { id: "rixos-aktau", name: "Rixos Water World Aktau", brand: "rixos", city: "aktau", status: "open", facts: ["Курорт на Каспии с аквапарком"], src: S.accor },
  { id: "rixos-shymkent", name: "Rixos Khadisha Shymkent", brand: "rixos", city: "shymkent", status: "open", facts: ["Отель на юге страны, на историческом Шёлковом пути"], src: "https://www.rixos.com/destinations/kazakhstan" },
  // Accor · other
  { id: "swissotel-alatau", name: "Swissôtel Wellness Resort Alatau Almaty", brand: "swissotel", city: "almaty", status: "open", facts: ["Велнес-курорт в предгорьях Алматы"], src: S.accor },
  { id: "novotel-almaty", name: "Novotel Almaty City Center", brand: "novotel", city: "almaty", status: "open", src: S.accor },
  { id: "novotel-living-almaty", name: "Novotel Living Almaty Jetisu", brand: "novotel", city: "almaty", status: "open", facts: ["Апарт-отель: номера с кухней для долгого проживания"], src: S.accor },
  { id: "mercure-almaty", name: "Mercure Almaty City Center", brand: "mercure", city: "almaty", status: "open", src: S.accor },
  { id: "ibis-almaty-jetisu", name: "ibis Almaty Jetisu", brand: "ibis", city: "almaty", status: "open", src: S.accor },
  { id: "ibis-almaty-east", name: "ibis Almaty East", brand: "ibis", city: "almaty", status: "soon", opens: "декабрь 2026", src: S.accor },
  { id: "ibis-astana", name: "ibis Astana", brand: "ibis", city: "astana", status: "open", src: S.accor },
  { id: "ibis-aktobe", name: "ibis Aktobe", brand: "ibis", city: "aktobe", status: "open", src: S.accor },
  // Marriott
  { id: "ritz-almaty", name: "The Ritz-Carlton, Almaty", brand: "ritz", city: "almaty", status: "open", facts: ["В башне Esentai Tower"], src: S.marriott },
  { id: "ritz-astana", name: "The Ritz-Carlton, Astana", brand: "ritz", city: "astana", status: "open", facts: ["В комплексе Talan Towers, открыт в 2017 году"], src: "https://www.hospitalitynet.org/announcement/41000259/the-ritz-carlton-astana.html" },
  { id: "st-regis-astana", name: "The St. Regis Astana", brand: "stregis", city: "astana", status: "open", facts: ["Первый St. Regis в Казахстане", "пр. Кабанбай батыра, 1"], src: "https://www.marriott.com/en-us/hotels/tsexr-the-st-regis-astana/overview/" },
  { id: "marriott-astana", name: "Astana Marriott Hotel", brand: "marriott-hotels", city: "astana", status: "open", facts: ["Открыт в августе 2014 года, 271 номер", "Рядом с Байтереком"], src: "https://www.hospitalitynet.org/news/4066460/marriott-hotels-debuts-in-astana-kazakhstan" },
  { id: "sheraton-astana", name: "Sheraton Astana Hotel", brand: "sheraton", city: "astana", status: "open", src: S.marriott },
  { id: "renaissance-atyrau", name: "Renaissance Atyrau Hotel", brand: "renaissance", city: "atyrau", status: "open", facts: ["202 номера, ул. Сатпаева, 15Б", "Один из двух первых отелей Marriott в Казахстане"], src: "https://www.marriott.com/hotels/travel/guwbr-renaissance-atyrau-hotel" },
  { id: "renaissance-aktau", name: "Renaissance Aktau Hotel", brand: "renaissance", city: "aktau", status: "open", facts: ["Рядом с набережной Каспия", "Один из двух первых отелей Marriott в Казахстане"], src: "https://www.emea.marriott.com/en/travel-tips/a-guide-to-kazakhstan-what-to-do-and-where-to-stay" },
  { id: "jw-almaty", name: "JW Marriott Almaty", brand: "jw", city: "almaty", status: "soon", src: S.almatyNew },
  { id: "courtyard-kostanay", name: "Courtyard by Marriott Kostanay", brand: "courtyard", city: "kostanay", status: "soon", opens: "2027", facts: ["142 номера и конференц-зал на 600 мест"], src: "https://www.qazprojects.com/copy-of-investmentprojects-2/courtyard-by-marriott-kostanay-hotel" },
  // Hilton
  { id: "hilton-astana", name: "Hilton Astana", brand: "hilton-hotels", city: "astana", status: "open", facts: ["В районе EXPO"], src: S.hilton },
  { id: "hgi-astana", name: "Hilton Garden Inn Astana", brand: "hgi", city: "astana", status: "open", src: S.hilton },
  { id: "hampton-astana", name: "Hampton by Hilton Astana Triumphal Arch", brand: "hampton", city: "astana", status: "open", src: S.hilton },
  { id: "doubletree-almaty", name: "DoubleTree by Hilton Almaty", brand: "doubletree", city: "almaty", status: "open", src: S.hilton },
  { id: "doubletree-shymkent", name: "DoubleTree by Hilton Shymkent", brand: "doubletree", city: "shymkent", status: "open", src: S.hilton },
  { id: "hampton-turkistan", name: "Hampton by Hilton Turkistan", brand: "hampton", city: "turkistan", status: "open", src: S.hilton },
  { id: "hgi-almaty", name: "Hilton Garden Inn Almaty Al-Farabi", brand: "hgi", city: "almaty", status: "soon", opens: "февраль 2027", src: S.hilton },
  { id: "hilton-almaty-park", name: "Hilton Almaty Park", brand: "hilton-hotels", city: "almaty", status: "soon", opens: "ноябрь 2027", src: S.hilton },
  // IHG
  { id: "intercontinental-almaty", name: "InterContinental Almaty", brand: "intercontinental", city: "almaty", status: "open", facts: ["ул. Желтоксан, 181, вид на горы"], src: "https://www.ihg.com/intercontinental/hotels/us/en/almaty/alaha/hoteldetail" },
  { id: "holiday-inn-almaty", name: "Holiday Inn Almaty", brand: "holiday-inn", city: "almaty", status: "open", facts: ["ул. Тимирязева, 2Д"], src: S.ihg },
  { id: "holiday-inn-aktau", name: "Holiday Inn Aktau", brand: "holiday-inn", city: "aktau", status: "open", facts: ["В центре, рядом с аэропортом и морем"], src: "https://www.ihg.com/holidayinn/hotels/us/en/aktau/scohi/hoteldetail" },
  { id: "holiday-inn-aktau-seaside", name: "Holiday Inn Aktau – Seaside", brand: "holiday-inn", city: "aktau", status: "open", facts: ["На берегу, 15-й микрорайон"], src: S.ihg },
  { id: "hi-express-astana", name: "Holiday Inn Express Astana – Turan", brand: "hi-express", city: "astana", status: "open", facts: ["пр. Туран, 44"], src: S.ihg },
  // Radisson
  { id: "radisson-astana", name: "Radisson Hotel, Astana", brand: "radisson", city: "astana", status: "open", facts: ["ул. Сарыарка, построен в 2006 году"], src: S.radisson },
  { id: "park-inn-astana", name: "Park Inn by Radisson Astana", brand: "park-inn", city: "astana", status: "open", src: S.radisson },
  { id: "radisson-blu-almaty", name: "Radisson Blu Hotel, Almaty Airport", brand: "radisson-blu", city: "almaty", status: "open", facts: ["Открыт в апреле 2026 года, 171 номер", "Ресторан на крыше F7 Skybar"], src: "https://insights.ehotelier.com/properties/2026/04/17/radisson-blu-lands-at-almaty-airport-with-a-new-flagship-hotel-in-2026/" },
  { id: "sadu-almaty", name: "Sadu Hotel", brand: "radisson-individuals", city: "almaty", status: "open", facts: ["Открыт в 2025 году"], src: "https://insights.ehotelier.com/properties/2026/04/17/radisson-blu-lands-at-almaty-airport-with-a-new-flagship-hotel-in-2026/" },
  { id: "radisson-residences-almaty", name: "Radisson Hotel & Residences Almaty", brand: "radisson", city: "almaty", status: "soon", src: S.almatyNew },
  // Wyndham
  { id: "wyndham-garden-astana", name: "Wyndham Garden Astana", brand: "wyndham-garden", city: "astana", status: "open", facts: ["В районе EXPO, недалеко от аэропорта"], src: S.wyndham },
  { id: "ramada-astana", name: "Ramada by Wyndham Astana", brand: "ramada", city: "astana", status: "open", src: S.wyndham },
  { id: "ramada-almaty", name: "Ramada by Wyndham Almaty", brand: "ramada", city: "almaty", status: "open", facts: ["ул. Байтурсынова, 27/1"], src: S.wyndham },
  { id: "ramada-shymkent", name: "Ramada by Wyndham Shymkent", brand: "ramada", city: "shymkent", status: "open", facts: ["86 номеров"], src: "https://www.tripadvisor.com/Hotel_Review-g665317-d19773596-Reviews-Ramada_by_Wyndham_Shymkent-Shymkent_Turkistan_Region.html" },
  // Others
  { id: "bw-atakent", name: "Best Western Plus Atakent Park Hotel", brand: "bw-plus", city: "almaty", status: "open", facts: ["Около 200 номеров, у выставочного центра «Атакент»"], src: "https://www.bestwestern.com/en_US/book/hotels-in-almaty/best-western-plus-atakent-park-hotel/propertyCode.91232.html" },
  { id: "royal-tulip-almaty", name: "Royal Tulip Almaty", brand: "royal-tulip", city: "almaty", status: "open", facts: ["В предгорьях, по дороге на Медеу"], src: "https://royal-tulip-almaty.goldentulip.com/" },
  { id: "kazzhol-almaty", name: "Kazzhol Almaty", brand: "kazzhol", city: "almaty", status: "open", facts: ["ул. Гоголя, 127/1"], src: "https://kazzhol.com/" },
  { id: "kazzhol-astana", name: "Kazzhol Astana", brand: "kazzhol", city: "astana", status: "open", facts: ["пр. Балкантау, 213"], src: "https://kazzhol.com/en/astana/main/" },
];
export const hotelById = Object.fromEntries(HOTELS.map((h) => [h.id, h])) as Record<string, Hotel>;

export const RIXOS_ASTANA_ID = "rixos-president-astana";

export const groupOf = (h: Hotel) => groupById[brandById[h.brand].group];
export const brandOf = (h: Hotel) => brandById[h.brand];

const C = (file: string, alt: string, credit: string): Photo => ({ src: `/assets/hotels/${file}.webp`, alt, credit: `${credit} · Wikimedia Commons` });

/** Open-licence photos of the hotels themselves (Wikimedia Commons; list in public/assets/hotels/CREDITS.md). */
export const HOTEL_PHOTOS: Record<string, Photo[]> = {
  [RIXOS_ASTANA_ID]: RIXOS_ASTANA_PHOTOS,
  "ritz-almaty": [
    C("ritz-almaty", "Esentai Tower с The Ritz-Carlton, Almaty", "Alexandru Panoiu · CC BY 2.0"),
    C("ritz-almaty-night", "Esentai Tower вечером", "Xcite · CC0"),
  ],
  "ritz-astana": [C("ritz-astana", "Talan Towers, где находится The Ritz-Carlton, Astana", "Talgautb · CC BY-SA 4.0")],
  "rixos-shymkent": [C("rixos-shymkent", "Rixos Khadisha Shymkent вечером", "Saken Kenzhebayev · CC BY 3.0")],
  "intercontinental-almaty": [C("intercontinental-almaty", "InterContinental Almaty", "Kayhan Ertugrul · CC BY-SA 3.0")],
  "royal-tulip-almaty": [C("royal-tulip-almaty", "Royal Tulip Almaty вечером", "Vladdie Litvinov · CC BY-SA 3.0")],
  "bw-atakent": [C("bw-atakent", "Best Western Plus Atakent Park Hotel", "Vano111ru · CC BY-SA 4.0")],
  "renaissance-aktau": [C("renaissance-aktau", "Renaissance Aktau Hotel", "Chmeruk Vladislav · CC BY-SA 3.0")],
};

/** Photos of the hotel itself; empty when there is no open-licence photo yet. */
export const ownPhotos = (h: Hotel): Photo[] => HOTEL_PHOTOS[h.id] ?? [];
export const cityPhotos = (h: Hotel): Photo[] => CITY_PHOTOS[h.city] ?? [];

/** Pictures for a hotel's page: the hotel first, then its city (captions say which is which). */
export function hotelPhotos(h: Hotel): Photo[] {
  return [...ownPhotos(h), ...cityPhotos(h)];
}

/* ---------- org chart (same skeleton for every hotel) ---------- */

export interface OrgDept {
  id: "sales" | "fb" | "hk" | "fo" | "eng";
  en: string;
  name: string;
  head: string;
  teams: string[];
  you?: string;
}

export const ORG_TOP = { en: "General Manager", name: "Генеральный менеджер", note: "Отвечает за отель целиком: гости, команда, деньги" };
export const ORG_SIDE = { en: "Operations Manager", name: "Операционный менеджер", note: "Каждый день держит в руках работу всех служб" };
export const ORG_DEPTS: OrgDept[] = [
  { id: "sales", en: "Sales & Marketing", name: "Продажи и маркетинг", head: "Director of Sales & Marketing", teams: ["Продажи", "Мероприятия и MICE", "Маркетинг", "Доходы"] },
  { id: "fb", en: "F&B", name: "Рестораны и бары", head: "F&B Manager", teams: ["Рестораны", "Бары", "Банкеты", "Кухня"] },
  { id: "hk", en: "Housekeeping", name: "Хаускипинг", head: "Executive Housekeeper", teams: ["Номерной фонд", "Общественные зоны", "Прачечная"] },
  { id: "fo", en: "Front Office", name: "Служба приёма", head: "Front Office Manager", teams: ["Ресепшн", "Консьерж", "Guest Relations", "Белл-сервис"], you: "Сюда приходят администраторы и стажёры" },
  { id: "eng", en: "Engineering", name: "Инженерная служба", head: "Chief Engineer", teams: ["Техника номеров", "Энергетика", "Безопасность зданий"] },
];

/* ---------- hiring: roles every hotel of a segment recruits for ---------- */

export interface Role {
  title: string;
  dept: OrgDept["id"];
  kind: string;
}

const ROLES_LUX: Role[] = [
  { title: "Администратор службы приёма", dept: "fo", kind: "Полный день · 2/2" },
  { title: "Консьерж", dept: "fo", kind: "Полный день" },
  { title: "Официант ресторана", dept: "fb", kind: "Сменный график" },
  { title: "Горничная", dept: "hk", kind: "Полный день · 5/2" },
  { title: "Стажёр Guest Relations", dept: "fo", kind: "Стажировка" },
];
const ROLES_MID: Role[] = [
  { title: "Администратор ресепшн", dept: "fo", kind: "Полный день · 2/2" },
  { title: "Горничная", dept: "hk", kind: "Полный день" },
  { title: "Официант завтраков", dept: "fb", kind: "Утренние смены" },
  { title: "Техник", dept: "eng", kind: "Сменный график" },
];

export function hotelRoles(h: Hotel): Role[] {
  const seg = brandOf(h).segment;
  return seg === "Люкс" || seg === "Премиум" ? ROLES_LUX : ROLES_MID;
}

/** Cities that have at least one hotel, biggest first: the filter chips. */
export const CITY_FILTER = CITIES.map((c) => ({ ...c, count: HOTELS.filter((h) => h.city === c.id).length }))
  .filter((c) => c.count > 0)
  .sort((a, b) => b.count - a.count);

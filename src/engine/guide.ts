/**
 * Navigator — the student's career guide (Phase 8).
 * Deterministic and grounded: every answer is built from the student's real state
 * (skills, programs, exams, profile, vacancies). No invented numbers, no promises.
 * Pure functions: (state, thread, input) → reply blocks. The UI animates them.
 */
import { lower } from "@/i18n/runtime";
import type { DataState } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { skillById } from "@/data/skills";
import { programs, simulations } from "@/data/programs";
import { exams } from "@/data/exams";
import { examAvailability, examStatusFor, programProgress, roleCoverage, practiceDone } from "./derive";
import { candidateQueue, fmtSalary } from "./talent";
import { learnerAsTalentCandidate } from "./rating";
import { ASTANA, AWARDS, BRAND, FIRST_DAYS, HISTORY, KAZAKHSTAN, ORG, PHOTOS } from "@/data/onboarding";

export type GuideTopic = "skills" | "exam" | "interview" | "cv" | "orient" | "jobs" | "calm" | "onboard" | "work" | "adapt" | "free";

export interface GuideLink {
  title: string;
  sub?: string;
  to: string;
  photo?: string;
}
export type GuideBlock =
  | { kind: "text"; text: string }
  | { kind: "links"; items: GuideLink[] }
  | { kind: "checklist"; items: { text: string; ok: boolean }[] }
  | { kind: "chips"; items: { label: string; send: string }[] }
  | { kind: "breath" };

export interface GuideMsg {
  id: string;
  from: "me" | "guide";
  at: string;
  blocks: GuideBlock[];
}

/** A multi-step conversation the Navigator is leading (interview rehearsal, orientation quiz). */
export interface GuideFlow {
  kind: "interview" | "orient";
  step: number;
  answers: string[];
}

export interface GuideContext { lessonId?: string; examId?: string; /** «Открытия»: тред после уровня — ответы человека Coach разбирает как своё слово. */ discovery?: string; }
export interface GuideThread {
  id: string;
  title: string;
  topic: GuideTopic;
  updatedAt: string;
  msgs: GuideMsg[];
  flow?: GuideFlow;
  context?: GuideContext;
}

export const TOPICS: { id: Exclude<GuideTopic, "free">; label: string; hint: string; send: string }[] = [
  { id: "adapt", label: "Моя адаптация", hint: "Что сделать сейчас", send: "Что мне делать по адаптации?" },
  { id: "work", label: "Ситуация на смене", hint: "Ответ из стандартов отеля", send: "Гость просит ранний заезд. Что делать?" },
  { id: "skills", label: "Что прокачать", hint: "Навыки и курсы под твою цель", send: "Что мне прокачать?" },
  { id: "orient", label: "Кем мне работать?", hint: "Пара вопросов — и подскажу направление", send: "Помоги понять, кем мне работать" },
  { id: "jobs", label: "Лучшие вакансии", hint: "Что подходит именно тебе", send: "Какие вакансии мне подходят лучше всего?" },
  { id: "cv", label: "Проверь резюме", hint: "Чего не хватает работодателю", send: "Проверь моё резюме" },
  { id: "interview", label: "Репетиция собеседования", hint: "Задам вопросы, разберём ответы", send: "Хочу потренировать собеседование" },
  { id: "exam", label: "Подготовка к экзамену", hint: "План и слабые места", send: "Помоги подготовиться к экзамену" },
  { id: "calm", label: "Волнуюсь", hint: "Успокоиться перед важным", send: "Я волнуюсь" },
  { id: "onboard", label: "Онбординг в Rixos", hint: "Бренд, история, отель, структура", send: "Расскажи про Rixos" },
];

const MENU: GuideBlock = {
  kind: "chips",
  items: TOPICS.slice(0, 6).map((t) => ({ label: t.label, send: t.send })),
};

const text = (t: string): GuideBlock => ({ kind: "text", text: t });

/* ---------- intent detection ---------- */

const RULES: [GuideTopic, RegExp][] = [
  ["onboard", /rixos|риксос|онбординг|адаптац|перв(ый|ые) (рабочий )?(день|дни)|оргструктур|структур[аеуы] отел/],
  ["calm", /волну|страшн|боюсь|тревог|стресс|паник|нервн|не могу успоко|устал|выгор/],
  ["interview", /собеседован|интервью|интервью|вопросы работодател|репетиц/],
  ["exam", /экзам|тест|сдать|аттестац|подготов/],
  ["cv", /резюме|\bcv\b|профил|анкет/],
  ["orient", /кем (мне )?(стать|работать|быть)|профорие|не знаю,? (кем|куда)|направлен|професси/],
  ["jobs", /ваканси|работ[ау]|подработ|стажир|сезон|куда пойти|подход/],
  ["skills", /навык|прокач|улучш|курс|учить|развива|не хватает/],
];

export function detectTopic(raw: string): GuideTopic {
  const t = raw.toLowerCase().replace(/ё/g, "е");
  for (const [topic, re] of RULES) if (re.test(t)) return topic;
  return "free";
}

/* ---------- answers ---------- */

export const ONB_CHIPS: { label: string; send: string }[] = [
  { label: "История", send: "Rixos: история" },
  { label: "Отель в Астане", send: "Rixos: отель в Астане" },
  { label: "Оргструктура", send: "Rixos: оргструктура" },
  { label: "Награды", send: "Rixos: награды" },
  { label: "Rixos в Казахстане", send: "Rixos: в Казахстане" },
  { label: "Первые дни", send: "Rixos: первые дни" },
];

function onboardAnswer(raw: string): GuideBlock[] {
  const t = raw.toLowerCase().replace(/ё/g, "е");
  const more = (skip: string): GuideBlock => ({ kind: "chips", items: ONB_CHIPS.filter((c) => c.label !== skip) });
  const page = (hash: string, title: string, photo?: string): GuideBlock => ({ kind: "links", items: [{ title, sub: "раздел онбординга", to: `/onboarding#${hash}`, photo }] });
  if (/истори|когда|основ|год|начин/.test(t))
    return [text("Коротко об истории Rixos:"), { kind: "checklist", items: HISTORY.map((h) => ({ text: `${h.year} — ${h.text}`, ok: true })) }, page("history", "История Rixos"), more("История")];
  if (/наград|достиж|преми|award|лучш/.test(t))
    return [
      text("Награды Rixos President Astana:"),
      { kind: "checklist", items: AWARDS.map((a) => ({ text: `${a.title} — ${a.years} (${a.by})`, ok: true })) },
      text("Совет: на собеседовании можно сказать, что знаешь об этих наградах, — это показывает интерес к отелю."),
      page("awards", "Награды"),
      more("Награды"),
    ];
  if (/структур|отдел|подчин|руковод|главн|схем|служб/.test(t))
    return [
      text(`Так обычно устроен пятизвёздочный отель: во главе — ${lower(ORG.top)}, под ним — ${ORG.second}. Дальше отделы:`),
      { kind: "checklist", items: ORG.depts.map((d) => ({ text: `${d.name} (${d.head}): ${d.teams.join(", ")}`, ok: true })) },
      text("Это типовая схема. Точную структуру и своего руководителя уточни у HR в первый день."),
      page("org", "Оргструктура"),
      more("Оргструктура"),
    ];
  if (/перв|выход|адаптац|что взять|начать|неделя|месяц/.test(t))
    return [
      text("План на первые дни:"),
      ...FIRST_DAYS.map((d): GuideBlock => ({ kind: "checklist", items: [{ text: d.when, ok: true }, ...d.items.map((i) => ({ text: i.text, ok: false }))] })),
      text("Не всё знать с первого дня — нормально. Задавай вопросы наставнику, это ценят."),
      page("first-days", "Первые дни"),
      more("Первые дни"),
    ];
  if (/казахстан|алмат|бурабай|боров|актау|шымкент|где/.test(t))
    return [
      text("Rixos в Казахстане:"),
      { kind: "checklist", items: KAZAKHSTAN.map((h) => ({ text: `${h.name}, ${h.city} — ${h.note}`, ok: true })) },
      page("kazakhstan", "Rixos в Казахстане"),
      more("Rixos в Казахстане"),
    ];
  if (/астан|president|президент|номер|ресторан|спа|отел/.test(t))
    return [
      text(`${ASTANA.name}. ${ASTANA.lead}`),
      { kind: "checklist", items: ASTANA.facts.map((f) => ({ text: `${f.k}: ${f.v}`, ok: true })) },
      page("astana", ASTANA.name, PHOTOS.astana.src),
      more("Отель в Астане"),
    ];
  return [
    text(`${BRAND.name} — ${BRAND.lead}`),
    text(`Девиз бренда — «${BRAND.idea}». ${BRAND.facts.map((f) => `${f.k}: ${f.v}`).join(". ")}.`),
    text("Что хочешь узнать дальше?"),
    { kind: "links", items: [{ title: "Онбординг в Rixos", sub: "бренд, история, отель, структура", to: "/onboarding", photo: PHOTOS.sea.src }] },
    { kind: "chips", items: ONB_CHIPS },
  ];
}

function firstName(s: DataState) {
  return s.profile.fullName.split(" ")[0] ?? "";
}

function skillsAnswer(s: DataState): GuideBlock[] {
  const cov = roleCoverage(s, LEARNER_ID);
  const role = cov.profile?.title ?? "твоей роли";
  const gaps = cov.required.filter((x) => x.status !== "confirmed" && x.status !== "pending");
  if (gaps.length === 0)
    return [text(`Все навыки для роли «${role}» уже подтверждены. Следующий шаг — смотреть на роль выше или на вакансии, где это ценят.`), MENU];
  const skillNames = gaps.slice(0, 3).map((g) => {
    const k = skillById[g.skillId];
    return g.score !== null ? `${k.name} — ${g.score}, цель ${k.target}` : `${k.name} — пока нет подтверждения`;
  });
  const courseLinks: GuideLink[] = [];
  for (const p of programs) {
    if (!p.skillIds.some((id) => gaps.some((g) => g.skillId === id))) continue;
    const pr = programProgress(s, LEARNER_ID, p.id);
    if (pr.percent === 100) continue;
    const covers = p.skillIds.filter((id) => gaps.some((g) => g.skillId === id)).map((id) => skillById[id].name);
    courseLinks.push({ title: p.title, sub: `закрывает: ${covers.join(", ")}`, to: `/learning/program/${p.id}`, photo: p.cover });
    if (courseLinks.length >= 3) break;
  }
  const sim = simulations.find((x) => x.skillIds.some((id) => gaps.some((g) => g.skillId === id)) && !practiceDone(s, LEARNER_ID, x.id));
  return [
    text(`Для роли «${role}» не хватает ${gaps.length} из ${cov.total} навыков. Начни с этих:`),
    { kind: "checklist", items: skillNames.map((n) => ({ text: n, ok: false })) },
    ...(courseLinks.length ? [text("Курсы, которые их закрывают:"), { kind: "links", items: courseLinks } as GuideBlock] : []),
    ...(sim ? [text("И одна практика, чтобы закрепить:"), { kind: "links", items: [{ title: sim.title, sub: "тренажёр · без оценки в профиль", to: `/simulation/${sim.id}` }] } as GuideBlock] : []),
  ];
}

function examAnswer(s: DataState): GuideBlock[] {
  const open = exams
    .map((e) => examAvailability(s, LEARNER_ID, e.id))
    .filter((a) => a.exam.status === "ready" && !a.passed && !a.locked);
  const next = open.find((a) => a.inProgress) ?? open[0];
  if (!next) return [text("Сейчас нет экзамена, к которому можно готовиться: все доступные сданы или ждут условий. Загляни в «Экзамены», когда откроется новый."), { kind: "links", items: [{ title: "Экзамены", to: "/assessment" }] }];
  const e = next.exam;
  const states = roleCoverage(s, LEARNER_ID).required;
  const weak = e.skillIds
    .map((id) => ({ id, st: states.find((x) => x.skillId === id) }))
    .filter((x) => !x.st || x.st.status !== "confirmed")
    .map((x) => skillById[x.id].name);
  const program = programs.find((p) => p.examId === e.id);
  const sim = simulations.find((x) => x.skillIds.some((id) => e.skillIds.includes(id)) && !practiceDone(s, LEARNER_ID, x.id));
  const links: GuideLink[] = [];
  if (program) links.push({ title: `Повторить: ${program.title}`, sub: "уроки программы", to: `/learning/program/${program.id}`, photo: program.cover });
  if (sim) links.push({ title: sim.title, sub: "тренажёр перед экзаменом", to: `/simulation/${sim.id}` });
  links.push({ title: e.title, sub: `${e.minutes} мин · проходной ${e.passScore} · попыток осталось ${next.attemptsLeft}`, to: `/assessment/${e.id}` });
  return [
    text(`Ближайший — «${e.title}». ${e.minutes} минут, проходной балл ${e.passScore}.`),
    ...(weak.length ? [text(`Больше всего внимания: ${weak.slice(0, 3).join(", ")}.`)] : []),
    { kind: "checklist", items: [
      { text: "Пройди практику по слабой теме", ok: !sim },
      { text: "Перечитай чек-листы уроков", ok: false },
      { text: "Выбери спокойное время — экзамен нельзя поставить на паузу", ok: false },
    ] },
    { kind: "links", items: links },
    { kind: "chips", items: [{ label: "Волнуюсь перед экзаменом", send: "Я волнуюсь перед экзаменом" }] },
  ];
}

function cvAnswer(s: DataState): GuideBlock[] {
  const p = s.profile;
  const certs = s.attempts.filter((a) => a.personId === LEARNER_ID && a.status === "passed").length;
  const checks = [
    { text: "Пара слов о себе (от 80 символов)", ok: p.bio.trim().length >= 80 },
    { text: "Опыт и твои задачи", ok: p.experience.some((x) => x.highlights.trim().length > 20) },
    { text: "Учёба", ok: p.education.length > 0 },
    { text: "Языки", ok: p.languages.length > 0 },
    { text: "Желаемая роль", ok: !!p.desiredRole.trim() },
    { text: "Контакт для связи", ok: !!(p.phone.trim() || p.telegram.trim() || p.email.trim()) },
    { text: "Хотя бы один сертификат", ok: certs > 0 },
  ];
  const missing = checks.filter((c) => !c.ok).length;
  const tip = p.experience.some((x) => /\d/.test(x.highlights))
    ? "Хорошо, что в опыте есть цифры — работодатели это любят."
    : "Совет: добавь в опыт одну цифру — «вела 20 заездов за смену» звучит сильнее, чем «встречала гостей».";
  return [
    text(missing === 0 ? "Резюме собрано полностью. Можно отправлять." : `В резюме не хватает ${missing} ${missing === 1 ? "пункта" : missing < 5 ? "пунктов" : "пунктов"}. Вот что видит работодатель:`),
    { kind: "checklist", items: checks },
    text(tip),
    { kind: "links", items: [
      { title: "Заполнить профиль", to: "/skills/edit" },
      { title: "Посмотреть резюме", sub: "и скачать PDF", to: "/skills/cv" },
    ] },
  ];
}

function jobsAnswer(s: DataState): GuideBlock[] {
  const self = learnerAsTalentCandidate(s);
  const q = candidateQueue(s.vacancies, self, s.applications);
  if (self.availability === "not_looking") return [text("Сейчас поиск выключен — компании тебя не видят. Включи его в профиле, и я подберу вакансии."), { kind: "links", items: [{ title: "Включить поиск", to: "/skills/visibility" }] }];
  if (q.length === 0) return [text("Новых вакансий для тебя пока нет. Как только появятся — покажу на «Для тебя»."), { kind: "links", items: [{ title: "Все вакансии", to: "/talent" }] }];
  const ranked = [...q].sort((a, b) => b.cond.met / b.cond.total - a.cond.met / a.cond.total || Number(b.state === "incoming") - Number(a.state === "incoming"));
  const top = ranked.slice(0, 3);
  return [
    text(`Нашёл ${q.length} ${q.length === 1 ? "вакансию" : q.length < 5 ? "вакансии" : "вакансий"}. Лучше всего подходят:`),
    {
      kind: "links",
      items: top.map((c) => ({
        title: c.vacancy.title,
        sub: `${c.employer.name} · ${fmtSalary(c.vacancy)} · условия ${c.cond.met} из ${c.cond.total}${c.state === "incoming" ? " · уже ждут тебя" : ""}`,
        to: `/talent/vacancy/${c.vacancy.id}`,
        photo: c.vacancy.photo,
      })),
    },
    text("Я смотрел на график, город, оплату и оформление из твоих условий."),
    { kind: "chips", items: [{ label: "Подготовиться к собеседованию", send: "Хочу потренировать собеседование" }] },
  ];
}

function calmAnswer(): GuideBlock[] {
  return [
    text("Это нормально — волнуются все, даже опытные. Давай сначала выдохнем вместе: вдох, пауза, длинный выдох. Шар подскажет ритм."),
    { kind: "breath" },
    text("Потом три простые вещи: разбей задачу на маленький первый шаг, вспомни, что у тебя уже получилось, и не готовься в последнюю ночь — сон важнее."),
    text("Если тревога не отпускает неделями, поговори с близким человеком или специалистом. Это сильный шаг, а не слабость."),
    { kind: "links", items: [{ title: "Самочувствие", sub: "Отметить неделю и упражнения", to: "/wellbeing" }] },
    { kind: "chips", items: [{ label: "План к экзамену", send: "Помоги подготовиться к экзамену" }, { label: "Репетиция собеседования", send: "Хочу потренировать собеседование" }] },
  ];
}

/* ---------- interview rehearsal ---------- */

const INTERVIEW_Q = [
  "Расскажи о себе за минуту: кто ты и почему гостеприимство?",
  "Гость пришёл к стойке недовольный: номер не тот, что он бронировал. Что сделаешь?",
  "Расскажи о случае, когда в команде что-то пошло не по плану.",
  "Гость спросил то, чего ты не знаешь. Как ответишь?",
];

function reviewAnswer(q: number, raw: string): string {
  const a = raw.toLowerCase();
  const words = raw.trim().split(/\s+/).filter(Boolean).length;
  const good: string[] = [];
  const better: string[] = [];
  if (words < 12) better.push("Ответ короткий — добавь пример из жизни, 3–5 предложений.");
  else good.push("Хорошая длина — по делу.");
  if (/однажды|был случай|когда я|на практике|на стажир|в прошлом/.test(a)) good.push("Есть живой пример — это запоминается.");
  else if (q !== 3) better.push("Добавь конкретный случай: «однажды…», «на практике…».");
  if (q === 1) {
    const steps = [/выслуш/, /извин|понима|сожале/, /уточн|провер/, /предлож|вариант|решени/];
    const hit = steps.filter((r) => r.test(a)).length;
    if (hit >= 3) good.push("Ты идёшь по формуле: выслушать, признать, проверить, предложить.");
    else better.push("Опора: выслушать → признать неудобство → проверить бронь → предложить решение → проконтролировать.");
    if (/бесплатн|компенс|скидк/.test(a)) better.push("Осторожно с обещаниями компенсации — сначала проверь свои полномочия.");
  }
  if (q === 3) {
    if (/уточн|узна|спрош|коллег|провер|верн/.test(a)) good.push("Честно и с действием: уточнишь и вернёшься — так и нужно.");
    else better.push("Скажи, что уточнишь и когда вернёшься с ответом. Не придумывай.");
  }
  if (q === 0 && !/гост|люд|сервис|гостеприим/.test(a)) better.push("Скажи, что тебе нравится в работе с людьми — это главный вопрос.");
  if (/в итоге|результат|получилось|довол/.test(a)) good.push("Есть результат — это сильная концовка.");
  const out: string[] = [];
  if (good.length) out.push("Сильно: " + good.slice(0, 2).join(" "));
  if (better.length) out.push("Можно лучше: " + better.slice(0, 2).join(" "));
  return out.join("\n");
}

/* ---------- orientation quiz ---------- */

const ORIENT_Q: { q: string; options: { label: string; dept: string[] }[] }[] = [
  {
    q: "Что тебе ближе?",
    options: [
      { label: "Общаться с людьми", dept: ["fo", "fb"] },
      { label: "Порядок и системы", dept: ["res", "ops"] },
      { label: "Детали и красота", dept: ["hk", "fb"] },
      { label: "Командный драйв", dept: ["fb", "ops"] },
    ],
  },
  {
    q: "Какой ритм тебе по душе?",
    options: [
      { label: "Быстрый, всё время движение", dept: ["fb", "fo"] },
      { label: "Спокойный, сосредоточенный", dept: ["res", "hk"] },
      { label: "Разный, без рутины", dept: ["ops", "fo"] },
    ],
  },
  {
    q: "Когда удобнее работать?",
    options: [
      { label: "Днём", dept: ["hk", "res"] },
      { label: "Вечером", dept: ["fb"] },
      { label: "Посменно, мне ок", dept: ["fo", "ops"] },
    ],
  },
  {
    q: "Что сейчас важнее?",
    options: [
      { label: "Опыт и обучение", dept: [] },
      { label: "Деньги", dept: [] },
      { label: "Гибкость, сезон", dept: [] },
    ],
  },
];

const DEPT_ROLE: Record<string, { name: string; why: string }> = {
  fo: { name: "Служба приёма (Front Office)", why: "много общения, гости, решение вопросов на месте" },
  res: { name: "Бронирование", why: "системы, точность, спокойная работа с CRM" },
  fb: { name: "Ресторан и бар (F&B)", why: "команда, движение, вечерний драйв" },
  hk: { name: "Housekeeping и контроль качества", why: "внимание к деталям, видимый результат" },
  ops: { name: "Операции и координация смены", why: "разные задачи, организация людей и процессов" },
};

function orientResult(s: DataState, answers: string[]): GuideBlock[] {
  const score: Record<string, number> = {};
  answers.slice(0, 3).forEach((ans, i) => {
    ORIENT_Q[i].options.find((o) => o.label === ans)?.dept.forEach((d) => (score[d] = (score[d] ?? 0) + 1));
  });
  const top = Object.entries(score)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([d]) => d);
  if (top.length === 0) top.push("fo");
  const priority = answers[3];
  const self = learnerAsTalentCandidate(s);
  const queue = candidateQueue(s.vacancies, self, s.applications);
  const vac = queue
    .filter((c) => top.includes(c.vacancy.departmentId))
    .filter((c) => (priority === "Гибкость, сезон" ? c.vacancy.employment !== "full" : priority === "Опыт и обучение" ? c.vacancy.trains || c.vacancy.employment === "internship" : true))
    .sort((a, b) => (priority === "Деньги" ? b.vacancy.salaryMax - a.vacancy.salaryMax : 0))
    .slice(0, 2);
  const progs = programs.filter((p) => top.includes(p.departmentId)).slice(0, 2);
  return [
    text(`Похоже, тебе подойдёт: ${top.map((d) => DEPT_ROLE[d].name).join(" или ")}.`),
    { kind: "checklist", items: top.map((d) => ({ text: `${DEPT_ROLE[d].name}: ${DEPT_ROLE[d].why}`, ok: true })) },
    text("Это не приговор, а точка старта. Попробуй курс — по нему станет понятно, твоё ли это."),
    ...(progs.length ? [{ kind: "links", items: progs.map((p) => ({ title: p.title, sub: "курс-знакомство", to: `/learning/program/${p.id}`, photo: p.cover })) } as GuideBlock] : []),
    ...(vac.length
      ? [text(priority ? `Вакансии с учётом «${lower(priority)}»:` : "Вакансии по этому направлению:"), { kind: "links", items: vac.map((c) => ({ title: c.vacancy.title, sub: `${c.employer.name} · ${fmtSalary(c.vacancy)}`, to: `/talent/vacancy/${c.vacancy.id}`, photo: c.vacancy.photo })) } as GuideBlock]
      : []),
    { kind: "chips", items: [{ label: "Пройти ещё раз", send: "Помоги понять, кем мне работать" }, { label: "Что прокачать", send: "Что мне прокачать?" }] },
  ];
}

/* ---------- the reply ---------- */

export interface GuideReply {
  blocks: GuideBlock[];
  topic: GuideTopic;
  flow?: GuideFlow;
}

export function greeting(s: DataState): string {
  return `Привет${firstName(s) ? ", " + firstName(s) : ""}!`;
}

export function reply(s: DataState, thread: GuideThread | undefined, input: string): GuideReply {
  const flow = thread?.flow;
  const topicNow = detectTopic(input);
  const switching = topicNow !== "free" && flow && !/^(пропустить|дальше)$/i.test(input.trim()) && (flow.kind === "interview" ? topicNow !== "interview" && input.length < 60 : !ORIENT_Q[flow.step]?.options.some((o) => o.label === input));

  // continue a running flow
  if (flow && !switching) {
    if (flow.kind === "interview") {
      const review = /^пропустить$/i.test(input.trim()) ? "Пропустим." : reviewAnswer(flow.step, input);
      const answers = [...flow.answers, input];
      const step = flow.step + 1;
      if (step >= INTERVIEW_Q.length) {
        const sim = simulations.find((x) => x.id === "S01");
        return {
          topic: "interview",
          blocks: [
            text(review),
            text("Готово — четыре вопроса позади. Главное на собеседовании: живые примеры, честность и забота о госте. Ты справишься."),
            ...(sim ? [{ kind: "links", items: [{ title: sim.title, sub: "потренируй разговор с гостем", to: `/simulation/${sim.id}` }] } as GuideBlock] : []),
            { kind: "chips", items: [{ label: "Ещё раз", send: "Хочу потренировать собеседование" }, { label: "Лучшие вакансии", send: "Какие вакансии мне подходят лучше всего?" }] },
          ],
        };
      }
      return {
        topic: "interview",
        flow: { kind: "interview", step, answers },
        blocks: [text(review), text(`Вопрос ${step + 1} из ${INTERVIEW_Q.length}. ${INTERVIEW_Q[step]}`), { kind: "chips", items: [{ label: "Пропустить", send: "Пропустить" }] }],
      };
    }
    // orientation
    const answers = [...flow.answers, input];
    const step = flow.step + 1;
    if (step >= ORIENT_Q.length) return { topic: "orient", blocks: orientResult(s, answers) };
    return {
      topic: "orient",
      flow: { kind: "orient", step, answers },
      blocks: [text(ORIENT_Q[step].q), { kind: "chips", items: ORIENT_Q[step].options.map((o) => ({ label: o.label, send: o.label })) }],
    };
  }

  if (topicNow === "onboard" || (topicNow === "free" && thread?.topic === "onboard")) return { topic: "onboard", blocks: onboardAnswer(input) };

  switch (topicNow) {
    case "skills":
      return { topic: "skills", blocks: skillsAnswer(s) };
    case "exam":
      return { topic: "exam", blocks: examAnswer(s) };
    case "cv":
      return { topic: "cv", blocks: cvAnswer(s) };
    case "jobs":
      return { topic: "jobs", blocks: jobsAnswer(s) };
    case "calm":
      return { topic: "calm", blocks: calmAnswer() };
    case "interview":
      return {
        topic: "interview",
        flow: { kind: "interview", step: 0, answers: [] },
        blocks: [
          text("Давай! Я задам 4 вопроса, как на настоящем собеседовании в отель. Отвечай как вслух — после каждого скажу, что сильно и что улучшить."),
          text(`Вопрос 1 из ${INTERVIEW_Q.length}. ${INTERVIEW_Q[0]}`),
        ],
      };
    case "orient":
      return {
        topic: "orient",
        flow: { kind: "orient", step: 0, answers: [] },
        blocks: [
          text("Четыре быстрых вопроса — и я подскажу направление в гостеприимстве. Выбирай, что ближе."),
          text(ORIENT_Q[0].q),
          { kind: "chips", items: ORIENT_Q[0].options.map((o) => ({ label: o.label, send: o.label })) },
        ],
      };
    default:
      return {
        topic: "free",
        blocks: [text("Этого я не знаю. Отвечаю по стандартам отеля, адаптации, учёбе и работе. Выбери, с чего начнём:"), MENU],
      };
  }
}

/** Short title for the history list. */
export function threadTitle(topic: GuideTopic, firstInput: string): string {
  const t = TOPICS.find((x) => x.id === topic);
  if (t) return t.label;
  return firstInput.length > 40 ? firstInput.slice(0, 38) + "…" : firstInput;
}

/** What the Navigator suggests first, from the student's state (used for the welcome screen). */
export function nudge(s: DataState): { label: string; send: string } | null {
  const cov = roleCoverage(s, LEARNER_ID);
  const next = exams.find((e) => e.status === "ready" && examStatusFor(s, LEARNER_ID, e.id) === "not_started" && !examAvailability(s, LEARNER_ID, e.id).locked);
  if (!s.profile.bio.trim() || s.profile.experience.length === 0) return { label: "Резюме можно усилить — посмотрим?", send: "Проверь моё резюме" };
  if (cov.total - cov.confirmed > 0 && next) return { label: `Подготовимся к «${next.title}»?`, send: "Помоги подготовиться к экзамену" };
  return null;
}

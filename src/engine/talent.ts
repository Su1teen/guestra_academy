import type { Application, Employer, PerkKey, TalentCandidate, TalentPrefs, Vacancy } from "@/domain/types";
import { employerById } from "@/data/hiring";
import { matchCandidate, type CandidateMatch } from "./hiring";

/**
 * Guestra Talent — deterministic marketplace logic.
 * Two different results are never merged into one score: how well the vacancy meets the candidate's
 * conditions, and how well the candidate's evidence covers the role requirements.
 */

export const PERK_LABEL: Record<PerkKey, string> = {
  housing: "Проживание",
  meals: "Питание",
  transfer: "Трансфер",
  official: "Официальное оформление",
  training: "Обучение",
  tips: "Чаевые / сервисный сбор",
  bonus: "Бонусы",
  uniform: "Форма",
};

export const PERK_KEYS = Object.keys(PERK_LABEL) as PerkKey[];

export const SEARCH_STATUS = {
  actively_looking: { label: "Активно ищу", hint: "Получаю предложения и сам откликаюсь" },
  open: { label: "Открыт к предложениям", hint: "Не планирую уход, но посмотрю подходящие роли" },
  not_looking: { label: "Не ищу", hint: "Профиль не участвует в подборе; обучение доступно" },
} as const;

export const EMPLOYMENT_LABEL: Record<Vacancy["employment"], string> = {
  full: "Постоянная работа",
  seasonal: "Сезон",
  internship: "Стажировка",
};

export const SCHEDULE_OPTIONS = ["2/2", "5/2", "15/15", "Сутки/трое", "Вечерние"];
export const WORK_STYLE_OPTIONS = [
  "Чёткие стандарты",
  "Автономия",
  "Наставник рядом",
  "Небольшая команда",
  "Крупный объект",
  "Интенсивный сервис",
  "Рост до руководителя",
  "Хочу учиться",
];

export const fmtMoney = (n: number) => `${Math.round(n / 1000)} 000 ₸`;
export const fmtSalary = (v: Pick<Vacancy, "salaryMin" | "salaryMax">) => `${Math.round(v.salaryMin / 1000)}–${Math.round(v.salaryMax / 1000)} тыс. ₸`;

// ── Conditions: the vacancy against the candidate's own requirements ──────────
export type CondStatus = "ok" | "discuss" | "miss";
export interface CondRow {
  key: string;
  label: string;
  status: CondStatus;
  must: boolean;
}

export interface ConditionsFit {
  rows: CondRow[];
  /** Mandatory conditions met (including "ready to discuss"). */
  met: number;
  total: number;
  misses: CondRow[];
  /** Nice-to-have perks the vacancy offers. */
  bonus: PerkKey[];
}

export function conditionsFit(prefs: TalentPrefs, relocationReady: boolean, v: Vacancy): ConditionsFit {
  const rows: CondRow[] = [];
  rows.push(
    v.salaryMax >= prefs.salaryMin
      ? { key: "salary", label: `Оплата ${fmtSalary(v)} пересекается с ожиданиями`, status: "ok", must: true }
      : prefs.salaryFlexible
        ? { key: "salary", label: `Оплата ниже ожиданий (${fmtSalary(v)}), вы готовы обсуждать`, status: "discuss", must: true }
        : { key: "salary", label: `Оплата ${fmtSalary(v)} ниже ожиданий`, status: "miss", must: true },
  );
  rows.push(
    prefs.schedules.includes(v.schedule)
      ? { key: "schedule", label: `График ${v.schedule} подходит`, status: "ok", must: true }
      : { key: "schedule", label: `График ${v.schedule} не из ваших`, status: "miss", must: true },
  );
  rows.push(
    prefs.cities.includes(v.city)
      ? { key: "city", label: `${v.city} — в ваших городах`, status: "ok", must: true }
      : relocationReady
        ? { key: "city", label: `${v.city} — потребуется переезд`, status: "discuss", must: true }
        : { key: "city", label: `${v.city} — не ваш город`, status: "miss", must: true },
  );
  for (const p of prefs.mustHave) {
    rows.push(
      v.perks.includes(p)
        ? { key: p, label: `${PERK_LABEL[p]} есть`, status: "ok", must: true }
        : { key: p, label: `${PERK_LABEL[p]} не указано`, status: "miss", must: true },
    );
  }
  const must = rows.filter((r) => r.must);
  return {
    rows,
    met: must.filter((r) => r.status !== "miss").length,
    total: must.length,
    misses: must.filter((r) => r.status === "miss"),
    bonus: prefs.niceToHave.filter((p) => v.perks.includes(p)),
  };
}

/** Short, explainable reasons for a recommendation — never a "98% match". */
export function reasonsFor(cond: ConditionsFit, req: CandidateMatch, v: Vacancy): { text: string; tone: "good" | "note" }[] {
  const out: { text: string; tone: "good" | "note" }[] = [];
  if (cond.misses.length === 0) out.push({ text: `Подходят ваши условия: ${cond.met} из ${cond.total}`, tone: "good" });
  else out.push({ text: cond.misses.map((m) => m.label).join("; "), tone: "note" });
  if (req.total) out.push({
    text: `${req.confirmed} из ${req.total} требований роли подтверждены${req.practice ? `, ещё ${req.practice} — практикой` : ""}`,
    tone: req.confirmed >= Math.ceil(req.total / 2) ? "good" : "note",
  });
  if (v.trains && req.gaps.length > 0) out.push({ text: "Работодатель готов обучать недостающему", tone: "good" });
  return out;
}

// ── Link state between a candidate and a vacancy ──────────────────────────────
export type Side = "candidate" | "employer";
export type LinkState = "none" | "saved" | "skipped" | "outgoing" | "incoming" | "match" | "declined" | "closed";

export const isMatch = (a?: Application) => !!a && a.candidateAction === "interested" && a.employerAction === "interested";

/**
 * What one side sees. Private actions of the other side (save, skip) are never exposed:
 * the candidate does not learn that an employer saved or skipped them.
 */
export function linkState(a: Application | undefined, side: Side, v: Vacancy | undefined): LinkState {
  if (!a) return v && v.status !== "open" ? "closed" : "none";
  if (a.closedBy) return "closed";
  if (a.candidateAction === "declined" || a.employerAction === "declined") return "declined";
  if (isMatch(a)) return v?.status === "closed" ? "closed" : "match";
  if (v && v.status !== "open") return "closed";
  const mine = side === "candidate" ? a.candidateAction : a.employerAction;
  const theirs = side === "candidate" ? a.employerAction : a.candidateAction;
  if (theirs === "interested" && mine !== "skipped") return "incoming";
  if (mine === "interested") return "outgoing";
  if (mine === "saved") return "saved";
  if (mine === "skipped") return "skipped";
  return "none";
}

export const LINK_LABEL: Record<Side, Record<LinkState, string>> = {
  candidate: {
    none: "",
    saved: "Сохранено",
    skipped: "Пропущено",
    outgoing: "Вы откликнулись · ждём ответа",
    incoming: "Вам предложили",
    match: "Взаимный интерес",
    declined: "Не продолжено",
    closed: "Вакансия закрыта",
  },
  employer: {
    none: "",
    saved: "В подборке",
    skipped: "Пропущен",
    outgoing: "Интерес отправлен · ждём ответа",
    incoming: "Откликнулся",
    match: "Взаимный интерес",
    declined: "Не продолжено",
    closed: "Закрыто",
  },
};

// ── Privacy ───────────────────────────────────────────────────────────────────
export function visibleToEmployer(c: TalentCandidate, employerId: string): boolean {
  return c.availability !== "not_looking" && !c.talent.excludedEmployerIds.includes(employerId);
}

export const isRevealed = (c: TalentCandidate, a?: Application) => c.talent.visibility === "named" || !!a?.revealed;

export interface EmployerView {
  anonymous: boolean;
  name: string;
  mark: string;
  headline: string;
  city: string;
  experience: { title: string; where: string; when: string; text?: string }[];
  /** О себе — только после раскрытия: по тексту можно узнать человека. */
  bio?: string;
  skills: string[];
  languages: string[];
  tools: string[];
  education: { title: string; detail?: string }[];
  endorsements: { kind: string; text?: string; author?: string; source: string; verified: boolean }[];
  certificates: { title: string; issuer: string; code?: string }[];
  contacts?: { phone?: string; email?: string; telegram?: string };
}

const yearsLabel = (y: number, worked: boolean) => (y === 0 ? (worked ? "опыт меньше года" : "без опыта работы") : y === 1 ? "1 год опыта" : y < 5 ? `${y} года опыта` : `${y} лет опыта`);

export const ENDORSEMENT_LABEL: Record<string, string> = {
  work: "Подтверждение работы",
  skill: "Подтверждение навыка",
  recommendation: "Рекомендация",
  achievement: "Достижение",
  training: "Практика / обучение",
};

/**
 * How an employer sees a candidate. Before reveal: alias, generalised workplaces and education,
 * counts instead of texts that could identify the person, no contacts and no files.
 */
export function employerView(c: TalentCandidate, a?: Application): EmployerView {
  const open = isRevealed(c, a);
  const showContacts = open && (isMatch(a) || !!a?.revealed);
  const published = c.endorsements.filter((e) => e.status === "published");
  return {
    anonymous: !open,
    name: open ? c.name : c.talent.alias,
    mark: open ? c.initials : c.talent.alias.slice(0, 1).toUpperCase(),
    headline: `${c.roleTitle} · ${yearsLabel(c.yearsExperience, c.experience.length > 0)}`,
    city: c.city,
    bio: open ? c.bio : undefined,
    skills: c.specializations,
    languages: c.languages,
    tools: c.talent.tools,
    experience: c.experience.map((e) =>
      open
        ? { title: e.role, where: `${e.company}, ${e.city}`, when: e.period, text: e.highlights }
        : { title: e.role, where: e.companyType ?? "Компания", when: e.duration ?? "" },
    ),
    education: c.education.map((e) => (open ? { title: e.institution, detail: `${e.degree}, ${e.year}` } : { title: e.levelLabel ?? "Профильное образование" })),
    endorsements: published.map((e) =>
      open
        ? { kind: ENDORSEMENT_LABEL[e.kind], text: e.text, author: `${e.author}, ${e.authorRole}`, source: e.org, verified: e.verified }
        : { kind: ENDORSEMENT_LABEL[e.kind], source: e.orgType, verified: e.verified },
    ),
    certificates: c.certificates.map((x) => ({ title: x.title, issuer: x.issuer, code: open ? x.code : undefined })),
    contacts: showContacts ? { phone: c.phone, email: c.email, telegram: c.telegram } : undefined,
  };
}

// ── Discovery queues ─────────────────────────────────────────────────────────
export interface VacancyCard {
  vacancy: Vacancy;
  employer: Employer;
  app?: Application;
  state: LinkState;
  cond: ConditionsFit;
  req: CandidateMatch;
}

export function vacancyCard(v: Vacancy, self: TalentCandidate, apps: Application[]): VacancyCard {
  const app = apps.find((a) => a.vacancyId === v.id && a.candidateId === self.id);
  return {
    vacancy: v,
    employer: employerById[v.employerId],
    app,
    state: linkState(app, "candidate", v),
    cond: conditionsFit(self.talent, self.relocationReady, v),
    req: matchCandidate(v, self),
  };
}

/** Open market vacancies the candidate has not acted on yet; employer offers first, then fit. */
export function candidateQueue(vacs: Vacancy[], self: TalentCandidate, apps: Application[]): VacancyCard[] {
  return vacs
    .filter((v) => v.status === "open" && !v.internal && !self.talent.excludedEmployerIds.includes(v.employerId))
    .map((v) => vacancyCard(v, self, apps))
    .filter((c) => c.state === "none" || c.state === "incoming")
    .sort(
      (a, b) =>
        Number(b.state === "incoming") - Number(a.state === "incoming") ||
        a.cond.misses.length - b.cond.misses.length ||
        b.req.confirmed - a.req.confirmed ||
        b.vacancy.openedAt.localeCompare(a.vacancy.openedAt),
    );
}

export interface CandidateCard {
  candidate: TalentCandidate;
  app?: Application;
  state: LinkState;
  req: CandidateMatch;
  cond: ConditionsFit;
  view: EmployerView;
}

export function candidateCard(v: Vacancy, c: TalentCandidate, apps: Application[]): CandidateCard {
  const app = apps.find((a) => a.vacancyId === v.id && a.candidateId === c.id);
  return {
    candidate: c,
    app,
    state: linkState(app, "employer", v),
    req: matchCandidate(v, c),
    cond: conditionsFit(c.talent, c.relocationReady, v),
    view: employerView(c, app),
  };
}

/** Candidates the employer may see for a vacancy and has not acted on; ranked by evidence, then conditions. */
export function employerQueue(v: Vacancy, candidates: TalentCandidate[], apps: Application[]): CandidateCard[] {
  return candidates
    .filter((c) => visibleToEmployer(c, v.employerId))
    .map((c) => candidateCard(v, c, apps))
    .filter((x) => x.state === "none" || (x.state === "incoming" && !x.app?.employerAction))
    .sort(
      (a, b) =>
        Number(b.state === "incoming") - Number(a.state === "incoming") ||
        b.req.confirmed - a.req.confirmed ||
        a.cond.misses.length - b.cond.misses.length ||
        b.req.practice - a.req.practice ||
        a.candidate.id.localeCompare(b.candidate.id),
    );
}

/** Unread = messages from the other side after the last read mark. */
export function unreadCount(messages: { appId: string; from: string; at: string }[], a: Application, side: Side): number {
  const other = side === "candidate" ? "employer" : "candidate";
  const read = a.readAt?.[side] ?? "";
  return messages.filter((m) => m.appId === a.id && m.from === other && m.at > read).length;
}

export const TEMPLATES: Record<Side, string[]> = {
  employer: [
    "Здравствуйте! Нам интересен ваш опыт. Хотели бы обсудить вакансию.",
    "Удобен ли вам указанный график?",
    "Когда вы готовы приступить к работе?",
    "Предлагаем коротко созвониться. Когда вам удобно?",
    "Можем предложить обучение недостающему навыку.",
    "Благодарим за интерес к вакансии.",
  ],
  candidate: [
    "Спасибо за предложение, мне интересно узнать подробнее.",
    "Хотелось бы уточнить график и условия оплаты.",
    "Смогу приступить после согласования даты.",
    "Когда можно созвониться или встретиться?",
    "Подскажите адрес и к кому обратиться.",
    "Готов обсудить обучение и практическую проверку.",
    "Спасибо, предложение сейчас не актуально.",
  ],
};

/** Badge for the Talent nav item: offers to answer + unread messages (candidate) or new interests + unread (employer). */
export function talentBadge(s: { role: string; applications: Application[]; vacancies: Vacancy[]; messages: { appId: string; from: string; at: string }[] }): number {
  const vac = (id: string) => s.vacancies.find((v) => v.id === id);
  if (s.role === "learner") {
    const mine = s.applications.filter((a) => a.candidateId === "cand-learner");
    return mine.reduce((t, a) => {
      const st = linkState(a, "candidate", vac(a.vacancyId));
      const waits = (a.stage === "interview" && a.interview?.slots?.length && !a.interview.confirmedAt) || (a.stage === "offer" && a.offer && !a.offer.answer);
      return t + (st === "incoming" ? 1 : st === "match" ? Math.max(waits ? 1 : 0, unreadCount(s.messages, a, "candidate")) : 0);
    }, 0);
  }
  if (s.role === "manager") {
    const own = s.applications.filter((a) => vac(a.vacancyId)?.employerId === "emp-gh");
    return own.reduce((t, a) => {
      const st = linkState(a, "employer", vac(a.vacancyId));
      return t + (st === "incoming" && !a.employerAction ? 1 : st === "match" ? unreadCount(s.messages, a, "employer") : 0);
    }, 0);
  }
  return 0;
}

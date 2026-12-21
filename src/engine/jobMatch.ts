import { profById, type ConditionId, type ProfId } from "@/data/discovery";
import type { Vacancy } from "@/domain/types";
import { STRENGTH_LABEL, fits, subjectProfs, type Discovery, type Strength } from "./discovery";
import { cvRoles, cvSkillsFor, roleOfTitle, type Cv } from "./cv";
import type { VacancyCard } from "./talent";

/**
 * Мэтчи на бирже. Складываются из того, что человек сказал сам: направления и лайки, ответы, резюме,
 * город и «точно не хочу», начатый путь, отклики и пропуски. Порядок — по сумме, но наружу выходят
 * только слова и причины: процентов «совпадения» нет (DESIGN-SYSTEM §11).
 */
export function profOfVacancy(v: Pick<Vacancy, "title" | "roleProfileId">): ProfId {
  if (v.roleProfileId.startsWith("mk-")) return v.roleProfileId.slice(3) as ProfId;
  if (/официант|хостес/i.test(v.title)) return "waiter";
  if (/консьерж|guest relations/i.test(v.title)) return "concierge";
  return roleOfTitle(v.title) ?? (v.roleProfileId.startsWith("rp-hk") ? "housekeeping" : "fo");
}

export type ReasonKind = "interest" | "cv" | "place" | "growth" | "study" | "behaviour";
export interface JobMatch {
  card: VacancyCard;
  prof: ProfId;
  strength: Strength;
  score: number;
  reasons: { kind: ReasonKind; text: string }[];
  /** Чего не хватает или что проверить — честно и до отклика. */
  gaps: string[];
}
export interface MatchInput {
  d: Discovery;
  cv?: Cv;
  /** Начатые пути Guestra. */
  paths: ProfId[];
}

const NOT_TEXT: Partial<Record<ConditionId, string>> = { night: "ночные смены", alcohol: "работа с алкоголем", calls: "много звонков", standing: "весь день на ногах" };
/** Старшие роли: без опыта в профессии показываем как цель, а не как мэтч. */
const SENIOR = /старш|супервайзер|дежурный менеджер|guest relations/i;

export function jobMatches(cards: VacancyCard[], { d, cv, paths }: MatchInput): JobMatch[] {
  const all = new Map(fits(d).map((f) => [f.prof.id, f]));
  const roles = cv ? cvRoles(cv) : [];
  const study = subjectProfs(d.subject);
  const acted = new Map<ProfId, number>();
  cards.forEach((c) => {
    const k = c.app?.candidateAction;
    if (!k) return;
    const p = profOfVacancy(c.vacancy);
    acted.set(p, (acted.get(p) ?? 0) + (k === "skipped" ? -1 : k === "interested" || k === "saved" ? 1 : 0));
  });

  return cards
    .filter((c) => c.vacancy.status === "open" && !c.vacancy.internal && (c.state === "none" || c.state === "incoming" || c.state === "saved"))
    .map((c): JobMatch => {
      const v = c.vacancy;
      const prof = profOfVacancy(v);
      const p = profById[prof];
      const f = all.get(prof);
      const reasons: JobMatch["reasons"] = [];
      const gaps: string[] = [];
      let score = 0;

      // 1. Интересы: выбранное направление важнее всего, потом лайк, потом ответы.
      const chosen = d.directions.includes(prof);
      if (chosen) { score += 40; reasons.push({ kind: "interest", text: `Твоё направление: ${p.title.toLowerCase()}` }); }
      else if (d.likes[prof] === "like") { score += 25; reasons.push({ kind: "interest", text: "Тебе понравилась эта профессия" }); }
      else if (f && f.strength !== "look") { score += f.strength === "very" ? 22 : 14; reasons.push({ kind: "interest", text: `По ответам: ${STRENGTH_LABEL[f.strength].toLowerCase()}` }); }
      if (d.likes[prof] === "skip" && !chosen) score -= 15;

      // 2. Резюме: опыт в этой роли и навыки, которые в ней нужны.
      const skills = cv ? cvSkillsFor(cv, prof) : [];
      const worked = roles.includes(prof);
      if (worked) { score += 25; reasons.push({ kind: "cv", text: "В резюме есть опыт в этой роли" }); }
      if (skills.length) {
        score += Math.min(18, skills.length * 6);
        reasons.push({ kind: "cv", text: `Из резюме пригодится: ${skills.slice(0, 2).map((s) => (/^[A-Z]{2}|^Excel/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))).join(", ")}` });
      }

      // 3. Учёба и рост.
      if (study.includes(prof)) { score += 6; reasons.push({ kind: "study", text: "Близко к тому, что ты изучаешь" }); }
      if (paths.includes(prof)) { score += 6; reasons.push({ kind: "growth", text: "Ты уже идёшь по этому пути в Guestra" }); }
      if (v.trains && !worked) { score += 8; reasons.push({ kind: "growth", text: "Обучают на месте" }); }
      else if (!v.trains && !worked && cv) { score -= 8; gaps.push("Обучение не обещают, а опыта в этой роли в резюме нет"); }
      if (SENIOR.test(v.title) && !worked) { score -= 20; gaps.push("Старшая роль: обычно сначала нужен опыт"); }

      // 4. Условия: город и «точно не хочу».
      const city = d.reality.city;
      if (city && v.city === city) { score += 12; reasons.push({ kind: "place", text: `${city} — твой город` }); }
      else if (city) {
        const noMove = d.reality.not.includes("move");
        score -= noMove ? 25 : 6;
        gaps.push(v.perks.includes("housing") ? `${v.city}: другой город, но жильё дают` : `${v.city}: другой город`);
      }
      // Ночь — свойство вакансии, а не профессии: у дневного администратора её нет.
      const hits = d.reality.not.filter((x) => x !== "move" && (x === "night" ? /ноч/i.test(`${v.title} ${v.shift}`) : p.conditions.includes(x)));
      if (hits.length) { score -= hits.length * 15; gaps.push(`Здесь бывает то, чего ты не хочешь: ${hits.map((x) => NOT_TEXT[x]).join(", ")}`); }

      // 5. Поведение: похожее на то, что сохраняешь, — выше; что пропускаешь — ниже.
      const b = Math.max(-2, Math.min(2, acted.get(prof) ?? 0));
      score += b * 5;
      if (b > 0 && c.state === "none") reasons.push({ kind: "behaviour", text: "Похоже на то, что ты уже отметил" });
      if (c.state === "incoming") { score += 15; reasons.unshift({ kind: "behaviour", text: "Компания сама тебя позвала" }); }

      const strength: Strength = score >= 60 && !hits.length ? "very" : score >= 35 ? "fits" : "look";
      return { card: c, prof, strength, score, reasons: reasons.slice(0, 4), gaps };
    })
    .sort((a, b) => b.score - a.score || b.card.vacancy.openedAt.localeCompare(a.card.vacancy.openedAt) || a.card.vacancy.id.localeCompare(b.card.vacancy.id));
}

/** Черновик сопроводительного: только факты из резюме и вакансии. Человек правит перед отправкой.
 *  Без имени — без мест работы и вуза: по ним человека легко узнать. */
export function draftLetter(m: { title: string; company: string }, cv: Cv | undefined, prof: ProfId, named: boolean): string {
  const x = cv?.experience[0];
  const e = cv?.education[0];
  const skills = cv ? cvSkillsFor(cv, prof).slice(0, 2) : [];
  return [
    `Здравствуйте! Меня заинтересовала вакансия «${m.title}» в компании ${m.company}.`,
    x?.role ? `Мой опыт: ${x.role}${named && x.company ? `, ${x.company}` : ""}.` : named && e?.institution ? `Моя учёба: ${e.institution}${e.degree ? `, ${e.degree}` : ""}.` : "",
    skills.length ? `Пригодится: ${skills.join(", ").toLowerCase()}.` : "",
    "Давайте обсудим детали."
  ].filter(Boolean).join(" ");
}

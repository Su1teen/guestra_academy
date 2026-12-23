import { lower } from "@/i18n/runtime";
import { reply, type GuideBlock, type GuideContext, type GuideReply, type GuideThread } from "@/engine/guide";
import type { DataState } from "@/store/store";
import { skillById } from "@/data/skills";
import { LESSON_GUIDES, clock } from "@/data/lessonTutor";
import { findNote } from "@/engine/tutor";
import { roleById } from "@/data/paths";
import { fitRoles, recommended, pathView, roleVacancies } from "@/engine/path";
import { candidateQueue, fmtSalary, vacancyCard } from "@/engine/talent";
import { parseVacancySearch, searchVacancies } from "@/engine/vacancySearch";
import { learnerAsTalentCandidate } from "@/engine/rating";
import { simulations } from "@/data/programs";
import { examById } from "@/data/exams";
import type { PathExtra } from "@/engine/path";
import type { PathState } from "../path/pathStore";
import { coachSummary } from "./memory";
import { isCrisis } from "@/engine/wellbeing";
import { adaptSummary, answerWork, isWorkQuestion } from "@/engine/adaptation";
import { drillById, DRILLS, ADAPT_DEPT } from "@/data/adaptation";
import { LEARNER_ID } from "@/data/org";
import { useDay } from "@/features/day/dayStore";
import { stepLink } from "@/features/adaptation/stepLink";
import { HELP_LINES } from "@/data/wellbeing";
import { applyNote, useDiscovery } from "@/features/discover/discoveryStore";
import { levelById, TYPE_INFO, type LevelId } from "@/data/discovery";
import { fits as discoveryFits, matches as discoveryMatches, nextLevel, riasecScores, topTypes } from "@/engine/discovery";

/** What «Открытия» found, in one line: code, matches, next level. Private, never for employers. */
export function discoverySummary(): string {
  const d = useDiscovery.getState();
  const sc = riasecScores(d);
  if (!sc) return "";
  const m = discoveryMatches(d, discoveryFits(d)).mutual.map((f) => f.prof.title);
  return ["Код: " + topTypes(sc).map((t) => TYPE_INFO[t].name).join(", "), m.length && "Мэтчи: " + m.join(", ")].filter(Boolean).join(". ");
}

const text = (text: string): GuideBlock => ({ kind: "text", text });
export function contextForPath(path: string): GuideContext | undefined {
  const lesson = /^\/learning\/lesson\/([^/]+)/.exec(path);
  const exam = /^\/assessment\/([^/]+)/.exec(path);
  return lesson ? { lessonId: lesson[1] } : exam ? { examId: exam[1] } : undefined;
}

/** Смена и адаптация: план, тренировка с гостем и ответ из утверждённых стандартов со ссылкой. */
function shiftReply(s: DataState, q: string, input: string): GuideReply | undefined {
  const fo = s.people.find((p) => p.id === LEARNER_ID)?.departmentId === ADAPT_DEPT;
  if (fo && /адаптац|что (мне )?(делать|осталось) сегодня|мой план/.test(q) && !/rixos|риксос/.test(q)) {
    const a = adaptSummary(s, LEARNER_ID, !!useDay.getState().doneAt);
    const next = a.next && stepLink(a.next.step);
    return { topic: "adapt", blocks: [
      text(`Сделано ${a.done} из ${a.total}.` + (a.next ? ` Сейчас: «${a.next.step.title}». ${a.next.step.why}` : " Всё, что зависит от тебя, сделано.")),
      ...(a.weak.length ? [text("Ещё хочу повторить с тобой: " + a.weak.map((w) => lower(w.point.label)).join(", ") + ".")] : []),
      { kind: "links", items: [...(a.next && next ? [{ title: a.next.step.title, sub: next.label, to: next.to }] : []), ...(a.weak[0] ? [{ title: "Повторить: " + drillById[a.weak[0].drill].title, to: `/adaptation/${a.weak[0].drill}?recall=1` }] : []), { title: "Весь план", to: "/adaptation" }] },
    ] };
  }
  if (/проверь меня|спроси меня|потренир[а-я]* (с гост|на гост|смен|стандарт)|разговор с гостем/.test(q)) {
    return { topic: "work", blocks: [text("Давай. Я буду гостем, а ты отвечаешь своими словами. Потом разберу, чего не хватило."), { kind: "links", items: DRILLS.map((d) => ({ title: d.title, sub: `${d.minutes} мин`, to: `/adaptation/${d.id}` })) }] };
  }
  if (!isWorkQuestion(q) || /ваканси|стажир|подработ|резюме|экзам|курс|урок|rixos|риксос|собеседован/.test(q)) return;
  const found = answerWork(s.sops, input);
  if (!found)
    return { topic: "work", blocks: [text("В утверждённых стандартах ответа на это нет, а придумывать не буду. Спроси дежурного менеджера."), { kind: "links", items: [{ title: "Задать вопрос руководителю", to: "/adaptation#questions" }] }] };
  return { topic: "work", blocks: [
    text(`${found.sop.code} v${found.sop.version} «${found.sop.title}»:`),
    { kind: "checklist", items: found.rules.map((r) => ({ text: r.text, ok: false })) },
    ...(found.escalate ? [text("Тут есть решение, которое принимает не администратор. Не обещай гостю, сначала согласуй.")] : []),
    { kind: "links", items: [{ title: "Отработать с гостем", sub: "ответить своими словами", to: found.sop.code === "FO-14" ? "/adaptation/late" : found.sop.code === "FO-08" ? "/adaptation/early" : "/adaptation/money" }, ...(found.sop.id.startsWith("sop-") ? [{ title: "Открыть стандарт", to: `/standards/${found.sop.id}` }] : [])] },
  ] };
}

/** V0 deterministic, sourced tutoring. Private portrait stays separate from scores/matching. */
export function contextualReply(s: DataState, path: Pick<PathState, "portrait" | "active"> & Partial<Pick<PathState, "marks">>, thread: GuideThread | undefined, input: string, context?: GuideContext, extra?: PathExtra): GuideReply {
  const c = context ?? thread?.context;
  const q = input.toLowerCase().replace(/ё/g, "е");
  // Тревожные слова важнее любого контекста, включая экзамен.
  if (isCrisis(q)) {
    return { topic: "calm", blocks: [text("Мне жаль, что так тяжело. Не нужно справляться в одиночку. Позвони прямо сейчас: " + HELP_LINES.map((h) => h.number + " — " + lower(h.label)).join("; ") + ". И напиши или позвони человеку, которому доверяешь.")] };
  }
  if (!c?.examId && /как (прошла|моя) неделя|отметить (неделю|самочувствие)|самочувств|чек.?ин|mental/.test(q)) {
    return { topic: "calm", blocks: [text("Отметить можно за полминуты: эмодзи и пара кнопок. Записи видишь только ты."), { kind: "links", items: [{ title: "Самочувствие", sub: "Отметить неделю и посмотреть отчёт", to: "/wellbeing" }] }] };
  }
  if (c?.examId) {
    return { topic: "exam", blocks: [text("Во время проверки могу помочь только с навигацией и правилами. Ответы, подсказки к вопросам и оценку до завершения не показываю."), { kind: "links", items: [{ title: "Вернуться к проверке", to: "/assessment/" + c.examId }] }] };
  }
  if (c?.discovery && levelById[c.discovery as LevelId]) {
    // After a level the person answers Coach's question in their own words: understood, saved, honest about effect.
    const lines = applyNote(c.discovery as LevelId, input);
    const next = nextLevel(useDiscovery.getState());
    return {
      topic: "orient",
      blocks: [
        ...lines.map(text),
        { kind: "links", items: [...(next ? [{ title: `Уровень ${next.n}: ${next.title}`, sub: `${next.promise} · ${next.minutes}`, to: `/discover/${next.id}` }] : []), { title: "Мой портрет", sub: "Мэтчи, профессии и твои заметки", to: "/discover" }] },
      ],
    };
  }
  if (/что (ты |coach )?знаешь|что coach знает|мои (цели|интересы)|мой портрет|что .* помнишь|что ты (обо мне )?понял/.test(q)) {
    const facts = [discoverySummary(), coachSummary(path)].filter(Boolean).join(". ");
    return { topic: "free", blocks: [text(facts ? "Вот что у меня есть из твоих ответов: " + facts + ". Это личные данные, не для работодателей." : "Целей и интересов в профиле пока нет. Можно начать с короткого знакомства или заполнить их в профиле."), { kind: "links", items: [{ title: "Посмотреть и изменить данные", to: "/skills" }, { title: "Карьерный путь", to: "/path/role" }] }] };
  }
  const lesson = c?.lessonId && s.lessons.find((l) => l.id === c.lessonId && l.status === "published");
  if (lesson) {
    const links: GuideBlock = { kind: "links", items: [{ title: lesson.title, sub: lesson.source, to: "/learning/lesson/" + lesson.id }, ...(lesson.practiceId ? [{ title: "Попробовать в практике", to: "/simulation/" + lesson.practiceId }] : [])] };
    const common: GuideBlock = { kind: "chips", items: [{ label: "Главное", send: "Коротко о материале" }, { label: "Как закрепить?", send: "Как закрепить материал?" }, { label: "Что дальше?", send: "Что дальше?" }] };
    // Есть заметки по ролику — отвечаем по ним, с таймкодом.
    const guide = LESSON_GUIDES[lesson.id];
    const note = guide && findNote(guide, input);
    if (guide && note) return { topic: "skills", blocks: [text(note.text + " Это в ролике на " + clock(note.at) + "."), links, common] };
    if (/закреп|практик|дальше|следующ|провер/.test(q)) return { topic: "skills", blocks: [text("Попробуй объяснить своими словами главное правило и придумать, как применить его на смене. Затем пройди самопроверку под уроком."), text("Навыки этого материала: " + lesson.skillIds.map((id) => skillById[id]?.name ?? id).join(", ") + "."), links, common] };
    if (guide && /главн|кратк|коротко|объясни|суть|материал|урок/.test(q)) return { topic: "skills", blocks: [text(lesson.summary), { kind: "checklist", items: guide.notes.filter((_, i) => [2, 3, 4, 5, 9, 11].includes(i)).map((n) => ({ text: clock(n.at) + " · " + n.text, ok: false })) }, links, common] };
    const excerpt = lesson.intro ?? lesson.body?.find((b) => b.kind === "p")?.text ?? lesson.summary;
    const steps = lesson.body?.find((b) => b.kind === "steps");
    if (/главн|кратк|коротко|объясни|суть|материал|урок/.test(q)) return { topic: "skills", blocks: [text(lesson.title + ": " + excerpt), ...(steps?.kind === "steps" ? [text(steps.title), { kind: "checklist" as const, items: steps.steps.map((t) => ({ text: t, ok: false })) }] : []), ...(lesson.video ? [text("Использую описание урока; расшифровки и таймкодов видео у меня пока нет.")] : []), links, common] };
    return { topic: "skills", blocks: [text("У меня нет надёжного ответа на этот вопрос в материале «" + lesson.title + "». Могу разобрать основные шаги из текста или предложить практику."), links, common] };
  }
  if (!thread?.flow) {
    const shift = shiftReply(s, q, input);
    if (shift) return shift;
  }
  if (!thread?.flow && /мой путь|моя цель|что мне делать дальше|что дальше|кем (мне )?работать/.test(q) && path.active.length) {
    const role = roleById[path.active[0]];
    const v = pathView(role.id, s, path.marks ?? {}, extra);
    const task = v.next?.task;
    const name = task && (task.kind === "lesson" ? s.lessons.find((l) => l.id === task.ref)?.title : task.kind === "simulation" ? simulations.find((x) => x.id === task.ref)?.title : task.kind === "exam" ? examById[task.ref!]?.title : task.title);
    const next = name ? " Следующий шаг: " + name + "." : v.reachedB ? " Цель этого пути достигнута." : " Следующий шаг можно открыть на пути.";
    return { topic: "orient", blocks: [text("Сейчас твоя выбранная цель — " + role.title + "." + next), { kind: "links", items: [{ title: "Мой путь", to: "/path/role" }, { title: "Исследовать профессии", to: "/path/tree" }] }, { kind: "chips", items: [{ label: "Что Coach знает?", send: "Что ты знаешь обо мне?" }, { label: "Какие навыки развить?", send: "Что мне прокачать?" }] }] };
  }
  if (!thread?.flow && /ваканси|стажир|подработ|ищу работ|найди работ|найти работ|подбери работ/.test(q)) {
    const query = parseVacancySearch(input);
    if (query.labels.length || (/найди|ищу|подбери|покажи|найти/.test(q) && query.terms.length && !/подход|карьерн|моей цел/.test(q))) {
      const self = learnerAsTalentCandidate(s);
      const publicCards = s.vacancies.filter((v) => !v.internal && !self.talent.excludedEmployerIds.includes(v.employerId)).map((v) => vacancyCard(v, self, s.applications));
      const results = searchVacancies(publicCards, query);
      const to = "/talent?q=" + encodeURIComponent(input);
      return { topic: "jobs", blocks: [
        text(results.length ? "Найдено по твоему запросу: " + results.length + ". " + (query.labels.length ? "Учитываю: " + query.labels.join(", ") + "." : "По ключевым словам.") : "По этим условиям пока нет открытых вариантов. Попробуй уточнить запрос или убрать одно условие."),
        ...(results.length ? [{kind:"links" as const,items:results.slice(0, 3).map((c) => ({title:c.vacancy.title,sub:c.vacancy.city+" · "+fmtSalary(c.vacancy),to:"/talent/vacancy/"+c.vacancy.id,photo:c.vacancy.photo}))}] : []),
        { kind: "links", items: [{title: results.length ? "Все результаты поиска" : "Изменить запрос", to}] },
      ] };
    }
  }
  if (!thread?.flow && path.active.length && /ваканси|стажир|подработ/.test(q)) {
    const self = learnerAsTalentCandidate(s);
    const role = roleById[path.active[0]];
    const relevant = new Set(roleVacancies(role, s.vacancies).map((v) => v.id));
    if (self.availability !== "not_looking") {
      const matches = candidateQueue(s.vacancies, self, s.applications).filter((c) => relevant.has(c.vacancy.id)).slice(0,3);
      if (matches.length) return { topic: "jobs", blocks: [text("По выбранному направлению «" + role.title + "» нашёл варианты. Проверь условия: это рекомендации, не гарантия найма."), { kind: "links", items: matches.map((m) => ({ title: m.vacancy.title, sub: m.employer.name + " · " + fmtSalary(m.vacancy) + " · условия " + m.cond.met + " из " + m.cond.total, to: "/talent/vacancy/" + m.vacancy.id, photo: m.vacancy.photo })) }, {kind:"links",items:[{title:"Настроить условия поиска",to:"/skills/visibility"}]}] };
    }
  }
  if (!thread?.flow && !path.active.length && /кем (мне )?работать|направлен|професси|мой путь/.test(q)) {
    const fits = recommended(fitRoles(path.portrait)).slice(0, 3);
    if (fits.length) return { topic: "orient", blocks: [text("Вот направления, которые можно исследовать по твоим ответам. Это гипотезы, не окончательное решение."), ...fits.map((f) => text(f.role.title + ": " + f.reasons.join("; "))), { kind: "links", items: [{ title: "Сравнить профессии и выбрать путь", to: "/path/tree" }, { title: "Изменить ответы", to: "/skills" }] }] };
  }
  return reply(s, thread, input);
}
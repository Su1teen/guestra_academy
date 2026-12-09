import type { Skill } from "@/domain/types";

/** Competency model K01–K12 (PRD §9.1). Target 80 is a demo convention, not an industry standard. */
export const skills: Skill[] = [
  { id: "K01", name: "Guest Communication", group: "Сервис и коммуникация", behavior: "Спокойно и понятно объясняет гостю ситуацию, признаёт неудобство, не спорит.", target: 80 },
  { id: "K02", name: "Complaint Handling", group: "Сервис и коммуникация", behavior: "Уточняет суть жалобы, проверяет факты и предлагает решение в пределах полномочий.", target: 80 },
  { id: "K03", name: "Booking Operations", group: "Бронирование", behavior: "Проверяет тариф, оплату и наличие, предлагает допустимый перенос или альтернативу.", target: 80 },
  { id: "K04", name: "CRM Accuracy", group: "Бронирование", behavior: "Фиксирует в CRM запрос, решение, ответственного и следующее действие без расхождений.", target: 80 },
  { id: "K05", name: "Policy Compliance", group: "Стандарты", behavior: "Применяет условия тарифа и полномочия, не даёт неподтверждённых обещаний.", target: 80 },
  { id: "K06", name: "Restaurant Service Readiness", group: "F&B", behavior: "Готовит зал по чек-листу, проверяет брони, меню и распределение зон.", target: 80 },
  { id: "K07", name: "Guest Welcoming", group: "F&B", behavior: "Встречает гостя, сверяет бронь и сообщает реалистичный статус стола.", target: 80 },
  { id: "K08", name: "Room Readiness", group: "Housekeeping", behavior: "Подтверждает готовность номера только после проверки зон и комплектации.", target: 80 },
  { id: "K09", name: "Quality Inspection", group: "Housekeeping", behavior: "Находит дефекты, регистрирует их с приоритетом и ответственным.", target: 80 },
  { id: "K10", name: "Shift Coordination", group: "Операции", behavior: "Передаёт открытые задачи со статусом, сроком и владельцем.", target: 80 },
  { id: "K11", name: "Prioritization", group: "Операции", behavior: "Обрабатывает параллельные задачи по критичности и сроку.", target: 80 },
  { id: "K12", name: "Escalation & Follow-up", group: "Стандарты", behavior: "Передаёт вопрос уполномоченному и выполняет обещанный контакт в срок.", target: 80 },
];

export const skillById = Object.fromEntries(skills.map((s) => [s.id, s]));

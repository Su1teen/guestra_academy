import type { Application, SopAck, Vacancy } from "@/domain/types";

/** Open positions of the organisation. Requirements come from the role profile, not from the vacancy text. */
export const vacancies: Vacancy[] = [
  {
    id: "vac-01",
    title: "Администратор Front Office",
    roleProfileId: "rp-fo",
    siteId: "city",
    departmentId: "fo",
    openedAt: "2026-11-28",
    shift: "2/2, дневные смены",
    salary: "от 380 000 ₸",
    summary: "Заселение и выезд, переносы бронирований в CRM, работа с жалобами гостей на стойке.",
    status: "open",
  },
  {
    id: "vac-02",
    title: "Официант / хостес",
    roleProfileId: "rp-fb",
    siteId: "lake",
    departmentId: "fb",
    openedAt: "2026-12-01",
    shift: "2/2, вечерние смены",
    salary: "от 300 000 ₸ + сервисный сбор",
    summary: "Встреча гостей, сервис зала, подготовка к открытию по стандарту ресторана.",
    status: "open",
  },
  {
    id: "vac-03",
    title: "Супервайзер Housekeeping",
    roleProfileId: "rp-hks",
    siteId: "city",
    departmentId: "hk",
    openedAt: "2026-11-20",
    shift: "5/2",
    salary: "от 420 000 ₸",
    summary: "Приёмка номеров перед заездом, контроль качества уборки, координация смены горничных.",
    status: "open",
  },
  {
    id: "vac-04",
    title: "Старший администратор Front Office",
    roleProfileId: "rp-fos",
    siteId: "city",
    departmentId: "fo",
    openedAt: "2026-12-03",
    shift: "2/2",
    salary: "от 450 000 ₸",
    summary: "Руководство сменой стойки, приёмка качества сервиса, наставничество новых администраторов.",
    status: "open",
    internal: true,
  },
];

export const vacancyById = Object.fromEntries(vacancies.map((v) => [v.id, v]));

export const seedApplications: Application[] = [
  { id: "app-01", vacancyId: "vac-01", candidateId: "cand-01", stage: "screening", source: "applied", createdAt: "2026-11-30T11:20:00", updatedAt: "2026-12-02T09:10:00" },
  { id: "app-02", vacancyId: "vac-01", candidateId: "cand-03", stage: "new", source: "applied", createdAt: "2026-12-06T16:40:00", updatedAt: "2026-12-06T16:40:00" },
  { id: "app-03", vacancyId: "vac-01", candidateId: "cand-06", stage: "new", source: "applied", createdAt: "2026-12-08T10:05:00", updatedAt: "2026-12-08T10:05:00" },
  { id: "app-04", vacancyId: "vac-02", candidateId: "cand-02", stage: "interview", source: "invited", createdAt: "2026-12-02T12:00:00", updatedAt: "2026-12-05T15:30:00", interview: { format: "onsite", date: "2026-12-11" } },
  { id: "app-05", vacancyId: "vac-03", candidateId: "cand-04", stage: "screening", source: "applied", createdAt: "2026-11-25T09:00:00", updatedAt: "2026-11-27T14:00:00" },
];

/** Who has confirmed reading which SOP version (the rest of the audience is still pending). */
export const seedAcks: SopAck[] = [
  { sopId: "sop-01", version: "2.1", personId: "p06", at: "2026-12-02T09:30:00" },
  { sopId: "sop-02", version: "1.2", personId: "p01", at: "2026-11-24T18:05:00" },
  { sopId: "sop-02", version: "1.2", personId: "p02", at: "2026-11-23T10:15:00" },
  { sopId: "sop-02", version: "1.2", personId: "p07", at: "2026-11-25T12:40:00" },
  { sopId: "sop-03", version: "1.8", personId: "p04", at: "2026-11-16T08:20:00" },
  { sopId: "sop-03", version: "1.8", personId: "p09", at: "2026-11-15T17:00:00" },
];

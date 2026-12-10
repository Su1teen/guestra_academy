import type { Department, Organization, Person, RoleProfile, Site, StaffUser } from "@/domain/types";

/** All organizations and people are fictional (PRD §10.1, §12.2). */
export const DEMO_TODAY = "2026-12-09";

export const organization: Organization = { id: "org-gh", name: "Guestra Hospitality" };

export const sites: Site[] = [
  { id: "city", orgId: "org-gh", name: "City Hotel", city: "Астана" },
  { id: "lake", orgId: "org-gh", name: "Lake Resort", city: "Бурабай" },
];

export const departments: Department[] = [
  { id: "fo", name: "Front Office", short: "FO" },
  { id: "res", name: "Reservations", short: "RES" },
  { id: "fb", name: "F&B", short: "F&B" },
  { id: "hk", name: "Housekeeping", short: "HK" },
  { id: "ops", name: "Operations", short: "OPS" },
];

export const roleProfiles: RoleProfile[] = [
  {
    id: "rp-fo",
    title: "Front Office Specialist",
    departmentId: "fo",
    requiredSkillIds: ["K01", "K02", "K03", "K04", "K05", "K10", "K11", "K12"],
  },
  {
    id: "rp-fos",
    title: "Старший администратор Front Office",
    departmentId: "fo",
    requiredSkillIds: ["K01", "K02", "K03", "K04", "K05", "K09", "K10", "K11", "K12"],
  },
  {
    id: "rp-gsa",
    title: "Guest Service Agent",
    departmentId: "fo",
    requiredSkillIds: ["K01", "K02", "K05", "K12"],
  },
  {
    id: "rp-res",
    title: "Reservations Agent",
    departmentId: "res",
    requiredSkillIds: ["K01", "K03", "K04", "K05", "K12"],
  },
  {
    id: "rp-fb",
    title: "Официант / хостес",
    departmentId: "fb",
    requiredSkillIds: ["K01", "K06", "K07", "K11"],
  },
  {
    id: "rp-hk",
    title: "Горничная",
    departmentId: "hk",
    requiredSkillIds: ["K08", "K09", "K12"],
  },
  {
    id: "rp-hks",
    title: "Супервайзер Housekeeping",
    departmentId: "hk",
    requiredSkillIds: ["K08", "K09", "K10", "K12"],
  },
  {
    id: "rp-ops",
    title: "Дежурный менеджер",
    departmentId: "ops",
    requiredSkillIds: ["K01", "K05", "K10", "K11", "K12"],
  },
];

export const people: Person[] = [
  { id: "p01", name: "Алия М.", siteId: "city", departmentId: "fo", roleProfileId: "rp-fo", mentorId: "p05", joinedAt: "2026-09-01", status: "active" },
  { id: "p02", name: "Данияр К.", siteId: "city", departmentId: "res", roleProfileId: "rp-res", mentorId: "p05", joinedAt: "2025-04-14", status: "active" },
  { id: "p03", name: "Мадина С.", siteId: "lake", departmentId: "fb", roleProfileId: "rp-fb", joinedAt: "2026-06-02", status: "active" },
  { id: "p04", name: "Арман Т.", siteId: "lake", departmentId: "hk", roleProfileId: "rp-hk", mentorId: "p09", joinedAt: "2026-08-18", status: "active" },
  { id: "p05", name: "Айгерим Н.", siteId: "city", departmentId: "ops", roleProfileId: "rp-ops", joinedAt: "2023-02-01", status: "active" },
  { id: "p06", name: "Ержан Б.", siteId: "lake", departmentId: "fo", roleProfileId: "rp-gsa", mentorId: "p12", joinedAt: "2026-03-10", status: "active" },
  { id: "p07", name: "Камила Ж.", siteId: "lake", departmentId: "res", roleProfileId: "rp-res", joinedAt: "2026-05-20", status: "active" },
  { id: "p08", name: "Тимур О.", siteId: "city", departmentId: "fb", roleProfileId: "rp-fb", joinedAt: "2026-10-06", status: "active" },
  { id: "p09", name: "Сауле Д.", siteId: "city", departmentId: "hk", roleProfileId: "rp-hks", joinedAt: "2022-11-15", status: "active" },
  { id: "p10", name: "Нурлан А.", siteId: "city", departmentId: "fo", roleProfileId: "rp-fo", mentorId: "p05", joinedAt: "2026-11-24", status: "onboarding" },
  { id: "p11", name: "Асель Р.", siteId: "lake", departmentId: "fb", roleProfileId: "rp-fb", joinedAt: "2025-07-01", status: "active" },
  { id: "p12", name: "Бекзат М.", siteId: "lake", departmentId: "ops", roleProfileId: "rp-ops", joinedAt: "2024-01-09", status: "active" },
];

/** Personas for the workspace switcher. The employee persona is p01. */
export const staff: StaffUser[] = [
  { id: "p01", name: "Алия М.", title: "Front Office Specialist · City Hotel", role: "learner" },
  { id: "m01", name: "Гульнара Е.", title: "Операционный менеджер · обе площадки", role: "manager" },
  { id: "c01", name: "Ирина В.", title: "Методист · Guestra Hospitality", role: "creator" },
];

export const LEARNER_ID = "p01";
export const MANAGER_ID = "m01";
export const CREATOR_ID = "c01";

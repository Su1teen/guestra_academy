import type { ProfId } from "@/data/discovery";
import type { Vacancy } from "@/domain/types";
import { roleOfTitle } from "./cv";

/** Профессия вакансии: у других компаний она в роли «mk-…», у остальных — по названию. */
export function profOfVacancy(v: Pick<Vacancy, "title" | "roleProfileId">): ProfId {
  if (v.roleProfileId.startsWith("mk-")) return v.roleProfileId.slice(3) as ProfId;
  if (/официант|хостес/i.test(v.title) && !/спа/i.test(v.title)) return "waiter";
  if (/консьерж|guest relations/i.test(v.title)) return "concierge";
  return roleOfTitle(v.title) ?? (v.roleProfileId.startsWith("rp-hk") ? "housekeeping" : v.roleProfileId === "rp-fb" ? "waiter" : v.roleProfileId === "rp-res" ? "reservations" : "fo");
}

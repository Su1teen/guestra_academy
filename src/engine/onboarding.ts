import type { Program, RoleProfile, SkillState, SopDocument } from "@/domain/types";
import type { DataState } from "@/store/store";
import { roleProfiles } from "@/data/org";
import { programs } from "@/data/programs";
import { activeAssignments, skillStates } from "./derive";
import { hasAck } from "./sop";

/**
 * Role-based preparation plan. Requirements come from the role profile; skills that already
 * have exam evidence are recognised and not re-trained, local standards stay mandatory.
 */

export interface PlanProgram {
  program: Program;
  /** Required skills of the role this program trains and that are not confirmed yet. */
  covers: string[];
  assigned: boolean;
}

export interface RolePlan {
  role: RoleProfile;
  recognised: string[];
  programs: PlanProgram[];
  standards: SopDocument[];
}

export function rolePlan(s: DataState, roleProfileId: string, personId?: string, departmentId?: string): RolePlan {
  const role = roleProfiles.find((r) => r.id === roleProfileId)!;
  const states: SkillState[] = personId ? skillStates(s, personId) : [];
  const confirmed = new Set(states.filter((x) => x.status === "confirmed").map((x) => x.skillId));
  const open = role.requiredSkillIds.filter((k) => !confirmed.has(k));
  const assignedIds = new Set(personId ? activeAssignments(s, personId).map((a) => a.programId) : []);
  const plan: PlanProgram[] = [];
  const covered = new Set<string>();
  // Greedy: the program covering most open skills first, until every open skill is covered.
  const candidates = programs
    .map((p) => ({ program: p, covers: p.skillIds.filter((k) => open.includes(k)) }))
    .filter((x) => x.covers.length > 0)
    .sort((a, b) => b.covers.length - a.covers.length || a.program.id.localeCompare(b.program.id));
  for (const c of candidates) {
    if (c.covers.every((k) => covered.has(k))) continue;
    c.covers.forEach((k) => covered.add(k));
    plan.push({ ...c, assigned: assignedIds.has(c.program.id) });
  }
  const dept = departmentId ?? role.departmentId;
  const standards = s.sops.filter(
    (d) => d.status === "approved" && d.requiresAck && d.departmentIds.includes(dept) && !(personId && hasAck(s.acks, d, personId)),
  );
  return { role, recognised: role.requiredSkillIds.filter((k) => confirmed.has(k)), programs: plan, standards };
}

export interface RoleChangeImpact {
  added: string[];
  removed: string[];
  kept: string[];
  plan: RolePlan;
}

export function roleChangeImpact(s: DataState, personId: string, newRoleId: string): RoleChangeImpact {
  const person = s.people.find((p) => p.id === personId)!;
  const from = roleProfiles.find((r) => r.id === person.roleProfileId)!;
  const to = roleProfiles.find((r) => r.id === newRoleId)!;
  return {
    added: to.requiredSkillIds.filter((k) => !from.requiredSkillIds.includes(k)),
    removed: from.requiredSkillIds.filter((k) => !to.requiredSkillIds.includes(k)),
    kept: to.requiredSkillIds.filter((k) => from.requiredSkillIds.includes(k)),
    plan: rolePlan(s, newRoleId, personId, to.departmentId),
  };
}

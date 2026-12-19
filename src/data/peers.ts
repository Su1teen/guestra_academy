import type { ArchetypeId, RoleId } from "./paths";

/**
 * Classmates for «С твоего курса». Invented people (no real personal data): first name and an initial,
 * each «agreed to be visible». Their weeks are deterministic from the date so scenarios replay the same.
 */
export interface Peer {
  id: string;
  name: string;
  institution: string;
  year: string;
  roleId: RoleId;
  step: number;
  /** Shown only because this person chose to share it. */
  archetype?: ArchetypeId;
  /** 0…1: how often they close a week. */
  steady: number;
  /** Real-life tasks marked, for «сделали вместе». */
  irl: string[];
}

export const PEERS: Peer[] = [
  { id: "pr1", name: "Айгерим Н.", institution: "Колледж сервиса и туризма, Астана", year: "2", roleId: "fo", step: 3, archetype: "diplomat", steady: 0.9, irl: [] },
  { id: "pr2", name: "Данияр К.", institution: "Колледж сервиса и туризма, Астана", year: "2", roleId: "bartender", step: 2, archetype: "host", steady: 0.6, irl: [] },
  { id: "pr3", name: "Мадина С.", institution: "Колледж сервиса и туризма, Астана", year: "3", roleId: "reservations", step: 4, steady: 0.75, irl: [] },
  { id: "pr4", name: "Арман Т.", institution: "Высший колледж «Астана Политех»", year: "2", roleId: "guide", step: 1, archetype: "seeker", steady: 0.4, irl: [] },
  { id: "pr5", name: "Жанель Б.", institution: "Колледж сервиса и туризма, Астана", year: "1", roleId: "barista", step: 2, steady: 0.8, irl: [] },
];
export const peerById = Object.fromEntries(PEERS.map((p) => [p.id, p])) as Record<string, Peer>;

import type { Person, SopAck, SopDocument, SopRule, SopRuleKind } from "@/domain/types";
import type { DataState } from "@/store/store";
import { DEMO_TODAY } from "@/data/org";

/**
 * Standards engine. Deterministic:
 * - rules are extracted from the document text line by line and classified by wording;
 *   the methodologist reviews and edits them before approval;
 * - search ranks approved rules by word overlap and always cites code, version and rule number;
 *   when nothing relevant is found it says so and points to the escalation path.
 */

export const RULE_KIND_LABEL: Record<SopRuleKind, string> = {
  must: "Обязательно",
  never: "Запрещено",
  authority: "Полномочия",
  deadline: "Срок",
  step: "Шаг",
};

const KIND_PATTERNS: Array<[SopRuleKind, RegExp]> = [
  ["never", /(запрещ|нельзя|не допуска|не обеща|не став|не провод|не переда)/i],
  ["authority", /(соглас|руководител|менеджер|полномоч|уполномоч|утвержда)/i],
  ["deadline", /(в течение|не позднее|не позже|до \d|\d+\s*(мин|час|сут|дн))/i],
  ["must", /(обязательно|должен|должна|необходимо|только после|всегда|сверьте|проверьте)/i],
];

export function classifyRule(text: string): SopRuleKind {
  for (const [kind, re] of KIND_PATTERNS) if (re.test(text)) return kind;
  return "step";
}

/** Split a pasted document into candidate rules: one per line or sentence, list markers removed. */
export function extractRules(text: string): SopRule[] {
  const lines = text
    .split(/\n+/)
    .flatMap((line) => (line.length > 220 ? line.split(/(?<=[.!?])\s+(?=[А-ЯЁA-Z])/) : [line]))
    .map((x) => x.replace(/^\s*(?:[-–—•*]|\d+[.)])\s*/, "").trim())
    .filter((x) => x.length >= 12);
  return lines.slice(0, 20).map((t, i) => ({ id: String(i + 1), kind: classifyRule(t), text: /[.!?]$/.test(t) ? t : `${t}.` }));
}

export const SECTION_DEPT: Record<string, string> = { "Front Office": "fo", Reservations: "res", "F&B": "fb", Housekeeping: "hk", "Hotel Operations": "ops" };

/** Skills a document of this section usually trains; a suggestion only, the methodologist decides. */
export const SECTION_SKILLS: Record<string, string[]> = {
  "Front Office": ["K01", "K02", "K05", "K12"],
  Reservations: ["K03", "K04", "K05"],
  "F&B": ["K06", "K07", "K11"],
  Housekeeping: ["K08", "K09"],
  "Hotel Operations": ["K10", "K11", "K12"],
};

export function sopAudience(people: Person[], sop: SopDocument): Person[] {
  return people.filter((p) => sop.departmentIds.includes(p.departmentId));
}

export function hasAck(acks: SopAck[], sop: SopDocument, personId: string) {
  return acks.some((a) => a.sopId === sop.id && a.version === sop.version && a.personId === personId);
}

export interface AckState {
  sop: SopDocument;
  audience: Person[];
  done: Person[];
  pending: Person[];
  overdue: boolean;
}

export function ackState(s: Pick<DataState, "people" | "acks">, sop: SopDocument): AckState {
  const audience = sop.requiresAck && sop.status === "approved" ? sopAudience(s.people, sop) : [];
  const done = audience.filter((p) => hasAck(s.acks, sop, p.id));
  const pending = audience.filter((p) => !hasAck(s.acks, sop, p.id));
  return { sop, audience, done, pending, overdue: !!sop.ackDueDate && sop.ackDueDate < DEMO_TODAY && pending.length > 0 };
}

/** SOPs the person still has to confirm (approved, requires acknowledgement, their department). */
export function pendingAcksFor(s: Pick<DataState, "people" | "acks" | "sops">, personId: string): SopDocument[] {
  const p = s.people.find((x) => x.id === personId);
  if (!p) return [];
  return s.sops
    .filter((d) => d.status === "approved" && d.requiresAck && d.departmentIds.includes(p.departmentId) && !hasAck(s.acks, d, personId))
    .sort((a, b) => (a.ackDueDate ?? "9").localeCompare(b.ackDueDate ?? "9"));
}

// ── Search & answers ────────────────────────────────────────────────────────

const STOP = new Set(["что", "как", "мне", "если", "или", "для", "это", "при", "гость", "гостя", "гостю", "делать", "можно", "нужно", "ли", "надо", "мой", "моя", "когда"]);

/** Crude Russian stemming: lower-case word prefixes of 5 letters are enough for short procedural text. */
export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[а-яёa-z0-9]+/g) ?? []).filter((w) => w.length >= 3 && !STOP.has(w)).map((w) => (w.length > 6 ? w.slice(0, 5) : w));
}

export interface RuleHit {
  sop: SopDocument;
  rule: SopRule;
  score: number;
}

export function searchRules(sops: SopDocument[], query: string): RuleHit[] {
  const q = new Set(terms(query));
  if (!q.size) return [];
  const hits: RuleHit[] = [];
  sops
    .filter((d) => d.status === "approved")
    .forEach((sop) => {
      const titleTerms = new Set(terms(`${sop.title} ${sop.summary}`));
      sop.rules.forEach((rule) => {
        const rt = new Set(terms(rule.text));
        let score = 0;
        q.forEach((t) => {
          if (rt.has(t)) score += 2;
          else if (titleTerms.has(t)) score += 1;
        });
        if (score > 0) hits.push({ sop, rule, score });
      });
    });
  return hits.sort((a, b) => b.score - a.score || a.sop.code.localeCompare(b.sop.code) || Number(a.rule.id) - Number(b.rule.id));
}

export interface StandardsAnswer {
  sop: SopDocument;
  rules: SopRule[];
  /** Escalation hint when the answer involves authority the employee does not have. */
  escalate: boolean;
}

/**
 * Answer a work question from approved standards only. Requires at least two matching words
 * (or one strong match) — otherwise returns null and the UI offers the escalation path.
 */
export function answerFromStandards(sops: SopDocument[], query: string): StandardsAnswer | null {
  const hits = searchRules(sops, query);
  if (!hits.length || hits[0].score < 2) return null;
  const top = hits[0].sop;
  const rules = hits
    .filter((h) => h.sop.id === top.id && h.score >= Math.max(2, hits[0].score - 2))
    .map((h) => h.rule)
    .sort((a, b) => Number(a.id) - Number(b.id))
    .slice(0, 4);
  return { sop: top, rules, escalate: rules.some((r) => r.kind === "authority") };
}

export function nextVersion(v: string, major: boolean) {
  const [a, b = "0"] = v.split(".");
  return major ? `${Number(a) + 1}.0` : `${a}.${Number(b) + 1}`;
}

import type { ChatMessage, CrmState, RubricResult } from "@/domain/types";
import type { Intent } from "@/engine/intents";
import { evaluateS01, hintS01, initialS01, replyS01, S01_EXAMPLES, S01_FACTS, S01_GUEST, S01_OPENING, type S01State } from "@/engine/roleplayS01";
import { evaluateS02, hintS02, initialS02, replyS02, S02_EXAMPLES, S02_FACTS, S02_GUEST, S02_OPENING, type S02State } from "@/engine/roleplayS02";
import { initialS02Crm } from "@/engine/crm";

/** Roleplay scenario registry: each scenario is a versioned, deterministic script. */
export interface RoleplayScenario<S = unknown> {
  id: string;
  version: string;
  guest: { name: string; initials: string; room?: string };
  opening: string;
  facts: { label: string; value: string }[];
  initial: () => S;
  /** `system` adds a neutral system line to the chat (e.g. «выполните изменение в учебной CRM»). */
  reply: (s: S, text: string) => { state: S; reply: string; intents: Intent[]; system?: string };
  hint: (s: S, crm?: CrmState) => string;
  evaluate: (messages: ChatMessage[], s: S, crm?: CrmState) => RubricResult;
  /** Present when the scenario includes the training CRM sandbox (PRD §7.4). */
  crm?: () => CrmState;
  examples: readonly { title: string; lines: readonly (readonly [string, string])[]; outcome: string }[];
  closingStage: string;
}

export const roleplays: Record<string, RoleplayScenario<any>> = {
  S01: {
    id: "S01",
    version: "1.0",
    guest: S01_GUEST,
    opening: S01_OPENING,
    facts: S01_FACTS,
    initial: initialS01,
    reply: replyS01,
    hint: hintS01,
    evaluate: evaluateS01,
    examples: S01_EXAMPLES,
    closingStage: "close",
  } satisfies RoleplayScenario<S01State>,
  S02: {
    id: "S02",
    version: "1.0",
    guest: S02_GUEST,
    opening: S02_OPENING,
    facts: S02_FACTS,
    initial: initialS02,
    reply: replyS02,
    hint: hintS02,
    evaluate: evaluateS02,
    examples: S02_EXAMPLES,
    closingStage: "close",
    crm: initialS02Crm,
  } satisfies RoleplayScenario<S02State>,
};

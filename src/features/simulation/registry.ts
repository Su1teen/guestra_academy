import type { ChatMessage, RubricResult } from "@/domain/types";
import type { Intent } from "@/engine/intents";
import { evaluateS01, hintS01, initialS01, replyS01, S01_EXAMPLES, S01_FACTS, S01_GUEST, S01_OPENING, type S01State } from "@/engine/roleplayS01";

/** Roleplay scenario registry: each scenario is a versioned, deterministic script. */
export interface RoleplayScenario<S = unknown> {
  id: string;
  version: string;
  guest: { name: string; initials: string; room?: string };
  opening: string;
  facts: { label: string; value: string }[];
  initial: () => S;
  reply: (s: S, text: string) => { state: S; reply: string; intents: Intent[] };
  hint: (s: S) => string;
  evaluate: (messages: ChatMessage[], s: S) => RubricResult;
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
};

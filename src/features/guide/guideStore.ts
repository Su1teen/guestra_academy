import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GuideContext, GuideFlow, GuideMsg, GuideThread, GuideTopic } from "@/engine/guide";

/**
 * Navigator chat history. Kept apart from the business store: conversations are the
 * student's own notes and never feed scoring, matching or what employers see.
 */
interface GuideState {
  threads: GuideThread[];
  create: (topic: GuideTopic, title: string, context?: GuideContext) => string;
  push: (id: string, msg: GuideMsg, patch?: { topic?: GuideTopic; title?: string; flow?: GuideFlow | null }) => void;
  remove: (id: string) => void;
  clear: () => void;
}

let n = 0;
export const newId = (p: string) => `${p}-${Date.now().toString(36)}-${(n++).toString(36)}`;

export const useGuide = create<GuideState>()(
  persist(
    (set) => ({
      threads: [],
      create: (topic, title, context) => {
        const id = newId("g");
        set((s) => ({ threads: [{ id, title, topic, updatedAt: new Date().toISOString(), msgs: [], context }, ...s.threads] }));
        return id;
      },
      push: (id, msg, patch) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id !== id
              ? t
              : {
                  ...t,
                  msgs: [...t.msgs, msg],
                  updatedAt: msg.at,
                  ...(patch?.topic ? { topic: patch.topic } : {}),
                  ...(patch?.title ? { title: patch.title } : {}),
                  ...(patch && "flow" in patch ? { flow: patch.flow ?? undefined } : {}),
                },
          ),
        })),
      remove: (id) => set((s) => ({ threads: s.threads.filter((t) => t.id !== id) })),
      clear: () => set({ threads: [] }),
    }),
    { name: "guestra-guide", version: 1 },
  ),
);

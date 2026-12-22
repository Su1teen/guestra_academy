import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_PRIVACY, type Privacy } from "@/engine/friends";
import type { ArchetypeId } from "@/data/paths";

/**
 * Friends, the duo, «спросить друга», respects, celebrated marks, seen recaps and the archetype history.
 * On the device, apart from business data. Friends in V0 are invented classmates (src/data/peers.ts).
 */
export interface ArchetypeChange {
  from: ArchetypeId;
  to: ArchetypeId;
  at: number;
  by: "answers" | "deeds";
}

export interface SocialState {
  friends: string[];
  /** Who invited this person (code from /start?invite=). */
  invitedBy?: string;
  duo?: { peerId: string; since: string };
  privacy: Privacy;
  /** «Респект» given: `${peerId}:${what}`. One press, no counters anywhere. */
  respects: string[];
  /** Cases sent to a friend: `${caseId}:${peerId}`. */
  asked: string[];
  /** Marks already celebrated. Undefined until the first run, so old progress is not celebrated all at once. */
  marksSeen?: string[];
  /** Сколько окон «Моего отеля» человек уже видел: новое празднуем один раз. */
  windowsSeen?: number;
  /** Гости недели собраны: ключ недели, за которую уже был салют. */
  questsSeen?: string;
  /** Recaps opened: «2026-12», «y2026». */
  recapsSeen: string[];
  archetypeHistory: ArchetypeChange[];
  /** A deeds suggestion the person kept their archetype for: not offered again for the same target. */
  deedsKept: ArchetypeId[];

  addFriend: (id: string) => void;
  removeFriend: (id: string) => void;
  setDuo: (peerId: string | undefined, since?: string) => void;
  setPrivacy: (p: Partial<Privacy>) => void;
  respect: (key: string) => void;
  ask: (key: string) => void;
  patch: (p: Partial<SocialState>) => void;
}

export const useSocial = create<SocialState>()(
  persist(
    (set) => ({
      friends: [],
      privacy: DEFAULT_PRIVACY,
      respects: [],
      asked: [],
      recapsSeen: [],
      archetypeHistory: [],
      deedsKept: [],
      addFriend: (id) => set((s) => (s.friends.includes(id) ? {} : { friends: [...s.friends, id] })),
      removeFriend: (id) => set((s) => ({ friends: s.friends.filter((x) => x !== id), duo: s.duo?.peerId === id ? undefined : s.duo })),
      setDuo: (peerId, since) => set({ duo: peerId ? { peerId, since: since ?? new Date().toISOString().slice(0, 10) } : undefined }),
      setPrivacy: (p) => set((s) => ({ privacy: { ...s.privacy, ...p } })),
      respect: (key) => set((s) => (s.respects.includes(key) ? {} : { respects: [...s.respects, key] })),
      ask: (key) => set((s) => (s.asked.includes(key) ? {} : { asked: [...s.asked, key] })),
      patch: (p) => set(p),
    }),
    { name: "guestra-friends", version: 1 },
  ),
);

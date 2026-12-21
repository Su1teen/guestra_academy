import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { archetypeOf, type Portrait } from "@/engine/path";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { INTEREST_ITEMS, VALUE_CARDS, type Riasec } from "@/data/discovery";

/**
 * «У меня уже есть аккаунт» on a device that has never seen this person.
 * In V0 there is no server: the person who comes back is the app's learner (the one whose lessons,
 * practice and Passport are already in the fixtures). Their «Знакомство» answers and their front-desk
 * path come back with them, so the entry is not repeated. Fixture answers only, no real personal data.
 */
const RETURNING_PORTRAIT: Portrait = {
  status: "both",
  institution: "Колледж сервиса и туризма, Астана",
  field: "Гостиничное дело",
  year: "3",
  goals: ["firstjob", "practice"],
  languages: [
    { code: "kk", level: 2 },
    { code: "ru", level: 2 },
    { code: "en", level: 1 },
  ],
  interests: ["Путешествия", "Языки", "Кофе"],
  pairs: { p1: "a", p2: "a", p3: "a", p4: "b" },
  situation: "b",
  tempo: 55,
  cards: { c1: "yes", c2: "maybe", c3: "maybe", c4: "yes" },
};

export function signInReturning() {
  const name = "Алия";
  const at = new Date().toISOString();
  usePath.setState({
    account: { name, consentEmployers: true, at },
    portrait: RETURNING_PORTRAIT,
    portraitDone: at,
    archetype: archetypeOf(RETURNING_PORTRAIT),
    active: ["fo"],
    stage: undefined,
  });
  seedDiscovery(at);
  // Reminders were set up on the old device; the sheet is not asked again.
  const r = useRhythm.getState();
  if (r.reminders === undefined) r.setReminders({ days: [1, 3, 5], window: "evening", system: false });
}

/** Алия прошла четыре уровня «Открытий» из пяти на старом устройстве: дальше у неё — «Твой характер». */
function seedDiscovery(at: string) {
  const like: Record<Riasec, number> = { S: 4, C: 3, E: 3, I: 2, A: 1, R: 1 };
  const interests = Object.fromEntries(INTEREST_ITEMS.map((i, n) => [i.id, Math.max(0, like[i.type] - (n % 3 === 2 ? 1 : 0))]));
  const values = Object.fromEntries(VALUE_CARDS.map((c) => [c.id, ["relationships", "support", "conditions"].includes(c.value) ? "yes" : "no"])) as Record<string, "yes" | "no">;
  const d = useDiscovery.getState();
  d.reset();
  d.patch({
    subject: "Гостиничное дело",
    stage: "college",
    course: "3",
    interests,
    values,
    top: ["w2", "w6", "w7"],
    strengths: ["speaking", "caring", "languages"],
    langs: ["Казахский", "Русский", "Английский"],
    reality: { city: "Астана", formats: ["Подработка", "Практика"], not: ["night"] },
    likes: { fo: "like", concierge: "like", guide: "like", barista: "skip", housekeeping: "skip" },
  });
  (["spark", "code", "values", "strengths"] as const).forEach((l) => d.finish(l));
  useDiscovery.setState({ lastMatches: undefined, notes: { code: "Люблю общаться с гостями, английский на среднем уровне" }, done: Object.fromEntries((["spark", "code", "values", "strengths"] as const).map((l) => [l, at])) });
}

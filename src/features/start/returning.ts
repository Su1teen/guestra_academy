import { usePath } from "@/features/path/pathStore";
import { useRhythm } from "@/features/rhythm/rhythmStore";
import { archetypeOf, type Portrait } from "@/engine/path";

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

export function signInReturning(phone: string) {
  const name = "Алия";
  const at = new Date().toISOString();
  usePath.setState({
    account: { phone, name, birthYear: 2005, consentEmployers: true, at },
    portrait: RETURNING_PORTRAIT,
    portraitDone: at,
    archetype: archetypeOf(RETURNING_PORTRAIT),
    active: ["fo"],
    stage: undefined,
  });
  // Reminders were set up on the old device; the sheet is not asked again.
  const r = useRhythm.getState();
  if (r.reminders === undefined) r.setReminders({ days: [1, 3, 5], window: "evening", system: false });
}

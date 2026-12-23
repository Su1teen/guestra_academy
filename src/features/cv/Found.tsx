import { locale, lower } from "@/i18n/runtime";
import type { Cv } from "@/engine/cv";
import { plural } from "@/engine/rhythm";
import { Check } from "@/ui/icons";

/** Сразу после загрузки: что нашлось в файле. Строки проявляются по одной; чего нет — названо прямо. */
export function Found({ cv }: { cv: Cv }) {
  const n = (k: number, w: [string, string, string]) => (k ? `${k} ${plural(k, w)}` : "");
  const all: [string, string][] = [
    ["Имя", cv.fullName],
    ["Почта", cv.email],
    ["Телефон", cv.phone],
    ["Дата рождения", cv.birth ? new Date(`${cv.birth}T12:00:00`).toLocaleDateString(locale) : ""],
    ["Город", cv.city],
    ["Опыт", n(cv.experience.length, ["место", "места", "мест"])],
    ["Учёба", cv.education[0]?.institution ?? ""],
    ["Навыки", n(cv.skills.length, ["навык", "навыка", "навыков"])],
    ["Языки", n(cv.languages.length, ["язык", "языка", "языков"])],
    ["Хочу работать", cv.wish ?? ""],
  ];
  const got = all.filter(([, v]) => v);
  const miss = all.filter(([k, v]) => !v && k !== "Хочу работать").map(([k]) => lower(k));
  if (!got.length) return null;
  return (
    <section aria-labelledby="found-t" className="rounded-[26px] bg-accent p-5 text-accent-ink sm:p-6">
      <h2 id="found-t" className="font-display text-[24px] leading-tight font-bold tracking-tight">Заполнили за тебя</h2>
      <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
        {got.map(([k, v], i) => (
          <li key={k} className="anim-rise flex min-w-0 items-start gap-2.5 text-[15.5px] leading-snug" style={{ animationDelay: `${i * 110}ms` }}>
            <Check className="mt-0.5 size-4.5 shrink-0" weight="bold" aria-hidden />
            <span className="min-w-0 break-words">{k}: <b>{v}</b></span>
          </li>
        ))}
      </ul>
      {miss.length > 0 && <p className="mt-4 text-[15px]">В файле не нашлось: {miss.join(", ")}. Можно дописать ниже.</p>}
    </section>
  );
}

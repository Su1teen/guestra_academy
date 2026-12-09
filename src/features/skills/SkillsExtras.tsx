import { Link } from "react-router";
import { Award, Check, ChevronRight } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { examById } from "@/data/exams";
import { skillById } from "@/data/skills";
import { programById, skillStates } from "@/engine/derive";
import { cx } from "@/ui/primitives";
import { fmtDate } from "@/ui/format";

export function CredentialList() {
  const attempts = useApp((s) => s.attempts);
  const passed = attempts
    .filter((a) => a.personId === LEARNER_ID && a.status === "passed")
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  return (
    <section aria-labelledby="cred" className="rounded-[20px] border border-line bg-surface p-5 shadow-card">
      <h2 id="cred" className="text-[16px] font-bold text-ink">
        Сертификаты
      </h2>
      {passed.length === 0 ? (
        <p className="mt-2 text-[14px] text-ink-muted">Сертификат появится после сданного экзамена программы.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {passed.map((a) => {
            const exam = examById[a.examId];
            const program = exam.programId ? programById[exam.programId] : undefined;
            return (
              <li key={a.id}>
                <Link
                  to={`/skills/credential/${a.id}`}
                  className="flex items-start gap-3 rounded-xl border border-line p-3 transition-colors hover:border-brand-900/40 hover:bg-brand-50/40"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brass-soft text-brass-ink" aria-hidden>
                    <Award className="size-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold leading-snug text-ink">{program?.title ?? exam.title}</span>
                    <span className="block text-[12.5px] text-ink-muted">
                      {fmtDate(a.submittedAt)} · {exam.id}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const PATH = [
  { id: "junior", title: "Junior Front Office", needs: ["K01", "K05"] },
  { id: "spec", title: "Front Office Specialist", needs: ["K01", "K02", "K03", "K04", "K05", "K10", "K11", "K12"] },
  { id: "senior", title: "Senior / Supervisor", needs: ["K01", "K02", "K03", "K04", "K05", "K10", "K11", "K12"], exam: "E05" },
  { id: "manager", title: "Front Office Manager", needs: [], note: "Профиль роли согласуется с отелем" },
];

export function CareerPath() {
  const s = useApp();
  const states = skillStates(s, LEARNER_ID);
  const confirmed = new Set(states.filter((x) => x.status === "confirmed").map((x) => x.skillId));
  const currentIdx = 1;
  const next = PATH[currentIdx + 1];
  const missing = next.needs.filter((k) => !confirmed.has(k));
  return (
    <section aria-labelledby="career" className="rounded-[20px] border border-line bg-surface p-5 shadow-card">
      <h2 id="career" className="text-[17px] font-bold text-ink">
        Карьерный трек
      </h2>
      <ol className="mt-4 flex flex-col">
        {PATH.map((step, i) => (
          <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < PATH.length - 1 && <span className="absolute left-[9px] top-5 h-full w-px bg-line" aria-hidden />}
            <span
              className={cx(
                "relative z-10 mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border-2",
                i < currentIdx
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : i === currentIdx
                    ? "border-brand-900 bg-surface"
                    : "border-line-strong bg-surface",
              )}
              aria-hidden
            >
              {i < currentIdx && <Check className="size-3" />}
              {i === currentIdx && <span className="size-2 rounded-full bg-brand-900" />}
            </span>
            <span className="min-w-0">
              <span className={cx("block text-[14px] leading-snug", i === currentIdx ? "font-bold text-ink" : "font-semibold text-ink-muted")}>
                {step.title}
                {i === currentIdx && (
                  <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-900">сейчас</span>
                )}
              </span>
              {step.note && <span className="block text-[12.5px] text-ink-subtle">{step.note}</span>}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-4 border-t border-line pt-4">
        <p className="text-[13.5px] font-bold text-ink">До ступени {next.title}:</p>
        <ul className="mt-2.5 flex flex-col gap-1.5 text-[13.5px]">
          {missing.slice(0, 4).map((k) => (
            <li key={k} className="flex items-center justify-between gap-2">
              <span className="text-ink">{skillById[k].name}</span>
              <span className="text-[12px] font-medium text-ink-subtle">в процессе</span>
            </li>
          ))}
          {missing.length > 4 && <li className="text-[12.5px] text-ink-subtle">и ещё {missing.length - 4}</li>}
          {next.exam && (
            <li className="pt-2">
              <Link
                to={`/assessment/${next.exam}`}
                className="inline-flex items-center gap-1 font-bold text-brand-900 hover:text-brand-700"
              >
                Экзамен {examById[next.exam].title}
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}

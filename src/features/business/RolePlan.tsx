import { lower } from "@/i18n/runtime";
import { skillById } from "@/data/skills";
import type { RolePlan } from "@/engine/onboarding";

/** Preparation plan built from role requirements: recognised skills, programs to assign, standards to confirm. */
export function RolePlanPreview({
  plan,
  selected,
  onToggle,
}: {
  plan: RolePlan;
  selected: string[];
  onToggle: (programId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-surface-sunken/50 p-4 text-[13.5px]">
      <p className="font-bold text-ink">План подготовки к роли «{plan.role.title}»</p>
      {plan.recognised.length > 0 && (
        <p className="text-ink-muted">
          Засчитано по подтверждённым навыкам: {plan.recognised.map((k) => lower(skillById[k].name)).join(", ")}.
        </p>
      )}
      {plan.programs.length === 0 ? (
        <p className="text-ink-muted">Все требования роли уже подтверждены — обучение не требуется.</p>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold text-ink">Назначить программы (срок — 2 недели)</legend>
          {plan.programs.map(({ program, covers, assigned }) => (
            <label key={program.id} className="flex items-start gap-2.5">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--color-brand-900)]"
                checked={assigned || selected.includes(program.id)}
                disabled={assigned}
                onChange={() => onToggle(program.id)}
              />
              <span>
                <span className="font-semibold text-ink">{program.title}</span>
                <span className="block text-[12.5px] text-ink-muted">
                  {assigned ? "Уже назначена · " : ""}закрывает: {covers.map((k) => lower(skillById[k].name)).join(", ")}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {plan.standards.length > 0 && (
        <p className="text-ink-muted">
          Ознакомиться со стандартами: {plan.standards.map((d) => `${d.code} v${d.version}`).join(", ")}.
        </p>
      )}
    </div>
  );
}

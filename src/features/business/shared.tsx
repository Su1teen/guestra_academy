import { locale } from "@/i18n/runtime";
import { useRef, type ReactNode } from "react";
import { Lock } from "@/ui/icons";
import { useNavigate, useSearchParams } from "react-router";
import { useApp } from "@/store/store";
import type { DemoRole, Person } from "@/domain/types";
import { departments, roleProfiles, sites } from "@/data/org";
import { ROLE_LABEL } from "@/ui/nav";
import { Button, EmptyState, cx } from "@/ui/primitives";

/**
 * Workspace switch (PRD §3.1): not a security boundary, but a screen meant for another role
 * explains itself and offers the switch instead of showing someone else's data.
 */
export function RoleGate({ allow, title, children }: { allow: DemoRole[]; title: string; children: ReactNode }) {
  const role = useApp((s) => s.role);
  const setRole = useApp((s) => s.setRole);
  const nav = useNavigate();
  if (allow.includes(role)) return <>{children}</>;
  const target = allow[0];
  return (
    <EmptyState
      icon={Lock}
      title={`${title}: раздел для роли «${ROLE_LABEL[target].long}»`}
      text={`Раздел доступен роли «${ROLE_LABEL[target].long}». В роли «${ROLE_LABEL[role].short}» чужие персональные результаты не отображаются.`}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => setRole(target)}>Переключиться: {ROLE_LABEL[target].short}</Button>
          <Button variant="secondary" onClick={() => nav("/")}>
            На главную
          </Button>
        </div>
      }
    />
  );
}

export const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? id;
export const deptName = (id: string) => departments.find((d) => d.id === id)?.name ?? id;
export const roleTitle = (id: string) => roleProfiles.find((r) => r.id === id)?.title ?? id;
export const personById = (people: Person[], id: string) => people.find((p) => p.id === id);

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span aria-hidden className={cx("grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-800", className)}>
      {ini}
    </span>
  );
}

/** A KPI with its denominator (PRD §11): «—» on an empty selection, never 0 %. */
export function Kpi({ label, value, unit = "%", sub, tone }: { label: string; value: number | null; unit?: string; sub: ReactNode; tone?: "danger" | "warning" }) {
  return (
    <div className="min-w-0 border-l-2 border-line pl-4">
      <p className="text-[13px] font-semibold text-ink-muted">{label}</p>
      <p className={cx("mt-1 text-[28px] font-bold leading-none tabular", tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : "text-ink")}>
        {value === null ? "—" : value.toLocaleString(locale)}
        {value !== null && unit && <span className="ml-0.5 text-[16px] font-semibold text-ink-muted">{unit}</span>}
      </p>
      <p className="mt-1.5 text-[12.5px] leading-snug text-ink-subtle">{sub}</p>
    </div>
  );
}

export function Notice({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div role="status" className="mb-5 flex items-start justify-between gap-3 rounded-lg bg-success-soft px-4 py-3 text-[14px] font-semibold text-success">
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} className="shrink-0 text-[13px] underline underline-offset-2">
          Скрыть
        </button>
      )}
    </div>
  );
}

/**
 * URL-backed filters. Keeps the latest params in a ref: two quick changes in a row
 * (before the router commits the first) must not overwrite each other.
 */
export function useFilterParams() {
  const [params, setParams] = useSearchParams();
  const latest = useRef(params);
  latest.current = params;
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(latest.current);
    if (v) n.set(k, v);
    else n.delete(k);
    latest.current = n;
    setParams(n, { replace: true });
  };
  const clear = () => {
    latest.current = new URLSearchParams();
    setParams({}, { replace: true });
  };
  return { params, set, clear };
}

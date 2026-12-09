import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import clsx from "clsx";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Circle,
  CircleDashed,
  Dumbbell,
  Hourglass,
  Lock,
  RotateCcw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { SkillStatus } from "@/domain/types";

export const cx = clsx;

// ── Buttons ─────────────────────────────────────────────────────────────────

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet" | "emerald";
type Size = "sm" | "md" | "lg";

const btnBase =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.985] disabled:opacity-50 disabled:active:scale-100 select-none";
const btnVariant: Record<Variant, string> = {
  primary: "bg-brand-900 text-white shadow-[0_2px_8px_-2px_rgb(0_86_210_/_0.42)] hover:bg-brand-800 hover:shadow-[0_6px_16px_-4px_rgb(0_86_210_/_0.45)]",
  emerald: "bg-emerald-600 text-white shadow-[0_2px_8px_-2px_rgb(5_150_105_/_0.4)] hover:bg-emerald-700",
  secondary: "bg-surface text-ink border border-line-strong shadow-[0_1px_2px_rgb(15_23_42_/_0.04)] hover:border-brand-900/40 hover:bg-brand-50/50 hover:text-brand-900",
  ghost: "text-ink-muted hover:text-ink hover:bg-surface-muted",
  quiet: "text-brand-700 hover:text-brand-900 underline-offset-4 hover:underline px-0!",
  danger: "bg-surface text-danger border border-danger/35 hover:bg-danger-soft",
};
const btnSize: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px] rounded-[10px]",
  md: "h-10 px-4 text-sm rounded-[11px]",
  lg: "h-11 px-5 text-[15px] rounded-[12px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cx(btnBase, btnVariant[variant], btnSize[size], extra);
}

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: LucideIcon; iconRight?: LucideIcon }
>(function Button({ variant = "primary", size = "md", icon: Icon, iconRight: IconR, className, children, type, ...rest }, ref) {
  return (
    <button ref={ref} type={type ?? "button"} className={buttonClass(variant, size, className)} {...rest}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
      {IconR && <IconR className="size-4 shrink-0" aria-hidden />}
    </button>
  );
});

export function ButtonLink({
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconR,
  className,
  children,
  ...rest
}: LinkProps & { variant?: Variant; size?: Size; icon?: LucideIcon; iconRight?: LucideIcon }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
      {IconR && <IconR className="size-4 shrink-0" aria-hidden />}
    </Link>
  );
}

// ── Status labels (icon + text, never colour alone) ─────────────────────────

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "brand" | "emerald";
const toneClass: Record<Tone, string> = {
  neutral: "text-ink-muted",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  brand: "text-brand-900",
  emerald: "text-emerald-700",
};
const toneBg: Record<Tone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  info: "bg-info-soft text-info",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  brand: "bg-brand-50 text-brand-900",
  emerald: "bg-emerald-50 text-emerald-700",
};

export type StatusKey =
  | "not_started"
  | "in_progress"
  | "completed"
  | "passed"
  | "failed"
  | "pending_review"
  | "returned"
  | "locked"
  | "overdue";

const statusMap: Record<StatusKey, { label: string; icon: LucideIcon; tone: Tone }> = {
  not_started: { label: "Не начато", icon: Circle, tone: "neutral" },
  in_progress: { label: "В процессе", icon: CircleDashed, tone: "info" },
  completed: { label: "Завершено", icon: CheckCircle2, tone: "success" },
  passed: { label: "Сдано", icon: BadgeCheck, tone: "success" },
  failed: { label: "Не сдано", icon: XCircle, tone: "danger" },
  pending_review: { label: "На проверке", icon: Hourglass, tone: "warning" },
  returned: { label: "На доработку", icon: RotateCcw, tone: "warning" },
  locked: { label: "Недоступно", icon: Lock, tone: "neutral" },
  overdue: { label: "Просрочено", icon: AlertTriangle, tone: "danger" },
};

export function StatusLabel({ status, label, filled, className }: { status: StatusKey; label?: string; filled?: boolean; className?: string }) {
  const m = statusMap[status];
  const Icon = m.icon;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 text-[12.5px] font-semibold leading-none",
        filled ? cx("rounded-full px-2.5 py-1", toneBg[m.tone]) : toneClass[m.tone],
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {label ?? m.label}
    </span>
  );
}

const skillMap: Record<SkillStatus, { label: string; icon: LucideIcon; tone: Tone }> = {
  none: { label: "Нет оценки", icon: Circle, tone: "neutral" },
  practice: { label: "Тренировка", icon: Dumbbell, tone: "info" },
  pending: { label: "На проверке", icon: Hourglass, tone: "warning" },
  confirmed: { label: "Подтверждён", icon: BadgeCheck, tone: "success" },
  developing: { label: "В развитии", icon: CircleDashed, tone: "warning" },
  recheck: { label: "Повторная проверка", icon: RotateCcw, tone: "danger" },
};

export function SkillStatusLabel({ status, className }: { status: SkillStatus; className?: string }) {
  const m = skillMap[status];
  const Icon = m.icon;
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none", toneBg[m.tone], className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {m.label}
    </span>
  );
}

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-5", toneBg[tone], className)}>
      {children}
    </span>
  );
}

// ── Progress ────────────────────────────────────────────────────────────────

export function ProgressBar({ value, label, className, tone = "brand" }: { value: number; label: string; className?: string; tone?: "brand" | "warning" | "danger" }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
      className={cx("h-2 w-full overflow-hidden rounded-full bg-surface-muted", className)}
    >
      <div
        className={cx(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          tone === "brand"
            ? "bg-gradient-to-r from-brand-900 to-emerald-500"
            : tone === "warning"
              ? "bg-warning"
              : "bg-danger",
        )}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

// ── Layout helpers ──────────────────────────────────────────────────────────

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cx("mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[13px] font-semibold text-brand-700">{eyebrow}</div>}
        <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink md:text-[32px]">{title}</h1>
        {description && <p className="mt-2 max-w-[68ch] text-[15px] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, action, className, id }: { children: ReactNode; action?: ReactNode; className?: string; id?: string }) {
  return (
    <div className={cx("mb-3.5 flex items-baseline justify-between gap-4", className)}>
      <h2 id={id} className="text-[19px] font-bold tracking-tight text-ink">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function Panel({ children, className, as: As = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "aside" | "article" } & Record<string, unknown>) {
  return (
    <As className={cx("rounded-[18px] border border-line bg-surface shadow-card", className)} {...rest}>
      {children}
    </As>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[18px] border border-dashed border-line-strong bg-surface px-6 py-12 text-center shadow-card">
      {Icon && (
        <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-900">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <p className="text-[16px] font-bold text-ink">{title}</p>
      {text && <p className="mt-1.5 max-w-[46ch] text-sm text-ink-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function DemoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("flex items-start gap-2 text-[12.5px] leading-snug text-ink-subtle", className)}>
      <span className="mt-[5px] inline-block size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-surface-sunken px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-muted">{children}</kbd>;
}

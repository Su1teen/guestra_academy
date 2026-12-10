import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { ArrowLeft, CheckCircle2, FileText, Search, UserRound } from "lucide-react";
import { useApp } from "@/store/store";
import { LEARNER_ID, people, staff } from "@/data/org";
import { RULE_KIND_LABEL, answerFromStandards, hasAck, pendingAcksFor } from "@/engine/sop";
import { Button, EmptyState, PageHeader, Panel, SectionTitle, cx } from "@/ui/primitives";
import { fmtDate, fmtDateTime } from "@/ui/format";
import { deptName } from "../business/shared";
import type { SopRule } from "@/domain/types";

const KIND_TONE: Record<SopRule["kind"], string> = {
  must: "text-brand-900",
  never: "text-danger",
  authority: "text-warning-ink",
  deadline: "text-info",
  step: "text-ink-subtle",
};

function RuleRow({ rule, highlight }: { rule: SopRule; highlight?: boolean }) {
  return (
    <li id={`rule-${rule.id}`} className={cx("grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 py-3", highlight && "bg-brand-50/60")}>
      <span className="pt-0.5 text-right text-[13px] font-bold text-ink-subtle tabular">п. {rule.id}</span>
      <span>
        <span className={cx("block text-[11.5px] font-bold uppercase tracking-[0.05em]", KIND_TONE[rule.kind])}>{RULE_KIND_LABEL[rule.kind]}</span>
        <span className="mt-0.5 block text-[14.5px] leading-relaxed text-ink">{rule.text}</span>
      </span>
    </li>
  );
}

/** Answers a work question from approved standards only, citing document, version and rule. */
function AskStandards() {
  const sops = useApp((s) => s.sops);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const asked = params.get("q") ?? "";
  const answer = useMemo(() => (asked ? answerFromStandards(sops, asked) : null), [sops, asked]);
  const manager = staff.find((x) => x.role === "manager")!;

  return (
    <Panel className="p-5 md:p-6" aria-labelledby="ask-title">
      <h2 id="ask-title" className="text-[18px] font-bold text-ink">
        Вопрос по стандартам
      </h2>
      <p className="mt-1 text-[13.5px] text-ink-muted">Ответ собирается только из утверждённых документов, с указанием пункта.</p>
      <form
        role="search"
        className="mt-4 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          setParams(q.trim() ? { q: q.trim() } : {});
        }}
      >
        <label htmlFor="ask-q" className="sr-only">
          Вопрос
        </label>
        <input
          id="ask-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Например: можно ли пообещать гостю возврат предоплаты?"
          className="h-11 min-w-0 flex-1 rounded-[11px] border border-line-strong bg-surface px-3.5 text-[14.5px] text-ink placeholder:text-ink-subtle"
        />
        <Button type="submit" size="lg" icon={Search}>
          Найти ответ
        </Button>
      </form>

      {asked && (
        <div className="mt-5 border-t border-line pt-5" aria-live="polite">
          {answer ? (
            <>
              <p className="text-[12.5px] font-semibold text-ink-subtle">
                Источник:{" "}
                <Link to={`/standards/${answer.sop.id}`} className="font-bold text-brand-900 hover:underline">
                  {answer.sop.code} v{answer.sop.version} · {answer.sop.title}
                </Link>
              </p>
              <ul className="mt-2 divide-y divide-line">
                {answer.rules.map((r) => (
                  <RuleRow key={r.id} rule={r} />
                ))}
              </ul>
              {answer.escalate && (
                <p className="mt-3 flex items-start gap-2 text-[13.5px] text-ink-muted">
                  <UserRound className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden />
                  Решение вне ваших полномочий: передайте вопрос дежурному менеджеру ({manager.name}) и зафиксируйте договорённость в карточке гостя.
                </p>
              )}
            </>
          ) : (
            <div>
              <p className="text-[14.5px] font-semibold text-ink">В утверждённых стандартах нет ответа на этот вопрос.</p>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Не принимайте решение по догадке: уточните у руководителя смены ({manager.name}). Если ситуация повторяется, руководитель передаст её методисту для нового пункта стандарта.
              </p>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}

export function StandardsPage() {
  const s = useApp();
  const me = people.find((p) => p.id === LEARNER_ID)!;
  const pending = pendingAcksFor(s, LEARNER_ID);
  const approved = s.sops.filter((d) => d.status === "approved");
  const mine = approved.filter((d) => d.departmentIds.includes(me.departmentId));
  const other = approved.filter((d) => !d.departmentIds.includes(me.departmentId));
  const isLearner = s.role === "learner";

  const List = ({ docs }: { docs: typeof approved }) => (
    <Panel className="overflow-hidden">
      <ul className="divide-y divide-line">
        {docs.map((d) => {
          const acked = hasAck(s.acks, d, LEARNER_ID);
          return (
            <li key={d.id}>
              <Link to={`/standards/${d.id}`} className="group flex items-start gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken/70">
                <FileText className="mt-0.5 size-5 shrink-0 text-ink-subtle" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-ink group-hover:text-brand-900">{d.title}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-subtle">
                    {d.code} · версия {d.version} · действует с {fmtDate(d.effectiveFrom, true)} · {d.departmentIds.map(deptName).join(", ")}
                  </span>
                </span>
                {isLearner && d.requiresAck && d.departmentIds.includes(me.departmentId) && (
                  <span className={cx("shrink-0 text-[12.5px] font-semibold", acked ? "text-success" : "text-warning")}>{acked ? "Ознакомлен" : "Нужно подтвердить"}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );

  return (
    <div className="animate-in">
      <PageHeader title="Стандарты" description="Утверждённые стандарты работы и ответы на рабочие вопросы со ссылкой на пункт." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-7 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-7">
          {isLearner && pending.length > 0 && (
            <p className="rounded-[14px] border border-warning/40 bg-warning-soft/50 px-4 py-3 text-[14px] text-ink">
              Нужно подтвердить ознакомление: {pending.map((d) => `${d.code} v${d.version}`).join(", ")}.
            </p>
          )}
          <section aria-labelledby="mine-title">
            <SectionTitle id="mine-title">{isLearner ? `Мой отдел · ${deptName(me.departmentId)}` : "Все утверждённые"}</SectionTitle>
            <List docs={isLearner ? mine : approved} />
          </section>
          {isLearner && other.length > 0 && (
            <section aria-labelledby="other-title">
              <SectionTitle id="other-title">Другие отделы</SectionTitle>
              <List docs={other} />
            </section>
          )}
        </div>
        <div>
          <AskStandards />
        </div>
      </div>
    </div>
  );
}

export function StandardPage() {
  const { id } = useParams();
  const s = useApp();
  const acknowledge = useApp((x) => x.acknowledgeSop);
  const sop = s.sops.find((d) => d.id === id);
  const [hl] = useState(() => (typeof window !== "undefined" ? window.location.hash.replace("#rule-", "") : ""));
  if (!sop || sop.status === "draft")
    return <EmptyState title="Документ не найден" text="Возможно, он ещё не утверждён." action={<Link to="/standards" className="font-semibold text-brand-900">К стандартам</Link>} />;

  const me = people.find((p) => p.id === LEARNER_ID)!;
  const mustAck = s.role === "learner" && sop.status === "approved" && sop.requiresAck && sop.departmentIds.includes(me.departmentId);
  const ack = s.acks.find((a) => a.sopId === sop.id && a.version === sop.version && a.personId === LEARNER_ID);

  return (
    <div className="animate-in mx-auto max-w-[880px]">
      <Link to="/standards" className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Стандарты
      </Link>
      <PageHeader
        eyebrow={`${sop.code} · версия ${sop.version}${sop.status === "archived" ? " · в архиве" : ""}`}
        title={sop.title}
        description={sop.summary}
      />
      <dl className="mb-6 grid gap-x-6 gap-y-2 text-[13.5px] sm:grid-cols-3">
        <div>
          <dt className="text-ink-subtle">Действует с</dt>
          <dd className="font-semibold text-ink">{fmtDate(sop.effectiveFrom, true)}</dd>
        </div>
        <div>
          <dt className="text-ink-subtle">Владелец</dt>
          <dd className="font-semibold text-ink">{sop.owner}</dd>
        </div>
        <div>
          <dt className="text-ink-subtle">Отделы</dt>
          <dd className="font-semibold text-ink">{sop.departmentIds.map(deptName).join(", ")}</dd>
        </div>
      </dl>

      {sop.changeNote && <p className="mb-5 text-[14px] text-ink-muted">Изменения в этой версии: {sop.changeNote}</p>}

      <Panel className="px-5 py-2">
        <ol className="divide-y divide-line">
          {sop.rules.map((r) => (
            <RuleRow key={r.id} rule={r} highlight={hl === r.id} />
          ))}
        </ol>
      </Panel>

      {mustAck && (
        <div className="mt-6 flex flex-col gap-3 rounded-[16px] border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          {ack ? (
            <p className="flex items-center gap-2 text-[14.5px] font-semibold text-success">
              <CheckCircle2 className="size-5" aria-hidden />
              Ознакомление с версией {sop.version} подтверждено {fmtDateTime(ack.at)}
            </p>
          ) : (
            <>
              <p className="text-[14px] text-ink-muted">
                Подтвердите, что прочитали версию {sop.version}
                {sop.ackDueDate ? ` (срок — ${fmtDate(sop.ackDueDate, true)})` : ""}. Отметка видна руководителю.
              </p>
              <Button onClick={() => acknowledge(sop.id)}>Ознакомлен(а)</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

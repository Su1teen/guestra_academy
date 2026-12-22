import { useState } from "react";
import { Link } from "react-router";
import { DOCS, GOV, type DocId, type GovId } from "@/data/documents";
import { docsText, missingDocs } from "@/engine/documents";
import type { Vacancy } from "@/domain/types";
import { useDiscovery } from "@/features/discover/discoveryStore";
import { Modal } from "@/ui/dialog";
import { Button, cx } from "@/ui/primitives";
import { Lock, ShieldCheck } from "@/ui/icons";
import { useDocs } from "./docsStore";

export const useMissing = (v: Pick<Vacancy, "requires">) => missingDocs(v, useDocs((s) => s.granted));

/** Замок на карточке вакансии. Справки подключены — замка нет. */
export function LockBadge({ v, className }: { v: Pick<Vacancy, "requires">; className?: string }) {
  const miss = useMissing(v);
  if (!miss.length) return null;
  return (
    <span className={cx("inline-flex w-fit items-center gap-1.5 text-[13px] font-semibold", className)} title={`Нужно: ${docsText(miss)}`}>
      <Lock className="size-3.5 shrink-0" aria-hidden /> Нужны справки
    </span>
  );
}

/** Список справок и согласие: одинаковы на странице «Справки» и перед откликом. */
export function Consent({ ids, company, confirm, onDone }: { ids: DocId[]; company?: string; confirm: string; onDone: () => void }) {
  const minor = useDiscovery((s) => s.age === "До 18");
  const [parent, setParent] = useState(false);
  const docs = DOCS.filter((d) => ids.includes(d.id));
  const govs = [...new Set(docs.map((d) => d.gov))] as GovId[];
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col">
        {docs.map((d) => (
          <li key={d.id} className="border-b border-line py-3 first:pt-0 last:border-0">
            <span className="block text-[16px] font-semibold">{d.title}</span>
            <span className="block text-[14px] text-ink-muted">{d.sees}{govs.length > 1 && `. Из ${GOV[d.gov].name}`}</span>
          </li>
        ))}
      </ul>
      <p className="flex gap-3 rounded-[18px] bg-surface-muted p-4 text-[14.5px] leading-snug">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
        <span>
          {company ? `Ответ увидит только ${company}.` : "Компания увидит ответ только после твоего отклика."} Пароль, ИИН и ЭЦП здесь не нужны: вход подтверждаешь сам на {govs.map((g) => GOV[g].name).join(" и ")}. Доступ можно забрать в любой момент.
        </span>
      </p>
      {minor && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] font-semibold">
          <input type="checkbox" checked={parent} onChange={(e) => setParent(e.target.checked)} className="size-5 shrink-0 accent-[var(--color-brand-900)]" />
          Родитель рядом и согласен
        </label>
      )}
      <Button
        size="lg"
        disabled={minor && !parent}
        onClick={() => {
          useDocs.getState().grant(ids);
          onDone();
        }}
      >
        {confirm}
      </Button>
    </div>
  );
}

/** Закрытая вакансия: что нужно, зачем, и выход, если делиться не хочется. */
export function LockDialog({ vacancy, company, onClose, onGranted }: { vacancy: Vacancy; company: string; onClose: () => void; onGranted: () => void }) {
  const miss = useMissing(vacancy);
  // После согласия список пустеет раньше, чем закроется окно: держим тот, с которым открыли.
  const [ids] = useState(miss);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Нужны справки" description={`${company} принимает отклики только с ними: ${docsText(ids)}.`}>
      <Consent ids={ids} company={company} confirm="Разрешить и откликнуться" onDone={onGranted} />
      <Link to="/talent?tab=all&open=1" onClick={onClose} className="mt-2 grid min-h-12 place-items-center rounded-full text-[15px] font-semibold text-ink-muted hover:bg-surface-muted hover:text-ink">
        Показать вакансии без справок
      </Link>
    </Modal>
  );
}

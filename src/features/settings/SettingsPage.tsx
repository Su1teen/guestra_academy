import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useApp, storageIsPersistent } from "@/store/store";
import { organization, staff } from "@/data/org";
import { SEED_VERSION } from "@/data/seed";
import { Button, PageHeader, Panel } from "@/ui/primitives";
import { ConfirmDialog } from "@/ui/dialog";
import { ROLE_LABEL } from "@/ui/nav";
import type { DemoRole } from "@/domain/types";

export function SettingsPage() {
  const s = useApp();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const mine = s.runs.filter((r) => !r.payload?.seeded).length;
  const myAttempts = s.attempts.filter((a) => !a.seeded).length;
  return (
    <div className="animate-in max-w-[760px]">
      <PageHeader title="Настройки демо" description="Локальная учебная среда: все данные хранятся только в этом браузере." />

      <Panel className="p-5 md:p-6">
        <h2 className="text-[16px] font-bold">Демонстрационная роль</h2>
        <p className="mt-1 text-[14px] text-ink-muted">Переключатель заменяет авторизацию в демо и не является границей безопасности.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Роль">
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => (
            <button
              key={r}
              role="radio"
              aria-checked={s.role === r}
              onClick={() => s.setRole(r)}
              className={`rounded-lg border px-3.5 py-3 text-left ${s.role === r ? "border-brand-600 bg-brand-50" : "border-line bg-surface hover:border-line-strong"}`}
            >
              <span className="block text-[14px] font-semibold">{ROLE_LABEL[r].long}</span>
              <span className="block text-[12.5px] text-ink-muted">{staff.find((p) => p.role === r)!.name}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="mt-6 p-5 md:p-6">
        <h2 className="text-[16px] font-bold">Данные демо</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-[14px] sm:grid-cols-4">
          <div>
            <dt className="text-ink-muted">Организация</dt>
            <dd className="font-semibold">{organization.name}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Версия seed</dt>
            <dd className="font-semibold tabular">{SEED_VERSION}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Ваших попыток</dt>
            <dd className="font-semibold tabular">{mine + myAttempts}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Хранилище</dt>
            <dd className="font-semibold">{storageIsPersistent ? "localStorage" : "только память"}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-ink-muted">Сброс восстановит исходный seed: прогресс, попытки, назначения и опубликованные черновики будут удалены.</p>
          <Button variant="danger" icon={RotateCcw} onClick={() => setConfirm(true)} className="shrink-0">
            Сбросить демо
          </Button>
        </div>
        {done && (
          <p role="status" className="mt-3 text-[14px] font-semibold text-success">
            Демо восстановлено к исходному состоянию.
          </p>
        )}
      </Panel>

      <p className="mt-6 text-[12.5px] text-ink-subtle">
        Синхронизации между устройствами нет. Учебная CRM никогда не выполняет реальных операций. Сертификаты — демонстрационные образцы.
      </p>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Сбросить демо?"
        description="Все локальные изменения будут удалены, данные вернутся к исходному сценарию 9 декабря 2026. Действие нельзя отменить."
        confirmLabel="Сбросить"
        danger
        onConfirm={() => {
          s.resetDemo();
          setDone(true);
        }}
      />
    </div>
  );
}

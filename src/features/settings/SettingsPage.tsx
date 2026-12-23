import { lower } from "@/i18n/runtime";
import { LangSwitch } from "@/i18n/LangSwitch";
import { useState } from "react";
import { RotateCcw } from "@/ui/icons";
import { useApp } from "@/store/store";
import { organization, staff } from "@/data/org";
import { Button, ButtonLink, PageHeader, Panel } from "@/ui/primitives";
import { ConfirmDialog } from "@/ui/dialog";
import { RESET_LIST, resetAll } from "@/features/discover/resetAll";
import { ROLE_LABEL } from "@/ui/nav";
import type { DemoRole } from "@/domain/types";
import { AppearanceControls } from "@/ui/AppShell";

export function SettingsPage() {
  const s = useApp();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const [wipe, setWipe] = useState(false);
  return (
    <div className="animate-in max-w-[760px]">
      <PageHeader title="Настройки" />

      <Panel className="mb-6 p-5 md:p-6">
        <h2 className="text-[16px] font-bold">Оформление</h2>
        <p className="mt-1 text-[14px] text-ink-muted">{s.role === "learner" ? "Тема и цвет маски. Сохраняются на этом устройстве." : "Тема интерфейса."}</p>
        <div className="mt-4 max-w-[420px]">
          <AppearanceControls showMask={s.role === "learner"} />
        </div>
      </Panel>

      <Panel className="mb-6 flex flex-wrap items-center justify-between gap-3 p-5 md:p-6">
        <div>
          <h2 className="text-[16px] font-bold">Язык</h2>
          <p className="mt-1 text-[14px] text-ink-muted">Страница откроется заново на выбранном языке.</p>
        </div>
        <LangSwitch />
      </Panel>

      {s.role === "learner" && (
        <Panel className="mb-6 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold">Ритм</h2>
              <p className="mt-1 text-[14px] text-ink-muted">Цель недели, напоминания в твоё время, режим сессии.</p>
            </div>
            <ButtonLink to="/rhythm" variant="secondary">
              Открыть
            </ButtonLink>
          </div>
        </Panel>
      )}

      {s.role === "learner" && (
        <Panel className="mb-6 p-5 md:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[16px] font-bold">Начать с нуля</h2>
              <p className="mt-1 text-[14px] text-ink-muted">Пройти знакомство и все уровни заново, как в первый раз.</p>
            </div>
            <Button variant="danger" icon={RotateCcw} onClick={() => setWipe(true)} className="shrink-0">
              Начать с нуля
            </Button>
          </div>
        </Panel>
      )}
      <ConfirmDialog
        open={wipe}
        onOpenChange={setWipe}
        title="Начать с нуля?"
        description={`Удалится с этого устройства: ${lower(RESET_LIST.join("; "))}. Вернуть не получится.`}
        confirmLabel="Стереть и начать"
        danger
        onConfirm={resetAll}
      />

      <Panel className="p-5 md:p-6">
        <h2 className="text-[16px] font-bold">Рабочее пространство</h2>
        <p className="mt-1 text-[14px] text-ink-muted">{organization.name}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Роль">
          {(Object.keys(ROLE_LABEL) as DemoRole[]).map((r) => (
            <button
              key={r}
              role="radio"
              aria-checked={s.role === r}
              onClick={() => s.setRole(r)}
              className={`rounded-[18px] border-2 px-3.5 py-3 text-left ${s.role === r ? "border-ink bg-surface" : "border-transparent bg-surface-muted hover:border-line-strong"}`}
            >
              <span className="block text-[14px] font-semibold">{ROLE_LABEL[r].long}</span>
              <span className="block text-[12.5px] text-ink-muted">{staff.find((p) => p.role === r)!.name}</span>
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="mt-6 p-5 md:p-6">
        <h2 className="text-[16px] font-bold">Данные рабочего пространства</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] text-ink-muted">Вернуть данные к исходному состоянию 9 декабря: прогресс, попытки, назначения, стандарты и найм.</p>
          <Button variant="danger" icon={RotateCcw} onClick={() => setConfirm(true)} className="shrink-0">
            Сбросить данные
          </Button>
        </div>
        {done && (
          <p role="status" className="mt-3 text-[14px] font-semibold text-success">
            Данные восстановлены.
          </p>
        )}
      </Panel>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Сбросить данные?"
        description="Все изменения будут удалены, данные вернутся к состоянию 9 декабря 2026. Действие нельзя отменить."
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

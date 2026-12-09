import { useState } from "react";
import { Link, useParams } from "react-router";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowLeft, Bookmark, CalendarCheck, CheckCircle2, FileText, Printer, Send } from "lucide-react";
import { useApp } from "@/store/store";
import { DEMO_TODAY } from "@/data/org";
import { Button, ButtonLink, EmptyState, Pill } from "@/ui/primitives";
import { Modal } from "@/ui/dialog";
import { CompetencyHexagon } from "../skills/CompetencyHexagon";
import { RatingHistoryCard } from "../skills/RatingHistoryCard";
import { AVAILABILITY_META, ResumeView } from "../skills/ProfileEditorAndCv";
import { useAllCandidates } from "./TalentPage";

export function TalentProfilePage() {
  const { id = "" } = useParams();
  const candidates = useAllCandidates();
  const shortlist = useApp((s) => s.shortlist);
  const invites = useApp((s) => s.invites);
  const toggleShortlist = useApp((s) => s.toggleShortlist);
  const inviteCandidate = useApp((s) => s.inviteCandidate);

  const [tab, setTab] = useState<"cv" | "analytics">("cv");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [format, setFormat] = useState<"online" | "onsite">("online");
  const [date, setDate] = useState("2026-12-12");
  const [note, setNote] = useState("Здравствуйте! Изучили ваш профиль и подтверждённые компетенции в Guestra Academy — будем рады пообщаться на интервью.");

  const candidate = candidates.find((c) => c.id === id);
  if (!candidate) {
    return (
      <EmptyState
        title="Кандидат не найден"
        text="Возможно, профиль скрыт из каталога или ссылка устарела."
        action={<ButtonLink to="/talent">К каталогу кандидатов</ButtonLink>}
      />
    );
  }

  const saved = shortlist.includes(candidate.id);
  const invite = invites.find((x) => x.candidateId === candidate.id);
  const av = AVAILABILITY_META[candidate.availability];

  const ratingObj = {
    score: candidate.rating,
    maxScore: 1000,
    level: candidate.levelLabel,
    delta30d: candidate.ratingDelta30d,
    breakdown: {
      base: 500,
      exams: candidate.ratingHistory.filter((h) => h.category === "exam").reduce((a, b) => a + b.delta, 0),
      simulations: candidate.ratingHistory.filter((h) => h.category === "simulation").reduce((a, b) => a + b.delta, 0),
      lessons: candidate.ratingHistory.filter((h) => h.category === "lesson").reduce((a, b) => a + b.delta, 0),
      penalties: candidate.ratingHistory.filter((h) => h.category === "penalty").reduce((a, b) => a + b.delta, 0),
    },
    history: candidate.ratingHistory,
  };

  const tabCls =
    "relative inline-flex h-11 shrink-0 items-center gap-2 px-1 text-[14.5px] font-semibold text-ink-muted transition-colors hover:text-ink data-[state=active]:text-brand-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[2.5px] after:rounded-full data-[state=active]:after:bg-brand-900";

  return (
    <div className="animate-in">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/talent" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          Все кандидаты
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleShortlist(candidate.id)}
            aria-pressed={saved}
            className={
              saved
                ? "inline-flex h-10 items-center gap-2 rounded-[11px] border border-brand-900 bg-brand-900 px-4 text-sm font-semibold text-white shadow-[0_2px_10px_-2px_rgb(41_82_255_/_0.45)] transition-colors hover:bg-brand-800"
                : "inline-flex h-10 items-center gap-2 rounded-[11px] border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-900/40 hover:text-brand-900"
            }
          >
            <Bookmark className={saved ? "size-4 fill-current" : "size-4"} aria-hidden />
            {saved ? "В шорт-листе" : "В шорт-лист"}
          </button>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Скачать PDF
          </Button>
          <Button variant={invite ? "emerald" : "primary"} icon={invite ? CalendarCheck : Send} onClick={() => setInviteOpen(true)}>
            {invite ? "Приглашение отправлено" : "Пригласить на интервью"}
          </Button>
        </div>
      </div>

      {invite && (
        <div role="status" className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-[14px] font-semibold text-emerald-700 print:hidden">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Кандидат приглашён на {invite.format === "online" ? "онлайн-интервью" : "очную встречу"} ({invite.proposedDate}). Запись сохранена в демо-сессии.
          </span>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <Pill tone={av.tone}>{av.label}</Pill>
        {candidate.isCurrentLearner && (
          <Link to="/skills?tab=edit" className="text-[13px] font-semibold text-brand-900 hover:underline">
            Это ваш профиль · Редактировать →
          </Link>
        )}
      </div>

      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as "cv" | "analytics")}>
        <Tabs.List aria-label="Разделы карточки кандидата" className="mb-6 flex gap-6 overflow-x-auto border-b border-line print:hidden">
          <Tabs.Trigger value="cv" className={tabCls}>
            <FileText className="size-4" aria-hidden />
            Резюме (CV) и подтверждения
          </Tabs.Trigger>
          <Tabs.Trigger value="analytics" className={tabCls}>
            Компетенции и рейтинг
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="cv">
          <ResumeView candidate={candidate} showPrint={false} />
        </Tabs.Content>

        <Tabs.Content value="analytics">
          <div className="grid gap-6 xl:grid-cols-2">
            <CompetencyHexagon
              axes={candidate.axes}
              title={`Профиль компетенций · ${candidate.name}`}
              subtitle="Подтверждённые и практические показатели на платформе"
            />
            <RatingHistoryCard rating={ratingObj} />
          </div>
        </Tabs.Content>
      </Tabs.Root>

      <Modal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title={`Пригласить на интервью · ${candidate.name}`}
        description="Отправка приглашения моделируется локально в демо — email и SMS не отправляются."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                inviteCandidate({ candidateId: candidate.id, format, proposedDate: date, note });
                setInviteOpen(false);
              }}
            >
              Отправить приглашение
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4 text-[14px]">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-ink">Формат встречи</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as "online" | "onsite")}
                className="h-10 rounded-[11px] border border-line-strong bg-surface px-3"
              >
                <option value="online">Онлайн (видеозвонок)</option>
                <option value="onsite">Очно в отеле / ресторане</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-ink">Предлагаемая дата</span>
              <input
                type="date"
                min={DEMO_TODAY}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 rounded-[11px] border border-line-strong bg-surface px-3"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-ink">Сообщение кандидату</span>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-[11px] border border-line-strong bg-surface px-3 py-2"
            />
          </label>
        </div>
      </Modal>
    </div>
  );
}

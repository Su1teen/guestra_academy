import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  Send,
} from "@/ui/icons";
import { useApp } from "@/store/store";
import { employerById } from "@/data/hiring";
import {
  TEMPLATES,
  employerView,
  fmtSalary,
  isRevealed,
  linkState,
  unreadCount,
  type Side,
} from "@/engine/talent";
import type { Application, TalentMessage } from "@/domain/types";
import { Button, ButtonLink, EmptyState, cx } from "@/ui/primitives";
import { ConfirmDialog, Modal } from "@/ui/dialog";
import { fmtDate } from "@/ui/format";
import { seekerLine, seekerTask } from "@/engine/pipeline";
import { ApplicationTask } from "./ApplicationTrack";
import { EmployerMark, PersonMark, useCandidates, useDesktop } from "./ui";

const time = (iso: string) => iso.slice(11, 16);

/** Conversations of the current side: the employee as candidate, or the manager as Guestra Hospitality. */
function useThreads(side: Side) {
  const s = useApp();
  const candidates = useCandidates();
  return useMemo(() => {
    const own = new Set(
      s.vacancies.filter((v) => v.employerId === "emp-gh").map((v) => v.id),
    );
    return s.applications
      .filter((a) =>
        side === "candidate"
          ? a.candidateId === "cand-learner"
          : own.has(a.vacancyId),
      )
      .filter((a) => a.matchedAt)
      .map((a) => {
        const v = s.vacancies.find((x) => x.id === a.vacancyId)!;
        const c = candidates.find((x) => x.id === a.candidateId)!;
        const msgs = s.messages.filter((m) => m.appId === a.id);
        return {
          a,
          v,
          c,
          e: employerById[v.employerId],
          msgs,
          last: msgs[msgs.length - 1],
          unread: unreadCount(s.messages, a, side),
        };
      })
      .filter((t) => t.c)
      .sort((x, y) => (y.last?.at ?? "").localeCompare(x.last?.at ?? ""));
  }, [s, candidates, side]);
}

export function ChatPage() {
  const role = useApp((s) => s.role);
  const side: Side = role === "manager" ? "employer" : "candidate";
  const { appId } = useParams();
  const threads = useThreads(side);
  const current = threads.find((t) => t.a.id === appId);
  const navigate = useNavigate();
  const desktop = useDesktop();
  // on a wide screen an empty right pane is wasted: open the latest conversation
  const firstId = threads[0]?.a.id;
  useEffect(() => {
    if (desktop && !appId && firstId) navigate(`/talent/chat/${firstId}`, { replace: true });
  }, [desktop, appId, firstId, navigate]);

  if (role === "creator")
    return (
      <EmptyState
        title="Чаты доступны сотруднику и руководителю"
        action={<ButtonLink to="/">На главную</ButtonLink>}
      />
    );

  return (
    <div className={cx(!current && "animate-in", current && "max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:bg-surface")}>
      <div
        className={cx(
          "grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[28px] bg-surface shadow-card lg:h-[calc(100dvh-140px)] lg:min-h-[560px] lg:grid-cols-[340px_minmax(0,1fr)]",
          current && "max-lg:h-full max-lg:rounded-none max-lg:shadow-none",
        )}
      >
        <aside
          className={cx(
            "border-line lg:flex lg:flex-col lg:border-r",
            current && "hidden",
          )}
          aria-label="Разговоры"
        >
          <div className="border-b border-line px-5 py-4">
            <h1 className="text-[20px] font-bold text-ink">Чаты</h1>
          </div>
          {threads.length === 0 ? (
            <p className="p-5 text-[14px] text-ink-muted">
              Чат появляется после взаимного интереса.
            </p>
          ) : (
            <ul className="flex-1 overflow-y-auto">
              {threads.map((t) => {
                const view = employerView(t.c, t.a);
                const title =
                  side === "candidate"
                    ? t.e.name
                    : view.anonymous
                      ? `«${view.name}»`
                      : view.name;
                return (
                  <li key={t.a.id}>
                    <Link
                      to={`/talent/chat/${t.a.id}`}
                      aria-current={t.a.id === appId ? "page" : undefined}
                      className={cx(
                        "flex items-center gap-3.5 border-b border-line/70 px-4 py-4 hover:bg-surface-sunken",
                        t.a.id === appId && "bg-accent-soft",
                      )}
                    >
                      {side === "candidate" ? (
                        <EmployerMark employer={t.e} />
                      ) : (
                        <PersonMark
                          mark={view.mark}
                          anonymous={view.anonymous}
                          className="size-11"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[14.5px] font-bold text-ink">
                            {title}
                          </span>
                          {t.last && (
                            <span className="shrink-0 text-[11.5px] text-ink-subtle">
                              {fmtDate(t.last.at)}
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[12.5px] text-ink-subtle">
                          {t.v.title}
                        </span>
                        <span
                          className={cx(
                            "block truncate text-[13px]",
                            t.unread
                              ? "font-semibold text-ink"
                              : "text-ink-muted",
                          )}
                        >
                          {t.last?.text}
                        </span>
                      </span>
                      {t.unread > 0 && (
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-ink">
                          {t.unread}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
        {current ? (
          <Thread key={current.a.id} side={side} thread={current} />
        ) : (
          <div className="hidden place-items-center p-10 text-center lg:grid">
            <div>
              <MessageCircle
                className="mx-auto size-8 text-ink-subtle"
                aria-hidden
              />
              <p className="mt-3 text-[15px] font-semibold text-ink">
                Выберите разговор
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type ThreadT = ReturnType<typeof useThreads>[number];

function Thread({ side, thread }: { side: Side; thread: ThreadT }) {
  const send = useApp((s) => s.sendMessage);
  const markRead = useApp((s) => s.markRead);
  const reveal = useApp((s) => s.revealProfile);
  const close = useApp((s) => s.closeConversation);
  const { a, v, c, e, msgs } = thread;
  const [text, setText] = useState("");
  const [linkOpen, setLinkOpen] = useState<"call" | "meeting" | null>(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const view = employerView(c, a);
  const state = linkState(a, side, v);
  const ended = state === "closed" && !!a.closedBy;
  const anonymous = !isRevealed(c, a);
  const canReveal = side === "candidate" && anonymous && !ended;
  const [toolsOpen, setToolsOpen] = useState(false);
  const chipCls = cx(
    "inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-bold sm:size-auto sm:px-3 sm:py-1",
    anonymous ? "bg-brass-soft text-brass-ink" : "bg-emerald-50 text-emerald-700",
  );

  useEffect(() => {
    markRead(a.id, side);
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs.length, a.id, side, markRead]);

  const submit = () => {
    if (!text.trim()) return;
    send(a.id, side, { kind: "text", text: text.trim() });
    setText("");
  };

  const other =
    side === "candidate"
      ? e.name
      : view.anonymous
        ? `Специалист «${view.name}»`
        : view.name;

  return (
    <section
      className="flex h-full min-h-0 flex-col"
      aria-label={`Чат: ${other}`}
    >
      <header className="flex items-center gap-2.5 border-b border-line px-2.5 py-2.5 md:px-5 md:py-3.5 lg:gap-3">
        <Link
          to="/talent/chat"
          className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-surface-sunken lg:hidden"
          aria-label="Все чаты"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        {side === "candidate" ? (
          <EmployerMark employer={e} />
        ) : (
          <PersonMark mark={view.mark} anonymous={view.anonymous} className="size-11" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15.5px] font-bold leading-tight text-ink lg:text-[16px]">
            {side === "candidate" ? (
              <Link to={`/talent/company/${e.id}`} className="hover:underline">
                {other}
              </Link>
            ) : (
              <Link to={`/talent/candidate/${c.id}?vacancy=${v.id}`} className="hover:underline">
                {other}
              </Link>
            )}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-ink-muted tabular lg:text-[13px]">
            <Link to={side === "candidate" ? `/talent/vacancy/${v.id}` : `/talent?vacancy=${v.id}`} className="hover:underline">
              {v.title}
            </Link>
            <span className="hidden sm:inline">
              {" "}
              · {fmtSalary(v)} · {v.schedule}
            </span>
            {v.status !== "open" && <span className="font-semibold text-danger"> · вакансия {v.status === "closed" ? "закрыта" : "на паузе"}</span>}
          </p>
        </div>
        {canReveal && (
          <button type="button" onClick={() => setRevealOpen(true)} aria-label="Открыть профиль этой компании" className={cx(chipCls, "lg:hidden")}>
            <EyeOff className="size-4" aria-hidden />
          </button>
        )}
        <span className={cx(chipCls, canReveal && "max-lg:hidden")}>
          {anonymous ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
          <span className="sr-only sm:not-sr-only">
            {side === "candidate"
              ? anonymous
                ? `Вы «${c.talent.alias}»`
                : "Профиль открыт"
              : anonymous
                ? "Кандидат анонимен"
                : "Профиль открыт"}
          </span>
        </span>
        {canReveal && (
          <span className="hidden lg:block">
            <Button size="sm" onClick={() => setRevealOpen(true)}>
              Открыть профиль
            </Button>
          </span>
        )}
      </header>

      {side === "candidate" && !ended && (seekerTask(a) || a.interview?.confirmedAt) && (
        <div className="border-b border-line px-4 py-3 md:px-6">
          <p className="text-[15px] font-bold">{seekerLine(a)}</p>
          <ApplicationTask app={a} className="mt-2" />
        </div>
      )}
      <ol
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-canvas/60 px-3.5 py-4 md:px-6 md:py-5"
        aria-label="Сообщения"
      >
        {msgs.map((m) => (
          <Bubble key={m.id} m={m} mine={m.from === side} side={side} />
        ))}
        <div ref={endRef} />
      </ol>

      {ended ? (
        <p className="border-t border-line px-5 py-4 text-[14px] text-ink-muted">
          Общение завершено. История сохранена, новые сообщения не отправляются.
        </p>
      ) : (
        <div className="border-t border-line bg-surface px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 md:px-5 md:pb-3 md:pt-3">
          <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" aria-label="Шаблоны">
            {TEMPLATES[side].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setText(t)}
                className="max-w-[72vw] shrink-0 truncate rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[12.5px] font-semibold text-ink-muted hover:border-brand-900/40 hover:text-ink"
              >
                {t}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(ev) => {
              ev.preventDefault();
              submit();
            }}
          >
            <button
              type="button"
              aria-label="Звонок, встреча, завершить"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((o) => !o)}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-muted text-ink lg:hidden"
            >
              <Plus className={cx("size-5 transition-transform duration-200", toolsOpen && "rotate-45")} aria-hidden />
            </button>
            <label className="sr-only" htmlFor="chat-input">
              Сообщение
            </label>
            <textarea
              id="chat-input"
              rows={1}
              value={text}
              onChange={(ev) => setText(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" && !ev.shiftKey) {
                  ev.preventDefault();
                  submit();
                }
              }}
              placeholder="Сообщение"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-[22px] border border-line-strong bg-surface px-4 py-2.5 text-[15px]"
            />
            <button
              type="submit"
              aria-label="Отправить"
              disabled={!text.trim()}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-900 text-on-brand transition-opacity disabled:opacity-30"
            >
              <Send className="size-[18px]" aria-hidden />
            </button>
          </form>
          {toolsOpen && (
            <div className="mt-2 flex flex-wrap gap-2 anim-pop-in lg:hidden">
              <ToolBtn icon={Link2} onClick={() => (setToolsOpen(false), setLinkOpen("call"))}>
                Ссылка на звонок
              </ToolBtn>
              <ToolBtn icon={MapPin} onClick={() => (setToolsOpen(false), setLinkOpen("meeting"))}>
                Встреча
              </ToolBtn>
              <ToolBtn onClick={() => (setToolsOpen(false), setCloseOpen(true))} danger>
                Завершить общение
              </ToolBtn>
            </div>
          )}
          <div className="mt-2.5 hidden flex-wrap items-center gap-x-4 gap-y-1 lg:flex">
            <button type="button" onClick={() => setLinkOpen("call")} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted hover:text-ink">
              <Link2 className="size-4" aria-hidden />
              Ссылка на звонок
            </button>
            <button type="button" onClick={() => setLinkOpen("meeting")} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted hover:text-ink">
              <MapPin className="size-4" aria-hidden />
              Встреча
            </button>
            <button type="button" onClick={() => setCloseOpen(true)} className="ml-auto text-[13px] font-semibold text-ink-subtle hover:text-danger">
              Завершить общение
            </button>
          </div>
        </div>
      )}

      <LinkDialog
        kind={linkOpen}
        side={side}
        anonymous={anonymous}
        onClose={() => setLinkOpen(null)}
        onSend={(msg) => {
          send(a.id, side, msg);
          setLinkOpen(null);
        }}
      />
      {side === "candidate" && (
        <RevealDialog
          open={revealOpen}
          onOpenChange={setRevealOpen}
          app={a}
          employer={e.name}
          onConfirm={() => reveal(a.id)}
        />
      )}
      <ConfirmDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title="Завершить общение?"
        description={`Разговор по вакансии «${v.title}» закроется для обеих сторон. История останется.`}
        confirmLabel="Завершить"
        danger
        onConfirm={() => close(a.id, side)}
      />
    </section>
  );
}

function ToolBtn({ icon: Icon, onClick, children, danger }: { icon?: typeof Link2; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold", danger ? "bg-danger-soft text-danger" : "bg-surface-muted text-ink")}
    >
      {Icon && <Icon className="size-4" aria-hidden />}
      {children}
    </button>
  );
}

function Bubble({
  m,
  mine,
  side,
}: {
  m: TalentMessage;
  mine: boolean;
  side: Side;
}) {
  if (m.from === "system")
    return (
      <li className="my-1 max-w-[94%] self-center rounded-[16px] bg-surface-muted px-3.5 py-1.5 text-center text-[12px] font-semibold leading-snug text-ink-muted">
        {m.text} · {fmtDate(m.at)}
      </li>
    );
  const card = m.kind === "call" || m.kind === "meeting";
  return (
    <li
      className={cx(
        "flex max-w-[86%] flex-col gap-1 md:max-w-[70%]",
        mine ? "items-end self-end" : "items-start self-start",
      )}
    >
      <div
        className={cx(
          "rounded-[18px] px-4 py-2.5 text-[14.5px] leading-snug",
          mine
            ? "rounded-br-md bg-brand-900 text-on-brand"
            : "rounded-bl-md bg-surface-muted text-ink",
        )}
      >
        <p>{m.text}</p>
        {card && (
          <div
            className={cx(
              "mt-2.5 rounded-[12px] p-3 text-[13.5px]",
              mine ? "bg-white/12" : "bg-surface-sunken",
            )}
          >
            <p className="flex items-center gap-1.5 font-bold">
              {m.kind === "call" ? (
                <CalendarClock className="size-4" aria-hidden />
              ) : (
                <MapPin className="size-4" aria-hidden />
              )}
              {m.kind === "call" ? "Звонок" : "Встреча"}
              {m.when ? ` · ${m.when}` : ""}
            </p>
            {m.place && <p className="mt-1">{m.place}</p>}
            {m.url && (
              <a
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cx(
                  "mt-1.5 inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline",
                  mine ? "text-on-brand" : "text-ink",
                )}
              >
                {m.url.replace(/^https?:\/\//, "")}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        )}
      </div>
      <span className="px-1 text-[11.5px] text-ink-subtle">
        {mine
          ? "Вы"
          : m.from === "employer"
            ? "Работодатель"
            : side === "employer"
              ? "Кандидат"
              : ""}{" "}
        · {fmtDate(m.at)}, {time(m.at)}
      </span>
      {card && !mine && (
        <span className="px-1 text-[11.5px] text-ink-subtle">
          Ссылка ведёт во внешний сервис. Это договорённость сторон, а не
          подтверждённое собеседование.
        </span>
      )}
    </li>
  );
}

function LinkDialog({
  kind,
  side,
  anonymous,
  onClose,
  onSend,
}: {
  kind: "call" | "meeting" | null;
  side: Side;
  anonymous: boolean;
  onClose: () => void;
  onSend: (
    m: Pick<TalentMessage, "kind" | "text" | "url" | "when" | "place">,
  ) => void;
}) {
  const [url, setUrl] = useState("");
  const [when, setWhen] = useState("");
  const [place, setPlace] = useState("");
  const valid =
    kind === "call"
      ? /^https?:\/\/\S+\.\S+/.test(url.trim())
      : place.trim().length > 3;
  return (
    <Modal
      open={kind !== null}
      onOpenChange={(o) => !o && onClose()}
      title={kind === "call" ? "Ссылка на звонок" : "Встреча"}
      description={
        kind === "call"
          ? "Google Meet, Zoom, Teams или другой сервис. Платформа не создаёт звонок сама."
          : "Адрес, вход и к кому обратиться."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Отмена
          </Button>
          <Button
            disabled={!valid}
            onClick={() => {
              onSend(
                kind === "call"
                  ? {
                      kind: "call",
                      text:
                        side === "employer"
                          ? "Предлагаем коротко созвониться."
                          : "Предлагаю созвониться.",
                      url: url.trim(),
                      when: when.trim() || undefined,
                    }
                  : {
                      kind: "meeting",
                      text:
                        side === "employer"
                          ? "Предлагаем встречу на территории объекта."
                          : "Предлагаю встретиться.",
                      place: place.trim(),
                      when: when.trim() || undefined,
                    },
              );
              setUrl("");
              setWhen("");
              setPlace("");
            }}
          >
            Отправить
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-[14px]">
        {kind === "call" ? (
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Ссылка</span>
            <input
              value={url}
              onChange={(ev) => setUrl(ev.target.value)}
              placeholder="https://meet.google.com/…"
              inputMode="url"
              className="h-10 rounded-[14px] border border-line-strong bg-surface px-3"
            />
          </label>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">Место</span>
            <input
              value={place}
              onChange={(ev) => setPlace(ev.target.value)}
              placeholder="Адрес, вход, к кому обратиться"
              className="h-10 rounded-[14px] border border-line-strong bg-surface px-3"
            />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Когда</span>
          <input
            value={when}
            onChange={(ev) => setWhen(ev.target.value)}
            placeholder="Например: пятница, 15:00"
            className="h-10 rounded-[14px] border border-line-strong bg-surface px-3"
          />
        </label>
        {side === "candidate" && anonymous && (
          <p className="rounded-[12px] bg-brass-soft px-3.5 py-2.5 text-[13px] text-brass-ink">
            Во внешнем сервисе собеседник может увидеть ваше имя из аккаунта.
            Анонимность в Guestra на это не влияет.
          </p>
        )}
      </div>
    </Modal>
  );
}

function RevealDialog({
  open,
  onOpenChange,
  app,
  employer,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  app: Application;
  employer: string;
  onConfirm: () => void;
}) {
  const candidates = useCandidates();
  const me = candidates.find((c) => c.id === app.candidateId)!;
  const before = employerView(me, app);
  const after = employerView(me, { ...app, revealed: true });
  const rows: [string, string, string][] = [
    ["Имя", before.name, after.name],
    [
      "Опыт",
      before.experience.map((x) => x.where).join(", ") || "—",
      after.experience.map((x) => x.where).join(", ") || "—",
    ],
    [
      "Образование",
      before.education.map((x) => x.title).join(", ") || "—",
      after.education.map((x) => x.title).join(", ") || "—",
    ],
    [
      "Рекомендации",
      `${before.endorsements.length}, без текстов и авторов`,
      `${after.endorsements.length}, с текстами и авторами`,
    ],
    [
      "Контакты",
      "скрыты",
      [after.contacts?.phone, after.contacts?.email]
        .filter(Boolean)
        .join(", ") || "—",
    ],
  ];
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={`Открыть профиль для ${employer}?`}
      description="Только этой компании. Другие работодатели продолжат видеть псевдоним."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Открыть профиль
          </Button>
        </>
      }
    >
      <table className="w-full text-left text-[13.5px]">
        <thead>
          <tr className="text-[12px] text-ink-subtle">
            <th className="py-2 pr-3 font-semibold" scope="col">
              Поле
            </th>
            <th className="py-2 pr-3 font-semibold" scope="col">
              Сейчас видят
            </th>
            <th className="py-2 font-semibold" scope="col">
              Увидят после
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, b, a]) => (
            <tr key={k} className="border-t border-line align-top">
              <th scope="row" className="py-2.5 pr-3 font-semibold text-ink">
                {k}
              </th>
              <td className="py-2.5 pr-3 text-ink-muted">{b}</td>
              <td className="py-2.5 font-semibold text-ink">{a}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-[13px] text-ink-muted">
        Отменить раскрытие нельзя: то, что компания уже увидела, остаётся у неё.
      </p>
    </Modal>
  );
}

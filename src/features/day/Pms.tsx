import { locale } from "@/i18n/runtime";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { DayStep } from "@/data/day";
import { Guest, Title, type Verdict } from "./games";
import { Button, cx } from "@/ui/primitives";
import { Check, Key, Minus, Plus } from "@/ui/icons";

/**
 * Учебная система отеля: выезд, перенос брони и заезд руками, как в настоящей PMS.
 * Неверное нажатие не заканчивает задание: Айгерим говорит, что не так. Засчитано, если промах не больше одного.
 * Все люди и суммы — пример.
 */
type Props = { s: Extract<DayStep, { kind: "pms" }>; done: Verdict | null; onAnswer: (v: Verdict) => void };
const money = (n: number) => `${n.toLocaleString(locale).replace(/[\u00a0\u202f]/g, " ")} ₸`;

export function Pms(p: Props) {
  return p.s.task === "out" ? <Out {...p} /> : p.s.task === "move" ? <Move {...p} /> : <In {...p} />;
}

/** Шаги, промахи и подсказка — общие для всех заданий. */
function useTask(done: Verdict | null, onAnswer: (v: Verdict) => void) {
  const [at, setAt] = useState(0);
  const [misses, setMisses] = useState(0);
  const [oops, setOops] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  return {
    at,
    oops,
    shake,
    next: () => { setOops(null); setAt((x) => x + 1); },
    miss: (why: string) => { if (done) return; setMisses((m) => m + 1); setOops(why); setShake((x) => x + 1); },
    clear: () => setOops(null),
    finish: (why: string) => { setOops(null); setAt((x) => x + 1); onAnswer({ ok: misses <= 1, why: misses <= 1 ? why : `${why} Промахов: ${misses}. На настоящей смене рядом будет наставник.` }); },
  };
}

/** Окно системы: что сделать сейчас, сколько шагов, сама рабочая область. */
function Shell({ title, clock, at, of, hint, oops, shake, children }: { title: string; clock: string; at: number; of: number; hint: string; oops: string | null; shake: number; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[28px] bg-surface shadow-card">
      <div className="flex items-center gap-3 bg-brand-900 px-5 py-3 text-on-brand">
        <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold">{title}</span>
        <span className="text-[14px] font-semibold tabular-nums opacity-75">{clock}</span>
      </div>
      <div className="flex gap-1 px-5 pt-4" role="progressbar" aria-label="Шаги задания" aria-valuemin={0} aria-valuemax={of} aria-valuenow={Math.min(at, of)}>
        {Array.from({ length: of }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-500", i < at ? "bg-accent" : "bg-line-strong")} />)}
      </div>
      <p key={`${at}-${shake}`} role="status" className={cx("mx-5 mt-4 rounded-[18px] px-4 py-3 text-[15.5px] leading-snug", oops ? "anim-shake bg-brass-soft text-brass-ink" : "anim-why bg-surface-muted")}>
        <b>Айгерим:</b> {oops ?? hint}
      </p>
      <div key={at} className="anim-screen flex flex-col gap-3 p-5">{children}</div>
    </div>
  );
}

const row = "flex min-h-[60px] w-full items-center gap-3 rounded-[18px] bg-surface-muted px-4 py-3 text-left transition-[background-color,transform] active:scale-[0.985] hover:bg-line";
const Line = ({ k, v, fresh }: { k: string; v: ReactNode; fresh?: boolean }) => (
  <div className={cx("flex items-baseline justify-between gap-4 border-b border-dashed border-line-strong pb-2 text-[15.5px]", fresh && "anim-pop-in")}>
    <dt className="text-ink-muted">{k}</dt>
    <dd className="text-right font-semibold tabular-nums">{v}</dd>
  </div>
);
/** Действие, которое остаётся отмеченным: ключ, сообщение горничным, документы. */
function Act({ label, doneLabel, on, onClick }: { label: string; doneLabel: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx("flex min-h-14 w-full items-center gap-3 rounded-[18px] px-4 text-left text-[16px] font-semibold transition-colors duration-300 active:scale-[0.985]", on ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line")}>
      <span className={cx("grid size-6 shrink-0 place-items-center rounded-full border-2", on ? "border-accent-ink" : "border-line-strong")}>{on && <Check className="anim-pop size-4" weight="bold" aria-hidden />}</span>
      {on ? doneLabel : label}
    </button>
  );
}

const STATUS = ["Ожидается", "Проживает", "Выехал"] as const;
function Status({ from, right, onRight, onMiss }: { from: (typeof STATUS)[number]; right: (typeof STATUS)[number]; onRight: () => void; onMiss: () => void }) {
  return (
    <div role="radiogroup" aria-label="Статус брони" className="grid grid-cols-3 gap-1 rounded-[20px] bg-surface-muted p-1">
      {STATUS.map((x) => (
        <button key={x} type="button" role="radio" aria-checked={x === from} onClick={() => (x === right ? onRight() : x !== from && onMiss())} className={cx("min-h-12 rounded-[16px] text-[14.5px] font-semibold", x === from ? "bg-surface shadow-card" : "text-ink-muted hover:text-ink")}>{x}</button>
      ))}
    </div>
  );
}

// ── Выезд ───────────────────────────────────────────────────────────────────

const PENDING = [
  { id: "bar", room: 308, what: "Мини-бар", sum: 3200 },
  { id: "bf", room: 208, what: "Завтрак", sum: 6000 },
];
function Out({ s, done, onAnswer }: Props) {
  const t = useTask(done, onAnswer);
  const [key, setKey] = useState(false);
  const [maid, setMaid] = useState(false);
  const [bf, setBf] = useState(false);
  const [docs, setDocs] = useState<string[]>([]);
  const [back, setBack] = useState(false);
  const total = 80000 + 9500 + (bf ? 6000 : 0);
  const hints = [
    "Гость из 208, Тимур Ахметов. Найди его в списке выездов.",
    "Ключ сдан. Отключи его и позови горничных проверить номер.",
    "Гость говорит, что утром завтракал. Найди его завтрак среди свежих расходов и добавь в счёт.",
    "Он платит картой, поездка от компании. Какие документы отдать?",
    "Горничные ответили: в 208 всё в порядке. Верни депозит и закрой бронь.",
    "Готово. Номер ушёл в уборку, стойка свободна.",
  ];
  return (
    <>
      <div className="flex flex-col gap-2"><Title>{s.title}</Title><p className="text-[16.5px] leading-snug text-ink-muted">{s.text}</p></div>
      {t.at === 2 && <Guest text="Да, завтракал в ресторане. Давайте скорее, у меня поезд!" />}
      <Shell title="Выезды сегодня" clock={s.time} at={t.at} of={5} hint={hints[t.at]} oops={t.oops} shake={t.shake}>
        {t.at === 0 && [["204", "Семья Ли", "2 ночи"], ["208", "Тимур Ахметов", "2 ночи"], ["308", "Тимур Садыков", "5 ночей"]].map(([r, n, x]) => (
          <button key={r} type="button" className={row} onClick={() => (r === "208" ? t.next() : t.miss(r === "308" ? "Имя то же, а номер другой. Сверяй и номер, и фамилию." : "Это соседи. Нужен номер 208."))}>
            <span className="font-display text-[22px] font-bold tabular-nums">{r}</span>
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{n}</span><span className="block text-[13.5px] text-ink-muted">{x}</span></span>
          </button>
        ))}
        {t.at === 1 && (
          <>
            <Act label="Отключить ключ" doneLabel="Ключ отключён" on={key} onClick={() => setKey(true)} />
            <Act label="Написать горничным" doneLabel="Горничные идут в 208" on={maid} onClick={() => setMaid(true)} />
            <Button size="lg" disabled={!key || !maid} onClick={t.next}>Открыть счёт</Button>
          </>
        )}
        {t.at === 2 && (
          <>
            <dl className="flex flex-col gap-2">
              <Line k="Проживание, 2 ночи" v={money(80000)} />
              <Line k="Ужин вчера" v={money(9500)} />
              {bf && <Line k="Завтрак сегодня" v={money(6000)} fresh />}
              <div className="flex justify-between pt-1 text-[19px] font-bold"><dt>К оплате</dt><dd key={total} className="anim-why tabular-nums">{money(total)}</dd></div>
            </dl>
            {!bf && (
              <div role="group" aria-label="Свежие расходы" className="flex flex-col gap-2">
                <p className="text-[14px] font-semibold text-ink-muted">Свежие расходы, ещё не в счетах</p>
                {PENDING.map((x) => (
                  <button key={x.id} type="button" className={row} onClick={() => { if (x.room === 208) { setBf(true); t.clear(); } else t.miss("Это расход из 308. Чужая строка в счёте — самая обидная ошибка."); }}>
                    <span className="font-bold tabular-nums">{x.room}</span><span className="flex-1 text-[15.5px]">{x.what}</span><span className="font-semibold tabular-nums">{money(x.sum)}</span><Plus className="size-5" aria-hidden />
                  </button>
                ))}
              </div>
            )}
            {bf && <Button size="lg" onClick={t.next}>Гость согласен со счётом</Button>}
          </>
        )}
        {t.at === 3 && (
          <>
            <p className="font-display text-[34px] font-bold tabular-nums">{money(total)}</p>
            {["Чек", "Счёт-фактура для компании", "Копия паспорта"].map((x) => (
              <Act key={x} label={x} doneLabel={x} on={docs.includes(x)} onClick={() => { if (x === "Копия паспорта") return t.miss("Паспорт для оплаты не нужен. Лишние копии документов не делаем."); t.clear(); setDocs(docs.includes(x) ? docs.filter((d) => d !== x) : [...docs, x]); }} />
            ))}
            <Button size="lg" disabled={!docs.length} onClick={() => (docs.length === 2 ? t.next() : t.miss("Чек нужен всегда, а компании — ещё и счёт-фактура."))}>Провести оплату картой</Button>
          </>
        )}
        {t.at === 4 && (
          <>
            <Act label={`Вернуть депозит ${money(20000)}`} doneLabel="Депозит возвращён" on={back} onClick={() => { setBack(true); t.clear(); }} />
            <Status from="Проживает" right="Выехал" onRight={() => (back ? t.finish("Ключ, счёт, документы, депозит, статус. Теперь попрощайся: «Счастливого пути, Тимур!»") : t.miss("Сначала депозит. Гость уедет, а деньги останутся у нас."))} onMiss={() => t.miss("Гость уезжает: нужен статус «Выехал».")} />
          </>
        )}
        {t.at >= 5 && <Done lines={["Бронь закрыта", "Гость успевает на поезд", "Номер 208: нужна уборка"]} />}
      </Shell>
    </>
  );
}

// ── Перенос брони ───────────────────────────────────────────────────────────

const NIGHTS = ["11–12", "12–13", "13–14", "14–15"];
/** Свободные ночи номеров той же категории. Нужны обе: 12–13 и 13–14. */
const FREE: { n: number; free: boolean[] }[] = [
  { n: 301, free: [true, true, false, true] },
  { n: 304, free: [false, true, true, true] },
  { n: 307, free: [true, false, true, true] },
];
const WHO = ["Горничная", "Менеджер смены"];
const WHEN = ["Сегодня до 12:00", "В день выезда"];
const Pick = ({ label, options, value, onPick }: { label: string; options: string[]; value: string; onPick: (x: string) => void }) => (
  <div role="radiogroup" aria-label={label}>
    <p className="mb-1.5 text-[14px] font-semibold text-ink-muted">{label}</p>
    <div className="grid grid-cols-2 gap-1 rounded-[20px] bg-surface-muted p-1">
      {options.map((x) => <button key={x} type="button" role="radio" aria-checked={x === value} onClick={() => onPick(x)} className={cx("min-h-12 rounded-[16px] px-2 text-[14.5px] leading-tight font-semibold", x === value ? "bg-accent text-accent-ink" : "text-ink-muted hover:text-ink")}>{x}</button>)}
    </div>
  </div>
);
function Move({ s, done, onAnswer }: Props) {
  const t = useTask(done, onAnswer);
  const [asks, setAsks] = useState<string[]>([]);
  const [who, setWho] = useState("");
  const [when, setWhen] = useState("");
  const hints = [
    "Прислушайся: здесь не одна просьба. Отметь все, что слышишь.",
    "Нужен номер, который свободен обе ночи: с 12 на 13 и с 13 на 14.",
    "Новые даты дороже. Предоплата уже внесена. Сколько гостю осталось доплатить?",
    "Поздний выезд пока никто не разрешил. Поставь задачу: кто решит и когда гость получит ответ.",
    "Айдар ждёт на линии. Что ему сказать?",
    "Готово. Гость знает, что решено, а что ещё нет.",
  ];
  return (
    <>
      <div className="flex flex-col gap-2"><Title>{s.title}</Title><p className="text-[16.5px] leading-snug text-ink-muted">{s.text}</p></div>
      {t.at === 0 && <Guest text="Планы поменялись. Можно приехать 12-го и остаться до 14 декабря? И в последний день уехать в четыре, у меня поздний рейс." />}
      <Shell title="Бронь: Айдар Арманов" clock={s.time} at={t.at} of={5} hint={hints[t.at]} oops={t.oops} shake={t.shake}>
        {t.at === 0 && (
          <>
            {["Новые даты: 12–14 декабря", "Отменить бронь", "Выезд 14-го в 16:00"].map((x) => (
              <Act key={x} label={x} doneLabel={x} on={asks.includes(x)} onClick={() => { if (x === "Отменить бронь") return t.miss("Он не отказывается, а переносит. Отмена вернёт номер в продажу."); t.clear(); setAsks(asks.includes(x) ? asks.filter((a) => a !== x) : [...asks, x]); }} />
            ))}
            <Button size="lg" disabled={!asks.length} onClick={() => (asks.length === 2 ? t.next() : t.miss("Есть ещё одна просьба. Послушай гостя до конца."))}>Начать с дат</Button>
          </>
        )}
        {t.at === 1 && (
          <div role="group" aria-label="Свободные номера" className="flex flex-col gap-2">
            <p aria-hidden className="grid grid-cols-[52px_repeat(4,1fr)] gap-1.5 px-3 text-center text-[12.5px] font-semibold tabular-nums text-ink-muted"><span />{NIGHTS.map((x) => <span key={x}>{x}</span>)}</p>
            {FREE.map((r) => (
              <button key={r.n} type="button" aria-label={`${r.n}: свободен ${NIGHTS.filter((_, i) => r.free[i]).join(", ")}`} onClick={() => (r.free[1] && r.free[2] ? t.next() : t.miss(`В ${r.n} одна из двух ночей занята. Гостю пришлось бы переезжать.`))} className="grid min-h-[60px] grid-cols-[52px_repeat(4,1fr)] items-center gap-1.5 rounded-[18px] bg-surface-muted px-3 text-left transition-transform hover:bg-line active:scale-[0.985]">
                <span className="font-display text-[20px] font-bold tabular-nums">{r.n}</span>
                {r.free.map((f, i) => <span key={i} className={cx("grid h-9 place-items-center rounded-[10px]", f ? "bg-accent text-accent-ink" : "bg-line-strong")}>{f && <Check className="size-4" weight="bold" />}</span>)}
              </button>
            ))}
            <p className="flex gap-4 text-[13.5px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-3 rounded-full bg-accent" />свободен</span>
              <span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-3 rounded-full bg-line-strong" />занят</span>
            </p>
          </div>
        )}
        {t.at === 2 && (
          <>
            <dl className="flex flex-col gap-2">
              <Line k="Старая цена" v={money(100000)} />
              <Line k="Новая цена" v={money(120000)} />
              <Line k="Предоплата" v={money(50000)} />
            </dl>
            <div role="group" aria-label="Осталось доплатить" className="grid gap-2 sm:grid-cols-3">
              {[20000, 70000, 120000].map((x) => (
                <button key={x} type="button" onClick={() => (x === 70000 ? t.next() : t.miss(x === 20000 ? "20 000 ₸ — это разница между ценами. А гость оплатил только предоплату." : "Это полная цена. Гость уже внёс 50 000 ₸."))} className="min-h-14 rounded-[18px] bg-surface-muted text-[18px] font-bold tabular-nums hover:bg-line active:scale-[0.985]">{money(x)}</button>
              ))}
            </div>
          </>
        )}
        {t.at === 3 && (
          <>
            <Pick label="Кто решает" options={WHO} value={who} onPick={(x) => { t.clear(); setWho(x); }} />
            <Pick label="Когда ответим гостю" options={WHEN} value={when} onPick={(x) => { t.clear(); setWhen(x); }} />
            <Button size="lg" disabled={!who || !when} onClick={() => (who !== WHO[1] ? t.miss("Горничные подскажут, когда уберут номер. Разрешает поздний выезд менеджер смены.") : when !== WHEN[0] ? t.miss("Гостю нужно планировать дорогу. Ответ дают в тот же день.") : t.next())}>Поставить задачу</Button>
          </>
        )}
        {t.at === 4 && (
          <div role="group" aria-label="Ответ гостю" className="flex flex-col gap-2">
            {[
              ["«Всё готово: ждём вас 12-го, выезд в 16:00»", "Поздний выезд ещё не разрешили. Если откажут, обещание придётся забирать."],
              ["«Даты поменяли, осталось доплатить 70 000 ₸. Про 16:00 отвечу сегодня до полудня»", ""],
              ["«Перезвоните ближе к дате, тогда и решим»", "Даты уже можно подтвердить. А про выезд отвечаем мы, а не гость звонит нам."],
            ].map(([x, why]) => <button key={x} type="button" className={cx(row, "text-[16px] leading-snug font-semibold")} onClick={() => (why ? t.miss(why) : t.finish("Две просьбы, два ответа. Обещано только то, что уже решено."))}>{x}</button>)}
          </div>
        )}
        {t.at >= 5 && <Done lines={["Номер 304, 12–14 декабря", "Осталось доплатить 70 000 ₸", "Поздний выезд: менеджер ответит до 12:00"]} />}
      </Shell>
    </>
  );
}

// ── Заезд ───────────────────────────────────────────────────────────────────

const DEPOSIT = 20000;
const ROOMS: { n: number; note: string; state: "free" | "clean" | "busy"; why?: string }[] = [
  { n: 505, note: "у лифта", state: "free", why: "505 у самого лифта, а гостья просила тишины." },
  { n: 510, note: "в уборке", state: "clean", why: "Номер ещё убирают. Ключ дают только от готового." },
  { n: 511, note: "занят", state: "busy", why: "В 511 живёт гость. Проверяй цвет плитки до выбора." },
  { n: 512, note: "конец коридора", state: "free" },
  { n: 214, note: "у парковки", state: "free", why: "Второй этаж, а гостья просила повыше." },
  { n: 216, note: "занят", state: "busy", why: "Этот номер занят. Ищи свободный." },
];
function In({ s, done, onAnswer }: Props) {
  const t = useTask(done, onAnswer);
  const [mail, setMail] = useState(false);
  const [dep, setDep] = useState(0);
  const [writing, setWriting] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const hints = [
    "В паспорте написано «Ким Алина». Открой её бронь.",
    "В брони нет почты, а на неё придёт чек. Спроси у гостьи.",
    `Депозит в этом отеле — ${money(DEPOSIT)}. Выставь сумму и заблокируй её на карте.`,
    "Гостья просит этаж повыше и чтобы было тихо. Выбери готовый номер.",
    "Номер 512. Запиши ключ и вложи его в конверт.",
    "Ключ у гостьи. Осталось поменять статус брони.",
    "Готово! Гостья уже идёт к лифту.",
  ];
  return (
    <>
      <div className="flex flex-col gap-2"><Title>{s.title}</Title><p className="text-[16.5px] leading-snug text-ink-muted">{s.text}</p></div>
      {t.at === 1 && mail && <Guest text="Конечно: a.kim@example.com" />}
      {t.at === 3 && <Guest text="Можно повыше и потише? Я сплю очень чутко." />}
      <Shell title="Заезды сегодня" clock={s.time} at={t.at} of={6} hint={hints[t.at]} oops={t.oops} shake={t.shake}>
        {t.at === 0 && [["Ким Аслан", "3 ночи, двое гостей"], ["Ким Алина", "2 ночи, один гость"], ["Серик Дамир", "1 ночь, один гость"]].map(([n, x]) => (
          <button key={n} type="button" className={row} onClick={() => (n === "Ким Алина" ? t.next() : t.miss(n === "Ким Аслан" ? "Фамилия та же, имя другое. Однофамильцев проверяй по документу." : "Сверь бронь с паспортом: там Ким Алина."))}>
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{n}</span><span className="block text-[13.5px] text-ink-muted">{x}</span></span>
          </button>
        ))}
        {t.at === 1 && (
          <>
            <dl className="flex flex-col gap-2">
              <Line k="Гость" v="Ким Алина" />
              <Line k="Выезд" v="послезавтра, до 12:00" />
              <Line k="Телефон" v="указан" />
              <Line k="Почта" v={mail ? "a.kim@example.com" : "нет"} fresh={mail} />
            </dl>
            {mail ? <Button size="lg" onClick={t.next}>Данные верны</Button> : <Button size="lg" onClick={() => { setMail(true); t.clear(); }}>Спросить почту</Button>}
          </>
        )}
        {t.at === 2 && (
          <>
            <div className="flex items-center justify-between gap-3">
              <button type="button" aria-label="Меньше" disabled={!dep} onClick={() => setDep(dep - 5000)} className="grid size-14 place-items-center rounded-full bg-surface-muted hover:bg-line disabled:opacity-40"><Minus className="size-6" /></button>
              <p key={dep} aria-live="polite" className="anim-why font-display text-[34px] font-bold tabular-nums">{money(dep)}</p>
              <button type="button" aria-label="Больше" disabled={dep >= 40000} onClick={() => setDep(dep + 5000)} className="grid size-14 place-items-center rounded-full bg-surface-muted hover:bg-line disabled:opacity-40"><Plus className="size-6" /></button>
            </div>
            <Button size="lg" disabled={!dep} onClick={() => (dep === DEPOSIT ? t.next() : t.miss(`Нужно ровно ${money(DEPOSIT)}: ${dep > DEPOSIT ? "лишнее гость заметит в банке сразу" : "меньше не покроет возможный ущерб"}.`))}>Заблокировать на карте</Button>
          </>
        )}
        {t.at === 3 && (
          <>
            <div role="group" aria-label="Карта номеров" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ROOMS.map((r) => (
                <button key={r.n} type="button" onClick={() => (r.n === 512 ? t.next() : t.miss(r.why!))} className={cx("min-h-[78px] rounded-[18px] px-4 py-3 text-left transition-transform active:scale-[0.97]", r.state === "free" ? "bg-accent-soft hover:bg-accent hover:text-accent-ink" : r.state === "clean" ? "border-2 border-dashed border-line-strong" : "bg-surface-muted text-ink-subtle")}>
                  <span className="block font-display text-[22px] leading-none font-bold tabular-nums">{r.n}</span>
                  <span className="mt-1.5 block text-[13.5px]">{r.note}</span>
                </button>
              ))}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-3 rounded-full bg-accent" />готов</span>
              <span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-3 rounded-full border-2 border-dashed border-ink-subtle" />убирают</span>
              <span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-3 rounded-full bg-line-strong" />занят</span>
            </p>
          </>
        )}
        {t.at === 4 && (
          <>
            <div className="flex justify-center py-2" aria-hidden>
              <span className={cx("relative grid h-[104px] w-[164px] place-items-center rounded-[16px] bg-brand-900 text-on-brand transition-transform duration-700", writing && "-translate-y-2 rotate-[-4deg]")}>
                <Key className="size-9" />
                {writing && <span className="anim-fill absolute bottom-0 left-0 h-1.5 rounded-full bg-accent" />}
              </span>
            </div>
            <Button size="lg" icon={Key} disabled={writing} onClick={() => { setWriting(true); timer.current = window.setTimeout(t.next, 1100); }}>{writing ? "Записываю ключ…" : "Записать ключ"}</Button>
          </>
        )}
        {t.at === 5 && <Status from="Ожидается" right="Проживает" onRight={() => t.finish("Документ, контакты, депозит, номер, ключ, статус. В таком порядке ничего не потеряется.")} onMiss={() => t.miss("Гостья только приехала: нужен статус «Проживает».")} />}
        {t.at >= 6 && <Done lines={["Ким Алина проживает в 512", "Ключ активен до послезавтра, 12:00", "Чек придёт на почту"]} />}
      </Shell>
    </>
  );
}

const Done = ({ lines }: { lines: string[] }) => (
  <ul className="flex flex-col gap-2.5">
    {lines.map((x, i) => (
      <li key={x} className="anim-rise flex items-center gap-3 text-[16px] font-semibold" style={{ animationDelay: `${i * 140}ms` }}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Check className="size-4" weight="bold" aria-hidden /></span>{x}
      </li>
    ))}
  </ul>
);

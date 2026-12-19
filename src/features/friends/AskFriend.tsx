import { useState } from "react";
import { Link } from "react-router";
import type { DailyCase } from "@/data/cases";
import { peerById } from "@/data/peers";
import { peerChoice } from "@/engine/friends";
import { optionOrder } from "@/engine/today";
import { cx } from "@/ui/primitives";
import { Users } from "@/ui/icons";
import { Avatar } from "./FriendsPage";
import { useSocial } from "./socialStore";

/**
 * «А ты бы что ответил(а)?» with a friend, after one's own answer: send the case, then compare.
 * A friend's choice is shown only next to one's own answer, never before it.
 */
export function AskFriend({ c, mine }: { c: DailyCase; mine: number }) {
  const so = useSocial();
  const [open, setOpen] = useState(false);
  const friends = so.friends.map((id) => peerById[id]).filter(Boolean);
  const asked = friends.filter((f) => so.asked.includes(`${c.id}:${f.id}`));
  const order = optionOrder(c);
  const num = (i: number) => order.indexOf(i) + 1;

  if (!friends.length)
    return (
      <Link to="/friends" className="inline-flex h-11 items-center gap-2 rounded-full bg-surface-muted px-4 text-[14.5px] font-semibold hover:bg-line">
        <Users className="size-4" aria-hidden /> Позвать друга решать вместе
      </Link>
    );
  return (
    <div className="flex flex-col gap-3">
      {asked.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Ответы друзей">
          {asked.map((f) => {
            const ch = peerChoice(f, c.id, c.options.length, c.best);
            const same = ch === mine;
            return (
              <li key={f.id} className="anim-why flex items-center gap-3 rounded-[18px] bg-surface p-3 shadow-card">
                <Avatar name={f.name} size={36} />
                <span className="min-w-0 flex-1 text-[14.5px]">
                  <span className="font-semibold">{f.name.split(" ")[0]}</span> выбрал(а) вариант {num(ch)}
                  {ch === c.best ? " — лучший" : ""}. {same ? "Как и ты." : `Ты — вариант ${num(mine)}.`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {open ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Кому отправить кейс">
          {friends.map((f) => {
            const done = so.asked.includes(`${c.id}:${f.id}`);
            return (
              <button
                key={f.id}
                type="button"
                disabled={done}
                onClick={() => so.ask(`${c.id}:${f.id}`)}
                className={cx("inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold", done ? "bg-surface-muted text-ink-subtle" : "bg-brand-900 text-on-brand")}
              >
                {done ? "Ответ получен: " : "Спросить "}
                {f.name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 w-fit items-center gap-2 rounded-full bg-surface-muted px-4 text-[14.5px] font-semibold hover:bg-line">
          <Users className="size-4" aria-hidden /> Спросить друга
        </button>
      )}
    </div>
  );
}

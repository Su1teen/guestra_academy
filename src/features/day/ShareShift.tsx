import { useState } from "react";
import { usePath } from "@/features/path/pathStore";
import { LiveHotel } from "@/features/progress/Hotel";
import { shareHotel } from "@/features/progress/shareCard";
import { useSnapshot } from "@/features/progress/progressData";
import { Check, Copy, Share2 } from "@/ui/icons";
import { Button } from "@/ui/primitives";

/** Награда за смену: окно в своём отеле и вызов другу. */
export function ShareShift({ first, tasks }: { first: number; tasks: number }) {
  const name = usePath((s) => s.account?.name ?? "Гость");
  const { deeds } = useSnapshot();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const share = async () => {
    setBusy(true);
    try {
      await shareHotel({ deeds, name, title: "Моя первая смена в отеле", line: `Фронт-офис: ${first} из ${tasks} заданий с первого раза`, ask: "А ты справишься?" });
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    await navigator.clipboard?.writeText(`Один день во фронт-офисе отеля. У меня ${first} из ${tasks} с первого раза, а ты справишься? ${location.origin}/day/fo`).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section aria-labelledby="hotel-t" className="overflow-hidden rounded-[28px] bg-[#131a33] text-white">
      <LiveHotel deeds={deeds} name={name} className="mx-auto block h-auto w-full max-w-[420px]" />
      <div className="bg-[#0d1226] p-5 sm:p-6">
        <h2 id="hotel-t" className="font-display text-[24px] leading-tight font-bold tracking-tight">В твоём отеле зажглось окно</h2>
        <p className="mt-1.5 text-[16px] leading-snug text-white/75">Каждое настоящее дело — ещё одно. Пять окон — новый этаж.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="lg" variant="secondary" icon={Share2} disabled={busy} onClick={share} className="!bg-white !text-black">{busy ? "Рисую…" : "Картинка в сторис"}</Button>
          <button type="button" onClick={copy} className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-white hover:bg-white/10">{copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}{copied ? "Скопировано" : "Вызов другу"}</button>
        </div>
      </div>
    </section>
  );
}

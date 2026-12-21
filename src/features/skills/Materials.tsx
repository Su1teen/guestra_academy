import { useRef, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Link } from "react-router";
import { Button } from "@/ui/primitives";
import { FileText, Trash2 } from "@/ui/icons";
import { newId } from "../guide/guideStore";

interface Material { id: string; name: string; size: number; kind: string; added: string; }
interface MaterialState { items: Material[]; add: (item: Material) => void; remove: (id: string) => void; }
const useMaterials = create<MaterialState>()(persist((set) => ({
  items: [],
  add: (item) => set((s) => ({ items: [item, ...s.items] })),
  remove: (id) => set((s) => ({ items: s.items.filter((item) => item.id !== id) })),
}), { name: "guestra-materials", version: 1 }));

/** Private inventory only; no bytes or extracted content are collected in V0. */
export function Materials() {
  const items = useMaterials((s) => s.items);
  const add = useMaterials((s) => s.add);
  const remove = useMaterials((s) => s.remove);
  const ref = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState("Резюме");
  const [error, setError] = useState("");
  return <div className="mx-auto max-w-[680px] space-y-4">
    <section className="rounded-[24px] bg-surface p-5 shadow-card">
      <h2 className="font-display text-[19px] font-bold text-ink">Мои документы</h2>
      <p className="mt-2 text-[14px] text-ink-muted">Составь список своих резюме, сертификатов и портфолио. Пока сохраняются только имя, тип и размер файла — содержимое не загружается и не передаётся Coach или работодателям.</p>
      <input ref={ref} type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt" className="sr-only" aria-label="Выбрать файл" onChange={(e) => { const next = e.target.files?.[0]; if (!next) return; if (!/\.(pdf|docx?|png|jpe?g|webp|txt)$/i.test(next.name) || next.size > 20 * 1024 * 1024 || !next.size) { setError("Выбери документ или изображение до 20 МБ."); setFile(null); e.target.value = ""; return; } setError(""); setFile(next); }} />
      {file ? <form className="mt-4 space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (items.some((x) => x.name === file.name && x.size === file.size && x.kind === kind)) { setError("Такой файл уже есть в списке."); return; }
        add({ id: newId("material"), name: file.name, size: file.size, kind, added: new Date().toISOString() }); setFile(null); setError(""); if (ref.current) ref.current.value = "";
      }}>
        <p className="break-all text-[14px] font-semibold text-ink">{file.name}</p>
        <label className="block text-[13px] font-semibold text-ink">Категория <select className="ml-2 rounded-lg border border-line bg-surface p-2 text-ink" value={kind} onChange={(e) => setKind(e.target.value)}>{["Резюме", "Сертификат", "Портфолио", "Другое"].map((k) => <option key={k}>{k}</option>)}</select></label>
        <div className="flex flex-wrap gap-2"><Button type="submit">Добавить в список</Button><Button type="button" variant="secondary" onClick={() => { setFile(null); setError(""); if (ref.current) ref.current.value = ""; }}>Отмена</Button></div>
      </form> : <Button className="mt-4" onClick={() => ref.current?.click()}>Выбрать файл</Button>}
      {error && <p role="alert" className="mt-2 text-[13px] text-danger">{error}</p>}
    </section>
    {items.length > 0 && <ul className="overflow-hidden rounded-[24px] bg-surface shadow-card divide-y divide-line">{items.map((m) => <li key={m.id} className="flex items-center gap-3 p-4"><FileText className="size-5 shrink-0 text-ink-muted" aria-hidden /><div className="min-w-0 flex-1"><p className="break-all text-[14px] font-semibold text-ink">{m.name}</p><p className="text-[12px] text-ink-muted">{m.kind} · {Math.max(1,Math.round(m.size/1024))} КБ · запись о файле</p></div><button type="button" aria-label={"Удалить " + m.name} onClick={() => remove(m.id)} className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-ink-muted hover:text-danger"><Trash2 className="size-4" /></button></li>)}</ul>}
    <div className="grid grid-cols-2 gap-3">
      <Link to="/skills/cv" className="rounded-[20px] bg-surface p-4 text-[14px] font-semibold text-ink shadow-card">Резюме Academy →</Link>
      <Link to="/skills/certificates" className="rounded-[20px] bg-surface p-4 text-[14px] font-semibold text-ink shadow-card">Сертификаты Academy →</Link>
    </div>
  </div>;
}
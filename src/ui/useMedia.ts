import { useEffect, useState } from "react";

export function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const h = () => setOn(mq.matches);
    h();
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [query]);
  return on;
}
/** Две колонки: с этой ширины экраны знакомства, дня и поиска перестраиваются под ПК. */
export const useWide = () => useMedia("(min-width: 1024px)");

// Выполняется в странице: остатки русского, обрезанный текст, переполнение, внутренние ссылки.
export const scan = () => {
  const cyr = /[А-Яа-яЁё]/;
  const left = new Set(), cut = new Set();
  const shown = (e) => e.checkVisibility?.({ opacityProperty: false, visibilityProperty: true }) ?? true;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) {
    const p = n.parentElement;
    if (cyr.test(n.data) && !p.closest('script,style,[lang="ru"]')) left.add(n.data.trim().slice(0, 90));
  }
  for (const e of document.querySelectorAll("[aria-label],[placeholder],[title],[alt]"))
    for (const a of ["aria-label", "placeholder", "title", "alt"]) if (cyr.test(e.getAttribute(a) ?? "") && !e.closest('[lang="ru"]') && !/: Русский$/.test(e.getAttribute(a))) left.add(`@${a} ${e.getAttribute(a).slice(0, 90)}`);
  for (const e of document.querySelectorAll("button,a,p,span,h1,h2,h3,label,dt,dd,li,th,td")) {
    if (!shown(e) || !e.textContent.trim()) continue;
    const s = getComputedStyle(e);
    if (s.overflowX !== "visible" && s.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) cut.add(`… ${e.textContent.trim().slice(0, 70)}`);
    else if ((e.tagName === "BUTTON" || e.tagName === "A") && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 24) cut.add(`↔ ${e.textContent.trim().slice(0, 70)}`);
  }
  for (const e of document.querySelectorAll("body *")) {
    const r = e.getBoundingClientRect();
    if (r.width && r.right > innerWidth + 2 && r.left < innerWidth && e.children.length === 0 && e.textContent.trim() && shown(e)) {
      let clip = false;
      for (let p = e.parentElement; p; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") { clip = true; break; }
      if (!clip) cut.add(`→ ${e.textContent.trim().slice(0, 70)}`);
    }
  }
  return { left: [...left], cut: [...cut], over: document.documentElement.scrollWidth - innerWidth, links: [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href").split("#")[0]) };
};

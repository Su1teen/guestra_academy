"""Пример резюме для показа: вымышленный человек. Собирает DOCX и HTML; HTML печатает в PDF scripts/make-cv.mjs.
Запуск: python -I scripts/make-cv.py docs/samples"""
import sys, html
from docx import Document
from docx.shared import Pt, RGBColor, Cm
out = sys.argv[1]
NAME, WISH = "Дана Серикова", "Администратор ресепшна"
HEAD = [("Дата рождения", "12 марта 2006"), ("Город", "Астана"), ("Телефон", "+7 700 000 01 23"), ("Почта", "dana.serikova@example.com")]
BIO = "Учусь на гостиничном деле и подрабатываю в кофейне. Спокойно держусь, когда у стойки очередь, и люблю, когда гости возвращаются. Ищу первую работу на ресепшне."
EXP = [
    ("Бариста", "Кофейня «Утро»", "Сентябрь 2025 — настоящее время", ["Готовлю и подаю кофе, до 120 заказов за смену", "Принимаю оплату и закрываю кассу", "Решаю жалобы гостей на месте"]),
    ("Практика на ресепшне", "Гостиница «Есиль»", "Июнь 2025 — август 2025", ["Помогала заселять группы до 40 человек", "Проверяла брони и вносила данные гостей в PMS", "Отвечала на звонки на казахском, русском и английском"]),
    ("Волонтёр", "Городской туристический форум", "Май 2025", ["Встречала участников и показывала дорогу к залам"]),
]
EDU = ("Колледж туризма и сервиса, Астана", "Гостиничный бизнес, 3 курс", "2027")
SKILLS = "Общение с гостями, Заселение и выезд, Бронирование, Кофе, Excel и таблицы, Работа с жалобами"
LANGS = "Казахский — родной, Русский — свободно, Английский — B1"

d = Document()
for s in d.sections: s.left_margin = s.right_margin = Cm(2); s.top_margin = s.bottom_margin = Cm(1.6)
d.styles["Normal"].font.name = "Arial"; d.styles["Normal"].font.size = Pt(10.5)
def p(t, size=None, bold=False, style=None, color=None, after=2):
    x = d.add_paragraph(style=style); r = x.add_run(t); r.bold = bold
    if size: r.font.size = Pt(size)
    if color: r.font.color.rgb = RGBColor.from_string(color)
    x.paragraph_format.space_after = Pt(after)
p(NAME, 24, True); p(WISH, 13, color="2B6F96", after=6)
for k, v in HEAD: p(f"{k}: {v}", after=0)
def h(t): p(t, 13, True, after=3); d.paragraphs[-1].paragraph_format.space_before = Pt(10)
h("О себе"); p(BIO)
h("Опыт работы")
for role, co, when, what in EXP:
    p(f"{role} — {co}", bold=True, after=0); p(when, color="666666", after=0)
    for w in what: p(w, style="List Bullet", after=0)
h("Образование"); p(EDU[0], bold=True, after=0); p(f"{EDU[1]}, выпуск {EDU[2]}")
h("Навыки"); p(SKILLS)
h("Языки"); p(LANGS)
d.core_properties.author = NAME; d.core_properties.title = f"Резюме: {NAME}"
d.save(f"{out}/cv-dana-serikova.docx")

e = html.escape
exp = "".join(f'<div class="j"><b>{e(r)} — {e(c)}</b><i>{e(w)}</i><ul>{"".join(f"<li>{e(x)}</li>" for x in xs)}</ul></div>' for r, c, w, xs in EXP)
open(f"{out}/cv-dana-serikova.html", "w", encoding="utf-8").write(f"""<!doctype html><html lang="ru"><meta charset="utf-8"><title>Резюме: {NAME}</title><style>
@page{{size:A4;margin:0}}body{{margin:0;font:10.6pt/1.5 Arial,sans-serif;color:#17191c}}header{{background:#17191c;color:#fff;padding:15mm 18mm 11mm}}
h1{{font-size:31pt;line-height:1;margin:0;letter-spacing:-.02em}}header p{{margin:2.5mm 0 6mm;font-size:14pt;color:#8fd6ff}}header dl{{display:grid;grid-template-columns:auto 1fr;gap:1mm 6mm;margin:0;width:max-content}}dt{{color:#b9c0c7}}dd{{margin:0}}
main{{padding:8mm 18mm}}h2{{font-size:14pt;margin:6mm 0 2mm}}h2:first-child{{margin-top:0}}p{{margin:0}}.j{{margin-bottom:3.5mm}}.j i{{display:block;font-style:normal;color:#5d646c}}ul{{margin:1mm 0 0;padding-left:5mm}}</style>
<header><h1>{NAME}</h1><p>{WISH}</p><dl>{"".join(f"<dt>{e(k)}:</dt><dd>{e(v)}</dd>" for k, v in HEAD)}</dl></header>
<main><h2>О себе</h2><p>{e(BIO)}</p><h2>Опыт работы</h2>{exp}<h2>Образование</h2><b>{e(EDU[0])}</b><p>{e(EDU[1])}, выпуск {EDU[2]}</p><h2>Навыки</h2><p>{e(SKILLS)}</p><h2>Языки</h2><p>{e(LANGS)}</p></main></html>""")

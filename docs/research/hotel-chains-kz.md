# Сетевые отели Казахстана — исследование для онбординга

Дата сбора: 15.12.2026. Цель — расширить онбординг (сейчас только Rixos, фаза 9) до карты «кто в какой сети» по Казахстану: группа → бренд → отель → город.

**Уровень достоверности** в таблицах:
- ✅ — официальный сайт сети (Accor, Hilton загружены напрямую) или пресс-релиз сети;
- ☑️ — несколько независимых источников (Tripadvisor, Booking, отраслевые СМИ), официальный сайт не отдал страницу роботу;
- ⚠️ — один источник или противоречия, перед публикацией в UI проверить.

Сайты marriott.com, ihg.com, radissonhotels.com и rixos.com на автоматические запросы отвечают 403, поэтому по этим сетям — ☑️. Перед выкладкой в продукт стоит один раз открыть их страницы «Kazakhstan» вручную.

---

## 1. Структура: группы и бренды

### Marriott International (США) — крупнейший «люкс» в стране
| Бренд | Сегмент | Отели в КЗ | Город | Статус |
|---|---|---|---|---|
| The Ritz-Carlton | люкс | The Ritz-Carlton, Almaty (Esentai Tower) | Алматы | ☑️ работает |
| The Ritz-Carlton | люкс | The Ritz-Carlton, Astana (Talan Towers, владелец Verny Capital, 2017) | Астана | ☑️ работает |
| St. Regis | люкс | The St. Regis Astana (пр. Кабанбай батыра, 1) — дебют бренда в КЗ | Астана | ☑️ работает |
| Marriott Hotels | премиум | Astana Marriott Hotel, 271 номер, у Байтерека, открыт 08.2014 — 5-й отель Marriott в КЗ | Астана | ☑️ работает |
| Sheraton | премиум | Sheraton Astana Hotel | Астана | ☑️ работает |
| Renaissance | премиум | Renaissance Atyrau Hotel, 202 номера, ул. Сатпаева 15Б — один из двух первых отелей Marriott в КЗ (2005) | Атырау | ☑️ работает |
| Renaissance | премиум | Renaissance Aktau Hotel, 120 номеров — второй из первых двух | Актау | ⚠️ упоминается в гиде Marriott, текущий статус проверить |
| Marriott Executive Apartments | апартаменты | Marriott Executive Apartments Atyrau | Атырау | ⚠️ только агрегаторы |
| JW Marriott | люкс | JW Marriott Almaty | Алматы | 🔜 в планах (акимат Алматы) |
| Courtyard by Marriott | средний+ | Courtyard by Marriott Kostanay, 142 номера | Костанай | 🔜 план 2027, сроки сдвигаются |
| Marriott (бренд не уточнён) | — | отель с казино | Конаев | 🔜 до конца 2027, 28–33 млрд ₸ |

Не нашли в КЗ: Courtyard (действующий), Aloft, Four Points, W, Westin, Moxy.

### Accor (Франция) и Ennismore (СП Accor) — самая широкая линейка
Rixos с 2021 года — в Ennismore, совместном предприятии Accor; бронирование и лояльность — через ALL Accor.

| Бренд | Сегмент | Отели в КЗ | Город | Статус |
|---|---|---|---|---|
| Rixos | люкс / all inclusive | Rixos President Astana | Астана | ✅ |
| Rixos | люкс | Rixos Almaty | Алматы | ✅ |
| Rixos | курорт | Rixos Borovoe | Бурабай (Щучинск) | ✅ |
| Rixos | курорт | Rixos Water World Aktau | Актау | ✅ |
| Rixos | люкс | Rixos Khadisha Shymkent | Шымкент | ☑️ (нет в списке all.accor.com, но есть на rixos.com по выдаче поиска и в наших данных фазы 9) |
| Rixos | — | Rixos Kyzylorda | Кызылорда | 🔜 упомянут в госсписке проектов, ⚠️ |
| Swissôtel | люкс / велнес | Swissôtel Wellness Resort Alatau Almaty | Алматы (предгорья) | ✅ |
| Novotel | средний+ | Novotel Almaty City Center | Алматы | ✅ |
| Novotel Living | апарт-отель | Novotel Living Almaty Jetisu | Алматы | ✅ |
| Novotel | — | Novotel Pavlodar; Novotel Kostanay | Павлодар, Костанай | 🔜 ⚠️ упомянуты в региональных новостях |
| Mercure | средний | Mercure Almaty City Center | Алматы | ✅ |
| ibis | эконом | ibis Almaty Jetisu | Алматы | ✅ |
| ibis | эконом | ibis Almaty East | Алматы | ✅ открытие декабрь 2026 |
| ibis | эконом | ibis Astana | Астана | ✅ |
| ibis | эконом | ibis Aktobe | Актобе | ✅ |

Не нашли: Pullman, Sofitel, Fairmont, Mövenpick, Mercure в Астане.

### Hilton (США) — быстрый рост, в т.ч. Туркестан
Официальная страница hilton.com: «Showing 8 hotels» — список полный ✅.

| Бренд | Сегмент | Отель | Город | Статус |
|---|---|---|---|---|
| Hilton | премиум | Hilton Astana (район EXPO) | Астана | ✅ |
| Hilton Garden Inn | средний+ | Hilton Garden Inn Astana | Астана | ✅ |
| Hampton by Hilton | средний | Hampton by Hilton Astana Triumphal Arch | Астана | ✅ |
| DoubleTree by Hilton | премиум | DoubleTree by Hilton Almaty | Алматы | ✅ |
| DoubleTree by Hilton | премиум | DoubleTree by Hilton Shymkent | Шымкент | ✅ |
| Hampton by Hilton | средний | Hampton by Hilton Turkistan | Туркестан | ✅ |
| Hilton Garden Inn | средний+ | Hilton Garden Inn Almaty Al-Farabi | Алматы | ✅ 🔜 брони с 01.02.2027 |
| Hilton | премиум | Hilton Almaty Park | Алматы | ✅ 🔜 ноябрь 2027 |
| Hilton | — | новый Hilton Шымкент (17,5 млрд ₸); Hilton в Конаеве и Алатау | Шымкент, Конаев, Алатау | 🔜 госсписок до 2027 |

### IHG (Великобритания)
| Бренд | Сегмент | Отель | Город | Статус |
|---|---|---|---|---|
| InterContinental | люкс | InterContinental Almaty (ул. Желтоксан, 181; бывш. «Анкара») | Алматы | ☑️ |
| Holiday Inn | средний+ | Holiday Inn Almaty (Тимирязева, 2Д) | Алматы | ☑️ |
| Holiday Inn | средний+ | Holiday Inn Aktau (4-й мкр, 73) | Актау | ☑️ (страница ihg.com в выдаче) |
| Holiday Inn | средний+ | Holiday Inn Aktau – Seaside (15-й мкр) | Актау | ☑️ |
| Holiday Inn Express | средний | Holiday Inn Express Astana – Turan (пр. Туран, 44) | Астана | ☑️ |
| Holiday Inn Express | средний | Holiday Inn Express Almaty | Алматы | ⚠️ |
| Holiday Inn | — | Holiday Inn Kostanay | Костанай | 🔜 ⚠️ |

Не нашли: Crowne Plaza, Hotel Indigo, Holiday Inn Atyrau (раньше был — сейчас в выдаче нет).

### Radisson Hotel Group (Бельгия/Китай)
| Бренд | Отель | Город | Статус |
|---|---|---|---|
| Radisson | Radisson Hotel, Astana (ул. Сарыарка, 2006 / ремонт 2018) | Астана | ☑️ |
| Park Inn by Radisson | Park Inn by Radisson Astana | Астана | ☑️ |
| Radisson Individuals | Sadu Hotel | Алматы | ☑️ открыт 2025 |
| Radisson Blu | Radisson Blu Hotel, Almaty Airport, 171 номер | Алматы | ☑️ открыт 04.2026, франшиза NS7 |
| Radisson | Radisson Hotel & Residences Almaty | Алматы | 🔜 |

### Wyndham Hotels & Resorts (США)
| Бренд | Отель | Город | Статус |
|---|---|---|---|
| Wyndham Garden | Wyndham Garden Astana (район EXPO, у аэропорта) | Астана | ☑️ |
| Ramada by Wyndham | Ramada by Wyndham Astana | Астана | ☑️ |
| Ramada by Wyndham | Ramada by Wyndham Almaty (Байтурсынова, 27/1) | Алматы | ☑️ |
| Ramada by Wyndham | Ramada by Wyndham Shymkent, 86 номеров | Шымкент | ☑️ |
| Ramada by Wyndham | Ramada by Wyndham Turkistan | Туркестан | ⚠️ |
| Wyndham Garden | Wyndham Garden Burabay | Бурабай | ⚠️ |

### Прочие международные
| Группа | Бренд / отель | Город | Статус |
|---|---|---|---|
| Best Western | Best Western Plus Atakent Park Hotel (~200 номеров, у выставочного центра «Атакент») | Алматы | ✅ bestwestern.com |
| Best Western | Best Western Plus Astana; Best Western Plus Oskemen | Астана, Усть-Каменогорск | ⚠️ |
| Louvre Hotels | Royal Tulip Almaty (Медеу) | Алматы | ☑️ |
| Hyatt | Hyatt Regency Almaty работал 1995–2011, сейчас Rahat Palace; возврат Hyatt (2018) не состоялся; новый Hyatt — в переговорах с акиматом | Алматы | ⚠️ Hyatt сейчас нет |
| Shangri-La | «в проработке» у акимата | Алматы | 🔜 ⚠️ |
| Kempinski | не найдено | — | — |

### Казахстанские сети и независимые «флагманы»
| Сеть / отель | Города | Комментарий |
|---|---|---|
| KAZZHOL Hotel Chain | Алматы (Гоголя, 127/1; Kazzhol Seven на Толе би), Астана (Балкантау, 213) | своя сеть, средний сегмент ☑️ |
| The Dostyk Hotel | Алматы (пр. Достык, 52/2) | 5*, независимый |
| Dostyk Business Hotel | Актау | не связан с алматинским ⚠️ |
| Rahat Palace | Алматы | бывший Hyatt Regency, на реконструкции до конца 2026 ⚠️ |
| Гостиница «Казахстан» | Алматы | исторический символ города |

---

## 2. По городам

### Алматы — больше всего брендов
- **Люкс:** The Ritz-Carlton Almaty (Marriott), InterContinental Almaty (IHG), Rixos Almaty (Accor/Ennismore), Swissôtel Wellness Resort Alatau (Accor), Royal Tulip (Louvre), The Dostyk (незав.)
- **Премиум / средний+:** DoubleTree by Hilton Almaty, Novotel City Center, Novotel Living Jetisu, Holiday Inn Almaty, Radisson Blu Almaty Airport, Sadu Hotel (Radisson Individuals), Ramada by Wyndham Almaty, Best Western Plus Atakent Park
- **Средний / эконом:** Mercure City Center, ibis Jetisu, ibis Almaty East (12.2026), Holiday Inn Express ⚠️, Kazzhol
- **Скоро:** Hilton Garden Inn Al-Farabi (02.2027), Hilton Almaty Park (11.2027), JW Marriott, Radisson Hotel & Residences; в переговорах Hyatt, Shangri-La

### Астана — «столичный люкс» и деловые отели
- **Люкс:** The Ritz-Carlton Astana, The St. Regis Astana (обе Marriott), Rixos President Astana (Accor/Ennismore — первый 5* страны, 2005)
- **Премиум:** Astana Marriott, Sheraton Astana (Marriott), Hilton Astana, Radisson Hotel Astana
- **Средний:** Hilton Garden Inn, Hampton by Hilton Triumphal Arch, Wyndham Garden, Ramada by Wyndham, Park Inn by Radisson, Holiday Inn Express Turan, Best Western Plus ⚠️, Kazzhol
- **Эконом:** ibis Astana

### Шымкент
Rixos Khadisha Shymkent, DoubleTree by Hilton, Ramada by Wyndham; скоро — новый Hilton.

### Туркестан
Hampton by Hilton Turkistan, Ramada by Wyndham ⚠️.

### Актау (Каспий)
Rixos Water World Aktau, Holiday Inn Aktau, Holiday Inn Aktau – Seaside, Renaissance Aktau ⚠️, Dostyk Business Hotel.

### Атырау (нефтегаз, деловой спрос)
Renaissance Atyrau, Marriott Executive Apartments ⚠️.

### Бурабай (Боровое)
Rixos Borovoe, Wyndham Garden Burabay ⚠️.

### Актобе
ibis Aktobe.

### Усть-Каменогорск
Best Western Plus Oskemen ⚠️.

### Скоро в регионах
Костанай — Courtyard by Marriott, Novotel, Holiday Inn; Павлодар — Novotel; Кызылорда — Rixos; Конаев — Marriott и Hilton с казино; Алатау — Marriott и Hilton. Правительство говорит о 24–25 международных отелях в 11 регионах к концу 2027 — сроки в источниках расходятся.

---

## 3. Сводка по группам (действующие, без «скоро»)
| Группа | Отелей (≈) | Города |
|---|---|---|
| Accor + Ennismore | 13 | Алматы, Астана, Шымкент, Актау, Бурабай, Актобе |
| Marriott | 7–8 | Алматы, Астана, Атырау, Актау |
| Hilton | 6 | Астана, Алматы, Шымкент, Туркестан |
| IHG | 5–6 | Алматы, Астана, Актау |
| Wyndham | 4–6 | Астана, Алматы, Шымкент, Туркестан, Бурабай |
| Radisson | 4 | Астана, Алматы |
| Best Western, Louvre | 1–3 | Алматы, Астана, Усть-Каменогорск |

Числа приблизительные: ⚠️-позиции включены в верхнюю границу.

---

## 4. Как использовать в онбординге (предложение, не реализовано)
1. Новая глава «Отели Казахстана» после «Rixos в Казахстане»: переключатель «По сетям / По городам».
2. «По сетям» — группа → бренды с сегментом (люкс / премиум / средний / эконом) → отели. Rixos подсвечен как «твоя сеть» и показан внутри Accor/Ennismore — это и есть ответ на «кто в какой сетке».
3. «По городам» — чипы Алматы, Астана, Шымкент, Туркестан, Актау, Атырау, Бурабай, Актобе…; внутри — отели по сегментам с меткой группы.
4. «Скоро» — отдельной меткой с датой, без выдуманных сроков; где дата спорная — «срок уточняется».
5. Coach: тема «сети и бренды» («в какой сети Sheraton?», «какие отели Hilton в Астане?»).
6. В данные класть только ✅/☑️; ⚠️ — после ручной проверки на сайтах сетей.

## 5. Что проверить вручную перед выкладкой
- marriott.com/destinations/kazakhstan — Renaissance Aktau, Marriott Executive Apartments Atyrau, нет ли новых Courtyard/Four Points.
- ihg.com/kazakhstan — Holiday Inn Express Almaty, Holiday Inn Atyrau.
- radissonhotels.com — полный список (Park Inn в регионах?).
- wyndhamhotels.com — Ramada Turkistan, Wyndham Garden Burabay.
- rixos.com — Rixos Khadisha Shymkent (почему его нет на all.accor.com), Rixos Kyzylorda.
- bestwestern.com — Astana и Oskemen.

## 6. Источники
- Accor, Казахстан: https://all.accor.com/a/en/destination/country/hotels-kazakhstan-pkz.html
- Hilton, Казахстан: https://www.hilton.com/en/locations/kazakhstan/
- Marriott, Казахстан: https://www.marriott.com/en-us/destinations/kazakhstan.mi
- Marriott Hotels Debuts in Astana (2014): https://www.hospitalitynet.org/news/4066460/marriott-hotels-debuts-in-astana-kazakhstan
- Marriott — первые два отеля в КЗ (Атырау, Актау): https://hospitalitynet.org/news/4020797.html
- The Ritz-Carlton, Astana opens: https://www.hospitalitynet.org/announcement/41000259/the-ritz-carlton-astana.html
- Renaissance Atyrau: https://www.marriott.com/hotels/travel/guwbr-renaissance-atyrau-hotel
- The St. Regis Astana: https://www.marriott.com/en-us/hotels/tsexr-the-st-regis-astana/overview/
- IHG, Казахстан: https://www.ihg.com/kazakhstan ; InterContinental Almaty: https://www.ihg.com/intercontinental/hotels/us/en/almaty/alaha/hoteldetail ; Holiday Inn Aktau: https://www.ihg.com/holidayinn/hotels/us/en/aktau/scohi/hoteldetail
- IHG signs Holiday Inn Express Astana (2016): https://www.ihgplc.com/en/news-and-media/news-releases/2016/ihg-expands-in-kazakhstan-with-the-signing-of-holiday-inn-express-astana
- Radisson Blu Almaty Airport (2026): https://insights.ehotelier.com/properties/2026/04/17/radisson-blu-lands-at-almaty-airport-with-a-new-flagship-hotel-in-2026/
- Radisson в Казахстане (Tripadvisor): https://www.tripadvisor.com/Hotels-g293943-zfb9232-Kazakhstan-Hotels.html
- Wyndham в Казахстане (Tripadvisor): https://www.tripadvisor.com/Hotels-g293943-zfb9199-Kazakhstan-Hotels.html
- Ramada by Wyndham Shymkent: https://www.tripadvisor.com/Hotel_Review-g665317-d19773596-Reviews-Ramada_by_Wyndham_Shymkent-Shymkent_Turkistan_Region.html
- Best Western Plus Atakent Park: https://www.bestwestern.com/en_US/book/hotels-in-almaty/best-western-plus-atakent-park-hotel/propertyCode.91232.html
- Royal Tulip Almaty: https://royal-tulip-almaty.goldentulip.com/
- Hyatt Regency Almaty, Rahat Palace (2018): https://newsroom.hyatt.com/news-releases?item=123696 ; статус 2026: https://www.kazakhstantourism.org/best-hotels-in-almaty/
- KAZZHOL Hotel Chain: https://kazzhol.com/en/astana/main/
- 25 международных гостиниц к 2027: https://kapital.kz/economic/149057/v-kazahstane-otkroyut-25-mezhdunarodnyh-gostinic.html ; https://tribune.kz/mezhdunarodnye-gostinichnye-seti-otkroyut-v-kazahstane-25-novyh-otelej/
- Hilton, Marriott, Radisson — новые отели в Алматы: https://kazlenta.kz/124554-hilton-marriott-i-radisson-kakie-novye-oteli-planiruyut-otkryt-v-almaty.html ; https://nationalbusiness.kz/news/hilton-marriott-i-hyatt-postroyat-pyatizvyozdochnie-oteli-v-almati/
- Marriott и Hilton в Конаеве: https://kz.kursiv.media/2026-02-27/svan-gostinicy-marriott-i-hilton-v-konaeve-obojdutsya-v-33-mlrd-tenge/
- Courtyard by Marriott Kostanay: https://www.qazprojects.com/copy-of-investmentprojects-2/courtyard-by-marriott-kostanay-hotel ; https://top-news.kz/chto-dast-kostanayu-prihod-mezhdunarodnyh-otelej/

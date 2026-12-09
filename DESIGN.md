# Guestra Academy — Design System

Primary reference: Opus Training for interaction and visual restraint; Typsy for content discovery; Hosco for ecosystem only. Proposed tokens below must be reconciled with existing Guestra brand before production. PRD §§32–36 remain authoritative.


### 34.1. Visual direction

Тон: современный сервисный бизнес, профессиональная спокойная среда, не школьная LMS, не маркетинговый luxury hotel website. Opus задаёт визуальную дисциплину и action hierarchy. Фотографии из текущего asset pack отражают профессию и рабочую обстановку, используются как редакционные обложки. AI-анимации — формат уроков, не общий стиль приложения. Не генерировать замену двум ожидаемым роликам.

Предлагаемая палитра (согласовать с брендбуком CRM/PMS перед production):

| Token | Значение | Использование |
|---|---|---|
| `brand-900` | `#173F37` | Основной CTA, заголовки маркетинга |
| `brand-600` | `#347B69` | Выделение, активная навигация, progress |
| `surface-muted` | `#E9EEEA` | Вторичные поверхности, hover |
| `canvas` | `#F6F4EF` | Тёплый editorial фон; рабочие таблицы на белом |
| `surface` | `#FFFFFF` | Рабочая поверхность |
| `text-primary` | `#202522` | Основной текст |
| `text-muted` | `#59645E` | Вторичный текст при достаточном контрасте |
| `sidebar` | `#20392F` | Desktop sidebar |
| `border` | `#D9DFDA` | Разделители и границы |
| `accent-brass` | `#B49A70` | Редкий декоративный акцент, не текст/статус по умолчанию |
| `success / warning / danger / info` | semantic tokens | Проверить контраст на всех поверхностях; label+icon, не один цвет |

Шрифт-кандидат — Manrope для заголовков и основного UI (при проверенной кириллице/казахских символах); допустим Inter или системный fallback, если существующий бренд его требует. Не подбирать новый шрифт на каждой странице. Заголовки 24–32 px desktop, 22–28 px mobile; section 18–20; основной текст 14–16 (урок 16–18); captions 12–13, не для критических данных. Табличные числа tabular. Маркетинговый serif допустим только по отдельному решению, не для таблиц и форм. Сетка 4/8 px, базовые интервалы 8/12/16/24/32/48; 10–14 px radius для крупных карточек, 8–10 для inputs, pill только для фильтров/статусов. Тени минимальные, повышенная elevation только у popovers/dialogs. Иконки единообразные, 16/20/24 px, без декоративной иконки над каждым заголовком.

### 34.2. Три уровня плотности

| Поверхность | Плотность | Правила |
|---|---|---|
| Learning / personal | Низкая–средняя | Выразительная обложка, один CTA, небольшое число карточек, whitespace |
| Workplace / QA | Средняя | Строки задач, короткие инструкции, статус и следующее действие; удобно одной рукой |
| Business / Intelligence | Средняя–высокая | Сравнимые таблицы, sticky filters/header при необходимости, drill-down; без маркетинговых hero |

Desktop sidebar ориентир 232–248 px, topbar 56–64 px; content padding 24–32 px. На 1024 px sidebar может сжиматься, на 768 px — drawer; мобильные 390/360 px используют bottom nav, padding 16, touch targets ориентир 44 px. Таблицы на мобильном превращаются в строки или имеют локальный horizontal scroll с доступным заголовком; не растягивать весь viewport. Dialog/drawer не перекрывает критичные действия, учитывает клавиатуру. Не считать размеры обязательными, если они мешают фактической доступности; проверять screenshots.

### 34.3. Anti-AI-slop rules (обязательные для UI)

Не использовать по умолчанию: сине-фиолетовые градиенты, glassmorphism, glowing borders, гигантские заголовки в app shell, bento-grid для каждой страницы, декоративные статистические карточки, иконки в цветных квадратах для каждого пункта, чрезмерный border radius, бесполезные pills, бессмысленные микротексты, одинаковые карточки для всех сущностей, фоновые изображения в аналитике, fake activity feed, fake AI sparkle и фиктивные testimonials. Не превращать всё в одинаковый shadcn dashboard. Не бороться со slop механически: допустима простая карточка или стандартный компонент, если они решают задачу. Обязательны осмысленная иерархия, реальный контент и предсказуемое поведение.

Motion: 120–220 ms для локальной обратной связи, отсутствие blocking animation; prefers-reduced-motion. Адаптивность, keyboard navigation, доступные labels, focus-visible, достаточный контраст (WCAG 2.2 AA как цель), семантические элементы. Не использовать один цвет для состояния; предупреждения короткие, конкретные и объясняют действие. Не скрывать ошибки в toast, если пользователь должен исправить форму.

### 34.4. Shared components и единые states

`AppShell`, `WorkspaceSwitcher`, `PageHeader`, `NextActionCard`, `TaskRow`, `LearningCard`, `FilterBar`, `ProgressIndicator`, `StatusLabel`, `DataTable`, `EmptyState`, `SourceCitation`, `SkillEvidenceRow`, `CredentialCard`, `AssessmentShell`, `ScenarioChat`, `SandboxPanel`, `ReviewQueue`, `AuditFinding`, `ConfirmDialog` — проектные названия, не предписание фреймворка. Сначала использовать существующие UI primitives; при выборе shadcn/Radix использовать как основу поведения, а не готовую эстетику. Design tokens централизованы; компоненты не хранят собственные копии доменных данных. CSS variables и variants вместо хардкода цветов/размеров в каждом экране.

Каждый компонент имеет relevant states: idle/loading, empty, error, disabled с причиной, active, success, pending, long label, keyboard focus. Для карточек и таблиц — тест на длинные русские/казахские названия. Иконки без текста имеют accessible name. Графики сопровождаются легендой, единицей измерения, периодом, числом наблюдений и доступной табличной альтернативой.


(function (global) {
  const {
    AURAS,
    BANNERS,
    CANDIDATES,
    COURSE_LESSON,
    NAME_FONTS,
    STUDENT_PROFILE,
    VACANCIES,
    OrbManager,
  } = global.GuestraGlass;

// Unified geometric 1.8px SVG icon library (zero emoji as UI icons)
const ICONS = {
  profile: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1.4-4 4.1-6 7.5-6s6.1 2 7.5 6"/></svg>',
  match: '<svg class="icon" viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="3.5"/><path d="M9.5 11.5c0-1.2 1-2.2 2.5-1.2 1.5-1 2.5 0 2.5 1.2 0 1.8-2.5 3.4-2.5 3.4s-2.5-1.6-2.5-3.4z"/></svg>',
  discover: '<svg class="icon" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  course: '<svg class="icon" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="3.5"/><path d="M10.2 9.4l4.8 2.6-4.8 2.6V9.4z" fill="currentColor" stroke="none"/></svg>',
  system: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.8"/></svg>',
  sliders: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  eyeOff: '<svg class="icon" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.4 10.4 0 0 1 12 5c5.5 0 9 5.5 9 7a11 11 0 0 1-2.5 3.7M6.3 6.3A10.8 10.8 0 0 0 3 12c0 1.5 3.5 7 9 7 1.4 0 2.7-.3 3.8-.9"/></svg>',
  eye: '<svg class="icon" viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  heart: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 20s-7.2-4.6-7.2-10.2a4.2 4.2 0 0 1 7.2-2.8 4.2 4.2 0 0 1 7.2 2.8C19.2 15.4 12 20 12 20z" fill="currentColor" stroke="none"/></svg>',
  x: '<svg class="icon" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  bookmark: '<svg class="icon" viewBox="0 0 24 24"><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.8L6 20V5.5a1 1 0 0 1 1-1z"/></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24"><path d="M5.5 12.5l4.2 4.2L18.8 7.5"/></svg>',
  play: '<svg class="icon" viewBox="0 0 24 24"><path d="M8.5 6.5l10 5.5-10 5.5v-11z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg class="icon" viewBox="0 0 24 24"><rect x="7" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="6" width="3.5" height="12" rx="1" fill="currentColor" stroke="none"/></svg>',
  volume: '<svg class="icon" viewBox="0 0 24 24"><path d="M11 6L6.5 9.5H3.5v5h3L11 18V6zM15.5 9.2a4.5 4.5 0 0 1 0 5.6M18.2 6.8a8 8 0 0 1 0 10.4"/></svg>',
  volumeOff: '<svg class="icon" viewBox="0 0 24 24"><path d="M11 6L6.5 9.5H3.5v5h3L11 18V6zM16 9.5l5 5M21 9.5l-5 5"/></svg>',
  cc: '<svg class="icon" viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M16.5 10.2a2.2 2.2 0 1 0 0 3.6"/></svg>',
  spark: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 3.5l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2 2-6.5z"/></svg>',
  undo: '<svg class="icon" viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M5 12h9a5 5 0 1 1 0 10h-2"/></svg>',
  compare: '<svg class="icon" viewBox="0 0 24 24"><rect x="4" y="5" width="6.5" height="14" rx="2"/><rect x="13.5" y="5" width="6.5" height="14" rx="2"/></svg>',
};

const NAV_ITEMS = [
  { id: 'profile', label: 'Я', desktopLabel: 'Профиль', icon: 'profile' },
  { id: 'match', label: 'Мэтч', desktopLabel: 'Мэтчинг', icon: 'match' },
  { id: 'discover', label: 'Поиск', desktopLabel: 'Поиск', icon: 'discover' },
  { id: 'course', label: 'Учёба', desktopLabel: 'Курс', icon: 'course' },
  { id: 'system', label: 'Система', desktopLabel: 'Система', icon: 'system', desktopOnly: true },
];

const state = {
  view: 'profile', // profile | match | discover | course | system
  device: 'desktop', // desktop | mobile
  theme: 'light', // light | dark
  auraId: 'barberry',
  bannerId: 'dining-warm',
  nameFontId: 'onest',
  anonymous: true, // Show the Candid-style mask hero immediately!
  customizerOpen: false,

  // Matching state
  matchMode: 'all', // all | internship | part | full
  deckIndex: 0,
  savedIds: new Set(),
  likedIds: new Set(),
  mutualMatch: null,
  revealToEmployer: false,
  sentIcebreaker: null,

  // Discovery state
  discoverRole: 'vacancies', // vacancies | talent
  searchQuery: '',
  activeFilter: 'all',
  selectedVacancyId: VACANCIES[0].id,
  selectedCandidateId: CANDIDATES[0].id,
  compareIds: ['cand-barberry', 'cand-mint'],
  compareOpen: false,
  invitedCandIds: new Set(),

  // Course video state
  chapterId: COURSE_LESSON.chapters[0].id,
  videoPlaying: false,
  videoMuted: false,
  captionsOn: true,
  playbackRate: 1,
  videoTime: 0,
  videoDuration: 58,
  selectedAnswer: null,
  skillFill: 65,
};

const orbs = new OrbManager();

// ==========================================================================
// Theme & Aura Application
// ==========================================================================

function applyAtmosphere() {
  const html = document.documentElement;
  html.setAttribute('data-theme', state.theme);
  html.setAttribute('data-device', state.device);

  const aura = AURAS.find((a) => a.id === state.auraId) || AURAS[0];
  html.style.setProperty('--aura', aura.hex);
  html.style.setProperty('--aura-deep', aura.deep);
  html.style.setProperty('--aura-glow', aura.glow);
  html.style.setProperty('--aura-tint', state.theme === 'dark' ? aura.tintDark : aura.tintLight);

  const font = NAME_FONTS.find((f) => f.id === state.nameFontId) || NAME_FONTS[0];
  html.style.setProperty('--font-name', font.family);
  html.style.setProperty('--name-weight', String(font.weight));
  html.style.setProperty('--name-style', font.style);
  html.style.setProperty('--name-tracking', font.tracking);

  orbs.setDark(state.theme === 'dark');

  // Update top studio controls
  document.querySelectorAll('#device-switcher button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.device === state.device));
  });
  document.querySelectorAll('#theme-switcher button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.theme === state.theme));
  });
  document.querySelectorAll('#aura-switcher button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.aura === state.auraId));
  });
}

function renderTopAuraDots() {
  const container = document.getElementById('aura-switcher');
  container.innerHTML = AURAS.map(
    (a) =>
      `<button type="button" class="aura-dot" data-aura="${a.id}" title="${a.name}" aria-label="Аура ${a.name}" aria-pressed="${a.id === state.auraId}" style="background:${a.hex}"></button>`
  ).join('');
}

function renderNavs() {
  const desktopNav = document.getElementById('desktop-nav');
  desktopNav.innerHTML =
    NAV_ITEMS.map(
      (item) => `
      <button type="button" class="rail-btn" data-nav="${item.id}" aria-current="${state.view === item.id ? 'page' : 'false'}">
        ${ICONS[item.icon]}
        <span>${item.desktopLabel}</span>
      </button>`
    ).join('') +
    `
    <div class="rail-orb-wrap">
      <canvas data-orb data-size="42" data-aura="${state.auraId}" data-variant="obsidian" style="width:42px;height:42px;cursor:pointer" title="Твоя маска · ${currentAlias()}" data-nav="profile"></canvas>
    </div>`;

  const mobileNav = document.getElementById('mobile-nav');
  mobileNav.innerHTML = NAV_ITEMS.filter((i) => !i.desktopOnly)
    .map(
      (item) => `
      <button type="button" class="ios-tab-item" data-nav="${item.id}" aria-current="${state.view === item.id ? 'page' : 'false'}">
        ${ICONS[item.icon]}
        <span>${item.label}</span>
      </button>`
    )
    .join('');

  const fab = document.getElementById('mobile-search-fab');
  fab.style.color = state.view === 'discover' ? 'var(--aura)' : 'var(--ink)';
}

function currentAlias() {
  const aura = AURAS.find((a) => a.id === state.auraId);
  return aura ? aura.name : STUDENT_PROFILE.alias;
}

// ==========================================================================
// VIEW 1: PROFILE & ANONYMOUS MASK («Я»)
// ==========================================================================

function renderProfileView(isMobile) {
  const banner = BANNERS.find((b) => b.id === state.bannerId) || BANNERS[0];
  const bannerStyle =
    banner.type === 'photo'
      ? `background-image:url('${banner.src}');background-position:${banner.pos}`
      : `background:${banner.gradient}`;

  const alias = currentAlias();
  const displayName = state.anonymous ? alias : STUDENT_PROFILE.fullName;
  const subMeta = state.anonymous
    ? `${STUDENT_PROFILE.city} · ${STUDENT_PROFILE.roleGoal}`
    : `${STUDENT_PROFILE.handle} · ${STUDENT_PROFILE.college}`;

  const customizerHtml = `
    <div class="customizer-drawer liquid-glass ${state.customizerOpen ? 'open' : ''}">
      <div class="cust-row">
        <span class="cust-label">Баннер профиля</span>
        <div class="cust-options">
          ${BANNERS.map(
            (b) =>
              `<button type="button" class="cust-pill" data-banner="${b.id}" aria-pressed="${b.id === state.bannerId}">${b.label}</button>`
          ).join('')}
        </div>
      </div>
      <div class="cust-row">
        <span class="cust-label">Шрифт имени</span>
        <div class="cust-options">
          ${NAME_FONTS.map(
            (f) =>
              `<button type="button" class="cust-pill" data-font="${f.id}" aria-pressed="${f.id === state.nameFontId}" style="font-family:${f.family};font-style:${f.style}">${f.label}</button>`
          ).join('')}
        </div>
      </div>
      <div class="cust-row">
        <span class="cust-label">Маска и свечение сферы</span>
        <div class="cust-options">
          ${AURAS.map(
            (a) =>
              `<button type="button" class="cust-pill" data-aura-pick="${a.id}" aria-pressed="${a.id === state.auraId}">
                <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${a.hex};margin-right:6px"></span>${a.name}
              </button>`
          ).join('')}
        </div>
      </div>
    </div>
  `;

  return `
    <div class="profile-grid view-enter">
      <div>
        <article class="identity-card">
          <div class="identity-banner" style="${bannerStyle}">
            <div class="banner-actions">
              <button type="button" class="privacy-lens-toggle media-glass" data-action="toggle-anon">
                <span class="privacy-dot"></span>
                <span>${state.anonymous ? 'Маска включена' : 'Открытый профиль'}</span>
                ${state.anonymous ? ICONS.eyeOff : ICONS.eye}
              </button>
              <button type="button" class="privacy-lens-toggle media-glass" data-action="toggle-customizer">
                ${ICONS.sliders}
                <span>Оформить</span>
              </button>
            </div>
          </div>

          <div class="identity-body">
            <div class="identity-head-row">
              <div class="avatar-orb-frame">
                ${
                  state.anonymous
                    ? `<canvas data-orb data-size="${isMobile ? 88 : 104}" data-aura="${state.auraId}" data-variant="obsidian" style="width:${isMobile ? 88 : 104}px;height:${isMobile ? 88 : 104}px"></canvas>`
                    : `<img class="open-avatar-photo" src="../../public/assets/photos/shift-briefing.webp" alt="Дамир Оспанов" />
                       <span class="mask-badge-mini" title="Маска ${alias}">
                         <canvas data-orb data-size="24" data-aura="${state.auraId}" data-variant="obsidian" style="width:24px;height:24px"></canvas>
                       </span>`
                }
              </div>

              <button type="button" class="btn-primary" data-nav="match">
                Смотреть мэтчи
              </button>
            </div>

            <div class="identity-name-block">
              <h1 class="identity-name">${displayName}</h1>
              <div class="identity-meta-line">
                <span>${subMeta}</span>
                <span class="meta-sep">·</span>
                <span class="tabular">${STUDENT_PROFILE.salary}</span>
              </div>
            </div>

            ${
              state.anonymous
                ? `<div class="anon-notice-bar">
                    <span>Отели видят твои навыки и ответы — имя откроется только после твоего согласия.</span>
                    <button type="button" style="font-weight:700;color:var(--aura);white-space:nowrap" data-action="toggle-anon">Показать открыто</button>
                  </div>`
                : ''
            }

            <div class="chip-row">
              ${STUDENT_PROFILE.verifiedSkills
                .map(
                  (s) => `
                  <span class="soft-chip ${s.status === 'confirmed' ? 'verified' : ''}">
                    ${s.status === 'confirmed' ? '<span class="check-dot"></span>' : ''}
                    <span>${s.name}</span>
                  </span>`
                )
                .join('')}
              ${STUDENT_PROFILE.languages.map((l) => `<span class="soft-chip">${l}</span>`).join('')}
            </div>

            ${customizerHtml}
          </div>
        </article>

        <div class="prompts-stack">
          ${STUDENT_PROFILE.prompts
            .map(
              (p, idx) => `
              <div class="prompt-card ${idx === 0 ? 'span-2' : ''}">
                <span class="prompt-q">${p.question}</span>
                <p class="prompt-a">${p.answer}</p>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <aside class="profile-side">
        <div class="wabi-orb-card">
          <canvas
            data-orb
            data-size="168"
            data-aura="${state.auraId}"
            data-variant="obsidian"
            data-fill="${STUDENT_PROFILE.readiness}"
            data-label="${STUDENT_PROFILE.readiness} %"
            data-sublabel="к смене"
            style="width:168px;height:168px;cursor:grab"
          ></canvas>
          <h3>Сфера готовности</h3>
          <div class="wabi-orb-meta">
            <span class="wabi-dark-pill">${STUDENT_PROFILE.schedule}</span>
            <span class="wabi-dark-pill">${STUDENT_PROFILE.startWhen}</span>
            <span class="wabi-dark-pill">2 навыка подтверждены</span>
          </div>
          <button type="button" class="btn-glass media-glass" style="width:100%;height:44px;margin-top:4px" data-nav="course">
            Докачать «Встречу гостей»
          </button>
        </div>

        <div class="wallet-pass" data-tilt-pass>
          <div class="wallet-pass-top">
            <span>${STUDENT_PROFILE.credential.issuer}</span>
            <span class="wallet-verified-badge">${ICONS.check} Verified</span>
          </div>
          <div class="wallet-pass-title">${STUDENT_PROFILE.credential.title}</div>
          <div style="font-size:13px;color:rgba(255,255,255,0.68)">${STUDENT_PROFILE.credential.verifiedBy}</div>
          <div class="wallet-pass-foot">
            <span class="mono">${STUDENT_PROFILE.credential.id}</span>
            <span class="tabular">${STUDENT_PROFILE.credential.date} · ${STUDENT_PROFILE.credential.score}</span>
          </div>
        </div>
      </aside>
    </div>
  `;
}

// ==========================================================================
// VIEW 2: MATCHING DECK («Для тебя»)
// ==========================================================================

function getFilteredDeck() {
  if (state.matchMode === 'all') return VACANCIES;
  return VACANCIES.filter((v) => v.mode === state.matchMode);
}

function renderMatchView(isMobile) {
  const deck = getFilteredDeck();
  const current = deck[state.deckIndex % deck.length];
  const next = deck[(state.deckIndex + 1) % deck.length];
  const saved = state.savedIds.has(current.id);

  return `
    <div class="view-enter">
      <div class="match-top-controls" style="${isMobile ? '' : 'max-width:1120px;margin:0 auto 18px'}">
        <div class="mode-pills liquid-glass" role="group" aria-label="Формат работы">
          ${[
            ['all', 'Все'],
            ['internship', 'Стажировка'],
            ['part', 'Подработка'],
            ['full', 'Работа'],
          ]
            .map(
              ([id, label]) =>
                `<button type="button" data-match-mode="${id}" aria-pressed="${state.matchMode === id}">${label}</button>`
            )
            .join('')}
        </div>

        ${
          !isMobile
            ? `<div style="display:flex;align-items:center;gap:10px">
                 <span style="font-size:13px;color:var(--ink-secondary)">Твоя маска: <strong style="color:var(--ink)">${currentAlias()}</strong></span>
                 <button type="button" class="btn-glass liquid-glass" data-action="trigger-demo-match">
                   ${ICONS.spark}<span>Показать мэтч</span>
                 </button>
               </div>`
            : ''
        }
      </div>

      <div class="match-layout">
        <div>
          <div class="deck-stage" id="deck-stage">
            ${
              deck.length > 1
                ? `<div class="deck-card behind" aria-hidden="true">
                     <img class="deck-photo" src="${next.photo}" alt="" style="object-position:${next.pos}" />
                     <div class="deck-scrim"></div>
                   </div>`
                : ''
            }

            <article class="deck-card" id="active-deck-card" data-vacancy-id="${current.id}">
              <img class="deck-photo" src="${current.photo}" alt="${current.employer}" style="object-position:${current.pos}" />
              <div class="deck-scrim"></div>

              <div class="deck-top-pills">
                <span class="deck-badge media-glass">${current.modeLabel} · ${current.city}</span>
                <span class="deck-badge media-glass tabular">${current.matchScore}% совпадение</span>
              </div>

              <div class="swipe-stamp like" id="stamp-like">Интересно</div>
              <div class="swipe-stamp pass" id="stamp-pass">Дальше</div>

              <div class="deck-curtain media-glass">
                <div class="deck-venue">
                  <span>${current.employer}</span>
                  <span>${current.startWhen}</span>
                </div>
                <h2 class="deck-role">${current.title}</h2>
                <div class="deck-salary tabular">${current.salary}</div>
                <div class="deck-tags">
                  ${current.tags.map((t) => `<span class="deck-tag">${t}</span>`).join('')}
                </div>
              </div>
            </article>
          </div>

          <div class="deck-actions-bar">
            <button type="button" class="action-orb liquid-glass" data-swipe="left" aria-label="Пропустить">
              ${ICONS.x}
            </button>
            <button type="button" class="action-orb liquid-glass" data-action="save-vacancy" aria-label="Сохранить" style="${saved ? 'color:var(--aura);border-color:var(--aura)' : ''}">
              ${ICONS.bookmark}
            </button>
            <button type="button" class="action-orb match-btn" data-swipe="right" aria-label="Интересно">
              ${ICONS.heart}
            </button>
            <button type="button" class="action-orb liquid-glass" data-action="undo-swipe" aria-label="Вернуть">
              ${ICONS.undo}
            </button>
          </div>
        </div>

        <aside class="venue-context-panel">
          <div class="vibe-quote-card surface-card">
            <h3>${current.vibePrompt.label}</h3>
            <p class="vibe-quote-text">${current.vibePrompt.text}</p>
          </div>

          <div class="venue-facts-grid">
            <div class="fact-tile surface-card">
              <span>График</span>
              <strong>${current.schedule} · ${current.shift}</strong>
            </div>
            <div class="fact-tile surface-card">
              <span>Формат места</span>
              <strong>${current.kind}</strong>
            </div>
            <div class="fact-tile surface-card">
              <span>Команда</span>
              <strong>${current.team}</strong>
            </div>
            <div class="fact-tile surface-card">
              <span>Рост</span>
              <strong>${current.growth}</strong>
            </div>
          </div>

          <div class="surface-card" style="padding:18px 22px;display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <div style="font-size:12px;color:var(--ink-muted)">Твои совпадающие навыки</div>
              <div class="chip-row" style="margin-top:8px">
                ${current.skillsMatch.map((s) => `<span class="soft-chip verified"><span class="check-dot"></span>${s}</span>`).join('')}
              </div>
            </div>
            <canvas data-orb data-size="56" data-aura="${state.auraId}" data-variant="obsidian" style="width:56px;height:56px;flex-shrink:0"></canvas>
          </div>
        </aside>
      </div>
    </div>
  `;
}

function openMutualMatchModal(vacancy) {
  state.mutualMatch = vacancy;
  state.sentIcebreaker = null;
  const overlay = document.getElementById('match-overlay');
  const modal = document.getElementById('match-modal-content');

  const icebreakers = [
    `Привет! Готов выйти на пробную смену в ${vacancy.employer} в ближайшие выходные.`,
    `Подскажете, как проходит адаптация с наставником в первые недели?`,
    `У меня подтверждена коммуникация с гостем — можем созвониться на 10 минут?`,
  ];

  modal.innerHTML = `
    <div class="dual-orbs-fusion">
      <canvas data-orb data-size="108" data-aura="${state.auraId}" data-variant="obsidian" style="width:108px;height:108px"></canvas>
      <canvas data-orb data-size="108" data-aura="indigo" data-variant="crystal" style="width:108px;height:108px"></canvas>
    </div>

    <h2 id="match-title">Это взаимно</h2>
    <p>${vacancy.employer} тоже отметил твою маску «${currentAlias()}». Начни диалог без резюме и формальностей.</p>

    <div class="reveal-switch-row">
      <div>
        <strong style="display:block;font-size:13.5px">Раскрыть имя для ${vacancy.employer}</strong>
        <span style="font-size:12px;color:rgba(255,255,255,0.6)">Другие отели по-прежнему видят только маску</span>
      </div>
      <button type="button" class="glass-switch" id="reveal-toggle" role="switch" aria-checked="${state.revealToEmployer}"></button>
    </div>

    <div class="icebreaker-list">
      ${icebreakers
        .map(
          (text, i) => `
          <button type="button" class="icebreaker-btn" data-icebreaker="${i}">
            ${text}
          </button>`
        )
        .join('')}
    </div>

    <div style="display:flex;gap:10px;width:100%;margin-top:6px">
      <button type="button" class="btn-glass media-glass" style="flex:1;height:46px" data-action="close-match">Позже</button>
      <button type="button" class="btn-aura" style="flex:1.4;height:46px" data-action="close-match">Перейти в чат</button>
    </div>
  `;

  overlay.classList.add('open');
  orbs.scan(modal);

  modal.querySelector('#reveal-toggle').addEventListener('click', (e) => {
    state.revealToEmployer = !state.revealToEmployer;
    e.currentTarget.setAttribute('aria-checked', String(state.revealToEmployer));
  });

  modal.querySelectorAll('[data-icebreaker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modal.querySelectorAll('[data-icebreaker]').forEach((b) => b.classList.remove('sent'));
      btn.classList.add('sent');
      btn.textContent = 'Отправлено · ' + icebreakers[Number(btn.dataset.icebreaker)];
    });
  });

  modal.querySelectorAll('[data-action="close-match"]').forEach((btn) => {
    btn.addEventListener('click', closeMutualMatchModal);
  });
}

function closeMutualMatchModal() {
  state.mutualMatch = null;
  document.getElementById('match-overlay').classList.remove('open');
}

// ==========================================================================
// VIEW 3: DISCOVERY — JOBS & TALENT («Поиск»)
// ==========================================================================

function renderDiscoverView(isMobile) {
  const isJobs = state.discoverRole === 'vacancies';
  const q = state.searchQuery.trim().toLowerCase();

  const filters = isJobs
    ? [
        ['all', 'Все места'],
        ['trains', 'Учат с нуля'],
        ['housing', 'С жильём'],
        ['Астана', 'Астана'],
        ['Алматы', 'Алматы'],
        ['Бурабай', 'Бурабай'],
      ]
    : [
        ['all', 'Все кандидаты'],
        ['anon', 'Анонимные маски'],
        ['Астана', 'Астана'],
        ['Алматы', 'Алматы'],
        ['ready', 'Готовность 85%+'],
      ];

  const filteredJobs = VACANCIES.filter((v) => {
    const matchesQ =
      !q ||
      v.title.toLowerCase().includes(q) ||
      v.employer.toLowerCase().includes(q) ||
      v.city.toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (state.activeFilter === 'trains') return v.trains;
    if (state.activeFilter === 'housing') return v.housing;
    if (['Астана', 'Алматы', 'Бурабай'].includes(state.activeFilter)) return v.city === state.activeFilter;
    return true;
  });

  const filteredCandidates = CANDIDATES.filter((c) => {
    const matchesQ =
      !q ||
      c.displayName.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (state.activeFilter === 'anon') return c.anonymous;
    if (state.activeFilter === 'ready') return c.readiness >= 85;
    if (['Астана', 'Алматы'].includes(state.activeFilter)) return c.city.includes(state.activeFilter);
    return true;
  });

  const selectedJob = filteredJobs.find((v) => v.id === state.selectedVacancyId) || filteredJobs[0] || VACANCIES[0];
  const selectedCand =
    filteredCandidates.find((c) => c.id === state.selectedCandidateId) || filteredCandidates[0] || CANDIDATES[0];

  const inspectorHtml = isJobs
    ? `
      <aside class="spatial-inspector liquid-glass">
        <img class="inspector-cover" src="${selectedJob.photo}" alt="${selectedJob.employer}" style="object-position:${selectedJob.pos}" />
        <div>
          <div style="font-size:12.5px;font-weight:600;color:var(--ink-muted)">${selectedJob.employer} · ${selectedJob.city}</div>
          <h2 class="inspector-title">${selectedJob.title}</h2>
          <p class="inspector-sub tabular">${selectedJob.salary} · ${selectedJob.schedule}</p>
        </div>

        <p style="margin:0;font-size:14px;line-height:1.5;color:var(--ink-secondary)">${selectedJob.vibePrompt.text}</p>

        <div class="chip-row" style="margin-top:0">
          ${selectedJob.tags.map((t) => `<span class="soft-chip">${t}</span>`).join('')}
        </div>

        <div style="display:flex;gap:10px;margin-top:4px">
          <button type="button" class="btn-aura" style="flex:1" data-action="quick-interest" data-vid="${selectedJob.id}">
            ${ICONS.heart}<span>Интересно</span>
          </button>
          <button type="button" class="btn-glass liquid-glass" data-action="save-vacancy-id" data-vid="${selectedJob.id}">
            ${ICONS.bookmark}
          </button>
        </div>
      </aside>
    `
    : state.compareOpen
    ? renderCandidateCompareInspector()
    : `
      <aside class="spatial-inspector liquid-glass">
        <div style="display:flex;align-items:center;gap:14px">
          <canvas data-orb data-size="72" data-aura="${selectedCand.auraId}" data-variant="obsidian" data-label="${selectedCand.readiness}%" style="width:72px;height:72px;flex-shrink:0"></canvas>
          <div>
            <div style="display:flex;align-items:center;gap:8px">
              <h2 class="inspector-title" style="font-size:21px">${selectedCand.displayName}</h2>
              ${selectedCand.anonymous ? '<span class="anon-tag">Маска</span>' : ''}
            </div>
            <p class="inspector-sub">${selectedCand.role}</p>
          </div>
        </div>

        <p style="margin:0;font-size:14px;line-height:1.5;color:var(--ink-secondary)">«${selectedCand.quote}»</p>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div class="surface-card" style="padding:12px 14px;border-radius:16px">
            <div style="font-size:11.5px;color:var(--ink-muted)">Условия</div>
            <div class="tabular" style="font-size:13.5px;font-weight:600;margin-top:2px">${selectedCand.salary}</div>
          </div>
          <div class="surface-card" style="padding:12px 14px;border-radius:16px">
            <div style="font-size:11.5px;color:var(--ink-muted)">График</div>
            <div style="font-size:13.5px;font-weight:600;margin-top:2px">${selectedCand.schedule}</div>
          </div>
        </div>

        <div class="chip-row" style="margin-top:0">
          ${selectedCand.skills
            .map(
              (s) =>
                `<span class="soft-chip ${s.verified ? 'verified' : ''}">${s.verified ? '<span class="check-dot"></span>' : ''}${s.name}</span>`
            )
            .join('')}
        </div>

        <div style="font-size:12.5px;color:var(--ink-muted)">${selectedCand.fitNote}</div>

        <button type="button" class="btn-primary" style="width:100%" data-action="invite-cand" data-cid="${selectedCand.id}">
          ${
            state.invitedCandIds.has(selectedCand.id)
              ? `${ICONS.check}<span>Интерес отправлен · ждём ответ</span>`
              : `<span>Отправить интерес</span>`
          }
        </button>
      </aside>
    `;

  return `
    <div class="view-enter">
      <div class="discover-header">
        <div class="mode-pills liquid-glass" role="group" aria-label="Режим поиска">
          <button type="button" data-discover-role="vacancies" aria-pressed="${isJobs}">Вакансии</button>
          <button type="button" data-discover-role="talent" aria-pressed="${!isJobs}">Таланты · HR</button>
        </div>

        <label class="discover-search-bar liquid-glass">
          ${ICONS.discover}
          <input
            type="search"
            id="discover-search-input"
            value="${state.searchQuery.replace(/"/g, '&quot;')}"
            placeholder="${isJobs ? 'Отель, роль или город…' : 'Маска, навык или город…'}"
          />
        </label>

        ${
          !isJobs
            ? `<button type="button" class="btn-glass liquid-glass" data-action="toggle-compare" style="${state.compareOpen ? 'background:var(--cta-bg);color:var(--cta-ink)' : ''}">
                 ${ICONS.compare}<span>Сравнить 2</span>
               </button>`
            : ''
        }
      </div>

      <div class="filter-strip">
        ${filters
          .map(
            ([id, label]) =>
              `<button type="button" class="filter-chip" data-filter="${id}" aria-pressed="${state.activeFilter === id}">${label}</button>`
          )
          .join('')}
      </div>

      <div class="discover-split">
        <div>
          ${
            isJobs
              ? `<div class="vacancy-grid">
                  ${
                    filteredJobs.length
                      ? filteredJobs
                          .map(
                            (v) => `
                            <button type="button" class="job-visual-card ${v.id === selectedJob.id ? 'selected' : ''}" data-select-job="${v.id}">
                              <div class="job-card-media">
                                <img src="${v.photo}" alt="${v.employer}" style="object-position:${v.pos}" />
                                <span class="job-media-pill media-glass">${v.modeLabel} · ${v.city}</span>
                                <span class="job-media-salary media-glass tabular">${v.salary}</span>
                              </div>
                              <div class="job-card-body">
                                <span class="job-card-employer">${v.employer}</span>
                                <span class="job-card-title">${v.title}</span>
                                <div class="job-card-meta">
                                  ${v.tags.slice(0, 3).map((t) => `<span class="mini-pill">${t}</span>`).join('')}
                                </div>
                              </div>
                            </button>`
                          )
                          .join('')
                      : `<div class="surface-card" style="padding:36px;text-align:center;grid-column:1/-1">Ничего не найдено — сбрось фильтр.</div>`
                  }
                </div>`
              : `<div class="talent-grid">
                  ${filteredCandidates
                    .map(
                      (c) => `
                      <button type="button" class="talent-card ${c.id === selectedCand.id ? 'selected' : ''}" data-select-cand="${c.id}">
                        <div class="talent-card-head">
                          <canvas data-orb data-size="56" data-aura="${c.auraId}" data-variant="obsidian" data-label="${c.readiness}%" style="width:56px;height:56px;flex-shrink:0"></canvas>
                          <div>
                            <div class="talent-name">
                              <span>${c.displayName}</span>
                              ${c.anonymous ? '<span class="anon-tag">Маска</span>' : ''}
                            </div>
                            <div class="talent-role">${c.role} · ${c.city}</div>
                          </div>
                        </div>
                        <p class="talent-quote">«${c.quote}»</p>
                        <div class="job-card-meta" style="margin-top:0">
                          ${c.skills
                            .slice(0, 2)
                            .map((s) => `<span class="mini-pill">${s.verified ? '✓ ' : ''}${s.name}</span>`)
                            .join('')}
                          <span class="mini-pill tabular">${c.salary}</span>
                        </div>
                      </button>`
                    )
                    .join('')}
                </div>`
          }
        </div>

        ${inspectorHtml}
      </div>
    </div>
  `;
}

function renderCandidateCompareInspector() {
  const [c1, c2] = state.compareIds.map((id) => CANDIDATES.find((c) => c.id === id) || CANDIDATES[0]);
  return `
    <aside class="spatial-inspector liquid-glass">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <h2 class="inspector-title" style="font-size:19px">Честное сравнение</h2>
        <button type="button" style="font-size:12.5px;font-weight:600;color:var(--ink-muted)" data-action="toggle-compare">Закрыть</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        ${[c1, c2]
          .map(
            (c) => `
            <div class="surface-card" style="padding:14px;border-radius:20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px">
              <canvas data-orb data-size="56" data-aura="${c.auraId}" data-variant="obsidian" data-label="${c.readiness}%" style="width:56px;height:56px"></canvas>
              <strong style="font-size:15px">${c.displayName}</strong>
              <span style="font-size:12px;color:var(--ink-secondary)">${c.experience}</span>
              <span class="mini-pill tabular">${c.salary}</span>
              <span class="mini-pill">${c.certs} серт. · ${c.sims} практ.</span>
            </div>`
          )
          .join('')}
      </div>

      <div class="surface-card" style="padding:14px 16px;border-radius:18px;font-size:13px;line-height:1.48;color:var(--ink-secondary)">
        <strong style="color:var(--ink);display:block;margin-bottom:4px">Вывод без предубеждений</strong>
        ${c1.displayName} готов к стажировке с нуля и вахте 15/15; ${c2.displayName} сильнее в CRM и бронированиях. Оба подтвердили работу с жалобами.
      </div>
    </aside>
  `;
}

// ==========================================================================
// VIEW 4: VIDEO COURSE + UNIFIED PRACTICE («Учёба» — Anti-Coursera)
// ==========================================================================

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function renderCourseView(isMobile) {
  const activeChapter = COURSE_LESSON.chapters.find((c) => c.id === state.chapterId) || COURSE_LESSON.chapters[0];
  const pct = Math.min(100, Math.max(0, (state.videoTime / (state.videoDuration || 58)) * 100));
  const selectedOpt = COURSE_LESSON.practice.options.find((o) => o.id === state.selectedAnswer);

  return `
    <div class="view-enter">
      <div class="course-layout">
        <div>
          <!-- Cinema Glass Video Player (Real Local Video + Liquid Glass HUD) -->
          <div class="cinema-stage ${state.videoPlaying ? 'playing' : ''}" id="cinema-stage">
            <video
              id="lesson-video"
              class="cinema-video"
              src="${COURSE_LESSON.videoSrc}"
              poster="${COURSE_LESSON.poster}"
              playsinline
              preload="metadata"
              ${state.videoMuted ? 'muted' : ''}
            ></video>

            <div class="cinema-top-hud">
              <span class="cinema-pill media-glass">${COURSE_LESSON.program}</span>
              <span class="cinema-pill media-glass mono">${COURSE_LESSON.skillId} · ${COURSE_LESSON.skillName}</span>
            </div>

            <button type="button" class="cinema-play-orb media-glass" data-video="toggle" aria-label="Воспроизвести видео">
              ${ICONS.play}
            </button>

            ${
              state.captionsOn
                ? `<div class="cinema-caption-pill media-glass" id="cinema-caption">${activeChapter.caption}</div>`
                : ''
            }

            <div class="cinema-bottom-hud media-glass">
              <button type="button" style="width:34px;height:34px;display:grid;place-items:center;color:#fff" data-video="toggle" aria-label="Пауза / Плей">
                ${state.videoPlaying ? ICONS.pause : ICONS.play}
              </button>

              <span class="mono" id="video-time-label" style="font-size:12px;color:rgba(255,255,255,0.84)">${formatTime(state.videoTime)}</span>

              <div class="scrubber-wrap" id="video-scrubber" role="slider" aria-label="Перемотка видео" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}">
                <div class="scrubber-track">
                  <div class="scrubber-fill" id="scrubber-fill" style="width:${pct}%"></div>
                </div>
              </div>

              <button type="button" class="mono" style="font-size:12px;font-weight:600;padding:4px 8px;border-radius:99px;background:rgba(255,255,255,0.12);color:#fff" data-video="rate">
                ${state.playbackRate}×
              </button>

              <button type="button" style="width:32px;height:32px;display:grid;place-items:center;color:${state.captionsOn ? 'var(--aura)' : '#fff'}" data-video="cc" aria-label="Субтитры">
                ${ICONS.cc}
              </button>

              <button type="button" style="width:32px;height:32px;display:grid;place-items:center;color:#fff" data-video="mute" aria-label="Звук">
                ${state.videoMuted ? ICONS.volumeOff : ICONS.volume}
              </button>
            </div>
          </div>

          <!-- Interactive Chapters (Zero Wall of Text) -->
          <div class="chapter-strip">
            ${COURSE_LESSON.chapters
              .map(
                (ch) => `
                <button type="button" class="chapter-pill-card" data-chapter="${ch.id}" aria-current="${ch.id === activeChapter.id ? 'true' : 'false'}">
                  <span class="chapter-time mono">${ch.timeLabel}</span>
                  <span class="chapter-name">${ch.title}</span>
                </button>`
              )
              .join('')}
          </div>

          <div class="takeaway-banner surface-card">
            <canvas data-orb data-size="40" data-aura="${state.auraId}" data-variant="obsidian" style="width:40px;height:40px;flex-shrink:0"></canvas>
            <div style="font-size:14.5px;font-weight:500;line-height:1.42">${activeChapter.takeaway}</div>
          </div>

          ${
            !isMobile
              ? `<div class="path-row" style="margin-top:14px">
                  ${COURSE_LESSON.pathSteps
                    .map(
                      (st) => `
                      <div class="path-node ${st.state}">
                        <span class="path-dot"></span>
                        <div>
                          <div style="font-size:13px;font-weight:600">${st.title}</div>
                          <div style="font-size:11.5px;color:var(--ink-muted)">${st.kind}</div>
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <!-- Unified Micro-Practice right next to Video (Replaces Separate Coursera Quiz!) -->
        <aside class="practice-card surface-card">
          <div class="practice-head">
            <canvas
              data-orb
              data-size="78"
              data-aura="${state.auraId}"
              data-variant="obsidian"
              data-fill="${state.skillFill}"
              data-label="${state.skillFill}%"
              style="width:78px;height:78px;flex-shrink:0"
            ></canvas>
            <div>
              <h2 style="margin:0;font-size:19px;font-weight:700;letter-spacing:-0.02em">Практика на 30 сек</h2>
              <div style="font-size:13px;color:var(--ink-secondary);margin-top:3px">Навык «${COURSE_LESSON.skillName}»</div>
            </div>
          </div>

          <p class="practice-scenario">${COURSE_LESSON.practice.scenario}</p>

          <div class="practice-options">
            ${COURSE_LESSON.practice.options
              .map((opt) => {
                let cls = '';
                if (state.selectedAnswer === opt.id) {
                  cls = opt.correct ? 'correct' : 'wrong';
                }
                return `<button type="button" class="practice-opt ${cls}" data-practice-opt="${opt.id}">${opt.text}</button>`;
              })
              .join('')}
          </div>

          ${
            selectedOpt
              ? `<div class="practice-feedback">
                  <strong style="display:block;margin-bottom:4px">${selectedOpt.correct ? 'Навык засчитан' : 'Попробуй другой шаг'}</strong>
                  ${selectedOpt.feedback}
                </div>`
              : `<div style="font-size:12.5px;color:var(--ink-muted)">Без оценок и штрафов — можно переиграть сколько угодно.</div>`
          }
        </aside>
      </div>
    </div>
  `;
}

// ==========================================================================
// VIEW 5: DESIGN SYSTEM & REFERENCES ATLAS («Система»)
// ==========================================================================

function renderSystemView() {
  const refs = [
    {
      name: 'Apple Liquid Glass (iOS 26 / visionOS)',
      tag: 'Слои и рефракция',
      desc: 'Стекло живёт только на верхнем слое управления (навигация, плеер, шторка вакансии). Контент ниже остаётся плотным и читаемым.',
    },
    {
      name: 'Wabi',
      tag: 'Оптическая сфера-характер',
      desc: 'Живой тёмный шар со световой каустикой снизу, минимумом текста и спокойным темпом без тревожных дашбордов.',
    },
    {
      name: 'Cosmos & Apple Invites',
      tag: 'Фотография как атмосфера',
      desc: 'Полноэкранные фото отелей и залов вместо серых таблиц; стеклянные плашки мягко подстраиваются под кадр.',
    },
    {
      name: 'Discord Profiles & Hinge',
      tag: 'Самовыражение 16–25',
      desc: 'Кастомный баннер, шрифт имени, цвет ауры и 3 живых промпта вместо скучной анкеты и стены навыков.',
    },
    {
      name: 'Candid Hospitality & Tinder',
      tag: 'Анонимный мэтчинг без стресса',
      desc: 'Маска «Барбарис» — главная фишка, а не настройка приватности. Имя раскрывается только для одной выбранной компании.',
    },
    {
      name: 'Opal, CapWords & Gentler Streak',
      tag: 'Обучение без Coursera-усталости',
      desc: 'Видео и 30-секундный кейс объединены на одном экране. Правильный шаг сразу наполняет сферу навыка.',
    },
  ];

  return `
    <div class="view-enter" style="display:flex;flex-direction:column;gap:22px">
      <div class="surface-card" style="padding:28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:24px">
        <div style="max-width:560px">
          <h1 style="margin:0;font-size:32px;font-weight:700;letter-spacing:-0.03em;line-height:1.1">Guestra Glass — система глубины</h1>
          <p style="margin:10px 0 0;color:var(--ink-secondary);font-size:15px">
            Три честных слоя вместо декоративного стекла: атмосфера смены, плотный читаемый контент и оптический Liquid Glass на элементах управления.
          </p>
        </div>
        <div style="display:flex;gap:14px;align-items:center">
          ${AURAS.map(
            (a) =>
              `<canvas data-orb data-size="74" data-aura="${a.id}" data-variant="obsidian" style="width:74px;height:74px;cursor:grab" title="${a.name}"></canvas>`
          ).join('')}
        </div>
      </div>

      <div class="atlas-grid">
        ${refs
          .map(
            (r) => `
            <article class="atlas-card surface-card">
              <span class="atlas-meta">${r.tag}</span>
              <h3>${r.name}</h3>
              <p>${r.desc}</p>
            </article>`
          )
          .join('')}
      </div>
    </div>
  `;
}

// ==========================================================================
// Companion Card for Mobile Preview Mode
// ==========================================================================

function renderMobileCompanion() {
  const el = document.getElementById('mobile-companion');
  const map = {
    profile: {
      title: 'Профиль и маска',
      text: 'На мобильном экране баннер уходит под Dynamic Island. Нажми «Маска включена» или «Оформить», чтобы поиграться со шрифтом, баннером и аурой.',
      pills: ['Канвас-сфера Wabi', 'Анонимная линза', '3D-пропуск Wallet'],
    },
    match: {
      title: 'Колода мэтчинга',
      text: 'Свайпай карточку пальцем или мышью влево/вправо. Лайк на Altyn Dala или Saksaul открывает полноэкранный мэтч двух сфер.',
      pills: ['Реальный drag-свайп', 'Стеклянная шторка', 'Раскрытие 1 отелю'],
    },
    discover: {
      title: 'Вакансии и Таланты',
      text: 'Переключайся между режимом студента («Вакансии») и работодателя («Таланты · HR») с честным сравнением анонимных масок.',
      pills: ['2 роли на одном экране', 'Живой поиск', 'Сравнение масок'],
    },
    course: {
      title: 'Видео + Практика',
      text: 'Настоящее видео Guestra Academy со стеклянным плеером, главами, субтитрами и 30-секундным кейсом, который наполняет сферу навыка.',
      pills: ['Cinema HUD', 'Главы и субтитры', 'Сфера 65% → 100%'],
    },
    system: {
      title: 'Оптическая система',
      text: 'Живые сферы реагируют на курсор и палец, а стекло ложится строго на верхний слой интерфейса.',
      pills: ['iOS 26 Tab Bar', 'День / Ночь', 'Без AI-слопа'],
    },
  };

  const info = map[state.view] || map.profile;
  el.innerHTML = `
    <h3>${info.title}</h3>
    <p>${info.text}</p>
    <div class="companion-pills">
      ${info.pills.map((p) => `<span class="companion-pill">${p}</span>`).join('')}
    </div>
    <div style="margin-top:4px;display:flex;flex-direction:column;gap:8px">
      ${NAV_ITEMS.filter((i) => !i.desktopOnly)
        .map(
          (i) =>
            `<button type="button" class="cust-pill" data-nav="${i.id}" aria-pressed="${state.view === i.id}" style="text-align:left;padding:0 16px;height:40px">${i.desktopLabel}</button>`
        )
        .join('')}
    </div>
  `;
}

// ==========================================================================
// Main Render & Interactive Wiring
// ==========================================================================

function renderActiveContainer() {
  const isMobile = state.device === 'mobile';
  const target = isMobile ? document.getElementById('mobile-view') : document.getElementById('desktop-view');

  // Update mobile status bar polarity over fullbleed banner
  if (isMobile) {
    const sb = document.getElementById('ios-statusbar');
    const fullTop = state.view === 'profile';
    target.classList.toggle('fullbleed-top', fullTop);
    sb.classList.toggle('over-media', fullTop);
  }

  let html = '';
  if (state.view === 'profile') html = renderProfileView(isMobile);
  else if (state.view === 'match') html = renderMatchView(isMobile);
  else if (state.view === 'discover') html = renderDiscoverView(isMobile);
  else if (state.view === 'course') html = renderCourseView(isMobile);
  else html = renderSystemView();

  target.innerHTML = html;

  renderNavs();
  renderMobileCompanion();
  bindViewInteractions(target);
  orbs.scan(document);
}

function bindViewInteractions(root) {
  // Navigation clicks inside views
  root.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      state.view = el.dataset.nav;
      renderActiveContainer();
    });
  });

  // Profile interactions
  root.querySelectorAll('[data-action="toggle-anon"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.anonymous = !state.anonymous;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-action="toggle-customizer"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.customizerOpen = !state.customizerOpen;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-banner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.bannerId = btn.dataset.banner;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.nameFontId = btn.dataset.font;
      applyAtmosphere();
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-aura-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.auraId = btn.dataset.auraPick;
      applyAtmosphere();
      renderActiveContainer();
    });
  });

  // 3D Tilt Apple Wallet Credential Pass
  root.querySelectorAll('[data-tilt-pass]').forEach((pass) => {
    pass.addEventListener('pointermove', (e) => {
      const r = pass.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      pass.style.transform = `perspective(700px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg)`;
      pass.style.setProperty('--sheen-x', `${px * 70}%`);
    });
    pass.addEventListener('pointerleave', () => {
      pass.style.transform = '';
      pass.style.setProperty('--sheen-x', '-30%');
    });
  });

  // Matching Deck Interactions (Modes + Drag Swipe + Buttons)
  root.querySelectorAll('[data-match-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.matchMode = btn.dataset.matchMode;
      state.deckIndex = 0;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-swipe]').forEach((btn) => {
    btn.addEventListener('click', () => performSwipe(btn.dataset.swipe, root));
  });

  root.querySelectorAll('[data-action="undo-swipe"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deck = getFilteredDeck();
      state.deckIndex = (state.deckIndex - 1 + deck.length) % deck.length;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-action="save-vacancy"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deck = getFilteredDeck();
      const cur = deck[state.deckIndex % deck.length];
      if (state.savedIds.has(cur.id)) state.savedIds.delete(cur.id);
      else state.savedIds.add(cur.id);
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-action="trigger-demo-match"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deck = getFilteredDeck();
      openMutualMatchModal(deck[state.deckIndex % deck.length]);
    });
  });

  const activeCard = root.querySelector('#active-deck-card');
  if (activeCard) {
    setupSwipeGesture(activeCard, root);
  }

  // Discovery Interactions
  root.querySelectorAll('[data-discover-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.discoverRole = btn.dataset.discoverRole;
      state.activeFilter = 'all';
      state.compareOpen = false;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeFilter = btn.dataset.filter;
      renderActiveContainer();
    });
  });

  const searchInput = root.querySelector('#discover-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderActiveContainer();
      const nextInput = document.querySelector('#discover-search-input');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });
  }

  root.querySelectorAll('[data-select-job]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedVacancyId = btn.dataset.selectJob;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-select-cand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCandidateId = btn.dataset.selectCand;
      state.compareOpen = false;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-action="toggle-compare"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.compareOpen = !state.compareOpen;
      renderActiveContainer();
    });
  });

  root.querySelectorAll('[data-action="quick-interest"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vac = VACANCIES.find((v) => v.id === btn.dataset.vid) || VACANCIES[0];
      openMutualMatchModal(vac);
    });
  });

  root.querySelectorAll('[data-action="invite-cand"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.invitedCandIds.add(btn.dataset.cid);
      renderActiveContainer();
    });
  });

  // Course Video & Practice Interactions
  setupVideoControls(root);

  root.querySelectorAll('[data-practice-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const optId = btn.dataset.practiceOpt;
      state.selectedAnswer = optId;
      const opt = COURSE_LESSON.practice.options.find((o) => o.id === optId);
      state.skillFill = opt && opt.correct ? 100 : 65;
      renderActiveContainer();
    });
  });
}

function setupSwipeGesture(card, root) {
  let startX = 0;
  let dx = 0;
  let dragging = false;
  const stampLike = card.querySelector('#stamp-like');
  const stampPass = card.querySelector('#stamp-pass');

  card.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    startX = e.clientX;
    dx = 0;
    card.classList.add('dragging');
    card.setPointerCapture(e.pointerId);
  });

  card.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    const rot = dx * 0.045;
    card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
    const ratio = Math.min(1, Math.abs(dx) / 110);
    if (dx > 0) {
      stampLike.style.opacity = String(ratio);
      stampPass.style.opacity = '0';
    } else {
      stampPass.style.opacity = String(ratio);
      stampLike.style.opacity = '0';
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    card.classList.remove('dragging');
    if (dx > 95) {
      performSwipe('right', root);
    } else if (dx < -95) {
      performSwipe('left', root);
    } else {
      card.style.transform = '';
      stampLike.style.opacity = '0';
      stampPass.style.opacity = '0';
    }
  };

  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);
}

function performSwipe(dir, root) {
  const card = root.querySelector('#active-deck-card');
  const deck = getFilteredDeck();
  const current = deck[state.deckIndex % deck.length];
  if (!card) return;

  card.classList.add(dir === 'right' ? 'fly-right' : 'fly-left');

  setTimeout(() => {
    if (dir === 'right') {
      state.likedIds.add(current.id);
      if (current.mutualReady) {
        openMutualMatchModal(current);
      }
    }
    state.deckIndex = (state.deckIndex + 1) % deck.length;
    renderActiveContainer();
  }, 260);
}

function setupVideoControls(root) {
  const video = root.querySelector('#lesson-video');
  const stage = root.querySelector('#cinema-stage');
  if (!video || !stage) return;

  video.playbackRate = state.playbackRate;
  video.muted = state.videoMuted;

  video.addEventListener('loadedmetadata', () => {
    if (video.duration && Number.isFinite(video.duration)) {
      state.videoDuration = video.duration;
    }
  });

  video.addEventListener('timeupdate', () => {
    state.videoTime = video.currentTime;
    const fill = root.querySelector('#scrubber-fill');
    const label = root.querySelector('#video-time-label');
    if (fill) fill.style.width = `${Math.min(100, (video.currentTime / (video.duration || 58)) * 100)}%`;
    if (label) label.textContent = formatTime(video.currentTime);

    // Sync active chapter caption smoothly
    const chapters = COURSE_LESSON.chapters;
    let found = chapters[0];
    for (const ch of chapters) {
      if (video.currentTime >= ch.time) found = ch;
    }
    if (found.id !== state.chapterId) {
      state.chapterId = found.id;
      const cap = root.querySelector('#cinema-caption');
      if (cap) cap.textContent = found.caption;
      root.querySelectorAll('[data-chapter]').forEach((c) => {
        c.setAttribute('aria-current', String(c.dataset.chapter === found.id));
      });
    }
  });

  const togglePlay = () => {
    if (video.paused) {
      video.play().catch(() => {});
      state.videoPlaying = true;
      stage.classList.add('playing');
    } else {
      video.pause();
      state.videoPlaying = false;
      stage.classList.remove('playing');
    }
    const bottomBtn = root.querySelector('.cinema-bottom-hud [data-video="toggle"]');
    if (bottomBtn) bottomBtn.innerHTML = state.videoPlaying ? ICONS.pause : ICONS.play;
  };

  root.querySelectorAll('[data-video="toggle"]').forEach((btn) => btn.addEventListener('click', togglePlay));
  video.addEventListener('click', togglePlay);

  const scrubber = root.querySelector('#video-scrubber');
  if (scrubber) {
    scrubber.addEventListener('click', (e) => {
      const r = scrubber.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const targetTime = ratio * (video.duration || state.videoDuration);
      if (Number.isFinite(targetTime)) {
        video.currentTime = targetTime;
        state.videoTime = targetTime;
      }
      const fill = root.querySelector('#scrubber-fill');
      if (fill) fill.style.width = `${ratio * 100}%`;
    });
  }

  const rateBtn = root.querySelector('[data-video="rate"]');
  if (rateBtn) {
    rateBtn.addEventListener('click', () => {
      const rates = [1, 1.25, 1.5];
      state.playbackRate = rates[(rates.indexOf(state.playbackRate) + 1) % rates.length];
      video.playbackRate = state.playbackRate;
      rateBtn.textContent = `${state.playbackRate}×`;
    });
  }

  const ccBtn = root.querySelector('[data-video="cc"]');
  if (ccBtn) {
    ccBtn.addEventListener('click', () => {
      state.captionsOn = !state.captionsOn;
      renderActiveContainer();
    });
  }

  const muteBtn = root.querySelector('[data-video="mute"]');
  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      state.videoMuted = !state.videoMuted;
      video.muted = state.videoMuted;
      muteBtn.innerHTML = state.videoMuted ? ICONS.volumeOff : ICONS.volume;
    });
  }

  root.querySelectorAll('[data-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = COURSE_LESSON.chapters.find((c) => c.id === btn.dataset.chapter);
      if (!ch) return;
      state.chapterId = ch.id;
      state.videoTime = ch.time;
      try {
        video.currentTime = ch.time;
      } catch {
        // Ignore if metadata not loaded yet
      }
      renderActiveContainer();
    });
  });
}

// ==========================================================================
// Global Studio Controls & Boot
// ==========================================================================

function bindGlobalEvents() {
  document.getElementById('device-switcher').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-device]');
    if (!btn) return;
    state.device = btn.dataset.device;
    if (state.device === 'mobile' && state.view === 'system') state.view = 'profile';
    applyAtmosphere();
    renderActiveContainer();
  });

  document.getElementById('theme-switcher').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-theme]');
    if (!btn) return;
    state.theme = btn.dataset.theme;
    applyAtmosphere();
    orbs.scan(document);
  });

  document.getElementById('aura-switcher').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-aura]');
    if (!btn) return;
    state.auraId = btn.dataset.aura;
    applyAtmosphere();
    renderActiveContainer();
  });

  document.getElementById('desktop-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (!btn) return;
    state.view = btn.dataset.nav;
    renderActiveContainer();
  });

  document.getElementById('mobile-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (!btn) return;
    state.view = btn.dataset.nav;
    renderActiveContainer();
  });

  document.getElementById('mobile-search-fab').addEventListener('click', () => {
    state.view = 'discover';
    renderActiveContainer();
  });

  document.getElementById('mobile-companion').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav]');
    if (!btn) return;
    state.view = btn.dataset.nav;
    renderActiveContainer();
  });

  document.getElementById('match-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'match-overlay') closeMutualMatchModal();
  });

  // Keyboard shortcuts: Left/Right in Match view, Esc closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.mutualMatch) {
      closeMutualMatchModal();
      return;
    }
    if (state.view === 'match' && !state.mutualMatch) {
      const target = state.device === 'mobile' ? document.getElementById('mobile-view') : document.getElementById('desktop-view');
      if (e.key === 'ArrowLeft') performSwipe('left', target);
      if (e.key === 'ArrowRight') performSwipe('right', target);
    }
  });
}

// URL hash support for direct deep-linking to any view/theme/device during inspection
function parseInitialHash() {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  if (params.get('view')) state.view = params.get('view');
  if (params.get('device')) state.device = params.get('device');
  if (params.get('theme')) state.theme = params.get('theme');
  if (params.get('aura')) state.auraId = params.get('aura');
  if (params.get('role')) state.discoverRole = params.get('role');
}

parseInitialHash();
renderTopAuraDots();
applyAtmosphere();
bindGlobalEvents();
renderActiveContainer();
})(window);

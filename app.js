(() => {
  const STORAGE_KEY = 'hisn_almuslim_progress_v3';
  const THEME_KEY = 'hisn_almuslim_theme';
  const FONT_KEY = 'hisn_almuslim_font';
  const FONT_HINT_SHOWN_KEY = 'hisn_almuslim_font_hint_shown_v1';

  let currentSectionIndex = null;
  let progressState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  let fontSize = parseFloat(localStorage.getItem(FONT_KEY) || '1.45');
  let hintTimer = null;

  const indexView = document.getElementById('index-view');
  const sectionView = document.getElementById('section-view');
  const sectionsList = document.getElementById('sections-list');
  const searchInput = document.getElementById('search-input');

  const backBtn = document.getElementById('back-btn');
  const headerTitle = document.getElementById('header-title');
  const headerSubtitle = document.getElementById('header-subtitle');
  const progressContainer = document.getElementById('progress-container');
  const progressBar = document.getElementById('progress-bar');

  const dhikrCards = document.getElementById('dhikr-cards');
  const sectionProgressText = document.getElementById('section-progress-text');
  const resetSectionBtn = document.getElementById('reset-section-btn');
  const prevSectionBtn = document.getElementById('prev-section-btn');
  const nextSectionBtn = document.getElementById('next-section-btn');
  const homeFooterBtn = document.getElementById('home-footer-btn');

  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const metaThemeColor = document.getElementById('meta-theme-color');
  const fontIncBtn = document.getElementById('font-inc-btn');
  const fontDecBtn = document.getElementById('font-dec-btn');
  const fontHintTooltip = document.getElementById('font-hint-tooltip');

  function applyTheme(mode) {
    if (mode === 'light') {
      document.body.classList.remove('dark-mode');
      document.body.classList.add('light-mode');
      themeIcon.textContent = '🌙';
      metaThemeColor.setAttribute('content', '#f7f2e7');
    } else {
      document.body.classList.remove('light-mode');
      document.body.classList.add('dark-mode');
      themeIcon.textContent = '☀️';
      metaThemeColor.setAttribute('content', '#0b1120');
    }
    localStorage.setItem(THEME_KEY, mode);
  }

  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const next = document.body.classList.contains('dark-mode') ? 'light' : 'dark';
    applyTheme(next);
  });

  function applyFontSize() {
    document.documentElement.style.setProperty('--dhikr-size', `${fontSize.toFixed(2)}rem`);
    localStorage.setItem(FONT_KEY, fontSize.toString());
  }
  applyFontSize();

  function hideFontHint() {
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = null;
    }
    fontHintTooltip.classList.add('hidden');
    fontIncBtn.classList.remove('highlight-pulse');
    fontDecBtn.classList.remove('highlight-pulse');
  }

  function triggerOneTimeFontHint() {
    if (localStorage.getItem(FONT_HINT_SHOWN_KEY) === '1') return;
    localStorage.setItem(FONT_HINT_SHOWN_KEY, '1');
    fontHintTooltip.classList.remove('hidden');
    fontIncBtn.classList.add('highlight-pulse');
    fontDecBtn.classList.add('highlight-pulse');

    hintTimer = setTimeout(() => {
      hideFontHint();
    }, 5000);
  }

  fontIncBtn.addEventListener('click', () => {
    hideFontHint();
    if (fontSize < 2.2) {
      fontSize += 0.12;
      applyFontSize();
    }
  });

  fontDecBtn.addEventListener('click', () => {
    hideFontHint();
    if (fontSize > 1.1) {
      fontSize -= 0.12;
      applyFontSize();
    }
  });

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progressState));
  }

  function getRemaining(sectionId, itemIdx, defaultCount) {
    const sec = progressState[sectionId];
    if (sec && typeof sec[itemIdx] === 'number') {
      return sec[itemIdx];
    }
    return defaultCount;
  }

  function setRemaining(sectionId, itemIdx, val) {
    if (!progressState[sectionId]) progressState[sectionId] = {};
    progressState[sectionId][itemIdx] = val;
    saveProgress();
  }

  function isSectionCompleted(section) {
    return section.items.every((item, idx) => getRemaining(section.id, idx, item.count) === 0);
  }

  function renderIndex(filterText = '') {
    const query = filterText.trim();
    const filtered = HISN_DATA.map((sec, originalIndex) => ({ sec, originalIndex }))
      .filter(({ sec }) => !query || sec.title.includes(query));

    sectionsList.innerHTML = '';

    filtered.forEach(({ sec, originalIndex }) => {
      const li = document.createElement('li');
      li.className = 'section-item';

      const btn = document.createElement('button');
      btn.className = 'section-btn';
      btn.type = 'button';

      const completed = isSectionCompleted(sec);

      btn.innerHTML = `
        <span class="section-item-right">
          <span class="section-num">${originalIndex + 1}</span>
          <span>${sec.title}</span>
        </span>
        <span class="section-meta">
          ${completed ? '<span class="done-badge">✓ مكتمل</span>' : `<span>${sec.items.length}</span>`}
          <span>‹</span>
        </span>
      `;

      btn.addEventListener('click', () => openSection(originalIndex));
      li.appendChild(btn);
      sectionsList.appendChild(li);
    });
  }

  function showIndex() {
    hideFontHint();
    currentSectionIndex = null;
    indexView.classList.remove('hidden');
    sectionView.classList.add('hidden');
    backBtn.classList.add('hidden');
    progressContainer.classList.add('hidden');

    headerTitle.textContent = 'حصن المسلم';
    headerSubtitle.textContent = 'من أذكار الكتاب والسنة';
    renderIndex(searchInput.value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateSectionProgress(section) {
    const total = section.items.length;
    const done = section.items.filter((item, idx) => getRemaining(section.id, idx, item.count) === 0).length;
    sectionProgressText.textContent = `${done} / ${total} مكتمل`;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    progressBar.style.width = `${pct}%`;
  }

  function openSection(idx) {
    currentSectionIndex = idx;
    const section = HISN_DATA[idx];

    indexView.classList.add('hidden');
    sectionView.classList.remove('hidden');
    backBtn.classList.remove('hidden');
    progressContainer.classList.remove('hidden');

    headerTitle.textContent = section.title;
    headerSubtitle.textContent = `${idx + 1} من ${HISN_DATA.length}`;

    prevSectionBtn.disabled = idx === 0;
    nextSectionBtn.disabled = idx === HISN_DATA.length - 1;

    dhikrCards.innerHTML = '';

    section.items.forEach((item, itemIdx) => {
      let remaining = getRemaining(section.id, itemIdx, item.count);

      const card = document.createElement('article');
      card.className = `dhikr-card ${remaining === 0 ? 'completed' : ''}`;

      const textEl = document.createElement('div');
      textEl.className = 'dhikr-text';
      textEl.textContent = item.text;
      card.appendChild(textEl);

      if (item.note) {
        const noteEl = document.createElement('div');
        noteEl.className = 'dhikr-note';
        noteEl.textContent = item.note;
        card.appendChild(noteEl);
      }

      const footer = document.createElement('div');
      footer.className = 'dhikr-footer';

      const countBtn = document.createElement('button');
      countBtn.type = 'button';
      countBtn.className = 'count-btn';

      function refreshCardUI() {
        if (remaining === 0) {
          card.classList.add('completed');
          countBtn.innerHTML = `<span>✓ تم الذكر</span><span class="count-pill">0 / ${item.count}</span>`;
        } else {
          card.classList.remove('completed');
          countBtn.innerHTML = `<span>اضغط للتكرار</span><span class="count-pill">${remaining} / ${item.count}</span>`;
        }
        updateSectionProgress(section);
      }

      refreshCardUI();

      countBtn.addEventListener('click', () => {
        if (remaining > 0) {
          remaining -= 1;
          setRemaining(section.id, itemIdx, remaining);
          if (navigator.vibrate) {
            navigator.vibrate(remaining === 0 ? [35, 30, 35] : 18);
          }
          refreshCardUI();
        }
      });

      const miniReset = document.createElement('button');
      miniReset.type = 'button';
      miniReset.className = 'mini-reset-btn';
      miniReset.title = 'إعادة عداد هذا الذكر';
      miniReset.textContent = '↻';
      miniReset.addEventListener('click', (e) => {
        e.stopPropagation();
        remaining = item.count;
        setRemaining(section.id, itemIdx, remaining);
        refreshCardUI();
      });

      footer.appendChild(countBtn);
      footer.appendChild(miniReset);
      card.appendChild(footer);
      dhikrCards.appendChild(card);
    });

    updateSectionProgress(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerOneTimeFontHint();
  }

  backBtn.addEventListener('click', showIndex);
  homeFooterBtn.addEventListener('click', showIndex);

  prevSectionBtn.addEventListener('click', () => {
    if (currentSectionIndex !== null && currentSectionIndex > 0) {
      openSection(currentSectionIndex - 1);
    }
  });

  nextSectionBtn.addEventListener('click', () => {
    if (currentSectionIndex !== null && currentSectionIndex < HISN_DATA.length - 1) {
      openSection(currentSectionIndex + 1);
    }
  });

  resetSectionBtn.addEventListener('click', () => {
    if (currentSectionIndex === null) return;
    const section = HISN_DATA[currentSectionIndex];
    delete progressState[section.id];
    saveProgress();
    openSection(currentSectionIndex);
  });

  searchInput.addEventListener('input', (e) => {
    renderIndex(e.target.value);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  renderIndex();
})();

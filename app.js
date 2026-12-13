(() => {
  const STORAGE_KEY = 'hisn_almuslim_daily_v9';
  const THEME_KEY = 'hisn_almuslim_theme';
  const FONT_KEY = 'hisn_almuslim_font';
  const FONT_HINT_SHOWN_KEY = 'hisn_almuslim_font_hint_shown_v1';

  let currentSectionIndex = null;
  let activeFilter = 'all';
  let fontSize = parseFloat(localStorage.getItem(FONT_KEY) || '1.45');
  let hintTimer = null;

  function getTodayKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  let currentDayKey = getTodayKey();

  function loadDailyStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && raw.day === currentDayKey && raw.sections) {
        return raw.sections;
      }
    } catch (_) {}
    const freshStore = {};
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: currentDayKey, sections: freshStore }));
    return freshStore;
  }

  let progressState = loadDailyStore();

  function ensureCurrentDay() {
    const nowDay = getTodayKey();
    if (nowDay !== currentDayKey) {
      currentDayKey = nowDay;
      progressState = {};
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: currentDayKey, sections: progressState }));
      renderDates();
      renderIndex(searchInput.value);
      if (currentSectionIndex !== null) {
        openSection(currentSectionIndex);
      }
    }
  }

  const hijriDateEl = document.getElementById('hijri-date');
  const gregorianDateEl = document.getElementById('gregorian-date');

  function renderDates() {
    const now = new Date();
    try {
      const gregorianFormatted = new Intl.DateTimeFormat('ar-EG', {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(now);
      gregorianDateEl.textContent = gregorianFormatted;
    } catch (_) {
      gregorianDateEl.textContent = currentDayKey;
    }

    try {
      const hijriFormatted = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(now);
      hijriDateEl.textContent = hijriFormatted;
    } catch (_) {
      hijriDateEl.textContent = 'التقويم الهجري';
    }
  }

  renderDates();

  const indexView = document.getElementById('index-view');
  const sectionView = document.getElementById('section-view');
  const sectionsList = document.getElementById('sections-list');
  const searchInput = document.getElementById('search-input');
  const dailyOverallStats = document.getElementById('daily-overall-stats');
  const filterPills = document.querySelectorAll('.filter-pill');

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ day: currentDayKey, sections: progressState }));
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

  function getSectionStats(section) {
    const total = section.items.length;
    const done = section.items.filter((item, idx) => getRemaining(section.id, idx, item.count) === 0).length;
    return { total, done, allDone: total > 0 && done === total, anyDone: done > 0 };
  }

  function updateOverallDailyStats() {
    let totalItems = 0;
    let totalDone = 0;
    HISN_DATA.forEach((sec) => {
      const st = getSectionStats(sec);
      totalItems += st.total;
      totalDone += st.done;
    });
    dailyOverallStats.textContent = `${totalDone} من ${totalItems} ذكر مكتمل اليوم`;
  }

  function renderIndex(filterText = '') {
    ensureCurrentDay();
    updateOverallDailyStats();

    const query = filterText.trim();
    const filtered = HISN_DATA.map((sec, originalIndex) => {
      const stats = getSectionStats(sec);
      return { sec, originalIndex, stats };
    }).filter(({ sec, stats }) => {
      const matchesQuery = !query || sec.title.includes(query);
      if (!matchesQuery) return false;
      if (activeFilter === 'done') return stats.allDone;
      if (activeFilter === 'pending') return !stats.allDone;
      return true;
    });

    sectionsList.innerHTML = '';

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-filter-msg';
      empty.textContent =
        activeFilter === 'done'
          ? 'لم يكتمل أي باب بالكامل اليوم بعد.'
          : 'لا توجد أبواب مطابقة للتصفية الحالية.';
      sectionsList.appendChild(empty);
      return;
    }

    filtered.forEach(({ sec, originalIndex, stats }) => {
      const li = document.createElement('li');
      li.className = 'section-item';

      const btn = document.createElement('button');
      btn.className = 'section-btn';
      btn.type = 'button';

      let statusBadge = '';
      if (stats.allDone) {
        statusBadge = `<span class="done-badge">✓ تم اليوم</span>`;
      } else if (stats.anyDone) {
        statusBadge = `<span class="partial-badge">${stats.done}/${stats.total} اليوم</span>`;
      } else {
        statusBadge = `<span>${stats.total}</span>`;
      }

      btn.innerHTML = `
        <span class="section-item-right">
          <span class="section-num">${originalIndex + 1}</span>
          <span>${sec.title}</span>
        </span>
        <span class="section-meta">
          ${statusBadge}
          <span>‹</span>
        </span>
      `;

      btn.addEventListener('click', () => openSection(originalIndex));
      li.appendChild(btn);
      sectionsList.appendChild(li);
    });
  }

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      filterPills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.dataset.filter || 'all';
      renderIndex(searchInput.value);
    });
  });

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
    const stats = getSectionStats(section);
    sectionProgressText.textContent = `${stats.done} / ${stats.total} مكتمل اليوم`;
    const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
    progressBar.style.width = `${pct}%`;
  }

  function openSection(idx) {
    ensureCurrentDay();
    currentSectionIndex = idx;
    const section = HISN_DATA[idx];

    indexView.classList.add('hidden');
    sectionView.classList.remove('hidden');
    backBtn.classList.remove('hidden');
    progressContainer.classList.remove('hidden');

    headerTitle.textContent = section.title;
    headerSubtitle.textContent = `${idx + 1} من ${HISN_DATA.length} • ورد اليوم`;

    prevSectionBtn.disabled = idx === 0;
    nextSectionBtn.disabled = idx === HISN_DATA.length - 1;

    dhikrCards.innerHTML = '';

    section.items.forEach((item, itemIdx) => {
      let remaining = getRemaining(section.id, itemIdx, item.count);

      const card = document.createElement('article');
      card.className = `dhikr-card ${remaining === 0 ? 'completed' : ''}`;

      const statusRow = document.createElement('div');
      statusRow.className = 'dhikr-status-row';
      const todayTag = document.createElement('span');
      todayTag.className = `dhikr-today-tag ${remaining === 0 ? 'done' : 'pending'}`;
      todayTag.textContent = remaining === 0 ? '✓ مقروء اليوم' : 'لم يُستكمل اليوم';
      statusRow.appendChild(todayTag);
      card.appendChild(statusRow);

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
          todayTag.className = 'dhikr-today-tag done';
          todayTag.textContent = '✓ مقروء اليوم';
          countBtn.innerHTML = `<span>✓ تم الذكر اليوم</span><span class="count-pill">0 / ${item.count}</span>`;
        } else {
          card.classList.remove('completed');
          todayTag.className = 'dhikr-today-tag pending';
          todayTag.textContent = 'لم يُستكمل اليوم';
          countBtn.innerHTML = `<span>اضغط للتكرار</span><span class="count-pill">${remaining} / ${item.count}</span>`;
        }
        updateSectionProgress(section);
      }

      refreshCardUI();

      countBtn.addEventListener('click', () => {
        ensureCurrentDay();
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
        ensureCurrentDay();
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
    ensureCurrentDay();
    const section = HISN_DATA[currentSectionIndex];
    delete progressState[section.id];
    saveProgress();
    openSection(currentSectionIndex);
  });

  searchInput.addEventListener('input', (e) => {
    renderIndex(e.target.value);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      ensureCurrentDay();
      renderDates();
    }
  });

  if ('serviceWorker' in navigator) {
    let isReloadingForUpdate = false;

    const triggerUpdateCheck = (reg) => {
      fetch(`./sw.js?_=${Date.now()}`, { cache: 'no-store' }).catch(() => {});
      if (!reg) return;
      reg.update().catch(() => {});
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (isReloadingForUpdate) return;
      isReloadingForUpdate = true;
      window.location.reload();
    });

    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'SW_UPDATED') {
        if (!isReloadingForUpdate) {
          isReloadingForUpdate = true;
          window.location.reload();
        }
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          triggerUpdateCheck(reg);
          reg.addEventListener('updatefound', () => {
            const installingWorker = reg.installing;
            if (!installingWorker) return;
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                installingWorker.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });

          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
              triggerUpdateCheck(reg);
            }
          });
        })
        .catch(() => {});
    });
  }


  const NOTIF_ENABLED_KEY = 'hisn_almuslim_notif_enabled_v1';
  const NOTIF_CITY_KEY = 'hisn_almuslim_notif_city_v1';
  const NOTIF_TIMINGS_CACHE_KEY = 'hisn_almuslim_prayer_timings_v1';
  const NOTIF_SENT_KEY = 'hisn_almuslim_notif_sent_v1';
  const OFFSET_MINUTES = 30;

  const CITY_COORDS = {
    'Beni Suef': { lat: 29.0661, lon: 31.0994, label: 'بني سويف' },
    'Cairo': { lat: 30.0444, lon: 31.2357, label: 'القاهرة' },
    'Alexandria': { lat: 31.2001, lon: 29.9187, label: 'الإسكندرية' },
    'Giza': { lat: 30.0131, lon: 31.2089, label: 'الجيزة' },
    'Mansoura': { lat: 31.0409, lon: 31.3785, label: 'المنصورة' },
    'Asyut': { lat: 27.1783, lon: 31.1859, label: 'أسيوط' },
    'Sohag': { lat: 26.5569, lon: 31.6948, label: 'سوهاج' },
    'Aswan': { lat: 24.0889, lon: 32.8998, label: 'أسوان' },
    'Mecca': { lat: 21.3891, lon: 39.8579, label: 'مكة المكرمة' },
    'Medina': { lat: 24.5247, lon: 39.5692, label: 'المدينة المنورة' },
    'Riyadh': { lat: 24.7136, lon: 46.6753, label: 'الرياض' }
  };

  const notifToggle = document.getElementById('notif-enabled-toggle');
  const notifDropdownBtn = document.getElementById('notif-dropdown-btn');
  const notifStatusText = document.getElementById('notif-status-text');
  const notifSettingsPanel = document.getElementById('notif-settings-panel');
  const fajrReminderTimeEl = document.getElementById('fajr-reminder-time');
  const asrReminderTimeEl = document.getElementById('asr-reminder-time');
  const prayerCitySelect = document.getElementById('prayer-city-select');
  const testNotifBtn = document.getElementById('test-notif-btn');
  const refreshPrayerBtn = document.getElementById('refresh-prayer-btn');

  let activeTimings = null;
  let isDropdownOpen = false;

  function setDropdownOpen(open) {
    isDropdownOpen = Boolean(open);
    notifSettingsPanel.classList.toggle('hidden', !isDropdownOpen);
    notifDropdownBtn.classList.toggle('open', isDropdownOpen);
    notifDropdownBtn.setAttribute('aria-expanded', isDropdownOpen ? 'true' : 'false');
  }

  function parseTimeToMinutes(hhmmStr) {
    if (!hhmmStr || typeof hhmmStr !== 'string') return null;
    const clean = hhmmStr.trim().split(' ')[0];
    const parts = clean.split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  }

  function formatMinutesToArabicTime(totalMinutes) {
    if (typeof totalMinutes !== 'number' || Number.isNaN(totalMinutes)) return '--:--';
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h24 = Math.floor(normalized / 60);
    const mins = normalized % 60;
    const period = h24 >= 12 ? 'م' : 'ص';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${period}`;
  }

  function getFallbackMinutesForDay(dayKey) {
    return {
      day: dayKey,
      fajrMinutes: 5 * 60 + 10,
      asrMinutes: 14 * 60 + 46,
      source: 'تقديري'
    };
  }

  function loadCachedTimings(dayKey) {
    try {
      const raw = JSON.parse(localStorage.getItem(NOTIF_TIMINGS_CACHE_KEY) || 'null');
      if (raw && raw.day === dayKey && typeof raw.fajrMinutes === 'number' && typeof raw.asrMinutes === 'number') {
        return raw;
      }
    } catch (_) {}
    return null;
  }

  function saveCachedTimings(timingsObj) {
    localStorage.setItem(NOTIF_TIMINGS_CACHE_KEY, JSON.stringify(timingsObj));
  }

  function updateScheduleDisplay() {
    if (!activeTimings) return;
    const fajrTarget = activeTimings.fajrMinutes + OFFSET_MINUTES;
    const asrTarget = activeTimings.asrMinutes + OFFSET_MINUTES;
    fajrReminderTimeEl.textContent = formatMinutesToArabicTime(fajrTarget);
    asrReminderTimeEl.textContent = formatMinutesToArabicTime(asrTarget);
  }

  async function fetchPrayerTimesByCoords(lat, lon, dayKey) {
    const url = `https://api.aladhan.com/v1/timings?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&method=5`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('Network response not ok');
    const json = await res.json();
    const timings = json && json.data && json.data.timings;
    if (!timings) throw new Error('Invalid timings payload');

    const fajrMin = parseTimeToMinutes(timings.Fajr);
    const asrMin = parseTimeToMinutes(timings.Asr);
    if (fajrMin === null || asrMin === null) throw new Error('Missing Fajr/Asr');

    return {
      day: dayKey,
      fajrMinutes: fajrMin,
      asrMinutes: asrMin,
      source: 'مواقيت دقيقة'
    };
  }

  async function refreshPrayerTimings(forceNetwork = false) {
    const dayKey = getTodayKey();
    const cached = loadCachedTimings(dayKey);
    if (cached && !forceNetwork) {
      activeTimings = cached;
      updateScheduleDisplay();
      return;
    }

    if (!activeTimings) {
      activeTimings = cached || getFallbackMinutesForDay(dayKey);
      updateScheduleDisplay();
    }

    const selectedCity = prayerCitySelect.value || 'Beni Suef';

    try {
      if (selectedCity === 'AUTO' && navigator.geolocation) {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000 });
        });
        const fetched = await fetchPrayerTimesByCoords(pos.coords.latitude, pos.coords.longitude, dayKey);
        activeTimings = fetched;
        saveCachedTimings(fetched);
      } else {
        const coords = CITY_COORDS[selectedCity] || CITY_COORDS['Beni Suef'];
        const fetched = await fetchPrayerTimesByCoords(coords.lat, coords.lon, dayKey);
        activeTimings = fetched;
        saveCachedTimings(fetched);
      }
      updateScheduleDisplay();
    } catch (_) {
      if (!activeTimings) {
        activeTimings = getFallbackMinutesForDay(dayKey);
        updateScheduleDisplay();
      }
    }
  }

  function loadSentLog(dayKey) {
    try {
      const raw = JSON.parse(localStorage.getItem(NOTIF_SENT_KEY) || 'null');
      if (raw && raw.day === dayKey && raw.sent) {
        return raw.sent;
      }
    } catch (_) {}
    return {};
  }

  function markReminderSent(dayKey, kind) {
    const sent = loadSentLog(dayKey);
    sent[kind] = true;
    localStorage.setItem(NOTIF_SENT_KEY, JSON.stringify({ day: dayKey, sent }));
  }

  function hasReminderBeenSent(dayKey, kind) {
    const sent = loadSentLog(dayKey);
    return Boolean(sent[kind]);
  }

  function openSectionById(sectionId) {
    const idx = HISN_DATA.findIndex((s) => s.id === sectionId);
    if (idx !== -1) {
      openSection(idx);
    }
  }

  async function sendAdhkaarNotification(kind, isTest = false) {
    if (!('Notification' in window)) return false;
    if (Notification.permission !== 'granted') return false;

    const isMorning = kind === 'morning';
    const title = isTest
      ? (isMorning ? 'تجربة تنبيه أذكار الصباح' : 'تجربة تنبيه أذكار المساء')
      : (isMorning ? 'حان وقت أذكار الصباح' : 'حان وقت أذكار المساء');

    const body = isMorning
      ? 'مرّ 30 دقيقة على أذان الفجر — لا تنسَ قراءة أذكار الصباح.'
      : 'مرّ 30 دقيقة على أذان العصر — لا تنسَ قراءة أذكار المساء.';

    const tag = isTest ? `hisn-test-${kind}-${Date.now()}` : `hisn-reminder-${kind}-${getTodayKey()}`;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: './icon-192.png',
            badge: './icon-192.png',
            tag,
            renotify: true,
            dir: 'rtl',
            lang: 'ar',
            data: { sectionId: isMorning ? 'morning' : 'evening' }
          });
          return true;
        }
      }
    } catch (_) {}

    try {
      const n = new Notification(title, {
        body,
        icon: './icon-192.png',
        tag,
        dir: 'rtl',
        lang: 'ar'
      });
      n.onclick = () => {
        window.focus();
        openSectionById(isMorning ? 'morning' : 'evening');
      };
      return true;
    } catch (_) {
      return false;
    }
  }

  function syncNotificationUI(isEnabled) {
    notifToggle.checked = isEnabled;
    if (isEnabled) {
      notifStatusText.textContent = 'مفعّلة (بعد الفجر والعصر بـ 30 دقيقة)';
      notifStatusText.classList.add('active');
    } else {
      notifStatusText.textContent = 'متوقفة';
      notifStatusText.classList.remove('active');
    }
  }

  async function handleNotificationToggleChange() {
    const wantsEnable = notifToggle.checked;

    if (!wantsEnable) {
      localStorage.setItem(NOTIF_ENABLED_KEY, '0');
      syncNotificationUI(false);
      return;
    }

    if (!('Notification' in window)) {
      notifToggle.checked = false;
      localStorage.setItem(NOTIF_ENABLED_KEY, '0');
      syncNotificationUI(false);
      alert('المتصفح الحالي لا يدعم الإشعارات.');
      return;
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      try {
        permission = await Notification.requestPermission();
      } catch (_) {
        permission = 'denied';
      }
    }

    if (permission === 'granted') {
      localStorage.setItem(NOTIF_ENABLED_KEY, '1');
      syncNotificationUI(true);
      await refreshPrayerTimings(false);
      checkAndTriggerScheduledReminders();
    } else {
      notifToggle.checked = false;
      localStorage.setItem(NOTIF_ENABLED_KEY, '0');
      syncNotificationUI(false);
      alert('تم رفض إذن الإشعارات. يمكنك تفعيله من إعدادات المتصفح أو التطبيق.');
    }
  }

  function checkAndTriggerScheduledReminders() {
    ensureCurrentDay();
    if (localStorage.getItem(NOTIF_ENABLED_KEY) !== '1') return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!activeTimings) return;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const dayKey = getTodayKey(now);

    const morningTarget = activeTimings.fajrMinutes + OFFSET_MINUTES;
    const eveningTarget = activeTimings.asrMinutes + OFFSET_MINUTES;

    if (nowMinutes >= morningTarget && nowMinutes < morningTarget + 180 && !hasReminderBeenSent(dayKey, 'morning')) {
      markReminderSent(dayKey, 'morning');
      sendAdhkaarNotification('morning', false);
    }

    if (nowMinutes >= eveningTarget && nowMinutes < eveningTarget + 180 && !hasReminderBeenSent(dayKey, 'evening')) {
      markReminderSent(dayKey, 'evening');
      sendAdhkaarNotification('evening', false);
    }
  }

  notifDropdownBtn.addEventListener('click', () => {
    setDropdownOpen(!isDropdownOpen);
  });

  const savedCity = localStorage.getItem(NOTIF_CITY_KEY) || 'Beni Suef';
  prayerCitySelect.value = savedCity;

  prayerCitySelect.addEventListener('change', async () => {
    localStorage.setItem(NOTIF_CITY_KEY, prayerCitySelect.value);
    await refreshPrayerTimings(true);
    checkAndTriggerScheduledReminders();
  });

  testNotifBtn.addEventListener('click', async () => {
    if (Notification.permission !== 'granted') {
      await handleNotificationToggleChange();
      if (Notification.permission !== 'granted') return;
    }
    const nowHour = new Date().getHours();
    const kind = nowHour >= 12 ? 'evening' : 'morning';
    await sendAdhkaarNotification(kind, true);
  });

  refreshPrayerBtn.addEventListener('click', async () => {
    await refreshPrayerTimings(true);
    checkAndTriggerScheduledReminders();
  });

  notifToggle.addEventListener('change', handleNotificationToggleChange);

  const initialNotifEnabled =
    localStorage.getItem(NOTIF_ENABLED_KEY) === '1' &&
    ('Notification' in window) &&
    Notification.permission === 'granted';
  syncNotificationUI(initialNotifEnabled);
  setDropdownOpen(false);
  refreshPrayerTimings(false).then(() => {
    checkAndTriggerScheduledReminders();
  });

  setInterval(() => {
    checkAndTriggerScheduledReminders();
  }, 60000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshPrayerTimings(false).then(() => {
        checkAndTriggerScheduledReminders();
      });
    }
  });

  renderIndex();
})();

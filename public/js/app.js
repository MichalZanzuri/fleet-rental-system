'use strict';

(function () {
  const PAGE_DEFS = [
    { id: 'home', label: 'דף הבית', icon: 'home' },
    { id: 'alfon', label: 'אלפון לקוחות קיימים', icon: 'contacts' },
    { id: 'vehicles', label: 'רשימת כלים', icon: 'car' },
    { id: 'orders', label: 'הזמנות פתוחות', icon: 'clipboard' },
    { id: 'lastOrdersLog', label: 'הזמנות סגורות', icon: 'archive' },
    { id: 'signatureText', label: 'החתמה', icon: 'edit' },
    { id: 'signatureForm', label: 'מעבר לטופס החתמה', icon: 'fileText', externalUrl: '/signatureForm.php?branch=anegevUser' },
    { id: 'ordersLog', label: 'היסטוריית הזמנות', icon: 'history' },
    { id: 'revenue', label: 'סכום והכנסות', icon: 'revenue', moduleKey: 'revenue' },
    { id: 'cashRegister', label: 'קופה וסיכום משמרת', icon: 'wallet', moduleKey: 'cashRegister' },
    { id: 'overdue', label: 'מעקב איחורים', icon: 'clockAlert', moduleKey: 'overdue' },
    { id: 'maintenance', label: 'תקלות ותחזוקה', icon: 'wrench', moduleKey: 'maintenance' },
    { id: 'watchlist', label: 'רשימת אזהרה', icon: 'shieldAlert', moduleKey: 'watchlist' },
    { id: 'auditLog', label: 'יומן פעילות', icon: 'activity', moduleKey: 'auditLog' },
    { id: 'themes', label: 'ערכות נושא', icon: 'palette', moduleKey: 'themes' },
    { id: 'adminSettings', label: 'הגדרות מנהל', icon: 'gear', adminOnly: true, hideFromNav: true }
  ];

  const OPTIONAL_MODULES_META = [
    {
      key: 'revenue',
      pageId: 'revenue',
      title: 'סכום והכנסות (יומי / שבועי / חודשי)',
      desc: 'סיכום הכנסות כללי לפי יום, שבוע, חודש או טווח תאריכים, פילוח לפי סוג כלי, יתרות פתוחות וייצוא לאקסל.',
      icon: 'revenue'
    },
    {
      key: 'themes',
      pageId: 'themes',
      title: 'ערכות נושא לאתר',
      desc: 'בחירת צבעים ועיצוב למערכת (כחול מודרני, טורקיז הנגב, ירוק, סגול, שקיעה ומצב כהה מלא) לכל המכשירים.',
      icon: 'palette'
    },
    {
      key: 'maintenance',
      pageId: 'maintenance',
      title: 'ניהול תקלות ותחזוקה (מוסך)',
      desc: 'פתיחת קריאות תקלה לכלים (פנצ׳ר, בלמים, סוללה), מעקב עלויות תיקון והחזרה לפעילות בלחיצה אחת.',
      icon: 'wrench'
    },
    {
      key: 'overdue',
      pageId: 'overdue',
      title: 'מעקב איחורים ותזכורת WhatsApp',
      desc: 'מציג אוטומטית כלים שנמצאים בחוץ מעבר לזמן שהגדרת, עם כפתור חיוג ושליחת תזכורת ווטסאפ מוכנה.',
      icon: 'clockAlert'
    },
    {
      key: 'watchlist',
      pageId: 'watchlist',
      title: 'רשימת אזהרה / לקוחות חסומים',
      desc: 'סימון לקוחות בעייתיים עם סיבת אזהרה/חסימה, והקפצת התראה אוטומטית כשמקלידים את ת.ז שלהם בהזמנה חדשה.',
      icon: 'shieldAlert'
    },
    {
      key: 'auditLog',
      pageId: 'auditLog',
      title: 'יומן פעילות עובדים',
      desc: 'תיעוד אוטומטי של מי פתח/סגר הזמנה, מי סימן תשלום, מי מחק רשומה ומי שינה הגדרות.',
      icon: 'activity'
    },
    {
      key: 'cashRegister',
      pageId: 'cashRegister',
      title: 'קופה וסיכום משמרת (אמצעי תשלום)',
      desc: 'שיוך אמצעי תשלום להזמנות (מזומן, אשראי, ביט, פייבוקס, העברה) וסיכום קופה מהיר לסוף יום.',
      icon: 'wallet'
    }
  ];

  const SITE_THEMES = [
    { id: 'default', name: 'כחול-כהה מודרני (ברירת מחדל)', side: '#0f172a', pill: 'linear-gradient(90deg,#06b6d4,#2563eb)', bg: '#f4f7fb', card: '#ffffff' },
    { id: 'teal', name: 'טורקיז הנגב', side: '#134e4a', pill: 'linear-gradient(90deg,#14b8a6,#0d9488)', bg: '#f0fdfa', card: '#ffffff' },
    { id: 'emerald', name: 'ירוק אקו רענן', side: '#064e3b', pill: 'linear-gradient(90deg,#22c55e,#15803d)', bg: '#f2fbf5', card: '#ffffff' },
    { id: 'purple', name: 'סגול יוקרתי', side: '#2e1065', pill: 'linear-gradient(90deg,#a855f7,#6366f1)', bg: '#f8f5ff', card: '#ffffff' },
    { id: 'sunset', name: 'שקיעה מדברית', side: '#431407', pill: 'linear-gradient(90deg,#f97316,#ea580c)', bg: '#fff8f3', card: '#ffffff' },
    { id: 'dark', name: 'מצב כהה מלא (Dark Mode)', side: '#020617', pill: 'linear-gradient(90deg,#06b6d4,#3b82f6)', bg: '#0b1120', card: '#111c33' }
  ];

  const state = {
    user: null,
    currentView: 'home',
    gridApi: null,
    modalGridApi: null,
    vehiclesCache: [],
    vehicleTypesCache: [],
    clientsCache: [],
    serverClockOffsetMs: 0,
    mainTimerId: null,
    modalTimerId: null,
    priceChart: null,
    enabledModules: {
      revenue: false,
      themes: false,
      maintenance: false,
      overdue: false,
      watchlist: false,
      auditLog: false,
      cashRegister: false
    },
    siteTheme: 'default',
    overdueThresholdHours: 3,
    adminSettingsTab: 'modules',
    branding: {
      businessName: 'כלי רכב הנגב',
      businessSubtitle: 'מערכת ניהול צי',
      logoUrl: '/assets/logo_anegev.svg',
      configured: false
    }
  };

  function getBusinessName() {
    return state.branding?.businessName || 'כלי רכב הנגב';
  }

  function getBusinessLogoUrl() {
    return state.branding?.logoUrl || '/assets/logo_anegev.svg';
  }

  function applyBrandingToPortal(branding) {
    if (branding) {
      state.branding = { ...state.branding, ...branding };
      window.SITE_BRANDING = state.branding;
    }
    const name = getBusinessName();
    const sub = state.branding?.businessSubtitle || 'מערכת ניהול צי';
    const logo = getBusinessLogoUrl();

    applyBrandingFavicon(logo);

    const loginLogo = document.getElementById('loginLogoImg');
    if (loginLogo) {
      loginLogo.src = logo;
      loginLogo.alt = name;
    }
    const loginHeading = document.getElementById('loginHeading');
    if (loginHeading) {
      loginHeading.textContent = `כניסה למערכת — ${name}`;
    }

    const brandTitle = document.getElementById('sidebarBrandTitle');
    if (brandTitle) brandTitle.textContent = name;
    const brandSub = document.getElementById('sidebarBrandSub');
    if (brandSub) brandSub.textContent = sub;
    const brandIcon = document.getElementById('sidebarBrandIcon');
    if (brandIcon) {
      if (logo && logo !== '/assets/logo_anegev.svg') {
        brandIcon.innerHTML = `<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" class="sidebar-brand-logo-img">`;
      } else {
        brandIcon.innerHTML = ICONS.car;
      }
    }

    const def = PAGE_DEFS.find((p) => p.id === state.currentView);
    if (def && state.user) {
      document.title = `${def.label} | ${name}`;
    } else {
      document.title = name;
    }
  }

  function applySiteTheme(themeId) {
    const t = themeId || 'default';
    state.siteTheme = t;
    if (t === 'default') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', t);
    }
  }

  async function loadModulesConfig() {
    try {
      const cfg = await apiFetch('/api/modules');
      if (cfg && cfg.enabledModules) {
        state.enabledModules = { ...state.enabledModules, ...cfg.enabledModules };
      }
      if (cfg && cfg.siteTheme) applySiteTheme(cfg.siteTheme);
      if (cfg && cfg.overdueThresholdHours) state.overdueThresholdHours = Number(cfg.overdueThresholdHours) || 3;
    } catch {}
  }

  // ---------- DOM REFS ----------
  const loginScreen = document.getElementById('loginScreen');
  const pendingScreen = document.getElementById('pendingScreen');
  const googleLoginBtn = document.getElementById('googleLoginBtn');
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const loginError = document.getElementById('loginError');
  const portalShell = document.getElementById('portalShell');
  const sidebar = document.getElementById('sidebar');
  const sidebarNav = document.getElementById('sidebarNav');
  const topTitle = document.getElementById('topTitle');
  const mainContent = document.getElementById('mainContent');
  const appModal = document.getElementById('appModal');
  const appModalContent = document.getElementById('appModalContent');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');

  document.getElementById('logoutIconSlot').innerHTML = ICONS.logout;
  document.getElementById('logoutIconMobileSlot').innerHTML = ICONS.logout;
  document.getElementById('sidebarBrandIcon').innerHTML = ICONS.car;
  document.getElementById('sidebarGearIcon').innerHTML = ICONS.gear;
  document.getElementById('topSearchIcon').innerHTML = ICONS.search;
  document.getElementById('topBellIcon').innerHTML = ICONS.bell;

  function formatHebrewToday() {
    try {
      return new Intl.DateTimeFormat('he-IL', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString('he-IL');
    }
  }
  document.getElementById('topDatePill').textContent = formatHebrewToday();

  const globalSearchInput = document.getElementById('globalSearchInput');
  globalSearchInput.addEventListener('input', () => {
    const val = globalSearchInput.value;
    const localBox = document.getElementById('filter-text-box');
    if (localBox) localBox.value = val;
    if (state.gridApi) {
      state.gridApi.setGridOption('quickFilterText', val);
    }
  });
  globalSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.currentView === 'home' && globalSearchInput.value.trim()) {
      const q = globalSearchInput.value.trim();
      navigate('vehicles');
      setTimeout(() => {
        const localBox = document.getElementById('filter-text-box');
        if (localBox) localBox.value = q;
        if (state.gridApi) state.gridApi.setGridOption('quickFilterText', q);
      }, 350);
    }
  });

  document.getElementById('topBellBtn').addEventListener('click', async () => {
    try {
      const kpi = await apiFetch('/api/dashboard');
      Swal.fire({
        title: 'סטטוס הצי כרגע',
        html: `
          <div dir="rtl" style="text-align:right;line-height:1.9;font-size:15px;">
            <div><strong>כלים פנויים:</strong> ${kpi.available} מתוך ${kpi.total}</div>
            <div><strong>כלים עסוקים בחוץ:</strong> ${kpi.busy}</div>
            <div><strong>הזמנות פתוחות:</strong> ${kpi.openOrders}</div>
            <div><strong>הזמנות שנלקחו היום:</strong> ${kpi.todayOrders}</div>
          </div>
        `,
        icon: 'info',
        confirmButtonColor: '#2563eb',
        confirmButtonText: 'סגור'
      });
    } catch {}
  });

  const sidebarFooter = document.getElementById('sidebarFooter');
  function openAdminSettingsFromFooter() {
    if (canAccessPage('adminSettings')) {
      navigate('adminSettings');
    }
  }
  document.getElementById('sidebarSettingsBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    openAdminSettingsFromFooter();
  });
  if (sidebarFooter) {
    sidebarFooter.addEventListener('click', () => {
      if (state.user?.is_admin) openAdminSettingsFromFooter();
    });
  }

  // ---------- MODAL HELPERS ----------
  function openModal(title, html, sizeClass = '') {
    destroyModalGrid();
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    appModalContent.className = 'modal-content' + (sizeClass ? ' ' + sizeClass : '');
    appModal.classList.add('open');
  }

  function closeModal() {
    destroyModalGrid();
    appModal.classList.remove('open');
    modalBody.innerHTML = '';
  }

  function destroyMainGrid() {
    if (state.mainTimerId) {
      clearInterval(state.mainTimerId);
      state.mainTimerId = null;
    }
    if (state.gridApi) {
      try { state.gridApi.destroy(); } catch {}
      state.gridApi = null;
    }
  }

  function destroyModalGrid() {
    if (state.modalTimerId) {
      clearInterval(state.modalTimerId);
      state.modalTimerId = null;
    }
    if (state.modalGridApi) {
      try { state.modalGridApi.destroy(); } catch {}
      state.modalGridApi = null;
    }
  }

  // ---------- LIVE RENTAL TIMER & PRICE CALCULATOR ----------
  function parseLocalDateTimeMs(str) {
    if (!str || typeof str !== 'string') return 0;
    const ms = Date.parse(str.trim().replace(' ', 'T') + 'Z');
    return Number.isFinite(ms) ? ms : 0;
  }

  function syncServerClock(serverNowStr) {
    const serverMs = parseLocalDateTimeMs(serverNowStr);
    if (serverMs > 0) {
      state.serverClockOffsetMs = serverMs - Date.now();
    }
  }

  function getLiveServerNowMs() {
    return Date.now() + state.serverClockOffsetMs;
  }

  function formatElapsedDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (days > 0) {
      return `${days}d ${pad(hours)}:${pad(mins)}`;
    }
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }

  function lookupFrontendChartPrice(chart, kind, totalMinutes) {
    if (!chart || !Array.isArray(chart.rows) || !['gear', 'ebike', 'mia', 'scooter'].includes(kind)) {
      return null;
    }
    let prevMax = 0;
    for (const r of chart.rows) {
      const maxM = Number(r.maxMinutes || 0);
      if (maxM <= 0) continue;
      if (totalMinutes <= maxM) {
        const raw = String(r[kind] ?? '').trim();
        if (!raw || raw === '—' || raw === '-') return null;
        if (raw.includes('/')) {
          const parts = raw.split('/').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0);
          if (parts.length >= 2) {
            const mid = prevMax + Math.floor((maxM - prevMax) / 2);
            return totalMinutes <= mid ? parts[0] : parts[1];
          }
          if (parts.length === 1) return parts[0];
        }
        const num = Number(raw);
        return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
      }
      prevMax = maxM;
    }
    return null;
  }

  async function loadPriceChart() {
    try {
      state.priceChart = await apiFetch('/api/price-chart');
    } catch {}
    return state.priceChart;
  }

  function classifyVehiclePricing(type, name, hourPrice, dayPrice) {
    const t = String(type || '').toLowerCase();
    const n = String(name || '').toLowerCase();
    const hp = Number(hourPrice || 0);
    const dp = Number(dayPrice || 0);
    const cat = (k, defH, defD) => {
      const found = state.priceChart?.categories?.find((c) => c.key === k);
      return {
        hourPrice: hp || Number(found?.hourPrice) || defH,
        dayPrice: dp || Number(found?.dayPrice) || defD
      };
    };

    if (t.includes('מיה') || t.includes('mia') || n.includes('מיה') || n.includes('mia') || hp === 150) {
      return { kind: 'mia', ...cat('mia', 150, 300) };
    }
    if (t.includes('הילוכ') || t.includes('רגיל') || (!t && (n.includes('הילוכ') || n.includes('רגיל'))) || hp === 15) {
      return { kind: 'gear', ...cat('gear', 15, 70) };
    }
    if (t.includes('חשמל') || t.includes('אופנ') || t.includes('פאט') || (!t && (n.includes('חשמל') || n.includes('אופנ') || n.includes('פאט'))) || (hp === 30 && dp === 200)) {
      return { kind: 'ebike', ...cat('ebike', 30, 200) };
    }
    if (t.includes('קורקינט') || t.includes('קורינט') || n.includes('קורקינט') || n.includes('niu') || n.includes('נינבוט') || hp === 20) {
      return { kind: 'scooter', ...cat('scooter', 20, 100) };
    }
    return { kind: 'custom', hourPrice: hp || '', dayPrice: dp || '' };
  }

  function computeLiveItemPrice(item, nowMs) {
    const startMs = parseLocalDateTimeMs(item.date_start);
    const isReturned = Boolean(Number(item.returned || 0)) && Boolean(item.date_end);
    const endMs = isReturned ? parseLocalDateTimeMs(item.date_end) : nowMs;
    const elapsedMs = startMs > 0 && endMs > startMs ? endMs - startMs : 0;
    const totalMinutes = Math.max(1, Math.ceil(elapsedMs / 60000));

    const rType = item.rental_type || 'שעתי';
    const cls = classifyVehiclePricing(item.vehicle_type, item.vehicle_name, item.hourPrice, item.dayPrice);
    const catChart = state.priceChart?.categories?.find((c) => c.key === cls.kind);
    const isElectricBike = cls.kind === 'ebike';
    const isScooter = cls.kind === 'scooter';
    const effectiveHour = Number(cls.hourPrice || 0);
    const effectiveDayCap = Number(cls.dayPrice || 0);

    let amount = 0;
    if (rType === 'יומי' && effectiveDayCap > 0) {
      amount = Math.round(Math.max(1, Math.ceil(totalMinutes / (24 * 60))) * effectiveDayCap);
    } else if (rType === 'חודשי' && effectiveDayCap > 0) {
      amount = Math.round(Math.max(1, Math.ceil(totalMinutes / (30 * 24 * 60))) * effectiveDayCap * 30);
    } else {
      const fromChart = lookupFrontendChartPrice(state.priceChart, cls.kind, totalMinutes);
      if (fromChart !== null && (!item.hourPrice || !catChart || Number(item.hourPrice) === Number(catChart.hourPrice))) {
        amount = fromChart;
      } else if (effectiveHour > 0) {
        if (isScooter && effectiveHour === 20) {
          if (totalMinutes <= 60) {
            amount = 20;
          } else {
            const fullHours = Math.floor((totalMinutes - 1) / 60);
            const rem = totalMinutes - fullHours * 60;
            let add = 20;
            if (rem <= 10) add = 5;
            else if (rem <= 30) add = 10;
            else if (rem <= 40) add = 15;
            else add = 20;
            amount = fullHours * 20 + add;
          }
          if (effectiveDayCap > 0) {
            const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
            amount = extraDays === 0 ? Math.min(amount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
          }
        } else if (isElectricBike) {
          const blocks20 = Math.max(6, Math.ceil(totalMinutes / 20));
          amount = Math.round((blocks20 * effectiveHour) / 3);
          if (effectiveDayCap > 0) {
            const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
            amount = extraDays === 0 ? Math.min(amount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
          }
        } else {
          const blocks20 = Math.max(3, Math.ceil(totalMinutes / 20));
          amount = Math.round((blocks20 * effectiveHour) / 3);
          if (effectiveDayCap > 0) {
            const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
            amount = extraDays === 0 ? Math.min(amount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
          }
        }
      }
    }
    return { elapsedMs, amount, isReturned };
  }

  function getDefaultPricesForVehicle(type, name) {
    const cls = classifyVehiclePricing(type, name, 0, 0);
    return { hourPrice: cls.hourPrice, dayPrice: cls.dayPrice };
  }

  async function openPriceChartModal() {
    openModal(`מחירון שעות — ${getBusinessName()}`, `<div class="loading-inline"><div class="spinner"></div><div>טוען מחירון...</div></div>`, 'wide');
    const chart = await loadPriceChart();
    if (!chart) {
      closeModal();
      return showToast('שגיאה בטעינת המחירון', true);
    }

    let editMode = false;
    let draft = JSON.parse(JSON.stringify(chart));

    function fmtCell(v) {
      const s = String(v ?? '').trim();
      return !s || s === '—' || s === '-' ? '—' : `₪${s}`;
    }

    function renderChartBody() {
      const cats = draft.categories;
      const rows = draft.rows;

      if (!editMode) {
        modalBody.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
            <div style="color:#475569;font-size:14px;">
              מצב צפייה בלבד — החישוב בהזמנות הפתוחות והמילוי האוטומטי בכלי הרכב פועלים לפי טבלה זו.
            </div>
            <button type="button" class="menuButton" id="btnEnterEditPriceChart" style="background:#2563eb;">
              ${ICONS.edit}
              <span>עריכת מחירון</span>
            </button>
          </div>
          <div style="overflow-x:auto;max-height:470px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:10px;">
            <table class="excel-preview-table">
              <thead>
                <tr>
                  <th>זמן השכרה</th>
                  <th>${escapeHtml(cats[0].name)} (₪${cats[0].hourPrice}/שעה)</th>
                  <th>${escapeHtml(cats[1].name)} (₪${cats[1].hourPrice}/שעה)</th>
                  <th>${escapeHtml(cats[2].name)} (₪${cats[2].hourPrice}/שעה)</th>
                  <th>${escapeHtml(cats[3].name)} (₪${cats[3].hourPrice}/שעה)</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r) => `
                  <tr>
                    <td><strong>${escapeHtml(r.label)}</strong></td>
                    <td>${escapeHtml(fmtCell(r.gear))}</td>
                    <td>${escapeHtml(fmtCell(r.ebike))}</td>
                    <td>${escapeHtml(fmtCell(r.mia))}</td>
                    <td>${escapeHtml(fmtCell(r.scooter))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
        document.getElementById('btnEnterEditPriceChart').addEventListener('click', () => {
          draft = JSON.parse(JSON.stringify(state.priceChart || chart));
          editMode = true;
          renderChartBody();
        });
        return;
      }

      // EDIT MODE (only after clicking "עריכת מחירון")
      modalBody.innerHTML = `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:12px;">
          <div style="font-weight:700;font-size:14px;margin-bottom:8px;color:#0f172a;">תעריפי ברירת מחדל לפי סוג כלי (שעתי / יומי):</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:10px;">
            ${cats.map((c, idx) => `
              <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;">
                <div style="font-weight:600;font-size:13px;margin-bottom:6px;color:#1e293b;">${escapeHtml(c.name)}</div>
                <div style="display:flex;gap:6px;align-items:center;">
                  <label style="font-size:12px;color:#64748b;">שעה:
                    <input type="number" class="input_area pc-cat-hour" data-idx="${idx}" value="${c.hourPrice}" style="width:66px;padding:4px 6px;font-size:13px;">
                  </label>
                  <label style="font-size:12px;color:#64748b;">יום:
                    <input type="number" class="input_area pc-cat-day" data-idx="${idx}" value="${c.dayPrice}" style="width:66px;padding:4px 6px;font-size:13px;">
                  </label>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="overflow-x:auto;max-height:340px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:10px;">
          <table class="excel-preview-table" id="pcEditTable">
            <thead>
              <tr>
                <th>תיאור זמן השכרה</th>
                <th>עד (דקות)</th>
                <th>${escapeHtml(cats[0].name)}</th>
                <th>${escapeHtml(cats[1].name)}</th>
                <th>${escapeHtml(cats[2].name)}</th>
                <th>${escapeHtml(cats[3].name)}</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="pcEditTbody">
              ${rows.map((r, idx) => `
                <tr data-ridx="${idx}">
                  <td><input type="text" class="input_area pc-label" value="${escapeHtml(r.label)}" style="min-width:155px;padding:4px 7px;font-size:13px;"></td>
                  <td><input type="number" class="input_area pc-min" value="${r.maxMinutes}" style="width:72px;padding:4px 6px;font-size:13px;"></td>
                  <td><input type="text" class="input_area pc-gear" value="${escapeHtml(r.gear)}" style="width:74px;padding:4px 6px;font-size:13px;"></td>
                  <td><input type="text" class="input_area pc-ebike" value="${escapeHtml(r.ebike)}" style="width:74px;padding:4px 6px;font-size:13px;"></td>
                  <td><input type="text" class="input_area pc-mia" value="${escapeHtml(r.mia)}" style="width:74px;padding:4px 6px;font-size:13px;"></td>
                  <td><input type="text" class="input_area pc-scooter" value="${escapeHtml(r.scooter)}" style="width:86px;padding:4px 6px;font-size:13px;"></td>
                  <td><button type="button" class="cell-icon-btn pc-del-row" title="מחק שורה">${ICONS.delete}</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px;">
          <button type="button" class="menuButton" id="btnAddPcRow" style="background:#0e7490;padding:6px 14px;font-size:13.5px;">+ הוסף שורה</button>
          <label class="checkbox-row" style="font-size:13.5px;">
            <input type="checkbox" id="pcSyncVehiclesCb">
            <span>עדכן גם את המחיר לשעה/ליום בכל הכלים הקיימים ברשימה</span>
          </label>
        </div>

        <div class="modal-actions">
          <button type="button" class="actionsButton" id="btnSavePriceChart">שמור מחירון</button>
          <button type="button" class="secondaryButton" id="btnCancelEditPriceChart">ביטול</button>
          <button type="button" class="dangerButton" id="btnResetPriceChart">איפוס לברירת מחדל</button>
        </div>
      `;

      function collectDraftFromDom() {
        draft.categories.forEach((c, idx) => {
          const h = document.querySelector(`.pc-cat-hour[data-idx="${idx}"]`);
          const d = document.querySelector(`.pc-cat-day[data-idx="${idx}"]`);
          if (h) c.hourPrice = Number(h.value) || c.hourPrice;
          if (d) c.dayPrice = Number(d.value) || c.dayPrice;
        });
        draft.rows = Array.from(document.querySelectorAll('#pcEditTbody tr')).map((tr) => ({
          label: tr.querySelector('.pc-label').value.trim(),
          maxMinutes: Number(tr.querySelector('.pc-min').value) || 60,
          gear: tr.querySelector('.pc-gear').value.trim(),
          ebike: tr.querySelector('.pc-ebike').value.trim(),
          mia: tr.querySelector('.pc-mia').value.trim(),
          scooter: tr.querySelector('.pc-scooter').value.trim()
        }));
      }

      document.querySelectorAll('.pc-del-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          collectDraftFromDom();
          const idx = Number(btn.closest('tr').dataset.ridx);
          if (draft.rows.length <= 1) return showToast('המחירון חייב להכיל לפחות שורה אחת', true);
          draft.rows.splice(idx, 1);
          renderChartBody();
        });
      });

      document.getElementById('btnAddPcRow').addEventListener('click', () => {
        collectDraftFromDom();
        const lastMin = draft.rows.length ? Number(draft.rows[draft.rows.length - 1].maxMinutes || 60) : 60;
        draft.rows.push({ label: 'מדרגה חדשה', maxMinutes: lastMin + 20, gear: '', ebike: '', mia: '', scooter: '' });
        renderChartBody();
      });

      document.getElementById('btnCancelEditPriceChart').addEventListener('click', () => {
        draft = JSON.parse(JSON.stringify(state.priceChart || chart));
        editMode = false;
        renderChartBody();
      });

      document.getElementById('btnResetPriceChart').addEventListener('click', async () => {
        const c = await Swal.fire({
          title: 'איפוס מחירון',
          text: 'להחזיר את המחירון לברירת המחדל המקורית?',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#dc2626',
          confirmButtonText: 'כן, אפס',
          cancelButtonText: 'ביטול'
        });
        if (!c.isConfirmed) return;
        const res = await apiFetch('/api/price-chart', { method: 'PUT', body: { reset: true } });
        state.priceChart = res.chart;
        draft = JSON.parse(JSON.stringify(res.chart));
        editMode = false;
        renderChartBody();
        showToast('המחירון אופס לברירת המחדל');
      });

      document.getElementById('btnSavePriceChart').addEventListener('click', async () => {
        collectDraftFromDom();
        const syncVehicles = document.getElementById('pcSyncVehiclesCb')?.checked || false;
        try {
          const res = await apiFetch('/api/price-chart', {
            method: 'PUT',
            body: {
              categories: draft.categories,
              rows: draft.rows,
              syncVehicles
            }
          });
          state.priceChart = res.chart;
          draft = JSON.parse(JSON.stringify(res.chart));
          editMode = false;
          renderChartBody();
          showToast('המחירון נשמר בהצלחה!');
          if (syncVehicles && state.currentView === 'vehicles') {
            renderVehiclesView();
          }
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    renderChartBody();
  }

  function formatRateLabel(item) {
    const cls = classifyVehiclePricing(item.vehicle_type, item.vehicle_name, item.hourPrice, item.dayPrice);
    const hour = Number(cls.hourPrice || 0);
    const day = Number(cls.dayPrice || 0);
    const rType = item.rental_type || 'שעתי';
    if (rType === 'יומי' && day > 0) return `₪${day}/יום`;
    if (cls.kind === 'ebike') return `₪${hour || 30}/שעה (מינ׳ 60)`;
    if (hour > 0) return `₪${hour}/שעה`;
    if (day > 0) return `₪${day}/יום`;
    return 'ללא תעריף';
  }

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  appModal.addEventListener('click', (e) => {
    if (e.target === appModal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && appModal.classList.contains('open')) closeModal();
  });

  // Sidebar toggle (hamburger on sidebar for desktop rail + mobile drawer)
  const openMenuBtn = document.getElementById('openMenuBtn');
  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
  function syncHamburgerTitle() {
    const collapsed = document.body.classList.contains('sidebar-collapsed');
    if (sidebarToggleBtn) {
      sidebarToggleBtn.title = collapsed ? 'פתח תפריט' : 'כווץ תפריט';
    }
    if (openMenuBtn) {
      openMenuBtn.title = sidebar.classList.contains('mobile-open') ? 'סגור תפריט' : 'פתח תפריט';
    }
  }
  try {
    if (localStorage.getItem('hanegev_sidebar_closed') === '1' && window.innerWidth > 780) {
      document.body.classList.add('sidebar-collapsed');
    }
  } catch {}
  syncHamburgerTitle();

  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', () => {
      const collapsed = document.body.classList.toggle('sidebar-collapsed');
      try { localStorage.setItem('hanegev_sidebar_closed', collapsed ? '1' : '0'); } catch {}
      syncHamburgerTitle();
    });
  }
  if (openMenuBtn) {
    openMenuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
      syncHamburgerTitle();
    });
  }
  document.getElementById('closeMenuBtn').addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    syncHamburgerTitle();
  });
  document.getElementById('sidebarBrand').addEventListener('click', (e) => {
    e.preventDefault();
    navigate('home');
  });

  // ---------- AUTH ----------
  function configureLoginButtons(googleEnabled, googleOnly) {
    if (googleLoginBtn) googleLoginBtn.style.display = googleEnabled ? 'flex' : 'none';
    if (loginForm) loginForm.style.display = googleOnly ? 'none' : 'flex';
  }

  function showPendingScreen(pendingUser) {
    destroyMainGrid();
    document.body.classList.remove('portal-viewport-locked');
    state.user = null;
    portalShell.style.display = 'none';
    loginScreen.style.display = 'none';
    if (pendingScreen) pendingScreen.style.display = 'flex';
    const av = document.getElementById('pendingAvatar');
    if (av) {
      av.src = pendingUser?.avatar_url || getBusinessLogoUrl();
    }
    const nm = document.getElementById('pendingName');
    if (nm) nm.textContent = pendingUser?.display_name || 'משתמש חדש';
    const em = document.getElementById('pendingEmail');
    if (em) em.textContent = pendingUser?.email || '';
    const st = document.getElementById('pendingApprovalStatus');
    const reqBtn = document.getElementById('btnRequestApproval');
    if (pendingUser?.requested_approval) {
      if (st) st.innerHTML = '<strong style="color:#15803d;">✓ בקשתך נשלחה למנהל!</strong> ברגע שהמנהל יאשר אותך, לחץ/י על "בדוק אם אושרתי".';
      if (reqBtn) reqBtn.textContent = 'הבקשה נשלחה ✓';
    } else {
      if (st) st.textContent = 'שלח בקשה והמנהל יאשר אותך ישירות מתוך רשימת המשתמשים.';
      if (reqBtn) reqBtn.textContent = 'בקש אישור ממנהל';
    }
  }

  async function checkSession() {
    const b = await loadSiteBranding();
    applyBrandingToPortal(b);
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('authError');
    try {
      const data = await apiFetch('/api/auth/me');
      configureLoginButtons(Boolean(data.googleEnabled), Boolean(data.googleOnly));
      if (data.authenticated && data.user) {
        state.user = data.user;
        showPortal();
      } else if (data.pending && data.pendingUser) {
        showPendingScreen(data.pendingUser);
      } else {
        showLogin();
        if (data.blocked) {
          loginError.textContent = 'החשבון שלך הושבת ע"י מנהל המערכת.';
        } else if (authErr) {
          loginError.textContent = 'ההתחברות עם Google לא הושלמה — נסו שוב.';
          window.history.replaceState({}, '', '/');
        }
      }
    } catch {
      showLogin();
    }
  }

  function showLogin() {
    destroyMainGrid();
    document.body.classList.remove('portal-viewport-locked');
    state.user = null;
    portalShell.style.display = 'none';
    if (pendingScreen) pendingScreen.style.display = 'none';
    loginScreen.style.display = 'flex';
    document.title = getBusinessName();
    loginError.textContent = '';
    if (loginForm && loginForm.style.display !== 'none') loginUsername.focus();
  }

  async function showPortal() {
    loginScreen.style.display = 'none';
    if (pendingScreen) pendingScreen.style.display = 'none';
    portalShell.style.display = 'block';
    const dName = state.user?.display_name || 'משתמש';
    document.getElementById('topGreeting').textContent = `שלום, ${dName} • ברוך הבא למערכת`;
    document.getElementById('sidebarUserName').textContent = dName;
    document.getElementById('sidebarUserRole').textContent = state.user?.is_admin ? 'מנהל מערכת' : 'נציג השכרה';
    document.getElementById('sidebarUserAvatar').textContent = dName.trim().charAt(0) || 'מ';
    const isAdmin = Boolean(state.user?.is_admin);
    document.getElementById('sidebarSettingsBtn').style.display = isAdmin ? 'inline-flex' : 'none';
    if (sidebarFooter) {
      sidebarFooter.classList.toggle('is-admin-clickable', isAdmin);
      sidebarFooter.title = isAdmin ? 'הגדרות מנהל — ניהול מסכים, משתמשים ומיתוג' : '';
    }
    const [b] = await Promise.all([loadSiteBranding(), loadModulesConfig()]);
    applyBrandingToPortal(b);
    renderSidebar();
    loadPriceChart();
    const initial = getViewFromUrl();
    navigate(canAccessPage(initial) ? initial : getFirstAllowedView());

    // First-time onboarding popup for admin until business branding is configured
    if (isAdmin && !state.branding.configured) {
      setTimeout(() => openFirstTimeBrandingModal(), 350);
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: {
          username: loginUsername.value.trim(),
          password: loginPassword.value
        }
      });
      state.user = data.user;
      loginPassword.value = '';
      showPortal();
    } catch (err) {
      loginError.textContent = err.message || 'שגיאת התחברות';
    }
  });

  async function doLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    showLogin();
  }

  document.getElementById('logoutBtn').addEventListener('click', doLogout);
  document.getElementById('logoutBtnMobile').addEventListener('click', doLogout);
  document.getElementById('pendingLogoutBtn')?.addEventListener('click', doLogout);

  document.getElementById('joinCodeForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('joinCodeError');
    if (errEl) errEl.textContent = '';
    const code = document.getElementById('joinCodeInput').value.trim();
    try {
      const res = await apiFetch('/api/auth/join-with-code', {
        method: 'POST',
        body: { code }
      });
      if (res.user) {
        state.user = res.user;
        document.getElementById('joinCodeInput').value = '';
        showPortal();
      }
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
    }
  });

  document.getElementById('btnRequestApproval')?.addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth/request-approval', { method: 'POST' });
      const st = document.getElementById('pendingApprovalStatus');
      if (st) st.innerHTML = '<strong style="color:#15803d;">✓ בקשתך נשלחה למנהל!</strong> ברגע שהמנהל יאשר אותך, לחץ/י על "בדוק אם אושרתי".';
      document.getElementById('btnRequestApproval').textContent = 'הבקשה נשלחה ✓';
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('btnCheckApproved')?.addEventListener('click', () => {
    checkSession();
  });

  // ---------- NAVIGATION & PERMISSIONS ----------
  function canAccessPage(pageId) {
    if (!state.user) return false;
    const def = PAGE_DEFS.find((p) => p.id === pageId);
    if (!def) return false;
    if (def.moduleKey && !state.enabledModules[def.moduleKey]) return false;
    if (def.adminOnly) return Boolean(state.user.is_admin);
    if (state.user.is_admin || state.user.all_pages) return true;
    return Array.isArray(state.user.allowed_pages) && state.user.allowed_pages.includes(pageId);
  }

  function getFirstAllowedView() {
    const first = PAGE_DEFS.find((p) => !p.externalUrl && canAccessPage(p.id));
    return first ? first.id : 'home';
  }

  function getViewFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    if (v === 'modules' || v === 'users') {
      state.adminSettingsTab = v;
      return 'adminSettings';
    }
    if (v && PAGE_DEFS.some((p) => p.id === v && !p.externalUrl)) return v;
    const hash = window.location.hash.replace('#', '');
    if (hash === 'modules' || hash === 'users') {
      state.adminSettingsTab = hash;
      return 'adminSettings';
    }
    if (hash && PAGE_DEFS.some((p) => p.id === hash && !p.externalUrl)) return hash;
    return 'home';
  }

  function renderSidebar() {
    sidebarNav.innerHTML = '';
    for (const item of PAGE_DEFS) {
      if (item.hideFromNav || !canAccessPage(item.id)) continue;
      if (item.externalUrl) {
        const a = document.createElement('a');
        a.className = 'sidebarButton';
        a.href = item.externalUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.title = item.label;
        a.innerHTML = `${ICONS[item.icon]}<span>${item.label}</span>`;
        sidebarNav.appendChild(a);

        if (item.id === 'signatureForm') {
          const shareBtn = document.createElement('button');
          shareBtn.type = 'button';
          shareBtn.className = 'sidebarButton';
          shareBtn.id = 'sidebarShareQrBtn';
          shareBtn.title = 'שיתוף טופס (QR / WhatsApp)';
          const shareIcon = ICONS.share || ICONS.qr;
          shareBtn.innerHTML = `${shareIcon}<span>שיתוף טופס (QR / WhatsApp)</span>`;
          shareBtn.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
            openShareSignatureModal();
          });
          sidebarNav.appendChild(shareBtn);
        }
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sidebarButton' + (state.currentView === item.id ? ' sidebarSelcted' : '');
        btn.dataset.view = item.id;
        btn.title = item.label;
        btn.innerHTML = `${ICONS[item.icon]}<span>${item.label}</span>`;
        btn.addEventListener('click', () => navigate(item.id));
        sidebarNav.appendChild(btn);
      }
    }
  }

  function navigate(viewId) {
    if (!canAccessPage(viewId)) {
      viewId = getFirstAllowedView();
    }
    state.currentView = viewId;
    document.body.classList.add('portal-viewport-locked');
    mainContent.dataset.view = viewId;
    sidebar.classList.remove('mobile-open');
    destroyMainGrid();
    closeModal();

    const def = PAGE_DEFS.find((p) => p.id === viewId) || PAGE_DEFS[0];
    topTitle.textContent = def.label;
    document.title = `${def.label} | ${getBusinessName()}`;

    // Sync active highlight
    sidebarNav.querySelectorAll('.sidebarButton[data-view]').forEach((el) => {
      el.classList.toggle('sidebarSelcted', el.dataset.view === viewId);
    });
    if (sidebarFooter) {
      sidebarFooter.classList.toggle('is-active', viewId === 'adminSettings');
    }

    const newUrl = viewId === 'home' ? '/' : `/?view=${encodeURIComponent(viewId)}`;
    if (window.location.pathname + window.location.search !== newUrl) {
      window.history.replaceState({}, '', newUrl);
    }

    switch (viewId) {
      case 'home': return renderHomeView();
      case 'vehicles': return renderVehiclesView();
      case 'alfon': return renderAlfonView();
      case 'orders': return renderOrdersView('open');
      case 'lastOrdersLog': return renderOrdersView('closed');
      case 'ordersLog': return renderOrdersView('all');
      case 'signatureText': return renderSignatureTextView();
      case 'revenue': return renderRevenueView();
      case 'themes': return renderThemesView();
      case 'maintenance': return renderMaintenanceView();
      case 'overdue': return renderOverdueView();
      case 'watchlist': return renderWatchlistView();
      case 'auditLog': return renderAuditLogView();
      case 'cashRegister': return renderCashRegisterView();
      case 'adminSettings': return renderAdminSettingsView(state.adminSettingsTab || 'modules');
      case 'modules':
        state.adminSettingsTab = 'modules';
        return renderAdminSettingsView('modules');
      case 'users':
        state.adminSettingsTab = 'users';
        return renderAdminSettingsView('users');
      default: return renderHomeView();
    }
  }

  // ---------- HELPER: QUICK FILTER + EXPORT ----------
  function bindQuickFilter(inputId = 'filter-text-box') {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.addEventListener('input', () => {
      if (state.gridApi) {
        state.gridApi.setGridOption('quickFilterText', inp.value);
      }
    });
  }

  function exportGridToCsv(filename, columns) {
    if (!state.gridApi) return;
    const rows = [columns.map((c) => c.header)];
    state.gridApi.forEachNodeAfterFilterAndSort((node) => {
      const d = node.data || {};
      rows.push(columns.map((c) => (typeof c.get === 'function' ? c.get(d) : d[c.field] ?? '')));
    });
    downloadCsvFile(filename, rows);
    showToast('הקובץ יוצא בהצלחה');
  }

  function getSignatureFormUrl() {
    return `${window.location.origin}/signatureForm.php?branch=anegevUser&public=1`;
  }

  function normalizeIsraeliPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = '972' + digits.slice(1);
    return digits;
  }

  function buildQrDataUrl(text, size = 480) {
    if (typeof window.qrcode !== 'function') return '';
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const quiet = 2;
    const total = count + quiet * 2;
    const cell = Math.max(4, Math.floor(size / total));
    const dim = cell * total;
    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
    return canvas.toDataURL('image/png');
  }

  function printQrPoster(url, qrDataUrl) {
    const bizName = getBusinessName();
    const rawLogo = getBusinessLogoUrl();
    const logoUrl = rawLogo.startsWith('http') ? rawLogo : `${window.location.origin}${rawLogo}`;
    const win = window.open('', '_blank', 'width=820,height=960');
    if (!win) {
      showToast('הדפדפן חסם חלון קופץ — יש לאפשר חלונות קופצים להדפסה', true);
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>שלט QR להחתמה דיגיטלית | ${escapeHtml(bizName)}</title>
  <link rel="icon" href="${escapeHtml(logoUrl)}">
  <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; font-family: 'Rubik', Arial, sans-serif; background: #fff; color: #111; text-align: center; }
    .poster { max-width: 680px; margin: 0 auto; border: 4px solid #00b300; border-radius: 22px; padding: 36px 28px; }
    .logo { height: 96px; margin-bottom: 14px; }
    h1 { font-size: 36px; margin: 6px 0 8px 0; color: #050505; }
    .sub { font-size: 20px; color: #444; margin: 0 0 24px 0; }
    .qr-wrap { display: inline-block; padding: 18px; border: 3px solid #111; border-radius: 18px; background: #fff; margin-bottom: 24px; }
    .qr-wrap img { width: 340px; height: 340px; display: block; }
    .steps { display: flex; justify-content: center; gap: 18px; flex-wrap: wrap; margin: 10px 0 22px 0; }
    .step { background: #f3faf3; border: 1px solid #bce8bc; border-radius: 12px; padding: 12px 16px; min-width: 175px; font-size: 16px; font-weight: 600; }
    .step span { display: inline-block; width: 26px; height: 26px; line-height: 26px; border-radius: 50%; background: #00b300; color: #fff; margin-left: 6px; font-weight: 700; }
    .url-foot { font-size: 13px; color: #666; direction: ltr; word-break: break-all; margin-top: 10px; }
    .no-print { margin-top: 22px; }
    .print-btn { background: #00b300; color: #fff; border: none; border-radius: 8px; padding: 12px 28px; font-size: 17px; font-weight: 700; font-family: inherit; cursor: pointer; }
    @media print { .no-print { display: none; } body { padding: 8px; } }
  </style>
</head>
<body>
  <div class="poster">
    <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(bizName)}" class="logo" style="max-width:260px;object-fit:contain;">
    <div style="font-size:22px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(bizName)}</div>
    <h1>סרקו לחתימה על טופס ההשכרה</h1>
    <p class="sub">טופס החתמה דיגיטלי מהיר — ישר מהטלפון שלכם</p>
    <div class="qr-wrap">
      <img src="${qrDataUrl}" alt="QR טופס החתמה">
    </div>
    <div class="steps">
      <div class="step"><span>1</span>כוונו את מצלמת הטלפון לקוד</div>
      <div class="step"><span>2</span>מלאו פרטים, צלמו ת"ז וחתמו</div>
      <div class="step"><span>3</span>שלחו והציגו לנציג בדלפק</div>
    </div>
    <div class="url-foot">${escapeHtml(url)}</div>
  </div>
  <div class="no-print">
    <button class="print-btn" onclick="window.print()">הדפס שלט / שמור כ-PDF</button>
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 450));</script>
</body>
</html>`);
    win.document.close();
  }

  async function openShareSignatureModal(prefillPhone = '') {
    const sigUrl = getSignatureFormUrl();
    const qrDataUrl = buildQrDataUrl(sigUrl, 520);
    const defaultMsg = `שלום! לצורך השכרת הכלי ב"${getBusinessName()}", אנא מלא/י וחתום/י על טופס ההחתמה הדיגיטלי בקישור הבא:\n${sigUrl}`;

    let clients = state.clientsCache;
    if (!clients || !clients.length) {
      try {
        clients = await apiFetch('/api/clients');
        state.clientsCache = clients;
      } catch {
        clients = [];
      }
    }

    const clientPhoneOptions = clients
      .filter((c) => c.phone)
      .map((c) => `<option value="${escapeHtml(c.phone)}">${escapeHtml(`${c.name} ${c.family} (${c.tz || ''})`)}</option>`)
      .join('');

    openModal('שיתוף טופס החתמה — QR ו-WhatsApp', `
      <div class="share-grid">
        <div class="share-panel">
          <h3>קוד QR לסריקה בדלפק</h3>
          <div class="qr-preview-box">
            <div class="qr-canvas-frame">
              ${qrDataUrl ? `<img src="${qrDataUrl}" alt="קוד QR לטופס החתמה">` : '<div style="padding:40px;color:#888;">טוען QR...</div>'}
            </div>
            <div class="share-url-row">
              <input type="text" id="shareSigUrlInput" class="share-url-input" readonly value="${escapeHtml(sigUrl)}">
              <button type="button" class="menuButton" id="btnCopySigUrl" style="padding:7px 14px;">העתק</button>
            </div>
            <div class="share-btn-stack">
              <button type="button" class="actionsButton" id="btnPrintQrPoster" style="margin:0;">הדפס שלט QR לדלפק</button>
              <button type="button" class="menuButton" id="btnDownloadQrPng" style="background:#16698c;">הורד תמונת QR</button>
            </div>
          </div>
        </div>

        <div class="share-panel">
          <h3>שליחה ישירה ב-WhatsApp</h3>
          <datalist id="shareClientsPhones">${clientPhoneOptions}</datalist>
          <div class="field-group" style="margin-bottom:14px;">
            <label class="field-label" for="waPhoneInput">טלפון לקוח (אופציונלי — ניתן גם לבחור איש קשר בתוך וואטסאפ)</label>
            <input type="tel" id="waPhoneInput" class="input_area" list="shareClientsPhones" value="${escapeHtml(prefillPhone)}" placeholder="למשל 050-1234567" dir="ltr" style="text-align:right;">
          </div>
          <div class="field-group" style="margin-bottom:14px;">
            <label class="field-label" for="waMessageInput">הודעה ללקוח</label>
            <textarea id="waMessageInput" class="share-textarea">${escapeHtml(defaultMsg)}</textarea>
          </div>
          <button type="button" class="whatsapp-btn" id="btnSendWhatsapp">
            <span>שלח טופס ב-WhatsApp</span>
          </button>
          <div style="margin-top:10px;text-align:center;">
            <a href="/signatureForm.php?branch=anegevUser" target="_blank" rel="noopener noreferrer" style="color:#16698c;font-size:14px;">פתח טופס החתמה בחלון חדש &larr;</a>
          </div>
        </div>
      </div>
    `, 'wide');

    document.getElementById('btnCopySigUrl').addEventListener('click', async () => {
      const inp = document.getElementById('shareSigUrlInput');
      try {
        await navigator.clipboard.writeText(sigUrl);
      } catch {
        inp.select();
        document.execCommand('copy');
      }
      showToast('קישור טופס ההחתמה הועתק!');
    });

    document.getElementById('btnPrintQrPoster').addEventListener('click', () => {
      if (!qrDataUrl) return showToast('שגיאה ביצירת קוד QR', true);
      printQrPoster(sigUrl, qrDataUrl);
    });

    document.getElementById('btnDownloadQrPng').addEventListener('click', () => {
      if (!qrDataUrl) return showToast('שגיאה ביצירת קוד QR', true);
      const a = document.createElement('a');
      a.href = qrDataUrl;
      a.download = `QR_טופס_החתמה_${getBusinessName().replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('תמונת ה-QR הורדה בהצלחה');
    });

    document.getElementById('btnSendWhatsapp').addEventListener('click', () => {
      const rawPhone = document.getElementById('waPhoneInput').value.trim();
      const intlPhone = normalizeIsraeliPhone(rawPhone);
      const msg = document.getElementById('waMessageInput').value.trim() || defaultMsg;
      const waUrl = intlPhone
        ? `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  // =========================================================================
  // VIEW 1: דף הבית (BRANDED OPERATIONAL DASHBOARD)
  // =========================================================================
  async function renderHomeView() {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען נתונים...</div></div>`;
    try {
      const kpi = await apiFetch('/api/dashboard');
      if (kpi.serverNow) syncServerClock(kpi.serverNow);
      const availPct = kpi.total > 0
        ? (kpi.available < kpi.total ? Math.min(99, Math.round((kpi.available / kpi.total) * 100)) : 100)
        : 100;
      const openList = kpi.openOrdersList || [];
      const fleetByType = kpi.fleetByType || [];
      const alerts = kpi.alerts || {};
      const ordersById = new Map(openList.map((o) => [o.id, o]));
      const nowMs = getLiveServerNowMs();

      const openOrdersHtml = openList.length === 0
        ? `
          <div class="dash-empty-box">
            <div style="font-size:15.5px;font-weight:600;color:var(--text-main);margin-bottom:6px;">אין השכרות פתוחות כרגע</div>
            <div style="font-size:13.5px;margin-bottom:14px;">כל הכלים הפעילים פנויים ומוכנים להשכרה.</div>
            <button type="button" class="dash-qa-btn primary" id="dashEmptyNewOrderBtn">+ פתיחת הזמנה חדשה</button>
          </div>
        `
        : `
          <div class="dash-open-list">
            ${openList.map((o) => {
              const startMs = parseLocalDateTimeMs(o.date);
              const elapsed = formatElapsedDuration(Math.max(0, nowMs - startMs));
              const payBadge = o.paymentStatus === 'paid'
                ? '<span class="status-badge green">שולם</span>'
                : o.paymentStatus === 'partial'
                  ? '<span class="status-badge amber">שולם חלקית</span>'
                  : '<span class="status-badge red">טרם שולם</span>';
              const activeItems = (o.itemsPricing || []).filter((it) => !it.returned);
              const chipsHtml = activeItems.length > 0
                ? activeItems.map((it) => {
                    const label = (it.vehicle_type || it.vehicle_name || 'כלי').trim();
                    const plate = (it.vehicle_num || '').trim();
                    return `<span class="dash-vehicle-chip">${plate ? `<span class="dash-vehicle-chip-plate">${escapeHtml(plate)}</span>` : ''}<span>${escapeHtml(label)}</span></span>`;
                  }).join('')
                : `<span class="dash-vehicle-chip">${escapeHtml(o.vehicleTypesAndCounts || `${o.count} כלים`)}</span>`;
              return `
                <div class="dash-order-row">
                  <div style="min-width:0;">
                    <div class="dash-order-client">
                      #${o.id} — ${escapeHtml(o.nameClient || 'לקוח')}
                      ${o.phone ? `<span style="font-weight:400;font-size:12.5px;color:var(--text-secondary);margin-right:6px;">${escapeHtml(o.phone)}</span>` : ''}
                    </div>
                    <div class="dash-vehicles-out-row">${chipsHtml}</div>
                  </div>
                  <div class="dash-order-right">
                    <span class="live-timer-badge" data-home-timer-id="${o.id}">${elapsed}</span>
                    <strong style="font-size:15px;color:var(--text-main);" data-home-amount-id="${o.id}">₪${Math.round(o.calculatedTotal || 0)}</strong>
                    ${payBadge}
                    <button type="button" class="menuButton dash-open-detail-btn" data-order-id="${o.id}" style="margin:0;padding:6px 12px;font-size:13px;">פירוט / החזרה</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;

      const fleetHtml = fleetByType.length === 0
        ? '<div style="color:var(--text-muted);font-size:13.5px;">אין כלים פעילים להצגה</div>'
        : fleetByType.map((c) => {
            const pct = c.total > 0 ? Math.round((c.available / c.total) * 100) : 0;
            const barColor = pct >= 50 ? '#16a34a' : pct > 0 ? '#f59e0b' : '#dc2626';
            return `
              <div class="bar-row">
                <div class="bar-row-head">
                  <span><strong>${escapeHtml(c.label)}</strong></span>
                  <span><strong style="color:${barColor};">${c.available}</strong> פנויים מתוך ${c.total}</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${pct}%;background:${barColor};"></div>
                </div>
              </div>
            `;
          }).join('');

      const alertsHtml = (alerts.overdueCount > 0 || alerts.openMaintenanceCount > 0)
        ? `
          <div class="dash-alerts-row">
            ${alerts.overdueCount > 0 ? `<span class="status-badge red" style="cursor:pointer;" id="dashOverdueBadge">⚠️ ${alerts.overdueCount} כלים בחוץ מעל ${alerts.overdueThresholdHours} שעות</span>` : ''}
            ${alerts.openMaintenanceCount > 0 ? `<span class="status-badge amber" style="cursor:pointer;" id="dashMaintBadge">🔧 ${alerts.openMaintenanceCount} תקלות תחזוקה פתוחות</span>` : ''}
          </div>
        `
        : '';

      mainContent.innerHTML = `
        <section class="dash-brand-banner">
          <div class="dash-brand-left">
            <div class="dash-logo-frame">
              <img src="${escapeHtml(getBusinessLogoUrl())}" alt="${escapeHtml(getBusinessName())}">
            </div>
            <div>
              <h2 class="dash-brand-title">${escapeHtml(getBusinessName())}</h2>
              <div class="dash-brand-sub">שלום ${escapeHtml(state.user?.display_name || '')} • ${escapeHtml(state.branding?.businessSubtitle || 'מערכת ניהול צי')}</div>
            </div>
          </div>
          <div class="dash-quick-actions">
            <button type="button" class="dash-qa-btn primary" id="dashNewOrderBtn">+ הזמנה חדשה</button>
            <a href="/signatureForm.php?branch=anegevUser" target="_blank" rel="noopener noreferrer" class="dash-qa-btn navy">
              ${ICONS.fileText}
              <span>טופס החתמה ללקוח</span>
            </a>
            <button type="button" class="dash-qa-btn green" id="homeShareQrBtn">
              ${ICONS.whatsapp}
              <span>QR / WhatsApp</span>
            </button>
            <button type="button" class="dash-qa-btn" id="dashPriceChartBtn">
              ${ICONS.list}
              <span>מחירון שעות</span>
            </button>
          </div>
        </section>

        <section class="kpi-grid">
          <div class="kpi-card" data-go="vehicles">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle blue">${ICONS.car}</div>
              <div class="kpi-label">סה"כ כלים</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.total}</div>
            </div>
          </div>

          <div class="kpi-card" data-go="vehicles">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle green">${ICONS.car}</div>
              <div class="kpi-label">כלים פנויים</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.available}</div>
              <div class="kpi-sub-green">${availPct}% פנוי</div>
            </div>
          </div>

          <div class="kpi-card" data-go="orders">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle slate">${ICONS.carOff}</div>
              <div class="kpi-label">כלים עסוקים</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.busy}</div>
            </div>
          </div>

          <div class="kpi-card" data-go="vehicles">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle gray">${ICONS.ban}</div>
              <div class="kpi-label">לא פעילים</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.inactive}</div>
            </div>
          </div>

          <div class="kpi-card" data-go="orders">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle sky">${ICONS.fileText}</div>
              <div class="kpi-label">הזמנות פתוחות</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.openOrders}</div>
            </div>
          </div>

          <div class="kpi-card" data-go="ordersLog">
            <div class="kpi-card-top">
              <div class="kpi-icon-circle indigo">${ICONS.calendar}</div>
              <div class="kpi-label">הזמנות שנלקחו היום</div>
            </div>
            <div class="kpi-value-row">
              <div class="kpi-value">${kpi.todayOrders}</div>
            </div>
          </div>
        </section>

        <section class="dash-main-grid">
          <div class="panel-box">
            <div class="dash-panel-head">
              <h3>השכרות פתוחות כרגע <span class="dash-count-pill">${kpi.openOrders}</span></h3>
              <button type="button" class="cell-link-btn" id="dashGoAllOrdersBtn">לכל ההזמנות הפתוחות &larr;</button>
            </div>
            ${openOrdersHtml}
          </div>

          <div class="panel-box">
            <div class="dash-panel-head">
              <h3>זמינות הצי לפי סוג כלי</h3>
              <button type="button" class="cell-link-btn" id="dashGoVehiclesBtn">לרשימת הכלים &larr;</button>
            </div>
            <div class="dash-fleet-scroll">
              ${fleetHtml}
              ${alertsHtml}
            </div>
          </div>
        </section>
      `;

      mainContent.querySelectorAll('.kpi-card[data-go]').forEach((card) => {
        card.addEventListener('click', () => {
          const target = card.dataset.go;
          if (canAccessPage(target)) navigate(target);
        });
      });

      const openNewOrder = () => {
        if (canAccessPage('orders')) {
          openAddOrderModal();
        }
      };
      document.getElementById('dashNewOrderBtn')?.addEventListener('click', openNewOrder);
      document.getElementById('dashEmptyNewOrderBtn')?.addEventListener('click', openNewOrder);
      document.getElementById('homeShareQrBtn')?.addEventListener('click', () => openShareSignatureModal());
      document.getElementById('dashPriceChartBtn')?.addEventListener('click', () => openPriceChartModal());
      document.getElementById('dashGoAllOrdersBtn')?.addEventListener('click', () => { if (canAccessPage('orders')) navigate('orders'); });
      document.getElementById('dashGoVehiclesBtn')?.addEventListener('click', () => { if (canAccessPage('vehicles')) navigate('vehicles'); });
      document.getElementById('dashGoRevenueBtn')?.addEventListener('click', () => { if (canAccessPage('revenue')) navigate('revenue'); });
      document.getElementById('dashOverdueBadge')?.addEventListener('click', () => {
        if (canAccessPage('overdue')) navigate('overdue');
        else if (canAccessPage('orders')) navigate('orders');
      });
      document.getElementById('dashMaintBadge')?.addEventListener('click', () => {
        if (canAccessPage('maintenance')) navigate('maintenance');
        else if (canAccessPage('vehicles')) navigate('vehicles');
      });

      mainContent.querySelectorAll('.dash-open-detail-btn').forEach((btn) => {
        btn.addEventListener('click', () => openOrderDetailModal(Number(btn.dataset.orderId), 'home'));
      });

      // Live 1-second timer for open orders displayed on dashboard
      if (openList.length > 0) {
        if (state.mainTimerId) clearInterval(state.mainTimerId);
        state.mainTimerId = setInterval(() => {
          const liveNow = getLiveServerNowMs();
          document.querySelectorAll('[data-home-timer-id]').forEach((el) => {
            const ord = ordersById.get(Number(el.dataset.homeTimerId));
            if (!ord) return;
            const sMs = parseLocalDateTimeMs(ord.date);
            el.textContent = formatElapsedDuration(Math.max(0, liveNow - sMs));
          });
          document.querySelectorAll('[data-home-amount-id]').forEach((el) => {
            const ord = ordersById.get(Number(el.dataset.homeAmountId));
            if (!ord || !Array.isArray(ord.itemsPricing)) return;
            let sum = 0;
            for (const it of ord.itemsPricing) {
              if (it.paid && Number(it.paid_amount) > 0) sum += Number(it.paid_amount);
              else sum += computeLiveItemPrice(it, liveNow).amount;
            }
            el.textContent = `₪${sum}`;
          });
        }, 1000);
      }
    } catch (err) {
      mainContent.innerHTML = `<div class="home-hero-card"><p style="color:#dc2626">${escapeHtml(err.message)}</p></div>`;
    }
  }

  // =========================================================================
  // VIEW 2: רשימת כלי רכב (VEHICLES)
  // =========================================================================
  async function renderVehiclesView() {
    mainContent.innerHTML = `
      <div class="view-toolbar">
        <div class="button_mane">
          <button type="button" class="menuButton" id="btnAddVehicle">+ הוספת נתון חדש</button>
          <button type="button" class="menuButton" id="btnManageTypes">+ ניהול סוגי כלים</button>
          <button type="button" class="menuButton" id="btnPriceChart" style="background:#16698c;">מחירון שעות</button>
          <button type="button" class="menuButton" id="btnImportVehicles">ייבוא מאקסל</button>
          <button type="button" class="menuButton" id="btnExportVehicles">יצוא לאקסל</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">מסנן מהיר:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="סינון מהיר">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    const [vehicles, types] = await Promise.all([
      apiFetch('/api/vehicles'),
      apiFetch('/api/vehicle-types')
    ]);
    state.vehiclesCache = vehicles;
    state.vehicleTypesCache = types;

    const columnDefs = [
      {
        headerName: 'פירוט תנועות',
        field: '_movements',
        width: 138,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-link-btn';
          btn.textContent = 'הצג תנועות כלי';
          btn.addEventListener('click', () => openVehicleMovementsModal(params.data));
          return btn;
        }
      },
      {
        headerName: 'מספר כלי',
        field: 'num',
        width: 135,
        checkboxSelection: true,
        headerCheckboxSelection: true,
        editable: true
      },
      { headerName: 'שם כלי', field: 'name', width: 150, editable: true },
      {
        headerName: 'סוג',
        field: 'type',
        width: 145,
        editable: true,
        cellEditor: 'agSelectCellEditor',
        cellEditorParams: () => ({
          values: ['', ...state.vehicleTypesCache.map((t) => t.name)]
        })
      },
      {
        headerName: 'פנוי',
        field: 'available',
        width: 90,
        filter: 'agSetColumnFilter',
        cellRenderer: (params) => {
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = Boolean(params.value);
          cb.disabled = true;
          cb.style.width = '17px';
          cb.style.height = '17px';
          cb.style.marginTop = '10px';
          return cb;
        }
      },
      {
        headerName: 'מוגבל?',
        field: 'limited',
        width: 100,
        cellRenderer: (params) => {
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = Boolean(params.value);
          cb.style.width = '17px';
          cb.style.height = '17px';
          cb.style.marginTop = '10px';
          cb.style.cursor = 'pointer';
          cb.addEventListener('change', async () => {
            try {
              await apiFetch(`/api/vehicles/${params.data.id}`, {
                method: 'PUT',
                body: { limited: cb.checked ? 1 : 0 }
              });
              params.data.limited = cb.checked ? 1 : 0;
              showToast('עודכן בהצלחה');
            } catch (err) {
              cb.checked = !cb.checked;
              showToast(err.message, true);
            }
          });
          return cb;
        }
      },
      {
        headerName: 'סטטוס',
        field: 'status',
        width: 100,
        editable: true,
        cellEditor: 'agSelectCellEditor',
        cellEditorParams: { values: ['פעיל', 'לא פעיל'] }
      },
      { headerName: 'מחיר לשעה', field: 'hourPrice', width: 105, editable: true, filter: 'agNumberColumnFilter' },
      { headerName: 'מחיר ליום', field: 'dayPrice', width: 105, editable: true, filter: 'agNumberColumnFilter' },
      { headerName: 'הערות', field: 'remarks', width: 145, editable: true },
      {
        headerName: 'החזר כלי',
        field: '_return',
        width: 85,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-icon-btn';
          btn.title = 'החזר כלי';
          btn.innerHTML = ICONS.returnVehicle;
          btn.addEventListener('click', () => handleReturnVehicle(params.data));
          return btn;
        }
      },
      {
        headerName: 'מחיקה',
        field: '_del',
        width: 80,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-icon-btn';
          btn.title = 'מחיקה';
          btn.innerHTML = ICONS.delete;
          btn.addEventListener('click', () => handleDeleteVehicle(params.data));
          return btn;
        }
      }
    ];

    const gridOptions = {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: vehicles,
      columnDefs,
      rowSelection: 'multiple',
      suppressRowClickSelection: true,
      defaultColDef: {
        sortable: true,
        filter: true,
        resizable: true,
        wrapHeaderText: true,
        autoHeaderHeight: true
      },
      onCellValueChanged: async (event) => {
        try {
          const updated = await apiFetch(`/api/vehicles/${event.data.id}`, {
            method: 'PUT',
            body: { [event.colDef.field]: event.newValue }
          });
          if (event.colDef.field === 'type' && updated) {
            event.data.hourPrice = updated.hourPrice;
            event.data.dayPrice = updated.dayPrice;
            event.api.refreshCells({ rowNodes: [event.node], columns: ['hourPrice', 'dayPrice'], force: true });
            showToast(`סוג עודכן — מחיר לשעה הוגדר אוטומטית ל-₪${updated.hourPrice ?? ''}`);
          } else {
            showToast('השינוי נשמר');
          }
        } catch (err) {
          event.node.setDataValue(event.colDef.field, event.oldValue);
          showToast(err.message, true);
        }
      }
    };

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), gridOptions);
    bindQuickFilter();

    document.getElementById('btnAddVehicle').addEventListener('click', openAddVehicleModal);
    document.getElementById('btnManageTypes').addEventListener('click', openManageTypesModal);
    document.getElementById('btnPriceChart').addEventListener('click', openPriceChartModal);
    document.getElementById('btnImportVehicles').addEventListener('click', openImportVehiclesModal);
    document.getElementById('btnExportVehicles').addEventListener('click', () => {
      exportGridToCsv('רשימת_כלי_רכב.csv', [
        { header: 'מספר כלי', field: 'num' },
        { header: 'שם כלי', field: 'name' },
        { header: 'סוג', field: 'type' },
        { header: 'פנוי', get: (d) => (d.available ? 'כן' : 'לא') },
        { header: 'מוגבל?', get: (d) => (d.limited ? 'כן' : 'לא') },
        { header: 'סטטוס', field: 'status' },
        { header: 'מחיר לשעה', field: 'hourPrice' },
        { header: 'מחיר ליום', field: 'dayPrice' },
        { header: 'הערות', field: 'remarks' }
      ]);
    });
  }

  function openAddVehicleModal() {
    const typeOptions = ['<option value=""></option>']
      .concat(state.vehicleTypesCache.map((t) => `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`))
      .join('');

    openModal('הוספת רשומה חדשה', `
      <form id="addVehicleForm">
        <div class="modal-grid-form">
          <div class="field-group">
            <label class="field-label" for="vNum">מספר כלי</label>
            <input id="vNum" class="input_area" required placeholder="למשל AB9158">
          </div>
          <div class="field-group">
            <label class="field-label" for="vName">שם</label>
            <input id="vName" class="input_area" value="הנגב" required>
          </div>
          <div class="field-group">
            <label class="field-label" for="vStatus">סטטוס</label>
            <select id="vStatus" class="select_area">
              <option value="פעיל">פעיל</option>
              <option value="לא פעיל">לא פעיל</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="vType">סוג</label>
            <select id="vType" class="select_area">${typeOptions}</select>
          </div>
          <div class="field-group">
            <label class="checkbox-row">
              <input type="checkbox" id="vLimited" checked>
              <span>מוגבל בהזמנות?</span>
            </label>
          </div>
          <div class="field-group">
            <label class="field-label" for="vHourPrice">מחיר לשעה</label>
            <input type="number" step="any" id="vHourPrice" class="input_area">
          </div>
          <div class="field-group">
            <label class="field-label" for="vDayPrice">מחיר ליום</label>
            <input type="number" step="any" id="vDayPrice" class="input_area">
          </div>
          <div class="field-group" style="grid-column: 1 / -1;">
            <label class="field-label" for="vRemarks">הערות</label>
            <input id="vRemarks" class="input_area">
          </div>
        </div>
        <div class="modal-actions">
          <button type="submit" class="actionsButton">שמירה</button>
          <button type="button" class="secondaryButton" id="cancelModalBtn">ביטול</button>
        </div>
      </form>
    `);

    document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
    const vTypeEl = document.getElementById('vType');
    const vNameEl = document.getElementById('vName');
    const vHourEl = document.getElementById('vHourPrice');
    const vDayEl = document.getElementById('vDayPrice');
    function autoFillAddVehiclePrices() {
      const def = getDefaultPricesForVehicle(vTypeEl.value, vNameEl.value);
      if (def.hourPrice !== '') vHourEl.value = def.hourPrice;
      if (def.dayPrice !== '') vDayEl.value = def.dayPrice;
    }
    vTypeEl.addEventListener('change', autoFillAddVehiclePrices);
    vNameEl.addEventListener('blur', () => {
      if (!vHourEl.value) autoFillAddVehiclePrices();
    });
    document.getElementById('addVehicleForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/vehicles', {
          method: 'POST',
          body: {
            num: document.getElementById('vNum').value.trim(),
            name: document.getElementById('vName').value.trim(),
            status: document.getElementById('vStatus').value,
            type: document.getElementById('vType').value,
            limited: document.getElementById('vLimited').checked,
            hourPrice: document.getElementById('vHourPrice').value,
            dayPrice: document.getElementById('vDayPrice').value,
            remarks: document.getElementById('vRemarks').value.trim()
          }
        });
        closeModal();
        showToast('הכלי נוסף בהצלחה');
        renderVehiclesView();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  function openManageTypesModal() {
    openModal('ניהול סוגי כלים', `
      <form id="manageTypesForm">
        <div id="typesListWrap" class="modal-grid-form"></div>
        <div style="margin-top: 14px; text-align: center;">
          <button type="button" class="menuButton" id="addTypeRowBtn">+ הוסף סוג כלי</button>
        </div>
        <div class="modal-actions">
          <button type="submit" class="actionsButton">שמירה</button>
          <button type="button" class="secondaryButton" id="cancelTypesBtn">ביטול</button>
        </div>
      </form>
    `, 'narrow');

    const wrap = document.getElementById('typesListWrap');
    let idx = 0;
    function appendTypeInput(val = '') {
      idx++;
      const div = document.createElement('div');
      div.className = 'field-group';
      div.innerHTML = `
        <label class="field-label">שם ${idx}</label>
        <input type="text" class="input_area type-name-input" value="${escapeHtml(val)}" placeholder="שם סוג כלי">
      `;
      wrap.appendChild(div);
    }

    const existing = state.vehicleTypesCache.length ? state.vehicleTypesCache.map((t) => t.name) : [''];
    existing.forEach((n) => appendTypeInput(n));

    document.getElementById('addTypeRowBtn').addEventListener('click', () => appendTypeInput(''));
    document.getElementById('cancelTypesBtn').addEventListener('click', closeModal);
    document.getElementById('manageTypesForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const names = Array.from(wrap.querySelectorAll('.type-name-input'))
        .map((i) => i.value.trim())
        .filter(Boolean);
      try {
        state.vehicleTypesCache = await apiFetch('/api/vehicle-types', {
          method: 'PUT',
          body: { names }
        });
        closeModal();
        showToast('סוגי הכלים עודכנו בהצלחה');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // ---------- SMART EXCEL (.xlsx / .xls / .csv) IMPORTER ----------
  function downloadXlsxSample(filename, sheetName, aoa) {
    if (typeof window.XLSX === 'undefined') {
      downloadCsvFile(filename.replace(/\.xlsx$/i, '.csv'), aoa);
      return;
    }
    const wb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = aoa[0].map(() => ({ wch: 18 }));
    wb.Workbook = { Views: [{ RTL: true }] };
    window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
    window.XLSX.writeFile(wb, filename);
  }

  function cleanCell(v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/^\uFEFF/, '').trim();
  }

  function normalizePhoneCell(v) {
    let s = cleanCell(v).replace(/[\s\-()]/g, '');
    if (/^5\d{8}$/.test(s)) s = '0' + s;
    return s;
  }

  function parseMatrixToVehicles(matrix) {
    const cleanRows = matrix
      .map((r) => (Array.isArray(r) ? r.map(cleanCell) : []))
      .filter((r) => r.some((c) => c !== ''));
    if (!cleanRows.length) return { rows: [], matchedHeaders: false };

    const headerAliases = {
      num: ['מספר כלי', "מס' כלי", 'מספר', 'לוחית', 'לוחית רישוי', 'קוד כלי', 'num', 'id'],
      name: ['שם כלי', 'שם', 'דגם', 'name'],
      type: ['סוג', 'סוג כלי', 'קטגוריה', 'type'],
      status: ['סטטוס', 'מצב', 'status'],
      limited: ['מוגבל?', 'מוגבל', 'מוגבל בהזמנות?', 'limited'],
      hour1Price: ['תוספת לשעה ראשונה', 'שעה ראשונה', 'תוספת שעה ראשונה', 'hour1price'],
      hourPrice: ['מחיר לשעה', 'לשעה', 'תעריף שעה', 'hourprice'],
      dayPrice: ['מחיר ליום', 'ליום', 'תעריף יום', 'dayprice'],
      remarks: ['הערות', 'הערה', 'remarks']
    };

    let headerRowIdx = -1;
    let colMap = {};

    for (let r = 0; r < Math.min(3, cleanRows.length); r++) {
      const candidate = {};
      cleanRows[r].forEach((cell, idx) => {
        const norm = cell.toLowerCase().replace(/\s+/g, ' ').trim();
        for (const [field, aliases] of Object.entries(headerAliases)) {
          if (candidate[field] === undefined && aliases.some((a) => norm === a || norm.includes(a))) {
            candidate[field] = idx;
          }
        }
      });
      if (candidate.num !== undefined || (candidate.name !== undefined && candidate.type !== undefined)) {
        headerRowIdx = r;
        colMap = candidate;
        break;
      }
    }

    const matchedHeaders = headerRowIdx >= 0;
    const startIdx = matchedHeaders ? headerRowIdx + 1 : 0;
    if (!matchedHeaders) {
      colMap = { num: 0, name: 1, type: 2, hourPrice: 3, dayPrice: 4, remarks: 5 };
    }

    const parsed = [];
    for (let i = startIdx; i < cleanRows.length; i++) {
      const row = cleanRows[i];
      const num = colMap.num !== undefined ? row[colMap.num] || '' : '';
      if (!num || num === 'מספר כלי') continue;
      const rawLim = colMap.limited !== undefined ? (row[colMap.limited] || '') : '';
      const limited = rawLim === 'לא' || rawLim === '0' || rawLim.toLowerCase() === 'false' ? 0 : 1;
      const rawStatus = colMap.status !== undefined ? (row[colMap.status] || '') : '';
      const vName = (colMap.name !== undefined ? row[colMap.name] : '') || 'הנגב';
      const vType = colMap.type !== undefined ? row[colMap.type] || '' : '';
      const defPrices = getDefaultPricesForVehicle(vType, vName);
      const rawHour = colMap.hourPrice !== undefined ? row[colMap.hourPrice] || '' : '';
      const rawDay = colMap.dayPrice !== undefined ? row[colMap.dayPrice] || '' : '';
      parsed.push({
        num,
        name: vName,
        type: vType,
        status: rawStatus === 'לא פעיל' ? 'לא פעיל' : 'פעיל',
        limited,
        hourPrice: rawHour !== '' ? rawHour : defPrices.hourPrice,
        dayPrice: rawDay !== '' ? rawDay : defPrices.dayPrice,
        remarks: colMap.remarks !== undefined ? row[colMap.remarks] || '' : ''
      });
    }
    return { rows: parsed, matchedHeaders };
  }

  function parseMatrixToClients(matrix) {
    const cleanRows = matrix
      .map((r) => (Array.isArray(r) ? r.map(cleanCell) : []))
      .filter((r) => r.some((c) => c !== ''));
    if (!cleanRows.length) return { rows: [], matchedHeaders: false };

    const headerAliases = {
      name: ['שם פרטי', 'שם', 'first name', 'name'],
      family: ['שם משפחה', 'משפחה', 'last name', 'family'],
      tz: ['מ. זהות', 'מספר זהות', 'תעודת זהות', 'ת.ז', 'תז', 'tz', 'id'],
      phone: ['טלפון', 'טלפון לקוח', 'נייד', 'פלאפון', 'phone'],
      signed: ['חתם', 'חתום', 'signed']
    };

    let headerRowIdx = -1;
    let colMap = {};

    for (let r = 0; r < Math.min(3, cleanRows.length); r++) {
      const candidate = {};
      cleanRows[r].forEach((cell, idx) => {
        const norm = cell.toLowerCase().replace(/\s+/g, ' ').trim();
        for (const [field, aliases] of Object.entries(headerAliases)) {
          if (candidate[field] === undefined && aliases.some((a) => norm === a || norm.includes(a))) {
            candidate[field] = idx;
          }
        }
      });
      if (candidate.name !== undefined || candidate.tz !== undefined || candidate.phone !== undefined) {
        headerRowIdx = r;
        colMap = candidate;
        break;
      }
    }

    const matchedHeaders = headerRowIdx >= 0;
    const startIdx = matchedHeaders ? headerRowIdx + 1 : 0;
    if (!matchedHeaders) {
      colMap = { name: 0, family: 1, tz: 2, phone: 3, signed: 4 };
    }

    const parsed = [];
    for (let i = startIdx; i < cleanRows.length; i++) {
      const row = cleanRows[i];
      const name = colMap.name !== undefined ? row[colMap.name] || '' : '';
      const family = colMap.family !== undefined ? row[colMap.family] || '' : '';
      const tz = colMap.tz !== undefined ? row[colMap.tz] || '' : '';
      const phone = colMap.phone !== undefined ? normalizePhoneCell(row[colMap.phone] || '') : '';
      const rawSigned = colMap.signed !== undefined ? (row[colMap.signed] || '') : '';
      const signed = rawSigned === 'כן' || rawSigned === '1' || rawSigned === '✓' || rawSigned.toLowerCase() === 'true' ? 1 : 0;
      if (!name && !family && !tz) continue;
      if (name === 'שם' && family === 'משפחה') continue;
      parsed.push({ name: name || 'הנגב', family, tz, phone, signed });
    }
    return { rows: parsed, matchedHeaders };
  }

  async function readExcelFileToMatrix(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const buf = await file.arrayBuffer();
    if (ext === 'csv' || ext === 'txt') {
      let text = new TextDecoder('utf-8').decode(buf);
      if (text.includes('\uFFFD')) {
        try {
          text = new TextDecoder('windows-1255').decode(buf);
        } catch {}
      }
      const wb = window.XLSX.read(text, { type: 'string' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    }
    const wb = window.XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  }

  function parsePastedTextToMatrix(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => (line.includes('\t') ? line.split('\t') : line.split(',')));
  }

  function openExcelImportModal(mode) {
    const isVehicles = mode === 'vehicles';
    const title = isVehicles ? 'ייבוא כלי רכב מאקסל' : 'ייבוא לקוחות מאקסל';
    const endpoint = isVehicles ? '/api/vehicles/import' : '/api/clients/import';
    const previewCols = isVehicles
      ? [
          { key: 'num', label: 'מספר כלי' },
          { key: 'name', label: 'שם כלי' },
          { key: 'type', label: 'סוג' },
          { key: 'hourPrice', label: 'מחיר לשעה' },
          { key: 'dayPrice', label: 'מחיר ליום' },
          { key: 'remarks', label: 'הערות' }
        ]
      : [
          { key: 'name', label: 'שם' },
          { key: 'family', label: 'משפחה' },
          { key: 'tz', label: 'מ. זהות' },
          { key: 'phone', label: 'טלפון' }
        ];

    openModal(title, `
      <div class="excel-dropzone" id="excelDropzone">
        <input type="file" id="excelFileInput" accept=".xlsx,.xls,.csv" style="display:none;">
        <div class="dz-title">לחצי כאן לבחירת קובץ אקסל (.xlsx / .xls / .csv)</div>
        <div class="dz-sub">או גררי לכאן את קובץ האקסל — המערכת מזהה אוטומטית את הכותרות בעברית</div>
        <div id="excelFileName" style="margin-top:8px;font-weight:600;color:#16698c;"></div>
      </div>

      <details style="margin-bottom:12px;">
        <summary style="cursor:pointer;font-size:14px;color:#555;">או הדבקת שורות מאקסל ידנית (אופציונלי)</summary>
        <textarea id="importPasteVal" class="import-textarea" style="min-height:110px;margin-top:8px;" placeholder="${
          isVehicles
            ? 'מספר כלי, שם כלי, סוג כלי, מחיר לשעה, מחיר ליום, הערות'
            : 'שם, משפחה, מ. זהות, טלפון'
        }"></textarea>
      </details>

      <div id="excelPreviewWrap" class="excel-preview-wrap" style="display:none;">
        <div class="excel-preview-header">
          <span id="excelPreviewCount"></span>
          <span id="excelPreviewHint" style="font-size:12.5px;color:#007a00;"></span>
        </div>
        <div style="overflow-x:auto;">
          <table class="excel-preview-table" id="excelPreviewTable"></table>
        </div>
      </div>

      <div id="importProgressWrap" class="import-progress-wrap">
        <div id="importProgressText" style="font-size:14px;margin-bottom:6px;text-align:center;font-weight:600;"></div>
        <div class="import-progress-bar-bg">
          <div id="importProgressFill" class="import-progress-bar-fill"></div>
        </div>
      </div>

      <div class="modal-actions">
        <button type="button" class="actionsButton" id="doExcelImportBtn" disabled style="opacity:0.5;">ייבוא נתונים</button>
        <button type="button" class="menuButton" id="downloadExcelSampleBtn" style="background:#16698c;">הורדת קובץ דוגמא (.xlsx)</button>
        <button type="button" class="secondaryButton" id="cancelExcelImportBtn">ביטול</button>
      </div>
    `, 'wide');

    let parsedRows = [];
    const dropzone = document.getElementById('excelDropzone');
    const fileInput = document.getElementById('excelFileInput');
    const fileNameEl = document.getElementById('excelFileName');
    const pasteEl = document.getElementById('importPasteVal');
    const previewWrap = document.getElementById('excelPreviewWrap');
    const previewCount = document.getElementById('excelPreviewCount');
    const previewHint = document.getElementById('excelPreviewHint');
    const previewTable = document.getElementById('excelPreviewTable');
    const importBtn = document.getElementById('doExcelImportBtn');

    function updatePreview(result, sourceLabel) {
      parsedRows = result.rows || [];
      if (!parsedRows.length) {
        previewWrap.style.display = 'none';
        importBtn.disabled = true;
        importBtn.style.opacity = '0.5';
        importBtn.textContent = 'ייבוא נתונים';
        if (sourceLabel) showToast('לא נמצאו שורות נתונים תקינות בקובץ', true);
        return;
      }
      previewCount.textContent = `זוהו ${parsedRows.length} שורות תקינות לייבוא${sourceLabel ? ' (' + sourceLabel + ')' : ''}`;
      previewHint.textContent = result.matchedHeaders ? '✓ כותרות זוהו אוטומטית' : 'מיפוי לפי סדר עמודות';

      const head = `<thead><tr>${previewCols.map((c) => `<th>${c.label}</th>`).join('')}</tr></thead>`;
      const sample = parsedRows.slice(0, 6);
      const body = `<tbody>${sample
        .map((r) => `<tr>${previewCols.map((c) => `<td>${escapeHtml(r[c.key] ?? '')}</td>`).join('')}</tr>`)
        .join('')}${
        parsedRows.length > 6
          ? `<tr><td colspan="${previewCols.length}" style="text-align:center;color:#777;">... ועוד ${parsedRows.length - 6} שורות נוספות</td></tr>`
          : ''
      }</tbody>`;
      previewTable.innerHTML = head + body;
      previewWrap.style.display = 'block';
      importBtn.disabled = false;
      importBtn.style.opacity = '1';
      importBtn.textContent = `ייבוא ${parsedRows.length} רשומות`;
    }

    async function handleFile(file) {
      if (!file) return;
      if (typeof window.XLSX === 'undefined') {
        return showToast('ספריית האקסל עדיין נטענת, נסי שוב בעוד שנייה', true);
      }
      fileNameEl.textContent = `קובץ נבחר: ${file.name}`;
      try {
        const matrix = await readExcelFileToMatrix(file);
        const result = isVehicles ? parseMatrixToVehicles(matrix) : parseMatrixToClients(matrix);
        updatePreview(result, file.name);
      } catch (err) {
        showToast('שגיאה בקריאת קובץ האקסל: ' + (err.message || ''), true);
      }
    }

    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => handleFile(fileInput.files?.[0]));
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      handleFile(e.dataTransfer?.files?.[0]);
    });

    pasteEl.addEventListener('input', () => {
      const txt = pasteEl.value.trim();
      if (!txt) return;
      const matrix = parsePastedTextToMatrix(txt);
      const result = isVehicles ? parseMatrixToVehicles(matrix) : parseMatrixToClients(matrix);
      updatePreview(result, 'הדבקה ידנית');
    });

    document.getElementById('cancelExcelImportBtn').addEventListener('click', closeModal);
    document.getElementById('downloadExcelSampleBtn').addEventListener('click', () => {
      if (isVehicles) {
        downloadXlsxSample('דוגמא_כלי_רכב.xlsx', 'כלי רכב', [
          ['מספר כלי', 'שם כלי', 'סוג', 'סטטוס', 'מוגבל?', 'מחיר לשעה', 'מחיר ליום', 'הערות'],
          ['AB9901', 'NIU', 'קורקינט', 'פעיל', 'כן', 20, 100, ''],
          ['EB9902', 'אופניים חשמליים', 'אופניים חשמליים', 'פעיל', 'כן', 30, 200, 'מינימום שעתיים 60 ₪'],
          ['GB9903', 'אופני הילוכים', 'אופני הילוכים', 'פעיל', 'כן', 15, 70, ''],
          ['MF9904', 'מיה פור', 'מיה פור', 'פעיל', 'כן', 150, 300, '']
        ]);
      } else {
        downloadXlsxSample('דוגמא_לקוחות.xlsx', 'לקוחות', [
          ['שם', 'משפחה', 'מ. זהות', 'טלפון'],
          ['ישראל', 'ישראלי', '201234567', '0501234567'],
          ['דנה', 'כהן', '312345678', '0529876543']
        ]);
      }
    });

    importBtn.addEventListener('click', async () => {
      if (!parsedRows.length) return;
      importBtn.disabled = true;
      const progWrap = document.getElementById('importProgressWrap');
      const progText = document.getElementById('importProgressText');
      const progFill = document.getElementById('importProgressFill');
      progWrap.style.display = 'block';

      const CHUNK_SIZE = 100;
      let totalImported = 0;
      try {
        for (let i = 0; i < parsedRows.length; i += CHUNK_SIZE) {
          const chunk = parsedRows.slice(i, i + CHUNK_SIZE);
          const doneSoFar = Math.min(i + chunk.length, parsedRows.length);
          const pct = Math.round((doneSoFar / parsedRows.length) * 100);
          progText.textContent = `מייבא ${doneSoFar} מתוך ${parsedRows.length} (${pct}%)...`;
          progFill.style.width = `${pct}%`;

          const res = await apiFetch(endpoint, {
            method: 'POST',
            body: { rows: chunk }
          });
          totalImported += Number(res.imported || 0);
        }
        closeModal();
        showToast(`יובאו ${totalImported} ${isVehicles ? 'כלים' : 'לקוחות'} בהצלחה!`);
        if (isVehicles) renderVehiclesView();
        else renderAlfonView();
      } catch (err) {
        importBtn.disabled = false;
        showToast(err.message || 'שגיאה בייבוא הנתונים', true);
      }
    });
  }

  function openImportVehiclesModal() {
    openExcelImportModal('vehicles');
  }

  async function openVehicleMovementsModal(vehicle) {
    openModal(`פירוט תנועות כלי — ${vehicle.num} (${vehicle.name})`, `
      <div id="myGrid2" class="grid-wrapper ag-theme-alpine" style="height: 400px; min-height: 320px;"></div>
    `, 'wide');

    try {
      const rows = await apiFetch(`/api/vehicles/${vehicle.id}/movements`);
      state.modalGridApi = agGrid.createGrid(document.getElementById('myGrid2'), {
        enableRtl: true,
        localeText: AG_GRID_LOCALE_HE,
        rowData: rows,
        columnDefs: [
          { headerName: 'שם לקוח', field: 'nameClient', flex: 1, minWidth: 140 },
          { headerName: 'תאריך לקיחה', field: 'dateStart', width: 165 },
          { headerName: 'תאריך החזרה', field: 'dateEnd', width: 165 },
          { headerName: 'סוג השכרה', field: 'type', width: 110 },
          { headerName: 'כמות', field: 'amount', width: 85 },
          { headerName: 'הערות הזמנה', field: 'orderRemarks', flex: 1, minWidth: 150 }
        ],
        defaultColDef: { sortable: true, filter: true, resizable: true }
      });
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleReturnVehicle(vehicle) {
    const res = await Swal.fire({
      title: 'החזרת כלי',
      text: `האם להחזיר את הכלי ${vehicle.num} (${vehicle.name}) ולסמן אותו כפנוי?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#00b300',
      confirmButtonText: 'כן, החזר כלי',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/vehicles/${vehicle.id}/return`, { method: 'POST' });
      showToast('הכלי הוחזר וסומן כפנוי');
      renderVehiclesView();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleDeleteVehicle(vehicle) {
    const res = await Swal.fire({
      title: 'מחיקת כלי',
      text: `האם למחוק את הכלי ${vehicle.num}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c0392b',
      confirmButtonText: 'מחק',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/vehicles/${vehicle.id}`, { method: 'DELETE' });
      showToast('הכלי נמחק בהצלחה');
      renderVehiclesView();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // =========================================================================
  // VIEW 3: אלפון לקוחות קיימים (ALFON)
  // =========================================================================
  async function renderAlfonView() {
    mainContent.innerHTML = `
      <div class="view-toolbar">
        <div class="button_mane">
          <button type="button" class="menuButton" id="btnAddClient">+ הוספת נתון חדש</button>
          <button type="button" class="menuButton" id="btnImportClients">ייבוא מאקסל</button>
          <button type="button" class="menuButton" id="btnExportClients">יצוא לאקסל</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">מסנן מהיר:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="סינון מהיר">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    const clients = await apiFetch('/api/clients');
    state.clientsCache = clients;

    const columnDefs = [
      {
        headerName: 'פירוט תנועות',
        field: '_movements',
        width: 162,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-link-btn';
          btn.textContent = 'הצג תנועות איש קשר';
          btn.addEventListener('click', () => openClientMovementsModal(params.data));
          return btn;
        }
      },
      {
        headerName: 'שם',
        field: 'name',
        width: 150,
        checkboxSelection: true,
        headerCheckboxSelection: true,
        editable: true
      },
      { headerName: 'משפחה', field: 'family', width: 150, editable: true },
      { headerName: 'מ. זהות', field: 'tz', width: 140, editable: true },
      { headerName: 'טלפון', field: 'phone', width: 140, editable: true },
      {
        headerName: 'הורדת טופס חתום',
        field: '_report',
        width: 120,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-icon-btn';
          btn.title = 'הורדת טופס חתום';
          btn.innerHTML = ICONS.download;
          btn.addEventListener('click', () => {
            window.open(`/reportPdf.php?clientId=${params.data.id}`, '_blank');
          });
          return btn;
        }
      },
      {
        headerName: 'מחיקה',
        field: '_del',
        width: 85,
        sortable: false,
        filter: false,
        cellRenderer: (params) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cell-icon-btn';
          btn.title = 'מחיקה';
          btn.innerHTML = ICONS.delete;
          btn.addEventListener('click', () => handleDeleteClient(params.data));
          return btn;
        }
      }
    ];

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: clients,
      columnDefs,
      rowSelection: 'multiple',
      suppressRowClickSelection: true,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      onCellValueChanged: async (event) => {
        const field = event.colDef.field;
        let nextVal = event.newValue;
        if (field === 'tz' && String(nextVal || '').trim()) {
          const looksPassport = /[A-Za-z]/.test(String(nextVal));
          const check = validateIsraeliId(nextVal, looksPassport);
          if (!check.ok) {
            event.node.setDataValue(field, event.oldValue);
            showToast(check.error, true);
            return;
          }
          nextVal = check.value;
        }
        if (field === 'phone' && String(nextVal || '').trim()) {
          const check = validateIsraeliPhone(nextVal);
          if (!check.ok) {
            event.node.setDataValue(field, event.oldValue);
            showToast(check.error, true);
            return;
          }
          nextVal = check.value;
        }
        try {
          await apiFetch(`/api/clients/${event.data.id}`, {
            method: 'PUT',
            body: { [field]: nextVal }
          });
          if (nextVal !== event.newValue) {
            event.data[field] = nextVal;
            event.api.refreshCells({ rowNodes: [event.node], columns: [field], force: true });
          }
          showToast('פרטי הלקוח עודכנו');
        } catch (err) {
          event.node.setDataValue(field, event.oldValue);
          showToast(err.message, true);
        }
      }
    });

    bindQuickFilter();
    document.getElementById('btnAddClient').addEventListener('click', openAddClientModal);
    document.getElementById('btnImportClients').addEventListener('click', openImportClientsModal);
    document.getElementById('btnExportClients').addEventListener('click', () => {
      exportGridToCsv('אלפון_לקוחות.csv', [
        { header: 'שם', field: 'name' },
        { header: 'משפחה', field: 'family' },
        { header: 'מ. זהות', field: 'tz' },
        { header: 'טלפון', field: 'phone' },
        { header: 'חתם', get: (d) => (d.signed ? 'כן' : 'לא') }
      ]);
    });
  }

  function bindValidationFeedback(inputEl, msgEl, validateFn, isOptional = true) {
    let touched = false;
    const run = (forceShowError = false) => {
      const raw = inputEl.value.trim();
      inputEl.classList.remove('input-valid', 'input-invalid');
      msgEl.classList.remove('ok', 'err');
      if (!raw) {
        if (isOptional || !forceShowError) {
          msgEl.textContent = '';
          return { ok: isOptional, value: '' };
        }
      }
      const res = validateFn(raw);
      if (res.ok) {
        inputEl.classList.add('input-valid');
        msgEl.classList.add('ok');
        msgEl.textContent = '✓ תקין';
      } else if (forceShowError || touched) {
        inputEl.classList.add('input-invalid');
        msgEl.classList.add('err');
        msgEl.textContent = res.error;
      } else {
        msgEl.textContent = '';
      }
      return res;
    };
    inputEl.addEventListener('input', () => run(false));
    inputEl.addEventListener('blur', () => {
      if (inputEl.value.trim()) touched = true;
      run(touched);
    });
    return {
      validate: (force = true) => {
        if (force) touched = true;
        return run(force);
      },
      reset: () => {
        touched = false;
        inputEl.classList.remove('input-valid', 'input-invalid');
        msgEl.classList.remove('ok', 'err');
        msgEl.textContent = '';
      }
    };
  }

  function openAddClientModal() {
    openModal('הוספת רשומה חדשה', `
      <form id="addClientForm">
        <div class="modal-grid-form">
          <div class="field-group">
            <label class="field-label" for="cName">שם</label>
            <input id="cName" class="input_area" value="הנגב" required>
          </div>
          <div class="field-group">
            <label class="field-label" for="cFamily">משפחה</label>
            <input id="cFamily" class="input_area">
          </div>
          <div class="field-group">
            <label class="field-label" for="cTz">מספר זהות</label>
            <input id="cTz" class="input_area" inputmode="numeric" maxlength="15" placeholder="9 ספרות">
            <div id="cTzFeedback" class="field-msg"></div>
            <div id="tzDupWarn" style="color:#c0392b;font-size:12px;margin-top:2px;"></div>
            <label class="checkbox-row passport-toggle">
              <input type="checkbox" id="cIsPassport">
              <span>תייר / מספר דרכון</span>
            </label>
          </div>
          <div class="field-group">
            <label class="field-label" for="cPhone">טלפון</label>
            <input id="cPhone" class="input_area" inputmode="tel" maxlength="16" placeholder="050-0000000">
            <div id="cPhoneFeedback" class="field-msg"></div>
          </div>
          <div class="field-group" style="grid-column: 1 / -1;">
            <label class="checkbox-row">
              <input type="checkbox" id="cSigned">
              <span>בחר האם הלקוח חתם</span>
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button type="submit" class="actionsButton">שמירה</button>
          <button type="button" class="secondaryButton" id="cancelClientBtn">ביטול</button>
        </div>
      </form>
    `);

    const tzInput = document.getElementById('cTz');
    const passportCb = document.getElementById('cIsPassport');
    const phoneInput = document.getElementById('cPhone');
    const warn = document.getElementById('tzDupWarn');

    const tzValidator = bindValidationFeedback(
      tzInput,
      document.getElementById('cTzFeedback'),
      (v) => validateIsraeliId(v, passportCb.checked),
      true
    );
    const phoneValidator = bindValidationFeedback(
      phoneInput,
      document.getElementById('cPhoneFeedback'),
      (v) => validateIsraeliPhone(v),
      true
    );

    passportCb.addEventListener('change', () => {
      tzInput.inputMode = passportCb.checked ? 'text' : 'numeric';
      tzInput.placeholder = passportCb.checked ? 'מספר דרכון' : '9 ספרות';
      if (tzInput.value.trim()) tzValidator.validate(true);
    });

    tzInput.addEventListener('change', () => {
      const val = tzInput.value.replace(/[\s-]/g, '').trim();
      const dup = val && state.clientsCache.find((c) => c.tz === val);
      warn.textContent = dup ? `שים לב: ת.ז זו כבר קיימת אצל ${dup.name} ${dup.family}` : '';
    });

    document.getElementById('cancelClientBtn').addEventListener('click', closeModal);
    document.getElementById('addClientForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const tzRes = tzValidator.validate(true);
      if (!tzRes.ok) {
        showToast(tzRes.error, true);
        tzInput.focus();
        return;
      }
      const phoneRes = phoneValidator.validate(true);
      if (!phoneRes.ok) {
        showToast(phoneRes.error, true);
        phoneInput.focus();
        return;
      }
      try {
        await apiFetch('/api/clients', {
          method: 'POST',
          body: {
            name: document.getElementById('cName').value.trim(),
            family: document.getElementById('cFamily').value.trim(),
            tz: tzRes.value,
            isPassport: passportCb.checked,
            phone: phoneRes.value,
            signed: document.getElementById('cSigned').checked
          }
        });
        closeModal();
        showToast('הלקוח נוסף בהצלחה');
        renderAlfonView();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  function openImportClientsModal() {
    openExcelImportModal('clients');
  }

  async function openClientMovementsModal(client) {
    openModal(`פירוט תנועות איש קשר — ${client.name} ${client.family}`, `
      <div id="myGrid2" class="grid-wrapper ag-theme-alpine" style="height: 390px; min-height: 300px;"></div>
    `, 'wide');
    try {
      const rows = await apiFetch(`/api/clients/${client.id}/movements`);
      state.modalGridApi = agGrid.createGrid(document.getElementById('myGrid2'), {
        enableRtl: true,
        localeText: AG_GRID_LOCALE_HE,
        rowData: rows,
        columnDefs: [
          { headerName: 'כלי', field: 'vehicleLabel', flex: 1, minWidth: 150 },
          { headerName: 'תאריך לקיחה', field: 'dateStart', width: 165 },
          { headerName: 'תאריך החזרה', field: 'dateEnd', width: 165 },
          { headerName: 'סוג השכרה', field: 'type', width: 105 },
          { headerName: 'שולם', field: 'paid', width: 90 },
          { headerName: 'הערות הזמנה', field: 'orderRemarks', flex: 1, minWidth: 150 }
        ],
        defaultColDef: { sortable: true, filter: true, resizable: true }
      });
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleDeleteClient(client) {
    const res = await Swal.fire({
      title: 'מחיקת לקוח',
      text: `האם למחוק את הלקוח ${client.name} ${client.family}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c0392b',
      confirmButtonText: 'מחק',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/clients/${client.id}`, { method: 'DELETE' });
      showToast('הלקוח נמחק');
      renderAlfonView();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // =========================================================================
  // VIEWS 4, 5, 8: הזמנות פתוחות / הזמנות סגורות / היסטוריית הזמנות
  // =========================================================================
  async function renderOrdersView(scope) {
    const isOpen = scope === 'open';
    const isClosed = scope === 'closed';
    const isAll = scope === 'all';

    mainContent.innerHTML = `
      <div class="view-toolbar">
        <div class="button_mane">
          ${isOpen ? '<button type="button" class="menuButton" id="btnAddOrder">+ יצירת הזמנה חדשה</button>' : ''}
          ${isOpen ? '<button type="button" class="menuButton" id="btnShareOrderQr" style="background:#16698c;">QR / שליחה בוואטסאפ</button>' : ''}
          <button type="button" class="menuButton" id="btnExportOrders">יצוא לאקסל</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">מסנן מהיר:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="סינון מהיר">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    const orders = await apiFetch(`/api/orders?scope=${scope}`);
    if (orders.length && orders[0].serverNow) {
      syncServerClock(orders[0].serverNow);
    }

    const ordersById = new Map(orders.map((o) => [o.id, o]));

    const detailBtnCol = {
      headerName: 'פירוט הזמנה',
      field: '_detail',
      width: 122,
      sortable: false,
      filter: false,
      cellRenderer: (params) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell-link-btn';
        btn.textContent = 'פירוט הזמנה';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openOrderDetailModal(params.data.id, scope);
        });
        return btn;
      }
    };

    const reportCol = {
      headerName: 'הורדת טופס חתום',
      field: '_report',
      width: 95,
      sortable: false,
      filter: false,
      cellRenderer: (params) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell-icon-btn';
        btn.title = 'הורדת טופס חתום';
        btn.innerHTML = ICONS.download;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          window.open(`/reportPdf.php?orderId=${params.data.id}`, '_blank');
        });
        return btn;
      }
    };

    const reopenCol = {
      headerName: 'פתיחת הזמנה',
      field: '_reopen',
      width: 90,
      sortable: false,
      filter: false,
      cellRenderer: (params) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell-icon-btn';
        btn.title = 'פתיחת הזמנה מחדש';
        btn.innerHTML = ICONS.reopen;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          handleReopenOrder(params.data, scope);
        });
        return btn;
      }
    };

    const deleteCol = {
      headerName: 'מחיקה',
      field: '_del',
      width: 80,
      sortable: false,
      filter: false,
      cellRenderer: (params) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell-icon-btn';
        btn.title = 'מחיקה';
        btn.innerHTML = ICONS.delete;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          handleDeleteOrder(params.data, scope);
        });
        return btn;
      }
    };

    let columnDefs;
    if (isOpen) {
      columnDefs = [
        { headerName: 'שם לקוח', field: 'nameClient', width: 140 },
        { headerName: 'כמות כלים', field: 'count', width: 85, filter: 'agNumberColumnFilter' },
        { headerName: 'תאריך לקיחה', field: 'date', width: 155 },
        {
          headerName: 'זמן בחוץ',
          field: '_elapsed',
          width: 112,
          sortable: false,
          filter: false,
          cellRenderer: (params) => {
            const span = document.createElement('span');
            span.className = 'live-timer-badge';
            span.dataset.orderTimerId = String(params.data.id);
            const startMs = parseLocalDateTimeMs(params.data.date);
            span.textContent = formatElapsedDuration(Math.max(0, getLiveServerNowMs() - startMs));
            return span;
          }
        },
        {
          headerName: 'לתשלום (מחושב)',
          field: 'calculatedTotal',
          width: 122,
          filter: 'agNumberColumnFilter',
          cellRenderer: (params) => {
            const span = document.createElement('span');
            span.className = 'live-amount-val';
            span.dataset.orderAmountId = String(params.data.id);
            span.textContent = `₪${Number(params.data.calculatedTotal || 0)}`;
            return span;
          }
        },
        {
          headerName: 'סטטוס תשלום',
          field: 'paymentStatus',
          width: 118,
          cellRenderer: (params) => {
            const d = params.data;
            const span = document.createElement('span');
            if (d.paymentStatus === 'paid') {
              span.className = 'pay-pill paid';
              span.textContent = 'שולם הכל ✓';
            } else if (d.paymentStatus === 'partial') {
              span.className = 'pay-pill partial';
              span.textContent = `חלקי (${d.paidItemsCount}/${d.totalItemsCount})`;
            } else {
              span.className = 'pay-pill unpaid';
              span.textContent = 'לא שולם';
            }
            return span;
          }
        },
        { headerName: 'שולם', field: 'paid', width: 88, editable: true, filter: 'agNumberColumnFilter' },
        { headerName: 'שמות כלים', field: 'vehicleTypesAndCounts', width: 220 },
        { headerName: 'סוג השכרה', field: 'orderType', width: 95 },
        { headerName: 'טלפון לקוח', field: 'phone', width: 120 },
        { headerName: 'הערות הזמנה', field: 'remarks', width: 155, editable: true },
        { headerName: 'מזהה הזמנה', field: 'id', width: 108, checkboxSelection: true, headerCheckboxSelection: true },
        reportCol,
        deleteCol
      ];
    } else if (isClosed) {
      columnDefs = [
        detailBtnCol,
        { headerName: 'שם לקוח', field: 'nameClient', width: 150, checkboxSelection: true, headerCheckboxSelection: true },
        { headerName: 'טלפון לקוח', field: 'phone', width: 125 },
        { headerName: 'כמות כלים', field: 'count', width: 95, filter: 'agNumberColumnFilter' },
        { headerName: 'שמות כלים', field: 'vehicleTypesAndCounts', width: 250 },
        { headerName: 'תאריך לקיחה', field: 'date', width: 165 },
        {
          headerName: 'שולם',
          field: 'paid',
          width: 90,
          editable: true,
          filter: 'agNumberColumnFilter',
          cellClassRules: {
            'cell-unpaid': (params) => !params.value || Number(params.value) <= 0
          }
        },
        { headerName: 'הערות הזמנה', field: 'remarks', width: 165, editable: true },
        reportCol,
        reopenCol,
        deleteCol
      ];
    } else {
      columnDefs = [
        detailBtnCol,
        {
          headerName: 'סטטוס',
          field: 'closed',
          width: 95,
          valueFormatter: (p) => (p.value ? 'סגורה' : 'פתוחה')
        },
        { headerName: 'שם לקוח', field: 'nameClient', width: 150, checkboxSelection: true, headerCheckboxSelection: true },
        { headerName: 'טלפון לקוח', field: 'phone', width: 125 },
        { headerName: 'כמות כלים', field: 'count', width: 95, filter: 'agNumberColumnFilter' },
        { headerName: 'שמות כלים', field: 'vehicleTypesAndCounts', width: 240 },
        { headerName: 'סוג השכרה', field: 'orderType', width: 100 },
        { headerName: 'תאריך לקיחה', field: 'date', width: 165 },
        {
          headerName: 'שולם',
          field: 'paid',
          width: 90,
          editable: true,
          cellClassRules: {
            'cell-unpaid': (params) => params.data.closed && (!params.value || Number(params.value) <= 0)
          }
        },
        { headerName: 'הערות הזמנה', field: 'remarks', width: 160, editable: true },
        reportCol,
        deleteCol
      ];
    }

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: orders,
      columnDefs,
      rowSelection: 'multiple',
      suppressRowClickSelection: true,
      defaultColDef: {
        sortable: true,
        filter: true,
        resizable: true,
        wrapHeaderText: true,
        autoHeaderHeight: true
      },
      onRowClicked: (e) => {
        if (!isOpen) return;
        const colId = e.event?.target?.closest('.ag-cell')?.getAttribute('col-id');
        if (['paid', 'remarks', '_report', '_del', 'id'].includes(colId)) return;
        openOrderDetailModal(e.data.id, scope);
      },
      onCellValueChanged: async (event) => {
        try {
          await apiFetch(`/api/orders/${event.data.id}`, {
            method: 'PUT',
            body: { [event.colDef.field]: event.newValue }
          });
          event.api.refreshCells({ rowNodes: [event.node], force: true });
          showToast('ההזמנה עודכנה');
        } catch (err) {
          event.node.setDataValue(event.colDef.field, event.oldValue);
          showToast(err.message, true);
        }
      }
    });

    bindQuickFilter();

    if (isOpen) {
      document.getElementById('btnAddOrder').addEventListener('click', openAddOrderModal);
      document.getElementById('btnShareOrderQr').addEventListener('click', () => openShareSignatureModal());

      // Live tick every second for elapsed timers & calculated amounts on open orders
      if (state.mainTimerId) clearInterval(state.mainTimerId);
      state.mainTimerId = setInterval(() => {
        const nowMs = getLiveServerNowMs();
        document.querySelectorAll('[data-order-timer-id]').forEach((el) => {
          const order = ordersById.get(Number(el.dataset.orderTimerId));
          if (!order) return;
          const startMs = parseLocalDateTimeMs(order.date);
          el.textContent = formatElapsedDuration(Math.max(0, nowMs - startMs));
        });
        document.querySelectorAll('[data-order-amount-id]').forEach((el) => {
          const order = ordersById.get(Number(el.dataset.orderAmountId));
          if (!order || !Array.isArray(order.itemsPricing)) return;
          let sum = 0;
          for (const it of order.itemsPricing) {
            if (it.paid && Number(it.paid_amount) > 0) {
              sum += Number(it.paid_amount);
            } else {
              sum += computeLiveItemPrice(it, nowMs).amount;
            }
          }
          el.textContent = `₪${sum}`;
        });
      }, 1000);
    }
    document.getElementById('btnExportOrders').addEventListener('click', () => {
      const name = isOpen ? 'הזמנות_פתוחות.csv' : isClosed ? 'הזמנות_סגורות.csv' : 'היסטוריית_הזמנות.csv';
      exportGridToCsv(name, [
        { header: 'מזהה הזמנה', field: 'id' },
        { header: 'שם לקוח', field: 'nameClient' },
        { header: 'טלפון לקוח', field: 'phone' },
        { header: 'כמות כלים', field: 'count' },
        { header: 'שמות כלים', field: 'vehicleTypesAndCounts' },
        { header: 'סוג השכרה', field: 'orderType' },
        { header: 'תאריך לקיחה', field: 'date' },
        { header: 'שולם', field: 'paid' },
        { header: 'הערות הזמנה', field: 'remarks' }
      ]);
    });
  }

  async function openAddOrderModal() {
    const [clients, vehicles] = await Promise.all([
      apiFetch('/api/clients'),
      apiFetch('/api/vehicles')
    ]);
    state.clientsCache = clients;
    state.vehiclesCache = vehicles;

    const tzDatalist = clients
      .map((c) => `<option value="${escapeHtml(`${c.tz} - ${c.name} ${c.family}`)}"></option>`)
      .join('');
    const vehicleDatalist = vehicles
      .filter((v) => v.status === 'פעיל')
      .map((v) => {
        if (isGenericPlateNum(v.num)) {
          return `<option value="0000">כלי ללא לוחית — בחירת סוג כלי (ללא הגבלת זמינות)</option>`;
        }
        return `<option value="${escapeHtml(v.num)}">${escapeHtml(`${v.name} (${v.type}) ${v.limited === 0 || v.available ? 'פנוי' : 'עסוק'}`)}</option>`;
      })
      .join('');

    openModal('הוספת הזמנה חדשה', `
      <form id="addOrderForm">
        <div id="ordWatchlistAlert" class="watchlist-alert-banner"></div>
        <input type="hidden" id="ordClientId">
        <datalist id="tzList">${tzDatalist}</datalist>
        <datalist id="vehNumList">${vehicleDatalist}</datalist>
        <div class="modal-grid-form">
          <div class="field-group">
            <label class="field-label" for="ordTz">תעודת זהות</label>
            <input id="ordTz" class="input_area" list="tzList" maxlength="15" placeholder="בחר או הקלד ת.ז (9 ספרות)" autocomplete="off">
            <div id="ordTzFeedback" class="field-msg"></div>
            <label class="checkbox-row passport-toggle">
              <input type="checkbox" id="ordIsPassport">
              <span>תייר / מספר דרכון</span>
            </label>
          </div>
          <div class="field-group">
            <label class="field-label" for="ordFamily">משפחה</label>
            <input id="ordFamily" class="input_area">
          </div>
          <div class="field-group">
            <label class="field-label" for="ordName">שם</label>
            <input id="ordName" class="input_area" value="הנגב" required>
          </div>
          <div class="field-group">
            <label class="field-label" for="ordPhone">טלפון</label>
            <input id="ordPhone" class="input_area" inputmode="tel" maxlength="16" placeholder="050-0000000">
            <div id="ordPhoneFeedback" class="field-msg"></div>
          </div>
          <div class="field-group">
            <label class="checkbox-row">
              <input type="checkbox" id="ordSigned" disabled>
              <span>האם הלקוח חתם</span>
            </label>
          </div>
          <div class="field-group">
            <label class="field-label" for="ordAmount">כמות כלים</label>
            <input type="number" id="ordAmount" class="input_area" min="1" max="30" value="1" required>
          </div>
        </div>

        <div id="numVehicleContainer"></div>

        <div class="modal-grid-form" style="margin-top: 12px;">
          <div class="field-group">
            <label class="field-label" for="ordPaid">סך שולם</label>
            <input type="number" step="any" id="ordPaid" class="input_area" value="0">
          </div>
          <div class="field-group" style="grid-column: span 2;">
            <label class="field-label" for="ordRemark">הערות הזמנה</label>
            <input id="ordRemark" class="input_area">
          </div>
        </div>

        <div class="modal-actions">
          <button type="submit" class="actionsButton">שמירה</button>
          <button type="button" class="secondaryButton" id="cancelOrderBtn">ביטול</button>
        </div>
      </form>
    `, 'wide');

    const tzInput = document.getElementById('ordTz');
    const ordPassportCb = document.getElementById('ordIsPassport');
    const ordPhoneInput = document.getElementById('ordPhone');

    const ordTzValidator = bindValidationFeedback(
      tzInput,
      document.getElementById('ordTzFeedback'),
      (v) => validateIsraeliId(v.split(' - ')[0].trim(), ordPassportCb.checked),
      true
    );
    const ordPhoneValidator = bindValidationFeedback(
      ordPhoneInput,
      document.getElementById('ordPhoneFeedback'),
      (v) => validateIsraeliPhone(v),
      true
    );

    ordPassportCb.addEventListener('change', () => {
      if (tzInput.value.trim()) ordTzValidator.validate(true);
    });

    tzInput.addEventListener('change', async () => {
      const raw = tzInput.value.trim();
      const tzOnly = raw.split(' - ')[0].replace(/[\s-]/g, '').trim();
      const match = clients.find((c) => c.tz === tzOnly);
      if (match) {
        document.getElementById('ordClientId').value = match.id;
        tzInput.value = match.tz;
        if (/[A-Za-z]/.test(match.tz)) ordPassportCb.checked = true;
        document.getElementById('ordName').value = match.name;
        document.getElementById('ordFamily').value = match.family;
        ordPhoneInput.value = match.phone;
        document.getElementById('ordSigned').checked = Boolean(match.signed);
        ordTzValidator.validate(true);
        if (match.phone) ordPhoneValidator.validate(true);
      } else {
        document.getElementById('ordClientId').value = '';
        document.getElementById('ordSigned').checked = false;
      }
      const alertBox = document.getElementById('ordWatchlistAlert');
      if (alertBox && state.enabledModules.watchlist && tzOnly) {
        try {
          const w = await apiFetch(`/api/watchlist/check?tz=${encodeURIComponent(tzOnly)}`);
          if (w.flagged && w.entry) {
            alertBox.style.display = 'block';
            alertBox.innerHTML = `⚠️ שימו לב! לקוח זה מסומן כ<strong>${escapeHtml(w.entry.severity)}</strong>: ${escapeHtml(w.entry.reason)}`;
          } else {
            alertBox.style.display = 'none';
          }
        } catch {
          alertBox.style.display = 'none';
        }
      } else if (alertBox) {
        alertBox.style.display = 'none';
      }
    });

    const container = document.getElementById('numVehicleContainer');
    const amountInput = document.getElementById('ordAmount');

    function renderVehicleSubcards() {
      const count = Math.max(1, Math.min(30, parseInt(amountInput.value, 10) || 1));
      const existingValues = Array.from(container.querySelectorAll('.vehicle-subcard')).map((card) => ({
        num: card.querySelector('.sub-num')?.value || '',
        vehicleType: card.querySelector('.sub-generic-type')?.value || '',
        rentalType: card.querySelector('.sub-type')?.value || 'שעתי',
        remarks: card.querySelector('.sub-remarks')?.value || ''
      }));

      container.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const prev = existingValues[i] || { num: '', vehicleType: '', rentalType: 'שעתי', remarks: '' };
        const genericOptionsHtml = (window.GENERIC_0000_OPTIONS || [])
          .map((opt) => `<option value="${escapeHtml(opt.value)}" ${prev.vehicleType === opt.value ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`)
          .join('');
        const fs = document.createElement('fieldset');
        fs.className = 'vehicle-subcard';
        fs.innerHTML = `
          <legend>${i + 1}.</legend>
          <div class="vehicle-subcard-grid">
            <div class="field-group" style="margin-bottom:0">
              <label class="field-label">מספר כלי</label>
              <input type="text" class="input_area sub-num" list="vehNumList" value="${escapeHtml(prev.num)}" required placeholder="הקלד מספר כלי (או 0000 ללא לוחית)">
              <div class="replaceable-text"></div>
              <select class="select_area sub-generic-type sub-generic-type-inline" style="display:none;" aria-label="בחירת סוג כלי">
                <option value="">בחר סוג כלי (לא חובה)...</option>
                ${genericOptionsHtml}
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0">
              <label class="field-label">סוג השכרה</label>
              <select class="select_area sub-type">
                <option value="שעתי" ${prev.rentalType === 'שעתי' ? 'selected' : ''}>שעתי</option>
                <option value="יומי" ${prev.rentalType === 'יומי' ? 'selected' : ''}>יומי</option>
                <option value="חודשי" ${prev.rentalType === 'חודשי' ? 'selected' : ''}>חודשי</option>
              </select>
            </div>
            <div class="field-group" style="margin-bottom:0">
              <label class="field-label">הערות כלי</label>
              <input type="text" class="input_area sub-remarks" value="${escapeHtml(prev.remarks)}">
            </div>
          </div>
        `;
        const numEl = fs.querySelector('.sub-num');
        const genericSel = fs.querySelector('.sub-generic-type');
        const infoEl = fs.querySelector('.replaceable-text');
        const updateVehicleHint = () => {
          const rawVal = numEl.value.trim();
          const val = rawVal.toLowerCase();
          if (isGenericPlateNum(rawVal)) {
            infoEl.style.display = 'none';
            genericSel.style.display = 'block';
            return;
          }
          genericSel.style.display = 'none';
          infoEl.style.display = 'block';
          if (!val) {
            infoEl.textContent = '';
            infoEl.className = 'replaceable-text';
            return;
          }
          const v = vehicles.find((x) => x.num.toLowerCase() === val);
          if (v) {
            const isAvail = v.limited === 0 || Boolean(v.available);
            infoEl.textContent = `${v.name} (${v.type || 'ללא סוג'})${isAvail ? '' : ' — שימו לב: הכלי עסוק!'}`;
            infoEl.className = 'replaceable-text' + (isAvail ? '' : ' warn');
          } else {
            infoEl.textContent = 'מספר כלי לא נמצא ברשימה (יישמר ככלי כללי)';
            infoEl.className = 'replaceable-text warn';
          }
        };
        numEl.addEventListener('input', updateVehicleHint);
        updateVehicleHint();
        container.appendChild(fs);
      }
    }

    amountInput.addEventListener('input', renderVehicleSubcards);
    renderVehicleSubcards();

    document.getElementById('cancelOrderBtn').addEventListener('click', closeModal);
    document.getElementById('addOrderForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const existingClientId = document.getElementById('ordClientId').value || null;
      let tzVal = tzInput.value.trim();
      let phoneVal = ordPhoneInput.value.trim();

      if (!existingClientId) {
        const tzRes = ordTzValidator.validate(true);
        if (!tzRes.ok) {
          showToast(tzRes.error, true);
          tzInput.focus();
          return;
        }
        const phoneRes = ordPhoneValidator.validate(true);
        if (!phoneRes.ok) {
          showToast(phoneRes.error, true);
          ordPhoneInput.focus();
          return;
        }
        tzVal = tzRes.value;
        phoneVal = phoneRes.value;
      }

      const subVehicles = Array.from(container.querySelectorAll('.vehicle-subcard')).map((card) => ({
        num: card.querySelector('.sub-num').value.trim(),
        vehicleType: card.querySelector('.sub-generic-type')?.value || '',
        rentalType: card.querySelector('.sub-type').value,
        remarks: card.querySelector('.sub-remarks').value.trim()
      }));
      try {
        await apiFetch('/api/orders', {
          method: 'POST',
          body: {
            idClient: existingClientId,
            tz: tzVal,
            isPassport: ordPassportCb.checked,
            name: document.getElementById('ordName').value.trim(),
            family: document.getElementById('ordFamily').value.trim(),
            phone: phoneVal,
            paid: document.getElementById('ordPaid').value,
            remarks: document.getElementById('ordRemark').value.trim(),
            vehicles: subVehicles
          }
        });
        closeModal();
        showToast('ההזמנה נוצרה בהצלחה');
        if (state.currentView === 'home') renderHomeView();
        else renderOrdersView('open');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  async function openOrderDetailModal(orderId, parentScope) {
    openModal('פירוט הזמנה ותשלום לפי כלי', `<div class="loading-inline"><div class="spinner"></div><div>טוען פרטי הזמנה...</div></div>`, 'wide');
    try {
      const [detailData, vehicles] = await Promise.all([
        apiFetch(`/api/orders/${orderId}`),
        apiFetch('/api/vehicles')
      ]);
      const { order, items, serverNow } = detailData;
      if (serverNow) syncServerClock(serverNow);
      state.vehiclesCache = vehicles;

      const itemsById = new Map(items.map((it) => [it.id, it]));

      modalBody.innerHTML = `
        <div class="order-summary-cards">
          <div class="order-summary-card">
            <div class="osc-label">לקוח</div>
            <div class="osc-val" style="font-size:16px;">${escapeHtml(order.nameClient)}</div>
            <div style="font-size:12.5px;color:#666;">${escapeHtml(order.client_phone || '-')}</div>
          </div>
          <div class="order-summary-card">
            <div class="osc-label">סה"כ לתשלום (מחושב)</div>
            <div class="osc-val" id="odCalcTotal">₪${escapeHtml(order.calculatedTotal || 0)}</div>
          </div>
          <div class="order-summary-card">
            <div class="osc-label">שולם בפועל</div>
            <div class="osc-val green" id="odPaidTotal">₪${escapeHtml(order.paid || 0)}</div>
          </div>
          <div class="order-summary-card">
            <div class="osc-label">יתרה לתשלום</div>
            <div class="osc-val" id="odBalanceTotal">₪0</div>
            <div style="font-size:12px;color:#555;" id="odPaidCountBadge"></div>
          </div>
        </div>

        <div class="order-detail-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="actionsButton" id="btnMarkAllPaid" style="margin:0;padding:7px 14px;font-size:14px;">✓ סמן הכל כשולם</button>
            <button type="button" class="secondaryButton" id="btnMarkAllUnpaid" style="margin:0;padding:7px 14px;font-size:14px;">✕ בטל תשלום לכולם</button>
            ${state.enabledModules.cashRegister ? `
              <select id="odPaymentMethod" class="select_area" style="width:auto;min-width:135px;padding:6px 10px;font-size:13.5px;" title="אמצעי תשלום">
                <option value="" ${!order.payment_method ? 'selected' : ''}>אמצעי תשלום...</option>
                <option value="מזומן" ${order.payment_method === 'מזומן' ? 'selected' : ''}>מזומן</option>
                <option value="אשראי" ${order.payment_method === 'אשראי' ? 'selected' : ''}>אשראי</option>
                <option value="ביט" ${order.payment_method === 'ביט' ? 'selected' : ''}>ביט</option>
                <option value="פייבוקס" ${order.payment_method === 'פייבוקס' ? 'selected' : ''}>פייבוקס</option>
                <option value="העברה בנקאית" ${order.payment_method === 'העברה בנקאית' ? 'selected' : ''}>העברה בנקאית</option>
              </select>
            ` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:13px;color:#555;">בחר שורות להחזרה:</span>
            <button type="button" class="actionsButton" id="btnReturnSelectedItems" style="margin:0;padding:7px 14px;font-size:14px;">החזר כלים שנבחרו</button>
            <button type="button" class="menuButton" id="btnAddItemToOrder">+ הוסף כלי</button>
          </div>
        </div>
        <div id="orderItemsGrid" class="grid-wrapper ag-theme-alpine" style="height: 360px; min-height: 260px;"></div>
      `;

      const pmSel = document.getElementById('odPaymentMethod');
      if (pmSel) {
        pmSel.addEventListener('change', async () => {
          try {
            await apiFetch(`/api/orders/${orderId}/payment-method`, {
              method: 'PUT',
              body: { payment_method: pmSel.value }
            });
            showToast('אמצעי התשלום עודכן');
          } catch (err) {
            showToast(err.message, true);
          }
        });
      }

      function refreshOrderSummaryTotals() {
        const nowMs = getLiveServerNowMs();
        let calcTotal = 0;
        let paidTotal = 0;
        let paidCount = 0;
        for (const it of items) {
          const live = computeLiveItemPrice(it, nowMs);
          const isPaid = Boolean(Number(it.paid || 0));
          const lockedAmt = Number(it.paid_amount || 0);
          const itemAmt = isPaid && lockedAmt > 0 ? lockedAmt : live.amount;
          calcTotal += itemAmt;
          if (isPaid) {
            paidCount++;
            paidTotal += lockedAmt > 0 ? lockedAmt : live.amount;
          }
        }
        const balance = Math.max(0, calcTotal - paidTotal);
        const calcEl = document.getElementById('odCalcTotal');
        const paidEl = document.getElementById('odPaidTotal');
        const balEl = document.getElementById('odBalanceTotal');
        const badgeEl = document.getElementById('odPaidCountBadge');
        if (calcEl) calcEl.textContent = `₪${calcTotal}`;
        if (paidEl) paidEl.textContent = `₪${paidTotal}`;
        if (balEl) {
          balEl.textContent = `₪${balance}`;
          balEl.className = 'osc-val ' + (balance === 0 ? 'green' : 'red');
        }
        if (badgeEl) badgeEl.textContent = `${paidCount} מתוך ${items.length} כלים שולמו`;
      }

      state.modalGridApi = agGrid.createGrid(document.getElementById('orderItemsGrid'), {
        enableRtl: true,
        localeText: AG_GRID_LOCALE_HE,
        rowData: items,
        rowSelection: 'multiple',
        suppressRowClickSelection: true,
        columnDefs: [
          {
            headerName: 'כלי (לוחית)',
            field: 'vehicle_num',
            width: 170,
            checkboxSelection: (p) => !p.data.returned,
            headerCheckboxSelection: true,
            valueGetter: (p) => `${p.data.vehicle_num}${p.data.vehicle_name ? ' - ' + p.data.vehicle_name : ''}`
          },
          { headerName: 'סוג', field: 'vehicle_type', width: 95 },
          {
            headerName: 'תעריף',
            field: '_rate',
            width: 118,
            valueGetter: (p) => formatRateLabel(p.data)
          },
          {
            headerName: 'זמן בחוץ',
            field: '_elapsed',
            width: 108,
            cellRenderer: (params) => {
              const live = computeLiveItemPrice(params.data, getLiveServerNowMs());
              const span = document.createElement('span');
              span.className = 'live-timer-badge' + (live.isReturned ? ' frozen' : '');
              span.dataset.itemTimerId = String(params.data.id);
              span.textContent = formatElapsedDuration(live.elapsedMs);
              return span;
            }
          },
          {
            headerName: 'לתשלום',
            field: 'calculatedAmount',
            width: 95,
            cellRenderer: (params) => {
              const d = params.data;
              const live = computeLiveItemPrice(d, getLiveServerNowMs());
              const isPaid = Boolean(Number(d.paid || 0));
              const amt = isPaid && Number(d.paid_amount) > 0 ? Number(d.paid_amount) : live.amount;
              const span = document.createElement('span');
              span.className = 'live-amount-val ' + (isPaid ? 'paid' : 'unpaid');
              span.dataset.itemAmountId = String(d.id);
              span.textContent = `₪${amt}`;
              return span;
            }
          },
          {
            headerName: 'שולם?',
            field: 'paid',
            width: 112,
            cellRenderer: (params) => {
              const d = params.data;
              const label = document.createElement('label');
              label.className = 'item-pay-toggle';
              const cb = document.createElement('input');
              cb.type = 'checkbox';
              cb.checked = Boolean(Number(d.paid || 0));
              const text = document.createElement('span');
              text.textContent = cb.checked ? 'שולם' : 'לא שולם';
              text.style.color = cb.checked ? '#007a00' : '#c0392b';

              cb.addEventListener('change', async () => {
                const wantPaid = cb.checked;
                const live = computeLiveItemPrice(d, getLiveServerNowMs());
                try {
                  const res = await apiFetch(`/api/orders/${orderId}/items/${d.id}/payment`, {
                    method: 'PUT',
                    body: { paid: wantPaid, paid_amount: wantPaid ? live.amount : 0 }
                  });
                  d.paid = res.paid;
                  d.paid_amount = res.paid_amount;
                  text.textContent = wantPaid ? 'שולם' : 'לא שולם';
                  text.style.color = wantPaid ? '#007a00' : '#c0392b';
                  const amtEl = document.querySelector(`[data-item-amount-id="${d.id}"]`);
                  if (amtEl) {
                    amtEl.className = 'live-amount-val ' + (wantPaid ? 'paid' : 'unpaid');
                    amtEl.textContent = `₪${wantPaid ? res.paid_amount : live.amount}`;
                  }
                  refreshOrderSummaryTotals();
                  showToast(wantPaid ? `הכלי ${d.vehicle_num} סומן כשולם (₪${res.paid_amount})` : `בוטל סימון תשלום לכלי ${d.vehicle_num}`);
                  if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
                } catch (err) {
                  cb.checked = !wantPaid;
                  showToast(err.message, true);
                }
              });

              label.appendChild(cb);
              label.appendChild(text);
              return label;
            }
          },
          { headerName: 'תאריך לקיחה', field: 'date_start', width: 152 },
          {
            headerName: 'תאריך החזרה',
            field: 'date_end',
            width: 152,
            valueFormatter: (p) => p.value || 'בחוץ כעת'
          },
          { headerName: 'סוג השכרה', field: 'rental_type', width: 92 },
          { headerName: 'הערות', field: 'remarks', minWidth: 110, flex: 1 },
          {
            headerName: 'הסר',
            field: '_remove',
            width: 70,
            sortable: false,
            filter: false,
            cellRenderer: (params) => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'cell-icon-btn';
              btn.title = 'הסר כלי מהזמנה';
              btn.innerHTML = ICONS.delete;
              btn.addEventListener('click', async () => {
                const c = await Swal.fire({
                  title: 'הסרת כלי מההזמנה',
                  text: `להסיר את ${params.data.vehicle_num} מההזמנה?`,
                  icon: 'warning',
                  showCancelButton: true,
                  confirmButtonColor: '#c0392b',
                  confirmButtonText: 'הסר',
                  cancelButtonText: 'ביטול'
                });
                if (!c.isConfirmed) return;
                await apiFetch(`/api/orders/${orderId}/items/${params.data.id}`, { method: 'DELETE' });
                showToast('הכלי הוסר מההזמנה');
                await openOrderDetailModal(orderId, parentScope);
                if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
              });
              return btn;
            }
          }
        ],
        defaultColDef: { sortable: true, filter: true, resizable: true }
      });

      refreshOrderSummaryTotals();

      // Live tick inside Order Detail modal every second
      state.modalTimerId = setInterval(() => {
        const nowMs = getLiveServerNowMs();
        document.querySelectorAll('[data-item-timer-id]').forEach((el) => {
          const it = itemsById.get(Number(el.dataset.itemTimerId));
          if (!it) return;
          const live = computeLiveItemPrice(it, nowMs);
          el.textContent = formatElapsedDuration(live.elapsedMs);
        });
        document.querySelectorAll('[data-item-amount-id]').forEach((el) => {
          const it = itemsById.get(Number(el.dataset.itemAmountId));
          if (!it || Number(it.paid || 0) === 1) return;
          const live = computeLiveItemPrice(it, nowMs);
          el.textContent = `₪${live.amount}`;
        });
        refreshOrderSummaryTotals();
      }, 1000);

      document.getElementById('btnMarkAllPaid').addEventListener('click', async () => {
        try {
          const res = await apiFetch(`/api/orders/${orderId}/payment-all`, {
            method: 'PUT',
            body: { paid: true }
          });
          showToast(`כל הכלים בהזמנה סומנו כשולמו (סה"כ ₪${res.orderPaid})`);
          await openOrderDetailModal(orderId, parentScope);
          if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
        } catch (err) {
          showToast(err.message, true);
        }
      });

      document.getElementById('btnMarkAllUnpaid').addEventListener('click', async () => {
        try {
          await apiFetch(`/api/orders/${orderId}/payment-all`, {
            method: 'PUT',
            body: { paid: false }
          });
          showToast('בוטל סימון התשלום לכל הכלים בהזמנה');
          await openOrderDetailModal(orderId, parentScope);
          if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
        } catch (err) {
          showToast(err.message, true);
        }
      });

      document.getElementById('btnReturnSelectedItems').addEventListener('click', async () => {
        const selected = state.modalGridApi.getSelectedRows();
        if (selected.length === 0) {
          return showToast('בחר לפחות כלי אחד להחזרה', true);
        }
        try {
          const res = await apiFetch(`/api/orders/${orderId}/return-items`, {
            method: 'POST',
            body: { itemIds: selected.map((s) => s.id) }
          });
          showToast(res.orderClosed ? 'כל הכלים הוחזרו — ההזמנה נסגרה!' : 'הכלים שנבחרו הוחזרו בהצלחה');
          if (res.orderClosed) {
            closeModal();
          } else {
            await openOrderDetailModal(orderId, parentScope);
          }
          if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
        } catch (err) {
          showToast(err.message, true);
        }
      });

      document.getElementById('btnAddItemToOrder').addEventListener('click', async () => {
        const datalistOpts = state.vehiclesCache
          .filter((v) => v.status === 'פעיל')
          .map((v) => `<option value="${escapeHtml(v.num)}">${escapeHtml(`${v.name} (${v.type})`)}</option>`)
          .join('');

        const swalRes = await Swal.fire({
          title: 'הוסף כלי',
          html: `
            <div dir="rtl" style="text-align:right;">
              <datalist id="numVehicleListSwal">${datalistOpts}</datalist>
              <label style="display:block;font-size:13px;color:#555;margin-bottom:4px;">מספר כלי</label>
              <input id="swalVehNum" class="swal2-input" list="numVehicleListSwal" style="width:90%;margin:0 0 12px 0;" placeholder="בחר או הקלד מספר כלי">
              <div style="margin: 10px 0;">
                <label style="margin-left:18px;cursor:pointer;"><input type="radio" name="swalRentType" value="שעתי" checked> שעתי</label>
                <label style="cursor:pointer;"><input type="radio" name="swalRentType" value="יומי"> יומי</label>
              </div>
              <label style="display:block;font-size:13px;color:#555;margin-bottom:4px;">הערות</label>
              <input id="swalVehRemarks" class="swal2-input" style="width:90%;margin:0;" placeholder="הערות כלי">
            </div>
          `,
          showCancelButton: true,
          confirmButtonColor: '#00b300',
          confirmButtonText: 'שלח',
          cancelButtonText: 'בטל',
          preConfirm: () => {
            const num = document.getElementById('swalVehNum').value.trim();
            if (!num) {
              Swal.showValidationMessage('יש להזין מספר כלי');
              return false;
            }
            const rentalType = document.querySelector('input[name="swalRentType"]:checked')?.value || 'שעתי';
            const remarks = document.getElementById('swalVehRemarks').value.trim();
            return { num, rentalType, remarks };
          }
        });

        if (!swalRes.isConfirmed || !swalRes.value) return;
        try {
          await apiFetch(`/api/orders/${orderId}/items`, {
            method: 'POST',
            body: swalRes.value
          });
          showToast('הכלי נוסף להזמנה');
          await openOrderDetailModal(orderId, parentScope);
          if (parentScope === 'home') renderHomeView();
      else renderOrdersView(parentScope);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    } catch (err) {
      closeModal();
      showToast(err.message, true);
    }
  }

  async function handleReopenOrder(order, scope) {
    const res = await Swal.fire({
      title: 'פתיחת הזמנה מחדש',
      text: `להחזיר את ההזמנה של ${order.nameClient} להזמנות פתוחות?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#00b300',
      confirmButtonText: 'פתח הזמנה',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/orders/${order.id}/reopen`, { method: 'POST' });
      showToast('ההזמנה נפתחה מחדש');
      renderOrdersView(scope);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleDeleteOrder(order, scope) {
    const res = await Swal.fire({
      title: 'מחיקת הזמנה',
      text: `האם למחוק את הזמנה #${order.id} של ${order.nameClient}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c0392b',
      confirmButtonText: 'מחק',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/orders/${order.id}`, { method: 'DELETE' });
      showToast('ההזמנה נמחקה');
      renderOrdersView(scope);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // =========================================================================
  // VIEW 6: החתמה (RICH TEXT WAIVER EDITOR - SUMMERNOTE STYLE)
  // =========================================================================
  async function renderSignatureTextView() {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען עורך כתב שחרור...</div></div>`;
    const data = await apiFetch('/api/signature-text');

    mainContent.innerHTML = `
      <div style="margin-bottom: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
        <button type="button" class="actionsButton" id="saveWaiverBtn">שמירה</button>
        <button type="button" class="menuButton" id="waiverShareQrBtn" style="background:#16698c;">QR / שליחה בוואטסאפ</button>
      </div>
      <div class="waiver-editor-wrap">
        <div class="waiver-toolbar" id="waiverToolbar">
          <select id="edBlock" title="עיצוב">
            <option value="p">רגיל</option>
            <option value="h2">כותרת 2</option>
            <option value="h3">כותרת 3</option>
            <option value="h4">כותרת 4</option>
          </select>
          <select id="edFont" title="גופן">
            <option value="Rubik">Rubik</option>
            <option value="Helvetica">Helvetica</option>
            <option value="Arial">Arial</option>
            <option value="David">David</option>
          </select>
          <select id="edSize" title="גודל גופן">
            <option value="2">12</option>
            <option value="3" selected>14</option>
            <option value="4">18</option>
            <option value="5">24</option>
          </select>
          <button type="button" data-cmd="bold" title="מודגש (CTRL+B)"><b>B</b></button>
          <button type="button" data-cmd="italic" title="נטוי (CTRL+I)"><i>I</i></button>
          <button type="button" data-cmd="underline" title="קו תחתון (CTRL+U)"><u>U</u></button>
          <button type="button" data-cmd="removeFormat" title="נקה עיצוב">נקה עיצוב</button>
          <input type="color" id="edColor" title="צבע טקסט" value="#212121" style="height:28px;width:34px;border:1px solid #ccc;border-radius:3px;cursor:pointer;">
          <button type="button" data-cmd="insertUnorderedList" title="רשימת תבליטים">• רשימה</button>
          <button type="button" data-cmd="insertOrderedList" title="רשימה ממוספרת">1. ממוספרת</button>
          <button type="button" data-cmd="justifyRight" title="יישור לימין">ימין</button>
          <button type="button" data-cmd="justifyCenter" title="יישור למרכז">מרכז</button>
          <button type="button" data-cmd="justifyLeft" title="יישור לשמאל">שמאל</button>
          <button type="button" id="edLinkBtn" title="קישור">קישור</button>
          <button type="button" id="edCodeToggle" title="תצוגת קוד">&lt;/&gt; קוד</button>
        </div>
        <div id="waiverEditable" class="waiver-editable" contenteditable="true"></div>
        <textarea id="waiverCodeArea" class="waiver-code-area" style="display:none;"></textarea>
      </div>
    `;

    const editable = document.getElementById('waiverEditable');
    const codeArea = document.getElementById('waiverCodeArea');
    const codeToggle = document.getElementById('edCodeToggle');
    editable.innerHTML = data.html || '';

    let codeMode = false;

    document.getElementById('waiverToolbar').querySelectorAll('button[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (codeMode) return;
        editable.focus();
        document.execCommand(btn.dataset.cmd, false, null);
      });
    });

    document.getElementById('edBlock').addEventListener('change', (e) => {
      if (codeMode) return;
      editable.focus();
      document.execCommand('formatBlock', false, e.target.value);
    });

    document.getElementById('edFont').addEventListener('change', (e) => {
      if (codeMode) return;
      editable.focus();
      document.execCommand('fontName', false, e.target.value);
    });

    document.getElementById('edSize').addEventListener('change', (e) => {
      if (codeMode) return;
      editable.focus();
      document.execCommand('fontSize', false, e.target.value);
    });

    document.getElementById('edColor').addEventListener('input', (e) => {
      if (codeMode) return;
      editable.focus();
      document.execCommand('foreColor', false, e.target.value);
    });

    document.getElementById('edLinkBtn').addEventListener('click', () => {
      if (codeMode) return;
      const url = prompt('הזן כתובת קישור (URL):', 'https://');
      if (url) {
        editable.focus();
        document.execCommand('createLink', false, url);
      }
    });

    codeToggle.addEventListener('click', () => {
      codeMode = !codeMode;
      codeToggle.classList.toggle('active', codeMode);
      if (codeMode) {
        codeArea.value = editable.innerHTML;
        editable.style.display = 'none';
        codeArea.style.display = 'block';
      } else {
        editable.innerHTML = codeArea.value;
        codeArea.style.display = 'none';
        editable.style.display = 'block';
      }
    });

    document.getElementById('waiverShareQrBtn')?.addEventListener('click', () => openShareSignatureModal());
    document.getElementById('saveWaiverBtn').addEventListener('click', async () => {
      const html = codeMode ? codeArea.value : editable.innerHTML;
      try {
        await apiFetch('/api/signature-text', { method: 'PUT', body: { html } });
        showToast('נוסח ההחתמה נשמר בהצלחה');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // =========================================================================
  // VIEW 9: משתמשים (USERS MANAGEMENT)
  // =========================================================================
  async function renderUsersView(targetEl = null) {
    const host = targetEl || document.getElementById('adminSettingsBody') || mainContent;
    destroyMainGrid();
    host.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען משתמשים...</div></div>`;

    const [users, joinCodeData] = await Promise.all([
      apiFetch('/api/users'),
      apiFetch('/api/auth/join-code').catch(() => ({ code: '' }))
    ]);
    const pageLabelMap = Object.fromEntries(PAGE_DEFS.map((p) => [p.id, p.label]));

    host.innerHTML = `
      <div class="join-code-bar">
        <div>
          <strong style="font-size:14.5px;">סיסמת הצטרפות לעובדים (בכניסה עם Google):</strong>
          <div style="font-size:12.5px;color:var(--text-secondary);">עובד חדש שמתחבר בגוגל יכול להזין סיסמה זו כדי להיכנס מיד בהרשאת עובד, או לשלוח בקשת אישור. השארה ריקה = אישור מנהל בלבד.</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <input type="text" id="workerJoinCodeInput" class="input_area" style="width:170px;padding:7px 10px;font-size:14px;" value="${escapeHtml(joinCodeData.code || '')}" placeholder="למשל: 1234">
          <button type="button" class="actionsButton" id="btnSaveJoinCode" style="margin:0;padding:7px 14px;font-size:13.5px;">שמור סיסמה</button>
          <button type="button" class="menuButton" id="btnAddUser" style="margin:0;">+ הוסף משתמש</button>
        </div>
      </div>
      <div id="usersGrid" class="grid-wrapper ag-theme-alpine" style="flex:1 1 0;min-height:240px;"></div>
    `;

    document.getElementById('btnSaveJoinCode').addEventListener('click', async () => {
      const code = document.getElementById('workerJoinCodeInput').value.trim();
      try {
        await apiFetch('/api/auth/join-code', { method: 'PUT', body: { code } });
        showToast(code ? 'סיסמת ההצטרפות לעובדים עודכנה' : 'סיסמת ההצטרפות כובתה (אישור מנהל בלבד)');
      } catch (err) {
        showToast(err.message, true);
      }
    });

    state.gridApi = agGrid.createGrid(document.getElementById('usersGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowHeight: 48,
      rowData: users,
      columnDefs: [
        { headerName: 'שם תצוגה', field: 'display_name', width: 155 },
        { headerName: 'מייל / שם משתמש', valueGetter: (p) => p.data.email || p.data.username, width: 205 },
        {
          headerName: 'תפקיד',
          field: 'is_admin',
          width: 95,
          cellRenderer: (p) => {
            const span = document.createElement('span');
            span.className = 'status-badge ' + (p.value ? 'blue' : 'green');
            span.textContent = p.value ? 'מנהל' : 'עובד';
            return span;
          }
        },
        {
          headerName: 'סטטוס',
          field: 'approval_status',
          width: 130,
          cellRenderer: (p) => {
            const d = p.data;
            const span = document.createElement('span');
            if (String(d.approval_status || '').startsWith('pending')) {
              span.className = 'status-badge amber';
              span.textContent = 'ממתין לאישור';
            } else if (d.active) {
              span.className = 'status-badge green';
              span.textContent = 'פעיל ✓';
            } else {
              span.className = 'status-badge red';
              span.textContent = 'מושבת';
            }
            return span;
          }
        },
        {
          headerName: 'גישה לדפים',
          field: 'allowed_pages',
          flex: 1,
          minWidth: 200,
          cellRenderer: (p) => {
            if (p.data.is_admin || p.data.all_pages) {
              return '<span class="um-tag-all">כל הדפים</span>';
            }
            const names = (p.value || []).map((id) => pageLabelMap[id] || id);
            return escapeHtml(names.join(' | '));
          }
        },
        {
          headerName: 'פעולות',
          field: '_actions',
          width: 245,
          sortable: false,
          filter: false,
          cellRenderer: (params) => {
            const wrap = document.createElement('div');
            wrap.style.display = 'flex';
            wrap.style.alignItems = 'center';
            wrap.style.gap = '6px';
            wrap.style.paddingTop = '4px';

            if (String(params.data.approval_status || '').startsWith('pending')) {
              const approveBtn = document.createElement('button');
              approveBtn.type = 'button';
              approveBtn.className = 'actionsButton';
              approveBtn.style.cssText = 'padding:4px 10px;font-size:12.5px;margin:0;background:#16a34a;';
              approveBtn.textContent = '✓ אשר כעובד';
              approveBtn.addEventListener('click', async () => {
                try {
                  await apiFetch(`/api/users/${params.data.id}/approve`, { method: 'POST' });
                  showToast(`${params.data.display_name} אושר כעובד!`);
                  renderUsersView(host);
                } catch (err) {
                  showToast(err.message, true);
                }
              });
              wrap.appendChild(approveBtn);
            }

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'actionsButton';
            editBtn.style.padding = '4px 12px';
            editBtn.style.fontSize = '13px';
            editBtn.style.margin = '0';
            editBtn.textContent = 'הרשאות';
            editBtn.addEventListener('click', () => openUserModal(params.data));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'dangerButton';
            delBtn.style.padding = '4px 10px';
            delBtn.style.fontSize = '13px';
            delBtn.style.margin = '0';
            delBtn.textContent = 'מחק';
            delBtn.addEventListener('click', () => handleDeleteUser(params.data));

            wrap.appendChild(editBtn);
            wrap.appendChild(delBtn);
            return wrap;
          }
        }
      ],
      defaultColDef: { sortable: true, filter: true, resizable: true }
    });

    document.getElementById('btnAddUser').addEventListener('click', () => openUserModal(null));
  }

  function openUserModal(existing) {
    const isEdit = Boolean(existing);
    const selectedPages = new Set(existing?.allowed_pages || []);
    const allPages = existing ? existing.all_pages : true;

    const permissionPageOptions = PAGE_DEFS.filter((p) => !p.adminOnly && (!p.moduleKey || state.enabledModules[p.moduleKey]));
    const pagesHtml = permissionPageOptions.map(
      (p) => `
        <label class="checkbox-row" style="font-size:14px;">
          <input type="checkbox" class="um-page-cb" value="${p.id}" ${selectedPages.has(p.id) ? 'checked' : ''}>
          <span>${escapeHtml(p.label)}</span>
        </label>
      `
    ).join('');

    openModal(isEdit ? 'עריכת משתמש' : 'הוסף משתמש', `
      <form id="userForm">
        <div class="field-group">
          <label class="field-label" for="uDisplay">שם תצוגה *</label>
          <input id="uDisplay" class="input_area" required value="${escapeHtml(existing?.display_name || '')}">
        </div>
        <div class="field-group">
          <label class="field-label" for="uUsername">שם משתמש לכניסה *</label>
          <input id="uUsername" class="input_area" dir="ltr" required value="${escapeHtml(existing?.username || '')}">
        </div>
        <div class="field-group">
          <label class="field-label" for="uPassword">סיסמה ${isEdit ? '(השאר ריק ללא שינוי)' : '*'}</label>
          <input type="password" id="uPassword" class="input_area" dir="ltr" ${isEdit ? '' : 'required'}>
        </div>
        <div class="field-group">
          <label class="field-label" for="uLogo">לוגו</label>
          <select id="uLogo" class="select_area">
            <option value="logo_anegev.png" ${existing?.logo === 'logo_anegev.png' ? 'selected' : ''}>logo_anegev.png</option>
            <option value="logo.png" ${existing?.logo === 'logo.png' ? 'selected' : ''}>logo.png</option>
            <option value="logo_ip.png" ${existing?.logo === 'logo_ip.png' ? 'selected' : ''}>logo_ip.png</option>
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;margin-top:8px;">
          <label class="checkbox-row">
            <input type="checkbox" id="uIsAdmin" ${existing?.is_admin ? 'checked' : ''}>
            <span>מנהל (ניהול משתמשים)</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="uActive" ${existing ? (existing.active ? 'checked' : '') : 'checked'}>
            <span>פעיל</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="uAllPages" ${allPages ? 'checked' : ''}>
            <span>גישה לכל הדפים</span>
          </label>
        </div>
        <div id="umPagesWrap" class="um-pages-wrap" style="display:${allPages ? 'none' : 'grid'};">
          ${pagesHtml}
        </div>
        <div class="modal-actions">
          <button type="submit" class="actionsButton" style="background:#008000;">שמור</button>
          <button type="button" class="secondaryButton" id="cancelUserBtn">ביטול</button>
        </div>
      </form>
    `, 'narrow');

    const allCb = document.getElementById('uAllPages');
    const pagesWrap = document.getElementById('umPagesWrap');
    allCb.addEventListener('change', () => {
      pagesWrap.style.display = allCb.checked ? 'none' : 'grid';
    });

    document.getElementById('cancelUserBtn').addEventListener('click', closeModal);
    document.getElementById('userForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const allowed_pages = Array.from(pagesWrap.querySelectorAll('.um-page-cb:checked')).map((c) => c.value);
      const payload = {
        display_name: document.getElementById('uDisplay').value.trim(),
        username: document.getElementById('uUsername').value.trim(),
        password: document.getElementById('uPassword').value,
        logo: document.getElementById('uLogo').value,
        is_admin: document.getElementById('uIsAdmin').checked,
        active: document.getElementById('uActive').checked,
        all_pages: allCb.checked,
        allowed_pages
      };
      try {
        if (isEdit) {
          await apiFetch(`/api/users/${existing.id}`, { method: 'PUT', body: payload });
          showToast('המשתמש עודכן בהצלחה');
        } else {
          await apiFetch('/api/users', { method: 'POST', body: payload });
          showToast('המשתמש נוסף בהצלחה');
        }
        closeModal();
        renderUsersView();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  async function handleDeleteUser(user) {
    const res = await Swal.fire({
      title: 'מחיקת משתמש',
      text: `האם למחוק את המשתמש ${user.display_name} (${user.username})?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#c0392b',
      confirmButtonText: 'מחק',
      cancelButtonText: 'ביטול'
    });
    if (!res.isConfirmed) return;
    try {
      await apiFetch(`/api/users/${user.id}`, { method: 'DELETE' });
      showToast('המשתמש נמחק');
      renderUsersView();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function backToModulesBarHtml() {
    if (!state.user?.is_admin) return '';
    return `
      <div class="back-to-modules-bar">
        <button type="button" class="back-to-modules-btn" data-back-to-modules="1">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
          <span>חזרה להגדרות מנהל (ניהול מסכים)</span>
        </button>
      </div>
    `;
  }

  function bindBackToModulesBtn() {
    const btn = mainContent.querySelector('[data-back-to-modules]');
    if (btn) {
      btn.addEventListener('click', () => {
        state.adminSettingsTab = 'modules';
        navigate('adminSettings');
      });
    }
  }

  // =========================================================================
  // ADMIN SETTINGS CONTAINER (הגדרות מנהל: פרטי עסק ומיתוג + ניהול מסכים + משתמשים)
  // =========================================================================
  function openFirstTimeBrandingModal() {
    let pendingLogoDataUrl = '';
    openModal('ברוכים הבאים! הגדרת העסק שלך', `
      <form id="firstBrandingForm">
        <p style="margin:0 0 14px 0;font-size:14px;color:var(--text-secondary);line-height:1.6;">
          הגדירו את שם העסק והלוגו — המערכת תעדכן אותם אוטומטית בתפריט, בפביקון בדפדפן, בטופס ההחתמה, בשלט ה-QR ובטופס החתום.
          ניתן לשנות זאת בכל עת תחת <strong>הגדרות מנהל ← פרטי עסק ומיתוג</strong>.
        </p>
        <div class="field-group">
          <label class="field-label" for="obBizName">שם העסק *</label>
          <input id="obBizName" class="input_area" required value="${escapeHtml(getBusinessName())}" placeholder="למשל: כלי רכב הנגב">
        </div>
        <div class="field-group">
          <label class="field-label" for="obBizSub">תיאור קצר (כותרת משנה)</label>
          <input id="obBizSub" class="input_area" value="${escapeHtml(state.branding?.businessSubtitle || 'מערכת ניהול צי')}" placeholder="למשל: השכרת קורקינטים ואופניים">
        </div>
        <div class="field-group">
          <label class="field-label">לוגו העסק (יוצג גם בפביקון ובטופס ההחתמה)</label>
          <input type="file" id="obLogoFile" accept="image/*" style="display:none;">
          <div class="branding-logo-drop">
            <img id="obLogoPreview" class="branding-logo-preview" src="${escapeHtml(getBusinessLogoUrl())}" alt="תצוגה מקדימה">
            <label for="obLogoFile" class="menuButton" style="margin:0;cursor:pointer;">העלאת תמונת לוגו</label>
          </div>
        </div>
        <div class="field-group">
          <label class="checkbox-row">
            <input type="checkbox" id="obUpdateWaiver" checked>
            <span>עדכן את שם העסק אוטומטית גם בכתב השחרור מאחריות</span>
          </label>
        </div>
        <div class="modal-actions">
          <button type="submit" class="actionsButton">שמור והחל על המערכת</button>
          <button type="button" class="secondaryButton" id="obSkipBtn">השאר ברירת מחדל</button>
        </div>
      </form>
    `, 'narrow');

    const fileInp = document.getElementById('obLogoFile');
    const previewImg = document.getElementById('obLogoPreview');
    fileInp.addEventListener('change', async () => {
      const f = fileInp.files?.[0];
      if (!f) return;
      try {
        pendingLogoDataUrl = await readLogoFileAsDataUrl(f);
        previewImg.src = pendingLogoDataUrl;
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById('obSkipBtn').addEventListener('click', async () => {
      try {
        const res = await apiFetch('/api/branding', {
          method: 'PUT',
          body: { configured: true, updateWaiverName: false }
        });
        if (res.branding) applyBrandingToPortal(res.branding);
      } catch {}
      closeModal();
    });

    document.getElementById('firstBrandingForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/api/branding', {
          method: 'PUT',
          body: {
            businessName: document.getElementById('obBizName').value.trim(),
            businessSubtitle: document.getElementById('obBizSub').value.trim(),
            logoDataUrl: pendingLogoDataUrl || undefined,
            updateWaiverName: document.getElementById('obUpdateWaiver').checked,
            configured: true
          }
        });
        if (res.branding) applyBrandingToPortal(res.branding);
        closeModal();
        showToast('פרטי העסק והלוגו עודכנו בכל המערכת!');
        if (state.currentView === 'home') renderHomeView();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  async function renderAdminSettingsView(tab = 'modules') {
    const validTabs = new Set(['modules', 'branding', 'users', 'devices']);
    state.adminSettingsTab = validTabs.has(tab) ? tab : 'modules';
    destroyMainGrid();

    mainContent.innerHTML = `
      <div class="admin-tabs-bar">
        <button type="button" class="admin-tab-btn ${state.adminSettingsTab === 'modules' ? 'active' : ''}" data-admin-tab="modules">
          ${ICONS.sliders}
          <span>ניהול מסכים</span>
        </button>
        <button type="button" class="admin-tab-btn ${state.adminSettingsTab === 'branding' ? 'active' : ''}" data-admin-tab="branding">
          ${ICONS.store}
          <span>פרטי עסק ומיתוג</span>
        </button>
        <button type="button" class="admin-tab-btn ${state.adminSettingsTab === 'users' ? 'active' : ''}" data-admin-tab="users">
          ${ICONS.users}
          <span>משתמשים והרשאות</span>
        </button>
        <button type="button" class="admin-tab-btn ${state.adminSettingsTab === 'devices' ? 'active' : ''}" data-admin-tab="devices">
          ${ICONS.devices}
          <span>מכשירים מחוברים</span>
        </button>
      </div>
      <div id="adminSettingsBody"></div>
    `;

    mainContent.querySelectorAll('.admin-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        renderAdminSettingsView(btn.dataset.adminTab);
      });
    });

    const bodyEl = document.getElementById('adminSettingsBody');
    if (state.adminSettingsTab === 'users') {
      await renderUsersView(bodyEl);
    } else if (state.adminSettingsTab === 'branding') {
      await renderBrandingAdminView(bodyEl);
    } else if (state.adminSettingsTab === 'devices') {
      await renderConnectedDevicesView(bodyEl);
    } else {
      await renderModulesAdminView(bodyEl);
    }
  }

  async function renderConnectedDevicesView(targetEl = null) {
    const host = targetEl || document.getElementById('adminSettingsBody') || mainContent;
    destroyMainGrid();
    host.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען מכשירים מחוברים...</div></div>`;
    let devices;
    try {
      devices = await apiFetch('/api/devices');
    } catch (err) {
      host.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    host.innerHTML = `
      <div class="table-toolbar" style="margin-bottom:10px;">
        <div class="table-toolbar-group">
          <span class="status-badge blue" style="font-size:13.5px;">סה"כ ${devices.length} מכשירים מחוברים כרגע</span>
          <button type="button" class="menuButton" id="btnRefreshDevices">רענן רשימה</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">חיפוש:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="חיפוש לפי שם, מייל או מכשיר...">
        </div>
      </div>
      <div id="devicesGrid" class="grid-wrapper ag-theme-alpine" style="flex:1 1 0;min-height:260px;"></div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('devicesGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: devices,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        {
          headerName: 'משתמש',
          field: 'display_name',
          width: 175,
          cellRenderer: (p) => {
            const d = p.data;
            const span = document.createElement('span');
            span.innerHTML = `<strong>${escapeHtml(d.display_name || d.username)}</strong>${d.is_current ? ' <span class="status-badge green" style="font-size:11px;">המכשיר הזה</span>' : ''}`;
            return span;
          }
        },
        { headerName: 'חשבון / מייל', valueGetter: (p) => p.data.email || p.data.username, width: 205 },
        { headerName: 'מכשיר ודפדפן', field: 'device_label', width: 165 },
        { headerName: 'כתובת IP / מיקום', valueGetter: (p) => [p.data.location, p.data.ip_address].filter(Boolean).join(' · ') || '-', width: 185 },
        { headerName: 'התחבר בתאריך', field: 'connected_at', width: 150 },
        { headerName: 'פעילות אחרונה', field: 'last_seen', width: 150 },
        {
          headerName: 'ניתוק מרחוק',
          width: 130,
          sortable: false,
          filter: false,
          cellRenderer: (p) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'actionsButton';
            btn.style.cssText = 'background:#dc2626;padding:4px 12px;font-size:12.5px;margin:0;';
            btn.textContent = p.data.is_current ? 'התנתק' : 'נתק מכשיר';
            btn.addEventListener('click', async () => {
              const confirm = await Swal.fire({
                title: 'ניתוק מכשיר',
                text: `האם לנתק את המכשיר ${p.data.device_label} של ${p.data.display_name}?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#dc2626',
                confirmButtonText: 'נתק עכשיו',
                cancelButtonText: 'ביטול'
              });
              if (!confirm.isConfirmed) return;
              try {
                await apiFetch(`/api/devices/${p.data.id}`, { method: 'DELETE' });
                if (p.data.is_current) {
                  showLogin();
                } else {
                  showToast('המכשיר נותק מרחוק בהצלחה');
                  renderConnectedDevicesView(host);
                }
              } catch (err) {
                showToast(err.message, true);
              }
            });
            return btn;
          }
        }
      ]
    });

    bindQuickFilter();
    document.getElementById('btnRefreshDevices').addEventListener('click', () => renderConnectedDevicesView(host));
  }

  async function renderBrandingAdminView(targetEl = null) {
    const host = targetEl || document.getElementById('adminSettingsBody') || mainContent;
    const b = await loadSiteBranding();
    applyBrandingToPortal(b);
    let pendingLogoDataUrl = '';
    let wantResetLogo = false;

    host.innerHTML = `
      <div class="split-panels">
        <div class="panel-box">
          <h3>פרטי עסק, לוגו ופביקון</h3>
          <form id="adminBrandingForm">
            <div class="field-group">
              <label class="field-label" for="brBizName">שם העסק *</label>
              <input id="brBizName" class="input_area" required value="${escapeHtml(getBusinessName())}" placeholder="שם העסק">
            </div>
            <div class="field-group">
              <label class="field-label" for="brBizSub">כותרת משנה בתפריט</label>
              <input id="brBizSub" class="input_area" value="${escapeHtml(state.branding?.businessSubtitle || '')}" placeholder="למשל: מערכת ניהול צי">
            </div>
            <div class="field-group">
              <label class="field-label">לוגו העסק (מתעדכן גם בפביקון הדפדפן, בטופס ההחתמה, ב-QR ובדוח PDF)</label>
              <input type="file" id="brLogoFile" accept="image/*" style="display:none;">
              <div class="branding-logo-drop">
                <img id="brLogoPreview" class="branding-logo-preview" src="${escapeHtml(getBusinessLogoUrl())}" alt="לוגו העסק">
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                  <label for="brLogoFile" class="menuButton" style="margin:0;cursor:pointer;">העלאת לוגו חדש</label>
                  <button type="button" id="brResetLogoBtn" class="secondaryButton" style="margin:0;padding:8px 14px;font-size:13.5px;">איפוס לוגו ברירת מחדל</button>
                </div>
              </div>
            </div>
            <div class="field-group">
              <label class="checkbox-row">
                <input type="checkbox" id="brUpdateWaiver" checked>
                <span>עדכן את שם העסק אוטומטית גם בכתב השחרור מאחריות</span>
              </label>
            </div>
            <div style="margin-top:16px;">
              <button type="submit" class="actionsButton" style="margin:0;">שמור פרטי עסק ומיתוג</button>
            </div>
          </form>
        </div>

        <div class="panel-box">
          <h3>איפה השם והלוגו מתעדכנים אוטומטית?</h3>
          <ul style="margin:0;padding-right:20px;line-height:2;font-size:14px;color:var(--text-secondary);">
            <li><strong>פביקון (Favicon)</strong> — אייקון העסק בלשונית הדפדפן בכל העמודים</li>
            <li><strong>מסך הכניסה והתפריט הראשי</strong> — לוגו, שם העסק וכותרת המשנה</li>
            <li><strong>טופס ההחתמה הדיגיטלי ללקוח</strong> — לוגו בראש הטופס, כותרת וכתב השחרור</li>
            <li><strong>שלט ה-QR להדפסה והודעות WhatsApp</strong> — ממותג בשם ובלוגו העסק</li>
            <li><strong>הדוח / טופס חתום להדפסה (PDF)</strong> — כולל לוגו ושם העסק בראש המסמך</li>
            <li><strong>מחירון שעות ודף הבית</strong> — כותרות מותאמות לשם העסק</li>
          </ul>
        </div>
      </div>
    `;

    const fileInp = document.getElementById('brLogoFile');
    const previewImg = document.getElementById('brLogoPreview');

    fileInp.addEventListener('change', async () => {
      const f = fileInp.files?.[0];
      if (!f) return;
      try {
        pendingLogoDataUrl = await readLogoFileAsDataUrl(f);
        wantResetLogo = false;
        previewImg.src = pendingLogoDataUrl;
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById('brResetLogoBtn').addEventListener('click', () => {
      pendingLogoDataUrl = '';
      wantResetLogo = true;
      fileInp.value = '';
      previewImg.src = '/assets/logo_anegev.svg';
    });

    document.getElementById('adminBrandingForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/api/branding', {
          method: 'PUT',
          body: {
            businessName: document.getElementById('brBizName').value.trim(),
            businessSubtitle: document.getElementById('brBizSub').value.trim(),
            logoDataUrl: pendingLogoDataUrl || undefined,
            resetLogo: wantResetLogo,
            updateWaiverName: document.getElementById('brUpdateWaiver').checked,
            configured: true
          }
        });
        if (res.branding) applyBrandingToPortal(res.branding);
        pendingLogoDataUrl = '';
        wantResetLogo = false;
        showToast('פרטי העסק, הלוגו והפביקון עודכנו בהצלחה!');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // =========================================================================
  // ADMIN MODULES SWITCHBOARD (הפעלה / הסתרה של מסכים נוספים — מנהל בלבד)
  // =========================================================================
  async function renderModulesAdminView(targetEl = null) {
    const host = targetEl || document.getElementById('adminSettingsBody') || mainContent;
    host.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען הגדרות מסכים...</div></div>`;
    await loadModulesConfig();

    const activeCount = OPTIONAL_MODULES_META.filter((m) => state.enabledModules[m.key]).length;
    host.innerHTML = `
      <div class="panel-box" style="margin-bottom:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div>
            <h3 style="margin-bottom:4px;">ניהול מסכים נוספים במערכת (למנהל בלבד)</h3>
            <div style="font-size:13.5px;color:var(--text-secondary);">
              כל מסך שמוגדר כ<strong>כבוי</strong> מוסתר לחלוטין מהתפריט ולא קיים במערכת. הדליקו רק את המסכים שתרצו להשתמש בהם.
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="status-badge blue" id="modActiveCounter">${activeCount} מתוך ${OPTIONAL_MODULES_META.length} פעילים</span>
            <button type="button" class="menuButton" id="btnEnableAllModules">הפעל הכל</button>
            <button type="button" class="secondaryButton" id="btnDisableAllModules" style="margin:0;padding:8px 14px;font-size:13.5px;">כבה הכל</button>
          </div>
        </div>
      </div>
      <div class="modules-grid" id="modulesSwitchGrid"></div>
    `;

    const grid = document.getElementById('modulesSwitchGrid');

    async function saveModulesState(nextObj) {
      try {
        const res = await apiFetch('/api/modules', {
          method: 'PUT',
          body: { enabledModules: nextObj }
        });
        state.enabledModules = { ...state.enabledModules, ...(res.enabledModules || nextObj) };
        renderSidebar();
        drawCards();
        showToast('הגדרות המסכים נשמרו ועודכנו');
      } catch (err) {
        showToast(err.message, true);
        drawCards();
      }
    }

    function drawCards() {
      const cnt = OPTIONAL_MODULES_META.filter((m) => state.enabledModules[m.key]).length;
      const badge = document.getElementById('modActiveCounter');
      if (badge) badge.textContent = `${cnt} מתוך ${OPTIONAL_MODULES_META.length} פעילים`;

      grid.innerHTML = OPTIONAL_MODULES_META.map((m) => {
        const on = Boolean(state.enabledModules[m.key]);
        return `
          <div class="module-card ${on ? 'is-enabled' : ''}">
            <div class="module-card-head">
              <div class="module-card-title-wrap">
                <span class="module-icon-pill">${ICONS[m.icon] || ICONS.sliders}</span>
                <div class="module-card-title">${escapeHtml(m.title)}</div>
              </div>
              <label class="toggle-switch" title="${on ? 'כבה מסך' : 'הפעל מסך'}">
                <input type="checkbox" class="mod-toggle-cb" data-mod-key="${m.key}" ${on ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>
            <div class="module-card-desc">${escapeHtml(m.desc)}</div>
            <div class="module-card-foot">
              <span class="status-badge ${on ? 'green' : 'amber'}">${on ? 'פעיל ונראה במערכת' : 'מוסתר (כבוי)'}</span>
              ${on ? `<button type="button" class="cell-link-btn mod-open-btn" data-page="${m.pageId}">פתח מסך &larr;</button>` : '<span style="color:var(--text-muted);">לא מוצג בתפריט</span>'}
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('.mod-toggle-cb').forEach((cb) => {
        cb.addEventListener('change', () => {
          const next = { ...state.enabledModules, [cb.dataset.modKey]: cb.checked };
          saveModulesState(next);
        });
      });

      grid.querySelectorAll('.mod-open-btn').forEach((btn) => {
        btn.addEventListener('click', () => navigate(btn.dataset.page));
      });
    }

    document.getElementById('btnEnableAllModules').addEventListener('click', () => {
      const next = {};
      OPTIONAL_MODULES_META.forEach((m) => { next[m.key] = true; });
      saveModulesState(next);
    });

    document.getElementById('btnDisableAllModules').addEventListener('click', () => {
      const next = {};
      OPTIONAL_MODULES_META.forEach((m) => { next[m.key] = false; });
      saveModulesState(next);
    });

    drawCards();
  }

  // =========================================================================
  // MODULE 1: REVENUE SUMMARY (יומי / שבועי / חודשי / כללי)
  // =========================================================================
  async function renderRevenueView(range = 'week', customFrom = '', customTo = '') {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>מחשב סיכום הכנסות...</div></div>`;
    const qs = new URLSearchParams({ range });
    if (customFrom) qs.set('from', customFrom);
    if (customTo) qs.set('to', customTo);

    let data;
    try {
      data = await apiFetch(`/api/reports/revenue?${qs.toString()}`);
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    const s = data.summary || {};
    const maxTypeVal = Math.max(1, ...(data.breakdown || []).map((b) => b.estimated || 0));

    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="table-toolbar" style="margin-bottom:14px;">
        <div class="range-pills">
          <button type="button" class="range-pill-btn ${range === 'day' && !customFrom ? 'active' : ''}" data-range="day">יומי (היום)</button>
          <button type="button" class="range-pill-btn ${range === 'week' && !customFrom ? 'active' : ''}" data-range="week">שבועי (7 ימים)</button>
          <button type="button" class="range-pill-btn ${range === 'month' && !customFrom ? 'active' : ''}" data-range="month">חודשי (30 ימים)</button>
          <button type="button" class="range-pill-btn ${range === 'all' && !customFrom ? 'active' : ''}" data-range="all">הכל</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <input type="date" id="revFrom" class="input_area" style="width:auto;padding:6px 10px;font-size:13.5px;" value="${escapeHtml(data.fromDate || '')}">
          <span>עד</span>
          <input type="date" id="revTo" class="input_area" style="width:auto;padding:6px 10px;font-size:13.5px;" value="${escapeHtml(data.toDate || '')}">
          <button type="button" class="menuButton" id="btnRevFilter">סנן</button>
          <button type="button" class="menuButton" id="btnRevExport">ייצוא לאקסל</button>
        </div>
      </div>

      <div class="stats-cards-4">
        <div class="stat-tile">
          <div class="stat-tile-label">סה"כ לתשלום (מחושב)</div>
          <div class="stat-tile-val" style="color:#2563eb;">₪${Number(s.totalCalculated || 0).toLocaleString('he-IL')}</div>
          <div class="stat-tile-sub">${s.totalOrders || 0} הזמנות • ${s.totalVehicles || 0} כלים</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">שולם בפועל</div>
          <div class="stat-tile-val" style="color:#16a34a;">₪${Number(s.totalPaid || 0).toLocaleString('he-IL')}</div>
          <div class="stat-tile-sub">${s.closedOrders || 0} הזמנות סגורות</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">יתרה פתוחה לגבייה</div>
          <div class="stat-tile-val" style="color:${(s.totalUnpaid || 0) > 0 ? '#dc2626' : '#16a34a'};">₪${Number(s.totalUnpaid || 0).toLocaleString('he-IL')}</div>
          <div class="stat-tile-sub">${s.openOrders || 0} הזמנות פתוחות</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">ממוצע להזמנה</div>
          <div class="stat-tile-val">₪${Number(s.avgPerOrder || 0).toLocaleString('he-IL')}</div>
          <div class="stat-tile-sub">טווח: ${escapeHtml(data.fromDate)} — ${escapeHtml(data.toDate)}</div>
        </div>
      </div>

      <div class="split-panels">
        <div class="panel-box">
          <h3>פילוח הכנסות לפי סוג כלי</h3>
          ${(data.breakdown || []).length === 0 ? '<div style="color:var(--text-muted);">אין נתונים בטווח שנבחר</div>' : (data.breakdown || []).map((b) => {
            const pct = Math.round(((b.estimated || 0) / maxTypeVal) * 100);
            return `
              <div class="bar-row">
                <div class="bar-row-head">
                  <span><strong>${escapeHtml(b.label)}</strong> (${b.count} כלים)</span>
                  <span><strong>₪${Number(b.estimated || 0).toLocaleString('he-IL')}</strong> (שולם ₪${Number(b.paid || 0).toLocaleString('he-IL')})</span>
                </div>
                <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="panel-box">
          <h3>סיכום לפי ימים</h3>
          <div style="max-height:240px;overflow-y:auto;">
            <table class="excel-preview-table">
              <thead>
                <tr><th>תאריך</th><th>הזמנות</th><th>כלים</th><th>מחושב</th><th>שולם</th></tr>
              </thead>
              <tbody>
                ${(data.daily || []).length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">אין נתונים</td></tr>' : (data.daily || []).slice().reverse().map((d) => `
                  <tr>
                    <td>${escapeHtml(d.date)}</td>
                    <td>${d.orders}</td>
                    <td>${d.vehicles}</td>
                    <td><strong>₪${Math.round(d.calculated)}</strong></td>
                    <td style="color:#16a34a;font-weight:600;">₪${Math.round(d.paid)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="panel-box">
        <h3>פירוט הזמנות בטווח</h3>
        <div id="myGrid" class="grid-wrapper ag-theme-alpine" style="height:360px;min-height:260px;"></div>
      </div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: data.orders || [],
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        { headerName: 'מזהה', field: 'id', width: 85 },
        { headerName: 'תאריך', field: 'date', width: 155 },
        { headerName: 'לקוח', field: 'nameClient', width: 165 },
        { headerName: 'כלים', field: 'vehicleTypesAndCounts', flex: 1, minWidth: 180 },
        { headerName: 'לתשלום', field: 'calculatedTotal', width: 110, valueFormatter: (p) => `₪${p.value || 0}` },
        { headerName: 'שולם', field: 'paid', width: 110, valueFormatter: (p) => `₪${p.value || 0}` },
        { headerName: 'סטטוס', field: 'closed', width: 100, valueFormatter: (p) => (p.value ? 'סגורה' : 'פתוחה') }
      ]
    });

    bindBackToModulesBtn();
    mainContent.querySelectorAll('.range-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderRevenueView(btn.dataset.range));
    });
    document.getElementById('btnRevFilter').addEventListener('click', () => {
      renderRevenueView('custom', document.getElementById('revFrom').value, document.getElementById('revTo').value);
    });
    document.getElementById('btnRevExport').addEventListener('click', () => {
      exportGridToCsv(`דוח_הכנסות_${data.fromDate}_${data.toDate}.csv`, [
        { header: 'מזהה', field: 'id' },
        { header: 'תאריך', field: 'date' },
        { header: 'לקוח', field: 'nameClient' },
        { header: 'כלים', field: 'vehicleTypesAndCounts' },
        { header: 'לתשלום', field: 'calculatedTotal' },
        { header: 'שולם', field: 'paid' },
        { header: 'סטטוס', get: (d) => (d.closed ? 'סגורה' : 'פתוחה') }
      ]);
    });
  }

  // =========================================================================
  // MODULE 2: SITE THEMES (ערכות נושא לאתר)
  // =========================================================================
  async function renderThemesView() {
    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="panel-box" style="margin-bottom:16px;">
        <h3 style="margin-bottom:6px;">בחירת ערכת נושא לאתר</h3>
        <div style="font-size:13.5px;color:var(--text-secondary);">
          לחיצה על כל ערכה תשנה את צבעי המערכת מיד ותשמור את הבחירה בענן עבור כל המכשירים.
        </div>
      </div>
      <div class="theme-cards-grid" id="themeCardsGrid"></div>
    `;
    bindBackToModulesBtn();

    const grid = document.getElementById('themeCardsGrid');
    function draw() {
      grid.innerHTML = SITE_THEMES.map((t) => {
        const active = state.siteTheme === t.id;
        return `
          <div class="theme-swatch-card ${active ? 'active' : ''}" data-theme-id="${t.id}">
            <div class="theme-preview-mock" style="background:${t.bg};">
              <div class="theme-preview-side" style="background:${t.side};">
                <div class="theme-preview-pill" style="background:${t.pill};"></div>
                <div class="theme-preview-pill" style="background:rgba(255,255,255,0.18);width:70%;"></div>
                <div class="theme-preview-pill" style="background:rgba(255,255,255,0.12);width:85%;"></div>
              </div>
              <div class="theme-preview-body" style="background:${t.card};border:1px solid rgba(148,163,184,0.25);">
                <div style="height:12px;width:55%;border-radius:4px;background:${t.pill};"></div>
                <div style="height:8px;width:85%;border-radius:4px;background:rgba(148,163,184,0.3);"></div>
                <div style="height:8px;width:65%;border-radius:4px;background:rgba(148,163,184,0.2);"></div>
              </div>
            </div>
            <div class="theme-swatch-meta">
              <span>${escapeHtml(t.name)}</span>
              ${active ? '<span class="status-badge green">פעילה</span>' : '<span style="color:var(--text-muted);font-size:12.5px;">בחר</span>'}
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('.theme-swatch-card').forEach((card) => {
        card.addEventListener('click', async () => {
          const next = card.dataset.themeId;
          applySiteTheme(next);
          draw();
          try {
            await apiFetch('/api/theme', { method: 'PUT', body: { theme: next } });
            showToast('ערכת הנושא עודכנה ונשמרה');
          } catch (err) {
            showToast(err.message, true);
          }
        });
      });
    }
    draw();
  }

  // =========================================================================
  // MODULE 3: MAINTENANCE / REPAIRS (ניהול תקלות ותחזוקה)
  // =========================================================================
  async function renderMaintenanceView() {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען קריאות תחזוקה...</div></div>`;
    let tickets, vehicles;
    try {
      [tickets, vehicles] = await Promise.all([
        apiFetch('/api/maintenance'),
        apiFetch('/api/vehicles')
      ]);
      state.vehiclesCache = vehicles;
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    const openTickets = tickets.filter((t) => t.status === 'פתוח');
    const resolvedTickets = tickets.filter((t) => t.status === 'תוקן');
    const totalCost = tickets.reduce((acc, t) => acc + (Number(t.cost) || 0), 0);

    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="stats-cards-4">
        <div class="stat-tile">
          <div class="stat-tile-label">תקלות פתוחות כעת</div>
          <div class="stat-tile-val" style="color:${openTickets.length ? '#dc2626' : '#16a34a'};">${openTickets.length}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">כלים שתוקנו</div>
          <div class="stat-tile-val" style="color:#16a34a;">${resolvedTickets.length}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">סה"כ עלויות תיקון</div>
          <div class="stat-tile-val">₪${Math.round(totalCost).toLocaleString('he-IL')}</div>
        </div>
      </div>

      <div class="table-toolbar">
        <div class="table-toolbar-group">
          <button type="button" class="actionsButton" id="btnAddMaint" style="margin:0;padding:8px 16px;font-size:14.5px;">+ פתיחת קריאת תקלה</button>
          <button type="button" class="menuButton" id="btnExportMaint">ייצוא לאקסל</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">חיפוש:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="חיפוש לפי מספר כלי או תקלה...">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: tickets,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        { headerName: 'מספר כלי', field: 'vehicle_num', width: 120 },
        { headerName: 'שם/סוג', valueGetter: (p) => `${p.data.vehicle_name || ''} ${p.data.vehicle_type ? '(' + p.data.vehicle_type + ')' : ''}`, width: 165 },
        { headerName: 'תיאור תקלה', field: 'issue', flex: 1, minWidth: 180, editable: true },
        { headerName: 'עלות (₪)', field: 'cost', width: 105, editable: true, valueFormatter: (p) => `₪${p.value || 0}` },
        {
          headerName: 'סטטוס',
          field: 'status',
          width: 110,
          cellRenderer: (p) => {
            const span = document.createElement('span');
            span.className = 'status-badge ' + (p.value === 'תוקן' ? 'green' : 'red');
            span.textContent = p.value;
            return span;
          }
        },
        { headerName: 'נפתח בתאריך', field: 'created_at', width: 150 },
        { headerName: 'תוקן בתאריך', field: 'resolved_at', width: 150 },
        {
          headerName: 'פעולות',
          width: 185,
          sortable: false,
          filter: false,
          cellRenderer: (p) => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex;gap:6px;align-items:center;height:100%;';
            if (p.data.status !== 'תוקן') {
              const fixBtn = document.createElement('button');
              fixBtn.type = 'button';
              fixBtn.className = 'actionsButton';
              fixBtn.style.cssText = 'padding:4px 10px;font-size:12.5px;margin:0;background:#16a34a;';
              fixBtn.textContent = '✓ סמן כתוקן';
              fixBtn.addEventListener('click', async () => {
                try {
                  await apiFetch(`/api/maintenance/${p.data.id}`, {
                    method: 'PUT',
                    body: { status: 'תוקן', reactivateVehicle: true }
                  });
                  showToast('התקלה נסגרה והכלי חזר לסטטוס פעיל');
                  renderMaintenanceView();
                } catch (err) {
                  showToast(err.message, true);
                }
              });
              wrap.appendChild(fixBtn);
            }
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'cell-icon-btn';
            delBtn.title = 'מחיקה';
            delBtn.innerHTML = ICONS.delete;
            delBtn.addEventListener('click', async () => {
              await apiFetch(`/api/maintenance/${p.data.id}`, { method: 'DELETE' });
              showToast('הקריאה נמחקה');
              renderMaintenanceView();
            });
            wrap.appendChild(delBtn);
            return wrap;
          }
        }
      ],
      onCellValueChanged: async (ev) => {
        try {
          await apiFetch(`/api/maintenance/${ev.data.id}`, {
            method: 'PUT',
            body: { [ev.colDef.field]: ev.newValue }
          });
          showToast('קריאת התחזוקה עודכנה');
        } catch (err) {
          ev.node.setDataValue(ev.colDef.field, ev.oldValue);
          showToast(err.message, true);
        }
      }
    });

    bindBackToModulesBtn();
    bindQuickFilter();
    document.getElementById('btnAddMaint').addEventListener('click', () => {
      const vList = vehicles.map((v) => `<option value="${escapeHtml(v.num)}">${escapeHtml(`${v.name} (${v.type})`)}</option>`).join('');
      openModal('פתיחת קריאת תקלה / תחזוקה', `
        <form id="maintForm">
          <datalist id="maintVehList">${vList}</datalist>
          <div class="field-group">
            <label class="field-label" for="mNum">מספר כלי *</label>
            <input id="mNum" class="input_area" list="maintVehList" required placeholder="הקלד או בחר מספר כלי">
          </div>
          <div class="field-group">
            <label class="field-label" for="mIssue">תיאור תקלה *</label>
            <input id="mIssue" class="input_area" required placeholder="למשל: פנצ׳ר בגלגל אחורי / בלמים / סוללה">
          </div>
          <div class="field-group">
            <label class="field-label" for="mCost">עלות משוערת / בפועל (₪)</label>
            <input type="number" id="mCost" class="input_area" min="0" value="0">
          </div>
          <div class="field-group">
            <label class="checkbox-row">
              <input type="checkbox" id="mInactive" checked>
              <span>העבר את הכלי אוטומטית לסטטוס "לא פעיל" עד שיתוקן</span>
            </label>
          </div>
          <div class="modal-actions">
            <button type="submit" class="actionsButton">שמור תקלה</button>
            <button type="button" class="secondaryButton" id="cancelMaintBtn">ביטול</button>
          </div>
        </form>
      `, 'narrow');
      document.getElementById('cancelMaintBtn').addEventListener('click', closeModal);
      document.getElementById('maintForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiFetch('/api/maintenance', {
            method: 'POST',
            body: {
              vehicle_num: document.getElementById('mNum').value.trim(),
              issue: document.getElementById('mIssue').value.trim(),
              cost: document.getElementById('mCost').value,
              setInactive: document.getElementById('mInactive').checked
            }
          });
          closeModal();
          showToast('קריאת התקלה נפתחה');
          renderMaintenanceView();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    document.getElementById('btnExportMaint').addEventListener('click', () => {
      exportGridToCsv('תקלות_ותחזוקה.csv', [
        { header: 'מספר כלי', field: 'vehicle_num' },
        { header: 'תקלה', field: 'issue' },
        { header: 'עלות', field: 'cost' },
        { header: 'סטטוס', field: 'status' },
        { header: 'תאריך פתיחה', field: 'created_at' },
        { header: 'תאריך תיקון', field: 'resolved_at' }
      ]);
    });
  }

  // =========================================================================
  // MODULE 4: OVERDUE RENTALS & WHATSAPP REMINDERS (מעקב איחורים)
  // =========================================================================
  async function renderOverdueView(overrideHours = null) {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>בודק השכרות פתוחות וחריגות זמן...</div></div>`;
    const qs = overrideHours ? `?hours=${encodeURIComponent(overrideHours)}` : '';
    let data;
    try {
      data = await apiFetch(`/api/overdue${qs}`);
      if (data.thresholdHours) state.overdueThresholdHours = data.thresholdHours;
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    const items = data.items || [];
    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="table-toolbar" style="margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <label for="overdueHoursInput" style="font-weight:600;font-size:14px;">הצג כלים שנמצאים בחוץ מעל:</label>
          <input type="number" step="0.5" min="0.5" max="72" id="overdueHoursInput" class="input_area" style="width:90px;padding:6px 10px;" value="${escapeHtml(data.thresholdHours)}">
          <span style="font-size:14px;">שעות</span>
          <button type="button" class="menuButton" id="btnSaveOverdueThreshold">עדכן סף ושמור</button>
        </div>
        <span class="status-badge ${items.length ? 'red' : 'green'}">
          ${items.length ? `${items.length} כלים בחריגת זמן` : 'אין איחורים כרגע ✓'}
        </span>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: items,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        { headerName: 'הזמנה', field: 'orderId', width: 90, valueFormatter: (p) => `#${p.value}` },
        { headerName: 'לקוח', field: 'clientName', width: 160 },
        { headerName: 'טלפון', field: 'clientPhone', width: 130 },
        { headerName: 'כלי', valueGetter: (p) => `${p.data.vehicleNum} (${p.data.vehicleName || p.data.vehicleType})`, width: 175 },
        { headerName: 'יציאה', field: 'dateStart', width: 150 },
        {
          headerName: 'זמן בחוץ',
          field: 'elapsedMs',
          width: 120,
          cellRenderer: (p) => {
            const span = document.createElement('span');
            span.className = 'status-badge red';
            span.textContent = formatElapsedDuration(p.value || 0);
            return span;
          }
        },
        { headerName: 'סכום ביניים', field: 'calculatedAmount', width: 115, valueFormatter: (p) => `₪${p.value || 0}` },
        {
          headerName: 'תזכורת ללקוח',
          width: 210,
          sortable: false,
          filter: false,
          cellRenderer: (p) => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex;gap:6px;align-items:center;height:100%;';
            const phoneDigits = String(p.data.clientPhone || '').replace(/\D/g, '');
            if (phoneDigits) {
              const intl = phoneDigits.startsWith('0') ? '972' + phoneDigits.slice(1) : phoneDigits;
              const msg = `שלום ${p.data.clientName}, כאן "${getBusinessName()}". תזכורת ידידותית להחזרת הכלי (${p.data.vehicleNum}) — עברו כבר ${p.data.elapsedHours} שעות. נשמח לעדכון!`;
              const wa = document.createElement('a');
              wa.href = `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
              wa.target = '_blank';
              wa.rel = 'noopener noreferrer';
              wa.className = 'actionsButton';
              wa.style.cssText = 'padding:4px 10px;font-size:12.5px;margin:0;background:#16a34a;text-decoration:none;';
              wa.textContent = 'WhatsApp';
              wrap.appendChild(wa);

              const call = document.createElement('a');
              call.href = `tel:${phoneDigits}`;
              call.className = 'menuButton';
              call.style.cssText = 'padding:4px 10px;font-size:12.5px;margin:0;text-decoration:none;';
              call.textContent = 'חיוג';
              wrap.appendChild(call);
            }
            const openBtn = document.createElement('button');
            openBtn.type = 'button';
            openBtn.className = 'cell-link-btn';
            openBtn.textContent = 'פרטים';
            openBtn.addEventListener('click', () => openOrderDetailModal(p.data.orderId, 'open'));
            wrap.appendChild(openBtn);
            return wrap;
          }
        }
      ]
    });

    bindBackToModulesBtn();
    document.getElementById('btnSaveOverdueThreshold').addEventListener('click', async () => {
      const hrs = Number(document.getElementById('overdueHoursInput').value) || 3;
      try {
        await apiFetch('/api/overdue/settings', { method: 'PUT', body: { hours: hrs } });
        showToast(`סף האיחורים עודכן ל-${hrs} שעות`);
        renderOverdueView(hrs);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // =========================================================================
  // MODULE 5: CLIENT WATCHLIST / BLOCKED LIST (רשימת אזהרה / לקוחות חסומים)
  // =========================================================================
  async function renderWatchlistView() {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען רשימת אזהרה...</div></div>`;
    let rows, clients;
    try {
      [rows, clients] = await Promise.all([
        apiFetch('/api/watchlist'),
        apiFetch('/api/clients')
      ]);
      state.clientsCache = clients;
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="table-toolbar">
        <div class="table-toolbar-group">
          <button type="button" class="actionsButton" id="btnAddWatch" style="margin:0;padding:8px 16px;font-size:14.5px;background:#dc2626;">+ הוסף לקוח לרשימת אזהרה</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">חיפוש:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="חיפוש לפי שם, ת.ז או סיבה...">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: rows,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        {
          headerName: 'רמה',
          field: 'severity',
          width: 105,
          cellRenderer: (p) => {
            const span = document.createElement('span');
            span.className = 'status-badge ' + (p.value === 'חסום' ? 'red' : 'amber');
            span.textContent = p.value;
            return span;
          }
        },
        { headerName: 'תעודת זהות', field: 'tz', width: 130 },
        { headerName: 'שם לקוח', field: 'client_name', width: 165 },
        { headerName: 'טלפון', field: 'phone', width: 130 },
        { headerName: 'סיבה / הערת אזהרה', field: 'reason', flex: 1, minWidth: 220 },
        { headerName: 'נוסף ע"י', field: 'created_by', width: 120 },
        { headerName: 'תאריך', field: 'created_at', width: 150 },
        {
          headerName: 'הסרה',
          width: 85,
          sortable: false,
          filter: false,
          cellRenderer: (p) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cell-icon-btn';
            btn.title = 'הסר מהרשימה';
            btn.innerHTML = ICONS.delete;
            btn.addEventListener('click', async () => {
              await apiFetch(`/api/watchlist/${p.data.id}`, { method: 'DELETE' });
              showToast('הלקוח הוסר מרשימת האזהרה');
              renderWatchlistView();
            });
            return btn;
          }
        }
      ]
    });

    bindBackToModulesBtn();
    bindQuickFilter();
    document.getElementById('btnAddWatch').addEventListener('click', () => {
      const cList = clients.map((c) => `<option value="${escapeHtml(c.tz)}">${escapeHtml(`${c.name} ${c.family} (${c.phone})`)}</option>`).join('');
      openModal('הוספת לקוח לרשימת אזהרה / חסומים', `
        <form id="watchForm">
          <datalist id="watchClientsList">${cList}</datalist>
          <div class="field-group">
            <label class="field-label" for="wTz">תעודת זהות</label>
            <input id="wTz" class="input_area" list="watchClientsList" placeholder="בחר או הקלד ת.ז">
          </div>
          <div class="field-group">
            <label class="field-label" for="wName">שם לקוח</label>
            <input id="wName" class="input_area" placeholder="שם מלא">
          </div>
          <div class="field-group">
            <label class="field-label" for="wPhone">טלפון</label>
            <input id="wPhone" class="input_area">
          </div>
          <div class="field-group">
            <label class="field-label" for="wSev">רמת התראה</label>
            <select id="wSev" class="select_area">
              <option value="אזהרה">אזהרה (התראה לצוות)</option>
              <option value="חסום">חסום (איסור השכרה)</option>
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="wReason">סיבה *</label>
            <input id="wReason" class="input_area" required placeholder="למשל: החזיר כלי עם נזק / לא שילם">
          </div>
          <div class="modal-actions">
            <button type="submit" class="actionsButton" style="background:#dc2626;">הוסף לרשימה</button>
            <button type="button" class="secondaryButton" id="cancelWatchBtn">ביטול</button>
          </div>
        </form>
      `, 'narrow');

      const wTz = document.getElementById('wTz');
      wTz.addEventListener('change', () => {
        const m = clients.find((c) => c.tz === wTz.value.trim());
        if (m) {
          document.getElementById('wName').value = `${m.name} ${m.family}`.trim();
          document.getElementById('wPhone').value = m.phone || '';
        }
      });
      document.getElementById('cancelWatchBtn').addEventListener('click', closeModal);
      document.getElementById('watchForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiFetch('/api/watchlist', {
            method: 'POST',
            body: {
              tz: wTz.value.trim(),
              client_name: document.getElementById('wName').value.trim(),
              phone: document.getElementById('wPhone').value.trim(),
              severity: document.getElementById('wSev').value,
              reason: document.getElementById('wReason').value.trim()
            }
          });
          closeModal();
          showToast('הלקוח נוסף לרשימת האזהרה');
          renderWatchlistView();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  // =========================================================================
  // MODULE 6: STAFF AUDIT LOG (יומן פעילות עובדים)
  // =========================================================================
  async function renderAuditLogView() {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>טוען יומן פעילות...</div></div>`;
    let logs;
    try {
      logs = await apiFetch('/api/audit-logs?limit=250');
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="table-toolbar">
        <div class="table-toolbar-group">
          <button type="button" class="menuButton" id="btnRefreshAudit">רענן יומן</button>
          <button type="button" class="menuButton" id="btnExportAudit">ייצוא לאקסל</button>
        </div>
        <div class="quick-filter-bar">
          <label for="filter-text-box">חיפוש:</label>
          <input type="text" id="filter-text-box" class="input_area" placeholder="חיפוש לפי עובד, פעולה או פרטים...">
        </div>
      </div>
      <div id="myGrid" class="grid-wrapper ag-theme-alpine"></div>
    `;

    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: logs,
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        { headerName: 'תאריך ושעה', field: 'created_at', width: 160 },
        { headerName: 'משתמש', valueGetter: (p) => `${p.data.display_name} (${p.data.username})`, width: 175 },
        {
          headerName: 'פעולה',
          field: 'action',
          width: 175,
          cellRenderer: (p) => {
            const span = document.createElement('span');
            const isDel = String(p.value || '').includes('מחיק');
            span.className = 'status-badge ' + (isDel ? 'red' : 'blue');
            span.textContent = p.value;
            return span;
          }
        },
        { headerName: 'פרטים', field: 'details', flex: 1, minWidth: 240 }
      ]
    });

    bindBackToModulesBtn();
    bindQuickFilter();
    document.getElementById('btnRefreshAudit').addEventListener('click', renderAuditLogView);
    document.getElementById('btnExportAudit').addEventListener('click', () => {
      exportGridToCsv('יומן_פעילות.csv', [
        { header: 'תאריך ושעה', field: 'created_at' },
        { header: 'שם עובד', field: 'display_name' },
        { header: 'שם משתמש', field: 'username' },
        { header: 'פעולה', field: 'action' },
        { header: 'פרטים', field: 'details' }
      ]);
    });
  }

  // =========================================================================
  // MODULE 7: CASH REGISTER & SHIFT SUMMARY (קופה וסיכום משמרת)
  // =========================================================================
  async function renderCashRegisterView(range = 'day') {
    mainContent.innerHTML = `<div class="loading-inline"><div class="spinner"></div><div>מחשב סיכום קופה...</div></div>`;
    let data;
    try {
      data = await apiFetch(`/api/cash-register?range=${encodeURIComponent(range)}`);
    } catch (err) {
      mainContent.innerHTML = `<div class="panel-box" style="color:#dc2626;">${escapeHtml(err.message)}</div>`;
      return;
    }

    mainContent.innerHTML = `
      ${backToModulesBarHtml()}
      <div class="table-toolbar" style="margin-bottom:14px;">
        <div class="range-pills">
          <button type="button" class="range-pill-btn ${range === 'day' ? 'active' : ''}" data-range="day">משמרת היום</button>
          <button type="button" class="range-pill-btn ${range === 'week' ? 'active' : ''}" data-range="week">שבועי (7 ימים)</button>
          <button type="button" class="range-pill-btn ${range === 'month' ? 'active' : ''}" data-range="month">חודשי (30 ימים)</button>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span class="status-badge green" style="font-size:14px;">סה"כ בקופה: ₪${Number(data.grandPaid || 0).toLocaleString('he-IL')}</span>
          <span class="status-badge ${(data.grandUnpaid || 0) > 0 ? 'red' : 'blue'}" style="font-size:14px;">יתרה פתוחה: ₪${Number(data.grandUnpaid || 0).toLocaleString('he-IL')}</span>
          <button type="button" class="menuButton" id="btnExportCash">ייצוא סיכום קופה</button>
        </div>
      </div>

      <div class="stats-cards-4" style="grid-template-columns:repeat(auto-fit,minmax(165px,1fr));">
        ${(data.byMethod || []).map((m) => `
          <div class="stat-tile">
            <div class="stat-tile-label">${escapeHtml(m.method)}</div>
            <div class="stat-tile-val" style="font-size:22px;">₪${Number(m.amount || 0).toLocaleString('he-IL')}</div>
            <div class="stat-tile-sub">${m.count} עסקאות</div>
          </div>
        `).join('')}
      </div>

      <div class="panel-box">
        <h3>הזמנות בטווח — ניתן לשנות אמצעי תשלום ישירות בטבלה</h3>
        <div id="myGrid" class="grid-wrapper ag-theme-alpine" style="height:400px;min-height:280px;"></div>
      </div>
    `;

    const pmOptions = ['', 'מזומן', 'אשראי', 'ביט', 'פייבוקס', 'העברה בנקאית'];
    state.gridApi = agGrid.createGrid(document.getElementById('myGrid'), {
      enableRtl: true,
      localeText: AG_GRID_LOCALE_HE,
      rowData: data.orders || [],
      defaultColDef: { sortable: true, filter: true, resizable: true },
      columnDefs: [
        { headerName: 'הזמנה', field: 'id', width: 90, valueFormatter: (p) => `#${p.value}` },
        { headerName: 'תאריך', field: 'date', width: 155 },
        { headerName: 'לקוח', field: 'nameClient', width: 165 },
        { headerName: 'כלים', field: 'vehicleTypesAndCounts', flex: 1, minWidth: 160 },
        { headerName: 'לתשלום', field: 'calculatedTotal', width: 105, valueFormatter: (p) => `₪${p.value || 0}` },
        { headerName: 'שולם', field: 'paid', width: 105, valueFormatter: (p) => `₪${p.value || 0}` },
        {
          headerName: 'אמצעי תשלום',
          field: 'payment_method',
          width: 155,
          cellRenderer: (p) => {
            const sel = document.createElement('select');
            sel.className = 'select_area';
            sel.style.cssText = 'padding:3px 8px;font-size:13px;height:30px;';
            sel.innerHTML = pmOptions
              .map((opt) => `<option value="${escapeHtml(opt)}" ${p.value === opt ? 'selected' : ''}>${opt || 'לא צוין'}</option>`)
              .join('');
            sel.addEventListener('change', async () => {
              try {
                await apiFetch(`/api/orders/${p.data.id}/payment-method`, {
                  method: 'PUT',
                  body: { payment_method: sel.value }
                });
                showToast('אמצעי התשלום עודכן');
                renderCashRegisterView(range);
              } catch (err) {
                showToast(err.message, true);
              }
            });
            return sel;
          }
        }
      ]
    });

    bindBackToModulesBtn();
    mainContent.querySelectorAll('.range-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => renderCashRegisterView(btn.dataset.range));
    });
    document.getElementById('btnExportCash').addEventListener('click', () => {
      exportGridToCsv(`סיכום_קופה_${data.fromDate}_${data.toDate}.csv`, [
        { header: 'הזמנה', field: 'id' },
        { header: 'תאריך', field: 'date' },
        { header: 'לקוח', field: 'nameClient' },
        { header: 'כלים', field: 'vehicleTypesAndCounts' },
        { header: 'לתשלום', field: 'calculatedTotal' },
        { header: 'שולם', field: 'paid' },
        { header: 'אמצעי תשלום', get: (d) => d.payment_method || 'לא צוין' }
      ]);
    });
  }

  // ---------- INIT ----------
  checkSession();
})();

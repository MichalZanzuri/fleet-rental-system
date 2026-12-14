// Shared Hebrew AG Grid locale, CSV BOM export, and UI utilities

window.AG_GRID_LOCALE_HE = {
  selectAll: '(בחר הכל)',
  selectAllSearchResults: '(בחר את כל תוצאות החיפוש)',
  searchOoo: 'חיפוש...',
  blanks: '(ריק)',
  noMatches: 'אין התאמות',
  filterOoo: 'סינון...',
  equals: 'שווה ל',
  notEqual: 'לא שווה ל',
  blank: 'ריק',
  notBlank: 'לא ריק',
  empty: 'בחר אחד',
  lessThan: 'קטן מ',
  greaterThan: 'גדול מ',
  lessThanOrEqual: 'קטן או שווה ל',
  greaterThanOrEqual: 'גדול או שווה ל',
  inRange: 'בין',
  inRangeStart: 'מ',
  inRangeEnd: 'עד',
  contains: 'מכיל',
  notContains: 'לא מכיל',
  startsWith: 'מתחיל עם',
  endsWith: 'מסתיים עם',
  dateFormatOoo: 'yyyy-mm-dd',
  andCondition: 'וגם',
  orCondition: 'או',
  applyFilter: 'החל',
  resetFilter: 'אפס',
  clearFilter: 'נקה',
  cancelFilter: 'בטל',
  textFilter: 'מסנן טקסט',
  numberFilter: 'מסנן מספר',
  dateFilter: 'מסנן תאריך',
  setFilter: 'מסנן ערכים',
  loadingOoo: 'טוען נתונים...',
  noRowsToShow: 'אין נתונים להצגה',
  enabled: 'מופעל',
  pinColumn: 'הצמד עמודה',
  pinLeft: 'הצמד לשמאל',
  pinRight: 'הצמד לימין',
  noPin: 'ללא הצמדה',
  autosizeThiscolumn: 'התאם רוחב עמודה זו',
  autosizeAllColumns: 'התאם רוחב כל העמודות',
  resetColumns: 'אפס עמודות',
  copy: 'העתק',
  copyWithHeaders: 'העתק עם כותרות',
  ctrlC: 'Ctrl+C',
  paste: 'הדבק',
  export: 'ייצוא',
  csvExport: 'ייצוא ל-CSV',
  excelExport: 'ייצוא לאקסל',
  true: 'כן',
  false: 'לא',
  page: 'עמוד',
  more: 'עוד',
  to: 'עד',
  of: 'מתוך',
  next: 'הבא',
  last: 'אחרון',
  first: 'ראשון',
  previous: 'הקודם'
};

window.showToast = function showToast(msg, isError = false) {
  const el = document.getElementById(isError ? 'snackbarError' : 'snackbar');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => {
    el.classList.remove('show');
  }, 3100);
};

window.downloadCsvFile = function downloadCsvFile(filename, rows) {
  const escapeCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  };
  const csv = '\uFEFF' + rows.map((r) => r.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
};

window.escapeHtml = function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

window.apiFetch = async function apiFetch(url, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  };
  if (opts.body && typeof opts.body !== 'string') {
    opts.body = JSON.stringify(opts.body);
  }
  const resp = await fetch(url, opts);
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `שגיאה (${resp.status})`);
  }
  return data;
};

// Crisp inline SVG action icons matching IP icons (end/return, delete, download, refresh, list, edit, logout)
window.validateIsraeliId = function validateIsraeliId(raw, isPassport = false) {
  const clean = String(raw || '').replace(/[\s-]/g, '').trim();
  if (!clean) {
    return { ok: false, error: isPassport ? 'יש להזין מספר דרכון' : 'יש להזין מספר תעודת זהות' };
  }
  if (isPassport) {
    if (!/^[A-Za-z0-9]{5,15}$/.test(clean)) {
      return { ok: false, error: 'מספר דרכון חייב להכיל 5–15 אותיות/ספרות באנגלית' };
    }
    return { ok: true, value: clean.toUpperCase() };
  }
  if (!/^\d+$/.test(clean)) {
    return { ok: false, error: 'תעודת זהות חייבת להכיל ספרות בלבד' };
  }
  if (clean.length !== 9) {
    return {
      ok: false,
      error: `תעודת זהות חייבת להכיל 9 ספרות בדיוק (הוזנו ${clean.length} — הוסיפו 0 בהתחלה אם יש)`
    };
  }
  if (/^0+$/.test(clean)) {
    return { ok: false, error: 'מספר תעודת זהות לא תקין' };
  }
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let num = Number(clean[i]) * ((i % 2) + 1);
    if (num > 9) num -= 9;
    sum += num;
  }
  if (sum % 10 !== 0) {
    return { ok: false, error: 'מספר תעודת זהות לא תקין ' };
  }
  return { ok: true, value: clean };
};

window.validateIsraeliPhone = function validateIsraeliPhone(raw) {
  let digits = String(raw || '').replace(/[\s\-()+]/g, '').trim();
  if (!digits) {
    return { ok: false, error: 'יש להזין מספר טלפון' };
  }
  if (digits.startsWith('00972')) digits = '0' + digits.slice(5);
  else if (digits.startsWith('972')) digits = '0' + digits.slice(3);

  if (!/^\d+$/.test(digits)) {
    return { ok: false, error: 'מספר טלפון חייב להכיל ספרות בלבד' };
  }
  if (digits.startsWith('05') || digits.startsWith('07')) {
    if (digits.length !== 10) {
      return {
        ok: false,
        error: `מספר נייד חייב להכיל 10 ספרות בדיוק (הוזנו ${digits.length})`
      };
    }
    if (/^05\d(\d)\1{6}$/.test(digits)) {
      return { ok: false, error: 'מספר טלפון לא תקין — יש להזין מספר אמיתי' };
    }
    return { ok: true, value: digits };
  }
  if (/^0[23489]/.test(digits)) {
    if (digits.length !== 9) {
      return {
        ok: false,
        error: `מספר קווי חייב להכיל 9 ספרות בדיוק (הוזנו ${digits.length})`
      };
    }
    return { ok: true, value: digits };
  }
  return { ok: false, error: 'מספר טלפון לא תקין' };
};

window.GENERIC_0000_OPTIONS = [
  { value: 'קורקינט', label: 'קורקינט', name: 'קורקינט', type: 'קורקינט' },
  { value: 'אופניים חשמליים', label: 'אופניים חשמליים', name: 'אופניים חשמליים', type: 'אופניים חשמליים' },
  { value: 'אופני הילוכים', label: 'אופני הילוכים', name: 'אופני הילוכים', type: 'אופני הילוכים' },
  { value: 'מיה פור', label: 'מיה פור', name: 'מיה פור', type: 'מיה פור' }
];

window.isGenericPlateNum = function isGenericPlateNum(num) {
  return String(num || '').trim() === '0000';
};

window.SITE_BRANDING = {
  businessName: 'כלי רכב הנגב',
  businessSubtitle: 'מערכת ניהול צי',
  logoUrl: '/assets/logo_anegev.svg',
  configured: false
};

window.applyBrandingFavicon = function applyBrandingFavicon(logoUrl) {
  const href = logoUrl || '/assets/logo_anegev.svg';
  const rels = ['icon', 'shortcut icon', 'apple-touch-icon'];
  rels.forEach((rel) => {
    let link = document.querySelector(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.removeAttribute('type');
    link.href = href;
  });
};

window.loadSiteBranding = async function loadSiteBranding() {
  try {
    const data = await apiFetch('/api/public/branding');
    if (data && data.businessName) {
      window.SITE_BRANDING = { ...window.SITE_BRANDING, ...data };
      window.applyBrandingFavicon(window.SITE_BRANDING.logoUrl);
    }
  } catch {}
  return window.SITE_BRANDING;
};

window.readLogoFileAsDataUrl = function readLogoFileAsDataUrl(file, maxDim = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ'));
    reader.onload = () => {
      const raw = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width || 256;
        const h = img.naturalHeight || img.height || 256;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * scale));
        c.height = Math.max(1, Math.round(h * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        // Preserve transparency with PNG for logos
        resolve(c.toDataURL('image/png'));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
};

window.ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 17.5a4.5 4.5 0 0 1 9 0"/></svg>`,
  car: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14M6 17v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5v6a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-2"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/></svg>`,
  carOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M7 7h10l2 5v5"/><path d="M5 17h11"/><circle cx="7.5" cy="13.5" r="1"/></svg>`,
  ban: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="M9 12l2 2 4-4"/></svg>`,
  archive: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><line x1="10" y1="12" x2="14" y2="12"/></svg>`,
  fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/></svg>`,
  history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/><polyline points="12 7 12 12 15 14"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="17" height="17"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  returnVehicle: `<svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
  delete: `<svg viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  reopen: `<svg viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  qr: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h7"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
  revenue: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
  palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  clockAlert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/><line x1="12" y1="2" x2="12" y2="3"/></svg>`,
  shieldAlert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  activity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/><circle cx="17" cy="14.5" r="1.2" fill="currentColor"/></svg>`,
  store: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/></svg>`,
  devices: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="14" height="10" rx="2"/><line x1="6" y1="18" x2="12" y2="18"/><line x1="9" y1="14" x2="9" y2="18"/><rect x="16" y="9" width="6" height="11" rx="1.5"/><circle cx="19" cy="17.5" r="0.6" fill="currentColor"/></svg>`
};

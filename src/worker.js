// Cloudflare Worker + D1 Backend for כלי רכב הנגב

const DEFAULT_WAIVER_HTML = `<div dir="rtl" style="font-family: Rubik, Arial, sans-serif; line-height: 1.7; font-size: 14px;">
<h2 style="text-align: center; margin-bottom: 12px;">כתב שחרור מאחריות (ויתור על תביעות)</h2>
<p style="text-align: center; font-weight: bold;">"השכרת הנגב" — מערכת ניהול והשכרת כלי רכב</p>
<p>אני החתום/ה מטה מאשר/ת ומצהיר/ה בזאת כדלקמן:</p>
<ul style="list-style: none; padding-right: 4px; margin: 0;">
  <li><strong>א.</strong> קיבלתי לידי את כלי הרכב (אופניים / קורקינט חשמלי וציוד נלווה) כשהוא תקין, שלם וראוי לשימוש, לאחר שבדקתי אותו לשביעות רצוני המלאה.</li>
  <li><strong>ב.</strong> ידוע לי כי הרכיבה והשימוש בכלי נעשים באחריותי הבלעדית והמלאה, וכי עליי לציית לכל חוקי התעבורה והתקנות החלות במדינת ישראל.</li>
  <li><strong>ג.</strong> אני מצהיר/ה כי אני כשיר/ה מבחינה גופנית ובריאותית לרכוב ולהפעיל את הכלי וכי גילי תואם את דרישות החוק.</li>
  <li><strong>ד.</strong> חלה עליי חובה לחבוש קסדה תקנית וציוד בטיחות מתאים בכל עת במהלך הרכיבה.</li>
  <li><strong>ה.</strong> חל איסור מוחלט להרכיב נוסע נוסף על הכלי, להסיע מטען חורג או לעשות בכלי שימוש שאינו מיועד לו.</li>
  <li><strong>ו.</strong> חל איסור להעביר, להשאיל או להשכיר את הכלי לצד שלישי כלשהו ללא אישור מראש ובכתב מהמשכיר.</li>
  <li><strong>ז.</strong> ידוע לי כי אין ביטוח צד ג' או ביטוח תאונות אישיות מטעם המשכיר, וכל נזק גוף או רכוש שייגרם לי או לצד שלישי הינו באחריותי הבלעדית.</li>
  <li><strong>ח.</strong> אני מתחייב/ת לשאת במלוא עלות תיקון או החלפת הכלי במקרה של נזק, שבר, אובדן, גניבה או השחתה מכל סוג שהוא במהלך תקופת ההשכרה.</li>
  <li><strong>ט.</strong> במקרה של אובדן או גניבה, אשלם את מלוא שווי הכלי החדש בהתאם למחירון העסק.</li>
  <li><strong>י.</strong> אני מתחייב/ת להחזיר את הכלי במועד שנקבע, כשהוא נקי ותקין, לנקודת ההשכרה ממנה נלקח.</li>
  <li><strong>יא.</strong> איחור בהחזרת הכלי יחויב בתעריף שעתי/יומי נוסף בהתאם למחירון העסק.</li>
  <li><strong>יב.</strong> חל איסור מוחלט על רכיבה תחת השפעת אלכוהול, סמים או תרופות הפוגעות בערנות.</li>
  <li><strong>יג.</strong> חל איסור לרכוב על הכלי בשטח חולי, במים, בים או בתנאי מזג אוויר קיצוניים העלולים לגרום נזק למערכות החשמליות או המכניות.</li>
  <li><strong>יד.</strong> במקרה של תקלה טכנית במהלך ההשכרה, יש להפסיק את השימוש בכלי מיד ולדווח למשכיר.</li>
  <li><strong>טו.</strong> המשכיר רשאי להפסיק את ההשכרה באופן מיידי במקרה של הפרת תנאי הסכם זה או נהיגה מסוכנת.</li>
  <li><strong>טז.</strong> אני מוותר/ת בזאת ויתור מוחלט, סופי ובלתי חוזר על כל טענה, דרישה או תביעה כנגד "השכרת הנגב", בעליה, עובדיה ומי מטעמה.</li>
  <li><strong>יז.</strong> אני מתחייב/ת לשפות את המשכיר בגין כל תביעה, הוצאה או נזק שיידרשו ממנו על ידי צד שלישי עקב שימושי בכלי.</li>
  <li><strong>יח.</strong> תעודת הזהות / פרטיי האישיים וחתימתי הדיגיטלית ישמרו במערכת לצורך תיעוד ההשכרה ומימוש תנאי הסכם זה בלבד.</li>
  <li><strong>יט.</strong> חתימתי מטה מהווה אישור מלא כי קראתי, הבנתי והסכמתי לכל סעיפי כתב שחרור והתחייבות זה מרצוני החופשי.</li>
</ul>
</div>`;

const encoder = new TextEncoder();

function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomHex(byteLen = 16) {
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  return toHex(arr);
}

async function hashPassword(password) {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2:${toHex(saltBytes)}:${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2:')) return false;
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const saltBytes = fromHex(parts[1]);
  const expected = fromHex(parts[2]);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual[i] ^ expected[i];
  }
  return diff === 0;
}

function nowFormatted(offsetMinutes = 0) {
  // Israel time (UTC+2/UTC+3) formatted YYYY-MM-DD HH:mm:ss
  const d = new Date(Date.now() + offsetMinutes * 60 * 1000);
  try {
    const parts = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).formatToParts(d);
    const get = (t) => parts.find((p) => p.type === t)?.value || '00';
    return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
  } catch {
    return d.toISOString().replace('T', ' ').slice(0, 19);
  }
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function parseCookies(request) {
  const raw = request.headers.get('cookie') || '';
  const cookies = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      cookies[k] = decodeURIComponent(v);
    }
  }
  return cookies;
}

function validateIsraeliIdServer(raw, isPassport = false) {
  const clean = String(raw || '').replace(/[\s-]/g, '').trim();
  if (!clean) return { ok: false, error: 'יש להזין מספר תעודת זהות' };
  if (isPassport) {
    if (!/^[A-Za-z0-9]{5,15}$/.test(clean)) {
      return { ok: false, error: 'מספר דרכון לא תקין' };
    }
    return { ok: true, value: clean.toUpperCase() };
  }
  if (!/^\d{9}$/.test(clean) || /^0+$/.test(clean)) {
    return { ok: false, error: `מספר תעודת זהות חייב להכיל 9 ספרות בדיוק (הוזנו ${clean.length})` };
  }
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(clean[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  if (sum % 10 !== 0) {
    return { ok: false, error: 'מספר תעודת זהות לא תקין (ספרת ביקורת שגויה)' };
  }
  return { ok: true, value: clean };
}

function validateIsraeliPhoneServer(raw) {
  let digits = String(raw || '').replace(/[\s\-()+]/g, '').trim();
  if (digits.startsWith('00972')) digits = '0' + digits.slice(5);
  else if (digits.startsWith('972')) digits = '0' + digits.slice(3);
  if (/^(05|07)\d{8}$/.test(digits) && !/^05\d(\d)\1{6}$/.test(digits)) {
    return { ok: true, value: digits };
  }
  if (/^0[23489]\d{7}$/.test(digits)) {
    return { ok: true, value: digits };
  }
  return { ok: false, error: 'מספר טלפון לא תקין — יש להזין מספר ישראלי תקין (10 ספרות לנייד)' };
}

function toNullableNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

const DEFAULT_PRICE_CHART = {
  categories: [
    { key: 'gear', name: 'אופני הילוכים', hourPrice: 15, dayPrice: 70 },
    { key: 'ebike', name: 'אופניים חשמליים', hourPrice: 30, dayPrice: 200 },
    { key: 'mia', name: 'מיה פור', hourPrice: 150, dayPrice: 300 },
    { key: 'scooter', name: 'קורקינט NIU', hourPrice: 20, dayPrice: 100 }
  ],
  rows: [
    { label: 'שעה', maxMinutes: 60, gear: '15', ebike: '60', mia: '150', scooter: '20' },
    { label: 'שעה ועשר / עשרים דק׳', maxMinutes: 80, gear: '20', ebike: '60', mia: '200', scooter: '25 / 30' },
    { label: 'שעה ושלושים / ארבעים דק׳', maxMinutes: 100, gear: '25', ebike: '60', mia: '250', scooter: '30 / 35' },
    { label: 'שעה וחמישים / שעתיים', maxMinutes: 120, gear: '30', ebike: '60', mia: '300', scooter: '40' },
    { label: 'שעתיים ועשר / עשרים דק׳', maxMinutes: 140, gear: '35', ebike: '70', mia: '', scooter: '45 / 50' },
    { label: 'שעתיים ושלושים / ארבעים דק׳', maxMinutes: 160, gear: '40', ebike: '80', mia: '', scooter: '50 / 55' },
    { label: 'שעתיים וחמישים / 3 שעות', maxMinutes: 180, gear: '45', ebike: '90', mia: '', scooter: '60' },
    { label: '3 שעות ועשר / עשרים דק׳', maxMinutes: 200, gear: '50', ebike: '100', mia: '', scooter: '65 / 70' },
    { label: '3 שעות ושלושים / ארבעים דק׳', maxMinutes: 220, gear: '55', ebike: '110', mia: '', scooter: '70 / 75' },
    { label: '3 שעות וחמישים / 4 שעות', maxMinutes: 240, gear: '60', ebike: '120', mia: '', scooter: '80' },
    { label: '4 שעות ועשר / עשרים דק׳', maxMinutes: 260, gear: '65', ebike: '130', mia: '', scooter: '85 / 90' },
    { label: '4 שעות ושלושים / ארבעים דק׳', maxMinutes: 280, gear: '70', ebike: '140', mia: '', scooter: '90 / 95' },
    { label: '4 שעות וחמישים / 5 שעות', maxMinutes: 300, gear: '70', ebike: '150', mia: '', scooter: '100' },
    { label: '5 שעות ועשר / עשרים דק׳', maxMinutes: 320, gear: '70', ebike: '160', mia: '', scooter: '100' },
    { label: '5 שעות ושלושים / ארבעים דק׳', maxMinutes: 340, gear: '70', ebike: '170', mia: '', scooter: '100' },
    { label: '5 שעות וחמישים / 6 שעות', maxMinutes: 360, gear: '70', ebike: '180', mia: '', scooter: '100' },
    { label: '6 שעות ועשר / עשרים דק׳', maxMinutes: 380, gear: '70', ebike: '190', mia: '', scooter: '100' },
    { label: '6 שעות ושלושים / ארבעים דק׳', maxMinutes: 400, gear: '70', ebike: '200', mia: '', scooter: '100' },
    { label: 'עד 12 שעות (יום)', maxMinutes: 720, gear: '70', ebike: '200', mia: '', scooter: '100' }
  ]
};

async function getPriceChart(db) {
  try {
    const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('priceChart').first();
    if (row && row.value) {
      const parsed = JSON.parse(row.value);
      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_PRICE_CHART;
}

function lookupChartPrice(chart, kind, totalMinutes) {
  if (!chart || !Array.isArray(chart.rows) || !['gear', 'ebike', 'mia', 'scooter'].includes(kind)) {
    return null;
  }
  const rows = chart.rows;
  let prevMax = 0;
  for (const r of rows) {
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

function classifyVehiclePricing(type, name, hourPrice, dayPrice) {
  const t = String(type || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  const hp = Number(hourPrice || 0);
  const dp = Number(dayPrice || 0);

  if (t.includes('מיה') || t.includes('mia') || n.includes('מיה') || n.includes('mia') || hp === 150) {
    return { kind: 'mia', hourPrice: hp || 150, dayPrice: dp || 300 };
  }
  if (t.includes('הילוכ') || t.includes('רגיל') || (!t && (n.includes('הילוכ') || n.includes('רגיל'))) || hp === 15) {
    return { kind: 'gear', hourPrice: hp || 15, dayPrice: dp || 70 };
  }
  if (t.includes('חשמל') || t.includes('אופנ') || t.includes('פאט') || (!t && (n.includes('חשמל') || n.includes('אופנ') || n.includes('פאט'))) || (hp === 30 && dp === 200)) {
    return { kind: 'ebike', hourPrice: hp || 30, dayPrice: dp || 200 };
  }
  if (t.includes('קורקינט') || t.includes('קורינט') || n.includes('קורקינט') || n.includes('niu') || n.includes('נינבוט') || hp === 20) {
    return { kind: 'scooter', hourPrice: hp || 20, dayPrice: dp || 100 };
  }
  return { kind: 'custom', hourPrice: hp || null, dayPrice: dp || null };
}

const GENERIC_0000_MAP = {
  'קורקינט': { name: 'קורקינט', type: 'קורקינט' },
  'קור': { name: 'קורקינט', type: 'קורקינט' },
  'אופניים חשמליים': { name: 'אופניים חשמליים', type: 'אופניים חשמליים' },
  'אופניים חשמליים (פאט)': { name: 'אופניים חשמליים', type: 'אופניים חשמליים' },
  'פאט': { name: 'אופניים חשמליים', type: 'אופניים חשמליים' },
  'אופני הילוכים': { name: 'אופני הילוכים', type: 'אופני הילוכים' },
  'אופניים רגילים (הילוכים)': { name: 'אופני הילוכים', type: 'אופני הילוכים' },
  'רגיל': { name: 'אופני הילוכים', type: 'אופני הילוכים' },
  'מיה פור': { name: 'מיה פור', type: 'מיה פור' },
  'רייזר': { name: 'מיה פור', type: 'מיה פור' }
};

function resolveGeneric0000Type(raw) {
  const key = String(raw || '').trim();
  if (!key) return { name: 'כלי ללא לוחית', type: 'כללי' };
  if (GENERIC_0000_MAP[key]) return GENERIC_0000_MAP[key];
  return { name: key, type: key };
}

function getDefaultPricesForVehicle(type, name) {
  const c = classifyVehiclePricing(type, name, 0, 0);
  return { hourPrice: c.hourPrice, dayPrice: c.dayPrice };
}

function mapVehicleRow(r) {
  if (!r) return null;
  return {
    id: Number(r.id),
    num: r.num,
    name: r.name,
    type: r.type,
    available: Number(r.available),
    limited: Number(r.limited),
    status: r.status,
    hour1Price: r.hour1_price === null || r.hour1_price === undefined ? null : Number(r.hour1_price),
    hourPrice: r.hour_price === null || r.hour_price === undefined ? null : Number(r.hour_price),
    dayPrice: r.day_price === null || r.day_price === undefined ? null : Number(r.day_price),
    remarks: r.remarks || ''
  };
}

function mapClientRow(r) {
  if (!r) return null;
  return {
    id: Number(r.id),
    name: r.name || '',
    family: r.family || '',
    tz: r.tz || '',
    phone: r.phone || '',
    signed: Number(r.signed || 0),
    signature_file: r.signature_file || '',
    id_photo_file: r.id_photo_file || '',
    signed_at: r.signed_at || ''
  };
}

async function ensureSeeded(db) {
  const uCount = await db.prepare('SELECT COUNT(*) AS c FROM users').first();
  if (uCount && Number(uCount.c) > 0) return;

  const [adminHash, workerHash] = await Promise.all([
    hashPassword('1234'),
    hashPassword('1234')
  ]);

  await db
    .prepare(
      `INSERT OR IGNORE INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind('מנהל הנגב', 'admin', adminHash, 'logo_anegev.png', 1, 1, 1, '[]')
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      'נציג השכרה',
      'worker',
      workerHash,
      'logo_anegev.png',
      0,
      1,
      0,
      JSON.stringify(['vehicles', 'orders', 'lastOrdersLog', 'signatureForm'])
    )
    .run();

  await db
    .prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
    .bind('signatureText', DEFAULT_WAIVER_HTML)
    .run();

  const types = ['קורקינט', 'אופנים', 'אופני הילוכים', 'קורקינט לקוח קבוע', 'אופניים חשמליים'];
  await db.batch(
    types.map((t) => db.prepare('INSERT OR IGNORE INTO vehicle_types (name) VALUES (?)').bind(t))
  );

  const sampleVehicles = [
    ['AB9157', 'NIU', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA5364', 'נינבוט', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6662', 'נינבוט', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6663', 'NIU', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6664', 'נינבוט', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6665', 'NIU', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6666', 'NIU', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AA6667', 'נינבוט', 'קורקינט', 1, 1, 'פעיל', 10, 40, 150, ''],
    ['AX1059', 'קוברה ריינג כסף', 'קורקינט', 0, 1, 'פעיל', 15, 50, 180, 'מושכר כעת'],
    ['AX1060', 'קוברה ריינג כסף', 'קורקינט', 0, 1, 'פעיל', 15, 50, 180, ''],
    ['RC2011', 'רייסר', 'אופנים', 0, 1, 'פעיל', 5, 30, 110, ''],
    ['RC2012', 'רייסר', 'אופנים', 1, 1, 'פעיל', 5, 30, 110, ''],
    ['RC2013', 'רייסר', 'אופני הילוכים', 1, 1, 'פעיל', 10, 35, 130, '21 הילוכים'],
    ['RC2014', 'רייסר', 'אופני הילוכים', 1, 0, 'פעיל', 10, 35, 130, ''],
    ['NB3101', 'נינבוט מקס', 'קורקינט', 1, 1, 'פעיל', 15, 45, 160, 'סוללה חדשה'],
    ['NB3102', 'נינבוט מקס', 'קורקינט', 0, 1, 'פעיל', 15, 45, 160, ''],
    ['NI4001', 'NIU KQi3', 'קורקינט לקוח קבוע', 1, 0, 'פעיל', null, 35, 120, 'מנוי חודשי'],
    ['NI4002', 'NIU KQi3', 'קורקינט', 1, 1, 'לא פעיל', 10, 40, 150, 'בתיקון בלמים'],
    ['EB5010', 'הנגב אקסטרים', 'אופניים חשמליים', 1, 1, 'פעיל', 20, 55, 200, ''],
    ['EB5011', 'הנגב אקסטרים', 'אופניים חשמליים', 1, 1, 'פעיל', 20, 55, 200, '']
  ];
  await db.batch(
    sampleVehicles.map((v) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(...v)
    )
  );

  const cCheck = await db.prepare('SELECT COUNT(*) AS c FROM clients').first();
  if (cCheck && Number(cCheck.c) === 0) {
    const sampleClients = [
      ['דניאל', 'כהן', '208145921', '0524819203', 1, nowFormatted(-180)],
      ['נועה', 'לוי', '314928104', '0547721908', 1, nowFormatted(-120)],
      ['יוסי', 'מזרחי', '205771839', '0503391824', 1, nowFormatted(-90)],
      ['תמר', 'אברהמי', '318294012', '0539182736', 1, nowFormatted(-1440)],
      ['עומר', 'ביטון', '209182734', '0584129087', 1, nowFormatted(-2880)],
      ['שירה', 'גולן', '312908471', '0526619044', 0, ''],
      ['איתי', 'פרץ', '204819205', '0549012388', 1, nowFormatted(-4320)],
      ['מאיה', 'שמעוני', '319044812', '0507782311', 1, nowFormatted(-60)]
    ];
    const clientIds = [];
    for (const c of sampleClients) {
      const r = await db
        .prepare('INSERT INTO clients (name, family, tz, phone, signed, signed_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(...c)
        .run();
      clientIds.push(Number(r.meta.last_row_id));
    }

    const addOrder = async (cIdx, sum, paid, remarks, date, closed, closedAt, orderType, itemsSpec) => {
      const o = await db
        .prepare(
          `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, closed_at, order_type)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(clientIds[cIdx], sum, paid, remarks, date, closed, closedAt, orderType)
        .run();
      const orderId = Number(o.meta.last_row_id);
      for (const spec of itemsSpec) {
        const v = await db.prepare('SELECT * FROM vehicles WHERE num = ?').bind(spec.num).first();
        if (!v) continue;
        await db
          .prepare(
            `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, date_end, returned, remarks)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            orderId,
            Number(v.id),
            v.num,
            v.name,
            v.type,
            orderType,
            date,
            closed ? closedAt : '',
            closed ? 1 : 0,
            spec.remarks || ''
          )
          .run();
      }
    };

    await addOrder(0, 100, 100, 'שולם במזומן', nowFormatted(-95), 0, '', 'שעתי', [
      { num: 'AX1059', remarks: 'קסדה כלולה' },
      { num: 'AX1060', remarks: '' }
    ]);
    await addOrder(1, 110, 50, 'יתרה בהחזרה', nowFormatted(-50), 0, '', 'יומי', [
      { num: 'RC2011', remarks: 'מנעול שרשרת' }
    ]);
    await addOrder(7, 60, 0, 'תשלום בסיום', nowFormatted(-25), 0, '', 'שעתי', [
      { num: 'NB3102', remarks: '' }
    ]);
    await addOrder(2, 90, 90, 'הוחזר תקין', nowFormatted(-210), 1, nowFormatted(-110), 'שעתי', [
      { num: 'AB9157', remarks: '' }
    ]);
    await addOrder(3, 150, 0, 'ממתין להעברה בביט', nowFormatted(-1440), 1, nowFormatted(-1320), 'יומי', [
      { num: 'AA5364', remarks: '' }
    ]);
    await addOrder(4, 220, 220, 'אשראי', nowFormatted(-2880), 1, nowFormatted(-2600), 'יומי', [
      { num: 'RC2012', remarks: '' },
      { num: 'AA6663', remarks: '' }
    ]);
  }
}

const PRIMARY_ADMIN_EMAILS = new Set(['zanzurim@gmail.com']);
const DEFAULT_WORKER_PAGES = ['home', 'alfon', 'vehicles', 'orders', 'lastOrdersLog', 'signatureForm', 'ordersLog'];

function parseDeviceLabel(uaRaw) {
  const ua = String(uaRaw || '');
  let os = 'מחשב';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS/i.test(ua)) os = 'Mac';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'דפדפן';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  return `${os} · ${browser}`;
}

function getClientIpAndLocation(request) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
  const cf = request.cf || {};
  const parts = [cf.city, cf.country].filter(Boolean);
  return { ip: String(ip).split(',')[0].trim(), location: parts.join(', ') };
}

async function registerConnectedDevice(db, request, token, userRow, authMethod = 'google') {
  try {
    const ua = request.headers.get('user-agent') || '';
    const deviceLabel = parseDeviceLabel(ua);
    const { ip, location } = getClientIpAndLocation(request);
    const now = nowFormatted();
    await db
      .prepare(
        `INSERT OR REPLACE INTO connected_devices
         (session_token, user_id, username, display_name, email, device_label, user_agent, ip_address, location, auth_method, connected_at, last_seen)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        token,
        Number(userRow.id),
        String(userRow.username || ''),
        String(userRow.display_name || ''),
        String(userRow.email || ''),
        deviceLabel,
        ua.slice(0, 300),
        ip,
        location,
        authMethod,
        now,
        now
      )
      .run();
  } catch {}
}

async function getSessionRecord(db, request) {
  const cookies = parseCookies(request);
  const token = cookies.hanegev_session;
  if (!token) return null;
  const row = await db
    .prepare(
      `SELECT u.id, u.display_name, u.username, u.email, u.avatar_url, u.approval_status,
              u.logo, u.is_admin, u.active, u.all_pages, u.allowed_pages
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .bind(token)
    .first();
  if (!row) return null;
  return { token, row };
}

async function getSessionUser(db, request) {
  const rec = await getSessionRecord(db, request);
  if (!rec) return null;
  const { token, row } = rec;
  const status = String(row.approval_status || 'approved');
  if (!Number(row.active) || status.startsWith('pending')) return null;

  // Touch connected_devices last_seen silently (and backfill if session predates devices table)
  try {
    const now = nowFormatted();
    const upd = await db
      .prepare('UPDATE connected_devices SET last_seen = ?, display_name = ?, email = ? WHERE session_token = ?')
      .bind(now, String(row.display_name || ''), String(row.email || ''), token)
      .run();
    if (!upd.meta?.changes) {
      await registerConnectedDevice(db, request, token, row, row.email ? 'google' : 'password');
    }
  } catch {}

  let allowed = [];
  try {
    allowed = JSON.parse(row.allowed_pages || '[]');
  } catch {
    allowed = [];
  }
  return {
    id: Number(row.id),
    display_name: row.display_name,
    username: row.username,
    email: row.email || '',
    avatar_url: row.avatar_url || '',
    approval_status: status,
    logo: row.logo,
    is_admin: Boolean(Number(row.is_admin)),
    active: Boolean(Number(row.active)),
    all_pages: Boolean(Number(row.all_pages)),
    allowed_pages: allowed
  };
}

async function syncVehicleAvailability(db, vehicleId) {
  if (!vehicleId) return;
  const vMeta = await db.prepare('SELECT limited FROM vehicles WHERE id = ?').bind(Number(vehicleId)).first();
  if (vMeta && Number(vMeta.limited) === 0) {
    await db.prepare('UPDATE vehicles SET available = 1 WHERE id = ?').bind(Number(vehicleId)).run();
    return;
  }
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS c
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE oi.vehicle_id = ? AND oi.returned = 0 AND o.closed = 0`
    )
    .bind(Number(vehicleId))
    .first();
  await db
    .prepare('UPDATE vehicles SET available = ? WHERE id = ?')
    .bind(Number(row?.c || 0) === 0 ? 1 : 0, Number(vehicleId))
    .run();
}

function parseLocalMs(str) {
  if (!str || typeof str !== 'string') return 0;
  const iso = str.trim().replace(' ', 'T') + 'Z';
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function computeItemPricing(it, nowStr, chart = null) {
  const startMs = parseLocalMs(it.date_start);
  const isReturned = Boolean(Number(it.returned || 0)) && Boolean(it.date_end);
  const endMs = isReturned ? parseLocalMs(it.date_end) : parseLocalMs(nowStr);
  const elapsedMs = startMs > 0 && endMs > startMs ? endMs - startMs : 0;
  const totalMinutes = Math.max(1, Math.ceil(elapsedMs / 60000));

  const isGeneric0000 = String(it.vehicle_num || '').trim() === '0000';
  const hourPrice = isGeneric0000 ? 0 : (Number(it.v_hour_price ?? it.hour_price ?? 0) || 0);
  const dayPrice = isGeneric0000 ? 0 : (Number(it.v_day_price ?? it.day_price ?? 0) || 0);
  const rentalType = it.rental_type || 'שעתי';
  const cls = classifyVehiclePricing(it.vehicle_type, it.vehicle_name, hourPrice, dayPrice);
  const catChart = chart?.categories?.find((c) => c.key === cls.kind);
  const isElectricBike = cls.kind === 'ebike';
  const isScooter = cls.kind === 'scooter';
  const effectiveHour = hourPrice || Number(catChart?.hourPrice || 0) || cls.hourPrice || 0;
  const effectiveDayCap = dayPrice || Number(catChart?.dayPrice || 0) || cls.dayPrice || 0;

  let calculatedAmount = 0;
  if (rentalType === 'יומי' && effectiveDayCap > 0) {
    const days = Math.max(1, Math.ceil(totalMinutes / (24 * 60)));
    calculatedAmount = Math.round(days * effectiveDayCap);
  } else if (rentalType === 'חודשי' && effectiveDayCap > 0) {
    const months = Math.max(1, Math.ceil(totalMinutes / (30 * 24 * 60)));
    calculatedAmount = Math.round(months * effectiveDayCap * 30);
  } else {
    const fromChart = lookupChartPrice(chart || DEFAULT_PRICE_CHART, cls.kind, totalMinutes);
    if (fromChart !== null && (!hourPrice || !catChart || hourPrice === Number(catChart.hourPrice))) {
      calculatedAmount = fromChart;
    } else if (effectiveHour > 0) {
      if (isScooter && effectiveHour === 20) {
        if (totalMinutes <= 60) {
          calculatedAmount = 20;
        } else {
          const fullHours = Math.floor((totalMinutes - 1) / 60);
          const rem = totalMinutes - fullHours * 60;
          let add = 20;
          if (rem <= 10) add = 5;
          else if (rem <= 30) add = 10;
          else if (rem <= 40) add = 15;
          else add = 20;
          calculatedAmount = fullHours * 20 + add;
        }
        if (effectiveDayCap > 0) {
          const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
          calculatedAmount = extraDays === 0 ? Math.min(calculatedAmount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
        }
      } else if (isElectricBike) {
        const blocks20 = Math.max(6, Math.ceil(totalMinutes / 20));
        calculatedAmount = Math.round((blocks20 * effectiveHour) / 3);
        if (effectiveDayCap > 0) {
          const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
          calculatedAmount = extraDays === 0 ? Math.min(calculatedAmount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
        }
      } else {
        const blocks20 = Math.max(3, Math.ceil(totalMinutes / 20));
        calculatedAmount = Math.round((blocks20 * effectiveHour) / 3);
        if (effectiveDayCap > 0) {
          const extraDays = Math.floor(Math.max(0, totalMinutes - 1) / (12 * 60));
          calculatedAmount = extraDays === 0 ? Math.min(calculatedAmount, effectiveDayCap) : (extraDays + 1) * effectiveDayCap;
        }
      }
    }
  }

  return {
    elapsedMs,
    hourPrice: effectiveHour,
    dayPrice: effectiveDayCap,
    calculatedAmount
  };
}

async function recalcOrderPaidTotal(db, orderId) {
  const sumRow = await db
    .prepare('SELECT COALESCE(SUM(CASE WHEN paid = 1 THEN paid_amount ELSE 0 END), 0) AS total_paid FROM order_items WHERE order_id = ?')
    .bind(orderId)
    .first();
  const totalPaid = Number(sumRow?.total_paid || 0);
  await db.prepare('UPDATE orders SET paid = ? WHERE id = ?').bind(totalPaid, orderId).run();
  return totalPaid;
}

async function formatOrdersList(db, rows) {
  if (!rows.length) return [];
  const orderIds = rows.map((r) => Number(r.id));
  const placeholders = orderIds.map(() => '?').join(',');
  const itemsRes = await db
    .prepare(
      `SELECT
         oi.*,
         COALESCE(v1.hour1_price, v2.hour1_price) AS v_hour1_price,
         COALESCE(v1.hour_price, v2.hour_price) AS v_hour_price,
         COALESCE(v1.day_price, v2.day_price) AS v_day_price
       FROM order_items oi
       LEFT JOIN vehicles v1 ON v1.id = oi.vehicle_id
       LEFT JOIN vehicles v2 ON oi.vehicle_id IS NULL AND oi.vehicle_num != '0000' AND LOWER(v2.num) = LOWER(oi.vehicle_num)
       WHERE oi.order_id IN (${placeholders})
       ORDER BY oi.id ASC`
    )
    .bind(...orderIds)
    .all();

  const nowStr = nowFormatted();
  const priceChart = await getPriceChart(db);
  const itemsByOrder = new Map();
  for (const it of itemsRes.results || []) {
    const oid = Number(it.order_id);
    if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
    itemsByOrder.get(oid).push(it);
  }

  return rows.map((row) => {
    const oid = Number(row.id);
    const items = itemsByOrder.get(oid) || [];
    const typeCounts = new Map();
    const vehicleNames = [];
    let calculatedTotal = 0;
    let paidItemsCount = 0;
    const itemsPricing = [];

    for (const it of items) {
      const t = (it.vehicle_type || it.vehicle_name || 'כלי').trim();
      typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
      vehicleNames.push(it.vehicle_num + (it.vehicle_name ? ` (${it.vehicle_name})` : ''));
      const pricing = computeItemPricing(it, nowStr, priceChart);
      const isPaid = Boolean(Number(it.paid || 0));
      const paidAmt = Number(it.paid_amount || 0);
      if (isPaid) paidItemsCount++;
      calculatedTotal += isPaid && paidAmt > 0 ? paidAmt : pricing.calculatedAmount;
      itemsPricing.push({
        id: Number(it.id),
        vehicle_num: it.vehicle_num || '',
        vehicle_type: it.vehicle_type || '',
        vehicle_name: it.vehicle_name || '',
        date_start: it.date_start,
        date_end: it.date_end || '',
        returned: Number(it.returned || 0),
        rental_type: it.rental_type || 'שעתי',
        hourPrice: pricing.hourPrice,
        dayPrice: pricing.dayPrice,
        paid: isPaid ? 1 : 0,
        paid_amount: paidAmt
      });
    }
    const vehicleTypesAndCounts = Array.from(typeCounts.entries())
      .map(([type, cnt]) => `${type} * ${cnt}`)
      .join(', ');

    const totalItemsCount = items.length;
    let paymentStatus = 'unpaid';
    if (totalItemsCount > 0 && paidItemsCount === totalItemsCount) {
      paymentStatus = 'paid';
    } else if (paidItemsCount > 0 || Number(row.paid || 0) > 0) {
      paymentStatus = 'partial';
    }

    return {
      id: oid,
      idClient: Number(row.id_client),
      nameClient: `${row.client_name || ''} ${row.client_family || ''}`.trim(),
      tz: row.client_tz || '',
      phone: row.client_phone || '',
      sum: Number(row.sum || 0),
      paid: Number(row.paid || 0),
      payment_method: row.payment_method || '',
      calculatedTotal,
      paidItemsCount,
      totalItemsCount,
      paymentStatus,
      serverNow: nowStr,
      itemsPricing,
      remarks: row.remarks || '',
      date: row.date || '',
      closed: Number(row.closed || 0),
      closed_at: row.closed_at || '',
      count: items.length,
      vehicleNames: vehicleNames.join(', '),
      vehicleTypesAndCounts,
      orderType: items[0]?.rental_type || row.order_type || 'שעתי',
      signature_file: row.signature_file || row.client_signature || '',
      id_photo_file: row.id_photo_file || row.client_id_photo || ''
    };
  });
}

async function saveMediaDataUrl(db, dataUrl, prefix) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return '';
  }
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|svg\+xml));base64,(.+)$/i);
  if (!match) return '';
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/svg+xml' ? 'svg' : mime.split('/')[1];
  const id = `${prefix}_${Date.now()}_${randomHex(4)}.${ext}`;
  await db
    .prepare('INSERT INTO media_files (id, mime, data_base64) VALUES (?, ?, ?)')
    .bind(id, mime, match[2])
    .run();
  return `/uploads/${id}`;
}

const DEFAULT_BRANDING = {
  businessName: 'כלי רכב הנגב',
  businessSubtitle: 'מערכת ניהול צי',
  logoUrl: '/assets/logo_anegev.svg',
  configured: false
};

async function getSiteBranding(db) {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('branding').first();
  if (!row || !row.value) return { ...DEFAULT_BRANDING };
  try {
    const p = JSON.parse(row.value);
    return {
      businessName: String(p.businessName || DEFAULT_BRANDING.businessName).trim() || DEFAULT_BRANDING.businessName,
      businessSubtitle: String(p.businessSubtitle ?? DEFAULT_BRANDING.businessSubtitle).trim(),
      logoUrl: String(p.logoUrl || DEFAULT_BRANDING.logoUrl).trim() || DEFAULT_BRANDING.logoUrl,
      configured: Boolean(p.configured)
    };
  } catch {
    return { ...DEFAULT_BRANDING };
  }
}

let extendedSchemaReady = false;

const DEFAULT_MODULES = {
  revenue: false,
  themes: false,
  maintenance: false,
  overdue: false,
  watchlist: false,
  auditLog: false,
  cashRegister: false
};

const VALID_THEMES = new Set(['default', 'teal', 'emerald', 'purple', 'sunset', 'dark']);
const VALID_PAYMENT_METHODS = new Set(['', 'מזומן', 'אשראי', 'ביט', 'פייבוקס', 'העברה בנקאית']);

async function ensureExtendedSchema(db) {
  if (extendedSchemaReady) return;
  try {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS maintenance_tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_id INTEGER,
        vehicle_num TEXT NOT NULL,
        vehicle_name TEXT NOT NULL DEFAULT '',
        vehicle_type TEXT NOT NULL DEFAULT '',
        issue TEXT NOT NULL DEFAULT '',
        cost REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'פתוח',
        remarks TEXT NOT NULL DEFAULT '',
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT '',
        resolved_at TEXT NOT NULL DEFAULT ''
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS client_watchlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER,
        tz TEXT NOT NULL DEFAULT '',
        client_name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        reason TEXT NOT NULL DEFAULT '',
        severity TEXT NOT NULL DEFAULT 'אזהרה',
        created_by TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT ''
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        username TEXT NOT NULL DEFAULT '',
        display_name TEXT NOT NULL DEFAULT '',
        action TEXT NOT NULL DEFAULT '',
        entity_type TEXT NOT NULL DEFAULT '',
        entity_id TEXT NOT NULL DEFAULT '',
        details TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT ''
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS connected_devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_token TEXT NOT NULL UNIQUE,
        user_id INTEGER NOT NULL,
        username TEXT NOT NULL DEFAULT '',
        display_name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        device_label TEXT NOT NULL DEFAULT '',
        user_agent TEXT NOT NULL DEFAULT '',
        ip_address TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        auth_method TEXT NOT NULL DEFAULT 'google',
        connected_at TEXT NOT NULL DEFAULT '',
        last_seen TEXT NOT NULL DEFAULT ''
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_tickets(status, id DESC)'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_watchlist_tz ON client_watchlist(tz)'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_audit_logs_id ON audit_logs(id DESC)'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_connected_devices_user ON connected_devices(user_id)')
    ]);
  } catch (err) {
    console.error('ensureExtendedSchema tables error:', err);
  }
  const alterStmts = [
    "ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'"
  ];
  for (const sql of alterStmts) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists
    }
  }
  // Ensure default worker join code exists
  try {
    await db
      .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('workerJoinCode', '1234')")
      .run();
  } catch {}
  extendedSchemaReady = true;
}

async function getWorkerJoinCode(db) {
  const row = await db.prepare("SELECT value FROM settings WHERE key = 'workerJoinCode'").first();
  return row ? String(row.value || '').trim() : '1234';
}

async function getModuleConfig(db) {
  const rows = await db
    .prepare("SELECT key, value FROM settings WHERE key IN ('enabledModules', 'siteTheme', 'overdueThresholdHours')")
    .all();
  const map = new Map((rows.results || []).map((r) => [r.key, r.value]));
  let enabledModules = { ...DEFAULT_MODULES };
  if (map.has('enabledModules')) {
    try {
      const parsed = JSON.parse(map.get('enabledModules'));
      for (const k of Object.keys(DEFAULT_MODULES)) {
        enabledModules[k] = Boolean(parsed && parsed[k]);
      }
    } catch {}
  }
  const rawTheme = String(map.get('siteTheme') || 'default');
  const siteTheme = VALID_THEMES.has(rawTheme) ? rawTheme : 'default';
  const overdueThresholdHours = Math.max(0.5, Math.min(72, Number(map.get('overdueThresholdHours')) || 3));
  return { enabledModules, siteTheme, overdueThresholdHours };
}

async function requireModuleEnabled(db, key) {
  const cfg = await getModuleConfig(db);
  if (!cfg.enabledModules[key]) {
    return jsonResponse({ error: 'מסך זה אינו פעיל כעת במערכת' }, 403);
  }
  return null;
}

async function logAudit(db, user, action, entityType, entityId, details = '') {
  try {
    await db
      .prepare(
        `INSERT INTO audit_logs (user_id, username, display_name, action, entity_type, entity_id, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        user?.id || null,
        String(user?.username || 'system'),
        String(user?.display_name || 'מערכת'),
        String(action || ''),
        String(entityType || ''),
        String(entityId ?? ''),
        String(details || ''),
        nowFormatted()
      )
      .run();
  } catch {}
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    try {
      // Rewrite PHP-compatible and friendly routes to static HTML assets
      if (pathname === '/' || pathname === '/vehicles' || pathname === '/vehicles/') {
        return env.ASSETS.fetch(new Request(new URL('/index.html', url.origin)));
      }
      if (pathname === '/signatureForm' || pathname === '/signatureForm.php' || pathname === '/vehicles/signatureForm.php') {
        return env.ASSETS.fetch(new Request(new URL('/signatureForm.html', url.origin)));
      }
      if (pathname === '/report' || pathname === '/reportPdf.php' || pathname === '/vehicles/reportPdf.php') {
        return env.ASSETS.fetch(new Request(new URL('/report.html', url.origin)));
      }

      // Dynamic favicon serving the business's uploaded logo (or default)
      if (pathname === '/favicon.ico') {
        try {
          const branding = await getSiteBranding(env.DB);
          if (branding.logoUrl && branding.logoUrl.startsWith('/uploads/')) {
            const id = branding.logoUrl.slice('/uploads/'.length).replace(/[^a-zA-Z0-9._-]/g, '');
            const row = id ? await env.DB.prepare('SELECT mime, data_base64 FROM media_files WHERE id = ?').bind(id).first() : null;
            if (row) {
              return new Response(base64ToUint8Array(row.data_base64), {
                status: 200,
                headers: { 'Content-Type': row.mime, 'Cache-Control': 'no-cache' }
              });
            }
          }
        } catch {}
        const fallback = await env.ASSETS.fetch(new Request(new URL('/assets/logo_anegev.svg', url.origin)));
        return new Response(fallback.body, {
          status: fallback.status,
          headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-cache' }
        });
      }

      // Serve shared uploaded media (signatures, ID photos & business logo) from D1
      if (pathname.startsWith('/uploads/')) {
        const id = pathname.slice('/uploads/'.length).replace(/[^a-zA-Z0-9._-]/g, '');
        if (!id) return new Response('Not found', { status: 404 });
        const row = await env.DB.prepare('SELECT mime, data_base64 FROM media_files WHERE id = ?').bind(id).first();
        if (!row) return new Response('Not found', { status: 404 });
        return new Response(base64ToUint8Array(row.data_base64), {
          status: 200,
          headers: {
            'Content-Type': row.mime,
            'Cache-Control': 'public, max-age=31536000, immutable'
          }
        });
      }

      // Non-API routes fall through to static assets
      if (!pathname.startsWith('/api/')) {
        return env.ASSETS.fetch(request);
      }

      // Ensure default seed data & extended tables exist
      await ensureSeeded(env.DB);
      await ensureExtendedSchema(env.DB);
      const db = env.DB;

      // ---- HEALTH ----
      if (pathname === '/api/health' && method === 'GET') {
        await db.prepare('SELECT 1 AS ok').first();
        return jsonResponse({ ok: true, db: 'cloudflare-d1' });
      }

      // ---- AUTH (GOOGLE OAUTH + PENDING JOIN-CODE / APPROVAL + CONNECTED DEVICES) ----
      const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
      const googleOnly = googleEnabled;

      if (pathname === '/api/auth/config' && method === 'GET') {
        return jsonResponse({ googleEnabled, googleOnly });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        const rec = await getSessionRecord(db, request);
        if (!rec) {
          return jsonResponse({ authenticated: false, googleEnabled, googleOnly });
        }
        const { row } = rec;
        const status = String(row.approval_status || 'approved');
        if (status.startsWith('pending')) {
          return jsonResponse({
            authenticated: false,
            pending: true,
            googleEnabled,
            googleOnly,
            pendingUser: {
              id: Number(row.id),
              display_name: row.display_name,
              email: row.email || '',
              avatar_url: row.avatar_url || '',
              requested_approval: status === 'pending_requested'
            }
          });
        }
        if (!Number(row.active)) {
          return jsonResponse({ authenticated: false, blocked: true, googleEnabled, googleOnly });
        }
        const user = await getSessionUser(db, request);
        return jsonResponse({ authenticated: Boolean(user), user, googleEnabled, googleOnly });
      }

      if (pathname === '/api/auth/google/start' && method === 'GET') {
        if (!googleEnabled) {
          return new Response('Google OAuth is not configured yet', { status: 503 });
        }
        const stateToken = randomHex(24);
        const redirectUri = `${url.origin}/api/auth/google/callback`;
        const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
        authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
        authUrl.searchParams.set('redirect_uri', redirectUri);
        authUrl.searchParams.set('response_type', 'code');
        authUrl.searchParams.set('scope', 'openid email profile');
        authUrl.searchParams.set('prompt', 'select_account');
        authUrl.searchParams.set('state', stateToken);

        const secure = url.protocol === 'https:' ? '; Secure' : '';
        return new Response(null, {
          status: 302,
          headers: {
            Location: authUrl.toString(),
            'Set-Cookie': `hanegev_oauth_state=${encodeURIComponent(stateToken)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=600${secure}`
          }
        });
      }

      if (pathname === '/api/auth/google/callback' && method === 'GET') {
        if (!googleEnabled) return Response.redirect(`${url.origin}/?authError=not_configured`, 302);
        const code = url.searchParams.get('code') || '';
        const returnedState = url.searchParams.get('state') || '';
        const cookies = parseCookies(request);
        if (!code || !returnedState || cookies.hanegev_oauth_state !== returnedState) {
          return Response.redirect(`${url.origin}/?authError=invalid_state`, 302);
        }

        const redirectUri = `${url.origin}/api/auth/google/callback`;
        const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: env.GOOGLE_CLIENT_ID,
            client_secret: env.GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code'
          })
        });
        const tokenData = await tokenResp.json().catch(() => ({}));
        if (!tokenResp.ok || !tokenData.access_token) {
          return Response.redirect(`${url.origin}/?authError=token_failed`, 302);
        }

        const profResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });
        const profile = await profResp.json().catch(() => ({}));
        const email = String(profile.email || '').trim().toLowerCase();
        if (!email) {
          return Response.redirect(`${url.origin}/?authError=no_email`, 302);
        }
        const displayName = String(profile.name || email.split('@')[0]).trim();
        const avatarUrl = String(profile.picture || '').trim();
        const isPrimaryAdmin = PRIMARY_ADMIN_EMAILS.has(email);

        let userRow = await db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').bind(email).first();
        if (userRow) {
          if (isPrimaryAdmin) {
            await db
              .prepare(
                `UPDATE users SET display_name = ?, avatar_url = ?, is_admin = 1, active = 1, all_pages = 1, approval_status = 'approved' WHERE id = ?`
              )
              .bind(displayName, avatarUrl, Number(userRow.id))
              .run();
          } else {
            await db
              .prepare('UPDATE users SET display_name = ?, avatar_url = ? WHERE id = ?')
              .bind(displayName, avatarUrl, Number(userRow.id))
              .run();
          }
          userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(Number(userRow.id)).first();
        } else {
          const dummyHash = await hashPassword(randomHex(16));
          const ins = await db
            .prepare(
              `INSERT INTO users (display_name, username, email, avatar_url, password_hash, logo, is_admin, active, all_pages, allowed_pages, approval_status)
               VALUES (?, ?, ?, ?, ?, 'logo_anegev.png', ?, ?, ?, ?, ?)`
            )
            .bind(
              displayName,
              email,
              email,
              avatarUrl,
              dummyHash,
              isPrimaryAdmin ? 1 : 0,
              isPrimaryAdmin ? 1 : 0,
              isPrimaryAdmin ? 1 : 0,
              JSON.stringify(isPrimaryAdmin ? [] : DEFAULT_WORKER_PAGES),
              isPrimaryAdmin ? 'approved' : 'pending'
            )
            .run();
          userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(Number(ins.meta.last_row_id)).first();
          await logAudit(db, userRow, 'הרשמת משתמש Google חדש', 'user', userRow.id, `${displayName} (${email})`);
        }

        const sessionToken = randomHex(32);
        await db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').bind(sessionToken, Number(userRow.id)).run();
        await registerConnectedDevice(db, request, sessionToken, userRow, 'google');

        const secure = url.protocol === 'https:' ? '; Secure' : '';
        const headers = new Headers({ Location: `${url.origin}/` });
        headers.append('Set-Cookie', `hanegev_session=${encodeURIComponent(sessionToken)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${secure}`);
        headers.append('Set-Cookie', `hanegev_oauth_state=; HttpOnly; Path=/; Max-Age=0${secure}`);
        return new Response(null, { status: 302, headers });
      }

      if (pathname === '/api/auth/join-with-code' && method === 'POST') {
        const rec = await getSessionRecord(db, request);
        if (!rec) return jsonResponse({ error: 'יש להתחבר תחילה עם חשבון Google' }, 401);
        const { token, row } = rec;
        const body = await readJsonBody(request);
        const entered = String(body.code || '').trim();
        const expected = await getWorkerJoinCode(db);
        if (!expected) {
          return jsonResponse({ error: 'הצטרפות באמצעות סיסמה כבויה כרגע — יש לבקש אישור מנהל' }, 403);
        }
        if (!entered || entered !== expected) {
          return jsonResponse({ error: 'סיסמת ההצטרפות שגויה — נסו שוב או שלחו בקשה לאישור מנהל' }, 400);
        }
        await db
          .prepare("UPDATE users SET active = 1, approval_status = 'approved' WHERE id = ?")
          .bind(Number(row.id))
          .run();
        const updated = await db.prepare('SELECT * FROM users WHERE id = ?').bind(Number(row.id)).first();
        await registerConnectedDevice(db, request, token, updated, 'google');
        await logAudit(db, updated, 'הצטרפות עובד באמצעות סיסמה', 'user', updated.id, `${updated.display_name} (${updated.email})`);
        const user = await getSessionUser(db, request);
        return jsonResponse({ ok: true, user });
      }

      if (pathname === '/api/auth/request-approval' && method === 'POST') {
        const rec = await getSessionRecord(db, request);
        if (!rec) return jsonResponse({ error: 'יש להתחבר תחילה עם חשבון Google' }, 401);
        const { row } = rec;
        await db
          .prepare("UPDATE users SET approval_status = 'pending_requested' WHERE id = ?")
          .bind(Number(row.id))
          .run();
        await logAudit(db, row, 'בקשת אישור מנהל', 'user', row.id, `${row.display_name} (${row.email}) ממתין לאישור`);
        return jsonResponse({ ok: true });
      }

      if (pathname === '/api/auth/login' && method === 'POST') {
        if (googleOnly) {
          return jsonResponse({ error: 'הכניסה למערכת מתבצעת באמצעות חשבון Google בלבד' }, 403);
        }
        const body = await readJsonBody(request);
        const username = String(body.username || '').trim();
        const password = String(body.password || '');
        const row = await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
        if (!row || !Number(row.active) || !(await verifyPassword(password, row.password_hash))) {
          return jsonResponse({ error: 'שם משתמש או סיסמה שגויים' }, 401);
        }
        const token = randomHex(32);
        await db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').bind(token, Number(row.id)).run();
        await registerConnectedDevice(db, request, token, row, 'password');
        const secure = url.protocol === 'https:' ? '; Secure' : '';
        const cookie = `hanegev_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${secure}`;
        return jsonResponse(
          {
            ok: true,
            user: {
              id: Number(row.id),
              display_name: row.display_name,
              username: row.username,
              email: row.email || '',
              avatar_url: row.avatar_url || '',
              logo: row.logo,
              is_admin: Boolean(Number(row.is_admin)),
              active: Boolean(Number(row.active)),
              all_pages: Boolean(Number(row.all_pages)),
              allowed_pages: JSON.parse(row.allowed_pages || '[]')
            }
          },
          200,
          { 'Set-Cookie': cookie }
        );
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        const cookies = parseCookies(request);
        if (cookies.hanegev_session) {
          await db.batch([
            db.prepare('DELETE FROM sessions WHERE token = ?').bind(cookies.hanegev_session),
            db.prepare('DELETE FROM connected_devices WHERE session_token = ?').bind(cookies.hanegev_session)
          ]);
        }
        const secure = url.protocol === 'https:' ? '; Secure' : '';
        return jsonResponse({ ok: true }, 200, {
          'Set-Cookie': `hanegev_session=; HttpOnly; Path=/; Max-Age=0${secure}`
        });
      }

      // ---- PUBLIC CUSTOMER SIGNATURE FORM & BRANDING APIs ----
      if (pathname === '/api/public/branding' && method === 'GET') {
        const branding = await getSiteBranding(db);
        return jsonResponse(branding);
      }

      if (pathname === '/api/public/waiver' && method === 'GET') {
        const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('signatureText').first();
        return jsonResponse({ html: row ? row.value : '' });
      }

      if (pathname === '/api/public/client-lookup' && method === 'GET') {
        const tz = String(url.searchParams.get('tz') || '').trim();
        if (!tz) return jsonResponse({ found: false });
        const client = await db.prepare('SELECT * FROM clients WHERE tz = ?').bind(tz).first();
        return jsonResponse({ found: Boolean(client), client: client ? mapClientRow(client) : null });
      }

      if (pathname === '/api/public/vehicle-lookup' && method === 'GET') {
        const num = String(url.searchParams.get('num') || '').trim();
        if (!num) return jsonResponse({ found: false });
        const v = await db.prepare('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)').bind(num).first();
        return jsonResponse({ found: Boolean(v), vehicle: v ? mapVehicleRow(v) : null });
      }

      if (pathname === '/api/public/vehicles-available' && method === 'GET') {
        const rows = await db.prepare("SELECT * FROM vehicles WHERE status = 'פעיל' ORDER BY num ASC").all();
        return jsonResponse((rows.results || []).map(mapVehicleRow));
      }

      if (pathname === '/api/public/signature-submit' && method === 'POST') {
        const body = await readJsonBody(request);
        const isPassport = Boolean(body.isPassport);
        const tzCheck = validateIsraeliIdServer(body.tz, isPassport);
        if (!tzCheck.ok) return jsonResponse({ error: tzCheck.error }, 400);
        const phoneCheck = validateIsraeliPhoneServer(body.phone);
        if (!phoneCheck.ok) return jsonResponse({ error: phoneCheck.error }, 400);

        const tz = tzCheck.value;
        const firstName = String(body.firstName || '').trim();
        const lastName = String(body.lastName || '').trim();
        const phone = phoneCheck.value;
        const remarks = String(body.remarks || '').trim();
        const paid = Number(body.paid || 0) || 0;
        const vehiclesInput = Array.isArray(body.vehicles) ? body.vehicles : [];

        if (!firstName || !lastName) {
          return jsonResponse({ error: 'יש למלא שם פרטי ושם משפחה' }, 400);
        }
        if (!body.agreed) {
          return jsonResponse({ error: 'יש לאשר את כתב השחרור מאחריות' }, 400);
        }
        if (!body.signatureDataUrl) {
          return jsonResponse({ error: 'יש לחתום על המסך לפני שליחת הטופס' }, 400);
        }

        const sigPath = await saveMediaDataUrl(db, body.signatureDataUrl, 'sig');
        const idPhotoPath = await saveMediaDataUrl(db, body.idPhotoDataUrl, 'id');
        const now = nowFormatted();

        const existingClient = await db.prepare('SELECT * FROM clients WHERE tz = ?').bind(tz).first();
        let clientId;
        if (existingClient) {
          clientId = Number(existingClient.id);
          await db
            .prepare(
              `UPDATE clients
               SET name = ?, family = ?, phone = ?, signed = 1,
                   signature_file = CASE WHEN ? != '' THEN ? ELSE signature_file END,
                   id_photo_file = CASE WHEN ? != '' THEN ? ELSE id_photo_file END,
                   signed_at = ?
               WHERE id = ?`
            )
            .bind(firstName, lastName, phone, sigPath, sigPath, idPhotoPath, idPhotoPath, now, clientId)
            .run();
        } else {
          const ins = await db
            .prepare(
              `INSERT INTO clients (name, family, tz, phone, signed, signature_file, id_photo_file, signed_at)
               VALUES (?, ?, ?, ?, 1, ?, ?, ?)`
            )
            .bind(firstName, lastName, tz, phone, sigPath, idPhotoPath, now)
            .run();
          clientId = Number(ins.meta.last_row_id);
        }

        let orderId = null;
        const validVehicles = vehiclesInput.filter((v) => String(v.num || '').trim() !== '');
        if (validVehicles.length > 0) {
          const firstType = validVehicles[0].rentalType || 'שעתי';
          const oRes = await db
            .prepare(
              `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, order_type, signature_file, id_photo_file)
               VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`
            )
            .bind(clientId, paid, paid, remarks, now, firstType, sigPath, idPhotoPath)
            .run();
          orderId = Number(oRes.meta.last_row_id);

          for (const item of validVehicles) {
            const num = String(item.num).trim();
            if (num === '0000') {
              const gen = resolveGeneric0000Type(item.vehicleType);
              await db
                .prepare(
                  `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
                   VALUES (?, NULL, '0000', ?, ?, ?, ?, 0, ?)`
                )
                .bind(orderId, gen.name, gen.type, item.rentalType || 'שעתי', now, String(item.remarks || '').trim())
                .run();
              continue;
            }
            const vRow = await db.prepare('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)').bind(num).first();
            await db
              .prepare(
                `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
              )
              .bind(
                orderId,
                vRow ? Number(vRow.id) : null,
                vRow ? vRow.num : num,
                vRow ? vRow.name : 'כלי כללי',
                vRow ? vRow.type : 'קורקינט',
                item.rentalType || 'שעתי',
                now,
                String(item.remarks || '').trim()
              )
              .run();
            if (vRow) await syncVehicleAvailability(db, vRow.id);
          }
        }

        return jsonResponse({ ok: true, clientId, orderId });
      }

      // ---- REPORT DATA ----
      if (pathname === '/api/report-data' && method === 'GET') {
        const orderId = Number(url.searchParams.get('orderId') || 0);
        const clientId = Number(url.searchParams.get('clientId') || 0);
        const waiverRow = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('signatureText').first();
        let client = null;
        let order = null;
        let items = [];

        if (orderId) {
          order = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          if (order) {
            client = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(Number(order.id_client)).first();
            const itRes = await db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').bind(Number(order.id)).all();
            items = itRes.results || [];
          }
        } else if (clientId) {
          client = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(clientId).first();
          if (client) {
            order = await db.prepare('SELECT * FROM orders WHERE id_client = ? ORDER BY id DESC LIMIT 1').bind(Number(client.id)).first();
            if (order) {
              const itRes = await db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC').bind(Number(order.id)).all();
              items = itRes.results || [];
            }
          }
        }

        if (!client) return jsonResponse({ error: 'לא נמצאו נתונים לדוח המבוקש' }, 404);
        const branding = await getSiteBranding(db);
        return jsonResponse({
          branding,
          client: mapClientRow(client),
          order: order
            ? {
                id: Number(order.id),
                paid: Number(order.paid || 0),
                remarks: order.remarks || '',
                date: order.date || '',
                signature_file: order.signature_file || '',
                id_photo_file: order.id_photo_file || ''
              }
            : null,
          items,
          waiverHtml: waiverRow ? waiverRow.value : ''
        });
      }

      // ---- PROTECTED PORTAL APIs ----
      const user = await getSessionUser(db, request);
      if (!user) return jsonResponse({ error: 'נדרשת התחברות למערכת' }, 401);

      if (pathname === '/api/dashboard' && method === 'GET') {
        const nowStr = nowFormatted();
        const todayDate = nowStr.slice(0, 10);
        const todayLike = `${todayDate}%`;
        const cfg = await getModuleConfig(db);
        const thresholdMs = (cfg.overdueThresholdHours || 3) * 3600 * 1000;
        const nowMs = parseLocalMs(nowStr);

        const [total, inactive, available, busy, openOrders, todayOrders, allActiveVehicles, openOrderRows, openMaint] = await db.batch([
          db.prepare('SELECT COUNT(*) AS c FROM vehicles'),
          db.prepare("SELECT COUNT(*) AS c FROM vehicles WHERE status != 'פעיל'"),
          db.prepare("SELECT COUNT(*) AS c FROM vehicles WHERE status = 'פעיל' AND available = 1"),
          db.prepare("SELECT COUNT(*) AS c FROM vehicles WHERE status = 'פעיל' AND available = 0"),
          db.prepare('SELECT COUNT(*) AS c FROM orders WHERE closed = 0'),
          db.prepare('SELECT COUNT(*) AS c FROM orders WHERE date LIKE ?').bind(todayLike),
          db.prepare("SELECT num, name, type, available, limited, hour_price, day_price FROM vehicles WHERE status = 'פעיל'"),
          db.prepare(
            `SELECT o.*, c.name AS client_name, c.family AS client_family, c.tz AS client_tz, c.phone AS client_phone
             FROM orders o
             JOIN clients c ON c.id = o.id_client
             WHERE o.closed = 0
             ORDER BY o.id DESC`
          ),
          db.prepare("SELECT COUNT(*) AS c FROM maintenance_tickets WHERE status = 'פתוח'")
        ]);

        // Group active fleet by vehicle category
        const catOrder = [
          { key: 'scooter', label: 'קורקינט', total: 0, available: 0, busy: 0 },
          { key: 'ebike', label: 'אופניים חשמליים', total: 0, available: 0, busy: 0 },
          { key: 'gear', label: 'אופני הילוכים', total: 0, available: 0, busy: 0 },
          { key: 'mia', label: 'מיה פור', total: 0, available: 0, busy: 0 }
        ];
        const catMap = Object.fromEntries(catOrder.map((c) => [c.key, c]));
        for (const v of allActiveVehicles.results || []) {
          if (String(v.num || '').trim() === '0000') continue;
          const cls = classifyVehiclePricing(v.type, v.name, v.hour_price, v.day_price);
          const bucket = catMap[cls.kind];
          if (!bucket) continue;
          bucket.total++;
          if (Number(v.available) === 1) bucket.available++;
          else bucket.busy++;
        }

        const formattedOpen = await formatOrdersList(db, openOrderRows.results || []);

        // Count overdue open items
        let overdueCount = 0;
        for (const ord of formattedOpen) {
          for (const it of ord.itemsPricing || []) {
            if (it.returned) continue;
            const sMs = parseLocalMs(it.date_start);
            if (sMs > 0 && nowMs - sMs >= thresholdMs) overdueCount++;
          }
        }

        // Admin-only today financial summary
        let todaySummary = null;
        if (user.is_admin) {
          const todayRows = await db
            .prepare(
              `SELECT o.*, c.name AS client_name, c.family AS client_family
               FROM orders o
               JOIN clients c ON c.id = o.id_client
               WHERE substr(o.date, 1, 10) = ?`
            )
            .bind(todayDate)
            .all();
          const formattedToday = await formatOrdersList(db, todayRows.results || []);
          let todayPaid = 0;
          let todayCalculated = 0;
          for (const o of formattedToday) {
            todayPaid += Number(o.paid || 0);
            todayCalculated += Number(o.calculatedTotal || 0);
          }
          todaySummary = {
            todayOrdersCount: formattedToday.length,
            todayPaid: Math.round(todayPaid),
            todayCalculated: Math.round(todayCalculated),
            todayUnpaid: Math.max(0, Math.round(todayCalculated - todayPaid))
          };
        }

        return jsonResponse({
          serverNow: nowStr,
          total: Number(total.results[0]?.c || 0),
          available: Number(available.results[0]?.c || 0),
          busy: Number(busy.results[0]?.c || 0),
          inactive: Number(inactive.results[0]?.c || 0),
          openOrders: Number(openOrders.results[0]?.c || 0),
          todayOrders: Number(todayOrders.results[0]?.c || 0),
          fleetByType: catOrder.filter((c) => c.total > 0),
          openOrdersList: formattedOpen,
          todaySummary,
          alerts: {
            overdueCount,
            overdueThresholdHours: cfg.overdueThresholdHours || 3,
            openMaintenanceCount: Number(openMaint.results[0]?.c || 0)
          }
        });
      }

      // ---- VEHICLES ----
      if (pathname === '/api/vehicles' && method === 'GET') {
        const rows = await db.prepare('SELECT * FROM vehicles ORDER BY id ASC').all();
        return jsonResponse((rows.results || []).map(mapVehicleRow));
      }

      if (pathname === '/api/vehicles' && method === 'POST') {
        const b = await readJsonBody(request);
        const num = String(b.num || '').trim();
        if (!num) return jsonResponse({ error: 'יש להזין מספר כלי' }, 400);
        const nameVal = String(b.name || 'הנגב').trim();
        const typeVal = String(b.type || '').trim();
        const defaults = getDefaultPricesForVehicle(typeVal, nameVal);
        const hp = toNullableNumber(b.hourPrice) ?? defaults.hourPrice;
        const dp = toNullableNumber(b.dayPrice) ?? defaults.dayPrice;
        try {
          const ins = await db
            .prepare(
              `INSERT INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
               VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              num,
              nameVal,
              typeVal,
              b.limited ? 1 : 0,
              String(b.status || 'פעיל').trim(),
              null,
              hp,
              dp,
              String(b.remarks || '').trim()
            )
            .run();
          const created = await db.prepare('SELECT * FROM vehicles WHERE id = ?').bind(Number(ins.meta.last_row_id)).first();
          return jsonResponse(mapVehicleRow(created), 201);
        } catch (err) {
          if (String(err.message).includes('UNIQUE')) {
            return jsonResponse({ error: `מספר כלי "${num}" כבר קיים במערכת` }, 409);
          }
          throw err;
        }
      }

      if (pathname === '/api/vehicles/import' && method === 'POST') {
        const b = await readJsonBody(request);
        let items = [];
        if (Array.isArray(b.rows)) {
          items = b.rows;
        } else {
          const text = String(b.text || '').trim();
          if (text) {
            const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            for (const line of lines) {
              const cols = line.includes('\t') ? line.split('\t') : line.split(',');
              const num = (cols[0] || '').trim();
              if (!num || num === 'מספר כלי') continue;
              items.push({
                num,
                name: (cols[1] || 'הנגב').trim(),
                type: (cols[2] || '').trim(),
                hour1Price: cols[3],
                hourPrice: cols[4],
                dayPrice: cols[5],
                remarks: cols[6] || ''
              });
            }
          }
        }
        if (items.length === 0) return jsonResponse({ error: 'לא נמצאו שורות תקינות לייבוא' }, 400);

        const stmts = [];
        const newTypes = new Set();
        let imported = 0;
        for (const it of items) {
          const num = String(it.num || '').trim();
          if (!num) continue;
          const name = String(it.name || 'הנגב').trim() || 'הנגב';
          const type = String(it.type || '').trim();
          const status = String(it.status || 'פעיל').trim() === 'לא פעיל' ? 'לא פעיל' : 'פעיל';
          const limited = it.limited === false || it.limited === 0 || it.limited === 'לא' ? 0 : 1;
          const defaults = getDefaultPricesForVehicle(type, name);
          const h1 = null;
          const hp = toNullableNumber(it.hourPrice) ?? defaults.hourPrice;
          const dp = toNullableNumber(it.dayPrice) ?? defaults.dayPrice;
          const remarks = String(it.remarks || '').trim();
          if (type) newTypes.add(type);

          stmts.push(
            db
              .prepare(
                `INSERT INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
                 VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
                 ON CONFLICT(num) DO UPDATE SET
                   name = excluded.name,
                   type = CASE WHEN excluded.type != '' THEN excluded.type ELSE vehicles.type END,
                   limited = excluded.limited,
                   status = excluded.status,
                   hour1_price = COALESCE(excluded.hour1_price, vehicles.hour1_price),
                   hour_price = COALESCE(excluded.hour_price, vehicles.hour_price),
                   day_price = COALESCE(excluded.day_price, vehicles.day_price),
                   remarks = CASE WHEN excluded.remarks != '' THEN excluded.remarks ELSE vehicles.remarks END`
              )
              .bind(num, name, type, limited, status, h1, hp, dp, remarks)
          );
          imported++;
        }
        for (const t of newTypes) {
          stmts.push(db.prepare('INSERT OR IGNORE INTO vehicle_types (name) VALUES (?)').bind(t));
        }
        if (stmts.length > 0) {
          await db.batch(stmts);
        }
        return jsonResponse({ ok: true, imported });
      }

      const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
      if (vehicleMatch && method === 'PUT') {
        const id = Number(vehicleMatch[1]);
        const b = await readJsonBody(request);
        const existing = await db.prepare('SELECT * FROM vehicles WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ error: 'כלי לא נמצא' }, 404);
        const nextName = b.name !== undefined ? String(b.name).trim() : existing.name;
        const nextType = b.type !== undefined ? String(b.type).trim() : existing.type;
        let nextHour = b.hourPrice !== undefined ? toNullableNumber(b.hourPrice) : existing.hour_price;
        let nextDay = b.dayPrice !== undefined ? toNullableNumber(b.dayPrice) : existing.day_price;
        if (b.type !== undefined && b.type !== existing.type && b.hourPrice === undefined) {
          const def = getDefaultPricesForVehicle(nextType, nextName);
          if (def.hourPrice !== null) nextHour = def.hourPrice;
          if (def.dayPrice !== null) nextDay = def.dayPrice;
        }
        try {
          await db
            .prepare(
              `UPDATE vehicles
               SET num = ?, name = ?, type = ?, limited = ?, status = ?,
                   hour1_price = ?, hour_price = ?, day_price = ?, remarks = ?
               WHERE id = ?`
            )
            .bind(
              b.num !== undefined ? String(b.num).trim() : existing.num,
              nextName,
              nextType,
              b.limited !== undefined ? (b.limited ? 1 : 0) : Number(existing.limited),
              b.status !== undefined ? String(b.status).trim() : existing.status,
              null,
              nextHour,
              nextDay,
              b.remarks !== undefined ? String(b.remarks) : existing.remarks,
              id
            )
            .run();
          const updated = await db.prepare('SELECT * FROM vehicles WHERE id = ?').bind(id).first();
          return jsonResponse(mapVehicleRow(updated));
        } catch (err) {
          if (String(err.message).includes('UNIQUE')) {
            return jsonResponse({ error: 'מספר כלי זה כבר קיים במערכת' }, 409);
          }
          throw err;
        }
      }

      if (vehicleMatch && method === 'DELETE') {
        await db.prepare('DELETE FROM vehicles WHERE id = ?').bind(Number(vehicleMatch[1])).run();
        return jsonResponse({ ok: true });
      }

      const vehicleReturnMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/return$/);
      if (vehicleReturnMatch && method === 'POST') {
        const id = Number(vehicleReturnMatch[1]);
        const now = nowFormatted();
        const openRes = await db
          .prepare(
            `SELECT oi.id, oi.order_id
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             WHERE oi.vehicle_id = ? AND oi.returned = 0 AND o.closed = 0`
          )
          .bind(id)
          .all();
        const openItems = openRes.results || [];
        const touchedOrders = new Set();
        for (const item of openItems) {
          await db.prepare('UPDATE order_items SET returned = 1, date_end = ? WHERE id = ?').bind(now, Number(item.id)).run();
          touchedOrders.add(Number(item.order_id));
        }
        for (const orderId of touchedOrders) {
          const rem = await db.prepare('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0').bind(orderId).first();
          if (Number(rem?.c || 0) === 0) {
            await db.prepare('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?').bind(now, orderId).run();
          }
        }
        await db.prepare('UPDATE vehicles SET available = 1 WHERE id = ?').bind(id).run();
        return jsonResponse({ ok: true, returnedItems: openItems.length });
      }

      const vehicleMovementsMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/movements$/);
      if (vehicleMovementsMatch && method === 'GET') {
        const id = Number(vehicleMovementsMatch[1]);
        const rows = await db
          .prepare(
            `SELECT
               oi.id,
               (c.name || ' ' || c.family) AS name_client,
               oi.date_start,
               oi.date_end,
               oi.rental_type,
               1 AS amount,
               CASE WHEN oi.remarks != '' THEN oi.remarks ELSE o.remarks END AS order_remarks
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             JOIN clients c ON c.id = o.id_client
             WHERE oi.vehicle_id = ?
             ORDER BY oi.id DESC`
          )
          .bind(id)
          .all();
        return jsonResponse(
          (rows.results || []).map((r) => ({
            id: Number(r.id),
            nameClient: r.name_client,
            dateStart: r.date_start,
            dateEnd: r.date_end,
            type: r.rental_type,
            amount: Number(r.amount),
            orderRemarks: r.order_remarks || ''
          }))
        );
      }

      // ---- VEHICLE TYPES ----
      if (pathname === '/api/vehicle-types' && method === 'GET') {
        const rows = await db.prepare('SELECT * FROM vehicle_types ORDER BY id ASC').all();
        return jsonResponse(rows.results || []);
      }

      if (pathname === '/api/vehicle-types' && method === 'PUT') {
        const b = await readJsonBody(request);
        const names = Array.isArray(b.names) ? b.names.map((n) => String(n || '').trim()).filter(Boolean) : [];
        const uniqueNames = Array.from(new Set(names));
        await db.prepare('DELETE FROM vehicle_types').run();
        if (uniqueNames.length > 0) {
          await db.batch(uniqueNames.map((n) => db.prepare('INSERT INTO vehicle_types (name) VALUES (?)').bind(n)));
        }
        const rows = await db.prepare('SELECT * FROM vehicle_types ORDER BY id ASC').all();
        return jsonResponse(rows.results || []);
      }

      // ---- CLIENTS (ALFON) ----
      if (pathname === '/api/clients' && method === 'GET') {
        const rows = await db.prepare('SELECT * FROM clients ORDER BY id DESC').all();
        return jsonResponse((rows.results || []).map(mapClientRow));
      }

      if (pathname === '/api/clients' && method === 'POST') {
        const b = await readJsonBody(request);
        const name = String(b.name || 'הנגב').trim();
        const family = String(b.family || '').trim();
        let tz = String(b.tz || '').trim();
        let phone = String(b.phone || '').trim();
        const signed = b.signed ? 1 : 0;
        if (!name && !family) return jsonResponse({ error: 'יש להזין שם לקוח' }, 400);
        if (tz) {
          const tzCheck = validateIsraeliIdServer(tz, Boolean(b.isPassport));
          if (!tzCheck.ok) return jsonResponse({ error: tzCheck.error }, 400);
          tz = tzCheck.value;
        }
        if (phone) {
          const phoneCheck = validateIsraeliPhoneServer(phone);
          if (!phoneCheck.ok) return jsonResponse({ error: phoneCheck.error }, 400);
          phone = phoneCheck.value;
        }
        const ins = await db
          .prepare('INSERT INTO clients (name, family, tz, phone, signed, signed_at) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(name, family, tz, phone, signed, signed ? nowFormatted() : '')
          .run();
        const created = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(Number(ins.meta.last_row_id)).first();
        return jsonResponse(mapClientRow(created), 201);
      }

      if (pathname === '/api/clients/import' && method === 'POST') {
        const b = await readJsonBody(request);
        let items = [];
        if (Array.isArray(b.rows)) {
          items = b.rows;
        } else {
          const text = String(b.text || '').trim();
          if (text) {
            const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            for (const line of lines) {
              const cols = line.includes('\t') ? line.split('\t') : line.split(',');
              const name = (cols[0] || '').trim();
              if (!name || name === 'שם') continue;
              items.push({
                name,
                family: (cols[1] || '').trim(),
                tz: (cols[2] || '').trim(),
                phone: (cols[3] || '').trim(),
                signed: 0
              });
            }
          }
        }
        if (items.length === 0) return jsonResponse({ error: 'לא נמצאו שורות תקינות לייבוא' }, 400);

        // Deduplicate against existing clients by tz in one query
        const tzList = Array.from(new Set(items.map((it) => String(it.tz || '').trim()).filter(Boolean)));
        const existingByTz = new Map();
        if (tzList.length > 0) {
          const ph = tzList.map(() => '?').join(',');
          const exRes = await db.prepare(`SELECT id, tz FROM clients WHERE tz IN (${ph})`).bind(...tzList).all();
          for (const r of exRes.results || []) {
            existingByTz.set(String(r.tz).trim(), Number(r.id));
          }
        }

        const stmts = [];
        let imported = 0;
        const seenInBatch = new Set();
        for (const it of items) {
          const name = String(it.name || '').trim();
          const family = String(it.family || '').trim();
          const tz = String(it.tz || '').trim();
          const phone = String(it.phone || '').trim();
          const signed = it.signed === true || it.signed === 1 || it.signed === 'כן' || it.signed === '✓' ? 1 : 0;
          if (!name && !family) continue;

          if (tz && existingByTz.has(tz)) {
            stmts.push(
              db
                .prepare("UPDATE clients SET name = ?, family = ?, phone = CASE WHEN ? != '' THEN ? ELSE phone END WHERE id = ?")
                .bind(name || 'הנגב', family, phone, phone, existingByTz.get(tz))
            );
            imported++;
          } else {
            if (tz && seenInBatch.has(tz)) continue;
            if (tz) seenInBatch.add(tz);
            stmts.push(
              db
                .prepare('INSERT INTO clients (name, family, tz, phone, signed) VALUES (?, ?, ?, ?, ?)')
                .bind(name || 'הנגב', family, tz, phone, signed)
            );
            imported++;
          }
        }
        if (stmts.length > 0) {
          await db.batch(stmts);
        }
        return jsonResponse({ ok: true, imported });
      }

      const clientMatch = pathname.match(/^\/api\/clients\/(\d+)$/);
      if (clientMatch && method === 'PUT') {
        const id = Number(clientMatch[1]);
        const b = await readJsonBody(request);
        const existing = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ error: 'לקוח לא נמצא' }, 404);
        let nextTz = b.tz !== undefined ? String(b.tz).trim() : existing.tz;
        let nextPhone = b.phone !== undefined ? String(b.phone).trim() : existing.phone;
        if (b.tz !== undefined && nextTz !== '') {
          const tzCheck = validateIsraeliIdServer(nextTz, Boolean(b.isPassport) || /[A-Za-z]/.test(nextTz));
          if (!tzCheck.ok) return jsonResponse({ error: tzCheck.error }, 400);
          nextTz = tzCheck.value;
        }
        if (b.phone !== undefined && nextPhone !== '') {
          const phoneCheck = validateIsraeliPhoneServer(nextPhone);
          if (!phoneCheck.ok) return jsonResponse({ error: phoneCheck.error }, 400);
          nextPhone = phoneCheck.value;
        }
        await db
          .prepare('UPDATE clients SET name = ?, family = ?, tz = ?, phone = ?, signed = ? WHERE id = ?')
          .bind(
            b.name !== undefined ? String(b.name).trim() : existing.name,
            b.family !== undefined ? String(b.family).trim() : existing.family,
            nextTz,
            nextPhone,
            b.signed !== undefined ? (b.signed ? 1 : 0) : Number(existing.signed),
            id
          )
          .run();
        const updated = await db.prepare('SELECT * FROM clients WHERE id = ?').bind(id).first();
        return jsonResponse(mapClientRow(updated));
      }

      if (clientMatch && method === 'DELETE') {
        await db.prepare('DELETE FROM clients WHERE id = ?').bind(Number(clientMatch[1])).run();
        return jsonResponse({ ok: true });
      }

      const clientMovementsMatch = pathname.match(/^\/api\/clients\/(\d+)\/movements$/);
      if (clientMovementsMatch && method === 'GET') {
        const id = Number(clientMovementsMatch[1]);
        const rows = await db
          .prepare(
            `SELECT
               oi.id,
               (oi.vehicle_num || ' - ' || oi.vehicle_name) AS vehicle_label,
               oi.date_start,
               oi.date_end,
               oi.rental_type,
               o.paid,
               CASE WHEN oi.remarks != '' THEN oi.remarks ELSE o.remarks END AS order_remarks
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             WHERE o.id_client = ?
             ORDER BY oi.id DESC`
          )
          .bind(id)
          .all();
        return jsonResponse(
          (rows.results || []).map((r) => ({
            id: Number(r.id),
            vehicleLabel: r.vehicle_label,
            dateStart: r.date_start,
            dateEnd: r.date_end,
            type: r.rental_type,
            paid: Number(r.paid || 0),
            orderRemarks: r.order_remarks || ''
          }))
        );
      }

      // ---- ORDERS ----
      if (pathname === '/api/orders' && method === 'GET') {
        const scope = url.searchParams.get('scope') || 'open';
        let where = 'WHERE o.closed = 0';
        if (scope === 'closed') where = 'WHERE o.closed = 1';
        if (scope === 'all') where = '';

        const rows = await db
          .prepare(
            `SELECT
               o.*,
               c.name AS client_name,
               c.family AS client_family,
               c.tz AS client_tz,
               c.phone AS client_phone,
               c.signature_file AS client_signature,
               c.id_photo_file AS client_id_photo
             FROM orders o
             JOIN clients c ON c.id = o.id_client
             ${where}
             ORDER BY o.id DESC`
          )
          .all();
        return jsonResponse(await formatOrdersList(db, rows.results || []));
      }

      if (pathname === '/api/orders' && method === 'POST') {
        const b = await readJsonBody(request);
        let clientId = Number(b.idClient || 0);
        const tz = String(b.tz || '').trim();
        const name = String(b.name || 'הנגב').trim();
        const family = String(b.family || '').trim();
        const phone = String(b.phone || '').trim();
        const paid = Number(b.paid || 0) || 0;
        const remarks = String(b.remarks || '').trim();
        const items = Array.isArray(b.vehicles) ? b.vehicles.filter((v) => String(v.num || '').trim()) : [];

        if (items.length === 0) {
          return jsonResponse({ error: 'יש להוסיף לפחות כלי אחד להזמנה' }, 400);
        }

        if (!clientId) {
          let newTz = tz;
          let newPhone = phone;
          const existingClient = newTz ? await db.prepare('SELECT * FROM clients WHERE tz = ?').bind(newTz).first() : null;
          if (existingClient) {
            clientId = Number(existingClient.id);
          } else {
            if (newTz) {
              const tzCheck = validateIsraeliIdServer(newTz, Boolean(b.isPassport));
              if (!tzCheck.ok) return jsonResponse({ error: tzCheck.error }, 400);
              newTz = tzCheck.value;
            }
            if (newPhone) {
              const phoneCheck = validateIsraeliPhoneServer(newPhone);
              if (!phoneCheck.ok) return jsonResponse({ error: phoneCheck.error }, 400);
              newPhone = phoneCheck.value;
            }
            const cIns = await db
              .prepare('INSERT INTO clients (name, family, tz, phone, signed) VALUES (?, ?, ?, ?, ?)')
              .bind(name, family, newTz, newPhone, b.signed ? 1 : 0)
              .run();
            clientId = Number(cIns.meta.last_row_id);
          }
        }

        const now = nowFormatted();
        const orderType = items[0].rentalType || 'שעתי';
        const oIns = await db
          .prepare(
            `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, order_type)
             VALUES (?, ?, ?, ?, ?, 0, ?)`
          )
          .bind(clientId, paid, paid, remarks, now, orderType)
          .run();
        const orderId = Number(oIns.meta.last_row_id);
        await logAudit(db, user, 'יצירת הזמנה', 'order', orderId, `לקוח: ${name} ${family} | כלים: ${items.map((x) => x.num).join(', ')}`);

        for (const it of items) {
          const num = String(it.num).trim();
          if (num === '0000') {
            const gen = resolveGeneric0000Type(it.vehicleType);
            await db
              .prepare(
                `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
                 VALUES (?, NULL, '0000', ?, ?, ?, ?, 0, ?)`
              )
              .bind(orderId, gen.name, gen.type, it.rentalType || 'שעתי', now, String(it.remarks || '').trim())
              .run();
            continue;
          }
          const vRow = await db.prepare('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)').bind(num).first();
          await db
            .prepare(
              `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
               VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
            )
            .bind(
              orderId,
              vRow ? Number(vRow.id) : null,
              vRow ? vRow.num : num,
              vRow ? vRow.name : 'כלי כללי',
              vRow ? vRow.type : 'קורקינט',
              it.rentalType || 'שעתי',
              now,
              String(it.remarks || '').trim()
            )
            .run();
          if (vRow) await syncVehicleAvailability(db, vRow.id);
        }

        return jsonResponse({ ok: true, id: orderId }, 201);
      }

      const orderMatch = pathname.match(/^\/api\/orders\/(\d+)$/);
      if (orderMatch && method === 'GET') {
        const id = Number(orderMatch[1]);
        const orderRow = await db
          .prepare(
            `SELECT o.*, c.name AS client_name, c.family AS client_family, c.tz AS client_tz, c.phone AS client_phone
             FROM orders o
             JOIN clients c ON c.id = o.id_client
             WHERE o.id = ?`
          )
          .bind(id)
          .first();
        if (!orderRow) return jsonResponse({ error: 'הזמנה לא נמצאה' }, 404);
        const nowStr = nowFormatted();
        const priceChart = await getPriceChart(db);
        const itemsRes = await db
          .prepare(
            `SELECT
               oi.*,
               (c.name || ' ' || c.family) AS name_client,
               COALESCE(v1.hour1_price, v2.hour1_price) AS v_hour1_price,
               COALESCE(v1.hour_price, v2.hour_price) AS v_hour_price,
               COALESCE(v1.day_price, v2.day_price) AS v_day_price
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             JOIN clients c ON c.id = o.id_client
             LEFT JOIN vehicles v1 ON v1.id = oi.vehicle_id
             LEFT JOIN vehicles v2 ON oi.vehicle_id IS NULL AND oi.vehicle_num != '0000' AND LOWER(v2.num) = LOWER(oi.vehicle_num)
             WHERE oi.order_id = ?
             ORDER BY oi.id ASC`
          )
          .bind(id)
          .all();

        let calculatedTotal = 0;
        let paidItemsCount = 0;
        const enrichedItems = (itemsRes.results || []).map((it) => {
          const pricing = computeItemPricing(it, nowStr, priceChart);
          const isPaid = Boolean(Number(it.paid || 0));
          const paidAmt = Number(it.paid_amount || 0);
          if (isPaid) paidItemsCount++;
          const effectiveAmount = isPaid && paidAmt > 0 ? paidAmt : pricing.calculatedAmount;
          calculatedTotal += effectiveAmount;
          return {
            ...it,
            id: Number(it.id),
            order_id: Number(it.order_id),
            returned: Number(it.returned || 0),
            paid: isPaid ? 1 : 0,
            paid_amount: paidAmt,
            hourPrice: pricing.hourPrice,
            dayPrice: pricing.dayPrice,
            elapsedMs: pricing.elapsedMs,
            calculatedAmount: pricing.calculatedAmount,
            nameClient: it.name_client
          };
        });

        return jsonResponse({
          serverNow: nowStr,
          order: {
            ...orderRow,
            id: Number(orderRow.id),
            paid: Number(orderRow.paid || 0),
            payment_method: orderRow.payment_method || '',
            calculatedTotal,
            paidItemsCount,
            totalItemsCount: enrichedItems.length,
            nameClient: `${orderRow.client_name} ${orderRow.client_family}`.trim()
          },
          items: enrichedItems
        });
      }

      if (orderMatch && method === 'PUT') {
        const id = Number(orderMatch[1]);
        const b = await readJsonBody(request);
        const existing = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ error: 'הזמנה לא נמצאה' }, 404);
        await db
          .prepare('UPDATE orders SET paid = ?, remarks = ? WHERE id = ?')
          .bind(
            b.paid !== undefined ? Number(b.paid) || 0 : Number(existing.paid),
            b.remarks !== undefined ? String(b.remarks) : existing.remarks,
            id
          )
          .run();
        return jsonResponse({ ok: true });
      }

      if (orderMatch && method === 'DELETE') {
        const id = Number(orderMatch[1]);
        const itemsRes = await db.prepare('SELECT vehicle_id FROM order_items WHERE order_id = ?').bind(id).all();
        await db.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
        for (const it of itemsRes.results || []) {
          if (it.vehicle_id) await syncVehicleAvailability(db, it.vehicle_id);
        }
        await logAudit(db, user, 'מחיקת הזמנה', 'order', id, `הזמנה #${id} נמחקה`);
        return jsonResponse({ ok: true });
      }

      const orderItemsAddMatch = pathname.match(/^\/api\/orders\/(\d+)\/items$/);
      if (orderItemsAddMatch && method === 'POST') {
        const orderId = Number(orderItemsAddMatch[1]);
        const b = await readJsonBody(request);
        const num = String(b.num || '').trim();
        if (!num) return jsonResponse({ error: 'יש להזין מספר כלי' }, 400);
        const vRow = await db.prepare('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)').bind(num).first();
        const now = nowFormatted();
        await db
          .prepare(
            `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
             VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
          )
          .bind(
            orderId,
            vRow ? Number(vRow.id) : null,
            vRow ? vRow.num : num,
            vRow ? vRow.name : 'כלי כללי',
            vRow ? vRow.type : 'קורקינט',
            b.rentalType || 'שעתי',
            now,
            String(b.remarks || '').trim()
          )
          .run();
        await db.prepare("UPDATE orders SET closed = 0, closed_at = '' WHERE id = ?").bind(orderId).run();
        if (vRow) await syncVehicleAvailability(db, vRow.id);
        return jsonResponse({ ok: true }, 201);
      }

      const orderReturnItemsMatch = pathname.match(/^\/api\/orders\/(\d+)\/return-items$/);
      if (orderReturnItemsMatch && method === 'POST') {
        const orderId = Number(orderReturnItemsMatch[1]);
        const b = await readJsonBody(request);
        const itemIds = Array.isArray(b.itemIds) ? b.itemIds.map(Number).filter(Boolean) : [];
        if (itemIds.length === 0) return jsonResponse({ error: 'לא נבחרו כלים להחזרה' }, 400);
        const now = nowFormatted();
        for (const itemId of itemIds) {
          const item = await db.prepare('SELECT * FROM order_items WHERE id = ? AND order_id = ?').bind(itemId, orderId).first();
          if (item) {
            await db.prepare('UPDATE order_items SET returned = 1, date_end = ? WHERE id = ?').bind(now, itemId).run();
            if (item.vehicle_id) await syncVehicleAvailability(db, item.vehicle_id);
          }
        }
        const rem = await db.prepare('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0').bind(orderId).first();
        let orderClosed = false;
        if (Number(rem?.c || 0) === 0) {
          await db.prepare('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?').bind(now, orderId).run();
          orderClosed = true;
        }
        await logAudit(db, user, orderClosed ? 'החזרה וסגירת הזמנה' : 'החזרת כלי', 'order', orderId, `הזמנה #${orderId} (${itemIds.length} כלים)`);
        return jsonResponse({ ok: true, orderClosed });
      }

      const orderItemPaymentMatch = pathname.match(/^\/api\/orders\/(\d+)\/items\/(\d+)\/payment$/);
      if (orderItemPaymentMatch && method === 'PUT') {
        const orderId = Number(orderItemPaymentMatch[1]);
        const itemId = Number(orderItemPaymentMatch[2]);
        const b = await readJsonBody(request);
        const isPaid = Boolean(b.paid);
        const item = await db
          .prepare(
            `SELECT
               oi.*,
               COALESCE(v1.hour1_price, v2.hour1_price) AS v_hour1_price,
               COALESCE(v1.hour_price, v2.hour_price) AS v_hour_price,
               COALESCE(v1.day_price, v2.day_price) AS v_day_price
             FROM order_items oi
             LEFT JOIN vehicles v1 ON v1.id = oi.vehicle_id
             LEFT JOIN vehicles v2 ON oi.vehicle_id IS NULL AND oi.vehicle_num != '0000' AND LOWER(v2.num) = LOWER(oi.vehicle_num)
             WHERE oi.id = ? AND oi.order_id = ?`
          )
          .bind(itemId, orderId)
          .first();
        if (!item) return jsonResponse({ error: 'כלי לא נמצא בהזמנה' }, 404);

        let paidAmount = 0;
        if (isPaid) {
          if (b.paid_amount !== undefined && Number(b.paid_amount) >= 0) {
            paidAmount = Number(b.paid_amount);
          } else {
            const chart = await getPriceChart(db);
            paidAmount = computeItemPricing(item, nowFormatted(), chart).calculatedAmount;
          }
        }

        await db
          .prepare('UPDATE order_items SET paid = ?, paid_amount = ? WHERE id = ?')
          .bind(isPaid ? 1 : 0, paidAmount, itemId)
          .run();

        const orderPaid = await recalcOrderPaidTotal(db, orderId);
        await logAudit(db, user, isPaid ? 'סימון תשלום לכלי' : 'ביטול תשלום לכלי', 'order', orderId, `כלי ${item.vehicle_num} — ₪${paidAmount}`);
        return jsonResponse({ ok: true, paid: isPaid ? 1 : 0, paid_amount: paidAmount, orderPaid });
      }

      const orderPaymentAllMatch = pathname.match(/^\/api\/orders\/(\d+)\/payment-all$/);
      if (orderPaymentAllMatch && method === 'PUT') {
        const orderId = Number(orderPaymentAllMatch[1]);
        const b = await readJsonBody(request);
        const isPaid = Boolean(b.paid);
        const nowStr = nowFormatted();
        const priceChart = await getPriceChart(db);
        const itemsRes = await db
          .prepare(
            `SELECT
               oi.*,
               COALESCE(v1.hour1_price, v2.hour1_price) AS v_hour1_price,
               COALESCE(v1.hour_price, v2.hour_price) AS v_hour_price,
               COALESCE(v1.day_price, v2.day_price) AS v_day_price
             FROM order_items oi
             LEFT JOIN vehicles v1 ON v1.id = oi.vehicle_id
             LEFT JOIN vehicles v2 ON oi.vehicle_id IS NULL AND oi.vehicle_num != '0000' AND LOWER(v2.num) = LOWER(oi.vehicle_num)
             WHERE oi.order_id = ?`
          )
          .bind(orderId)
          .all();

        for (const it of itemsRes.results || []) {
          if (isPaid) {
            const existingAmt = Number(it.paid_amount || 0);
            const amt = Number(it.paid || 0) === 1 && existingAmt > 0
              ? existingAmt
              : computeItemPricing(it, nowStr, priceChart).calculatedAmount;
            await db.prepare('UPDATE order_items SET paid = 1, paid_amount = ? WHERE id = ?').bind(amt, Number(it.id)).run();
          } else {
            await db.prepare('UPDATE order_items SET paid = 0, paid_amount = 0 WHERE id = ?').bind(Number(it.id)).run();
          }
        }

        const orderPaid = await recalcOrderPaidTotal(db, orderId);
        await logAudit(db, user, isPaid ? 'סימון הכל כשולם' : 'ביטול תשלום להזמנה', 'order', orderId, `הזמנה #${orderId} — סה"כ שולם ₪${orderPaid}`);
        return jsonResponse({ ok: true, paid: isPaid ? 1 : 0, orderPaid });
      }

      const orderItemDeleteMatch = pathname.match(/^\/api\/orders\/(\d+)\/items\/(\d+)$/);
      if (orderItemDeleteMatch && method === 'DELETE') {
        const orderId = Number(orderItemDeleteMatch[1]);
        const itemId = Number(orderItemDeleteMatch[2]);
        const item = await db.prepare('SELECT * FROM order_items WHERE id = ? AND order_id = ?').bind(itemId, orderId).first();
        if (item) {
          await db.prepare('DELETE FROM order_items WHERE id = ?').bind(itemId).run();
          if (item.vehicle_id) await syncVehicleAvailability(db, item.vehicle_id);
          await recalcOrderPaidTotal(db, orderId);
        }
        const remTotal = await db.prepare('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ?').bind(orderId).first();
        const remOpen = await db.prepare('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0').bind(orderId).first();
        if (Number(remTotal?.c || 0) > 0 && Number(remOpen?.c || 0) === 0) {
          await db.prepare('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?').bind(nowFormatted(), orderId).run();
        }
        return jsonResponse({ ok: true });
      }

        const orderReopenMatch = pathname.match(/^\/api\/orders\/(\d+)\/reopen$/);
      if (orderReopenMatch && method === 'POST') {
        const orderId = Number(orderReopenMatch[1]);
        await db.prepare("UPDATE orders SET closed = 0, closed_at = '' WHERE id = ?").bind(orderId).run();
        await db.prepare("UPDATE order_items SET returned = 0, date_end = '' WHERE order_id = ?").bind(orderId).run();
        const itemsRes = await db.prepare('SELECT vehicle_id FROM order_items WHERE order_id = ?').bind(orderId).all();
        for (const it of itemsRes.results || []) {
          if (it.vehicle_id) await syncVehicleAvailability(db, it.vehicle_id);
        }
        await logAudit(db, user, 'פתיחה מחדש של הזמנה', 'order', orderId, `הזמנה #${orderId} נפתחה מחדש`);
        return jsonResponse({ ok: true });
      }

      const orderPayMethodMatch = pathname.match(/^\/api\/orders\/(\d+)\/payment-method$/);
      if (orderPayMethodMatch && method === 'PUT') {
        const blocked = await requireModuleEnabled(db, 'cashRegister');
        if (blocked) return blocked;
        const orderId = Number(orderPayMethodMatch[1]);
        const b = await readJsonBody(request);
        const pm = String(b.payment_method || '').trim();
        if (!VALID_PAYMENT_METHODS.has(pm)) {
          return jsonResponse({ error: 'אמצעי תשלום לא תקין' }, 400);
        }
        await db.prepare('UPDATE orders SET payment_method = ? WHERE id = ?').bind(pm, orderId).run();
        await logAudit(db, user, 'עדכון אמצעי תשלום', 'order', orderId, `הזמנה #${orderId}: ${pm || 'לא נבחר'}`);
        return jsonResponse({ ok: true, payment_method: pm });
      }

      // ---- BUSINESS BRANDING (ADMIN ONLY) ----
      if (pathname === '/api/branding' && method === 'PUT') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const b = await readJsonBody(request);
        const prev = await getSiteBranding(db);
        const nextName = b.businessName !== undefined
          ? (String(b.businessName).trim() || DEFAULT_BRANDING.businessName)
          : prev.businessName;
        const nextSub = b.businessSubtitle !== undefined
          ? String(b.businessSubtitle).trim()
          : prev.businessSubtitle;

        let nextLogo = prev.logoUrl;
        if (b.resetLogo) {
          nextLogo = DEFAULT_BRANDING.logoUrl;
        } else if (b.logoDataUrl && String(b.logoDataUrl).startsWith('data:image/')) {
          const savedPath = await saveMediaDataUrl(db, b.logoDataUrl, 'logo');
          if (savedPath) nextLogo = savedPath;
        }

        const nextBranding = {
          businessName: nextName,
          businessSubtitle: nextSub,
          logoUrl: nextLogo,
          configured: b.configured !== undefined ? Boolean(b.configured) : true
        };

        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('branding', JSON.stringify(nextBranding))
          .run();

        // Automatically update business name inside the waiver text when requested
        if (b.updateWaiverName !== false && nextName) {
          const wRow = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('signatureText').first();
          if (wRow && wRow.value) {
            let html = String(wRow.value);
            if (prev.businessName && prev.businessName !== nextName) {
              html = html.split(prev.businessName).join(nextName);
            }
            if (nextName !== 'הנגב' && nextName !== 'כלי רכב הנגב') {
              html = html.split('"השכרת הנגב"').join(`"${nextName}"`);
              html = html.split('השכרת הנגב').join(nextName);
              html = html.split('חברת הנגב').join(nextName);
            }
            if (html !== wRow.value) {
              await db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind('signatureText', html).run();
            }
          }
        }

        await logAudit(db, user, 'עדכון פרטי עסק ומיתוג', 'settings', 'branding', `שם עסק: ${nextName}`);
        return jsonResponse({ ok: true, branding: nextBranding });
      }

      // ---- MODULES & THEME CONFIGURATION ----
      if (pathname === '/api/modules' && method === 'GET') {
        const cfg = await getModuleConfig(db);
        return jsonResponse(cfg);
      }

      if (pathname === '/api/modules' && method === 'PUT') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const b = await readJsonBody(request);
        const incoming = b.enabledModules || b;
        const nextModules = { ...DEFAULT_MODULES };
        for (const k of Object.keys(DEFAULT_MODULES)) {
          nextModules[k] = Boolean(incoming && incoming[k]);
        }
        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('enabledModules', JSON.stringify(nextModules))
          .run();
        const activeNames = Object.entries(nextModules).filter(([, v]) => v).map(([k]) => k).join(', ') || 'ללא';
        await logAudit(db, user, 'עדכון מסכים פעילים', 'settings', 'modules', `מסכים פעילים: ${activeNames}`);
        const cfg = await getModuleConfig(db);
        return jsonResponse({ ok: true, ...cfg });
      }

      if (pathname === '/api/theme' && method === 'PUT') {
        const blocked = await requireModuleEnabled(db, 'themes');
        if (blocked) return blocked;
        const b = await readJsonBody(request);
        const theme = String(b.theme || 'default').trim();
        if (!VALID_THEMES.has(theme)) return jsonResponse({ error: 'ערכת נושא לא חוקית' }, 400);
        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('siteTheme', theme)
          .run();
        await logAudit(db, user, 'שינוי ערכת נושא', 'settings', 'theme', `ערכת נושא: ${theme}`);
        return jsonResponse({ ok: true, siteTheme: theme });
      }

      // ---- MODULE 1: REVENUE REPORT (DAILY / WEEKLY / MONTHLY / ALL) ----
      if (pathname === '/api/reports/revenue' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'revenue');
        if (blocked) return blocked;
        const range = String(url.searchParams.get('range') || 'week');
        const nowStr = nowFormatted();
        const todayDate = nowStr.slice(0, 10);
        let fromDate = String(url.searchParams.get('from') || '').trim();
        let toDate = String(url.searchParams.get('to') || '').trim();

        const shiftDays = (days) => nowFormatted(-days * 1440).slice(0, 10);
        if (!fromDate) {
          if (range === 'day') fromDate = todayDate;
          else if (range === 'week') fromDate = shiftDays(6);
          else if (range === 'month') fromDate = shiftDays(29);
          else fromDate = '2000-01-01';
        }
        if (!toDate) toDate = todayDate;

        const ordersRes = await db
          .prepare(
            `SELECT o.*, c.name AS client_name, c.family AS client_family, c.phone AS client_phone
             FROM orders o
             JOIN clients c ON c.id = o.id_client
             WHERE substr(o.date, 1, 10) >= ? AND substr(o.date, 1, 10) <= ?
             ORDER BY o.id DESC`
          )
          .bind(fromDate, toDate)
          .all();

        const formatted = await formatOrdersList(db, ordersRes.results || []);
        const byType = new Map();
        const byDay = new Map();
        let totalCalculated = 0;
        let totalPaid = 0;
        let openCount = 0;
        let closedCount = 0;
        let totalVehicles = 0;

        for (const o of formatted) {
          totalCalculated += Number(o.calculatedTotal || 0);
          totalPaid += Number(o.paid || 0);
          if (o.closed) closedCount++;
          else openCount++;
          totalVehicles += Number(o.count || 0);

          const dayKey = String(o.date || '').slice(0, 10) || todayDate;
          if (!byDay.has(dayKey)) {
            byDay.set(dayKey, { date: dayKey, orders: 0, vehicles: 0, paid: 0, calculated: 0 });
          }
          const dEntry = byDay.get(dayKey);
          dEntry.orders++;
          dEntry.vehicles += Number(o.count || 0);
          dEntry.paid += Number(o.paid || 0);
          dEntry.calculated += Number(o.calculatedTotal || 0);

          for (const it of o.itemsPricing || []) {
            const cls = classifyVehiclePricing(it.vehicle_type, it.vehicle_name, it.hourPrice, it.dayPrice);
            const labelMap = {
              scooter: 'קורקינט',
              ebike: 'אופניים חשמליים',
              gear: 'אופני הילוכים',
              mia: 'מיה פור',
              custom: it.vehicle_type || 'אחר'
            };
            const label = labelMap[cls.kind] || 'אחר';
            if (!byType.has(label)) byType.set(label, { label, count: 0, paid: 0, estimated: 0 });
            const tEntry = byType.get(label);
            tEntry.count++;
            const itemPaid = it.paid ? Number(it.paid_amount || 0) : 0;
            const itemEst = itemPaid > 0 ? itemPaid : computeItemPricing(it, nowStr, await getPriceChart(db)).calculatedAmount;
            tEntry.paid += itemPaid;
            tEntry.estimated += itemEst;
          }
        }

        const totalUnpaid = Math.max(0, Math.round(totalCalculated - totalPaid));
        const daily = Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date));
        const breakdown = Array.from(byType.values()).sort((a, b) => b.estimated - a.estimated);

        return jsonResponse({
          range,
          fromDate,
          toDate,
          summary: {
            totalOrders: formatted.length,
            openOrders: openCount,
            closedOrders: closedCount,
            totalVehicles,
            totalPaid: Math.round(totalPaid),
            totalCalculated: Math.round(totalCalculated),
            totalUnpaid,
            avgPerOrder: formatted.length ? Math.round(totalCalculated / formatted.length) : 0
          },
          daily,
          breakdown,
          orders: formatted.slice(0, 150).map((o) => ({
            id: o.id,
            date: o.date,
            nameClient: o.nameClient,
            count: o.count,
            vehicleTypesAndCounts: o.vehicleTypesAndCounts,
            paid: o.paid,
            calculatedTotal: o.calculatedTotal,
            closed: o.closed,
            payment_method: o.payment_method || ''
          }))
        });
      }

      // ---- MODULE 3: MAINTENANCE / REPAIR TICKETS ----
      if (pathname === '/api/maintenance' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'maintenance');
        if (blocked) return blocked;
        const rows = await db.prepare('SELECT * FROM maintenance_tickets ORDER BY CASE WHEN status = \'פתוח\' THEN 0 ELSE 1 END, id DESC').all();
        return jsonResponse(rows.results || []);
      }

      if (pathname === '/api/maintenance' && method === 'POST') {
        const blocked = await requireModuleEnabled(db, 'maintenance');
        if (blocked) return blocked;
        const b = await readJsonBody(request);
        const vehicleNum = String(b.vehicle_num || '').trim();
        const issue = String(b.issue || '').trim();
        if (!vehicleNum) return jsonResponse({ error: 'יש להזין מספר כלי' }, 400);
        if (!issue) return jsonResponse({ error: 'יש לתאר את התקלה' }, 400);
        const vRow = await db.prepare('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)').bind(vehicleNum).first();
        const cost = Number(b.cost || 0) || 0;
        const remarks = String(b.remarks || '').trim();
        const now = nowFormatted();
        const ins = await db
          .prepare(
            `INSERT INTO maintenance_tickets (vehicle_id, vehicle_num, vehicle_name, vehicle_type, issue, cost, status, remarks, created_by, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'פתוח', ?, ?, ?)`
          )
          .bind(
            vRow ? Number(vRow.id) : null,
            vRow ? vRow.num : vehicleNum,
            vRow ? vRow.name : '',
            vRow ? vRow.type : '',
            issue,
            cost,
            remarks,
            user.display_name || user.username,
            now
          )
          .run();
        if (vRow && b.setInactive !== false) {
          await db.prepare("UPDATE vehicles SET status = 'לא פעיל' WHERE id = ?").bind(Number(vRow.id)).run();
        }
        const id = Number(ins.meta.last_row_id);
        await logAudit(db, user, 'פתיחת קריאת תקלה', 'maintenance', id, `כלי ${vehicleNum}: ${issue}`);
        const created = await db.prepare('SELECT * FROM maintenance_tickets WHERE id = ?').bind(id).first();
        return jsonResponse(created, 201);
      }

      const maintMatch = pathname.match(/^\/api\/maintenance\/(\d+)$/);
      if (maintMatch && method === 'PUT') {
        const blocked = await requireModuleEnabled(db, 'maintenance');
        if (blocked) return blocked;
        const id = Number(maintMatch[1]);
        const existing = await db.prepare('SELECT * FROM maintenance_tickets WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ error: 'קריאת תחזוקה לא נמצאה' }, 404);
        const b = await readJsonBody(request);
        const nextStatus = b.status !== undefined ? String(b.status) : existing.status;
        const nextCost = b.cost !== undefined ? Number(b.cost) || 0 : Number(existing.cost || 0);
        const nextIssue = b.issue !== undefined ? String(b.issue).trim() : existing.issue;
        const nextRemarks = b.remarks !== undefined ? String(b.remarks).trim() : existing.remarks;
        const resolvedAt = nextStatus === 'תוקן' ? (existing.resolved_at || nowFormatted()) : '';
        await db
          .prepare('UPDATE maintenance_tickets SET issue = ?, cost = ?, status = ?, remarks = ?, resolved_at = ? WHERE id = ?')
          .bind(nextIssue, nextCost, nextStatus, nextRemarks, resolvedAt, id)
          .run();
        if (existing.vehicle_id && nextStatus === 'תוקן' && b.reactivateVehicle !== false) {
          await db.prepare("UPDATE vehicles SET status = 'פעיל' WHERE id = ?").bind(Number(existing.vehicle_id)).run();
        }
        await logAudit(db, user, 'עדכון תקלה', 'maintenance', id, `כלי ${existing.vehicle_num} — ${nextStatus} (₪${nextCost})`);
        const updated = await db.prepare('SELECT * FROM maintenance_tickets WHERE id = ?').bind(id).first();
        return jsonResponse(updated);
      }

      if (maintMatch && method === 'DELETE') {
        const blocked = await requireModuleEnabled(db, 'maintenance');
        if (blocked) return blocked;
        const id = Number(maintMatch[1]);
        await db.prepare('DELETE FROM maintenance_tickets WHERE id = ?').bind(id).run();
        await logAudit(db, user, 'מחיקת קריאת תקלה', 'maintenance', id, `קריאה #${id} נמחקה`);
        return jsonResponse({ ok: true });
      }

      // ---- MODULE 4: OVERDUE RENTALS & WHATSAPP REMINDERS ----
      if (pathname === '/api/overdue' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'overdue');
        if (blocked) return blocked;
        const cfg = await getModuleConfig(db);
        const hoursParam = Number(url.searchParams.get('hours'));
        const thresholdHours = Number.isFinite(hoursParam) && hoursParam > 0 ? hoursParam : cfg.overdueThresholdHours;
        const thresholdMs = thresholdHours * 3600 * 1000;
        const nowStr = nowFormatted();
        const nowMs = parseLocalMs(nowStr);
        const priceChart = await getPriceChart(db);

        const rows = await db
          .prepare(
            `SELECT oi.*, o.date AS order_date, o.remarks AS order_remarks,
                    c.name AS client_name, c.family AS client_family, c.phone AS client_phone, c.tz AS client_tz,
                    COALESCE(v1.hour_price, v2.hour_price) AS v_hour_price,
                    COALESCE(v1.day_price, v2.day_price) AS v_day_price
             FROM order_items oi
             JOIN orders o ON o.id = oi.order_id
             JOIN clients c ON c.id = o.id_client
             LEFT JOIN vehicles v1 ON v1.id = oi.vehicle_id
             LEFT JOIN vehicles v2 ON oi.vehicle_id IS NULL AND oi.vehicle_num != '0000' AND LOWER(v2.num) = LOWER(oi.vehicle_num)
             WHERE o.closed = 0 AND oi.returned = 0
             ORDER BY oi.date_start ASC`
          )
          .all();

        const overdueItems = [];
        for (const it of rows.results || []) {
          const startMs = parseLocalMs(it.date_start);
          const elapsedMs = startMs > 0 && nowMs > startMs ? nowMs - startMs : 0;
          if (elapsedMs >= thresholdMs) {
            const pricing = computeItemPricing(it, nowStr, priceChart);
            overdueItems.push({
              itemId: Number(it.id),
              orderId: Number(it.order_id),
              vehicleNum: it.vehicle_num,
              vehicleName: it.vehicle_name,
              vehicleType: it.vehicle_type,
              clientName: `${it.client_name || ''} ${it.client_family || ''}`.trim(),
              clientPhone: it.client_phone || '',
              clientTz: it.client_tz || '',
              dateStart: it.date_start,
              elapsedMs,
              elapsedHours: Number((elapsedMs / 3600000).toFixed(1)),
              calculatedAmount: pricing.calculatedAmount
            });
          }
        }
        return jsonResponse({ thresholdHours, serverNow: nowStr, items: overdueItems });
      }

      if (pathname === '/api/overdue/settings' && method === 'PUT') {
        const blocked = await requireModuleEnabled(db, 'overdue');
        if (blocked) return blocked;
        const b = await readJsonBody(request);
        const hrs = Math.max(0.5, Math.min(72, Number(b.hours) || 3));
        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('overdueThresholdHours', String(hrs))
          .run();
        return jsonResponse({ ok: true, overdueThresholdHours: hrs });
      }

      // ---- MODULE 5: CLIENT WATCHLIST / BLOCKED LIST ----
      if (pathname === '/api/watchlist' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'watchlist');
        if (blocked) return blocked;
        const rows = await db.prepare('SELECT * FROM client_watchlist ORDER BY id DESC').all();
        return jsonResponse(rows.results || []);
      }

      if (pathname === '/api/watchlist/check' && method === 'GET') {
        const cfg = await getModuleConfig(db);
        if (!cfg.enabledModules.watchlist) return jsonResponse({ flagged: false });
        const tz = String(url.searchParams.get('tz') || '').replace(/[\s-]/g, '').trim();
        if (!tz) return jsonResponse({ flagged: false });
        const entry = await db.prepare('SELECT * FROM client_watchlist WHERE tz = ? ORDER BY id DESC LIMIT 1').bind(tz).first();
        return jsonResponse({ flagged: Boolean(entry), entry: entry || null });
      }

      if (pathname === '/api/watchlist' && method === 'POST') {
        const blocked = await requireModuleEnabled(db, 'watchlist');
        if (blocked) return blocked;
        const b = await readJsonBody(request);
        const tz = String(b.tz || '').replace(/[\s-]/g, '').trim();
        const reason = String(b.reason || '').trim();
        const severity = b.severity === 'חסום' ? 'חסום' : 'אזהרה';
        if (!tz && !String(b.client_name || '').trim()) {
          return jsonResponse({ error: 'יש להזין תעודת זהות או שם לקוח' }, 400);
        }
        if (!reason) return jsonResponse({ error: 'יש לציין סיבת אזהרה / חסימה' }, 400);
        const cRow = tz ? await db.prepare('SELECT * FROM clients WHERE tz = ?').bind(tz).first() : null;
        const clientName = String(b.client_name || (cRow ? `${cRow.name} ${cRow.family}`.trim() : '')).trim();
        const phone = String(b.phone || cRow?.phone || '').trim();
        const ins = await db
          .prepare(
            `INSERT INTO client_watchlist (client_id, tz, client_name, phone, reason, severity, created_by, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(cRow ? Number(cRow.id) : null, tz, clientName, phone, reason, severity, user.display_name || user.username, nowFormatted())
          .run();
        const id = Number(ins.meta.last_row_id);
        await logAudit(db, user, `הוספה לרשימת ${severity}`, 'watchlist', id, `${clientName} (${tz}): ${reason}`);
        const created = await db.prepare('SELECT * FROM client_watchlist WHERE id = ?').bind(id).first();
        return jsonResponse(created, 201);
      }

      const watchMatch = pathname.match(/^\/api\/watchlist\/(\d+)$/);
      if (watchMatch && method === 'DELETE') {
        const blocked = await requireModuleEnabled(db, 'watchlist');
        if (blocked) return blocked;
        const id = Number(watchMatch[1]);
        await db.prepare('DELETE FROM client_watchlist WHERE id = ?').bind(id).run();
        await logAudit(db, user, 'הסרה מרשימת אזהרה', 'watchlist', id, `רשומה #${id} הוסרה`);
        return jsonResponse({ ok: true });
      }

      // ---- MODULE 6: STAFF AUDIT LOGS ----
      if (pathname === '/api/audit-logs' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'auditLog');
        if (blocked) return blocked;
        const limit = Math.max(10, Math.min(500, Number(url.searchParams.get('limit')) || 200));
        const rows = await db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?').bind(limit).all();
        return jsonResponse(rows.results || []);
      }

      // ---- MODULE 7: CASH REGISTER / SHIFT SUMMARY BY PAYMENT METHOD ----
      if (pathname === '/api/cash-register' && method === 'GET') {
        const blocked = await requireModuleEnabled(db, 'cashRegister');
        if (blocked) return blocked;
        const range = String(url.searchParams.get('range') || 'day');
        const todayDate = nowFormatted().slice(0, 10);
        const shiftDays = (days) => nowFormatted(-days * 1440).slice(0, 10);
        let fromDate = String(url.searchParams.get('from') || '').trim();
        let toDate = String(url.searchParams.get('to') || '').trim();
        if (!fromDate) {
          if (range === 'week') fromDate = shiftDays(6);
          else if (range === 'month') fromDate = shiftDays(29);
          else fromDate = todayDate;
        }
        if (!toDate) toDate = todayDate;

        const ordersRes = await db
          .prepare(
            `SELECT o.*, c.name AS client_name, c.family AS client_family
             FROM orders o
             JOIN clients c ON c.id = o.id_client
             WHERE substr(o.date, 1, 10) >= ? AND substr(o.date, 1, 10) <= ?
             ORDER BY o.id DESC`
          )
          .bind(fromDate, toDate)
          .all();

        const formatted = await formatOrdersList(db, ordersRes.results || []);
        const methods = ['מזומן', 'אשראי', 'ביט', 'פייבוקס', 'העברה בנקאית', 'לא צוין'];
        const totals = Object.fromEntries(methods.map((m) => [m, { method: m, count: 0, amount: 0 }]));
        let grandPaid = 0;
        let grandUnpaid = 0;

        for (const o of formatted) {
          const paidAmt = Number(o.paid || 0);
          const calcAmt = Number(o.calculatedTotal || 0);
          grandPaid += paidAmt;
          grandUnpaid += Math.max(0, calcAmt - paidAmt);
          const m = o.payment_method && totals[o.payment_method] ? o.payment_method : 'לא צוין';
          if (paidAmt > 0 || o.payment_method) {
            totals[m].count++;
            totals[m].amount += paidAmt;
          }
        }

        return jsonResponse({
          range,
          fromDate,
          toDate,
          grandPaid: Math.round(grandPaid),
          grandUnpaid: Math.round(grandUnpaid),
          byMethod: Object.values(totals).map((t) => ({ ...t, amount: Math.round(t.amount) })),
          orders: formatted.map((o) => ({
            id: o.id,
            date: o.date,
            nameClient: o.nameClient,
            vehicleTypesAndCounts: o.vehicleTypesAndCounts,
            paid: Math.round(Number(o.paid || 0)),
            calculatedTotal: Math.round(Number(o.calculatedTotal || 0)),
            payment_method: o.payment_method || '',
            closed: o.closed
          }))
        });
      }

      // ---- PRICE CHART ----
      if (pathname === '/api/price-chart' && method === 'GET') {
        const chart = await getPriceChart(db);
        return jsonResponse(chart);
      }

      if (pathname === '/api/price-chart' && method === 'PUT') {
        const b = await readJsonBody(request);
        if (b.reset) {
          await db.prepare('DELETE FROM settings WHERE key = ?').bind('priceChart').run();
          return jsonResponse({ ok: true, chart: DEFAULT_PRICE_CHART });
        }
        if (!Array.isArray(b.rows) || b.rows.length === 0) {
          return jsonResponse({ error: 'המחירון חייב להכיל לפחות שורה אחת' }, 400);
        }
        const sanitized = {
          categories: Array.isArray(b.categories) && b.categories.length === 4
            ? b.categories.map((c, idx) => ({
                key: DEFAULT_PRICE_CHART.categories[idx].key,
                name: String(c.name || DEFAULT_PRICE_CHART.categories[idx].name).trim(),
                hourPrice: Number(c.hourPrice) || DEFAULT_PRICE_CHART.categories[idx].hourPrice,
                dayPrice: Number(c.dayPrice) || DEFAULT_PRICE_CHART.categories[idx].dayPrice
              }))
            : DEFAULT_PRICE_CHART.categories,
          rows: b.rows.map((r) => ({
            label: String(r.label || '').trim(),
            maxMinutes: Math.max(1, Number(r.maxMinutes) || 60),
            gear: String(r.gear ?? '').trim(),
            ebike: String(r.ebike ?? '').trim(),
            mia: String(r.mia ?? '').trim(),
            scooter: String(r.scooter ?? '').trim()
          }))
        };
        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('priceChart', JSON.stringify(sanitized))
          .run();

        if (b.syncVehicles) {
          const catByKey = Object.fromEntries(sanitized.categories.map((c) => [c.key, c]));
          await db.batch([
            db.prepare("UPDATE vehicles SET hour_price = ?, day_price = ? WHERE LOWER(type) LIKE '%הילוכ%'").bind(catByKey.gear.hourPrice, catByKey.gear.dayPrice),
            db.prepare("UPDATE vehicles SET hour_price = ?, day_price = ? WHERE type = 'אופנים' OR LOWER(type) LIKE '%חשמל%'").bind(catByKey.ebike.hourPrice, catByKey.ebike.dayPrice),
            db.prepare("UPDATE vehicles SET hour_price = ?, day_price = ? WHERE LOWER(type || ' ' || name) LIKE '%מיה%' OR LOWER(type || ' ' || name) LIKE '%mia%'").bind(catByKey.mia.hourPrice, catByKey.mia.dayPrice),
            db.prepare("UPDATE vehicles SET hour_price = ?, day_price = ? WHERE LOWER(type) LIKE '%קורקינט%' OR LOWER(type) LIKE '%קורינט%'").bind(catByKey.scooter.hourPrice, catByKey.scooter.dayPrice)
          ]);
        }
        return jsonResponse({ ok: true, chart: sanitized });
      }

      // ---- WAIVER TEXT ----
      if (pathname === '/api/signature-text' && method === 'GET') {
        const row = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('signatureText').first();
        return jsonResponse({ html: row ? row.value : '' });
      }

      if (pathname === '/api/signature-text' && method === 'PUT') {
        const b = await readJsonBody(request);
        await db
          .prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
          .bind('signatureText', String(b.html || ''))
          .run();
        return jsonResponse({ ok: true });
      }

      // ---- CONNECTED DEVICES & WORKER JOIN CODE (ADMIN ONLY) ----
      if (pathname === '/api/devices' && method === 'GET') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const currentToken = parseCookies(request).hanegev_session || '';
        const rows = await db
          .prepare(
            `SELECT cd.*, u.is_admin AS user_is_admin, u.approval_status
             FROM connected_devices cd
             LEFT JOIN users u ON u.id = cd.user_id
             INNER JOIN sessions s ON s.token = cd.session_token
             ORDER BY cd.last_seen DESC, cd.id DESC`
          )
          .all();
        return jsonResponse(
          (rows.results || []).map((r) => ({
            id: Number(r.id),
            user_id: Number(r.user_id),
            username: r.username || '',
            display_name: r.display_name || '',
            email: r.email || '',
            device_label: r.device_label || 'מכשיר',
            ip_address: r.ip_address || '',
            location: r.location || '',
            auth_method: r.auth_method || 'google',
            connected_at: r.connected_at || '',
            last_seen: r.last_seen || '',
            is_admin: Boolean(Number(r.user_is_admin)),
            approval_status: r.approval_status || 'approved',
            is_current: r.session_token === currentToken
          }))
        );
      }

      const deviceMatch = pathname.match(/^\/api\/devices\/(\d+)$/);
      if (deviceMatch && method === 'DELETE') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const devId = Number(deviceMatch[1]);
        const dev = await db.prepare('SELECT * FROM connected_devices WHERE id = ?').bind(devId).first();
        if (!dev) return jsonResponse({ error: 'מכשיר לא נמצא' }, 404);
        await db.batch([
          db.prepare('DELETE FROM sessions WHERE token = ?').bind(dev.session_token),
          db.prepare('DELETE FROM connected_devices WHERE id = ?').bind(devId)
        ]);
        await logAudit(db, user, 'ניתוק מכשיר מרחוק', 'device', devId, `${dev.display_name} (${dev.device_label})`);
        return jsonResponse({ ok: true });
      }

      if (pathname === '/api/auth/join-code' && method === 'GET') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const code = await getWorkerJoinCode(db);
        return jsonResponse({ code });
      }

      if (pathname === '/api/auth/join-code' && method === 'PUT') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const b = await readJsonBody(request);
        const code = String(b.code || '').trim();
        await db
          .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('workerJoinCode', ?)")
          .bind(code)
          .run();
        await logAudit(db, user, 'עדכון סיסמת הצטרפות לעובדים', 'settings', 'joinCode', code ? 'עודכנה סיסמת הצטרפות' : 'סיסמת הצטרפות כובתה (אישור מנהל בלבד)');
        return jsonResponse({ ok: true, code });
      }

      // ---- USERS MANAGEMENT ----
      if (pathname === '/api/users' && method === 'GET') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const rows = await db
          .prepare('SELECT id, display_name, username, email, avatar_url, approval_status, logo, is_admin, active, all_pages, allowed_pages FROM users ORDER BY CASE WHEN approval_status LIKE \'pending%\' THEN 0 ELSE 1 END, id ASC')
          .all();
        return jsonResponse(
          (rows.results || []).map((r) => ({
            id: Number(r.id),
            display_name: r.display_name,
            username: r.username,
            email: r.email || '',
            avatar_url: r.avatar_url || '',
            approval_status: r.approval_status || 'approved',
            logo: r.logo,
            is_admin: Boolean(Number(r.is_admin)),
            active: Boolean(Number(r.active)),
            all_pages: Boolean(Number(r.all_pages)),
            allowed_pages: JSON.parse(r.allowed_pages || '[]')
          }))
        );
      }

      const userApproveMatch = pathname.match(/^\/api\/users\/(\d+)\/approve$/);
      if (userApproveMatch && method === 'POST') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const id = Number(userApproveMatch[1]);
        const target = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
        if (!target) return jsonResponse({ error: 'משתמש לא נמצא' }, 404);
        await db
          .prepare("UPDATE users SET active = 1, approval_status = 'approved' WHERE id = ?")
          .bind(id)
          .run();
        await logAudit(db, user, 'אישור עובד חדש', 'user', id, `${target.display_name} (${target.email || target.username})`);
        return jsonResponse({ ok: true });
      }

      if (pathname === '/api/users' && method === 'POST') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const b = await readJsonBody(request);
        const displayName = String(b.display_name || '').trim();
        const username = String(b.username || '').trim();
        const password = String(b.password || '');
        if (!displayName || !username || !password) {
          return jsonResponse({ error: 'יש למלא שם תצוגה, שם משתמש וסיסמה' }, 400);
        }
        try {
          const pwHash = await hashPassword(password);
          const ins = await db
            .prepare(
              `INSERT INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
              displayName,
              username,
              pwHash,
              String(b.logo || 'logo_anegev.png'),
              b.is_admin ? 1 : 0,
              b.active === false ? 0 : 1,
              b.all_pages === false ? 0 : 1,
              JSON.stringify(Array.isArray(b.allowed_pages) ? b.allowed_pages : [])
            )
            .run();
          return jsonResponse({ ok: true, id: Number(ins.meta.last_row_id) }, 201);
        } catch (err) {
          if (String(err.message).includes('UNIQUE')) {
            return jsonResponse({ error: 'שם המשתמש כבר קיים במערכת' }, 409);
          }
          throw err;
        }
      }

      const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
      if (userMatch && method === 'PUT') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const id = Number(userMatch[1]);
        const existing = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
        if (!existing) return jsonResponse({ error: 'משתמש לא נמצא' }, 404);
        const b = await readJsonBody(request);
        const newHash = b.password ? await hashPassword(b.password) : existing.password_hash;
        try {
          await db
            .prepare(
              `UPDATE users
               SET display_name = ?, username = ?, password_hash = ?, logo = ?,
                   is_admin = ?, active = ?, all_pages = ?, allowed_pages = ?
               WHERE id = ?`
            )
            .bind(
              String(b.display_name || existing.display_name).trim(),
              String(b.username || existing.username).trim(),
              newHash,
              String(b.logo || existing.logo),
              b.is_admin !== undefined ? (b.is_admin ? 1 : 0) : Number(existing.is_admin),
              b.active !== undefined ? (b.active ? 1 : 0) : Number(existing.active),
              b.all_pages !== undefined ? (b.all_pages ? 1 : 0) : Number(existing.all_pages),
              JSON.stringify(Array.isArray(b.allowed_pages) ? b.allowed_pages : JSON.parse(existing.allowed_pages || '[]')),
              id
            )
            .run();
          return jsonResponse({ ok: true });
        } catch (err) {
          if (String(err.message).includes('UNIQUE')) {
            return jsonResponse({ error: 'שם המשתמש כבר קיים במערכת' }, 409);
          }
          throw err;
        }
      }

      if (userMatch && method === 'DELETE') {
        if (!user.is_admin) return jsonResponse({ error: 'אין הרשאת מנהל' }, 403);
        const id = Number(userMatch[1]);
        if (id === user.id) return jsonResponse({ error: 'לא ניתן למחוק את המשתמש המחובר כעת' }, 400);
        await db.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: 'API endpoint not found' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ level: 'error', path: pathname, method, message: String(err?.message || err) }));
      return jsonResponse({ error: 'שגיאת שרת פנימית' }, 500);
    }
  }
};

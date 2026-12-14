'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DATABASE_URL =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  '';

const IS_POSTGRES = Boolean(DATABASE_URL);
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const SQLITE_PATH = path.join(DATA_DIR, 'vehicles_v2.db');

let pgPool = null;
let sqliteDb = null;
let initPromise = null;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function nowFormatted(offsetMinutes = 0) {
  const d = new Date(Date.now() + offsetMinutes * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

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

function toPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function getPool() {
  if (!pgPool) {
    const { Pool } = require('pg');
    const isLocalPg = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
    pgPool = new Pool({
      connectionString: DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      ssl: isLocalPg ? false : { rejectUnauthorized: false }
    });
  }
  return pgPool;
}

function getSqlite() {
  if (!sqliteDb) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const { DatabaseSync } = require('node:sqlite');
    sqliteDb = new DatabaseSync(SQLITE_PATH);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

async function queryAll(sql, params = []) {
  if (IS_POSTGRES) {
    const res = await getPool().query(toPgSql(sql), params);
    return res.rows;
  }
  return getSqlite().prepare(sql).all(...params);
}

async function queryOne(sql, params = []) {
  const rows = await queryAll(sql, params);
  return rows[0] || null;
}

async function execute(sql, params = []) {
  if (IS_POSTGRES) {
    const res = await getPool().query(toPgSql(sql), params);
    return { rowCount: res.rowCount };
  }
  const info = getSqlite().prepare(sql).run(...params);
  return { rowCount: info.changes, lastInsertRowid: Number(info.lastInsertRowid) };
}

async function insertReturningId(sql, params = []) {
  if (IS_POSTGRES) {
    const res = await getPool().query(toPgSql(sql) + ' RETURNING id', params);
    return Number(res.rows[0].id);
  }
  const info = getSqlite().prepare(sql).run(...params);
  return Number(info.lastInsertRowid);
}

async function initSchema() {
  if (IS_POSTGRES) {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        display_name TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        logo TEXT NOT NULL DEFAULT 'logo_anegev.png',
        is_admin INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        all_pages INTEGER NOT NULL DEFAULT 1,
        allowed_pages TEXT NOT NULL DEFAULT '[]',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS vehicle_types (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS vehicles (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        num TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT 'הנגב',
        type TEXT NOT NULL DEFAULT '',
        available INTEGER NOT NULL DEFAULT 1,
        limited INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'פעיל',
        hour1_price DOUBLE PRECISION DEFAULT NULL,
        hour_price DOUBLE PRECISION DEFAULT NULL,
        day_price DOUBLE PRECISION DEFAULT NULL,
        remarks TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS clients (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        family TEXT NOT NULL DEFAULT '',
        tz TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        signed INTEGER NOT NULL DEFAULT 0,
        signature_file TEXT NOT NULL DEFAULT '',
        id_photo_file TEXT NOT NULL DEFAULT '',
        signed_at TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS orders (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        id_client BIGINT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
        sum DOUBLE PRECISION NOT NULL DEFAULT 0,
        paid DOUBLE PRECISION NOT NULL DEFAULT 0,
        remarks TEXT NOT NULL DEFAULT '',
        date TEXT NOT NULL DEFAULT '',
        closed INTEGER NOT NULL DEFAULT 0,
        closed_at TEXT NOT NULL DEFAULT '',
        order_type TEXT NOT NULL DEFAULT 'שעתי',
        signature_file TEXT NOT NULL DEFAULT '',
        id_photo_file TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        vehicle_id BIGINT REFERENCES vehicles(id) ON DELETE SET NULL,
        vehicle_num TEXT NOT NULL,
        vehicle_name TEXT NOT NULL DEFAULT '',
        vehicle_type TEXT NOT NULL DEFAULT '',
        rental_type TEXT NOT NULL DEFAULT 'שעתי',
        date_start TEXT NOT NULL DEFAULT '',
        date_end TEXT NOT NULL DEFAULT '',
        returned INTEGER NOT NULL DEFAULT 0,
        remarks TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_vehicles_status_avail ON vehicles(status, available);
      CREATE INDEX IF NOT EXISTS idx_clients_tz ON clients(tz);
      CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(id_client);
      CREATE INDEX IF NOT EXISTS idx_orders_closed_id ON orders(closed, id DESC);
      CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_order_items_vehicle_open ON order_items(vehicle_id, returned);

      ALTER TABLE users ENABLE ROW LEVEL SECURITY;
      ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
      ALTER TABLE vehicle_types ENABLE ROW LEVEL SECURITY;
      ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
      ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
      ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
      ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
      ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
      ALTER TABLE media_files ENABLE ROW LEVEL SECURITY;
    `);
  } else {
    getSqlite().exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        display_name TEXT NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        logo TEXT NOT NULL DEFAULT 'logo_anegev.png',
        is_admin INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        all_pages INTEGER NOT NULL DEFAULT 1,
        allowed_pages TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS vehicle_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        num TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL DEFAULT 'הנגב',
        type TEXT NOT NULL DEFAULT '',
        available INTEGER NOT NULL DEFAULT 1,
        limited INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'פעיל',
        hour1_price REAL DEFAULT NULL,
        hour_price REAL DEFAULT NULL,
        day_price REAL DEFAULT NULL,
        remarks TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL DEFAULT '',
        family TEXT NOT NULL DEFAULT '',
        tz TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        signed INTEGER NOT NULL DEFAULT 0,
        signature_file TEXT NOT NULL DEFAULT '',
        id_photo_file TEXT NOT NULL DEFAULT '',
        signed_at TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        id_client INTEGER NOT NULL,
        sum REAL NOT NULL DEFAULT 0,
        paid REAL NOT NULL DEFAULT 0,
        remarks TEXT NOT NULL DEFAULT '',
        date TEXT NOT NULL DEFAULT '',
        closed INTEGER NOT NULL DEFAULT 0,
        closed_at TEXT NOT NULL DEFAULT '',
        order_type TEXT NOT NULL DEFAULT 'שעתי',
        signature_file TEXT NOT NULL DEFAULT '',
        id_photo_file TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (id_client) REFERENCES clients(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        vehicle_id INTEGER,
        vehicle_num TEXT NOT NULL,
        vehicle_name TEXT NOT NULL DEFAULT '',
        vehicle_type TEXT NOT NULL DEFAULT '',
        rental_type TEXT NOT NULL DEFAULT 'שעתי',
        date_start TEXT NOT NULL DEFAULT '',
        date_end TEXT NOT NULL DEFAULT '',
        returned INTEGER NOT NULL DEFAULT 0,
        remarks TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_vehicles_status_avail ON vehicles(status, available);
      CREATE INDEX IF NOT EXISTS idx_clients_tz ON clients(tz);
      CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(id_client);
      CREATE INDEX IF NOT EXISTS idx_orders_closed_id ON orders(closed, id DESC);
      CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_order_items_vehicle_open ON order_items(vehicle_id, returned);
    `);
  }
}

async function seedIfEmpty() {
  const userRow = await queryOne('SELECT COUNT(*) AS c FROM users');
  if (Number(userRow.c) === 0) {
    await execute(
      `INSERT INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['מנהל הנגב', 'admin', hashPassword('1234'), 'logo_anegev.png', 1, 1, 1, '[]']
    );
    await execute(
      `INSERT INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'נציג השכרה',
        'worker',
        hashPassword('1234'),
        'logo_anegev.png',
        0,
        1,
        0,
        JSON.stringify(['vehicles', 'orders', 'lastOrdersLog', 'signatureForm'])
      ]
    );
  }

  const waiverRow = await queryOne('SELECT value FROM settings WHERE key = ?', ['signatureText']);
  if (!waiverRow) {
    await execute('INSERT INTO settings (key, value) VALUES (?, ?)', ['signatureText', DEFAULT_WAIVER_HTML]);
  }

  const typesRow = await queryOne('SELECT COUNT(*) AS c FROM vehicle_types');
  if (Number(typesRow.c) === 0) {
    for (const t of ['קורקינט', 'אופנים', 'אופני הילוכים', 'קורקינט לקוח קבוע', 'אופניים חשמליים']) {
      await execute('INSERT INTO vehicle_types (name) VALUES (?)', [t]);
    }
  }

  const vRow = await queryOne('SELECT COUNT(*) AS c FROM vehicles');
  if (Number(vRow.c) === 0) {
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
    for (const v of sampleVehicles) {
      await execute(
        `INSERT INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        v
      );
    }
  }

  const cRow = await queryOne('SELECT COUNT(*) AS c FROM clients');
  if (Number(cRow.c) === 0) {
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
      clientIds.push(
        await insertReturningId(
          `INSERT INTO clients (name, family, tz, phone, signed, signed_at) VALUES (?, ?, ?, ?, ?, ?)`,
          c
        )
      );
    }

    const getV = (num) => queryOne('SELECT * FROM vehicles WHERE num = ?', [num]);

    const addOrder = async (cIdx, sum, paid, remarks, date, closed, closedAt, orderType, itemsSpec) => {
      const orderId = await insertReturningId(
        `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, closed_at, order_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [clientIds[cIdx], sum, paid, remarks, date, closed, closedAt, orderType]
      );
      for (const spec of itemsSpec) {
        const v = await getV(spec.num);
        if (!v) continue;
        await execute(
          `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, date_end, returned, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [orderId, v.id, v.num, v.name, v.type, orderType, date, closed ? closedAt : '', closed ? 1 : 0, spec.remarks || '']
        );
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

async function ensureDbReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await initSchema();
      await seedIfEmpty();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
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

async function formatOrdersList(rows) {
  if (!rows.length) return [];
  const orderIds = rows.map((r) => Number(r.id));
  const placeholders = orderIds.map(() => '?').join(',');
  const allItems = await queryAll(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    orderIds
  );
  const itemsByOrder = new Map();
  for (const it of allItems) {
    const oid = Number(it.order_id);
    if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
    itemsByOrder.get(oid).push(it);
  }

  return rows.map((row) => {
    const oid = Number(row.id);
    const items = itemsByOrder.get(oid) || [];
    const typeCounts = new Map();
    const vehicleNames = [];
    for (const it of items) {
      const t = (it.vehicle_type || it.vehicle_name || 'כלי').trim();
      typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
      vehicleNames.push(it.vehicle_num + (it.vehicle_name ? ` (${it.vehicle_name})` : ''));
    }
    const vehicleTypesAndCounts = Array.from(typeCounts.entries())
      .map(([type, cnt]) => `${type} * ${cnt}`)
      .join(', ');

    return {
      id: oid,
      idClient: Number(row.id_client),
      nameClient: `${row.client_name || ''} ${row.client_family || ''}`.trim(),
      tz: row.client_tz || '',
      phone: row.client_phone || '',
      sum: Number(row.sum || 0),
      paid: Number(row.paid || 0),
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

async function syncVehicleAvailability(vehicleId) {
  if (!vehicleId) return;
  const row = await queryOne(
    `SELECT COUNT(*) AS c
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE oi.vehicle_id = ? AND oi.returned = 0 AND o.closed = 0`,
    [Number(vehicleId)]
  );
  await execute('UPDATE vehicles SET available = ? WHERE id = ?', [Number(row.c) === 0 ? 1 : 0, Number(vehicleId)]);
}

async function saveMediaDataUrl(dataUrl, prefix) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return '';
  }
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
  if (!match) return '';
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
  const id = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  await execute('INSERT INTO media_files (id, mime, data_base64) VALUES (?, ?, ?)', [id, mime, match[2]]);
  return `/uploads/${id}`;
}

async function getMediaFile(id) {
  const safeId = path.basename(id);
  const row = await queryOne('SELECT mime, data_base64 FROM media_files WHERE id = ?', [safeId]);
  if (row) {
    return { mime: row.mime, buffer: Buffer.from(row.data_base64, 'base64') };
  }
  // Legacy local file fallback
  const diskPath = path.join(UPLOADS_DIR, safeId);
  if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
    const ext = path.extname(safeId).toLowerCase();
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
    return { mime, buffer: fs.readFileSync(diskPath) };
  }
  return null;
}

module.exports = {
  IS_POSTGRES,
  ensureDbReady,
  queryAll,
  queryOne,
  execute,
  insertReturningId,
  hashPassword,
  verifyPassword,
  nowFormatted,
  mapVehicleRow,
  mapClientRow,
  formatOrdersList,
  syncVehicleAvailability,
  saveMediaDataUrl,
  getMediaFile,
  DEFAULT_WAIVER_HTML
};

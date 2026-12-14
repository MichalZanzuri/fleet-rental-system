'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const {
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
  getMediaFile
} = require('./db');

const PORT = Number(process.env.PORT) || 3456;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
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

function readBody(req, maxBytes = 15 * 1024 * 1024) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.resolve({ raw: req.body });
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({ raw });
      }
    });
    req.on('error', reject);
  });
}

async function getSessionUser(req) {
  const cookies = parseCookies(req);
  const token = cookies.hanegev_session;
  if (!token) return null;
  const row = await queryOne(
    `SELECT u.id, u.display_name, u.username, u.logo, u.is_admin, u.active, u.all_pages, u.allowed_pages
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    [token]
  );
  if (!row || !Number(row.active)) return null;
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
    logo: row.logo,
    is_admin: Boolean(Number(row.is_admin)),
    active: Boolean(Number(row.active)),
    all_pages: Boolean(Number(row.all_pages)),
    allowed_pages: allowed
  };
}

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const buf = fs.readFileSync(filePath);
  res.writeHead(200, { 'Content-Type': mime });
  res.end(buf);
}

async function requireAuth(req, res) {
  const user = await getSessionUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'נדרשת התחברות למערכת' });
    return null;
  }
  return user;
}

function toNullableNumber(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function isHttpsRequest(req) {
  return (
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(req.socket && req.socket.encrypted) ||
    Boolean(process.env.VERCEL)
  );
}

function isUniqueError(err) {
  const msg = String(err?.message || '');
  return err?.code === '23505' || msg.includes('UNIQUE') || msg.includes('duplicate key');
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = (req.method || 'GET').toUpperCase();

  // Fast static file check for CSS/JS/assets before touching DB
  if (
    pathname.startsWith('/css/') ||
    pathname.startsWith('/js/') ||
    pathname.startsWith('/assets/')
  ) {
    const normalized = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const candidate = path.join(PUBLIC_DIR, normalized);
    if (candidate.startsWith(PUBLIC_DIR)) {
      return serveStaticFile(res, candidate);
    }
  }

  // Standalone HTML routes
  if (pathname === '/signatureForm' || pathname === '/signatureForm.php' || pathname === '/vehicles/signatureForm.php') {
    return serveStaticFile(res, path.join(PUBLIC_DIR, 'signatureForm.html'));
  }
  if (pathname === '/report' || pathname === '/reportPdf.php' || pathname === '/vehicles/reportPdf.php') {
    return serveStaticFile(res, path.join(PUBLIC_DIR, 'report.html'));
  }

  // Ensure DB schema + seed initialized
  await ensureDbReady();

  // Serve uploaded signatures & ID photos from shared DB
  if (pathname.startsWith('/uploads/')) {
    const file = await getMediaFile(pathname.slice('/uploads/'.length));
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': file.mime,
      'Cache-Control': 'public, max-age=31536000, immutable'
    });
    res.end(file.buffer);
    return;
  }

  // Healthcheck
  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, db: IS_POSTGRES ? 'postgres' : 'sqlite' });
  }

  // ---- AUTH ENDPOINTS ----
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await getSessionUser(req);
    return sendJson(res, 200, { authenticated: Boolean(user), user });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const row = await queryOne('SELECT * FROM users WHERE username = ?', [username]);
    if (!row || !Number(row.active) || !verifyPassword(password, row.password_hash)) {
      return sendJson(res, 401, { error: 'שם משתמש או סיסמה שגויים' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    await execute('INSERT INTO sessions (token, user_id) VALUES (?, ?)', [token, Number(row.id)]);
    const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
    const cookie = `hanegev_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${secureFlag}`;
    return sendJson(
      res,
      200,
      {
        ok: true,
        user: {
          id: Number(row.id),
          display_name: row.display_name,
          username: row.username,
          logo: row.logo,
          is_admin: Boolean(Number(row.is_admin)),
          active: Boolean(Number(row.active)),
          all_pages: Boolean(Number(row.all_pages)),
          allowed_pages: JSON.parse(row.allowed_pages || '[]')
        }
      },
      { 'Set-Cookie': cookie }
    );
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const cookies = parseCookies(req);
    if (cookies.hanegev_session) {
      await execute('DELETE FROM sessions WHERE token = ?', [cookies.hanegev_session]);
    }
    const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': `hanegev_session=; HttpOnly; Path=/; Max-Age=0${secureFlag}` });
  }

  // ---- PUBLIC ENDPOINTS FOR CUSTOMER SIGNATURE FORM ----
  if (pathname === '/api/public/waiver' && method === 'GET') {
    const row = await queryOne('SELECT value FROM settings WHERE key = ?', ['signatureText']);
    return sendJson(res, 200, { html: row ? row.value : '' });
  }

  if (pathname === '/api/public/client-lookup' && method === 'GET') {
    const tz = String(url.searchParams.get('tz') || '').trim();
    if (!tz) return sendJson(res, 200, { found: false });
    const client = await queryOne('SELECT id, name, family, tz, phone, signed FROM clients WHERE tz = ?', [tz]);
    return sendJson(res, 200, { found: Boolean(client), client: client ? mapClientRow(client) : null });
  }

  if (pathname === '/api/public/vehicle-lookup' && method === 'GET') {
    const num = String(url.searchParams.get('num') || '').trim();
    if (!num) return sendJson(res, 200, { found: false });
    const vehicle = await queryOne(
      'SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)',
      [num]
    );
    return sendJson(res, 200, { found: Boolean(vehicle), vehicle: vehicle ? mapVehicleRow(vehicle) : null });
  }

  if (pathname === '/api/public/vehicles-available' && method === 'GET') {
    const rows = await queryAll(
      "SELECT * FROM vehicles WHERE status = 'פעיל' ORDER BY num ASC"
    );
    return sendJson(res, 200, rows.map(mapVehicleRow));
  }

  if (pathname === '/api/public/signature-submit' && method === 'POST') {
    const body = await readBody(req);
    const tz = String(body.tz || '').trim();
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim();
    const phone = String(body.phone || '').trim();
    const remarks = String(body.remarks || '').trim();
    const paid = Number(body.paid || 0) || 0;
    const vehiclesInput = Array.isArray(body.vehicles) ? body.vehicles : [];

    if (!tz || !firstName || !lastName || !phone) {
      return sendJson(res, 400, { error: 'יש למלא את כל פרטי הלקוח (ת.ז, שם פרטי, שם משפחה וטלפון)' });
    }
    if (!body.agreed) {
      return sendJson(res, 400, { error: 'יש לאשר את כתב השחרור מאחריות' });
    }
    if (!body.signatureDataUrl) {
      return sendJson(res, 400, { error: 'יש לחתום על המסך לפני שליחת הטופס' });
    }

    const sigPath = await saveMediaDataUrl(body.signatureDataUrl, 'sig');
    const idPhotoPath = await saveMediaDataUrl(body.idPhotoDataUrl, 'id');
    const now = nowFormatted();

    const existingClient = await queryOne('SELECT * FROM clients WHERE tz = ?', [tz]);
    let clientId;
    if (existingClient) {
      clientId = Number(existingClient.id);
      await execute(
        `UPDATE clients
         SET name = ?, family = ?, phone = ?, signed = 1,
             signature_file = CASE WHEN ? != '' THEN ? ELSE signature_file END,
             id_photo_file = CASE WHEN ? != '' THEN ? ELSE id_photo_file END,
             signed_at = ?
         WHERE id = ?`,
        [firstName, lastName, phone, sigPath, sigPath, idPhotoPath, idPhotoPath, now, clientId]
      );
    } else {
      clientId = await insertReturningId(
        `INSERT INTO clients (name, family, tz, phone, signed, signature_file, id_photo_file, signed_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?)`,
        [firstName, lastName, tz, phone, sigPath, idPhotoPath, now]
      );
    }

    let orderId = null;
    const validVehicles = vehiclesInput.filter((v) => String(v.num || '').trim() !== '');
    if (validVehicles.length > 0) {
      const firstType = validVehicles[0].rentalType || 'שעתי';
      orderId = await insertReturningId(
        `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, order_type, signature_file, id_photo_file)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)`,
        [clientId, paid, paid, remarks, now, firstType, sigPath, idPhotoPath]
      );

      for (const item of validVehicles) {
        const num = String(item.num).trim();
        const vRow = await queryOne('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)', [num]);
        await execute(
          `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          [
            orderId,
            vRow ? Number(vRow.id) : null,
            vRow ? vRow.num : num,
            vRow ? vRow.name : 'כלי כללי',
            vRow ? vRow.type : 'קורקינט',
            item.rentalType || 'שעתי',
            now,
            String(item.remarks || '').trim()
          ]
        );
        if (vRow) await syncVehicleAvailability(vRow.id);
      }
    }

    return sendJson(res, 200, { ok: true, clientId, orderId });
  }

  // ---- REPORT DATA ENDPOINT ----
  if (pathname === '/api/report-data' && method === 'GET') {
    const orderId = Number(url.searchParams.get('orderId') || 0);
    const clientId = Number(url.searchParams.get('clientId') || 0);
    const waiverRow = await queryOne('SELECT value FROM settings WHERE key = ?', ['signatureText']);
    let client = null;
    let order = null;
    let items = [];

    if (orderId) {
      order = await queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
      if (order) {
        client = await queryOne('SELECT * FROM clients WHERE id = ?', [Number(order.id_client)]);
        items = await queryAll('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [Number(order.id)]);
      }
    } else if (clientId) {
      client = await queryOne('SELECT * FROM clients WHERE id = ?', [clientId]);
      if (client) {
        order = await queryOne('SELECT * FROM orders WHERE id_client = ? ORDER BY id DESC LIMIT 1', [Number(client.id)]);
        if (order) {
          items = await queryAll('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [Number(order.id)]);
        }
      }
    }

    if (!client) {
      return sendJson(res, 404, { error: 'לא נמצאו נתונים לדוח המבוקש' });
    }
    return sendJson(res, 200, {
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

  // ---- PROTECTED PORTAL API ENDPOINTS ----
  if (pathname.startsWith('/api/')) {
    const user = await requireAuth(req, res);
    if (!user) return;

    // Dashboard KPIs
    if (pathname === '/api/dashboard' && method === 'GET') {
      const [total, inactive, available, busy, openOrders, todayOrders] = await Promise.all([
        queryOne('SELECT COUNT(*) AS c FROM vehicles'),
        queryOne("SELECT COUNT(*) AS c FROM vehicles WHERE status != 'פעיל'"),
        queryOne("SELECT COUNT(*) AS c FROM vehicles WHERE status = 'פעיל' AND available = 1"),
        queryOne("SELECT COUNT(*) AS c FROM vehicles WHERE status = 'פעיל' AND available = 0"),
        queryOne('SELECT COUNT(*) AS c FROM orders WHERE closed = 0'),
        queryOne('SELECT COUNT(*) AS c FROM orders WHERE date LIKE ?', [`${nowFormatted().slice(0, 10)}%`])
      ]);
      return sendJson(res, 200, {
        total: Number(total.c),
        available: Number(available.c),
        busy: Number(busy.c),
        inactive: Number(inactive.c),
        openOrders: Number(openOrders.c),
        todayOrders: Number(todayOrders.c)
      });
    }

    // ---- VEHICLES ----
    if (pathname === '/api/vehicles' && method === 'GET') {
      const rows = await queryAll('SELECT * FROM vehicles ORDER BY id ASC');
      return sendJson(res, 200, rows.map(mapVehicleRow));
    }

    if (pathname === '/api/vehicles' && method === 'POST') {
      const b = await readBody(req);
      const num = String(b.num || '').trim();
      if (!num) return sendJson(res, 400, { error: 'יש להזין מספר כלי' });
      try {
        const newId = await insertReturningId(
          `INSERT INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
           VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
          [
            num,
            String(b.name || 'הנגב').trim(),
            String(b.type || '').trim(),
            b.limited ? 1 : 0,
            String(b.status || 'פעיל').trim(),
            toNullableNumber(b.hour1Price),
            toNullableNumber(b.hourPrice),
            toNullableNumber(b.dayPrice),
            String(b.remarks || '').trim()
          ]
        );
        const created = await queryOne('SELECT * FROM vehicles WHERE id = ?', [newId]);
        return sendJson(res, 201, mapVehicleRow(created));
      } catch (err) {
        if (isUniqueError(err)) {
          return sendJson(res, 409, { error: `מספר כלי "${num}" כבר קיים במערכת` });
        }
        throw err;
      }
    }

    if (pathname === '/api/vehicles/import' && method === 'POST') {
      const b = await readBody(req);
      const text = String(b.text || '').trim();
      if (!text) return sendJson(res, 400, { error: 'לא הודבקו נתונים לייבוא' });
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      let imported = 0;
      for (const line of lines) {
        const cols = line.includes('\t') ? line.split('\t') : line.split(',');
        const num = (cols[0] || '').trim();
        if (!num || num === 'מספר כלי') continue;
        const name = (cols[1] || 'הנגב').trim();
        const type = (cols[2] || '').trim();
        const h1 = toNullableNumber((cols[3] || '').trim());
        const hp = toNullableNumber((cols[4] || '').trim());
        const dp = toNullableNumber((cols[5] || '').trim());
        const existing = await queryOne('SELECT id FROM vehicles WHERE num = ?', [num]);
        if (existing) {
          await execute(
            'UPDATE vehicles SET name = ?, type = ?, hour1_price = ?, hour_price = ?, day_price = ? WHERE id = ?',
            [name, type, h1, hp, dp, Number(existing.id)]
          );
        } else {
          await execute(
            `INSERT INTO vehicles (num, name, type, available, limited, status, hour1_price, hour_price, day_price, remarks)
             VALUES (?, ?, ?, 1, 1, 'פעיל', ?, ?, ?, '')`,
            [num, name, type, h1, hp, dp]
          );
        }
        imported++;
      }
      return sendJson(res, 200, { ok: true, imported });
    }

    const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
    if (vehicleMatch && method === 'PUT') {
      const id = Number(vehicleMatch[1]);
      const b = await readBody(req);
      const existing = await queryOne('SELECT * FROM vehicles WHERE id = ?', [id]);
      if (!existing) return sendJson(res, 404, { error: 'כלי לא נמצא' });
      try {
        await execute(
          `UPDATE vehicles
           SET num = ?, name = ?, type = ?, limited = ?, status = ?,
               hour1_price = ?, hour_price = ?, day_price = ?, remarks = ?
           WHERE id = ?`,
          [
            b.num !== undefined ? String(b.num).trim() : existing.num,
            b.name !== undefined ? String(b.name).trim() : existing.name,
            b.type !== undefined ? String(b.type).trim() : existing.type,
            b.limited !== undefined ? (b.limited ? 1 : 0) : Number(existing.limited),
            b.status !== undefined ? String(b.status).trim() : existing.status,
            b.hour1Price !== undefined ? toNullableNumber(b.hour1Price) : existing.hour1_price,
            b.hourPrice !== undefined ? toNullableNumber(b.hourPrice) : existing.hour_price,
            b.dayPrice !== undefined ? toNullableNumber(b.dayPrice) : existing.day_price,
            b.remarks !== undefined ? String(b.remarks) : existing.remarks,
            id
          ]
        );
        const updated = await queryOne('SELECT * FROM vehicles WHERE id = ?', [id]);
        return sendJson(res, 200, mapVehicleRow(updated));
      } catch (err) {
        if (isUniqueError(err)) {
          return sendJson(res, 409, { error: 'מספר כלי זה כבר קיים במערכת' });
        }
        throw err;
      }
    }

    if (vehicleMatch && method === 'DELETE') {
      const id = Number(vehicleMatch[1]);
      await execute('DELETE FROM vehicles WHERE id = ?', [id]);
      return sendJson(res, 200, { ok: true });
    }

    const vehicleReturnMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/return$/);
    if (vehicleReturnMatch && method === 'POST') {
      const id = Number(vehicleReturnMatch[1]);
      const now = nowFormatted();
      const openItems = await queryAll(
        `SELECT oi.id, oi.order_id
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         WHERE oi.vehicle_id = ? AND oi.returned = 0 AND o.closed = 0`,
        [id]
      );
      const touchedOrders = new Set();
      for (const item of openItems) {
        await execute('UPDATE order_items SET returned = 1, date_end = ? WHERE id = ?', [now, Number(item.id)]);
        touchedOrders.add(Number(item.order_id));
      }
      for (const orderId of touchedOrders) {
        const rem = await queryOne('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0', [orderId]);
        if (Number(rem.c) === 0) {
          await execute('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?', [now, orderId]);
        }
      }
      await execute('UPDATE vehicles SET available = 1 WHERE id = ?', [id]);
      return sendJson(res, 200, { ok: true, returnedItems: openItems.length });
    }

    const vehicleMovementsMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/movements$/);
    if (vehicleMovementsMatch && method === 'GET') {
      const id = Number(vehicleMovementsMatch[1]);
      const rows = await queryAll(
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
         ORDER BY oi.id DESC`,
        [id]
      );
      return sendJson(
        res,
        200,
        rows.map((r) => ({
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
      const rows = await queryAll('SELECT * FROM vehicle_types ORDER BY id ASC');
      return sendJson(res, 200, rows);
    }

    if (pathname === '/api/vehicle-types' && method === 'PUT') {
      const b = await readBody(req);
      const names = Array.isArray(b.names) ? b.names.map((n) => String(n || '').trim()).filter(Boolean) : [];
      const uniqueNames = Array.from(new Set(names));
      await execute('DELETE FROM vehicle_types');
      for (const n of uniqueNames) {
        await execute('INSERT INTO vehicle_types (name) VALUES (?)', [n]);
      }
      return sendJson(res, 200, await queryAll('SELECT * FROM vehicle_types ORDER BY id ASC'));
    }

    // ---- CLIENTS (ALFON) ----
    if (pathname === '/api/clients' && method === 'GET') {
      const rows = await queryAll('SELECT * FROM clients ORDER BY id DESC');
      return sendJson(res, 200, rows.map(mapClientRow));
    }

    if (pathname === '/api/clients' && method === 'POST') {
      const b = await readBody(req);
      const name = String(b.name || 'הנגב').trim();
      const family = String(b.family || '').trim();
      const tz = String(b.tz || '').trim();
      const phone = String(b.phone || '').trim();
      const signed = b.signed ? 1 : 0;
      if (!name && !family) return sendJson(res, 400, { error: 'יש להזין שם לקוח' });
      const newId = await insertReturningId(
        'INSERT INTO clients (name, family, tz, phone, signed, signed_at) VALUES (?, ?, ?, ?, ?, ?)',
        [name, family, tz, phone, signed, signed ? nowFormatted() : '']
      );
      const created = await queryOne('SELECT * FROM clients WHERE id = ?', [newId]);
      return sendJson(res, 201, mapClientRow(created));
    }

    if (pathname === '/api/clients/import' && method === 'POST') {
      const b = await readBody(req);
      const text = String(b.text || '').trim();
      if (!text) return sendJson(res, 400, { error: 'לא הודבקו נתונים לייבוא' });
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      let imported = 0;
      for (const line of lines) {
        const cols = line.includes('\t') ? line.split('\t') : line.split(',');
        const name = (cols[0] || '').trim();
        if (!name || name === 'שם') continue;
        await execute('INSERT INTO clients (name, family, tz, phone, signed) VALUES (?, ?, ?, ?, 0)', [
          name,
          (cols[1] || '').trim(),
          (cols[2] || '').trim(),
          (cols[3] || '').trim()
        ]);
        imported++;
      }
      return sendJson(res, 200, { ok: true, imported });
    }

    const clientMatch = pathname.match(/^\/api\/clients\/(\d+)$/);
    if (clientMatch && method === 'PUT') {
      const id = Number(clientMatch[1]);
      const b = await readBody(req);
      const existing = await queryOne('SELECT * FROM clients WHERE id = ?', [id]);
      if (!existing) return sendJson(res, 404, { error: 'לקוח לא נמצא' });
      await execute('UPDATE clients SET name = ?, family = ?, tz = ?, phone = ?, signed = ? WHERE id = ?', [
        b.name !== undefined ? String(b.name).trim() : existing.name,
        b.family !== undefined ? String(b.family).trim() : existing.family,
        b.tz !== undefined ? String(b.tz).trim() : existing.tz,
        b.phone !== undefined ? String(b.phone).trim() : existing.phone,
        b.signed !== undefined ? (b.signed ? 1 : 0) : Number(existing.signed),
        id
      ]);
      const updated = await queryOne('SELECT * FROM clients WHERE id = ?', [id]);
      return sendJson(res, 200, mapClientRow(updated));
    }

    if (clientMatch && method === 'DELETE') {
      const id = Number(clientMatch[1]);
      await execute('DELETE FROM clients WHERE id = ?', [id]);
      return sendJson(res, 200, { ok: true });
    }

    const clientMovementsMatch = pathname.match(/^\/api\/clients\/(\d+)\/movements$/);
    if (clientMovementsMatch && method === 'GET') {
      const id = Number(clientMovementsMatch[1]);
      const rows = await queryAll(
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
         ORDER BY oi.id DESC`,
        [id]
      );
      return sendJson(
        res,
        200,
        rows.map((r) => ({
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

      const rows = await queryAll(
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
      );
      return sendJson(res, 200, await formatOrdersList(rows));
    }

    if (pathname === '/api/orders' && method === 'POST') {
      const b = await readBody(req);
      let clientId = Number(b.idClient || 0);
      const tz = String(b.tz || '').trim();
      const name = String(b.name || 'הנגב').trim();
      const family = String(b.family || '').trim();
      const phone = String(b.phone || '').trim();
      const paid = Number(b.paid || 0) || 0;
      const remarks = String(b.remarks || '').trim();
      const items = Array.isArray(b.vehicles) ? b.vehicles.filter((v) => String(v.num || '').trim()) : [];

      if (items.length === 0) {
        return sendJson(res, 400, { error: 'יש להוסיף לפחות כלי אחד להזמנה' });
      }

      if (!clientId) {
        const existingClient = tz ? await queryOne('SELECT * FROM clients WHERE tz = ?', [tz]) : null;
        if (existingClient) {
          clientId = Number(existingClient.id);
        } else {
          clientId = await insertReturningId(
            'INSERT INTO clients (name, family, tz, phone, signed) VALUES (?, ?, ?, ?, ?)',
            [name, family, tz, phone, b.signed ? 1 : 0]
          );
        }
      }

      const now = nowFormatted();
      const orderType = items[0].rentalType || 'שעתי';
      const orderId = await insertReturningId(
        `INSERT INTO orders (id_client, sum, paid, remarks, date, closed, order_type)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
        [clientId, paid, paid, remarks, now, orderType]
      );

      for (const it of items) {
        const num = String(it.num).trim();
        const vRow = await queryOne('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)', [num]);
        await execute(
          `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          [
            orderId,
            vRow ? Number(vRow.id) : null,
            vRow ? vRow.num : num,
            vRow ? vRow.name : 'כלי כללי',
            vRow ? vRow.type : 'קורקינט',
            it.rentalType || 'שעתי',
            now,
            String(it.remarks || '').trim()
          ]
        );
        if (vRow) await syncVehicleAvailability(vRow.id);
      }

      return sendJson(res, 201, { ok: true, id: orderId });
    }

    const orderMatch = pathname.match(/^\/api\/orders\/(\d+)$/);
    if (orderMatch && method === 'GET') {
      const id = Number(orderMatch[1]);
      const orderRow = await queryOne(
        `SELECT o.*, c.name AS client_name, c.family AS client_family, c.tz AS client_tz, c.phone AS client_phone
         FROM orders o
         JOIN clients c ON c.id = o.id_client
         WHERE o.id = ?`,
        [id]
      );
      if (!orderRow) return sendJson(res, 404, { error: 'הזמנה לא נמצאה' });
      const items = await queryAll(
        `SELECT oi.*, (c.name || ' ' || c.family) AS name_client
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN clients c ON c.id = o.id_client
         WHERE oi.order_id = ?
         ORDER BY oi.id ASC`,
        [id]
      );
      return sendJson(res, 200, {
        order: {
          ...orderRow,
          id: Number(orderRow.id),
          paid: Number(orderRow.paid || 0),
          nameClient: `${orderRow.client_name} ${orderRow.client_family}`.trim()
        },
        items: items.map((it) => ({
          ...it,
          id: Number(it.id),
          order_id: Number(it.order_id),
          returned: Number(it.returned || 0),
          nameClient: it.name_client
        }))
      });
    }

    if (orderMatch && method === 'PUT') {
      const id = Number(orderMatch[1]);
      const b = await readBody(req);
      const existing = await queryOne('SELECT * FROM orders WHERE id = ?', [id]);
      if (!existing) return sendJson(res, 404, { error: 'הזמנה לא נמצאה' });
      await execute('UPDATE orders SET paid = ?, remarks = ? WHERE id = ?', [
        b.paid !== undefined ? Number(b.paid) || 0 : Number(existing.paid),
        b.remarks !== undefined ? String(b.remarks) : existing.remarks,
        id
      ]);
      return sendJson(res, 200, { ok: true });
    }

    if (orderMatch && method === 'DELETE') {
      const id = Number(orderMatch[1]);
      const items = await queryAll('SELECT vehicle_id FROM order_items WHERE order_id = ?', [id]);
      await execute('DELETE FROM orders WHERE id = ?', [id]);
      for (const it of items) {
        if (it.vehicle_id) await syncVehicleAvailability(it.vehicle_id);
      }
      return sendJson(res, 200, { ok: true });
    }

    const orderItemsAddMatch = pathname.match(/^\/api\/orders\/(\d+)\/items$/);
    if (orderItemsAddMatch && method === 'POST') {
      const orderId = Number(orderItemsAddMatch[1]);
      const b = await readBody(req);
      const num = String(b.num || '').trim();
      if (!num) return sendJson(res, 400, { error: 'יש להזין מספר כלי' });
      const vRow = await queryOne('SELECT * FROM vehicles WHERE LOWER(num) = LOWER(?)', [num]);
      const now = nowFormatted();
      await execute(
        `INSERT INTO order_items (order_id, vehicle_id, vehicle_num, vehicle_name, vehicle_type, rental_type, date_start, returned, remarks)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [
          orderId,
          vRow ? Number(vRow.id) : null,
          vRow ? vRow.num : num,
          vRow ? vRow.name : 'כלי כללי',
          vRow ? vRow.type : 'קורקינט',
          b.rentalType || 'שעתי',
          now,
          String(b.remarks || '').trim()
        ]
      );
      await execute("UPDATE orders SET closed = 0, closed_at = '' WHERE id = ?", [orderId]);
      if (vRow) await syncVehicleAvailability(vRow.id);
      return sendJson(res, 201, { ok: true });
    }

    const orderReturnItemsMatch = pathname.match(/^\/api\/orders\/(\d+)\/return-items$/);
    if (orderReturnItemsMatch && method === 'POST') {
      const orderId = Number(orderReturnItemsMatch[1]);
      const b = await readBody(req);
      const itemIds = Array.isArray(b.itemIds) ? b.itemIds.map(Number).filter(Boolean) : [];
      if (itemIds.length === 0) return sendJson(res, 400, { error: 'לא נבחרו כלים להחזרה' });
      const now = nowFormatted();
      for (const itemId of itemIds) {
        const item = await queryOne('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [itemId, orderId]);
        if (item) {
          await execute('UPDATE order_items SET returned = 1, date_end = ? WHERE id = ?', [now, itemId]);
          if (item.vehicle_id) await syncVehicleAvailability(item.vehicle_id);
        }
      }
      const rem = await queryOne('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0', [orderId]);
      let orderClosed = false;
      if (Number(rem.c) === 0) {
        await execute('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?', [now, orderId]);
        orderClosed = true;
      }
      return sendJson(res, 200, { ok: true, orderClosed });
    }

    const orderItemDeleteMatch = pathname.match(/^\/api\/orders\/(\d+)\/items\/(\d+)$/);
    if (orderItemDeleteMatch && method === 'DELETE') {
      const orderId = Number(orderItemDeleteMatch[1]);
      const itemId = Number(orderItemDeleteMatch[2]);
      const item = await queryOne('SELECT * FROM order_items WHERE id = ? AND order_id = ?', [itemId, orderId]);
      if (item) {
        await execute('DELETE FROM order_items WHERE id = ?', [itemId]);
        if (item.vehicle_id) await syncVehicleAvailability(item.vehicle_id);
      }
      const remTotal = await queryOne('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ?', [orderId]);
      const remOpen = await queryOne('SELECT COUNT(*) AS c FROM order_items WHERE order_id = ? AND returned = 0', [orderId]);
      if (Number(remTotal.c) > 0 && Number(remOpen.c) === 0) {
        await execute('UPDATE orders SET closed = 1, closed_at = ? WHERE id = ?', [nowFormatted(), orderId]);
      }
      return sendJson(res, 200, { ok: true });
    }

    const orderReopenMatch = pathname.match(/^\/api\/orders\/(\d+)\/reopen$/);
    if (orderReopenMatch && method === 'POST') {
      const orderId = Number(orderReopenMatch[1]);
      await execute("UPDATE orders SET closed = 0, closed_at = '' WHERE id = ?", [orderId]);
      await execute("UPDATE order_items SET returned = 0, date_end = '' WHERE order_id = ?", [orderId]);
      const items = await queryAll('SELECT vehicle_id FROM order_items WHERE order_id = ?', [orderId]);
      for (const it of items) {
        if (it.vehicle_id) await syncVehicleAvailability(it.vehicle_id);
      }
      return sendJson(res, 200, { ok: true });
    }

    // ---- WAIVER / SIGNATURE TEXT ----
    if (pathname === '/api/signature-text' && method === 'GET') {
      const row = await queryOne('SELECT value FROM settings WHERE key = ?', ['signatureText']);
      return sendJson(res, 200, { html: row ? row.value : '' });
    }

    if (pathname === '/api/signature-text' && method === 'PUT') {
      const b = await readBody(req);
      const html = String(b.html || '');
      const existing = await queryOne('SELECT key FROM settings WHERE key = ?', ['signatureText']);
      if (existing) {
        await execute('UPDATE settings SET value = ? WHERE key = ?', [html, 'signatureText']);
      } else {
        await execute('INSERT INTO settings (key, value) VALUES (?, ?)', ['signatureText', html]);
      }
      return sendJson(res, 200, { ok: true });
    }

    // ---- USERS MANAGEMENT ----
    if (pathname === '/api/users' && method === 'GET') {
      if (!user.is_admin) return sendJson(res, 403, { error: 'אין הרשאת מנהל' });
      const rows = await queryAll(
        'SELECT id, display_name, username, logo, is_admin, active, all_pages, allowed_pages FROM users ORDER BY id ASC'
      );
      return sendJson(
        res,
        200,
        rows.map((r) => ({
          id: Number(r.id),
          display_name: r.display_name,
          username: r.username,
          logo: r.logo,
          is_admin: Boolean(Number(r.is_admin)),
          active: Boolean(Number(r.active)),
          all_pages: Boolean(Number(r.all_pages)),
          allowed_pages: JSON.parse(r.allowed_pages || '[]')
        }))
      );
    }

    if (pathname === '/api/users' && method === 'POST') {
      if (!user.is_admin) return sendJson(res, 403, { error: 'אין הרשאת מנהל' });
      const b = await readBody(req);
      const displayName = String(b.display_name || '').trim();
      const username = String(b.username || '').trim();
      const password = String(b.password || '');
      if (!displayName || !username || !password) {
        return sendJson(res, 400, { error: 'יש למלא שם תצוגה, שם משתמש וסיסמה' });
      }
      try {
        const newId = await insertReturningId(
          `INSERT INTO users (display_name, username, password_hash, logo, is_admin, active, all_pages, allowed_pages)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            displayName,
            username,
            hashPassword(password),
            String(b.logo || 'logo_anegev.png'),
            b.is_admin ? 1 : 0,
            b.active === false ? 0 : 1,
            b.all_pages === false ? 0 : 1,
            JSON.stringify(Array.isArray(b.allowed_pages) ? b.allowed_pages : [])
          ]
        );
        return sendJson(res, 201, { ok: true, id: newId });
      } catch (err) {
        if (isUniqueError(err)) {
          return sendJson(res, 409, { error: 'שם המשתמש כבר קיים במערכת' });
        }
        throw err;
      }
    }

    const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
    if (userMatch && method === 'PUT') {
      if (!user.is_admin) return sendJson(res, 403, { error: 'אין הרשאת מנהל' });
      const id = Number(userMatch[1]);
      const existing = await queryOne('SELECT * FROM users WHERE id = ?', [id]);
      if (!existing) return sendJson(res, 404, { error: 'משתמש לא נמצא' });
      const b = await readBody(req);
      const newHash = b.password ? hashPassword(b.password) : existing.password_hash;
      try {
        await execute(
          `UPDATE users
           SET display_name = ?, username = ?, password_hash = ?, logo = ?,
               is_admin = ?, active = ?, all_pages = ?, allowed_pages = ?
           WHERE id = ?`,
          [
            String(b.display_name || existing.display_name).trim(),
            String(b.username || existing.username).trim(),
            newHash,
            String(b.logo || existing.logo),
            b.is_admin !== undefined ? (b.is_admin ? 1 : 0) : Number(existing.is_admin),
            b.active !== undefined ? (b.active ? 1 : 0) : Number(existing.active),
            b.all_pages !== undefined ? (b.all_pages ? 1 : 0) : Number(existing.all_pages),
            JSON.stringify(Array.isArray(b.allowed_pages) ? b.allowed_pages : JSON.parse(existing.allowed_pages || '[]')),
            id
          ]
        );
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        if (isUniqueError(err)) {
          return sendJson(res, 409, { error: 'שם המשתמש כבר קיים במערכת' });
        }
        throw err;
      }
    }

    if (userMatch && method === 'DELETE') {
      if (!user.is_admin) return sendJson(res, 403, { error: 'אין הרשאת מנהל' });
      const id = Number(userMatch[1]);
      if (id === user.id) return sendJson(res, 400, { error: 'לא ניתן למחוק את המשתמש המחובר כעת' });
      await execute('DELETE FROM users WHERE id = ?', [id]);
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'API endpoint not found' });
  }

  // ---- STATIC FRONTEND FILES ----
  if (pathname === '/' || pathname === '/vehicles' || pathname === '/vehicles/' || pathname === '/index.html') {
    return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
  }

  const normalized = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const candidate = path.join(PUBLIC_DIR, normalized);
  if (candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return serveStaticFile(res, candidate);
  }

  return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
}

function requestListener(req, res) {
  handleRequest(req, res).catch((err) => {
    console.error('[Server Error]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'שגיאת שרת פנימית' });
    }
  });
}

// Start standalone HTTP server when executed directly (local / Render / Railway / VPS)
if (require.main === module) {
  const server = http.createServer(requestListener);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Hanegev Vehicles Server running on http://0.0.0.0:${PORT}/ (DB: ${IS_POSTGRES ? 'PostgreSQL Cloud' : 'SQLite Local'})`
    );
  });
}

module.exports = requestListener;

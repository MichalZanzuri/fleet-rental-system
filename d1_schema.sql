-- Cloudflare D1 Schema for כלי רכב הנגב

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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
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
  payment_method TEXT NOT NULL DEFAULT '',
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
  paid INTEGER NOT NULL DEFAULT 0,
  paid_amount REAL NOT NULL DEFAULT 0,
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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS maintenance_tickets (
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
);

CREATE TABLE IF NOT EXISTS client_watchlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER,
  tz TEXT NOT NULL DEFAULT '',
  client_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'אזהרה',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL DEFAULT '',
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS connected_devices (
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
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_status_avail ON vehicles(status, available);
CREATE INDEX IF NOT EXISTS idx_clients_tz ON clients(tz);
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(id_client);
CREATE INDEX IF NOT EXISTS idx_orders_closed_id ON orders(closed, id DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_vehicle_open ON order_items(vehicle_id, returned);
CREATE INDEX IF NOT EXISTS idx_maintenance_status ON maintenance_tickets(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_watchlist_tz ON client_watchlist(tz);
CREATE INDEX IF NOT EXISTS idx_audit_logs_id ON audit_logs(id DESC);
CREATE INDEX IF NOT EXISTS idx_connected_devices_user ON connected_devices(user_id);

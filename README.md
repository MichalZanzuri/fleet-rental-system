# 🛴 Fleet Rental System — Multi-Device Vehicle Rental & Operations Platform

[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Database-Cloudflare%20D1%20(SQLite)-0051C3?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Google OAuth 2.0](https://img.shields.io/badge/Auth-Google%20OAuth%202.0-4285F4?logo=google&logoColor=white)](https://developers.google.com/identity)
[![RTL Hebrew UI](https://img.shields.io/badge/UI-Hebrew%20RTL%20%7C%20Responsive-06B6D4)](#)

A full-stack, white-label **fleet rental management platform** designed for electric scooter, e-bike, gear bike, and micromobility rental businesses. Built to run globally on **Cloudflare Workers + Cloudflare D1**, offering real-time multi-device synchronization, live rental timers & bracket-based pricing, digital customer waivers with camera ID capture, Google OAuth authentication with device tracking, and modular admin-controlled screens.

> **סקירה קצרה בעברית:** מערכת ענן מלאה לניהול עסק להשכרת קורקינטים, אופניים חשמליים, אופני הילוכים וכלים קלים — מותאמת למחשב, טאבלט ונייד עם סנכרון מיידי בין כל המכשירים, טופס החתמה דיגיטלי ב־QR/WhatsApp, חישוב מחיר אוטומטי בזמן אמת לפי מחירון העסק, מיתוג מלא (שם עסק, לוגו ופביקון), התחברות מאובטחת ב־Google וטבלת מכשירים מחוברים.

---

## ✨ Key Features

### 1. Real-Time Operational Dashboard
- **Branded Header & Quick Actions**: Displays the configured business logo, name, and 1-click shortcuts (`+ New Order`, `Customer Signature Form`, `QR / WhatsApp Share`, `Hourly Price Chart`).
- **Live Fleet KPIs**: Total vehicles, available count & percentage, currently out, inactive, open orders, and today's rentals.
- **Active Rentals Live Feed**: Shows all currently open rentals with highlighted plate/type chips, live ticking duration timers, live calculated totals, payment badges, and 1-click return/payment modals.
- **Fleet Availability by Category**: Visual availability bars across Scooters (`קורקינט`), Electric Bikes (`אופניים חשמליים`), Gear Bikes (`אופני הילוכים`), and Mia Four (`מיה פור`).

### 2. Fleet, Client & Order Management
- **Vehicle Inventory**: Full AG Grid table with inline editing, status/availability tracking, auto-filled hourly & daily rates by vehicle type, and movement history per vehicle.
- **Generic No-Plate (`0000`) Support**: Unlimited concurrent rentals for vehicles without a plate number, with an inline optional type dropdown that routes directly to the matching pricing bracket.
- **Smart Excel & CSV Import/Export**: Native `.xlsx`, `.xls`, and `.csv` upload (with UTF-8 and Windows-1255 Hebrew encoding fallback) via SheetJS, automatic Hebrew column mapping, live preview, chunked D1 batch writes, and sample template download.
- **Live Rental Pricing Engine & Editable Price Chart**:
  - Automatic real-time calculation by elapsed rental duration matched to the shop's exact bracket chart (including 10-minute scooter intervals, 20-minute e-bike/gear intervals, minimums, and daily caps).
  - Read-only **Hourly Price Chart** modal that unlocks via `Edit` and persists directly to D1.
  - Per-vehicle payment tracking (`Paid?` checkbox) plus bulk **Mark All Paid / Unpaid** actions.

### 3. Digital Customer Signature & Waiver Portal
- **Multi-Channel Distribution**: Built-in **QR Code Generator**, printable A4 counter poster, PNG download, and direct **WhatsApp** share (`wa.me` with Israeli mobile normalization).
- **Strict Client & Server Validation**:
  - **Israeli ID (`ת.ז`)**: 9-digit check-digit (Luhn) validation + optional **Passport** mode for tourists.
  - **Israeli Phone**: Exact 10-digit mobile (`05X`/`07X`) & 9-digit landline validation, automatic `+972` / dash normalization, and fake repeated-digit blocking.
- **Camera-First ID Photo Capture**: Opens the native rear camera directly on mobile/tablets (or live webcam on desktop) with a secondary file upload option and automatic client-side JPEG compression.
- **Touch/Mouse Digital Signature Pad** & **Printable PDF Report** (`/reportPdf.php`).

### 4. White-Label Business Branding (Admin Only)
- **First-Time Onboarding Wizard**: Prompts the admin on first login to set the business name, subtitle, and logo.
- **Automatic System-Wide Propagation**: Updating branding in **Admin Settings → Business & Branding** updates the **dynamic `/favicon.ico`**, login screen, sidebar header, dashboard, customer signature form, waiver text, QR poster, WhatsApp templates, and printable PDF reports across all devices.

### 5. Security, Google OAuth & Connected Devices
- **Google OAuth 2.0 Login**: Secure server-side authorization code flow with `HttpOnly` CSRF state & session cookies.
- **Flexible Employee Onboarding**: New Google users verify via a two-option screen:
  1. Enter the admin-configured **Worker Join Password** for immediate Worker access, or
  2. Submit an **Admin Approval Request** (1-click `Approve as Worker` in Admin Settings).
- **Connected Devices Table (`מכשירים מחוברים`)**: Tracks every active device (user, email, OS & browser, IP & Cloudflare geo-location, login timestamp, last activity) with **1-click Remote Disconnect** that immediately invalidates the remote session.

### 6. Modular Admin-Controlled Screens (Hidden Until Enabled)
Inside **Admin Settings (`הגדרות מנהל`) → Screen Management**, admins can toggle 7 optional modules ON/OFF (disabled modules are hidden from the UI and blocked at the API layer with HTTP `403`):

| # | Module | Description |
|---|---|---|
| 1 | **Revenue & Financial Reports** | Daily / Weekly / Monthly / Custom range totals, paid vs. open balance, category bar breakdown, daily table, and Excel export. |
| 2 | **Site Themes** | 6 cloud-synced themes (Modern Navy, Negev Teal, Eco Emerald, Royal Purple, Desert Sunset, Full Dark Mode). |
| 3 | **Maintenance & Repairs** | Open/resolve repair tickets per vehicle, track repair costs, and auto-toggle vehicle active/inactive status. |
| 4 | **Overdue Rentals & WhatsApp Reminders** | Flags open rentals exceeding configurable hour thresholds with 1-click call and pre-filled WhatsApp reminders. |
| 5 | **Client Watchlist / Blocked List** | Flag problematic clients (`Warning` / `Blocked`) and surface automatic red alerts during new order creation. |
| 6 | **Staff Audit Log** | Tracks order creation/closure/deletion, payment changes, user approvals, device disconnects, and settings updates. |
| 7 | **Cash Register & Shift Summary** | Tag orders by payment method (`Cash`, `Card`, `Bit`, `PayBox`, `Bank Transfer`) and summarize end-of-shift totals. |

### 7. Responsive Full-Viewport SaaS UI
- **Locked Viewport Layout (`100dvh`)**: Eliminates double scrollbars across desktop, laptop, tablet, and mobile—keeping headers, toolbars, and KPI cards pinned while only tables/lists scroll internally.
- **Collapsible RTL Sidebar**: Desktop icon-rail collapse toggle (`☰`) directly on the sidebar with persistent state, plus slide-over mobile drawer.

---

## 🏗️ Architecture & Tech Stack

```
Browser (Desktop / Tablet / Mobile)
  │  Vanilla JS (ES6+) • AG Grid • SheetJS • SweetAlert2 • QRCode
  ▼
Cloudflare Workers (src/worker.js)
  ├── Static Assets Binding (public/)
  ├── REST API & Auth Middleware (Google OAuth 2.0 + Session Cookies)
  ├── Dynamic Media & Favicon Server (/uploads/*, /favicon.ico)
  └── Pricing Engine & Module Access Guard
  ▼
Cloudflare D1 (SQLite — EEUR)
  ├── Core: users, sessions, vehicles, vehicle_types, clients, orders, order_items
  ├── Media & Config: settings, media_files
  └── Extensions: connected_devices, maintenance_tickets, client_watchlist, audit_logs
```

| Layer | Technology |
|---|---|
| **Runtime & Hosting** | Cloudflare Workers (Static Assets + Worker API) |
| **Database** | Cloudflare D1 (Managed Serverless SQLite) |
| **Authentication** | Google OAuth 2.0 (OpenID Connect) + `HttpOnly` Session Cookies + PBKDF2 |
| **Frontend** | HTML5, Modern CSS3 (CSS Variables + Dark Mode), Vanilla JS |
| **UI Libraries** | AG Grid Community 32, SweetAlert2, SheetJS (`xlsx`), `qrcode-generator`, Rubik Font |

---

## 📁 Project Structure

```text
fleet-rental-system/
├── src/
│   └── worker.js               # Cloudflare Worker backend (API, OAuth, pricing, D1, dynamic favicon)
├── public/
│   ├── index.html              # Main management portal shell & login/onboarding screens
│   ├── signatureForm.html      # Public mobile-first digital customer waiver & signature form
│   ├── report.html             # Printable signed rental agreement / PDF report
│   ├── css/
│   │   └── ip.css              # Responsive RTL styles, themes, dark mode & locked viewport layouts
│   ├── js/
│   │   ├── app.js              # Portal views, dashboard, modals, Excel import & all 7 modules
│   │   ├── signatureForm.js    # Signature canvas, camera-first ID capture & live validation
│   │   └── locale-he.js        # Hebrew AG Grid locale, Israeli ID/phone validators, branding & SVG icons
│   └── assets/                 # Default SVG logos
├── d1_schema.sql               # Full Cloudflare D1 SQLite schema & indexes
├── wrangler.jsonc              # Cloudflare Workers & D1 configuration
├── package.json                # Dependencies & scripts
├── .env.example                # Environment variable template (never commit .env!)
└── .gitignore                  # Excludes secrets, node_modules, local DBs & wrangler state
```

---

## 🚀 Setup & Deployment (Cloudflare Workers + D1)

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- A free [Cloudflare](https://dash.cloudflare.com/) account
- A free [Google Cloud](https://console.cloud.google.com/) project for Google OAuth 2.0

### 1. Install Dependencies
```bash
npm install
```

### 2. Provision Cloudflare D1 Database
```bash
npx wrangler d1 create hanegev-vehicles-db
```
Update `database_id` in `wrangler.jsonc`, then initialize the schema:
```bash
npx wrangler d1 execute hanegev-vehicles-db --remote --file=d1_schema.sql
```

### 3. Configure Google OAuth 2.0
1. In **Google Cloud Console → Google Auth Platform**, configure the OAuth consent screen (`External`) and publish the app (**In production**).
2. Create a **Web application** OAuth 2.0 Client ID:
   - **Authorized JavaScript origin**: `https://<your-worker>.workers.dev`
   - **Authorized redirect URI**: `https://<your-worker>.workers.dev/api/auth/google/callback`
3. Upload credentials as encrypted Cloudflare Worker secrets (never commit secrets to Git):
```bash
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```
4. Set your primary admin Gmail address in `PRIMARY_ADMIN_EMAILS` inside `src/worker.js`.

### 4. Deploy to Production
```bash
npx wrangler deploy
```

---

## 🔒 Security Highlights
- All API tokens and OAuth secrets (`CLOUDFLARE_API_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) are stored exclusively in encrypted Cloudflare Worker Secrets and local `.env` (excluded via `.gitignore`).
- Session cookies use `HttpOnly`, `SameSite=Lax`, and `Secure` over HTTPS.
- OAuth login uses cryptographic `state` CSRF tokens.
- Server-side validation enforces Israeli ID check digits, Israeli phone formats, role-based admin guards, and module-enabled checks (`403 Forbidden` when a module is disabled).
- Remote device termination deletes the active session token immediately on the server.

---

## 📄 License
Private repository — built for fleet rental management operations.

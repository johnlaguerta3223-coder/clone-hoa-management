# UHVHAI Collector Terminal (React Native / Expo)

Dedicated React Native mobile application exclusively for **Collector** accounts (`access_role === 3`).
Produces the exact same UI flow, promo calculation, overdue detection, visit status reporting, official receipt output, and thermal printing behavior as the web `/terminal` page.

## Setup

1. Copy `.env.example` to `.env` and fill in your Firebase values and backend URL:
   ```bash
   cp .env.example .env
   ```
   - Android emulator: `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000`
   - Physical Android / Q5PRO handheld on same Wi-Fi: `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:3000`
   - Production: `EXPO_PUBLIC_API_BASE_URL=https://your-hoa-domain.com`

   You can also change the Server URL directly from the Login screen's **Server URL** setting without rebuilding.

2. Install dependencies:
   ```bash
   cd collector-app
   npm install
   ```

3. Start the app:
   ```bash
   npm run android
   # or
   npm start
   ```

## Features (1:1 Parity with Web Collector Terminal)

- **Collector-only login**: Supports email or username (`/api/auth/resolve-username`), enforces verified Collector (`role === 3`) accounts.
- **Live Asia/Manila Header**: Date, live ticking clock, streets drawer toggle (with active filter badge), system name & collector name, refresh, and sign out.
- **Streets Sidebar Drawer**: Filter by street (`All Streets` or specific street) and browse residents sorted per street with status and overdue indicators.
- **Resident Search & Overdue Filter**: Searchable resident selector + `Overdue only` toggle + overdue alert box with one-tap **Select overdue months**.
- **Residence Status Panel**: View last status update and submit visit status (`Paid`, `Not Home`, `For Follow-up`, `No Response`, `Unpaid`, `Partially Paid`, `Overdue`, `Refused to Pay`, `Moved Out`) with optional notes to `/api/terminal/status`.
- **Applicable Months Picker & 1-Year Promo**: `2025` / `2026` year tabs, `Select All` / `Clear`, `Paid` / `Pending` locked states, automatic 12-month 2-months-free promo calculation (`PHP 150/month`).
- **Cash Received & Change**: Quick `Exact` button, real-time short-amount guard, and live change calculation.
- **Confirm Payment Sheet**: Full review modal before posting to `/api/terminal/payment`.
- **Animated Thermal Receipt & Direct Print**: Identical 58mm / 80mm receipt output with automatic IposPrinter / RawBT WebSocket (`ws://127.0.0.1:40213/`) and Android Print Spooler (`expo-print`) support.

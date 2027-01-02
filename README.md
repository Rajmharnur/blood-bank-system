# Bloodconnect | Online blood donation management system

Full-stack blood donation & blood bank management system built with **React (Vite)**, **Tailwind CSS**, **Leaflet (OpenStreetMap)**, **Node.js / Express**, **MySQL (Prisma)**, **JWT RBAC**, and **PDFKit**.

## Features by Role
- **Admin (`/login/admin`):** Create hospital & blood bank accounts, approve/reject registrations, search/filter/delete users, monitor blood requests and per-bank stock.
- **Blood Bank (`/login/blood-bank`):** Manage 8-group blood stock, accept/reject/fulfill hospital requests (atomic stock deduction), update location on Leaflet map, test & verify donors, broadcast requests by blood group, log donations & issue PDF certificates.
- **Hospital (`/login/hospital`):** View available blood groups, request blood from blood banks, track/cancel requests, manage profile, view nearby banks on Leaflet map (with radius/area filter & geolocation).
- **Donor (`/login/donor`):** Register (starts `UNVERIFIED` until tested by a blood bank), manage profile & availability, receive/accept/decline requests, notifications bell, donation history with inline PDF **View** & **Download**, request blood from other donors or blood banks.
- **Requester (`/login/requester`):** Register, search blood by group & area, send privacy-gated requests to donors (contact & map link unlock only after donor accepts), track status, view nearby hospitals & blood banks.

---

## Local Setup Guide (For Clients)

### Prerequisites
- **Node.js 20+** — https://nodejs.org/
- **MySQL 8.0+** — either:
  - **Option A:** Local MySQL Server (e.g. MySQL Community Server / XAMPP / WAMP)
  - **Option B:** Docker Desktop (`docker compose up -d`)

### 1. Get the Code
```bash
git clone https://github.com/Rajmharnur/blood-bank-system.git
cd blood-bank-system
```
*(Or extract the ZIP you received.)*

### 2. Start MySQL
**Option A — Local MySQL:**
Start MySQL, then create the database (in MySQL Workbench or CLI):
```sql
CREATE DATABASE IF NOT EXISTS bloodconnect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
*(Standalone schema is also available at `server/prisma/schema.sql` if you prefer importing directly in MySQL Workbench.)*

**Option B — Docker Desktop:**
```bash
docker compose up -d
```
*(Default Docker URL: `mysql://root:mysqlpassword@localhost:3306/bloodconnect`)*

### 3. Configure `server/.env`
Copy `server/.env.example` to `server/.env` and set your MySQL connection string and a random `JWT_SECRET`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="mysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/bloodconnect"
JWT_SECRET="change-this-to-a-long-random-secret"
JWT_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
```
*(If your local MySQL `root` has no password, use `mysql://root@localhost:3306/bloodconnect`.)*

### 4. One-Command Install, Schema Push & Seed
- **Windows (PowerShell):** `.\setup.ps1`
- **macOS / Linux:** `chmod +x setup.sh && ./setup.sh`

Or manually:
```bash
cd server
npm install
npx prisma generate
npx prisma db push
npm run seed

cd ../client
npm install
```

### 5. Run Both Servers
Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`)**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`)**
```bash
cd client
npm run dev
```

Open **`http://localhost:5173`** in your browser! *(Tip: health check is at `http://localhost:5000/api/health`.)*

---

## Demo Accounts (Seeded by `npm run seed`)
| Role | Email | Password | Portal |
|---|---|---|---|
| Admin | `admin@lifelink.local` | `Admin@123` | `/login/admin` |
| Blood Bank | `citybank@lifelink.local` | `Bank@123` | `/login/blood-bank` |
| Hospital | `rubyhospital@lifelink.local` | `Hospital@123` | `/login/hospital` |
| Donor (Verified) | `arjun.donor@lifelink.local` | `Donor@123` | `/login/donor` |
| Donor (Pending Verification) | `meera.donor@lifelink.local` | `Donor@123` | `/login/donor` |
| Requester | `rohan.req@lifelink.local` | `Requester@123` | `/login/requester` |

*(Each login page also has a **Fill demo credentials** helper button.)*

---

## Troubleshooting
- **Changed `server/.env`?** Restart `npm run dev` in `server/` (`node --watch` does not automatically reload `.env`).
- **Special characters in MySQL password?** Percent-encode them (`@` → `%40`, `#` → `%23`, `/` → `%2F`, `:` → `%3A`).
- **Port `5000` or `5173` already in use?** Stop the existing process or update `PORT` in `server/.env`.
- **Testing on a phone on the same Wi-Fi?** Open `http://<PC-LAN-IP>:5173` (Vite runs with `host: true`).
- **Before any public deployment:** Set a strong MySQL password, set a strong random `JWT_SECRET`, and restrict `CLIENT_URL` to your production domain.

# Blood Bank & Donation Management System

Full-stack Phase 1 scaffold built with **React (Vite)**, **Tailwind CSS**, **Leaflet (OpenStreetMap)**, **Node.js / Express**, **PostgreSQL (Prisma)**, **JWT RBAC**, and **PDFKit**.

## Prerequisites
- **Node.js** 20+ (tested on Node 24)
- **PostgreSQL 16** — either:
  - Docker Desktop (`docker compose up -d`), or
  - Local PostgreSQL installation, or
  - Free hosted PostgreSQL URL (e.g., [Neon](https://neon.tech) or [Supabase](https://supabase.com))

## Quick Start (Windows PowerShell)

### 1. Start PostgreSQL (if using Docker)
```powershell
cd C:\Users\rajmh\.gemini\antigravity\scratch\blood-bank-system
docker compose up -d
```

### 2. Configure & Start Backend (`server/`)
```powershell
cd C:\Users\rajmh\.gemini\antigravity\scratch\blood-bank-system\server
# Update DATABASE_URL in .env if not using the default Docker Compose URL
npx prisma migrate dev --name init
npm run seed
npm run dev
```
API runs at `http://localhost:5000` (health check: `GET /api/health`).

### 3. Start Frontend (`client/`)
```powershell
cd C:\Users\rajmh\.gemini\antigravity\scratch\blood-bank-system\client
npm run dev
```
App runs at `http://localhost:5173`.

## Demo Accounts (after `npm run seed`)
| Role | Email | Password | Portal |
|---|---|---|---|
| Admin | `admin@lifelink.local` | `Admin@123` | `/login/admin` |
| Blood Bank | `citybank@lifelink.local` | `Bank@123` | `/login/blood-bank` |
| Hospital | `rubyhospital@lifelink.local` | `Hospital@123` | `/login/hospital` |
| Donor (Verified) | `arjun.donor@lifelink.local` | `Donor@123` | `/login/donor` |
| Donor (Unverified) | `meera.donor@lifelink.local` | `Donor@123` | `/login/donor` |
| Requester | `rohan.req@lifelink.local` | `Requester@123` | `/login/requester` |

## What's Included in Phase 1
- **10-table PostgreSQL Prisma schema** covering Users, BloodBanks, Hospitals, Donors, Requesters, BloodStock, BloodRequests, Donations, Certificates, and Notifications.
- **JWT RBAC middleware** (`authenticate`, `requireRole`, `requireApproved`, `requireVerifiedDonor`).
- **5 Role Login Modules** (`/login/donor`, `/login/requester`, `/login/hospital`, `/login/blood-bank`, `/login/admin`) with backend `expectedRole` enforcement.
- **Donor & Requester registration** with interactive **Leaflet Map Picker** to set coordinates.
- **Admin Dashboard** wired to live APIs: overview KPIs, approve/reject pending registrations, create Hospital & Blood Bank accounts, view users.
- **Nearby Map API & Leaflet component** showing Blood Banks and Hospitals with distance filtering (Haversine).
- **PDFKit certificate streaming route** (`GET /api/certificates/:donationId/pdf`).

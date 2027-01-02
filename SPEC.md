# Bloodconnect | Online blood donation management system — Architecture Spec

Stack: **React (Vite) + Tailwind CSS + Leaflet (OpenStreetMap) + Node.js/Express + MySQL (Prisma) + JWT RBAC + PDFKit**

## Roles & Status Gates
1. `ADMIN` — Pre-seeded. Creates Hospital and Blood Bank accounts, approves/rejects registrations, manages all users, monitors stock and requests.
2. `BLOOD_BANK` — Created by Admin (`APPROVED`). Manages blood stock, location, profile, hospital requests, donor requests by blood group, donor test verification (`TESTED_PASS` / `TESTED_FAIL`), and PDF donation certificates.
3. `HOSPITAL` — Created by Admin (`APPROVED`). Views available blood groups, submits & tracks requests to blood banks, manages profile, views nearby blood banks on Leaflet map.
4. `DONOR` — Self-registers (`PENDING`, `UNVERIFIED`). Must be approved by Admin AND tested/verified by a Blood Bank (`TESTED_PASS`) to accept donation requests. Manages profile & availability, views/accepts/declines requests, gets notifications, views donation history & downloads PDF certificates, can request blood from other donors/blood banks.
5. `REQUESTER` — Self-registers (`PENDING`). Searches blood by location/area, generates & tracks blood requests, views nearby hospitals/blood banks on Leaflet map.

## Backend Security Rules
- Always enforce `role` and `status === 'APPROVED'` via `authenticate` + `requireRole` + `requireApproved` middleware.
- Donor contact details (`phone`) and exact coordinates (`lat`, `lng`) MUST be omitted from request responses until `status === 'ACCEPTED'` (except for `ADMIN` and owning `BLOOD_BANK`).
- Decrementing `blood_stock` upon fulfilling a hospital request MUST execute inside `prisma.$transaction`.
- Blood bank `/api/auth/login` verifies `expectedRole` so accounts cannot sign in through the wrong role portal.

## Roadmap
- **Phase 1:** Monorepo scaffold, Docker Compose MySQL 8.0, 10-table Prisma schema, seed data for all 5 roles, JWT RBAC middleware, Auth API, Admin API, Map API, PDFKit certificate streaming utility & route, React Vite + Tailwind + Leaflet UI with 5 login portals, Donor/Requester registration with map picker, and Admin dashboard.
- **Phase 2:** Blood bank stock CRUD, profile/location editor, donor verification workflow, donation logging + certificate allocation UI.
- **Phase 3:** Full request workflows (Hospital → Blood Bank, Blood Bank → Donor, Requester → Donor/Blood, Donor → Donor/Blood Bank) with privacy gating & notifications bell.
- **Phase 4:** Analytics charts, expiry batch tracking, email notifications (optional), automated tests & browser QA across all 5 roles.

#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Bloodconnect local setup"
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ is required: https://nodejs.org/"; exit 1; }

if [ ! -f "$ROOT/server/.env" ]; then
  cp "$ROOT/server/.env.example" "$ROOT/server/.env"
  echo "Created server/.env from .env.example. Update DATABASE_URL if your MySQL password differs."
fi

echo "==> Installing backend dependencies..."
cd "$ROOT/server"
npm install
npx prisma generate

echo "==> Pushing schema to MySQL and seeding demo accounts..."
if npx prisma db push; then
  npm run seed
else
  echo "Could not push schema yet. Ensure MySQL is running and DATABASE_URL in server/.env is correct."
fi

echo "==> Installing frontend dependencies..."
cd "$ROOT/client"
npm install

echo ""
echo "Setup complete!"
echo "Terminal 1 (Backend):  cd server && npm run dev"
echo "Terminal 2 (Frontend): cd client && npm run dev"
echo "Open: http://localhost:5173"

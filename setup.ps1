# Bloodconnect | Online blood donation management system — Windows Setup Script
# Usage: Right-click -> Run with PowerShell, or run: .\setup.ps1
$ErrorActionPreference = "Stop"

Write-Host "==> Bloodconnect local setup" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js 20+ is required. Install from https://nodejs.org/"
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Server env
$serverEnv = Join-Path $root "server\.env"
if (-not (Test-Path $serverEnv)) {
  Copy-Item (Join-Path $root "server\.env.example") $serverEnv
  Write-Host "Created server\.env from .env.example." -ForegroundColor Yellow
  Write-Host "Please verify DATABASE_URL in server\.env before running Prisma if your MySQL password differs." -ForegroundColor Yellow
}

# 2. Install server deps & Prisma
Write-Host "==> Installing backend dependencies..." -ForegroundColor Cyan
Set-Location (Join-Path $root "server")
npm install
npx prisma generate

Write-Host "==> Pushing schema to MySQL and seeding demo accounts..." -ForegroundColor Cyan
npx prisma db push
if ($LASTEXITCODE -eq 0) {
  npm run seed
} else {
  Write-Host "Could not push schema yet. Make sure MySQL is running and DATABASE_URL in server\.env is correct, then re-run: npx prisma db push && npm run seed" -ForegroundColor Yellow
}

# 3. Install client deps
Write-Host "==> Installing frontend dependencies..." -ForegroundColor Cyan
Set-Location (Join-Path $root "client")
npm install

Set-Location $root
Write-Host ""
Write-Host "Setup complete!" -ForegroundColor Green
Write-Host "Terminal 1 (Backend):  cd server; npm run dev"
Write-Host "Terminal 2 (Frontend): cd client; npm run dev"
Write-Host "Open: http://localhost:5173"

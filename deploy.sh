#!/bin/bash
# Farimax Deploy Script
# Deploys frontend to Vercel and backend to Railway

set -e

echo "=== Farimax Controle de Processos — Deploy ==="
echo ""

# Check prerequisites
command -v vercel >/dev/null 2>&1 || { echo "ERROR: Vercel CLI not found. Install: npm i -g vercel"; exit 1; }
command -v railway >/dev/null 2>&1 || { echo "NOTE: Railway CLI not found. Install: npm i -g @railway/cli"; exit 1; }

FRONTEND_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$FRONTEND_DIR/server"

echo "Frontend dir: $FRONTEND_DIR"
echo "Backend dir:  $BACKEND_DIR"
echo ""

# ─── Step 1: Build & Deploy Frontend to Vercel ─────────────────────────────────
echo "📦 Building frontend..."
cd "$FRONTEND_DIR"
npm run build

echo ""
echo "🚀 Deploying frontend to Vercel..."
vercel --prod --yes

# Get the deployment URL
FRONTEND_URL=$(vercel ls --prod 2>/dev/null | head -1 | awk '{print $2}')
echo "✅ Frontend deployed to: $FRONTEND_URL"

# ─── Step 2: Deploy Backend to Railway ──────────────────────────────────────────
echo ""
echo "🚀 Deploying backend to Railway..."
cd "$BACKEND_DIR"

# Set environment variables on Railway
echo "⚙️  Setting environment variables..."
railway variables set "CLIENT_ORIGIN=$FRONTEND_URL" || true

# Deploy
railway up

echo ""
echo "=== Deploy Complete ==="
echo "Frontend: $FRONTEND_URL"
echo "Backend:  Check Railway dashboard for URL"
echo ""
echo "⚠️  IMPORTANT: Update VITE_API_URL and VITE_SOCKET_URL in Vercel dashboard"
echo "    to point to your Railway backend URL."
echo ""
echo "Then redeploy frontend: vercel --prod"
#!/bin/bash
# WhatsApp Helper — Setup Script
# Run this on your Hostinger VPS with Docker installed

set -e

echo "=== WhatsApp Helper Setup ==="

# 1. Check Docker
if ! command -v docker &> /dev/null; then
    echo "ERROR: Docker not found. Install Docker first."
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "ERROR: Docker Compose not found. Install Docker Compose first."
    exit 1
fi

echo "✓ Docker found"

# 2. Create .env from example if it doesn't exist
if [ ! -f .env ]; then
    cp .env.example .env
    echo ""
    echo "⚠️  Created .env from .env.example"
    echo "   Edit .env with your actual credentials before continuing:"
    echo "   - DB_PASSWORD: choose a strong password"
    echo "   - EVOLUTION_API_KEY: generate a random key"
    echo "   - WORKER_API_KEY: generate a random key (dashboard uses this)"
    echo "   - OPENAI_API_KEY: your OpenAI API key (for embeddings)"
    echo "   - AI_GATEWAY_API_KEY: your Vercel AI Gateway key (or OpenAI key)"
    echo ""
    echo "   Run this script again after editing .env"
    exit 0
fi

echo "✓ .env exists"

# 3. Build worker
echo "Building worker..."
cd worker
npm ci
npm run build
cd ..
echo "✓ Worker built"

# 4. Start services
echo "Starting Docker services..."
docker compose up -d
echo "✓ Services started"

# 5. Wait for Postgres to be ready
echo "Waiting for PostgreSQL..."
for i in {1..30}; do
    if docker compose exec -T postgres pg_isready -U "${DB_USER:-whats}" &> /dev/null; then
        echo "✓ PostgreSQL ready"
        break
    fi
    sleep 1
done

# 6. Health check
echo "Checking worker health..."
sleep 5
if curl -sf http://localhost:3001/health > /dev/null; then
    echo "✓ Worker healthy"
else
    echo "⚠️  Worker not responding yet. Check logs: docker compose logs worker"
fi

echo ""
echo "=== Setup Complete ==="
echo ""
echo "Next steps:"
echo "1. Open Evolution API dashboard: http://localhost:8080"
echo "2. Create an instance named 'whats-helper'"
echo "3. Connect your WhatsApp by scanning the QR code"
echo "4. Set webhook URL to: http://worker:3001/webhook/evolution"
echo "5. Deploy dashboard to Vercel: cd dashboard && vercel --prod"
echo "6. Set Vercel env vars: WORKER_URL=https://your-domain:3001, WORKER_API_KEY=your-key"

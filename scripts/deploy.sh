#!/bin/bash

# Script de deployment
set -e

ENV=${1:-staging}

echo "🚀 Deploying to $ENV..."

if [ "$ENV" = "production" ]; then
  echo "⚠️  DEPLOYING TO PRODUCTION"
  read -p "Are you sure? (yes/no): " confirm
  if [ "$confirm" != "yes" ]; then
    echo "Deployment cancelled"
    exit 0
  fi
fi

# Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# Build images
echo "🏗️  Building Docker images..."
docker-compose -f docker-compose.prod.yml build

# Stop old containers
echo "🛑 Stopping old containers..."
docker-compose -f docker-compose.prod.yml down

# Run migrations
echo "🗄️  Running database migrations..."
docker-compose -f docker-compose.prod.yml run --rm auth-service npm run migrate

# Start services
echo "▶️  Starting services..."
docker-compose -f docker-compose.prod.yml up -d

# Health check
echo "🏥 Running health checks..."
sleep 10

if curl -f http://localhost/health; then
  echo "✅ Deployment successful!"
else
  echo "❌ Health check failed!"
  exit 1
fi

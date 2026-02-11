#!/bin/bash

# Script para corregir Dockerfiles temporalmente
SERVICES=(
  "gateway"
  "auth-service"
  "order-service"
  "user-service"
  "inventory-service"
  "production-service"
  "logistics-service"
  "notification-service"
)

for service in "${SERVICES[@]}"; do
  if [ -f "services/$service/Dockerfile" ]; then
    echo "Corrigiendo services/$service/Dockerfile..."
    sed -i 's/npm ci --only=production/npm install --production/g' "services/$service/Dockerfile"
  fi
done

echo "✅ Dockerfiles corregidos"

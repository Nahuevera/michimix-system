#!/bin/bash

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
  cat > "services/$service/Dockerfile" << 'DOCKERFILE'
FROM node:18-alpine

WORKDIR /app

# Copiar package files
COPY package*.json ./

# Instalar dependencias
# Usar npm install si no existe package-lock.json
RUN if [ -f package-lock.json ]; then \
      npm ci --only=production; \
    else \
      npm install --production; \
    fi

# Copiar código fuente
COPY . .

# Exponer puerto
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Comando de inicio
CMD ["npm", "start"]
DOCKERFILE

  echo "✓ Actualizado services/$service/Dockerfile"
done

echo "✅ Todos los Dockerfiles actualizados"

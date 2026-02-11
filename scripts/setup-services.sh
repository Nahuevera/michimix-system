#!/bin/bash

# Script para inicializar todos los microservicios
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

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

echo -e "${BLUE}Inicializando microservicios...${NC}"

for service in "${SERVICES[@]}"; do
  echo -e "${BLUE}📦 Configurando $service...${NC}"
  
  cd "services/$service"
  
  # Crear package.json
  npm init -y
  
  # Instalar dependencias comunes
  npm install express cors dotenv
  npm install --save-dev nodemon jest supertest eslint
  
  # Crear estructura
  mkdir -p src/{config,controllers,models,routes,middlewares,services,utils}
  mkdir -p tests
  
  # Crear Dockerfile
  cat > Dockerfile << 'DOCKERFILE'
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
DOCKERFILE

  # Crear .dockerignore
  cat > .dockerignore << 'DOCKERIGNORE'
node_modules
npm-debug.log
.env
.git
.gitignore
README.md
tests
DOCKERIGNORE

  echo -e "${GREEN}✓ $service configurado${NC}"
  cd ../..
done

echo -e "${GREEN}✓ Todos los servicios inicializados${NC}"

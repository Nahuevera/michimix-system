#!/bin/bash

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}íº€ Inicializando todos los servicios...${NC}"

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
  SERVICE_DIR="services/$service"
  
  echo -e "${BLUE}í³¦ Configurando $service...${NC}"
  
  cd "$SERVICE_DIR"
  
  # Si no existe package.json, crear uno bÃ¡sico
  if [ ! -f "package.json" ]; then
    cat > package.json << PACKAGE
{
  "name": "$service",
  "version": "1.0.0",
  "description": "$service microservice",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1"
  }
}
PACKAGE
  fi
  
  # Si no existe src/app.js, crear uno bÃ¡sico
  if [ ! -f "src/app.js" ]; then
    mkdir -p src
    cat > src/app.js << 'APP'
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    service: process.env.npm_package_name,
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({ 
    message: 'Service is running',
    service: process.env.npm_package_name
  });
});

app.listen(PORT, () => {
  console.log(`Service listening on port ${PORT}`);
});

module.exports = app;
APP
  fi
  
  # Instalar dependencias y generar package-lock.json
  echo "  í³¥ Instalando dependencias..."
  npm install --package-lock-only
  
  # Si queremos instalar completo (para desarrollo local)
  # npm install
  
  echo -e "${GREEN}  âœ“ $service configurado${NC}"
  cd ../..
done

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}âœ… Todos los servicios inicializados${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}Ahora puedes ejecutar:${NC}"
echo "  docker-compose up --build"

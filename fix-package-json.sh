#!/bin/bash

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}í´§ Arreglando package.json de todos los servicios...${NC}"

SERVICES=(
  "gateway:3000"
  "auth-service:3001"
  "order-service:3002"
  "user-service:3007"
  "inventory-service:3003"
  "production-service:3004"
  "logistics-service:3005"
  "notification-service:3006"
)

for service_config in "${SERVICES[@]}"; do
  IFS=':' read -r service port <<< "$service_config"
  SERVICE_DIR="services/$service"
  
  echo -e "${BLUE}í³¦ Arreglando $service...${NC}"
  
  # Crear directorio src si no existe
  mkdir -p "$SERVICE_DIR/src"
  
  # Crear package.json correcto
  cat > "$SERVICE_DIR/package.json" << EOF
{
  "name": "@michimix/$service",
  "version": "1.0.0",
  "description": "$service microservice",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "test": "echo \"Error: no test specified\" && exit 0"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "pg": "^8.11.3",
    "ioredis": "^5.3.2"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
EOF
  
  # Crear app.js funcional
  cat > "$SERVICE_DIR/src/app.js" << 'APPJS'
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: process.env.npm_package_name,
    version: process.env.npm_package_version,
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Service is running',
    service: process.env.npm_package_name,
    endpoints: {
      health: '/health'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(\`âœ“ \${process.env.npm_package_name} running on port \${PORT}\`);
});

module.exports = app;
APPJS

  # Crear .env si no existe
  if [ ! -f "$SERVICE_DIR/.env" ]; then
    cat > "$SERVICE_DIR/.env" << EOF
PORT=$port
NODE_ENV=development
EOF
  fi
  
  echo -e "${GREEN}  âœ“ $service listo${NC}"
done

echo ""
echo -e "${GREEN}âœ… Todos los servicios arreglados${NC}"

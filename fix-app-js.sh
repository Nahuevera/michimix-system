#!/bin/bash

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}í´§ Arreglando app.js en todos los servicios...${NC}"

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
  
  echo -e "${BLUE}â†’ Arreglando $service...${NC}"
  
  mkdir -p "$SERVICE_DIR/src"
  
  # Crear app.js SIN problemas de escape
  cat > "$SERVICE_DIR/src/app.js" << 'EOF'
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
    service: process.env.npm_package_name || 'unknown',
    port: PORT,
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Service running',
    service: process.env.npm_package_name || 'unknown'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('Service running on port ' + PORT);
});
EOF
  
  echo -e "${GREEN}  âœ“ $service${NC}"
done

echo ""
echo -e "${GREEN}âœ… Todos los app.js arreglados${NC}"

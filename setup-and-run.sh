#!/bin/bash

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}╔═══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  MichiMix System - Setup & Run           ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════╝${NC}"
echo ""

# Verificar que estamos en el directorio correcto
if [ ! -f "docker-compose.yml" ]; then
  echo -e "${RED}❌ Error: docker-compose.yml no encontrado${NC}"
  echo "Asegúrate de estar en el directorio michimix-system"
  exit 1
fi

# 1. Detener servicios existentes
echo -e "${YELLOW}��� Deteniendo servicios existentes...${NC}"
docker-compose down 2>/dev/null || true
echo ""

# 2. Configurar cada servicio
echo -e "${BLUE}��� Configurando servicios...${NC}"

declare -A SERVICES=(
  ["gateway"]="3000"
  ["auth-service"]="3001"
  ["order-service"]="3002"
  ["user-service"]="3007"
  ["inventory-service"]="3003"
  ["production-service"]="3004"
  ["logistics-service"]="3005"
  ["notification-service"]="3006"
)

for service in "${!SERVICES[@]}"; do
  port="${SERVICES[$service]}"
  SERVICE_DIR="services/$service"
  
  echo -e "  ${BLUE}→ $service (puerto $port)${NC}"
  
  mkdir -p "$SERVICE_DIR/src"
  
  # package.json
  cat > "$SERVICE_DIR/package.json" << EOF
{
  "name": "@michimix/$service",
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
EOF

  # app.js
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
  console.log(\`Service running on port \${PORT}\`);
});
EOF

  # .env
  echo "PORT=$port" > "$SERVICE_DIR/.env"
  echo "NODE_ENV=development" >> "$SERVICE_DIR/.env"
  
  echo -e "    ${GREEN}✓${NC}"
done

echo ""
echo -e "${GREEN}✅ Configuración completada${NC}"
echo ""

# 3. Levantar servicios
echo -e "${BLUE}��� Levantando servicios con Docker Compose...${NC}"
echo ""

docker-compose up --build -d

echo ""
echo -e "${BLUE}⏳ Esperando que los servicios estén listos...${NC}"
sleep 10

# 4. Verificar servicios
echo ""
echo -e "${BLUE}��� Verificando estado de servicios...${NC}"
echo ""

docker-compose ps

echo ""
echo -e "${BLUE}��� Probando health checks...${NC}"
echo ""

# Verificar infraestructura
services_to_check=(
  "3000:Gateway"
  "3001:Auth"
  "3002:Order"
  "3003:Inventory"
  "3004:Production"
  "3005:Logistics"
  "3006:Notification"
  "3007:User"
)

for service_config in "${services_to_check[@]}"; do
  IFS=':' read -r port name <<< "$service_config"
  
  if curl -s "http://localhost:$port/health" > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓${NC} $name Service (http://localhost:$port)"
  else
    echo -e "  ${RED}✗${NC} $name Service (http://localhost:$port) - No responde"
  fi
done

echo ""
echo -e "${BLUE}���️  Base de datos:${NC}"
echo -e "  PostgreSQL: ${GREEN}http://localhost:5432${NC}"
echo -e "  pgAdmin:    ${GREEN}http://localhost:5050${NC}"
echo -e "  Redis:      ${GREEN}http://localhost:6379${NC}"

echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✅ Sistema MichiMix está corriendo!     ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}��� Comandos útiles:${NC}"
echo -e "  Ver logs:        ${YELLOW}docker-compose logs -f${NC}"
echo -e "  Ver un servicio: ${YELLOW}docker-compose logs -f auth-service${NC}"
echo -e "  Detener todo:    ${YELLOW}docker-compose down${NC}"
echo -e "  Reiniciar:       ${YELLOW}docker-compose restart${NC}"
echo ""
echo -e "${BLUE}��� Probar servicios:${NC}"
echo -e "  ${YELLOW}curl http://localhost:3000/health${NC}  # Gateway"
echo -e "  ${YELLOW}curl http://localhost:3001/health${NC}  # Auth"
echo -e "  ${YELLOW}curl http://localhost:5050${NC}         # pgAdmin"
echo ""

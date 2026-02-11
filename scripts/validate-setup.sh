#!/bin/bash

# Script de validación del setup
set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "🔍 Validando setup del proyecto..."

# Función para verificar comando
check_command() {
  if command -v $1 &> /dev/null; then
    echo -e "${GREEN}✓${NC} $1 está instalado"
  else
    echo -e "${RED}✗${NC} $1 NO está instalado"
    return 1
  fi
}

# Función para verificar puerto disponible
check_port() {
  if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠${NC} Puerto $1 está en uso"
    return 1
  else
    echo -e "${GREEN}✓${NC} Puerto $1 disponible"
  fi
}

# Verificar comandos necesarios
echo -e "\n📋 Verificando dependencias del sistema..."
check_command node
check_command npm
check_command docker
check_command docker-compose
check_command git

# Verificar versión de Node
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -ge 18 ]; then
  echo -e "${GREEN}✓${NC} Node.js versión correcta (>= 18)"
else
  echo -e "${RED}✗${NC} Node.js versión incorrecta (requiere >= 18)"
fi

# Verificar estructura de directorios
echo -e "\n📁 Verificando estructura de directorios..."
REQUIRED_DIRS=(
  "services/gateway"
  "services/auth-service"
  "services/order-service"
  "services/user-service"
  "services/inventory-service"
  "services/production-service"
  "services/logistics-service"
  "services/notification-service"
  "frontend/web-app"
  "shared/types"
  "shared/utils"
  "shared/constants"
  "database/migrations"
  "docs/api"
  "infrastructure/docker"
)

for dir in "${REQUIRED_DIRS[@]}"; do
  if [ -d "$dir" ]; then
    echo -e "${GREEN}✓${NC} $dir existe"
  else
    echo -e "${RED}✗${NC} $dir NO existe"
  fi
done

# Verificar archivos importantes
echo -e "\n📄 Verificando archivos de configuración..."
REQUIRED_FILES=(
  "package.json"
  "docker-compose.yml"
  ".gitignore"
  ".env.example"
  "README.md"
  "database/init.sql"
  "Makefile"
)

for file in "${REQUIRED_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo -e "${GREEN}✓${NC} $file existe"
  else
    echo -e "${RED}✗${NC} $file NO existe"
  fi
done

# Verificar puertos disponibles
echo -e "\n🔌 Verificando puertos..."
PORTS=(3000 3001 3002 3003 3004 3005 3006 3007 5432 6379 5050)

for port in "${PORTS[@]}"; do
  check_port $port || true
done

# Verificar .env
echo -e "\n🔐 Verificando variables de entorno..."
if [ -f ".env" ]; then
  echo -e "${GREEN}✓${NC} Archivo .env existe"
  
  # Verificar variables críticas
  source .env
  
  if [ -z "$JWT_SECRET" ]; then
    echo -e "${RED}✗${NC} JWT_SECRET no está configurado"
  else
    echo -e "${GREEN}✓${NC} JWT_SECRET configurado"
  fi
  
  if [ -z "$DB_PASSWORD" ]; then
    echo -e "${YELLOW}⚠${NC} DB_PASSWORD no está configurado"
  else
    echo -e "${GREEN}✓${NC} DB_PASSWORD configurado"
  fi
else
  echo -e "${YELLOW}⚠${NC} Archivo .env NO existe. Copiar desde .env.example"
fi

# Verificar Docker
echo -e "\n🐳 Verificando Docker..."
if docker ps &> /dev/null; then
  echo -e "${GREEN}✓${NC} Docker daemon está corriendo"
else
  echo -e "${RED}✗${NC} Docker daemon NO está corriendo"
fi

# Resumen
echo -e "\n${GREEN}✅ Validación completada${NC}"
echo -e "\nPróximos pasos:"
echo -e "1. ${YELLOW}cp .env.example .env${NC} (si no existe)"
echo -e "2. ${YELLOW}Editar .env con tus configuraciones${NC}"
echo -e "3. ${YELLOW}make install${NC} (instalar dependencias)"
echo -e "4. ${YELLOW}./scripts/setup-services.sh${NC} (inicializar servicios)"
echo -e "5. ${YELLOW}make dev${NC} (levantar el sistema)"

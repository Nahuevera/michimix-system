#!/bin/bash

# Script de Pruebas Manual del Auth Service
# Ejecutar desde: michimix-system/

BASE_URL="http://localhost:3001"

echo "======================================"
echo "  Auth Service - Pruebas Manuales"
echo "======================================"
echo ""

# Colores (compatibles con Windows)
GREEN="[92m"
BLUE="[94m"
YELLOW="[93m"
RED="[91m"
NC="[0m"

# Función para verificar curl
if ! command -v curl &> /dev/null; then
    echo "ERROR: curl no está instalado"
    exit 1
fi

# 1. Health Check
echo "${BLUE}1. Probando Health Check...${NC}"
curl -s "$BASE_URL/health" | python -m json.tool 2>/dev/null || curl -s "$BASE_URL/health"
echo ""
echo ""

# 2. Registrar Usuario
echo "${BLUE}2. Registrando nuevo usuario...${NC}"
TIMESTAMP=$(date +%s)
EMAIL="test-${TIMESTAMP}@example.com"

REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$EMAIL\",
    \"password\": \"password123\",
    \"role\": \"SELLER\"
  }")

echo "$REGISTER_RESPONSE" | python -m json.tool 2>/dev/null || echo "$REGISTER_RESPONSE"
echo ""

# Extraer tokens (requiere jq o python)
if command -v python &> /dev/null; then
    ACCESS_TOKEN=$(echo "$REGISTER_RESPONSE" | python -c "import sys, json; print(json.load(sys.stdin).get('data', {}).get('accessToken', ''))" 2>/dev/null)
    REFRESH_TOKEN=$(echo "$REGISTER_RESPONSE" | python -c "import sys, json; print(json.load(sys.stdin).get('data', {}).get('refreshToken', ''))" 2>/dev/null)
else
    echo "NOTA: Instala jq o python para extraer tokens automáticamente"
    echo "Copia el accessToken manualmente para las siguientes pruebas"
fi

echo ""
echo "Email registrado: $EMAIL"
echo ""

# 3. Login
echo "${BLUE}3. Probando Login...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$EMAIL\",
    \"password\": \"password123\"
  }")

echo "$LOGIN_RESPONSE" | python -m json.tool 2>/dev/null || echo "$LOGIN_RESPONSE"
echo ""
echo ""

# 4. Obtener perfil (si tenemos token)
if [ -n "$ACCESS_TOKEN" ]; then
    echo "${BLUE}4. Obteniendo perfil del usuario...${NC}"
    curl -s "$BASE_URL/api/auth/me" \
      -H "Authorization: Bearer $ACCESS_TOKEN" | python -m json.tool 2>/dev/null || curl -s "$BASE_URL/api/auth/me" -H "Authorization: Bearer $ACCESS_TOKEN"
    echo ""
    echo ""
else
    echo "${YELLOW}Saltando prueba de perfil (token no disponible)${NC}"
    echo ""
fi

# 5. Refresh Token
if [ -n "$REFRESH_TOKEN" ]; then
    echo "${BLUE}5. Renovando Access Token...${NC}"
    curl -s -X POST "$BASE_URL/api/auth/refresh" \
      -H "Content-Type: application/json" \
      -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}" | python -m json.tool 2>/dev/null || curl -s -X POST "$BASE_URL/api/auth/refresh" -H "Content-Type: application/json" -d "{\"refreshToken\": \"$REFRESH_TOKEN\"}"
    echo ""
    echo ""
fi

# 6. Validaciones
echo "${BLUE}6. Probando validaciones (deben fallar)...${NC}"
echo ""
echo "  -> Email inválido:"
curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email": "invalid-email", "password": "password123"}' | python -m json.tool 2>/dev/null || echo "(ver respuesta arriba)"
echo ""
echo ""

echo "  -> Contraseña muy corta:"
curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "123"}' | python -m json.tool 2>/dev/null || echo "(ver respuesta arriba)"
echo ""
echo ""

echo "======================================"
echo "  Pruebas Completadas"
echo "======================================"
echo ""
echo "NOTA: Para pruebas más completas, ejecuta:"
echo "  cd services/auth-service"
echo "  npm test"
echo ""
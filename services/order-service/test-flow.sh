#!/bin/bash

echo "=========================================="
echo "��� PRUEBA COMPLETA DEL SISTEMA MICHIMIX"
echo "=========================================="
echo ""

BASE_URL_AUTH="http://localhost:3001/api/auth"
BASE_URL_ORDERS="http://localhost:3002/api"

# Colores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}PASO 1: Registro de usuario${NC}"
REGISTER_RESPONSE=$(curl -s -X POST $BASE_URL_AUTH/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "vendedor@michimix.com",
    "password": "password123",
    "role": "SELLER"
  }')

echo $REGISTER_RESPONSE | jq '.'
echo ""

echo -e "${YELLOW}PASO 2: Login${NC}"
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL_AUTH/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "vendedor@michimix.com",
    "password": "password123"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
echo "Token: ${TOKEN:0:50}..."
echo ""

if [ "$TOKEN" = "null" ]; then
  echo -e "${RED}❌ Error al obtener token${NC}"
  exit 1
fi

echo -e "${YELLOW}PASO 3: Crear cliente${NC}"
CUSTOMER_RESPONSE=$(curl -s -X POST $BASE_URL_ORDERS/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Juan Pérez",
    "phone": "1234567890",
    "email": "juan@example.com",
    "address": "Calle Falsa 123",
    "city": "La Plata",
    "province": "Buenos Aires",
    "postal_code": "1900"
  }')

CUSTOMER_ID=$(echo $CUSTOMER_RESPONSE | jq -r '.id')
echo $CUSTOMER_RESPONSE | jq '.'
echo ""

echo -e "${YELLOW}PASO 4: Buscar clientes${NC}"
curl -s -X GET "$BASE_URL_ORDERS/customers/search?q=Juan" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

echo -e "${YELLOW}PASO 5: Crear orden${NC}"
ORDER_RESPONSE=$(curl -s -X POST $BASE_URL_ORDERS/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"customer_id\": \"$CUSTOMER_ID\",
    \"items\": [
      {
        \"product_id\": \"prod-test-001\",
        \"quantity\": 2,
        \"unit_price\": 1500.00,
        \"subtotal\": 3000.00
      }
    ],
    \"subtotal\": 3000.00,
    \"tax\": 0,
    \"shipping\": 500.00,
    \"total\": 3500.00
  }")

ORDER_ID=$(echo $ORDER_RESPONSE | jq -r '.order.id')
ORDER_NUMBER=$(echo $ORDER_RESPONSE | jq -r '.order.order_number')
echo $ORDER_RESPONSE | jq '.'
echo ""

echo -e "${YELLOW}PASO 6: Ver orden creada${NC}"
curl -s -X GET "$BASE_URL_ORDERS/orders/$ORDER_ID" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

echo -e "${YELLOW}PASO 7: Listar todas las órdenes${NC}"
curl -s -X GET "$BASE_URL_ORDERS/orders?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

echo -e "${YELLOW}PASO 8: Ver estadísticas${NC}"
curl -s -X GET "$BASE_URL_ORDERS/orders/stats" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

echo -e "${GREEN}✅ PRUEBA COMPLETA FINALIZADA${NC}"
echo ""
echo "Resumen:"
echo "  - Usuario: vendedor@michimix.com"
echo "  - Cliente ID: $CUSTOMER_ID"
echo "  - Orden ID: $ORDER_ID"
echo "  - Orden Número: $ORDER_NUMBER"

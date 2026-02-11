#!/bin/bash

echo "��� PRUEBA COMPLETA DEL SISTEMA MICHIMIX"
echo "========================================"
echo ""

# IDs de productos
PRODUCT1="87a6597e-72fd-493d-8a89-8f4b8df5148f"
PRODUCT2="4c4c6075-1bd1-4ce2-90d1-e2db990f930f"

# 1. Login usuarios
echo "1️⃣  Login usuarios..."
ADMIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@michimix.com", "password": "admin123"}')
ADMIN_TOKEN=$(echo $ADMIN | grep -oP '"accessToken":"\K[^"]+')

SELLER=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "vendedor@michimix.com", "password": "password123"}')
SELLER_TOKEN=$(echo $SELLER | grep -oP '"accessToken":"\K[^"]+')
echo "✅ Tokens obtenidos"
echo ""

# 2. Vendedor crea cliente
echo "2️⃣  VENDEDOR: Crear cliente..."
CUSTOMER=$(curl -s -X POST http://localhost:3002/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d '{
    "name": "Empresa ABC SA",
    "phone": "2215554444",
    "email": "contacto@empresaabc.com",
    "address": "Av. Principal 500",
    "city": "La Plata",
    "province": "Buenos Aires"
  }')
CUSTOMER_ID=$(echo $CUSTOMER | grep -oP '"id":"\K[^"]+' | head -1)
echo "✅ Cliente: $CUSTOMER_ID"
echo ""

# 3. Vendedor crea orden
echo "3️⃣  VENDEDOR: Crear orden de venta..."
ORDER=$(curl -s -X POST http://localhost:3002/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d "{
    \"customer_id\": \"$CUSTOMER_ID\",
    \"items\": [
      {
        \"product_id\": \"$PRODUCT1\",
        \"quantity\": 10,
        \"unit_price\": 1500.00,
        \"subtotal\": 15000.00
      },
      {
        \"product_id\": \"$PRODUCT2\",
        \"quantity\": 5,
        \"unit_price\": 2500.00,
        \"subtotal\": 12500.00
      }
    ],
    \"subtotal\": 27500.00,
    \"tax\": 0,
    \"shipping\": 2500.00,
    \"total\": 30000.00
  }")
ORDER_ID=$(echo $ORDER | grep -oP '"id":"\K[^"]+' | head -1)
ORDER_NUMBER=$(echo $ORDER | grep -oP '"order_number":"\K[^"]+')
echo "✅ Orden: $ORDER_NUMBER"
echo ""

# 4. Admin aprueba orden
echo "4️⃣  ADMIN: Aprobar orden..."
curl -s -X PATCH "http://localhost:3002/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status": "APROBADO", "notes": "Orden aprobada - cliente confiable"}' > /dev/null
echo "✅ Orden aprobada"
echo ""

# 5. Admin crea orden de producción
echo "5️⃣  ADMIN: Crear orden de producción..."
PRODUCTION=$(curl -s -X POST http://localhost:3004/api/production-orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{
    \"order_id\": \"$ORDER_ID\",
    \"priority\": \"URGENT\",
    \"notes\": \"Orden urgente - cliente importante\"
  }")
PROD_ID=$(echo $PRODUCTION | grep -oP '"id":"\K[^"]+' | head -1)
echo "✅ Producción: $PROD_ID"
echo ""

# 6. Factory inicia producción
echo "6️⃣  FACTORY: Iniciar producción..."
curl -s -X PATCH "http://localhost:3004/api/production-orders/$PROD_ID/start" \
  -H "Authorization: Bearer $ADMIN_TOKEN" > /dev/null
echo "✅ Producción iniciada"
echo ""

# 7. Ver estado actual
echo "7️⃣  ESTADO ACTUAL DEL SISTEMA:"
echo ""
echo "   ��� Estadísticas de Órdenes:"
curl -s -X GET "http://localhost:3002/api/orders/stats" \
  -H "Authorization: Bearer $SELLER_TOKEN"
echo ""
echo ""
echo "   ��� Estadísticas de Producción:"
curl -s -X GET "http://localhost:3004/api/production-orders/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""
echo "   ��� Estadísticas de Inventario:"
curl -s -X GET "http://localhost:3003/api/products/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

# 8. Ver logs de producción
echo "8️⃣  LOGS DE PRODUCCIÓN:"
curl -s -X GET "http://localhost:3004/api/production-orders/$PROD_ID/logs" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | grep -oP '"action":"\K[^"]+' | head -5
echo ""
echo ""

echo "✅ FLUJO COMPLETO EJECUTADO"
echo ""
echo "��� Resumen:"
echo "  Cliente: $CUSTOMER_ID"
echo "  Orden: $ORDER_NUMBER"
echo "  Producción: $PROD_ID"
echo ""
echo "��� Interfaces disponibles:"
echo "  - phpMyAdmin: http://localhost:8080"
echo "  - Auth API: http://localhost:3001"
echo "  - Orders API: http://localhost:3002"
echo "  - Inventory API: http://localhost:3003"
echo "  - Factory API: http://localhost:3004"

#!/bin/bash

echo "��� FLUJO COMPLETO - DE ORDEN A PRODUCCIÓN"
echo "=========================================="
echo ""

# IDs de productos existentes
PRODUCT1_ID="87a6597e-72fd-493d-8a89-8f4b8df5148f"
PRODUCT2_ID="4c4c6075-1bd1-4ce2-90d1-e2db990f930f"

# 1. Login usuarios
echo "1️⃣  Login usuarios..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@michimix.com", "password": "admin123"}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -oP '"accessToken":"\K[^"]+')

SELLER_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "vendedor@michimix.com", "password": "password123"}')
SELLER_TOKEN=$(echo $SELLER_LOGIN | grep -oP '"accessToken":"\K[^"]+')
echo "✅ Tokens obtenidos"
echo ""

# 2. Crear cliente
echo "2️⃣  Creando cliente..."
CUSTOMER=$(curl -s -X POST http://localhost:3002/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d '{
    "name": "Cliente Workflow Test",
    "phone": "2215558888",
    "email": "workflow@example.com",
    "address": "Calle Test 789",
    "city": "La Plata",
    "province": "Buenos Aires"
  }')
CUSTOMER_ID=$(echo $CUSTOMER | grep -oP '"id":"\K[^"]+' | head -1)
echo "✅ Cliente: $CUSTOMER_ID"
echo ""

# 3. Crear orden
echo "3️⃣  Creando orden..."
ORDER=$(curl -s -X POST http://localhost:3002/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d "{
    \"customer_id\": \"$CUSTOMER_ID\",
    \"items\": [
      {
        \"product_id\": \"$PRODUCT1_ID\",
        \"quantity\": 3,
        \"unit_price\": 1500.00,
        \"subtotal\": 4500.00
      }
    ],
    \"subtotal\": 4500.00,
    \"tax\": 0,
    \"shipping\": 500.00,
    \"total\": 5000.00
  }")
ORDER_ID=$(echo $ORDER | grep -oP '"id":"\K[^"]+' | head -1)
ORDER_NUMBER=$(echo $ORDER | grep -oP '"order_number":"\K[^"]+')
echo "✅ Orden: $ORDER_NUMBER ($ORDER_ID)"
echo ""

# 4. Aprobar orden
echo "4️⃣  Aprobando orden (ADMIN)..."
APPROVE=$(curl -s -X PATCH "http://localhost:3002/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status": "APROBADO", "notes": "Orden aprobada para producción"}')
echo "✅ Orden aprobada"
echo ""

# 5. Crear orden de producción
echo "5️⃣  Creando orden de producción (ADMIN)..."
PRODUCTION=$(curl -s -X POST http://localhost:3004/api/production-orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{
    \"order_id\": \"$ORDER_ID\",
    \"priority\": \"HIGH\",
    \"notes\": \"Producción de prueba automatizada\"
  }")

# Extraer ID con más cuidado
PRODUCTION_ID=$(echo $PRODUCTION | grep -oP '"productionOrder":\{"id":"\K[^"]+' | head -1)

if [ -z "$PRODUCTION_ID" ]; then
  # Intentar otra forma de extraer
  PRODUCTION_ID=$(echo $PRODUCTION | grep -oP '"id":"\K[^"]+' | head -1)
fi

if [ -z "$PRODUCTION_ID" ]; then
  echo "❌ Error al crear orden de producción"
  echo "$PRODUCTION"
  exit 1
fi

echo "✅ Orden producción: $PRODUCTION_ID"
echo ""

# 6. Ver detalle de orden de producción
echo "6️⃣  Detalle de orden de producción:"
DETAIL=$(curl -s -X GET "http://localhost:3004/api/production-orders/$PRODUCTION_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
echo "$DETAIL" | head -30
echo ""

# 7. Iniciar producción
echo "7️⃣  Iniciando producción..."
START=$(curl -s -X PATCH "http://localhost:3004/api/production-orders/$PRODUCTION_ID/start" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
echo "✅ Producción iniciada"
echo ""

# 8. Ver estadísticas
echo "8️⃣  Estadísticas:"
echo ""
echo "��� Inventario:"
curl -s -X GET "http://localhost:3003/api/products/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""
echo "��� Órdenes:"
curl -s -X GET "http://localhost:3002/api/orders/stats" \
  -H "Authorization: Bearer $SELLER_TOKEN"
echo ""
echo ""
echo "��� Producción:"
curl -s -X GET "http://localhost:3004/api/production-orders/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

# 9. Ver logs
echo "9️⃣  Logs de producción:"
curl -s -X GET "http://localhost:3004/api/production-orders/$PRODUCTION_ID/logs" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | head -20
echo ""
echo ""

echo "✅ FLUJO COMPLETADO"
echo ""
echo "��� Resumen:"
echo "  Cliente: $CUSTOMER_ID"
echo "  Orden: $ORDER_NUMBER ($ORDER_ID)"
echo "  Producción: $PRODUCTION_ID"
echo ""
echo "��� Ver en: http://localhost:8080"

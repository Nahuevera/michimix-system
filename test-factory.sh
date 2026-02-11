#!/bin/bash

echo "��� PRUEBA COMPLETA - FACTORY SERVICE"
echo "===================================="
echo ""

# Variables
PRODUCT1_ID="87a6597e-72fd-493d-8a89-8f4b8df5148f"
PRODUCT2_ID="4c4c6075-1bd1-4ce2-90d1-e2db990f930f"

# 1. Login ADMIN
echo "1️⃣  Login ADMIN..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@michimix.com", "password": "admin123"}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -oP '"accessToken":"\K[^"]+')
echo "✅ Token obtenido"
echo ""

# 2. Login SELLER
echo "2️⃣  Login SELLER..."
SELLER_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "vendedor@michimix.com", "password": "password123"}')
SELLER_TOKEN=$(echo $SELLER_LOGIN | grep -oP '"accessToken":"\K[^"]+')
echo "✅ Token obtenido"
echo ""

# 3. Crear cliente y orden
echo "3️⃣  Creando cliente y orden..."
CUSTOMER=$(curl -s -X POST http://localhost:3002/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d '{
    "name": "Cliente Producción",
    "phone": "2215559999",
    "email": "produccion@example.com",
    "address": "Calle Producción 123",
    "city": "La Plata",
    "province": "Buenos Aires"
  }')
CUSTOMER_ID=$(echo $CUSTOMER | grep -oP '"id":"\K[^"]+' | head -1)

ORDER=$(curl -s -X POST http://localhost:3002/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d "{
    \"customer_id\": \"$CUSTOMER_ID\",
    \"items\": [
      {
        \"product_id\": \"$PRODUCT1_ID\",
        \"quantity\": 5,
        \"unit_price\": 1500.00,
        \"subtotal\": 7500.00
      },
      {
        \"product_id\": \"$PRODUCT2_ID\",
        \"quantity\": 3,
        \"unit_price\": 2500.00,
        \"subtotal\": 7500.00
      }
    ],
    \"subtotal\": 15000.00,
    \"tax\": 0,
    \"shipping\": 1500.00,
    \"total\": 16500.00
  }")
ORDER_ID=$(echo $ORDER | grep -oP '"id":"\K[^"]+' | head -1)
ORDER_NUMBER=$(echo $ORDER | grep -oP '"order_number":"\K[^"]+')
echo "✅ Orden creada: $ORDER_NUMBER"
echo ""

# 4. Aprobar la orden (como ADMIN)
echo "4️⃣  Aprobando orden..."
curl -s -X PATCH "http://localhost:3002/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status": "APROBADO"}' > /dev/null
echo "✅ Orden aprobada"
echo ""

# 5. Crear orden de producción
echo "5️⃣  Creando orden de producción..."
PRODUCTION=$(curl -s -X POST http://localhost:3004/api/production-orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{
    \"order_id\": \"$ORDER_ID\",
    \"priority\": \"HIGH\",
    \"notes\": \"Orden urgente para cliente importante\"
  }")
PRODUCTION_ID=$(echo $PRODUCTION | grep -oP '"id":"\K[^"]+' | head -1)
echo "✅ Orden de producción creada: $PRODUCTION_ID"
echo ""

# 6. Ver orden de producción
echo "6️⃣  Detalle de orden de producción:"
curl -s -X GET "http://localhost:3004/api/production-orders/$PRODUCTION_ID" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | head -20
echo ""
echo ""

# 7. Iniciar producción
echo "7️⃣  Iniciando producción..."
curl -s -X PATCH "http://localhost:3004/api/production-orders/$PRODUCTION_ID/start" \
  -H "Authorization: Bearer $ADMIN_TOKEN" > /dev/null
echo "✅ Producción iniciada"
echo ""

# 8. Listar órdenes de producción
echo "8️⃣  Órdenes de producción activas:"
curl -s -X GET "http://localhost:3004/api/production-orders?status=IN_PROGRESS" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | grep -oP '"order_number":"[^"]+"' | head -3
echo ""
echo ""

# 9. Ver estadísticas
echo "9️⃣  Estadísticas de producción:"
curl -s -X GET "http://localhost:3004/api/production-orders/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

# 10. Ver logs
echo "��� Logs de la orden:"
curl -s -X GET "http://localhost:3004/api/production-orders/$PRODUCTION_ID/logs" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | grep -oP '"action":"[^"]+"'
echo ""
echo ""

echo "✅ PRUEBA COMPLETADA"
echo ""
echo "��� IDs generados:"
echo "  - Order ID: $ORDER_ID"
echo "  - Order Number: $ORDER_NUMBER"
echo "  - Production ID: $PRODUCTION_ID"

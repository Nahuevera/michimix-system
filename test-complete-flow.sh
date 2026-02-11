#!/bin/bash

echo "ÌæØ FLUJO COMPLETO - MICHIMIX SYSTEM"
echo "===================================="
echo ""

# Variables
PRODUCT1_ID="87a6597e-72fd-493d-8a89-8f4b8df5148f"
PRODUCT2_ID="4c4c6075-1bd1-4ce2-90d1-e2db990f930f"

# 1. Login ADMIN
echo "1Ô∏è‚É£  Login ADMIN..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@michimix.com", "password": "admin123"}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -oP '"accessToken":"\K[^"]+')
echo "‚úÖ Token ADMIN obtenido"
echo ""

# 2. Login VENDEDOR
echo "2Ô∏è‚É£  Login VENDEDOR..."
SELLER_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "vendedor@michimix.com", "password": "password123"}')
SELLER_TOKEN=$(echo $SELLER_LOGIN | grep -oP '"accessToken":"\K[^"]+')
echo "‚úÖ Token VENDEDOR obtenido"
echo ""

# 3. Ver productos disponibles
echo "3Ô∏è‚É£  Productos disponibles:"
curl -s -X GET "http://localhost:3003/api/products" \
  -H "Authorization: Bearer $SELLER_TOKEN" | grep -oP '"name":"[^"]+"' | head -5
echo ""

# 4. Crear cliente
echo "4Ô∏è‚É£  Creando cliente..."
CUSTOMER=$(curl -s -X POST http://localhost:3002/api/customers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d '{
    "name": "Pedro Mart√≠nez",
    "phone": "2215551234",
    "email": "pedro.martinez@example.com",
    "address": "Calle 50 N¬∞ 567",
    "city": "La Plata",
    "province": "Buenos Aires",
    "postal_code": "1900"
  }')
CUSTOMER_ID=$(echo $CUSTOMER | grep -oP '"id":"\K[^"]+' | head -1)
echo "‚úÖ Cliente creado: $CUSTOMER_ID"
echo ""

# 5. Crear orden
echo "5Ô∏è‚É£  Creando orden..."
ORDER=$(curl -s -X POST http://localhost:3002/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $SELLER_TOKEN" \
  -d "{
    \"customer_id\": \"$CUSTOMER_ID\",
    \"items\": [
      {
        \"product_id\": \"$PRODUCT1_ID\",
        \"quantity\": 2,
        \"unit_price\": 1500.00,
        \"subtotal\": 3000.00
      },
      {
        \"product_id\": \"$PRODUCT2_ID\",
        \"quantity\": 1,
        \"unit_price\": 2500.00,
        \"subtotal\": 2500.00
      }
    ],
    \"subtotal\": 5500.00,
    \"tax\": 0,
    \"shipping\": 500.00,
    \"total\": 6000.00
  }")
ORDER_ID=$(echo $ORDER | grep -oP '"id":"\K[^"]+' | head -1)
ORDER_NUMBER=$(echo $ORDER | grep -oP '"order_number":"\K[^"]+')
echo "‚úÖ Orden creada: $ORDER_NUMBER ($ORDER_ID)"
echo ""

# 6. Actualizar stock (simular venta)
echo "6Ô∏è‚É£  Actualizando stock..."
curl -s -X PATCH "http://localhost:3003/api/products/$PRODUCT1_ID/stock" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"quantity": 2, "type": "SUBTRACT"}' > /dev/null
curl -s -X PATCH "http://localhost:3003/api/products/$PRODUCT2_ID/stock" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"quantity": 1, "type": "SUBTRACT"}' > /dev/null
echo "‚úÖ Stock actualizado"
echo ""

# 7. Ver estad√≠sticas
echo "7Ô∏è‚É£  Estad√≠sticas:"
echo ""
echo "  Ì≥¶ Inventario:"
curl -s -X GET "http://localhost:3003/api/products/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""
echo "  Ìªí √ìrdenes:"
curl -s -X GET "http://localhost:3002/api/orders/stats" \
  -H "Authorization: Bearer $SELLER_TOKEN"
echo ""
echo ""

# 8. Ver movimientos de inventario
echo "8Ô∏è‚É£  Movimientos de inventario (√∫ltimos):"
curl -s -X GET "http://localhost:3003/api/inventory-movements?limit=5" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | grep -oP '"type":"[^"]+"|"quantity":[0-9]+' | head -10
echo ""
echo ""

echo "‚úÖ FLUJO COMPLETO EJECUTADO"
echo ""
echo "Ì≥ä Resumen:"
echo "  - Cliente: $CUSTOMER_ID"
echo "  - Orden: $ORDER_NUMBER"
echo "  - Producto 1: $PRODUCT1_ID"
echo "  - Producto 2: $PRODUCT2_ID"
echo ""
echo "Ìºê Ver en phpMyAdmin: http://localhost:8080"

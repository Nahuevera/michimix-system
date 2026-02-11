#!/bin/bash

echo "��� PRUEBA COMPLETA - INVENTORY SERVICE"
echo "======================================"
echo ""

# 1. Login como ADMIN
echo "1️⃣  Login como ADMIN..."
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@michimix.com",
    "password": "admin123"
  }')

ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -oP '"accessToken":"\K[^"]+')

if [ -z "$ADMIN_TOKEN" ]; then
  echo "❌ Error: No se pudo obtener token de ADMIN"
  echo "Respuesta: $ADMIN_LOGIN"
  exit 1
fi

echo "✅ Token obtenido"
echo ""

# 2. Crear productos
echo "2️⃣  Creando productos..."

PRODUCT1=$(curl -s -X POST http://localhost:3003/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "sku": "MICHI-PREMIUM-001",
    "name": "Producto MichiMix Premium",
    "description": "Producto premium de alta calidad",
    "category": "Premium",
    "price": 2500.00,
    "stock": 50,
    "min_stock": 10
  }')

PRODUCT1_ID=$(echo $PRODUCT1 | grep -oP '"id":"\K[^"]+' | head -1)

if [ -z "$PRODUCT1_ID" ]; then
  echo "❌ Error creando producto 1"
  echo "$PRODUCT1"
else
  echo "✅ Producto 1 creado: $PRODUCT1_ID"
fi

PRODUCT2=$(curl -s -X POST http://localhost:3003/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{
    "sku": "MICHI-STANDARD-002",
    "name": "Producto MichiMix Estándar",
    "description": "Producto estándar de calidad",
    "category": "Estándar",
    "price": 1500.00,
    "stock": 100,
    "min_stock": 20
  }')

PRODUCT2_ID=$(echo $PRODUCT2 | grep -oP '"id":"\K[^"]+' | head -1)

if [ -z "$PRODUCT2_ID" ]; then
  echo "❌ Error creando producto 2"
  echo "$PRODUCT2"
else
  echo "✅ Producto 2 creado: $PRODUCT2_ID"
fi

echo ""

# 3. Listar productos
echo "3️⃣  Listando productos..."
curl -s -X GET "http://localhost:3003/api/products?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | head -20
echo ""
echo ""

# 4. Ver estadísticas
echo "4️⃣  Estadísticas de inventario:"
curl -s -X GET "http://localhost:3003/api/products/stats" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

# 5. Actualizar stock
if [ ! -z "$PRODUCT1_ID" ]; then
  echo "5️⃣  Actualizando stock del producto 1..."
  curl -s -X PATCH "http://localhost:3003/api/products/$PRODUCT1_ID/stock" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d '{
      "quantity": 5,
      "type": "SUBTRACT"
    }'
  echo ""
  echo ""
fi

# 6. Ver movimientos
echo "6️⃣  Movimientos de inventario:"
curl -s -X GET "http://localhost:3003/api/inventory-movements" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

# 7. Productos con stock bajo
echo "7️⃣  Productos con stock bajo:"
curl -s -X GET "http://localhost:3003/api/products/low-stock" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
echo ""
echo ""

echo "✅ PRUEBA COMPLETADA"
echo ""
echo "IDs generados:"
echo "  - Producto 1 ID: $PRODUCT1_ID"
echo "  - Producto 2 ID: $PRODUCT2_ID"

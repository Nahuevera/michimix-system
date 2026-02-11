#!/bin/bash

echo "��� TEST FINAL DEL SISTEMA"
echo "========================="
echo ""

# 1. Verificar servicios
echo "1️⃣  SERVICIOS:"
curl -s http://localhost:3001/health | grep -oP '"service":"\K[^"]+' && echo " ✓"
curl -s http://localhost:3002/health | grep -oP '"service":"\K[^"]+' && echo " ✓"
curl -s http://localhost:3003/health | grep -oP '"service":"\K[^"]+' && echo " ✓"
curl -s http://localhost:3004/health | grep -oP '"service":"\K[^"]+' && echo " ✓"
echo ""

# 2. Verificar tablas
echo "2️⃣  TABLAS:"
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "
SELECT 'users' as tabla, COUNT(*) as registros FROM users
UNION ALL SELECT 'customers', COUNT(*) FROM customers
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'production_orders', COUNT(*) FROM production_orders;
" 2>/dev/null
echo ""

# 3. Login y crear producción
echo "3️⃣  CREANDO ORDEN DE PRODUCCIÓN:"
ADMIN_LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@michimix.com", "password": "admin123"}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -oP '"accessToken":"\K[^"]+')

# Obtener una orden aprobada
ORDER_ID=$(docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "
SELECT id FROM orders WHERE status = 'APROBADO' LIMIT 1;
" 2>/dev/null)

if [ -z "$ORDER_ID" ]; then
  echo "❌ No hay órdenes aprobadas"
else
  echo "Orden ID: $ORDER_ID"
  PROD_RESULT=$(curl -s -X POST http://localhost:3004/api/production-orders \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -d "{\"order_id\": \"$ORDER_ID\", \"priority\": \"HIGH\"}")
  
  if echo "$PROD_RESULT" | grep -q "error"; then
    echo "❌ Error: $(echo $PROD_RESULT | grep -oP '"error":"\K[^"]+')"
  else
    echo "✅ Orden de producción creada"
  fi
fi

echo ""
echo "✅ TEST COMPLETADO"

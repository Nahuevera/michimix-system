#!/bin/bash

echo "��� VERIFICACIÓN COMPLETA DEL SISTEMA MICHIMIX"
echo "=============================================="
echo ""

# 1. Verificar servicios
echo "1️⃣  SERVICIOS:"
echo "   Auth Service (3001):" $(curl -s http://localhost:3001/health | grep -oP '"status":"\K[^"]+')
echo "   Order Service (3002):" $(curl -s http://localhost:3002/health | grep -oP '"status":"\K[^"]+')
echo "   Inventory Service (3003):" $(curl -s http://localhost:3003/health | grep -oP '"status":"\K[^"]+')
echo ""

# 2. Verificar Docker
echo "2️⃣  DOCKER CONTAINERS:"
docker ps --format "   {{.Names}}: {{.Status}}" | grep michimix
echo ""

# 3. Verificar base de datos
echo "3️⃣  BASE DE DATOS:"
echo -n "   Usuarios: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM users;" 2>/dev/null
echo -n "   Clientes: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM customers;" 2>/dev/null
echo -n "   Productos: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM products;" 2>/dev/null
echo -n "   Órdenes: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM orders;" 2>/dev/null
echo -n "   Movimientos: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM inventory_movements;" 2>/dev/null
echo ""

echo "✅ VERIFICACIÓN COMPLETADA"

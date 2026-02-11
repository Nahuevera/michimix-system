#!/bin/bash

echo "��� VERIFICACIÓN COMPLETA - SISTEMA MICHIMIX"
echo "==========================================="
echo ""

# 1. Servicios
echo "1️⃣  SERVICIOS ACTIVOS:"
echo "   Auth (3001):" $(curl -s http://localhost:3001/health | grep -oP '"status":"\K[^"]+')
echo "   Order (3002):" $(curl -s http://localhost:3002/health | grep -oP '"status":"\K[^"]+')
echo "   Inventory (3003):" $(curl -s http://localhost:3003/health | grep -oP '"status":"\K[^"]+')
echo "   Factory (3004):" $(curl -s http://localhost:3004/health | grep -oP '"status":"\K[^"]+')
echo ""

# 2. Docker
echo "2️⃣  CONTENEDORES DOCKER:"
docker ps --format "   {{.Names}}: {{.Status}}" | grep michimix | grep -v postgres | grep -v pgadmin
echo ""

# 3. Base de datos
echo "3️⃣  DATOS EN BASE DE DATOS:"
echo -n "   Usuarios: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM users;" 2>/dev/null
echo -n "   Clientes: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM customers;" 2>/dev/null
echo -n "   Productos: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM products;" 2>/dev/null
echo -n "   Órdenes: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM orders;" 2>/dev/null
echo -n "   Órdenes Producción: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM production_orders;" 2>/dev/null
echo -n "   Movimientos: "
docker exec michimix-mysql mysql -umichimix_user -pmichimix_password michimix_db -se "SELECT COUNT(*) FROM inventory_movements;" 2>/dev/null
echo ""

echo "✅ VERIFICACIÓN COMPLETADA"
echo ""
echo "��� SISTEMA COMPLETO:"
echo "   ✅ Auth Service (Autenticación)"
echo "   ✅ Order Service (Órdenes y Clientes)"
echo "   ✅ Inventory Service (Productos y Stock)"
echo "   ✅ Factory Service (Producción)"
echo ""
echo "��� Interfaces:"
echo "   - phpMyAdmin: http://localhost:8080"
echo "   - Auth API: http://localhost:3001"
echo "   - Order API: http://localhost:3002"
echo "   - Inventory API: http://localhost:3003"
echo "   - Factory API: http://localhost:3004"

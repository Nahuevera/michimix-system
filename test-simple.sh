#!/bin/bash

echo "=========================================="
echo "Ì∑™ PRUEBA COMPLETA DEL SISTEMA MICHIMIX"
echo "=========================================="
echo ""

BASE_URL_AUTH="http://localhost:3001/api/auth"
BASE_URL_ORDERS="http://localhost:3002/api"

echo "PASO 1: Registro de usuario"
echo "----------------------------"
curl -X POST $BASE_URL_AUTH/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "vendedor@michimix.com",
    "password": "password123",
    "role": "SELLER"
  }'
echo -e "\n"

echo "PASO 2: Login"
echo "----------------------------"
curl -X POST $BASE_URL_AUTH/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "vendedor@michimix.com",
    "password": "password123"
  }' > login.json
cat login.json
echo -e "\n"

echo "‚ö†Ô∏è  COPIA EL TOKEN DE ARRIBA Y EJEC√öTALO EN LA SIGUIENTE VARIABLE:"
echo 'export TOKEN="tu_token_aqui"'
echo ""

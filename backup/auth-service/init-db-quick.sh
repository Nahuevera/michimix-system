#!/bin/bash

echo "Ì∑ÑÔ∏è  Inicializando Base de Datos..."
echo ""

# Verificar PostgreSQL
if ! docker ps | grep -q michimix-postgres; then
  echo "‚ùå PostgreSQL no est√° corriendo"
  echo "Ejecuta: docker-compose up -d postgres"
  exit 1
fi

echo "‚úì PostgreSQL est√° corriendo"
echo ""

# Ejecutar init.sql
echo "ÔøΩÔøΩ Ejecutando init.sql..."
docker cp database/init.sql michimix-postgres:/tmp/init.sql
docker exec -it michimix-postgres psql -U michimix_user -d michimix_db -f /tmp/init.sql

echo ""
echo "Ì¥ç Verificando esquemas..."
docker exec -it michimix-postgres psql -U michimix_user -d michimix_db -c "\dn"

echo ""
echo "Ì¥ç Verificando tablas en auth..."
docker exec -it michimix-postgres psql -U michimix_user -d michimix_db -c "\dt auth.*"

echo ""
echo "‚úÖ Base de datos inicializada"
echo ""
echo "Ahora ejecuta:"
echo "  cd services/auth-service"
echo "  npm run dev"
echo ""
echo "Y en otra terminal:"
echo "  ./test-auth-manual.sh"

#!/bin/bash
set -e

# Crear usuario y base de datos
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    ALTER USER michimix_user WITH PASSWORD 'michimix_password';
    GRANT ALL PRIVILEGES ON DATABASE michimix_db TO michimix_user;
EOSQL

# Configurar pg_hba.conf
echo "host all all 0.0.0.0/0 md5" >> "$PGDATA/pg_hba.conf"

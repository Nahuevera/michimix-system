#!/bin/bash
set -e

# Configurar pg_hba.conf
cat >> "$PGDATA/pg_hba.conf" << EOHBA
# Allow MD5 authentication from anywhere
host all all 0.0.0.0/0 md5
host all all ::/0 md5
EOHBA

# Crear usuario michimix_user
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE USER michimix_user WITH PASSWORD 'michimix_password';
    ALTER USER michimix_user WITH SUPERUSER;
    GRANT ALL PRIVILEGES ON DATABASE michimix_db TO michimix_user;
EOSQL

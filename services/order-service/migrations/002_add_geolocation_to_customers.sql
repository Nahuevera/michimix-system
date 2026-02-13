-- Migración: Agregar geolocalización a customers
-- Fecha: 2026-02-12
-- Descripción: Agrega campos latitude, longitude y formatted_address para Google Places API

USE michimix_db;

-- Agregar columnas de geolocalización
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8) NULL COMMENT 'Latitud de la dirección',
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8) NULL COMMENT 'Longitud de la dirección',
ADD COLUMN IF NOT EXISTS formatted_address VARCHAR(500) NULL COMMENT 'Dirección formateada por Google Places';

-- Agregar índice para búsquedas por ubicación
CREATE INDEX IF NOT EXISTS idx_customer_location ON customers (latitude, longitude);

-- Verificar columnas
SELECT 
    COLUMN_NAME, 
    COLUMN_TYPE, 
    IS_NULLABLE, 
    COLUMN_COMMENT 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = 'michimix_db' 
  AND TABLE_NAME = 'customers' 
  AND COLUMN_NAME IN ('latitude', 'longitude', 'formatted_address');
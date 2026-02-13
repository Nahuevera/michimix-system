-- Agregar campos de geolocalización a customers
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8) NULL COMMENT 'Latitud de la dirección',
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8) NULL COMMENT 'Longitud de la dirección',
ADD COLUMN IF NOT EXISTS formatted_address VARCHAR(500) NULL COMMENT 'Dirección formateada por el servicio de mapas',
ADD INDEX IF NOT EXISTS idx_customer_location (latitude, longitude);

-- Agregar campos de geolocalización a orders (para shipping_address)
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS shipping_latitude DECIMAL(10, 8) NULL COMMENT 'Latitud de entrega',
ADD COLUMN IF NOT EXISTS shipping_longitude DECIMAL(11, 8) NULL COMMENT 'Longitud de entrega',
ADD INDEX IF NOT EXISTS idx_order_location (shipping_latitude, shipping_longitude);
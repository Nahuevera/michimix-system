CREATE TABLE IF NOT EXISTS stock_reports (
  id VARCHAR(36) PRIMARY KEY,
  product_id INT NOT NULL,
  reported_by_user_id INT NOT NULL,
  current_stock INT NOT NULL,
  needed_quantity INT NOT NULL,
  priority ENUM('ALTA', 'MEDIA', 'BAJA') NOT NULL DEFAULT 'MEDIA',
  status ENUM('PENDIENTE', 'LEIDO', 'RESUELTO', 'RECHAZADO') NOT NULL DEFAULT 'PENDIENTE',
  notes TEXT,
  admin_notes TEXT,
  reviewed_by_user_id INT,
  reviewed_at DATETIME,
  resolved_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (reported_by_user_id) REFERENCES users(id),
  FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id),
  
  INDEX idx_status (status),
  INDEX idx_priority (priority),
  INDEX idx_product (product_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
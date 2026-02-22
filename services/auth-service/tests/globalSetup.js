// services/auth-service/tests/globalSetup.js
// Corre UNA VEZ antes de toda la suite.
// Solo se usa para tests de integración que necesitan DB real.

'use strict';

const mysql = require('mysql2/promise');

module.exports = async () => {
  // Solo conectar a DB real si estamos en integración
  if (process.env.INTEGRATION_TEST !== 'true') return;

  const connection = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || 'root',
  });

  // Crear DB de test si no existe
  await connection.execute(`CREATE DATABASE IF NOT EXISTS michimix_test`);
  await connection.execute(`USE michimix_test`);

  // Crear tabla users para tests
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id            VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
      email         VARCHAR(255) NOT NULL UNIQUE,
      password      VARCHAR(255) NOT NULL,
      role          ENUM('ADMIN','SELLER','FACTORY','LOGISTICS') NOT NULL DEFAULT 'SELLER',
      active        TINYINT(1)   NOT NULL DEFAULT 1,
      first_name    VARCHAR(100),
      last_name     VARCHAR(100),
      dni           VARCHAR(20),
      address       TEXT,
      phone         VARCHAR(20),
      emergency_contact_name  VARCHAR(100),
      emergency_contact_phone VARCHAR(20),
      last_login    DATETIME,
      created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Crear tabla refresh_tokens para tests
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id         VARCHAR(36)  PRIMARY KEY DEFAULT (UUID()),
      user_id    VARCHAR(36)  NOT NULL,
      token      TEXT         NOT NULL,
      expires_at DATETIME     NOT NULL,
      created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await connection.end();

  // Guardar referencia para teardown
  global.__DB_NAME__ = 'michimix_test';
};
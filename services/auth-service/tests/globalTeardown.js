// services/auth-service/tests/globalTeardown.js
// Corre UNA VEZ después de toda la suite.

'use strict';

const mysql = require('mysql2/promise');

module.exports = async () => {
  if (process.env.INTEGRATION_TEST !== 'true') return;

  const connection = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || 'root',
  });

  // Limpiar tablas pero mantener la estructura para la próxima ejecución
  await connection.execute(`USE michimix_test`);
  await connection.execute(`SET FOREIGN_KEY_CHECKS = 0`);
  await connection.execute(`TRUNCATE TABLE refresh_tokens`);
  await connection.execute(`TRUNCATE TABLE users`);
  await connection.execute(`SET FOREIGN_KEY_CHECKS = 1`);

  await connection.end();
};
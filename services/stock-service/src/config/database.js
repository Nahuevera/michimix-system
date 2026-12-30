const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
    timezone: "z",          // America/Argentina/Buenos_Aires — NOW() y timestamps en hora AR
});

// Test de conexión
pool.getConnection()
  .then(connection => {
    console.log('✅ Stock Service: Conectado a MySQL');
    connection.release();
  })
  .catch(err => {
    console.error('❌ Stock Service: Error conectando a MySQL:', err.message);
  });

module.exports = pool;
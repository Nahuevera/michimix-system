const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  database: process.env.DB_NAME || 'michimix_db',
  user: process.env.DB_USER || 'michimix_user',
  password: process.env.DB_PASSWORD || 'michimix_password',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
    timezone: "z",          // America/Argentina/Buenos_Aires — NOW() y timestamps en hora AR

});

// Test de conexión
pool.getConnection()
  .then(connection => {
    console.log('✓ Connected to MySQL');
    connection.query('SELECT DATABASE() as db, USER() as user')
      .then(([rows]) => {
        console.log('  Database:', rows[0].db);
        console.log('  User:', rows[0].user);
      });
    connection.release();
  })
  .catch(err => {
    console.error('❌ MySQL connection error:', err.message);
  });

module.exports = pool;

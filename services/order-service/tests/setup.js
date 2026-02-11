// Setup para tests
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://michimix_user:michimix_password@localhost:5432/michimix_db';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.AUTH_SERVICE_URL = 'http://localhost:3001';
process.env.INVENTORY_SERVICE_URL = 'http://localhost:3003';

// Cerrar conexiones después de todos los tests
afterAll(async () => {
  const pool = require('../src/config/database');
  await pool.end();
  
  const redis = require('../src/config/redis');
  redis.disconnect();
  
  await new Promise(resolve => setTimeout(resolve, 500));
});

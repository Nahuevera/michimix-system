const redis = require('redis');

// Cliente principal
const client = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Cliente para suscripciones (debe ser separado)
const subscriber = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

client.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

client.on('connect', () => {
  console.log('✓ Connected to Redis (Client)');
});

subscriber.on('error', (err) => {
  console.error('Redis Subscriber Error:', err);
});

subscriber.on('connect', () => {
  console.log('✓ Connected to Redis (Subscriber)');
});

// Conectar ambos clientes
Promise.all([
  client.connect(),
  subscriber.connect()
]).catch(err => {
  console.error('❌ Redis connection error:', err);
});

module.exports = {
  client,
  subscriber
};
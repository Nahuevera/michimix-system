const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const redis = require('./config/redis');
require('./config/database');

const productRoutes = require('./routes/productRoutes');
const inventoryMovementRoutes = require('./routes/inventoryMovementRoutes');

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'inventory-service',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/products', productRoutes);
app.use('/api/inventory-movements', inventoryMovementRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3003;

app.listen(PORT, () => {
  console.log('=================================');
  console.log('��� Inventory Service');
  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log('=================================');
});

module.exports = app;

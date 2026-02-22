require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const { errorHandler, notFound } = require('@michimix/middlewares');

const redis = require('./config/redis');
require('./config/database');

const productRoutes          = require('./routes/productRoutes');
const inventoryMovementRoutes = require('./routes/inventoryMovementRoutes');

const app  = express();
const PORT = process.env.PORT || 3003;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'inventory-service', timestamp: new Date().toISOString() });
});

app.use('/api/products',             productRoutes);
app.use('/api/inventory-movements',  inventoryMovementRoutes);

app.use(notFound);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log('=================================');
    console.log('📦 Inventory Service');
    console.log(`Port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log('=================================');
  });
}

module.exports = app;
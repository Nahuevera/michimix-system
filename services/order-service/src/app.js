require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const { errorHandler, notFound } = require('@michimix/middlewares');

const redis = require('./config/redis');
require('./config/database');

const customerRoutes   = require('./routes/customerRoutes');
const orderRoutes      = require('./routes/orderRoutes');
const productionRoutes = require('./routes/productionRoutes');

const app  = express();
const PORT = process.env.PORT || 3002;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'order-service', timestamp: new Date().toISOString() });
});

app.use('/api/customers',         customerRoutes);
app.use('/api/orders',            orderRoutes);
app.use('/api/production-orders', productionRoutes);

app.use(notFound);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log('=================================');
    console.log('📦 Order Service');
    console.log(`Port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log('=================================');
  });
}

module.exports = app;

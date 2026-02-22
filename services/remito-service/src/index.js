require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');
const { errorHandler, notFound } = require('@michimix/middlewares');

const remitoRoutes = require('./routes/remitoRoutes');

const app  = express();
const PORT = process.env.PORT || 3008;

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'remito-service', timestamp: new Date().toISOString() });
});

app.use('/api/remito', remitoRoutes);

app.use(notFound);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log('=================================');
    console.log('📦 Remito Service');
    console.log(`Port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log('=================================');
  });
}

module.exports = app;
// ─────────────────────────────────────────────────────────────────────────────
// NOTA: Este template aplica a user-service y production-service.
// Reemplazá SERVICE_NAME, PORT y las rutas según el servicio.
// ─────────────────────────────────────────────────────────────────────────────
require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const { errorHandler, notFound } = require('@michimix/middlewares');

// TODO: Importar rutas del servicio
// const myRoutes = require('./routes/myRoutes');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({
    status:    'ok',
    service:   process.env.npm_package_name || 'unknown',
    port:      PORT,
    timestamp: new Date().toISOString()
  });
});

// TODO: Registrar rutas
// app.use('/api/...', myRoutes);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log('=================================');
  console.log(`🚀 ${process.env.npm_package_name || 'User Service'}`);
  console.log(`Port: ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('=================================');
});

module.exports = app;
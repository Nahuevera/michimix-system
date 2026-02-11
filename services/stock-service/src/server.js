require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const stockRoutes = require('./routes/stockRoutes');

const app = express();
const PORT = process.env.PORT || 3009;

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// ==========================================
// ROUTES
// ==========================================

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'stock-service',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Stock routes
app.use('/api/stock', stockRoutes);

// ==========================================
// ERROR HANDLERS
// ==========================================

// 404 handler
app.use((req, res) => {
  console.log('âŒ Route not found:', req.method, req.url);
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint no encontrado',
      path: req.url
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('âŒ Error:', err);
  
  res.status(err.statusCode || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Error interno del servidor',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// ==========================================
// START SERVER
// ==========================================

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('=================================');
    console.log('í³¦ Stock Service');
    console.log('Port: ' + PORT);
    console.log('Environment: ' + (process.env.NODE_ENV || 'development'));
    console.log('=================================');
  });
}

module.exports = app;

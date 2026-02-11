const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const remitoRoutes = require('./routes/remitoRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3008;

// Middlewares
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'remito-service',
    timestamp: new Date().toISOString() 
  });
});

// Routes
app.use('/api/remito', remitoRoutes);

// Error handler
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Ruta no encontrada'
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Remito Service running on port ${PORT}`);
  console.log(`📄 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
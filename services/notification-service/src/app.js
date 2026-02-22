require('dotenv').config();
const express  = require('express');
const http     = require('http');
const cors     = require('cors');
const helmet   = require('helmet');
const { errorHandler, notFound } = require('@michimix/middlewares');

const socketService = require('./services/socketService');
require('./config/database');
require('./config/redis');

const notificationRoutes = require('./routes/notificationRoutes');

const app        = express();
const httpServer = http.createServer(app);
const PORT       = process.env.PORT || 3010;

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({
    status:    'OK',
    service:   'notification-service',
    timestamp: new Date().toISOString(),
    websocket: socketService.io ? 'connected' : 'not initialized'
  });
});

app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

// Socket.IO debe inicializarse ANTES de que httpServer escuche
socketService.initialize(httpServer);

if (process.env.NODE_ENV !== 'test') {
  // ✅ httpServer.listen en lugar de app.listen
  // app.listen crea su propio http.Server interno — Socket.IO nunca queda atado a él
  // httpServer.listen usa el mismo server que Socket.IO inicializó
  httpServer.listen(PORT, () => {
    console.log('=================================');
    console.log('📦 Notification Service');
    console.log(`Port: ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log('=================================');
  });
}

module.exports = app;
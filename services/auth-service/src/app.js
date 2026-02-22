require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const { errorHandler, notFound } = require('@michimix/middlewares');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Demasiadas peticiones, intenta más tarde' }
  }
});
app.use('/api/', limiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service', version: '1.0.0', timestamp: new Date().toISOString() });
});

app.use('/api/auth',  authRoutes);
app.use('/api/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('=================================');
    console.log('🔐 Auth Service');
    console.log('Port: ' + PORT);
    console.log('Environment: ' + (process.env.NODE_ENV || 'development'));
    console.log('=================================');
  });
}

module.exports = app;
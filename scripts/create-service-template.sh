#!/bin/bash

# Script para crear template de un nuevo servicio
# Uso: ./create-service-template.sh <nombre-servicio> <puerto>

SERVICE_NAME=$1
PORT=$2

if [ -z "$SERVICE_NAME" ] || [ -z "$PORT" ]; then
  echo "Uso: ./create-service-template.sh <nombre-servicio> <puerto>"
  exit 1
fi

SERVICE_DIR="services/$SERVICE_NAME"

echo "Creando servicio $SERVICE_NAME en puerto $PORT..."

mkdir -p "$SERVICE_DIR"
cd "$SERVICE_DIR"

# package.json
cat > package.json << PACKAGE
{
  "name": "$SERVICE_NAME",
  "version": "1.0.0",
  "description": "$SERVICE_NAME microservice",
  "main": "src/app.js",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "test": "jest --coverage",
    "test:watch": "jest --watch",
    "lint": "eslint src/"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "pg": "^8.11.3",
    "ioredis": "^5.3.2",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.1",
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "eslint": "^8.52.0"
  }
}
PACKAGE

# src/app.js
mkdir -p src
cat > src/app.js << 'APP'
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    service: process.env.npm_package_name,
    timestamp: new Date().toISOString()
  });
});

// Routes
app.get('/', (req, res) => {
  res.json({ 
    message: 'Service is running',
    version: process.env.npm_package_version 
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message 
  });
});

app.listen(PORT, () => {
  console.log(\`Service listening on port \${PORT}\`);
});

module.exports = app;
APP

# Dockerfile
cat > Dockerfile << 'DOCKER'
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["npm", "start"]
DOCKER

# .dockerignore
cat > .dockerignore << 'DOCKERIGNORE'
node_modules
npm-debug.log
.env
.git
.gitignore
README.md
tests
coverage
DOCKERIGNORE

# .env.example
cat > .env.example << ENVEXAMPLE
PORT=$PORT
NODE_ENV=development
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
REDIS_URL=redis://localhost:6379
ENVEXAMPLE

echo "✓ Servicio $SERVICE_NAME creado exitosamente"

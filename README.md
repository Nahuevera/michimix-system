# 🐱 Sistema MichiMix

Sistema de gestión de ventas, producción y logística basado en arquitectura de microservicios.

## 🏗️ Arquitectura

```
┌─────────────┐
│   Gateway   │ :3000
└──────┬──────┘
       │
   ────┼────────────────────────────────
   │   │   │    │      │       │      │
   ▼   ▼   ▼    ▼      ▼       ▼      ▼
 Auth Order User Inv  Prod   Log   Notif
:3001 :3002 :3007 :3003 :3004 :3005 :3006
```

## 📦 Microservicios

- **Gateway** (3000): API Gateway y enrutamiento
- **Auth Service** (3001): Autenticación y autorización
- **Order Service** (3002): Gestión de ventas y órdenes
- **User Service** (3007): Gestión de usuarios y clientes
- **Inventory Service** (3003): Control de stock
- **Production Service** (3004): Gestión de fábrica
- **Logistics Service** (3005): Integración con Traslap
- **Notification Service** (3006): WebSocket y notificaciones

## 🚀 Quick Start

### Prerrequisitos

- Node.js >= 18
- Docker & Docker Compose
- Git

### Instalación

```bash
# Clonar repositorio
git clone <repo-url>
cd michimix-system

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Levantar servicios
npm run dev
```

### Desarrollo

```bash
# Levantar todos los servicios
npm run dev

# Rebuild y levantar
npm run dev:build

# Ver logs
npm run logs

# Bajar servicios
npm run down

# Ejecutar tests
npm test
```

## 📁 Estructura del Proyecto

```
michimix-system/
├── services/           # Microservicios backend
├── frontend/          # Aplicaciones frontend
├── shared/            # Código compartido
├── infrastructure/    # Docker, nginx
├── database/          # Migraciones y seeds
├── docs/              # Documentación
└── scripts/           # Scripts de utilidad
```

## 🔧 Stack Tecnológico

- **Backend**: Node.js + Express
- **Frontend**: React.js
- **Database**: PostgreSQL
- **Cache/Queue**: Redis
- **Real-time**: Socket.io
- **Container**: Docker

## 📚 Documentación

- [API Documentation](./docs/api/)
- [Architecture](./docs/architecture/)
- [Setup Guide](./docs/setup.md)

## 👥 Equipo

MichiMix Development Team

## 📄 Licencia

MIT

# Order Service

Servicio de gestión de órdenes y ventas del sistema MichiMix.

## Características

- ✅ CRUD completo de órdenes
- ✅ Estados de orden (PENDIENTE → APROBADO → PRODUCCION → ENVIADO → ENTREGADO)
- ✅ Validación de stock con Inventory Service
- ✅ Autenticación con Auth Service
- ✅ Control de permisos por rol (RBAC)
- ✅ Eventos a Redis para comunicación con otros servicios
- ✅ Generación automática de números de orden
- ✅ Estadísticas por vendedor y generales

## API Endpoints

### Órdenes
```
POST   /api/orders              # Crear orden (SELLER, ADMIN)
GET    /api/orders              # Listar órdenes
GET    /api/orders/:id          # Detalle de orden
POST   /api/orders/:id/approve  # Aprobar orden (ADMIN)
POST   /api/orders/:id/reject   # Rechazar orden (ADMIN)
PATCH  /api/orders/:id/status   # Cambiar estado (ADMIN, FACTORY)
PUT    /api/orders/:id          # Actualizar orden (SELLER, ADMIN)
DELETE /api/orders/:id          # Cancelar orden (SELLER, ADMIN)
GET    /api/orders/stats        # Estadísticas
```

## Estados de Orden
```
PENDIENTE → APROBADO → PRODUCCION → LISTA → ENVIADO → ENTREGADO
             ↓
         RECHAZADO → PENDIENTE (se puede corregir y volver a enviar)
```

## Instalación
```bash
npm install
```

## Configuración

Copiar `.env.example` a `.env` y configurar:
```bash
PORT=3002
NODE_ENV=development
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
REDIS_URL=redis://localhost:6379
AUTH_SERVICE_URL=http://localhost:3001
INVENTORY_SERVICE_URL=http://localhost:3003
```

## Desarrollo
```bash
npm run dev
```

## Tests
```bash
npm test
```

## Ejemplos de Uso

### Crear Orden
```bash
curl -X POST http://localhost:3002/api/orders \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "uuid-del-cliente",
    "items": [
      {
        "product_id": "uuid-del-producto",
        "quantity": 2,
        "unit_price": 1500.00
      }
    ],
    "notes": "Entrega urgente"
  }'
```

### Listar Órdenes
```bash
curl http://localhost:3002/api/orders?page=1&limit=10&status=PENDIENTE \
  -H "Authorization: Bearer <token>"
```

### Aprobar Orden (ADMIN)
```bash
curl -X POST http://localhost:3002/api/orders/<order-id>/approve \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "notes": "Aprobado para producción"
  }'
```

### Rechazar Orden (ADMIN)
```bash
curl -X POST http://localhost:3002/api/orders/<order-id>/reject \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Falta información del cliente"
  }'
```

## Estructura del Proyecto
```
order-service/
├── src/
│   ├── config/          - Configuración (DB, Redis)
│   ├── models/          - Modelos de datos
│   ├── services/        - Lógica de negocio
│   ├── controllers/     - Controladores HTTP
│   ├── routes/          - Definición de rutas
│   ├── middlewares/     - Middlewares (auth, validate)
│   ├── validators/      - Schemas de validación (Joi)
│   ├── utils/           - Utilidades
│   └── app.js          - Aplicación Express
├── tests/
│   ├── unit/           - Tests unitarios
│   └── integration/    - Tests de integración
├── package.json
└── README.md
```

## Dependencias Principales

- **express**: Framework web
- **joi**: Validación de datos
- **pg**: PostgreSQL client
- **ioredis**: Redis client
- **axios**: HTTP client (para comunicarse con otros servicios)

## Integración con Otros Servicios

### Auth Service
- Verifica autenticación de usuarios
- Obtiene información del usuario actual

### Inventory Service
- Verifica disponibilidad de stock
- Reserva stock para órdenes

### Notification Service
- Publica eventos a Redis
- Otros servicios escuchan y reaccionan

## License

MIT

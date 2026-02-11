# Arquitectura del Sistema MichiMix

## Diagrama de Alto Nivel

```
┌─────────────────────────────────────────────────────────┐
│                     API Gateway (3000)                   │
│                  Rate Limit | CORS | Auth                │
└────────────┬────────────────────────────────────────────┘
             │
    ─────────┼─────────────────────────────────────
    │        │        │        │         │         │
    ▼        ▼        ▼        ▼         ▼         ▼
┌────────┐┌────────┐┌────────┐┌────────┐┌────────┐┌────────┐
│  Auth  ││ Order  ││  User  ││Inventory││Product.││Logistic│
│ :3001  ││ :3002  ││ :3007  ││ :3003   ││ :3004  ││ :3005  │
└───┬────┘└───┬────┘└───┬────┘└───┬────┘└───┬────┘└───┬────┘
    │         │         │         │         │         │
    └─────────┴─────────┴─────────┴─────────┴─────────┘
                        │
                 ┌──────┴──────┐
                 │             │
            ┌────▼────┐   ┌───▼────┐
            │PostgreSQL│   │  Redis │
            │  :5432  │   │ :6379  │
            └─────────┘   └────────┘
```

## Flujo de Datos

### 1. Creación de Orden

```
Vendedor (Web/Mobile)
    │
    ├──> POST /api/orders (Gateway)
    │       │
    │       ├──> Order Service
    │       │      ├─ Validar datos
    │       │      ├─ Verificar stock (Inventory Service)
    │       │      ├─ Crear orden en DB
    │       │      └─ Publicar evento: order.created
    │       │
    │       └──> Notification Service
    │              └─ Notificar a Admin (Socket.io)
    │
    └──> Respuesta: { order_id, order_number }
```

### 2. Aprobación de Orden (Admin)

```
Admin
    │
    ├──> PATCH /api/orders/:id/approve
    │       │
    │       ├──> Order Service
    │       │      ├─ Actualizar status: APROBADO
    │       │      └─ Publicar evento: order.approved
    │       │
    │       ├──> Production Service
    │       │      ├─ Crear production_order
    │       │      └─ Notificar a Fábrica
    │       │
    │       └──> Notification Service
    │              ├─ Notificar a Vendedor
    │              └─ Notificar a Fábrica
```

### 3. Proceso de Producción

```
Fábrica
    │
    ├──> PATCH /api/production/:id/start
    │       └─ Estado: PRODUCCION
    │
    ├──> PATCH /api/production/:id/finish
    │       ├─ Estado: FINALIZADA
    │       └─ Publicar evento: production.finished
    │
    └──> POST /api/production/:id/dispatch
            │
            ├──> Order Service
            │      └─ Actualizar status: ENVIADO
            │
            └──> Logistics Service
                   ├─ Crear shipment
                   ├─ Generar tracking_number
                   └─ Llamar API Traslap
```

### 4. Integración Logística

```
Logistics Service
    │
    ├──> POST https://api.traslap.com/shipments
    │       └─ Enviar datos del envío
    │
    └──> Webhook: POST /api/logistics/webhook/traslap
            │
            ├─ Mapear estado Traslap → MichiMix
            ├─ Actualizar shipment en DB
            ├─ Publicar evento: shipment.status.changed
            └─ Notificar a Usuario (Socket.io)
```

## Tecnologías

| Capa | Tecnología | Justificación |
|------|------------|---------------|
| Backend | Node.js + Express | Rápido, escalable, ecosistema robusto |
| Database | PostgreSQL | ACID, relacional, confiable |
| Cache/Queue | Redis | Pub/Sub, sesiones, cache rápido |
| Real-time | Socket.io | WebSocket bidireccional |
| Container | Docker | Portabilidad, consistencia |
| Gateway | Express Proxy | Simple, efectivo |

## Patrones de Diseño

### 1. Event-Driven Architecture
- Servicios se comunican vía eventos (Redis Pub/Sub)
- Desacoplamiento entre servicios
- Fácil agregar nuevos consumidores

### 2. Database per Service
- Cada servicio tiene su esquema
- Evita acoplamiento de datos
- Permite escalado independiente

### 3. API Gateway Pattern
- Punto único de entrada
- Autenticación centralizada
- Rate limiting

### 4. Circuit Breaker
- Tolerancia a fallos
- Evita cascada de errores
- Fallback strategies

## Seguridad

### Autenticación
- JWT con tokens de acceso (24h)
- Refresh tokens (7 días)
- Tokens en Redis para revocación

### Autorización
- Role-Based Access Control (RBAC)
- Middleware de verificación de permisos
- Cada endpoint valida rol

### Datos
- Contraseñas con bcrypt (10 rounds)
- Datos sensibles encriptados
- HTTPS en producción
- Validación y sanitización de inputs

## Escalabilidad

### Horizontal
- Stateless services
- Load balancer (nginx)
- Múltiples instancias por servicio

### Vertical
- Índices en DB optimizados
- Cache Redis
- Query optimization

### Database
- Connection pooling
- Read replicas (futuro)
- Partitioning (futuro)

## Monitoring (Futuro)

- Logs centralizados (ELK Stack)
- Métricas (Prometheus + Grafana)
- Tracing distribuido (Jaeger)
- Health checks

## Deployment

### Development
```bash
docker-compose up
```

### Staging/Production
```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

### Kubernetes (Futuro)
```bash
kubectl apply -f k8s/
```

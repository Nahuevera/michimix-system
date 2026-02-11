# 📦 Stock Service - MichiMix ERP

Servicio centralizado de gestión de inventario y stock para el sistema MichiMix.

## 🚀 Características

- ✅ Consulta de niveles de stock en tiempo real
- ✅ Movimientos de entrada y salida de stock
- ✅ Reservas de stock para órdenes
- ✅ Liberación de stock de órdenes canceladas
- ✅ Historial completo de movimientos
- ✅ Alertas de stock bajo y sin stock
- ✅ Estadísticas y reportes
- ✅ Control de acceso por roles (ADMIN, SELLER, LOGISTICS)

## 📋 Instalación

```bash
cd services/stock-service
npm install
```

## ⚙️ Configuración

Crea el archivo `.env`:

```env
NODE_ENV=development
PORT=3005
DB_HOST=localhost
DB_PORT=3306
DB_NAME=michimix_db
DB_USER=michimix_user
DB_PASSWORD=michimix_password
REDIS_URL=redis://localhost:6379
JWT_SECRET=tu_secreto_jwt
```

## 🏃 Ejecución

```bash
# Desarrollo
npm run dev

# Producción
npm start
```

## 📚 API Endpoints

### Consultas de Stock

#### GET /api/stock
Listar todos los productos con su stock

**Query params:**
- `status`: `low`, `out`, `ok`
- `active`: `true`, `false`
- `category`: categoría del producto
- `product_line`: línea de producto

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "stocks": [...],
    "total": 50
  }
}
```

#### GET /api/stock/:productId
Obtener stock de un producto específico

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "id": "abc-123",
    "sku": "ARN-PREM-4KG",
    "name": "Arena Premium 4kg",
    "current_stock": 150,
    "min_stock": 50,
    "stock_status": "OK"
  }
}
```

#### POST /api/stock/check-availability
Verificar disponibilidad de múltiples productos

**Body:**
```json
{
  "items": [
    {
      "product_id": "abc-123",
      "quantity": 10
    }
  ]
}
```

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "all_available": true,
    "items": [
      {
        "product_id": "abc-123",
        "product_name": "Arena Premium 4kg",
        "requested": 10,
        "available_stock": 150,
        "available": true,
        "stock_status": "OK"
      }
    ]
  }
}
```

### Movimientos de Stock

#### POST /api/stock/:productId/add
Agregar stock (entrada)

**Permisos:** ADMIN, LOGISTICS

**Body:**
```json
{
  "quantity": 50,
  "reason": "Recepción de mercadería"
}
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Stock agregado exitosamente",
  "data": {
    "product_id": "abc-123",
    "product_name": "Arena Premium 4kg",
    "previous_stock": 100,
    "new_stock": 150,
    "quantity_added": 50,
    "movement_id": "mov-123"
  }
}
```

#### POST /api/stock/:productId/subtract
Restar stock (salida)

**Permisos:** ADMIN, LOGISTICS

**Body:**
```json
{
  "quantity": 20,
  "reason": "Merma por rotura"
}
```

#### POST /api/stock/:productId/set
Establecer stock (ajuste directo)

**Permisos:** ADMIN, LOGISTICS

**Body:**
```json
{
  "quantity": 100,
  "reason": "Ajuste por inventario físico"
}
```

### Reservas de Stock

#### POST /api/stock/reserve
Reservar stock para una orden

**Permisos:** ADMIN, SELLER, LOGISTICS

**Body:**
```json
{
  "items": [
    {
      "product_id": "abc-123",
      "quantity": 10
    }
  ],
  "order_id": "order-456"
}
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Stock reservado exitosamente",
  "data": {
    "order_id": "order-456",
    "items": [
      {
        "product_id": "abc-123",
        "product_name": "Arena Premium 4kg",
        "previous_stock": 150,
        "new_stock": 140,
        "quantity_reserved": 10
      }
    ],
    "total_items": 1
  }
}
```

#### POST /api/stock/release
Liberar stock de una orden

**Permisos:** ADMIN

**Body:**
```json
{
  "items": [
    {
      "product_id": "abc-123",
      "quantity": 10
    }
  ],
  "order_id": "order-456",
  "reason": "Orden cancelada"
}
```

### Historial y Reportes

#### GET /api/stock/:productId/history
Obtener historial de movimientos

**Query params:**
- `type`: `IN`, `OUT`
- `start_date`: fecha inicio
- `end_date`: fecha fin
- `limit`: límite de registros (default: 50)
- `offset`: offset para paginación

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "movements": [...],
    "total": 100,
    "limit": 50,
    "offset": 0
  }
}
```

#### GET /api/stock/stats
Obtener estadísticas generales

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "total_products": 50,
    "active_products": 48,
    "total_units": 5000,
    "out_of_stock_count": 2,
    "low_stock_count": 5,
    "healthy_stock_count": 43,
    "total_inventory_value": 500000
  }
}
```

#### GET /api/stock/low-stock
Obtener productos con stock bajo

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "abc-123",
        "sku": "ARN-PREM-4KG",
        "name": "Arena Premium 4kg",
        "current_stock": 10,
        "min_stock": 50,
        "units_needed": 40
      }
    ],
    "total": 5
  }
}
```

#### GET /api/stock/alerts
Obtener alertas de stock

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "alerts": [
      {
        "alert_type": "OUT_OF_STOCK",
        "severity": "CRITICAL",
        "id": "xyz-789",
        "sku": "ARN-BEN-8KG",
        "name": "Arena Bentonita 8kg",
        "current_stock": 0,
        "min_stock": 30,
        "message": "Producto sin stock"
      }
    ],
    "total": 7,
    "critical": 2,
    "warnings": 5
  }
}
```

## 🔐 Permisos por Rol

| Endpoint | ADMIN | SELLER | LOGISTICS | FACTORY |
|----------|-------|--------|-----------|---------|
| GET /stock | ✅ | ✅ | ✅ | ✅ |
| GET /stock/:id | ✅ | ✅ | ✅ | ✅ |
| POST /check-availability | ✅ | ✅ | ✅ | ✅ |
| POST /:id/add | ✅ | ❌ | ✅ | ❌ |
| POST /:id/subtract | ✅ | ❌ | ✅ | ❌ |
| POST /:id/set | ✅ | ❌ | ✅ | ❌ |
| POST /reserve | ✅ | ✅ | ✅ | ❌ |
| POST /release | ✅ | ❌ | ❌ | ❌ |

## 🗄️ Modelo de Datos

### Tabla: products
- `id`: UUID
- `sku`: String único
- `name`: String
- `stock`: Integer (actual)
- `min_stock`: Integer (mínimo)
- `active`: Boolean

### Tabla: inventory_movements
- `id`: UUID
- `product_id`: UUID (FK)
- `type`: Enum (`IN`, `OUT`)
- `quantity`: Integer
- `previous_stock`: Integer
- `new_stock`: Integer
- `reason`: String
- `user_id`: UUID (FK)
- `order_id`: UUID (FK, nullable)
- `created_at`: DateTime

## 🔄 Flujo de Reservas

1. **Crear Orden** → Stock Service reserva stock
2. **Aprobar Orden** → Stock permanece reservado
3. **Cancelar Orden** → Stock Service libera stock
4. **Completar Orden** → Stock permanece descontado

## 📊 Logs

```bash
✅ Stock agregado: Arena Premium 4kg (+50) = 150
✅ Stock restado: Arena Premium 4kg (-20) = 130
📦 Reservando stock para orden ORD-001...
✅ Arena Premium 4kg: 130 → 120 (-10)
🔄 Liberando stock de orden ORD-001...
✅ Arena Premium 4kg: 120 → 130 (+10)
```

## 🚨 Errores Comunes

### Stock Insuficiente
```json
{
  "success": false,
  "error": {
    "code": "STOCK_ERROR",
    "message": "Stock insuficiente. Disponible: 5, Solicitado: 10"
  }
}
```

### Producto No Encontrado
```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_NOT_FOUND",
    "message": "Producto no encontrado"
  }
}
```

### Sin Permisos
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Acceso denegado. Roles permitidos: ADMIN, LOGISTICS"
  }
}
```

## 🧪 Testing

```bash
# Health check
curl http://localhost:3005/health

# Obtener stock (con autenticación)
curl http://localhost:3005/api/stock \
  -H "Authorization: Bearer YOUR_TOKEN"

# Agregar stock
curl -X POST http://localhost:3005/api/stock/PRODUCT_ID/add \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"quantity": 50, "reason": "Recepción"}'
```

## 📝 Notas

- Todas las operaciones de stock son **transaccionales** (ACID)
- Los movimientos quedan **auditados** en inventory_movements
- Las reservas son **atómicas** (todo o nada)
- El servicio usa **row locking** para evitar condiciones de carrera
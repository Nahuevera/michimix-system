# Guía de Configuración - Sistema MichiMix

## Requisitos Previos

- **Node.js** >= 18.0.0
- **Docker** >= 20.10.0
- **Docker Compose** >= 2.0.0
- **Git**
- **Make** (opcional, pero recomendado)

## Instalación

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd michimix-system
```

### 2. Configurar Variables de Entorno

```bash
cp .env.example .env
```

Editar `.env` con tus configuraciones:

```bash
# Database
DB_USER=michimix_user
DB_PASSWORD=tu_password_seguro

# JWT
JWT_SECRET=tu_secret_jwt_muy_seguro_cambiar_en_produccion

# Traslap
TRASLAP_API_KEY=tu_api_key_de_traslap
```

### 3. Instalar Dependencias

Con Make:
```bash
make install
```

Sin Make:
```bash
npm install
```

### 4. Inicializar Servicios

```bash
# Ejecutar script de setup
./scripts/setup-services.sh

# O crear servicios manualmente
cd services/gateway && npm install && cd ../..
cd services/auth-service && npm install && cd ../..
# ... repetir para cada servicio
```

### 5. Levantar la Infraestructura

```bash
# Con Make
make dev

# Con Docker Compose
docker-compose up
```

## Verificación

### Verificar que todo está corriendo:

```bash
# Ver logs
make logs

# O
docker-compose logs -f
```

### Health Checks:

```bash
# Gateway
curl http://localhost:3000/health

# Auth Service
curl http://localhost:3001/health

# Order Service
curl http://localhost:3002/health
```

### Acceder a PostgreSQL:

```bash
# Con Make
make db-shell

# Con Docker
docker-compose exec postgres psql -U michimix_user -d michimix_db
```

**Credenciales pgAdmin:**
- URL: http://localhost:5050
- Email: admin@michimix.com
- Password: admin123

### Acceder a Redis:

```bash
# Con Make
make redis-cli

# Con Docker
docker-compose exec redis redis-cli
```

## Comandos Útiles

```bash
# Ver todos los comandos disponibles
make help

# Reconstruir y levantar
make dev-build

# Bajar todos los servicios
make down

# Ver logs de un servicio específico
make logs-service SERVICE=auth-service

# Reiniciar un servicio
make restart SERVICE=order-service

# Ejecutar tests
make test

# Limpiar todo
make clean
```

## Estructura de Puertos

| Servicio | Puerto |
|----------|--------|
| Gateway | 3000 |
| Auth Service | 3001 |
| Order Service | 3002 |
| Inventory Service | 3003 |
| Production Service | 3004 |
| Logistics Service | 3005 |
| Notification Service | 3006 |
| User Service | 3007 |
| PostgreSQL | 5432 |
| Redis | 6379 |
| pgAdmin | 5050 |

## Troubleshooting

### Puerto ya en uso

```bash
# Encontrar proceso usando el puerto
lsof -i :3000

# Matar proceso
kill -9 <PID>
```

### Contenedores no inician

```bash
# Ver logs detallados
docker-compose logs <servicio>

# Reconstruir desde cero
make clean
make dev-build
```

### Base de datos no conecta

```bash
# Verificar que PostgreSQL esté corriendo
docker-compose ps postgres

# Reiniciar PostgreSQL
docker-compose restart postgres

# Re-ejecutar migraciones
make db-migrate
```

### Redis no conecta

```bash
# Verificar Redis
docker-compose ps redis

# Reiniciar Redis
docker-compose restart redis

# Probar conexión
make redis-cli
> PING
```

## Desarrollo

### Crear un nuevo servicio

```bash
make create-service NAME=mi-servicio PORT=3009
```

### Hot reload

Los servicios están configurados con nodemon para hot reload automático cuando se editan archivos.

### Ejecutar tests

```bash
# Todos los tests
make test

# Test de un servicio específico
cd services/auth-service && npm test
```

## Próximos Pasos

1. Implementar Auth Service (Fase 1)
2. Implementar Order Service (Fase 1)
3. Configurar Frontend React
4. Integrar servicios de producción
5. Configurar integración con Traslap

## Soporte

Para problemas o consultas, contactar al equipo de desarrollo.

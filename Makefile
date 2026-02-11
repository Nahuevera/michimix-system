.PHONY: help install dev build down logs clean test

help: ## Mostrar ayuda
	@grep -E '^[a-zA-Z_-]+:.*?## .*$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $1, $2}'

install: ## Instalar todas las dependencias
	npm install
	cd services/gateway && npm install
	cd services/auth-service && npm install
	cd services/order-service && npm install
	cd services/user-service && npm install
	cd services/inventory-service && npm install
	cd services/production-service && npm install
	cd services/logistics-service && npm install
	cd services/notification-service && npm install

dev: ## Levantar ambiente de desarrollo
	docker-compose up

dev-build: ## Levantar ambiente reconstruyendo imágenes
	docker-compose up --build

build: ## Construir todas las imágenes
	docker-compose build

down: ## Bajar todos los servicios
	docker-compose down

down-volumes: ## Bajar servicios y eliminar volúmenes
	docker-compose down -v

logs: ## Ver logs de todos los servicios
	docker-compose logs -f

logs-service: ## Ver logs de un servicio específico (make logs-service SERVICE=auth-service)
	docker-compose logs -f $(SERVICE)

restart: ## Reiniciar un servicio (make restart SERVICE=auth-service)
	docker-compose restart $(SERVICE)

clean: ## Limpiar contenedores, imágenes y volúmenes
	docker-compose down -v --rmi all --remove-orphans

test: ## Ejecutar tests de todos los servicios
	npm test

lint: ## Ejecutar linter en todos los servicios
	npm run lint

setup-services: ## Crear estructura básica de todos los servicios
	./scripts/setup-services.sh

db-migrate: ## Ejecutar migraciones de base de datos
	docker-compose exec postgres psql -U michimix_user -d michimix_db -f /docker-entrypoint-initdb.d/init.sql

db-shell: ## Abrir shell de PostgreSQL
	docker-compose exec postgres psql -U michimix_user -d michimix_db

redis-cli: ## Abrir Redis CLI
	docker-compose exec redis redis-cli

create-service: ## Crear nuevo servicio (make create-service NAME=my-service PORT=3008)
	./scripts/create-service-template.sh $(NAME) $(PORT)

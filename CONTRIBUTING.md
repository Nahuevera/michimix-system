# Guía de Contribución

## Proceso de Desarrollo

### 1. Fork y Clone

```bash
git clone https://github.com/your-username/michimix-system.git
cd michimix-system
```

### 2. Crear Branch

```bash
git checkout -b feature/mi-nueva-feature
# o
git checkout -b fix/mi-bug-fix
```

### 3. Desarrollo

```bash
# Instalar dependencias
make install

# Levantar ambiente
make dev

# Hacer cambios
# ...

# Ejecutar tests
make test

# Ejecutar linter
make lint
```

### 4. Commit

Seguir convenciones de Conventional Commits:

```bash
git commit -m "feat: agregar endpoint de búsqueda de órdenes"
git commit -m "fix: corregir validación de email"
git commit -m "docs: actualizar README con nuevos endpoints"
```

Tipos de commit:
- `feat`: Nueva funcionalidad
- `fix`: Bug fix
- `docs`: Documentación
- `style`: Formato, no cambia código
- `refactor`: Refactorización
- `test`: Agregar tests
- `chore`: Tareas de mantenimiento

### 5. Push y Pull Request

```bash
git push origin feature/mi-nueva-feature
```

Crear Pull Request en GitHub con:
- Descripción clara de los cambios
- Screenshots si aplica
- Tests que pasaron
- Checklist completado

## Estándares de Código

### JavaScript

- Usar ES6+
- 2 espacios de indentación
- Punto y coma al final
- Comillas simples para strings
- Nombres descriptivos para variables y funciones

### Estructura de Archivos

```javascript
// 1. Imports
const express = require('express');
const { validationMiddleware } = require('../middlewares');

// 2. Constantes
const MAX_ITEMS = 100;

// 3. Funciones helper privadas
function _privateHelper() {
  // ...
}

// 4. Funciones exportadas
function publicFunction() {
  // ...
}

// 5. Exports
module.exports = {
  publicFunction
};
```

### Naming Conventions

- Variables y funciones: `camelCase`
- Clases: `PascalCase`
- Constantes: `UPPER_SNAKE_CASE`
- Archivos: `kebab-case.js`
- Carpetas: `kebab-case/`

### Manejo de Errores

```javascript
// ✅ Correcto
try {
  const result = await someOperation();
  return apiResponse(true, result);
} catch (error) {
  console.error('Error in operation:', error);
  return handleError(error, res);
}

// ❌ Incorrecto
const result = await someOperation(); // Sin try-catch
```

### Tests

- Cada función pública debe tener tests
- Coverage mínimo: 70%
- Usar describe/it para organizar
- Tests deben ser independientes

```javascript
describe('OrderService', () => {
  describe('createOrder', () => {
    it('should create order successfully', async () => {
      const order = await orderService.createOrder(validData);
      expect(order).toHaveProperty('id');
    });
    
    it('should throw error with invalid data', async () => {
      await expect(orderService.createOrder(invalidData))
        .rejects.toThrow('Validation error');
    });
  });
});
```

## Pull Request Checklist

- [ ] El código sigue los estándares del proyecto
- [ ] Agregué tests para los nuevos cambios
- [ ] Todos los tests pasan (`make test`)
- [ ] El linter no muestra errores (`make lint`)
- [ ] Actualicé la documentación si es necesario
- [ ] Los commits siguen Conventional Commits
- [ ] El PR tiene una descripción clara

## Revisión de Código

Los PRs requieren:
- 1 aprobación mínimo
- Todos los checks de CI pasando
- Sin conflictos con main

## Reportar Bugs

Usar el template de issues:

**Descripción del bug**
Descripción clara y concisa.

**Pasos para reproducir**
1. Hacer X
2. Hacer Y
3. Ver error

**Comportamiento esperado**
Lo que debería pasar.

**Screenshots**
Si aplica.

**Ambiente**
- OS: [e.g. Ubuntu 22.04]
- Node: [e.g. 18.17.0]
- Docker: [e.g. 24.0.5]

## Preguntas

Para preguntas, abrir una discusión en GitHub Discussions.

¡Gracias por contribuir! 🎉

// services/order-service/tests/unit/productionModel.test.js
// El modelo Production usa connection.execute (no pool.execute directo).
// La secuencia de mocks debe coincidir exactamente con las queries del modelo.
'use strict';

const db         = require('../../src/config/database');
const connection = global.__mockConnection;

describe('Production.create — validaciones de negocio', () => {
  it('lanza error si la orden no existe', async () => {
    const Production = jest.requireActual('../../src/models/Production');
    jest.spyOn(Production, 'findById').mockResolvedValue({ id: 'prod-uuid' });

    // SELECT orders → vacío (orden no encontrada)
    connection.execute.mockResolvedValueOnce([[]]);

    await expect(
      Production.create({ order_id: 'order-uuid', priority: 'NORMAL' })
    ).rejects.toThrow('Orden no encontrada');

    expect(connection.rollback).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
  });

  it('lanza error si la orden no está APROBADA', async () => {
    const Production = jest.requireActual('../../src/models/Production');
    jest.spyOn(Production, 'findById').mockResolvedValue({ id: 'prod-uuid' });

    // SELECT orders → orden en estado PENDIENTE (no APROBADO)
    connection.execute.mockResolvedValueOnce([[{ id: 'order-uuid', status: 'PENDIENTE' }]]);

    await expect(
      Production.create({ order_id: 'order-uuid' })
    ).rejects.toThrow('Solo se pueden crear órdenes de producción para órdenes APROBADAS');

    expect(connection.rollback).toHaveBeenCalled();
  });

  it('lanza error si ya existe producción para esa orden', async () => {
    const Production = jest.requireActual('../../src/models/Production');
    jest.spyOn(Production, 'findById').mockResolvedValue({ id: 'prod-uuid' });

    connection.execute
      .mockResolvedValueOnce([[{ id: 'order-uuid', status: 'APROBADO' }]]) // SELECT orders → OK
      .mockResolvedValueOnce([[{ id: 'existing-prod' }]]);                  // SELECT production_orders → ya existe

    await expect(
      Production.create({ order_id: 'order-uuid' })
    ).rejects.toThrow('Ya existe una orden de producción para esta orden');

    expect(connection.rollback).toHaveBeenCalled();
  });

  it('hace rollback si falla el INSERT de producción', async () => {
    const Production = jest.requireActual('../../src/models/Production');
    jest.spyOn(Production, 'findById').mockResolvedValue({ id: 'prod-uuid' });

    connection.execute
      .mockResolvedValueOnce([[{ id: 'order-uuid', status: 'APROBADO' }]]) // SELECT orders
      .mockResolvedValueOnce([[]])                                           // SELECT existing → vacío
      .mockRejectedValueOnce(new Error('DB error'));                         // INSERT production_orders → falla

    await expect(
      Production.create({ order_id: 'order-uuid' })
    ).rejects.toThrow('DB error');

    expect(connection.rollback).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
  });

  it('usa transacción completa en el happy path', async () => {
    const Production = jest.requireActual('../../src/models/Production');
    const mockProduction = { id: 'prod-uuid', status: 'PENDING' };
    jest.spyOn(Production, 'findById').mockResolvedValue(mockProduction);
    jest.spyOn(Production, 'addLog').mockResolvedValue(undefined);

    connection.execute
      .mockResolvedValueOnce([[{ id: 'order-uuid', status: 'APROBADO' }]]) // SELECT orders
      .mockResolvedValueOnce([[]])                                           // SELECT existing → vacío
      .mockResolvedValueOnce([{ affectedRows: 1 }])                         // INSERT production_orders
      .mockResolvedValueOnce([[{ product_id: 'p1', quantity: 2 }]])         // SELECT order_items
      .mockResolvedValueOnce([{ affectedRows: 1 }]);                        // INSERT production_order_items

    const result = await Production.create({ order_id: 'order-uuid', priority: 'NORMAL' });

    expect(connection.beginTransaction).toHaveBeenCalled();
    expect(connection.commit).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
    expect(result).toEqual(mockProduction);
  });
});

describe('Production.startProduction', () => {
  it('lanza error si la producción no existe', async () => {
    const Production = jest.requireActual('../../src/models/Production');

    // El modelo hace getConnection + execute SELECT
    connection.execute.mockResolvedValueOnce([[]]); // no encontrada

    await expect(
      Production.startProduction('prod-uuid', 'user-id')
    ).rejects.toThrow('Orden de producción no encontrada');
  });

  it('lanza error si la producción no está PENDING', async () => {
    const Production = jest.requireActual('../../src/models/Production');

    connection.execute.mockResolvedValueOnce([[{ id: 'prod-uuid', status: 'IN_PROGRESS' }]]);

    await expect(
      Production.startProduction('prod-uuid', 'user-id')
    ).rejects.toThrow('Solo se pueden iniciar órdenes PENDIENTES');
  });
});

describe('Production.completeProduction', () => {
  it('lanza error si la producción no existe', async () => {
    const Production = jest.requireActual('../../src/models/Production');

    connection.execute.mockResolvedValueOnce([[]]); // no encontrada

    await expect(
      Production.completeProduction('prod-uuid', 'user-id')
    ).rejects.toThrow('Orden de producción no encontrada');
  });

  it('lanza error si la producción no está IN_PROGRESS', async () => {
    const Production = jest.requireActual('../../src/models/Production');

    connection.execute.mockResolvedValueOnce([[{ id: 'prod-uuid', status: 'PENDING' }]]);

    await expect(
      Production.completeProduction('prod-uuid', 'user-id')
    ).rejects.toThrow('Solo se pueden completar órdenes EN PROGRESO');
  });
});
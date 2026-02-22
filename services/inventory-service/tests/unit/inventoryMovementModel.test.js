// services/inventory-service/tests/unit/inventoryMovementModel.test.js
// InventoryMovement usa pool.execute para create/findById y pool.query para lists
'use strict';

const db = require('../../src/config/database');

const mockMovement = {
  id: 'mov-uuid-123', product_id: 'prod-uuid-123',
  type: 'IN', quantity: 10, previous_stock: 50, new_stock: 60,
  reason: 'Reposición', user_id: 'user-uuid',
};

describe('InventoryMovement.create', () => {
  it('usa INSERT con prepared statement', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[mockMovement], []]);

    const result = await InventoryMovement.create({
      product_id: 'prod-uuid-123', type: 'IN', quantity: 10,
      previous_stock: 50, new_stock: 60, reason: 'Reposición', user_id: 'user-uuid'
    });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/INSERT INTO inventory_movements/i);
    expect(params).toContain('prod-uuid-123');
    expect(params).toContain('IN');
    expect(params).toContain(10);
    expect(query).not.toContain('prod-uuid-123');
  });
});

describe('InventoryMovement.findById', () => {
  it('usa prepared statement WHERE im.id = ?', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.execute.mockResolvedValueOnce([[mockMovement], []]);

    await InventoryMovement.findById('mov-uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE im\.id = \?/i);
    expect(params).toContain('mov-uuid-123');
    expect(query).not.toContain('mov-uuid-123');
  });

  it('retorna undefined si no existe', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.execute.mockResolvedValueOnce([[], []]);

    const result = await InventoryMovement.findById('uuid-fake');
    expect(result).toBeFalsy();
  });
});

describe('InventoryMovement.listByProduct', () => {
  it('filtra por product_id con prepared statement', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.query
      .mockResolvedValueOnce([[mockMovement]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const result = await InventoryMovement.listByProduct('prod-uuid-123', { page: 1, limit: 10 });

    const [query, params] = db.query.mock.calls[0];
    expect(query).toMatch(/WHERE im\.product_id = \?/i);
    expect(params).toContain('prod-uuid-123');
    expect(result.movements).toBeDefined();
    expect(result.pagination.total).toBe(1);
  });
});

describe('InventoryMovement.list', () => {
  it('retorna todos los movimientos sin filtros', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.query
      .mockResolvedValueOnce([[mockMovement]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const result = await InventoryMovement.list({ page: 1, limit: 10 });
    expect(Array.isArray(result.movements)).toBe(true);
  });

  it('filtra por type con prepared statement', async () => {
    const InventoryMovement = jest.requireActual('../../src/models/InventoryMovement');
    db.query
      .mockResolvedValueOnce([[mockMovement]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    await InventoryMovement.list({ type: 'IN' });

    const [query, params] = db.query.mock.calls[0];
    expect(query).toMatch(/im\.type = \?/i);
    expect(params).toContain('IN');
    expect(query).not.toContain("'IN'");
  });
});
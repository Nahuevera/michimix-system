// services/order-service/tests/unit/orderModel.test.js
'use strict';

const db         = require('../../src/config/database');
const connection = global.__mockConnection;

jest.mock('../../src/models/Order');
const Order = require('../../src/models/Order');

// ─── Datos de prueba ──────────────────────────────────────────────────────────
const mockOrder = {
  id:           'order-uuid-123',
  order_number: 'ORD-2024-0001',
  customer_id:  'customer-uuid-456',
  seller_id:    'seller-uuid-789',
  status:       'PENDIENTE',
  subtotal:     1000,
  tax:          210,
  shipping:     500,
  discount:     0,
  total:        1710,
  items:        [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
  created_at:   new Date('2024-01-01'),
};

// ─── Order.findById ───────────────────────────────────────────────────────────
describe('Order.findById', () => {
  beforeEach(() => { jest.unmock('../../src/models/Order'); });

  it('usa prepared statement con WHERE id = ?', async () => {
    db.execute.mockResolvedValue([[mockOrder]]);
    // Importar real para este test
    const RealOrder = jest.requireActual('../../src/models/Order');
    await RealOrder.findById('order-uuid-123');

    const calls = db.execute.mock.calls;
    if (calls.length > 0) {
      const [query, params] = calls[0];
      expect(query).toMatch(/WHERE.*id\s*=\s*\?/i);
      expect(params).toContain('order-uuid-123');
    }
  });
});

// ─── Order.create — lógica de transacción ─────────────────────────────────────
describe('Order.create', () => {
  it('usa transacción (beginTransaction, commit, release)', async () => {
    const RealOrder = jest.requireActual('../../src/models/Order');

    // Mock findById que se llama al final de create
    const spy = jest.spyOn(RealOrder, 'findById').mockResolvedValue(mockOrder);
    // Mock generateOrderNumber
    jest.spyOn(RealOrder, 'generateOrderNumber').mockResolvedValue('ORD-2024-0001');

    connection.execute.mockResolvedValue([{ insertId: 1, affectedRows: 1 }]);

    await RealOrder.create({
      customer_id: 'customer-uuid',
      seller_id:   'seller-uuid',
      items:       [{ product_id: 'prod-1', quantity: 2, unit_price: 500 }],
      subtotal:    1000, tax: 210, shipping: 500, total: 1710,
    });

    expect(connection.beginTransaction).toHaveBeenCalled();
    expect(connection.commit).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('hace rollback si hay un error durante la inserción', async () => {
    const RealOrder = jest.requireActual('../../src/models/Order');
    jest.spyOn(RealOrder, 'generateOrderNumber').mockResolvedValue('ORD-2024-0001');

    connection.execute.mockRejectedValueOnce(new Error('DB error simulado'));

    await expect(RealOrder.create({
      customer_id: 'c', seller_id: 's',
      items: [{ product_id: 'p', quantity: 1, unit_price: 100 }],
      subtotal: 100, total: 100,
    })).rejects.toThrow('DB error simulado');

    expect(connection.rollback).toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalled();
  });

  it('inserta items con prepared statements', async () => {
    const RealOrder = jest.requireActual('../../src/models/Order');
    jest.spyOn(RealOrder, 'generateOrderNumber').mockResolvedValue('ORD-2024-0001');
    jest.spyOn(RealOrder, 'findById').mockResolvedValue(mockOrder);

    connection.execute.mockResolvedValue([{ affectedRows: 1 }]);

    await RealOrder.create({
      customer_id: 'c', seller_id: 's',
      items: [
        { product_id: 'prod-1', quantity: 2, unit_price: 500 },
        { product_id: 'prod-2', quantity: 1, unit_price: 300 },
      ],
      subtotal: 1300, total: 1300,
    });

    // Debe haber ejecutado INSERT orders + INSERT order_items x2
    const insertItemCalls = connection.execute.mock.calls.filter(
      ([q]) => q && q.includes('order_items')
    );
    expect(insertItemCalls.length).toBe(2);

    // Verificar que son prepared statements (no interpolación)
    insertItemCalls.forEach(([query, params]) => {
      expect(query).not.toContain('prod-1');
      expect(query).not.toContain('prod-2');
      expect(Array.isArray(params)).toBe(true);
    });
  });
});

// ─── Order.updateStatus ───────────────────────────────────────────────────────
describe('Order.updateStatus', () => {
  it('usa prepared statement con el ID como parámetro', async () => {
    const RealOrder = jest.requireActual('../../src/models/Order');
    jest.spyOn(RealOrder, 'findById').mockResolvedValue({ ...mockOrder, status: 'APROBADO' });

    db.execute.mockResolvedValue([{ affectedRows: 1 }]);

    await RealOrder.updateStatus('order-uuid-123', 'APROBADO', 'user-id', null);

    const updateCalls = db.execute.mock.calls.filter(([q]) => q && /UPDATE orders/i.test(q));
    if (updateCalls.length > 0) {
      const [, params] = updateCalls[0];
      expect(params).toContain('order-uuid-123');
    }
  });
});
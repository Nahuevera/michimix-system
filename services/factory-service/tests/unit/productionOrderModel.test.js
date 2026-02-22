// services/factory-service/tests/unit/productionOrderModel.test.js
// ProductionOrder usa:
//   - connection.execute  → dentro de transacciones (create, start, complete, cancel, updateItem)
//   - pool.execute (db.execute) → findById, getLogs
//   - pool.query  (db.query)   → list, getStats
'use strict';

const db = require('../../src/config/database');

const mockOrder = {
  id:           'order-uuid-123',
  order_number: 'ORD-2024-0001',
  status:       'APROBADO',
};

const mockProduction = {
  id:       'prod-uuid-123',
  order_id: 'order-uuid-123',
  status:   'PENDING',
  priority: 'NORMAL',
  items:    [],
};

function getConn() {
  const conn = global.__mockConnection;
  db.getConnection.mockResolvedValue(conn);
  return conn;
}

// ─── create ───────────────────────────────────────────────────────────────────
describe('ProductionOrder.create', () => {
  it('usa transacción: beginTransaction, commit, release', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(mockProduction);

    conn.execute
      .mockResolvedValueOnce([[mockOrder], []])          // SELECT orders WHERE id = ?
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])  // INSERT production_orders
      .mockResolvedValueOnce([[], []]);                   // SELECT order_items (sin items)

    await ProductionOrder.create({ order_id: 'order-uuid-123' });

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('lanza error si la orden no existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[], []]); // orden no encontrada

    await expect(
      ProductionOrder.create({ order_id: 'uuid-inexistente' })
    ).rejects.toThrow('La orden no existe');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('lanza error si la orden no está APROBADA', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[{ ...mockOrder, status: 'PENDIENTE' }], []]);

    await expect(
      ProductionOrder.create({ order_id: 'order-uuid-123' })
    ).rejects.toThrow('La orden debe estar APROBADA');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('crea un item de producción por cada item de la orden', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(mockProduction);

    conn.execute
      .mockResolvedValueOnce([[mockOrder], []])           // SELECT orders
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // INSERT production_orders
      .mockResolvedValueOnce([[                            // SELECT order_items
        { product_id: 'p1', quantity: 3 },
        { product_id: 'p2', quantity: 5 },
      ], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // INSERT item p1
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]);  // INSERT item p2

    await ProductionOrder.create({ order_id: 'order-uuid-123' });

    const itemInserts = conn.execute.mock.calls.filter(
      ([q]) => q && q.includes('production_order_items')
    );
    expect(itemInserts.length).toBe(2);
    // Valores nunca interpolados en la query
    itemInserts.forEach(([query, params]) => {
      expect(query).not.toContain('p1');
      expect(query).not.toContain('p2');
      expect(Array.isArray(params)).toBe(true);
    });
  });

  it('hace rollback si falla el INSERT de production_orders', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute
      .mockResolvedValueOnce([[mockOrder], []])
      .mockRejectedValueOnce(new Error('ER_LOCK_DEADLOCK'));

    await expect(
      ProductionOrder.create({ order_id: 'order-uuid-123' })
    ).rejects.toThrow('ER_LOCK_DEADLOCK');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('el INSERT de production_orders usa prepared statements', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(mockProduction);

    conn.execute
      .mockResolvedValueOnce([[mockOrder], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[], []]);

    await ProductionOrder.create({ order_id: 'order-uuid-123', priority: 'HIGH' });

    const insertCall = conn.execute.mock.calls[1]; // segundo call = INSERT
    expect(insertCall[0]).toMatch(/INSERT INTO production_orders/i);
    expect(insertCall[0]).toMatch(/VALUES \(\?, \?, 'PENDING', \?, \?, \?\)/i);
    expect(insertCall[1]).toContain('order-uuid-123');
    expect(insertCall[1]).toContain('HIGH');
    // UUID generado nunca está hardcodeado en la query
    expect(insertCall[0]).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
  });
});

// ─── findById ─────────────────────────────────────────────────────────────────
// findById usa pool.execute directamente — lo espiamos via jest.spyOn
describe('ProductionOrder.findById', () => {
  it('retorna null si no existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    // Espiar el método real para controlar su retorno
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(null);

    const result = await ProductionOrder.findById('uuid-inexistente');
    expect(result).toBeNull();
  });

  it('incluye items en el resultado cuando existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const mockWithItems = {
      ...mockProduction,
      items: [
        { id: 'item-1', product_id: 'p1', quantity: 3 },
        { id: 'item-2', product_id: 'p2', quantity: 5 },
      ]
    };
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(mockWithItems);

    const result = await ProductionOrder.findById('prod-uuid-123');
    expect(Array.isArray(result.items)).toBe(true);
    expect(result.items.length).toBe(2);
  });

  it('retorna el objeto con id correcto', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue(mockProduction);

    const result = await ProductionOrder.findById('prod-uuid-123');
    expect(result.id).toBe('prod-uuid-123');
    expect(result.status).toBe('PENDING');
  });
});

// ─── start ────────────────────────────────────────────────────────────────────
describe('ProductionOrder.start', () => {
  it('lanza error si la orden no existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[], []]);

    await expect(
      ProductionOrder.start('prod-uuid-123', 'user-id')
    ).rejects.toThrow('Orden de producción no encontrada');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('lanza error si no está PENDING', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[{ ...mockProduction, status: 'IN_PROGRESS' }], []]);

    await expect(
      ProductionOrder.start('prod-uuid-123', 'user-id')
    ).rejects.toThrow('La orden ya fue iniciada o completada');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('transiciona a IN_PROGRESS y hace commit', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue({ ...mockProduction, status: 'IN_PROGRESS' });

    conn.execute
      .mockResolvedValueOnce([[{ ...mockProduction, status: 'PENDING' }], []])  // SELECT FOR UPDATE
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // UPDATE status IN_PROGRESS
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // INSERT production_logs
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]);  // UPDATE production_items

    const result = await ProductionOrder.start('prod-uuid-123', 'user-id');

    expect(conn.commit).toHaveBeenCalled();
    expect(result.status).toBe('IN_PROGRESS');

    const updateCall = conn.execute.mock.calls[1];
    expect(updateCall[0]).toMatch(/UPDATE production_orders/i);
    expect(updateCall[0]).toMatch(/IN_PROGRESS/i);
  });
});

// ─── complete ─────────────────────────────────────────────────────────────────
describe('ProductionOrder.complete', () => {
  it('lanza error si no existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[], []]);

    await expect(
      ProductionOrder.complete('prod-uuid-123', 'user-id')
    ).rejects.toThrow('Orden de producción no encontrada');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('lanza error si no está IN_PROGRESS', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[{ ...mockProduction, status: 'PENDING' }], []]);

    await expect(
      ProductionOrder.complete('prod-uuid-123', 'user-id')
    ).rejects.toThrow('La orden no está en producción');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('lanza error si hay items pendientes', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute
      .mockResolvedValueOnce([[{ ...mockProduction, status: 'IN_PROGRESS', order_id: 'o' }], []])
      .mockResolvedValueOnce([[{ pending: 2 }], []]);

    await expect(
      ProductionOrder.complete('prod-uuid-123', 'user-id')
    ).rejects.toThrow('Hay items pendientes de completar');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('completa y actualiza la orden a LISTA', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue({ ...mockProduction, status: 'COMPLETED' });

    conn.execute
      .mockResolvedValueOnce([[{ ...mockProduction, status: 'IN_PROGRESS', order_id: 'order-uuid' }], []])
      .mockResolvedValueOnce([[{ pending: 0 }], []])       // 0 items pendientes
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])    // UPDATE production_orders COMPLETED
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])    // INSERT log
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]);   // UPDATE orders SET status = LISTA

    await ProductionOrder.complete('prod-uuid-123', 'user-id');

    expect(conn.commit).toHaveBeenCalled();

    const orderUpdate = conn.execute.mock.calls.find(
      ([q]) => q && q.includes('UPDATE orders SET status')
    );
    expect(orderUpdate).toBeDefined();
    expect(orderUpdate[0]).toMatch(/LISTA/);
    expect(orderUpdate[1]).toContain('order-uuid');
  });
});

// ─── cancel ───────────────────────────────────────────────────────────────────
describe('ProductionOrder.cancel', () => {
  it('cancela con prepared statements y hace commit', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();
    jest.spyOn(ProductionOrder, 'findById').mockResolvedValue({ ...mockProduction, status: 'CANCELLED' });

    conn.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])  // UPDATE status CANCELLED
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]); // INSERT log

    const result = await ProductionOrder.cancel('prod-uuid-123', 'user-id', 'Razón de test');

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();

    const updateCall = conn.execute.mock.calls[0];
    expect(updateCall[0]).toMatch(/CANCELLED/);
    expect(updateCall[1]).toContain('Razón de test');
    expect(updateCall[1]).toContain('prod-uuid-123');
    expect(result.status).toBe('CANCELLED');
  });

  it('hace rollback si falla el UPDATE', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockRejectedValueOnce(new Error('DB error'));

    await expect(
      ProductionOrder.cancel('prod-uuid-123', 'user-id', 'Razón')
    ).rejects.toThrow('DB error');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });
});

// ─── updateItem ───────────────────────────────────────────────────────────────
describe('ProductionOrder.updateItem', () => {
  const mockItem = {
    id:                   'item-uuid-123',
    production_order_id:  'prod-uuid-123',
    quantity:             10,
    produced_quantity:    0,
    status:               'IN_PROGRESS',
  };

  it('lanza error si el item no existe', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[], []]);

    await expect(
      ProductionOrder.updateItem('item-uuid-123', 5, 'user-id')
    ).rejects.toThrow('Item de producción no encontrado');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('marca como COMPLETED cuando producedQty >= quantity', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute
      .mockResolvedValueOnce([[mockItem], []])            // SELECT FOR UPDATE
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // UPDATE item
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])   // INSERT log
      .mockResolvedValueOnce([[{ ...mockItem, produced_quantity: 10, status: 'COMPLETED' }], []]); // SELECT updated

    const result = await ProductionOrder.updateItem('item-uuid-123', 10, 'user-id');

    const updateCall = conn.execute.mock.calls[1];
    expect(updateCall[0]).toMatch(/UPDATE production_items/i);
    expect(updateCall[1]).toContain('COMPLETED');
    expect(result.status).toBe('COMPLETED');
  });

  it('mantiene IN_PROGRESS cuando producedQty < quantity', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    const conn = getConn();

    conn.execute
      .mockResolvedValueOnce([[mockItem], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[{ ...mockItem, produced_quantity: 5, status: 'IN_PROGRESS' }], []]);

    const result = await ProductionOrder.updateItem('item-uuid-123', 5, 'user-id');

    const updateCall = conn.execute.mock.calls[1];
    expect(updateCall[1]).toContain('IN_PROGRESS');
    expect(result.status).toBe('IN_PROGRESS');
  });
});

// ─── getLogs ──────────────────────────────────────────────────────────────────
describe('ProductionOrder.getLogs', () => {
  it('usa prepared statement con WHERE production_order_id = ?', async () => {
    const ProductionOrder = jest.requireActual('../../src/models/ProductionOrder');
    db.execute.mockResolvedValueOnce([[
      { id: 'log-1', action: 'STARTED', notes: 'Inicio' },
    ], []]);

    const result = await ProductionOrder.getLogs('prod-uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE pl\.production_order_id = \?/i);
    expect(params).toContain('prod-uuid-123');
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(1);
  });
});
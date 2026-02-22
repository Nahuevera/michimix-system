// services/stock-service/tests/unit/stockModel.test.js
// El modelo Stock.js (real) usa:
//   - db.query para SELECTs sin transacción
//   - connection.query (NO connection.execute) dentro de transacciones
//   - reserveStock retorna { order_id, items, reserved_at } (no array)
//   - releaseStock retorna { order_id, items, released_at } (no array)
'use strict';

const db = require('../../src/config/database');

const mockProduct = {
  id:        'prod-uuid-123',
  sku:       'CAT-001',
  name:      'Arena para Gatos',
  stock:     50,
  min_stock: 10,
  active:    1,
  price:     1500,
};

function getConn() {
  const conn = global.__mockConnection;
  db.getConnection.mockResolvedValue(conn);
  return conn;
}

// ─── getProductStock ──────────────────────────────────────────────────────────
describe('Stock.getProductStock', () => {
  it('usa prepared statement con WHERE p.id = ?', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[mockProduct]]);

    const result = await Stock.getProductStock('prod-uuid-123');

    const [query, params] = db.query.mock.calls[0];
    expect(query).toMatch(/WHERE p\.id = \?/i);
    expect(params).toContain('prod-uuid-123');
    expect(query).not.toContain('prod-uuid-123');
    expect(result.id).toBe('prod-uuid-123');
  });

  it('retorna null si el producto no existe', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[]]);

    const result = await Stock.getProductStock('uuid-inexistente');
    expect(result).toBeNull();
  });

  it('la query incluye CASE WHEN para calcular status', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[mockProduct]]);

    await Stock.getProductStock('prod-uuid-123');

    const [query] = db.query.mock.calls[0];
    expect(query).toMatch(/CASE/i);
    expect(query).toMatch(/WHEN/i);
  });
});

// ─── getAllStockLevels ────────────────────────────────────────────────────────
describe('Stock.getAllStockLevels', () => {
  it('retorna todos los productos', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[mockProduct, { ...mockProduct, id: 'p2' }]]);

    const results = await Stock.getAllStockLevels();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);
  });

  it('filtra por status=low sin interpolar valor', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[mockProduct]]);

    await Stock.getAllStockLevels({ status: 'low' });

    const [query] = db.query.mock.calls[0];
    expect(query).toMatch(/stock <= p\.min_stock/i);
    expect(query).not.toContain("'low'");
  });

  it('filtra por active con prepared statement', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[mockProduct]]);

    await Stock.getAllStockLevels({ active: 1 });

    const [query, params] = db.query.mock.calls[0];
    expect(query).toMatch(/active = \?/i);
    expect(params).toContain(1);
  });
});

// ─── addStock ─────────────────────────────────────────────────────────────────
// El modelo usa connection.query (NO connection.execute)
// connection.query retorna [rows] — la destructuración const [products] = await connection.query(...)
// → connection.query debe retornar [[mockProduct]] para que products = [mockProduct]
describe('Stock.addStock', () => {
  it('usa transacción y calcula nuevo stock correctamente', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[mockProduct]])       // SELECT FOR UPDATE → products = [mockProduct]
      .mockResolvedValueOnce([{ affectedRows: 1 }]) // UPDATE stock
      .mockResolvedValueOnce([{ affectedRows: 1 }]); // INSERT movement

    const result = await Stock.addStock('prod-uuid-123', 10, 'Reposición', 'user-id');

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
    expect(result.new_stock).toBe(60);
    expect(result.previous_stock).toBe(50);
    expect(result.quantity_added).toBe(10);
  });

  it('lanza error si el producto no existe', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[]]); // vacío

    await expect(
      Stock.addStock('uuid-inexistente', 10, 'Test', 'user-id')
    ).rejects.toThrow('Producto no encontrado');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('hace rollback si falla el UPDATE', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[mockProduct]])
      .mockRejectedValueOnce(new Error('DB error'));

    await expect(
      Stock.addStock('prod-uuid-123', 10, 'Test', 'user-id')
    ).rejects.toThrow('DB error');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('usa prepared statements en UPDATE e INSERT', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[mockProduct]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    await Stock.addStock('prod-uuid-123', 10, 'Test', 'user-id');

    const updateCall = conn.query.mock.calls[1];
    expect(updateCall[0]).toMatch(/UPDATE products SET stock = \?/i);
    expect(updateCall[1]).toContain(60);
    expect(updateCall[1]).toContain('prod-uuid-123');

    const insertCall = conn.query.mock.calls[2];
    expect(insertCall[0]).toMatch(/INSERT INTO stock_movements/i);
    expect(insertCall[1]).toContain('prod-uuid-123');
  });
});

// ─── subtractStock ────────────────────────────────────────────────────────────
describe('Stock.subtractStock', () => {
  it('descuenta el stock correctamente', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[mockProduct]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const result = await Stock.subtractStock('prod-uuid-123', 5, 'Venta', 'user-id');

    expect(result.new_stock).toBe(45);
    expect(result.previous_stock).toBe(50);
    expect(result.quantity_subtracted).toBe(5);
    expect(conn.commit).toHaveBeenCalled();
  });

  it('lanza error si stock insuficiente', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[{ ...mockProduct, stock: 3 }]]);

    await expect(
      Stock.subtractStock('prod-uuid-123', 10, 'Venta', 'user-id')
    ).rejects.toThrow('Stock insuficiente');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('lanza error si el producto no existe', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[]]);

    await expect(
      Stock.subtractStock('uuid-inexistente', 5, 'Test', 'user-id')
    ).rejects.toThrow('Producto no encontrado');
  });
});

// ─── reserveStock ─────────────────────────────────────────────────────────────
// reserveStock retorna { order_id, items: [...], reserved_at }
describe('Stock.reserveStock', () => {
  it('reserva múltiples items y retorna { order_id, items }', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[{ ...mockProduct, id: 'prod-1', stock: 20 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[{ ...mockProduct, id: 'prod-2', stock: 30 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const result = await Stock.reserveStock(
      [{ product_id: 'prod-1', quantity: 5 }, { product_id: 'prod-2', quantity: 3 }],
      'order-uuid', 'user-id'
    );

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(result.order_id).toBe('order-uuid');
    expect(Array.isArray(result.items)).toBe(true);
    expect(result.items.length).toBe(2);
    expect(result.items[0].new_stock).toBe(15); // 20 - 5
    expect(result.items[1].new_stock).toBe(27); // 30 - 3
  });

  it('hace rollback si stock insuficiente', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[{ ...mockProduct, stock: 2 }]]);

    await expect(
      Stock.reserveStock([{ product_id: 'prod-1', quantity: 10 }], 'order-uuid', 'user-id')
    ).rejects.toThrow('Stock insuficiente');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('hace rollback si el producto no existe', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[]]);

    await expect(
      Stock.reserveStock([{ product_id: 'uuid-fake', quantity: 1 }], 'order-uuid', 'user-id')
    ).rejects.toThrow('no encontrado');

    expect(conn.rollback).toHaveBeenCalled();
  });
});

// ─── releaseStock ─────────────────────────────────────────────────────────────
// releaseStock retorna { order_id, items: [...], released_at }
describe('Stock.releaseStock', () => {
  it('libera stock y retorna { order_id, items }', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query
      .mockResolvedValueOnce([[{ ...mockProduct, stock: 45 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);

    const result = await Stock.releaseStock(
      [{ product_id: 'prod-uuid-123', quantity: 5 }],
      'order-uuid', 'user-id', 'Cancelación'
    );

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
    expect(result.order_id).toBe('order-uuid');
    expect(result.items[0].new_stock).toBe(50); // 45 + 5
  });

  it('no lanza error si el producto no existe — lo skipea', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    const conn = getConn();

    conn.query.mockResolvedValueOnce([[]]); // no encontrado

    const result = await Stock.releaseStock(
      [{ product_id: 'uuid-fake', quantity: 5 }],
      'order-uuid', 'user-id', 'Test'
    );

    expect(conn.commit).toHaveBeenCalled();
    expect(result.items).toHaveLength(0); // skipeó el item
  });
});

// ─── getLowStockProducts ──────────────────────────────────────────────────────
describe('Stock.getLowStockProducts', () => {
  it('retorna productos con stock <= min_stock activos', async () => {
    const Stock = jest.requireActual('../../src/models/Stock');
    db.query.mockResolvedValue([[{ id: 'p1', stock: 5, min_stock: 10 }]]);

    const results = await Stock.getLowStockProducts();

    const [query] = db.query.mock.calls[0];
    expect(query).toMatch(/stock <= min_stock/i);
    expect(query).toMatch(/active = 1/i);
    expect(Array.isArray(results)).toBe(true);
  });
});
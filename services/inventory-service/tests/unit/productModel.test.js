// services/inventory-service/tests/unit/productModel.test.js
// Product usa:
//   pool.execute → create, findById, findBySku, update
//   pool.query   → list, search, getCategories, getLowStockProducts, getStats
//   connection.execute → updateStock (transacción)
'use strict';

const db = require('../../src/config/database');

const mockProduct = {
  id: 'prod-uuid-123', sku: 'CAT-001', name: 'Arena para Gatos',
  stock: 50, min_stock: 10, active: 1, price_retail: 1500,
};

function getConn() {
  const conn = global.__mockConnection;
  db.getConnection.mockResolvedValue(conn);
  return conn;
}

// ─── create ───────────────────────────────────────────────────────────────────
describe('Product.create', () => {
  it('usa INSERT con prepared statement y retorna el producto creado', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])  // INSERT
      .mockResolvedValueOnce([[mockProduct], []]);         // findById

    const result = await Product.create({
      sku: 'CAT-001', name: 'Arena para Gatos', price_retail: 1500
    });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/INSERT INTO products/i);
    expect(params).toContain('CAT-001');
    expect(params).toContain('Arena para Gatos');
    // Valores nunca interpolados en la query
    expect(query).not.toContain('CAT-001');
    expect(result.sku).toBe('CAT-001');
  });
});

// ─── findById ─────────────────────────────────────────────────────────────────
describe('Product.findById', () => {
  it('usa prepared statement WHERE id = ?', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.execute.mockResolvedValueOnce([[mockProduct], []]);

    const result = await Product.findById('prod-uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE id = \?/i);
    expect(params).toContain('prod-uuid-123');
    expect(query).not.toContain('prod-uuid-123');
    expect(result.id).toBe('prod-uuid-123');
  });

  it('retorna undefined si no existe', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.execute.mockResolvedValueOnce([[], []]);

    const result = await Product.findById('uuid-fake');
    expect(result).toBeFalsy();
  });
});

// ─── findBySku ────────────────────────────────────────────────────────────────
describe('Product.findBySku', () => {
  it('usa prepared statement WHERE sku = ?', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.execute.mockResolvedValueOnce([[mockProduct], []]);

    await Product.findBySku('CAT-001');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE sku = \?/i);
    expect(params).toContain('CAT-001');
  });
});

// ─── list ─────────────────────────────────────────────────────────────────────
describe('Product.list', () => {
  it('retorna productos con paginación', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.query
      .mockResolvedValueOnce([[mockProduct], []])
      .mockResolvedValueOnce([[{ total: 1 }], []]);

    const result = await Product.list({ page: 1, limit: 10 });

    expect(Array.isArray(result.products)).toBe(true);
    expect(result.pagination.total).toBe(1);
  });

  it('filtra por category con prepared statement', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.query
      .mockResolvedValueOnce([[mockProduct], []])
      .mockResolvedValueOnce([[{ total: 1 }], []]);

    await Product.list({ category: 'Arena Sanitaria' });

    const [query, params] = db.query.mock.calls[0];
    expect(query).toMatch(/category = \?/i);
    expect(params).toContain('Arena Sanitaria');
    expect(query).not.toContain('Arena Sanitaria');
  });

  it('filtra low_stock sin interpolar valor', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.query
      .mockResolvedValueOnce([[mockProduct], []])
      .mockResolvedValueOnce([[{ total: 1 }], []]);

    await Product.list({ low_stock: 'true' });

    const [query] = db.query.mock.calls[0];
    expect(query).toMatch(/stock <= min_stock/i);
    expect(query).not.toContain("'true'");
  });
});

// ─── updateStock ──────────────────────────────────────────────────────────────
describe('Product.updateStock', () => {
  it('ADD: suma stock y hace commit', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    const conn = getConn();
    jest.spyOn(Product, 'findById').mockResolvedValue({ ...mockProduct, stock: 60 });

    conn.execute
      .mockResolvedValueOnce([[mockProduct], []])        // SELECT FOR UPDATE
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])  // UPDATE stock
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]); // INSERT movement

    const result = await Product.updateStock('prod-uuid-123', 10, 'ADD');

    expect(conn.beginTransaction).toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
    expect(result.stock).toBe(60);
  });

  it('SUBTRACT: lanza error si stock insuficiente', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[{ ...mockProduct, stock: 3 }], []]);

    await expect(
      Product.updateStock('prod-uuid-123', 10, 'SUBTRACT')
    ).rejects.toThrow('Stock insuficiente');

    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  it('lanza error si el producto no existe', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    const conn = getConn();

    conn.execute.mockResolvedValueOnce([[], []]);

    await expect(
      Product.updateStock('uuid-fake', 10, 'ADD')
    ).rejects.toThrow('Producto no encontrado');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('hace rollback si falla el UPDATE', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    const conn = getConn();

    conn.execute
      .mockResolvedValueOnce([[mockProduct], []])
      .mockRejectedValueOnce(new Error('DB error'));

    await expect(
      Product.updateStock('prod-uuid-123', 10, 'SET')
    ).rejects.toThrow('DB error');

    expect(conn.rollback).toHaveBeenCalled();
  });

  it('usa prepared statements en UPDATE e INSERT movement', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    const conn = getConn();
    jest.spyOn(Product, 'findById').mockResolvedValue(mockProduct);

    conn.execute
      .mockResolvedValueOnce([[mockProduct], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]);

    await Product.updateStock('prod-uuid-123', 10, 'ADD');

    const updateCall = conn.execute.mock.calls[1];
    expect(updateCall[0]).toMatch(/UPDATE products SET stock = \?/i);
    expect(updateCall[1]).toContain(60);

    const insertCall = conn.execute.mock.calls[2];
    expect(insertCall[0]).toMatch(/INSERT INTO inventory_movements/i);
    expect(insertCall[1]).toContain('prod-uuid-123');
  });
});

// ─── getLowStockProducts ──────────────────────────────────────────────────────
describe('Product.getLowStockProducts', () => {
  it('retorna productos con stock <= min_stock', async () => {
    const Product = jest.requireActual('../../src/models/Product');
    db.query.mockResolvedValueOnce([[{ ...mockProduct, stock: 5 }]]);

    const result = await Product.getLowStockProducts();

    const [query] = db.query.mock.calls[0];
    expect(query).toMatch(/stock <= min_stock/i);
    expect(Array.isArray(result)).toBe(true);
  });
});
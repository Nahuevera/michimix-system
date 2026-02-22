// services/notification-service/tests/unit/notificationModel.test.js
// Notification usa pool.execute para todo — sin transacciones
'use strict';

const db = require('../../src/config/database');

const mockNotification = {
  id: 'notif-uuid-123', user_id: 'user-uuid', role: 'ADMIN',
  type: 'STOCK_ALERT', title: 'Stock Bajo', message: 'Arena baja',
  data: null, link: null, read_at: null,
  created_at: new Date(),
};

describe('Notification.create', () => {
  it('usa INSERT con prepared statement', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[mockNotification], []]);

    const result = await Notification.create({
      role: 'ADMIN', type: 'STOCK_ALERT', title: 'Stock Bajo'
    });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/INSERT INTO notifications/i);
    expect(params).toContain('STOCK_ALERT');
    expect(params).toContain('Stock Bajo');
    expect(query).not.toContain('STOCK_ALERT');
    expect(result.type).toBe('STOCK_ALERT');
  });

  it('serializa el campo data como JSON string', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[mockNotification], []]);

    await Notification.create({
      type: 'STOCK_ALERT', title: 'Test',
      data: { product_id: 'p1', stock: 5 }
    });

    const [, params] = db.execute.mock.calls[0];
    const dataParam = params.find(p => typeof p === 'string' && p.includes('product_id'));
    expect(dataParam).toBeDefined();
    const parsed = JSON.parse(dataParam);
    expect(parsed.product_id).toBe('p1');
  });
});

describe('Notification.findById', () => {
  it('usa prepared statement WHERE id = ?', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[mockNotification], []]);

    await Notification.findById('notif-uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE id = \?/i);
    expect(params).toContain('notif-uuid-123');
    expect(query).not.toContain('notif-uuid-123');
  });

  it('retorna null si no existe', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[], []]);

    const result = await Notification.findById('uuid-fake');
    expect(result).toBeNull();
  });
});

describe('Notification.findByUserId', () => {
  it('filtra por user_id con prepared statement', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[mockNotification], []]);

    const result = await Notification.findByUserId('user-uuid', { limit: 10 });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE user_id = \?/i);
    expect(params).toContain('user-uuid');
    expect(Array.isArray(result)).toBe(true);
  });

  it('agrega AND read_at IS NULL si unread_only=true', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[mockNotification], []]);

    await Notification.findByUserId('user-uuid', { unread_only: true });

    const [query] = db.execute.mock.calls[0];
    expect(query).toMatch(/read_at IS NULL/i);
  });
});

describe('Notification.findByRole', () => {
  it('filtra por role con prepared statement', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[mockNotification], []]);

    await Notification.findByRole('ADMIN', { limit: 50 });

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE role = \?/i);
    expect(params).toContain('ADMIN');
    expect(query).not.toContain("'ADMIN'");
  });

  it('el LIMIT es interpolado de forma segura (número validado)', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[mockNotification], []]);

    await Notification.findByRole('ADMIN', { limit: 25 });

    const [query] = db.execute.mock.calls[0];
    // El LIMIT se interpola como número validado — verificar que es un número, no un string malicioso
    expect(query).toMatch(/LIMIT 25/i);
    expect(query).not.toMatch(/LIMIT 'ADMIN'/i);
  });
});

describe('Notification.markAsRead', () => {
  it('actualiza read_at con WHERE id = ?', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([[{ ...mockNotification, read_at: new Date() }], []]);

    await Notification.markAsRead('notif-uuid-123');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/SET read_at = NOW/i);
    expect(query).toMatch(/WHERE id = \?/i);
    expect(params).toContain('notif-uuid-123');
  });
});

describe('Notification.markAllAsRead', () => {
  it('actualiza por user_id con prepared statement', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([{ affectedRows: 3 }, []]);

    await Notification.markAllAsRead('user-uuid');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/WHERE user_id = \?/i);
    expect(params).toContain('user-uuid');
    expect(query).not.toContain('user-uuid');
  });
});

describe('Notification.getUnreadCount', () => {
  it('retorna el conteo de no leídas', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([[{ count: 5 }], []]);

    const count = await Notification.getUnreadCount('user-uuid');

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/COUNT\(\*\)/i);
    expect(query).toMatch(/read_at IS NULL/i);
    expect(params).toContain('user-uuid');
    expect(count).toBe(5);
  });
});

describe('Notification.deleteOld', () => {
  it('usa prepared statement con INTERVAL ? DAY', async () => {
    const Notification = jest.requireActual('../../src/models/Notification');
    db.execute.mockResolvedValueOnce([{ affectedRows: 10 }, []]);

    const result = await Notification.deleteOld(30);

    const [query, params] = db.execute.mock.calls[0];
    expect(query).toMatch(/INTERVAL \? DAY/i);
    expect(params).toContain(30);
    expect(result).toBe(10);
  });
});
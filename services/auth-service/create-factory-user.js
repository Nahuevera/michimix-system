const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const crypto = require('crypto');

async function createFactoryUser() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'michimix_user',
    password: 'michimix_password',
    database: 'michimix_db'
  });

  try {
    const hashedPassword = await bcrypt.hash('fabrica123', 10);
    const id = crypto.randomUUID();

    const [existing] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      ['fabrica@michimix.com']
    );

    if (existing.length > 0) {
      console.log('⚠️  El usuario de fábrica ya existe');
      return;
    }

    await connection.execute(
      'INSERT INTO users (id, email, password_hash, role, active) VALUES (?, ?, ?, ?, ?)',
      [id, 'fabrica@michimix.com', hashedPassword, 'FACTORY', true]
    );

    console.log('');
    console.log('✅ Usuario de fábrica creado exitosamente');
    console.log('');
    console.log('📧 Email: fabrica@michimix.com');
    console.log('🔑 Password: fabrica123');
    console.log('👤 Rol: FACTORY');
    console.log('');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

createFactoryUser();
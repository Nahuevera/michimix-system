const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function updateSellerPassword() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'michimix_user',
    password: 'michimix_password',
    database: 'michimix_db'
  });

  try {
    // Hash de la nueva contraseña
    const hashedPassword = await bcrypt.hash('vendedor123', 10);

    // Actualizar contraseña
    await connection.execute(
      'UPDATE users SET password_hash = ?, active = 1 WHERE email = ?',
      [hashedPassword, 'vendedor@michimix.com']
    );

    console.log('');
    console.log('✅ Contraseña del vendedor actualizada exitosamente');
    console.log('');
    console.log('📧 Email: vendedor@michimix.com');
    console.log('🔑 Password: vendedor123');
    console.log('👤 Rol: SELLER');
    console.log('');
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

updateSellerPassword();
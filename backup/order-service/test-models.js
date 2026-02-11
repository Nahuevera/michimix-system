require('dotenv').config();
const { generateOrderNumber } = require('./src/utils/orderNumber');
const Order = require('./src/models/Order');
const Customer = require('./src/models/Customer');

async function testModels() {
  console.log('��� Testeando modelos...\n');

  try {
    // Test 1: Generar número de orden
    const orderNumber = generateOrderNumber();
    console.log('✓ Número de orden generado:', orderNumber);

    // Test 2: Buscar clientes existentes
    const customers = await Customer.list({ page: 1, limit: 5 });
    console.log('✓ Clientes encontrados:', customers.customers.length);

    // Test 3: Buscar órdenes
    const orders = await Order.list({ page: 1, limit: 5 });
    console.log('✓ Órdenes encontradas:', orders.orders.length);

    // Test 4: Estadísticas
    const stats = await Order.getStats();
    console.log('✓ Estadísticas:', {
      total: stats.total_orders,
      pending: stats.pending,
      approved: stats.approved
    });

    console.log('\n✅ Todos los tests pasaron!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testModels();

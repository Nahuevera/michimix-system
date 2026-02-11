const pool = require('./src/config/database');
const crypto = require('crypto');

function generateUUID() {
  return crypto.randomUUID();
}

const products = [
  // ==========================================
  // LÍNEA CLASSIC
  // ==========================================
  {
    sku: 'CLASSIC-4KG',
    name: 'Arena Sanitaria MichiMix Classic 4kg',
    description: 'Arena sanitaria aglomerante de alta calidad para gatos. Controla olores y forma grumos firmes para fácil limpieza.',
    category: 'Arena Sanitaria',
    product_line: 'Classic',
    weight: '4kg',
    aroma: null,
    price_distributor: 3800,
    price_petshop: 4500,
    price_retail: 5200,
    stock: 150,
    min_stock: 30
  },
  {
    sku: 'CLASSIC-8KG',
    name: 'Arena Sanitaria MichiMix Classic 8kg',
    description: 'Arena sanitaria aglomerante de alta calidad para gatos. Presentación económica de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Classic',
    weight: '8kg',
    aroma: null,
    price_distributor: 7200,
    price_petshop: 8500,
    price_retail: 9800,
    stock: 120,
    min_stock: 25
  },

  // ==========================================
  // LÍNEA POWER
  // ==========================================
  {
    sku: 'POWER-4KG',
    name: 'Arena Sanitaria MichiMix Power 4kg',
    description: 'Arena sanitaria con mayor poder de absorción. Control superior de olores y humedad.',
    category: 'Arena Sanitaria',
    product_line: 'Power',
    weight: '4kg',
    aroma: null,
    price_distributor: 4200,
    price_petshop: 5000,
    price_retail: 5800,
    stock: 100,
    min_stock: 20
  },
  {
    sku: 'POWER-8KG',
    name: 'Arena Sanitaria MichiMix Power 8kg',
    description: 'Arena sanitaria con mayor poder de absorción. Presentación de 8kg para mayor rendimiento.',
    category: 'Arena Sanitaria',
    product_line: 'Power',
    weight: '8kg',
    aroma: null,
    price_distributor: 8000,
    price_petshop: 9500,
    price_retail: 11000,
    stock: 80,
    min_stock: 15
  },

  // ==========================================
  // LÍNEA SUPER POWER
  // ==========================================
  {
    sku: 'SUPERPOWER-4KG',
    name: 'Arena Sanitaria MichiMix Super Power 4kg',
    description: 'Máxima absorción y control de olores. Fórmula premium para máximo rendimiento.',
    category: 'Arena Sanitaria',
    product_line: 'Super Power',
    weight: '4kg',
    aroma: null,
    price_distributor: 4800,
    price_petshop: 5700,
    price_retail: 6600,
    stock: 90,
    min_stock: 20
  },
  {
    sku: 'SUPERPOWER-8KG',
    name: 'Arena Sanitaria MichiMix Super Power 8kg',
    description: 'Máxima absorción y control de olores. Presentación de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Super Power',
    weight: '8kg',
    aroma: null,
    price_distributor: 9200,
    price_petshop: 10900,
    price_retail: 12600,
    stock: 75,
    min_stock: 15
  },

  // ==========================================
  // LÍNEA PREMIUM
  // ==========================================
  {
    sku: 'PREMIUM-15KG',
    name: 'Arena Sanitaria MichiMix Premium 15kg',
    description: 'La mejor arena sanitaria de MichiMix. Máxima calidad, absorción y control de olores. Presentación de 15kg para profesionales.',
    category: 'Arena Sanitaria',
    product_line: 'Premium',
    weight: '15kg',
    aroma: null,
    price_distributor: 16500,
    price_petshop: 19500,
    price_retail: 22500,
    stock: 60,
    min_stock: 10
  },

  // ==========================================
  // AROMAS - LAVANDA
  // ==========================================
  {
    sku: 'AROMA-LAVANDA-4KG',
    name: 'Arena Sanitaria MichiMix Aroma Lavanda 4kg',
    description: 'Arena sanitaria con fragancia natural de lavanda. Elimina olores y deja un aroma fresco.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '4kg',
    aroma: 'Lavanda',
    price_distributor: 4500,
    price_petshop: 5300,
    price_retail: 6200,
    stock: 70,
    min_stock: 15
  },
  {
    sku: 'AROMA-LAVANDA-8KG',
    name: 'Arena Sanitaria MichiMix Aroma Lavanda 8kg',
    description: 'Arena sanitaria con fragancia natural de lavanda. Presentación de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '8kg',
    aroma: 'Lavanda',
    price_distributor: 8600,
    price_petshop: 10200,
    price_retail: 11800,
    stock: 60,
    min_stock: 12
  },

  // ==========================================
  // AROMAS - LIMÓN
  // ==========================================
  {
    sku: 'AROMA-LIMON-4KG',
    name: 'Arena Sanitaria MichiMix Aroma Limón 4kg',
    description: 'Arena sanitaria con fragancia cítrica de limón. Frescura y control de olores.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '4kg',
    aroma: 'Limón',
    price_distributor: 4500,
    price_petshop: 5300,
    price_retail: 6200,
    stock: 65,
    min_stock: 15
  },
  {
    sku: 'AROMA-LIMON-8KG',
    name: 'Arena Sanitaria MichiMix Aroma Limón 8kg',
    description: 'Arena sanitaria con fragancia cítrica de limón. Presentación de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '8kg',
    aroma: 'Limón',
    price_distributor: 8600,
    price_petshop: 10200,
    price_retail: 11800,
    stock: 55,
    min_stock: 12
  },

  // ==========================================
  // AROMAS - MADRE SELVA
  // ==========================================
  {
    sku: 'AROMA-MADRESELVA-4KG',
    name: 'Arena Sanitaria MichiMix Aroma Madre Selva 4kg',
    description: 'Arena sanitaria con fragancia floral de madre selva. Aroma suave y natural.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '4kg',
    aroma: 'Madre Selva',
    price_distributor: 4500,
    price_petshop: 5300,
    price_retail: 6200,
    stock: 50,
    min_stock: 15
  },
  {
    sku: 'AROMA-MADRESELVA-8KG',
    name: 'Arena Sanitaria MichiMix Aroma Madre Selva 8kg',
    description: 'Arena sanitaria con fragancia floral de madre selva. Presentación de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '8kg',
    aroma: 'Madre Selva',
    price_distributor: 8600,
    price_petshop: 10200,
    price_retail: 11800,
    stock: 45,
    min_stock: 12
  },

  // ==========================================
  // AROMAS - JAZMÍN
  // ==========================================
  {
    sku: 'AROMA-JAZMIN-4KG',
    name: 'Arena Sanitaria MichiMix Aroma Jazmín 4kg',
    description: 'Arena sanitaria con fragancia delicada de jazmín. Elegancia y frescura.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '4kg',
    aroma: 'Jazmín',
    price_distributor: 4500,
    price_petshop: 5300,
    price_retail: 6200,
    stock: 55,
    min_stock: 15
  },
  {
    sku: 'AROMA-JAZMIN-8KG',
    name: 'Arena Sanitaria MichiMix Aroma Jazmín 8kg',
    description: 'Arena sanitaria con fragancia delicada de jazmín. Presentación de 8kg.',
    category: 'Arena Sanitaria',
    product_line: 'Aromas',
    weight: '8kg',
    aroma: 'Jazmín',
    price_distributor: 8600,
    price_petshop: 10200,
    price_retail: 11800,
    stock: 50,
    min_stock: 12
  }
];

async function seedProducts() {
  console.log('🌱 Iniciando seed de productos MichiMix...');
  
  try {
    // Verificar si ya existen productos
    const [existingProducts] = await pool.query('SELECT COUNT(*) as count FROM products');
    
    if (existingProducts[0].count > 0) {
      console.log('⚠️  Ya existen productos en la base de datos.');
      console.log('   Solo se insertarán productos nuevos (basado en SKU).');
    }
    
    // Insertar productos
    console.log('📦 Insertando productos...');
    console.log('');
    
    let insertados = 0;
    let omitidos = 0;
    
    for (const product of products) {
      // Verificar si el SKU ya existe
      const [existing] = await pool.query('SELECT id FROM products WHERE sku = ?', [product.sku]);
      
      if (existing.length > 0) {
        console.log(`  ⏭️  ${product.sku} - Ya existe (omitido)`);
        omitidos++;
        continue;
      }
      
      const id = generateUUID();
      const price = product.price_retail; // Precio base es retail
      
      const query = `
        INSERT INTO products (
          id, sku, name, description, category, product_line, weight, aroma,
          price, price_distributor, price_petshop, price_retail,
          stock, min_stock, active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, true)
      `;
      
      await pool.execute(query, [
        id,
        product.sku,
        product.name,
        product.description,
        product.category,
        product.product_line,
        product.weight,
        product.aroma,
        price,
        product.price_distributor,
        product.price_petshop,
        product.price_retail,
        product.stock,
        product.min_stock
      ]);
      
      console.log(`  ✅ ${product.sku} - ${product.name}`);
      console.log(`     💰 Distribuidor: $${product.price_distributor} | Pet-Shop: $${product.price_petshop} | Tienda: $${product.price_retail}`);
      insertados++;
    }
    
    console.log('');
    console.log('✅ Seed completado!');
    console.log('');
    console.log(`📊 Resultados:`);
    console.log(`   - Productos insertados: ${insertados}`);
    console.log(`   - Productos omitidos: ${omitidos}`);
    console.log(`   - Total en catálogo: ${insertados + omitidos}`);
    console.log('');
    console.log('📋 Resumen por línea:');
    console.log('  - Classic: 2 productos (4kg, 8kg)');
    console.log('  - Power: 2 productos (4kg, 8kg)');
    console.log('  - Super Power: 2 productos (4kg, 8kg)');
    console.log('  - Premium: 1 producto (15kg)');
    console.log('  - Aromas: 8 productos');
    console.log('    • Lavanda: 4kg, 8kg');
    console.log('    • Limón: 4kg, 8kg');
    console.log('    • Madre Selva: 4kg, 8kg');
    console.log('    • Jazmín: 4kg, 8kg');
    console.log('');
    console.log('💰 Grupos de precios configurados:');
    console.log('  - Distribuidores: Precio más bajo');
    console.log('  - Pet-Shop: Precio intermedio');
    console.log('  - Tienda (Retail): Precio público');
    console.log('');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en seed:', error);
    process.exit(1);
  }
}

seedProducts();
const Customer = require('../models/Customer');
const addressService = require('../services/addressService'); // ✅ AGREGAR ESTA LÍNEA


class CustomerController {
  async create(req, res) {
    try {
      const { name, phone, email, address, province, city, postal_code, notes } = req.body;
      const seller_id = req.user.id;

      console.log('📝 Creating customer for seller:', seller_id);

      if (!name) {
        return res.status(400).json({ error: 'El nombre es requerido' });
      }

      // Verificar si ya existe para este vendedor
      if (email || phone) {
        const existing = await Customer.findByEmailOrPhone(email, phone);
        if (existing && existing.seller_id === seller_id) {
          return res.status(400).json({ 
            error: 'Ya tienes un cliente registrado con ese email o teléfono' 
          });
        }
      }

      const customer = await Customer.create({
        name,
        phone,
        email,
        address,
        province,
        city,
        postal_code,
        notes,
        seller_id
      });

      console.log('✅ Customer created:', customer.id);

      res.status(201).json(customer);
    } catch (error) {
      console.error('❌ Error creating customer:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const user = req.user;

      const filters = {
        page: parseInt(page),
        limit: parseInt(limit)
      };

      // Los vendedores solo ven sus propios clientes
      if (user.role === 'SELLER') {
        filters.seller_id = user.id;
      }
      // Los ADMIN ven todos los clientes (no se filtra)

      console.log('📥 Listing customers with filters:', filters);

      const result = await Customer.list(filters);

      console.log('✅ Customers found:', result.customers.length);

      res.json(result);
    } catch (error) {
      console.error('❌ Error listing customers:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async search(req, res) {
    try {
      const { q } = req.query;
      const user = req.user;
      
      if (!q || q.trim().length < 1) {
        return res.status(400).json({ error: 'El término de búsqueda es requerido' });
      }

      // Filtrar por vendedor
      const seller_id = user.role === 'SELLER' ? user.id : null;

      console.log('🔍 Searching customers:', { query: q, seller_id });

      const customers = await Customer.search(q.trim(), seller_id);

      console.log('✅ Customers found:', customers.length);

      res.json(customers);
    } catch (error) {
      console.error('❌ Error searching customers:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const user = req.user;

      const customer = await Customer.findById(id);

      if (!customer) {
        return res.status(404).json({ error: 'Cliente no encontrado' });
      }

      // Verificar permisos: solo el vendedor dueño o admin pueden ver
      if (user.role === 'SELLER' && customer.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver este cliente' });
      }

      res.json(customer);
    } catch (error) {
      console.error('❌ Error getting customer:', error);
      res.status(500).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const data = req.body;
      const user = req.user;

      const customer = await Customer.findById(id);

      if (!customer) {
        return res.status(404).json({ error: 'Cliente no encontrado' });
      }

      // Verificar permisos: solo el vendedor dueño o admin pueden editar
      if (user.role === 'SELLER' && customer.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para editar este cliente' });
      }

      const updated = await Customer.update(id, data);

      res.json(updated);
    } catch (error) {
      console.error('❌ Error updating customer:', error);
      res.status(500).json({ error: error.message });
    }
  }
  async autocompleteAddress(req, res) {
    try {
      const { input } = req.query;

      if (!input || input.trim().length < 3) {
        return res.status(400).json({ 
          error: 'Ingrese al menos 3 caracteres' 
        });
      }

      console.log(`🔍 Autocomplete request: "${input}"`);

      const suggestions = await addressService.autocomplete(input.trim());

      res.json({
        success: true,
        suggestions,
        count: suggestions.length
      });

    } catch (error) {
      console.error('❌ Error en autocomplete:', error);
      res.status(500).json({ 
        success: false,
        error: error.message 
      });
    }
  }

  // ✅ NUEVO: Obtener detalles de dirección
async getAddressDetails(req, res) {
  try {
    const { place_id, coordinates } = req.query;

    if (!place_id) {
      return res.status(400).json({ 
        error: 'place_id es requerido' 
      });
    }

    console.log(`📍 Address details request: ${place_id}`);

    // coordinates es opcional (solo para Nominatim fallback)
    const coords = coordinates ? coordinates.split(',').map(parseFloat) : null;
    
    const details = await addressService.getPlaceDetails(place_id, coords);

    res.json({
      success: true,
      address: details
    });

  } catch (error) {
    console.error('❌ Error obteniendo detalles:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
}

  // ✅ NUEVO: Validar dirección
  async validateAddress(req, res) {
    try {
      const { address } = req.body;

      if (!address) {
        return res.status(400).json({ 
          error: 'Dirección es requerida' 
        });
      }

      console.log(`✓ Validating address: "${address}"`);

      const validation = await addressService.validateAddress(address);

      res.json({
        success: validation.valid,
        ...validation
      });

    } catch (error) {
      console.error('❌ Error validando dirección:', error);
      res.status(500).json({ 
        success: false,
        error: error.message 
      });
    }
  }
}

module.exports = new CustomerController();
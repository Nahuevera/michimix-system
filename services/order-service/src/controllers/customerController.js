const Customer = require('../models/Customer');
const addressService = require('../services/addressService');
const { handleError } = require('@michimix/middlewares');

class CustomerController {
  async create(req, res) {
    try {
      const { name, phone, email, address, province, city, postal_code, notes } = req.body;
      const seller_id = req.user.id;

      if (!name) {
        return res.status(400).json({ error: 'El nombre es requerido' });
      }

      if (email || phone) {
        const existing = await Customer.findByEmailOrPhone(email, phone);
        if (existing && existing.seller_id === seller_id) {
          return res.status(400).json({ error: 'Ya tienes un cliente registrado con ese email o teléfono' });
        }
      }

      const customer = await Customer.create({ name, phone, email, address, province, city, postal_code, notes, seller_id });

      res.status(201).json(customer);
    } catch (error) {
      return handleError(res, error, 'CustomerController.create');
    }
  }

  async list(req, res) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const user = req.user;

      const filters = { page: parseInt(page), limit: parseInt(limit) };

      if (user.role === 'SELLER') filters.seller_id = user.id;

      const result = await Customer.list(filters);

      res.json(result);
    } catch (error) {
      return handleError(res, error, 'CustomerController.list');
    }
  }

  async search(req, res) {
    try {
      const { q } = req.query;
      const user = req.user;

      if (!q || q.trim().length < 1) {
        return res.status(400).json({ error: 'El término de búsqueda es requerido' });
      }

      const seller_id = user.role === 'SELLER' ? user.id : null;
      const customers = await Customer.search(q.trim(), seller_id);

      res.json(customers);
    } catch (error) {
      return handleError(res, error, 'CustomerController.search');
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

      if (user.role === 'SELLER' && customer.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para ver este cliente' });
      }

      res.json(customer);
    } catch (error) {
      return handleError(res, error, 'CustomerController.getById');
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

      if (user.role === 'SELLER' && customer.seller_id !== user.id) {
        return res.status(403).json({ error: 'No tienes permiso para editar este cliente' });
      }

      const updated = await Customer.update(id, data);

      res.json(updated);
    } catch (error) {
      return handleError(res, error, 'CustomerController.update');
    }
  }

  async autocompleteAddress(req, res) {
    try {
      const { input } = req.query;

      if (!input || input.trim().length < 3) {
        return res.status(400).json({ error: 'Ingrese al menos 3 caracteres' });
      }

      const suggestions = await addressService.autocomplete(input.trim());

      res.json({ success: true, suggestions, count: suggestions.length });
    } catch (error) {
      return handleError(res, error, 'CustomerController.autocompleteAddress');
    }
  }

  async getAddressDetails(req, res) {
    try {
      const { place_id, coordinates } = req.query;

      if (!place_id) {
        return res.status(400).json({ error: 'place_id es requerido' });
      }

      const coords  = coordinates ? coordinates.split(',').map(parseFloat) : null;
      const details = await addressService.getPlaceDetails(place_id, coords);

      res.json({ success: true, address: details });
    } catch (error) {
      return handleError(res, error, 'CustomerController.getAddressDetails');
    }
  }

  async validateAddress(req, res) {
    try {
      const { address } = req.body;

      if (!address) {
        return res.status(400).json({ error: 'Dirección es requerida' });
      }

      const validation = await addressService.validateAddress(address);

      res.json({ success: validation.valid, ...validation });
    } catch (error) {
      return handleError(res, error, 'CustomerController.validateAddress');
    }
  }
}

module.exports = new CustomerController();
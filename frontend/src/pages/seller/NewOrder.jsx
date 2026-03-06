import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Plus, Trash2, Search, User, Package, DollarSign,
  FileText, ArrowLeft, Check, AlertCircle, Minus, X, Mail, Phone,
  MapPin, UserPlus, CheckCircle, Banknote, CreditCard, Building2
} from 'lucide-react';
import { orderService, inventoryService } from '../../services/api';
import { logger } from '../../utils/logger';
import AddressAutocomplete from '../../components/AddressAutocomplete';

const PAYMENT_METHODS = [
  { value: 'EFECTIVO',      label: 'Efectivo',     icon: Banknote,   color: 'from-emerald-500 to-emerald-600', light: 'bg-emerald-50 border-emerald-300 text-emerald-700' },
  { value: 'CHEQUE',        label: 'Cheque',        icon: CreditCard, color: 'from-violet-500 to-violet-600',  light: 'bg-violet-50 border-violet-300 text-violet-700'   },
  { value: 'TRANSFERENCIA', label: 'Transferencia', icon: Building2,  color: 'from-blue-500 to-blue-600',      light: 'bg-blue-50 border-blue-300 text-blue-700'         },
];

// Pesos que habilitan B.Caramelo
const BOLSA_CARAMELO_WEIGHTS = ['4kg', '8kg', '16kg', '4 kg', '8 kg', '16 kg', '4KG', '8KG', '16KG'];
const needsBolsaCaramelo = (item) =>
  item.weight && BOLSA_CARAMELO_WEIGHTS.some(w => item.weight.toLowerCase().includes(w.toLowerCase().replace(' ','')));

const NewOrder = () => {
  const navigate = useNavigate();
  const [loading, setLoading]     = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts]   = useState([]);
  const [searchCustomer, setSearchCustomer] = useState('');
  const [searchProduct, setSearchProduct]   = useState('');
  const [showCustomerModal, setShowCustomerModal]             = useState(false);
  const [showProductModal, setShowProductModal]               = useState(false);
  const [showConfirmModal, setShowConfirmModal]               = useState(false);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [toast, setToast] = useState(null);

  const [newCustomerData, setNewCustomerData] = useState({
    name: '', phone: '', email: '', address: '', city: '', province: '', postal_code: '', notes: ''
  });
  const [customerErrors, setCustomerErrors] = useState({});

  const [orderData, setOrderData] = useState({
    customer:            null,
    items:               [],
    notes:               '',
    shipping_address:    '',
    customer_type:       'TIENDA',
    include_tax:         false,
    apply_discount:      false,
    discount_percentage: 0,
    payment_method:      'EFECTIVO',
  });

  const [validation, setValidation] = useState({ hasCustomer: false, hasItems: false, bolsaCarameloComplete: true, isValid: false });

  useEffect(() => { loadCustomers(); loadProducts(); }, []);

  useEffect(() => {
    const hasCustomer = !!orderData.customer;
    const hasItems    = orderData.items.length > 0;
    // B.Caramelo: todos los ítems elegibles deben tener SI o NO (no null)
    const bolsaCarameloComplete = orderData.items
      .filter(i => needsBolsaCaramelo(i))
      .every(i => i.bolsa_caramelo !== null && i.bolsa_caramelo !== undefined);
    setValidation({ hasCustomer, hasItems, bolsaCarameloComplete, isValid: hasCustomer && hasItems && bolsaCarameloComplete });
  }, [orderData.customer, orderData.items]);

  const showToast = (msg, type = 'success') => {
    setToast({ message: msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadCustomers = async () => {
    try {
      const data = await orderService.getCustomers({ page: 1, limit: 1000 });
      setCustomers(data.customers || []);
    } catch (e) { logger.error('Error loading customers:', e); }
  };

  const loadProducts = async () => {
    try {
      const data = await inventoryService.getProducts({ page: 1, limit: 1000 });
      setProducts(data.products || []);
    } catch (e) { logger.error('Error loading products:', e); }
  };

  const handleSelectCustomer = (c) => {
    setOrderData({ ...orderData, customer: c, shipping_address: c.address || '' });
    setShowCustomerModal(false);
    setSearchCustomer('');
  };

  const handleOpenCreateCustomer = () => {
    setShowCustomerModal(false);
    setShowCreateCustomerModal(true);
    setNewCustomerData({ name:'', phone:'', email:'', address:'', city:'', province:'', postal_code:'', notes:'' });
    setCustomerErrors({});
  };

  const validateCustomerForm = () => {
    const errors = {};
    if (!newCustomerData.name.trim()) errors.name = 'El nombre es requerido';
    if (newCustomerData.email && !newCustomerData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) errors.email = 'Email inválido';
    setCustomerErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!validateCustomerForm()) return;
    try {
      setLoading(true);
      const response    = await orderService.createCustomer(newCustomerData);
      const newCustomer = response.customer || response;
      setOrderData({ ...orderData, customer: newCustomer, shipping_address: newCustomer.address || '' });
      await loadCustomers();
      setShowCreateCustomerModal(false);
      setNewCustomerData({ name:'', phone:'', email:'', address:'', city:'', province:'', postal_code:'', notes:'' });
      showToast('Cliente creado exitosamente', 'success');
    } catch (err) {
      logger.error('Error creating customer:', err);
      showToast(err.response?.data?.error || 'Error al crear cliente', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = (product) => {
    const existing = orderData.items.find(i => i.product_id === product.id);
    if (existing) {
      handleUpdateQuantity(product.id, existing.quantity + 1);
    } else {
      const pf = orderData.customer_type === 'DISTRIBUIDOR' ? 'price_distributor'
               : orderData.customer_type === 'PETSHOP'      ? 'price_petshop' : 'price_retail';
      const newItem = {
        product_id: product.id, sku: product.sku, name: product.name,
        product_line: product.product_line, weight: product.weight,
        quantity: 1, unit_price: parseFloat(product[pf] || product.price),
        stock_available: product.stock,
        bolsa_caramelo: null,   // ← null = sin seleccionar aún
      };
      setOrderData({ ...orderData, items: [...orderData.items, newItem] });
    }
    setShowProductModal(false);
    setSearchProduct('');
  };

  const handleUpdateQuantity = (productId, qty) => {
    if (qty < 1) return;
    const item = orderData.items.find(i => i.product_id === productId);
    if (item && qty > item.stock_available) {
      showToast(`Stock disponible: ${item.stock_available} u.`, 'error');
      return;
    }
    setOrderData({ ...orderData, items: orderData.items.map(i => i.product_id === productId ? { ...i, quantity: qty } : i) });
  };

  const handleSetBolsaCaramelo = (productId, value) => {
    setOrderData({ ...orderData, items: orderData.items.map(i => i.product_id === productId ? { ...i, bolsa_caramelo: value } : i) });
  };

  const handleRemoveItem = (id) =>
    setOrderData({ ...orderData, items: orderData.items.filter(i => i.product_id !== id) });

  const calcSubtotal      = () => orderData.items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const calcDiscount      = () => (!orderData.apply_discount || orderData.discount_percentage <= 0) ? 0 : calcSubtotal() * (orderData.discount_percentage / 100);
  const calcAfterDiscount = () => calcSubtotal() - calcDiscount();
  const calcTax           = () => orderData.include_tax ? calcAfterDiscount() * 0.21 : 0;
  const calcTotal         = () => calcAfterDiscount() + calcTax();
  const fmtAR             = (n) => n.toLocaleString('es-AR', { minimumFractionDigits: 2 });

  const handleSubmit = () => {
    if (!validation.bolsaCarameloComplete) {
      showToast('Indicá B.Caramelo (Sí/No) en todos los productos que aplican', 'error');
      return;
    }
    if (validation.isValid) setShowConfirmModal(true);
  };

  const confirmSubmit = async () => {
    try {
      setLoading(true);
      setShowConfirmModal(false);
      await orderService.createOrder({
        customer_id:         orderData.customer.id,
        items:               orderData.items.map(i => ({
          product_id:     i.product_id,
          quantity:       i.quantity,
          unit_price:     i.unit_price,
          bolsa_caramelo: needsBolsaCaramelo(i) ? i.bolsa_caramelo : null,
        })),
        notes:               orderData.notes,
        shipping_address:    orderData.shipping_address || orderData.customer.address,
        subtotal:            calcSubtotal(),
        discount:            calcDiscount(),
        tax:                 calcTax(),
        total:               calcTotal(),
        include_tax:         orderData.include_tax,
        apply_discount:      orderData.apply_discount,
        discount_percentage: orderData.discount_percentage,
        payment_method:      orderData.payment_method,
      });
      showToast('Orden creada exitosamente', 'success');
      setTimeout(() => navigate('/seller/orders'), 1000);
    } catch (err) {
      logger.error('Error creating order:', err);
      showToast(err.response?.data?.error || 'Error al crear la orden', 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchCustomer.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchCustomer.toLowerCase()) ||
    c.phone?.includes(searchCustomer)
  );

  const filteredProducts = products.filter(p =>
    p.active && p.stock > 0 && (
      p.name.toLowerCase().includes(searchProduct.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchProduct.toLowerCase())
    )
  );

  const selectedPayment = PAYMENT_METHODS.find(m => m.value === orderData.payment_method) || PAYMENT_METHODS[0];
  const itemsWithBolsa  = orderData.items.filter(i => needsBolsaCaramelo(i));
  const bolsaPending    = itemsWithBolsa.filter(i => i.bolsa_caramelo === null || i.bolsa_caramelo === undefined);

  return (
    <div className="min-h-screen bg-gray-50 pb-32 sm:pb-0">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium ${
          toast.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg"><X size={16} /></button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/seller')}
              className="p-2 hover:bg-white rounded-xl transition-colors border border-transparent hover:border-gray-200 shadow-sm">
              <ArrowLeft size={20} className="text-gray-600" />
            </button>
            <div>
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900">Nueva Orden</h1>
              <p className="text-xs text-gray-400 hidden sm:block">Complete los datos para crear la orden</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl shadow-sm text-sm">
            {[
              { ok: validation.hasCustomer,           label: 'Cliente'    },
              { ok: validation.hasItems,               label: 'Productos'  },
              { ok: validation.bolsaCarameloComplete,  label: 'B.Caramelo' },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-1.5">
                {i > 0 && <div className="w-6 h-px bg-gray-300 mx-1" />}
                <span className={`flex items-center gap-1.5 font-medium ${s.ok ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {s.ok ? <Check size={15} /> : <div className="w-4 h-4 border-2 border-current rounded-full" />}
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">

            {/* ① Cliente */}
            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${validation.hasCustomer ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                  {validation.hasCustomer ? <Check size={15} className="text-emerald-600" /> : <User size={15} className="text-gray-400" />}
                </div>
                <h2 className="font-bold text-gray-900">1. Seleccionar Cliente</h2>
              </div>

              {orderData.customer ? (
                <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100/60 rounded-xl border-2 border-blue-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-base">{orderData.customer.name}</p>
                      <div className="mt-1.5 space-y-0.5">
                        {orderData.customer.email && <p className="text-xs text-gray-500 flex items-center gap-1.5"><Mail size={12} />{orderData.customer.email}</p>}
                        {orderData.customer.phone && <p className="text-xs text-gray-500 flex items-center gap-1.5"><Phone size={12} />{orderData.customer.phone}</p>}
                        {orderData.customer.address && <p className="text-xs text-gray-500 flex items-start gap-1.5"><MapPin size={12} className="mt-0.5 flex-shrink-0" />{orderData.customer.address}</p>}
                      </div>
                    </div>
                    <button onClick={() => setOrderData({ ...orderData, customer: null })}
                      className="p-1.5 hover:bg-blue-200 rounded-lg transition-colors flex-shrink-0">
                      <X size={16} className="text-blue-600" />
                    </button>
                  </div>
                  <div className="mt-4 pt-4 border-t border-blue-200">
                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Tipo de Cliente</label>
                    <select value={orderData.customer_type}
                      onChange={e => setOrderData({ ...orderData, customer_type: e.target.value })}
                      className="w-full px-3 py-2.5 border-2 border-blue-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 transition-all">
                      <option value="DISTRIBUIDOR">🏢 Distribuidor</option>
                      <option value="PETSHOP">🐾 Pet-Shop</option>
                      <option value="TIENDA">🏪 Tienda</option>
                    </select>
                  </div>
                  <button onClick={() => setShowCustomerModal(true)}
                    className="mt-3 w-full py-2 bg-white text-blue-600 border border-blue-300 rounded-xl text-sm font-semibold hover:bg-blue-50 transition-all">
                    Cambiar Cliente
                  </button>
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                  <User className="mx-auto text-gray-300 mb-3" size={40} />
                  <p className="text-gray-500 font-medium mb-4 text-sm">Sin cliente seleccionado</p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    <button onClick={() => setShowCustomerModal(true)}
                      className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-all shadow-md">
                      <User size={17} />Seleccionar
                    </button>
                    <button onClick={handleOpenCreateCustomer}
                      className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm transition-all shadow-md">
                      <UserPlus size={17} />Nuevo Cliente
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* ② Productos */}
            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${validation.hasItems ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                    {validation.hasItems ? <Check size={15} className="text-emerald-600" /> : <Package size={15} className="text-gray-400" />}
                  </div>
                  <h2 className="font-bold text-gray-900">
                    2. Productos
                    {orderData.items.length > 0 && <span className="ml-1.5 text-sm font-normal text-gray-400">({orderData.items.length})</span>}
                  </h2>
                </div>
                <button onClick={() => setShowProductModal(true)} disabled={!orderData.customer}
                  className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 transition-all shadow-sm">
                  <Plus size={16} />Agregar
                </button>
              </div>

              {orderData.items.length === 0 ? (
                <div className="p-10 text-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                  <ShoppingCart className="mx-auto text-gray-300 mb-2" size={36} />
                  <p className="text-sm text-gray-400 font-medium">Sin productos agregados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orderData.items.map((item) => {
                    const showBolsa = needsBolsaCaramelo(item);
                    const bolsaPendingItem = showBolsa && (item.bolsa_caramelo === null || item.bolsa_caramelo === undefined);
                    return (
                      <div key={item.product_id} className={`p-4 rounded-xl border transition-colors ${bolsaPendingItem ? 'bg-amber-50 border-amber-300' : 'bg-gray-50 border-gray-200 hover:border-gray-300'}`}>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-gray-900 text-sm">{item.name}</p>
                            <div className="flex items-center flex-wrap gap-1.5 mt-1">
                              <span className="text-xs text-gray-400 font-mono">{item.sku}</span>
                              {item.product_line && <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded">{item.product_line}</span>}
                              {item.weight && <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 text-[10px] rounded">{item.weight}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-sm font-bold text-gray-700">${item.unit_price.toLocaleString('es-AR')}</span>
                            <button onClick={() => handleRemoveItem(item.product_id)}
                              className="p-1.5 hover:bg-red-100 rounded-lg transition-colors">
                              <Trash2 size={15} className="text-red-500" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity - 1)} disabled={item.quantity <= 1}
                              className="w-8 h-8 flex items-center justify-center bg-white border-2 border-gray-200 rounded-lg hover:border-blue-400 disabled:opacity-40 transition-colors">
                              <Minus size={13} />
                            </button>
                            <input type="number" value={item.quantity}
                              onChange={e => handleUpdateQuantity(item.product_id, parseInt(e.target.value)||1)}
                              className="w-14 text-center border-2 border-gray-200 rounded-lg py-1.5 text-sm font-bold focus:outline-none focus:border-blue-400" min="1" max={item.stock_available} />
                            <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity + 1)} disabled={item.quantity >= item.stock_available}
                              className="w-8 h-8 flex items-center justify-center bg-white border-2 border-gray-200 rounded-lg hover:border-blue-400 disabled:opacity-40 transition-colors">
                              <Plus size={13} />
                            </button>
                            <span className="text-xs text-gray-400">/ {item.stock_available}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-400">Subtotal</p>
                            <p className="text-base font-bold text-gray-900">${(item.quantity * item.unit_price).toLocaleString('es-AR')}</p>
                          </div>
                        </div>

                        {/* ── B.Caramelo toggle ── */}
                        {showBolsa && (
                          <div className={`pt-3 border-t ${bolsaPendingItem ? 'border-amber-200' : 'border-gray-200'}`}>
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                                  🍬 B.Caramelo
                                  {bolsaPendingItem && <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full">Requerido</span>}
                                </p>
                                <p className="text-[10px] text-gray-400 mt-0.5">¿Agrupar bolsas de {item.weight}?</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleSetBolsaCaramelo(item.product_id, false)}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                                    item.bolsa_caramelo === false
                                      ? 'bg-gray-700 border-gray-700 text-white shadow-md'
                                      : 'bg-white border-gray-200 text-gray-400 hover:border-gray-400'
                                  }`}
                                >
                                  No
                                </button>
                                <button
                                  onClick={() => handleSetBolsaCaramelo(item.product_id, true)}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                                    item.bolsa_caramelo === true
                                      ? 'bg-amber-500 border-amber-500 text-white shadow-md'
                                      : 'bg-white border-gray-200 text-gray-400 hover:border-amber-400'
                                  }`}
                                >
                                  🍬 Sí
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Alerta global si faltan B.Caramelo */}
                  {bolsaPending.length > 0 && (
                    <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <AlertCircle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-amber-700 font-semibold">
                        Indicá B.Caramelo en {bolsaPending.length} producto{bolsaPending.length > 1 ? 's' : ''} antes de continuar
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* ③ Info adicional */}
            <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText size={18} className="text-gray-500" />
                <h2 className="font-bold text-gray-900">3. Info Adicional <span className="text-xs font-normal text-gray-400">(opcional)</span></h2>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Dirección de Envío</label>
                  <input type="text" value={orderData.shipping_address}
                    onChange={e => setOrderData({ ...orderData, shipping_address: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 transition-all"
                    placeholder="Si difiere de la del cliente..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Notas</label>
                  <textarea value={orderData.notes} onChange={e => setOrderData({ ...orderData, notes: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400 transition-all resize-none"
                    rows={3} placeholder="Notas especiales, instrucciones de entrega..." />
                </div>
              </div>
            </section>
          </div>

          {/* Right col: Resumen */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-md border-2 border-gray-100 p-5 lg:sticky lg:top-6">
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <DollarSign size={20} className="text-emerald-500" />
                  <h2 className="font-bold text-gray-900">Resumen</h2>
                </div>
                {validation.isValid && (
                  <span className="flex items-center gap-1 text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                    <Check size={12} />Listo
                  </span>
                )}
              </div>

              <div className="space-y-3 mb-5">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">${fmtAR(calcSubtotal())}</span>
                </div>

                {/* Descuento */}
                <div className="p-3 bg-violet-50 rounded-xl border border-violet-200">
                  <label className="flex items-center gap-2 cursor-pointer mb-2">
                    <input type="checkbox" checked={orderData.apply_discount}
                      onChange={e => setOrderData({ ...orderData, apply_discount: e.target.checked, discount_percentage: e.target.checked ? orderData.discount_percentage : 0 })}
                      className="w-4 h-4 text-violet-600 rounded" />
                    <span className="text-xs font-semibold text-gray-700">Aplicar Descuento</span>
                  </label>
                  {orderData.apply_discount && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input type="number" value={orderData.discount_percentage}
                          onChange={e => setOrderData({ ...orderData, discount_percentage: Math.max(0, Math.min(100, parseFloat(e.target.value)||0)) })}
                          className="flex-1 px-3 py-1.5 border border-violet-300 rounded-lg text-sm focus:outline-none focus:border-violet-500" min="0" max="100" step="0.1" />
                        <span className="text-sm font-bold text-gray-600">%</span>
                      </div>
                      <div className="flex justify-between text-xs font-semibold text-violet-700">
                        <span>Descuento</span>
                        <span>−${fmtAR(calcDiscount())}</span>
                      </div>
                    </div>
                  )}
                </div>

                {orderData.apply_discount && orderData.discount_percentage > 0 && (
                  <div className="flex justify-between text-sm pl-3 border-l-2 border-violet-300">
                    <span className="text-gray-600">Subtotal c/desc.</span>
                    <span className="font-semibold">${fmtAR(calcAfterDiscount())}</span>
                  </div>
                )}

                {/* IVA */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={orderData.include_tax}
                      onChange={e => setOrderData({ ...orderData, include_tax: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded" />
                    <span className="text-xs font-semibold text-gray-700">IVA 21%</span>
                  </label>
                  <span className="text-xs font-bold text-gray-600">${fmtAR(calcTax())}</span>
                </div>

                {/* Medio de pago */}
                <div className="pt-1">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Medio de Pago</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map(method => {
                      const Icon     = method.icon;
                      const selected = orderData.payment_method === method.value;
                      return (
                        <button key={method.value} type="button"
                          onClick={() => setOrderData({ ...orderData, payment_method: method.value })}
                          className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-bold transition-all ${
                            selected
                              ? `bg-gradient-to-br ${method.color} text-white border-transparent shadow-lg scale-105`
                              : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:shadow-sm'
                          }`}>
                          <Icon size={18} />
                          <span className="leading-tight text-center">{method.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* B.Caramelo resumen en sidebar */}
                {itemsWithBolsa.length > 0 && (
                  <div className={`p-3 rounded-xl border ${bolsaPending.length > 0 ? 'bg-amber-50 border-amber-200' : 'bg-amber-50/50 border-amber-100'}`}>
                    <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                      🍬 B.Caramelo
                      {bolsaPending.length > 0
                        ? <span className="text-[10px] text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full font-bold">{bolsaPending.length} pendiente{bolsaPending.length > 1 ? 's' : ''}</span>
                        : <span className="text-[10px] text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded-full font-bold">✓ Completo</span>
                      }
                    </p>
                    <div className="space-y-1">
                      {itemsWithBolsa.map(item => (
                        <div key={item.product_id} className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 truncate flex-1 mr-2">{item.weight} · {item.name.split(' ').slice(0,3).join(' ')}</span>
                          {item.bolsa_caramelo === null || item.bolsa_caramelo === undefined
                            ? <span className="text-amber-500 font-bold">—</span>
                            : item.bolsa_caramelo
                              ? <span className="text-amber-600 font-bold bg-amber-100 px-2 py-0.5 rounded-full">Sí</span>
                              : <span className="text-gray-500 font-bold bg-gray-100 px-2 py-0.5 rounded-full">No</span>
                          }
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t-2 border-gray-100">
                  <div className="flex justify-between items-center">
                    <span className="text-base font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-bold text-emerald-600">${fmtAR(calcTotal())}</span>
                  </div>
                </div>

                <div className="text-xs text-gray-400 space-y-0.5 pt-1">
                  <p>• {orderData.items.length} producto{orderData.items.length !== 1 ? 's' : ''}, {orderData.items.reduce((s,i)=>s+i.quantity,0)} u.</p>
                  <p>• {orderData.customer_type.toLowerCase()} · {orderData.include_tax ? 'con' : 'sin'} IVA</p>
                  {orderData.apply_discount && orderData.discount_percentage > 0 && <p>• Descuento {orderData.discount_percentage}%</p>}
                  <p>• Pago: <span className="font-semibold text-gray-600">{selectedPayment.label}</span></p>
                </div>
              </div>

              <div className="space-y-2">
                <button onClick={handleSubmit} disabled={loading || !validation.isValid}
                  className="w-full py-3.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2">
                  {loading
                    ? <><div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Procesando...</span></>
                    : <><Check size={18} /><span>Crear Orden</span></>}
                </button>
                <button onClick={() => navigate('/seller')} disabled={loading}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-sm font-semibold transition-all">
                  Cancelar
                </button>
              </div>

              {!validation.isValid && (
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="flex items-start gap-2">
                    <AlertCircle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-amber-800 mb-1">Requisitos pendientes</p>
                      <ul className="text-xs text-amber-700 space-y-0.5">
                        {!validation.hasCustomer            && <li>• Seleccionar cliente</li>}
                        {!validation.hasItems               && <li>• Agregar productos</li>}
                        {!validation.bolsaCarameloComplete  && <li>• Indicar B.Caramelo en productos que aplican</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky footer */}
      <div className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-white border-t border-gray-200 px-4 py-3 shadow-2xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">{orderData.items.length} prod.</span>
            <div className="flex items-center gap-1">
              {PAYMENT_METHODS.map(m => {
                const MIcon = m.icon;
                const sel = orderData.payment_method === m.value;
                return (
                  <button key={m.value} type="button"
                    onClick={() => setOrderData({ ...orderData, payment_method: m.value })}
                    className={`p-1.5 rounded-lg border transition-all ${sel ? `bg-gradient-to-br ${m.color} text-white border-transparent` : 'bg-gray-100 text-gray-400 border-transparent'}`}
                    title={m.label}>
                    <MIcon size={14} />
                  </button>
                );
              })}
            </div>
            {bolsaPending.length > 0 && (
              <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded-full">
                🍬 {bolsaPending.length} pend.
              </span>
            )}
          </div>
          <span className="text-lg font-bold text-emerald-600">${fmtAR(calcTotal())}</span>
        </div>
        <button onClick={handleSubmit} disabled={loading || !validation.isValid}
          className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 active:scale-95 flex items-center justify-center gap-2 transition-all">
          {loading ? <><div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /><span>Procesando...</span></> : <><Check size={17} /><span>Crear Orden</span></>}
        </button>
      </div>

      {/* Modal: Seleccionar Cliente */}
      {showCustomerModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => { setShowCustomerModal(false); setSearchCustomer(''); }}>
          <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[88vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
            <div className="px-6 pt-4 pb-5 bg-gradient-to-r from-blue-500 to-violet-600 flex-shrink-0">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">Seleccionar Cliente</h3>
                  <p className="text-xs text-white/70 mt-0.5">Elige un cliente o crea uno nuevo</p>
                </div>
                <button onClick={() => { setShowCustomerModal(false); setSearchCustomer(''); }} className="p-2 hover:bg-white/20 rounded-lg"><X size={22} className="text-white" /></button>
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" size={17} />
                  <input type="text" value={searchCustomer} onChange={e => setSearchCustomer(e.target.value)} placeholder="Buscar cliente..." autoFocus
                    className="w-full pl-10 pr-4 py-2.5 bg-white/15 border border-white/25 text-white placeholder-white/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-white/40" />
                </div>
                <button onClick={handleOpenCreateCustomer}
                  className="px-4 py-2.5 bg-white text-blue-600 rounded-xl text-sm font-bold hover:bg-blue-50 transition-all flex items-center gap-1.5 shadow-lg">
                  <UserPlus size={16} />Nuevo
                </button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4 space-y-2">
              {filteredCustomers.length === 0 ? (
                <div className="text-center py-12">
                  <User className="mx-auto text-gray-200 mb-3" size={40} />
                  <p className="text-gray-500 font-medium text-sm mb-3">Sin resultados</p>
                  <button onClick={handleOpenCreateCustomer} className="px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl text-sm font-bold shadow-lg">Crear Nuevo Cliente</button>
                </div>
              ) : filteredCustomers.map(c => (
                <button key={c.id} onClick={() => handleSelectCustomer(c)}
                  className="w-full p-4 text-left hover:bg-blue-50 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all">
                  <p className="font-bold text-gray-900">{c.name}</p>
                  <div className="flex flex-wrap gap-3 mt-1">
                    {c.email && <span className="text-xs text-gray-500 flex items-center gap-1"><Mail size={11} className="text-gray-400" />{c.email}</span>}
                    {c.phone && <span className="text-xs text-gray-500 flex items-center gap-1"><Phone size={11} className="text-gray-400" />{c.phone}</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear Cliente */}
      {showCreateCustomerModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => { setShowCreateCustomerModal(false); setCustomerErrors({}); }}>
          <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
            <div className="px-6 py-5 bg-gradient-to-r from-emerald-500 to-emerald-600 flex-shrink-0 flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2"><UserPlus size={22} />Nuevo Cliente</h3>
                <p className="text-xs text-white/70 mt-0.5">Completá los datos del cliente</p>
              </div>
              <button onClick={() => { setShowCreateCustomerModal(false); setCustomerErrors({}); }} className="p-2 hover:bg-white/20 rounded-lg"><X size={22} className="text-white" /></button>
            </div>
            <form onSubmit={handleCreateCustomer} className="overflow-y-auto flex-1 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Nombre <span className="text-red-500">*</span></label>
                  <input type="text" value={newCustomerData.name} onChange={e => setNewCustomerData({...newCustomerData, name: e.target.value})}
                    className={`w-full px-4 py-3 border-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 ${customerErrors.name ? 'border-red-400' : 'border-gray-200'}`}
                    placeholder="Nombre completo" />
                  {customerErrors.name && <p className="text-xs text-red-500 mt-1">{customerErrors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Teléfono</label>
                  <div className="relative"><Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                    <input type="tel" value={newCustomerData.phone} onChange={e => setNewCustomerData({...newCustomerData, phone: e.target.value})}
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400" placeholder="1234567890" /></div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Email</label>
                  <div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
                    <input type="email" value={newCustomerData.email} onChange={e => setNewCustomerData({...newCustomerData, email: e.target.value})}
                      className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 ${customerErrors.email ? 'border-red-400' : 'border-gray-200'}`}
                      placeholder="cliente@example.com" /></div>
                  {customerErrors.email && <p className="text-xs text-red-500 mt-1">{customerErrors.email}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Dirección</label>
                  <AddressAutocomplete value={newCustomerData.address} onChange={v => setNewCustomerData({...newCustomerData, address: v})}
                    onAddressSelect={ad => setNewCustomerData({...newCustomerData, address: ad.formatted_address, city: ad.city, province: ad.province, postal_code: ad.postal_code})}
                    placeholder="Ej: Av. Corrientes 1234, CABA" />
                </div>
                {[['Ciudad','city'],['Provincia','province'],['C. Postal','postal_code']].map(([lbl,key]) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">{lbl}</label>
                    <input type="text" value={newCustomerData[key]} readOnly className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 text-gray-400 text-sm cursor-not-allowed" placeholder="Automático" />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Notas</label>
                  <textarea value={newCustomerData.notes} onChange={e => setNewCustomerData({...newCustomerData, notes: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none" rows={3} placeholder="Notas adicionales..." />
                </div>
              </div>
              <div className="flex gap-3 pt-2 border-t border-gray-100">
                <button type="button" onClick={() => { setShowCreateCustomerModal(false); setShowCustomerModal(true); }} disabled={loading}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-all">Volver</button>
                <button type="submit" disabled={loading}
                  className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-bold text-sm shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creando...</> : <><Check size={16} />Crear y Seleccionar</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Seleccionar Producto */}
      {showProductModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => { setShowProductModal(false); setSearchProduct(''); }}>
          <div className="bg-white w-full sm:max-w-5xl rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
            <div className="px-5 pt-4 pb-5 bg-white border-b border-gray-200 flex-shrink-0">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Catálogo</h3>
                  <p className="text-xs text-gray-400">Precio: <span className="font-semibold text-blue-600">{orderData.customer_type}</span></p>
                </div>
                <button onClick={() => { setShowProductModal(false); setSearchProduct(''); }} className="p-2 hover:bg-gray-100 rounded-lg"><X size={22} /></button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input type="text" value={searchProduct} onChange={e => setSearchProduct(e.target.value)} placeholder="Buscar por nombre o SKU..." autoFocus
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-400" />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-12"><Package className="mx-auto text-gray-300 mb-3" size={40} /><p className="text-gray-500 text-sm">Sin productos disponibles</p></div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredProducts.map(product => {
                    const pf    = orderData.customer_type === 'DISTRIBUIDOR' ? 'price_distributor' : orderData.customer_type === 'PETSHOP' ? 'price_petshop' : 'price_retail';
                    const price = product[pf] || product.price;
                    const inCart = orderData.items.some(i => i.product_id === product.id);
                    const hasBolsa = needsBolsaCaramelo(product);
                    return (
                      <button key={product.id} onClick={() => handleAddProduct(product)}
                        className={`p-4 text-left rounded-xl border-2 transition-all ${inCart ? 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100' : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'}`}>
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-gray-900 text-sm leading-tight">{product.name}</p>
                            <p className="text-xs text-gray-400 font-mono mt-0.5">{product.sku}</p>
                          </div>
                          <span className={`ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${product.stock > product.min_stock ? 'bg-emerald-100 text-emerald-700' : product.stock > 0 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{product.stock}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {product.product_line && <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 font-bold rounded">{product.product_line}</span>}
                          {product.weight && <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">{product.weight}</span>}
                          {hasBolsa && <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-700 font-bold rounded">🍬 B.Caramelo</span>}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <div>
                            <p className="text-xl font-bold text-gray-900">${parseFloat(price).toLocaleString('es-AR')}</p>
                            <p className="text-[10px] text-gray-400">por unidad</p>
                          </div>
                          {inCart && <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full"><Check size={12} />En carrito</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmación */}
      {showConfirmModal && (
        <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => setShowConfirmModal(false)}>
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
            <div className="p-7 sm:p-8">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="text-blue-500" size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">Confirmar Orden</h3>
              <p className="text-sm text-gray-500 mb-5 text-center">Revisá los datos antes de continuar</p>

              <div className="bg-gray-50 rounded-xl p-4 mb-5 text-sm space-y-2 border border-gray-200">
                {[
                  ['Cliente',   orderData.customer?.name],
                  ['Productos', orderData.items.length],
                  ['Unidades',  orderData.items.reduce((s,i)=>s+i.quantity,0)],
                ].map(([k,v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-gray-500">{k}</span>
                    <span className="font-semibold text-gray-900">{v}</span>
                  </div>
                ))}

                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Medio de Pago</span>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${selectedPayment.light}`}>
                    <selectedPayment.icon size={12} />{selectedPayment.label}
                  </span>
                </div>

                {/* B.Caramelo en confirmación */}
                {itemsWithBolsa.length > 0 && (
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-xs font-bold text-gray-600 mb-1.5">🍬 B.Caramelo por producto</p>
                    {itemsWithBolsa.map(item => (
                      <div key={item.product_id} className="flex justify-between items-center py-0.5">
                        <span className="text-gray-500 text-xs">{item.weight} · {item.name.split(' ').slice(0,3).join(' ')}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.bolsa_caramelo ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                          {item.bolsa_caramelo ? '🍬 Sí' : 'No'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {orderData.apply_discount && orderData.discount_percentage > 0 && (
                  <div className="flex justify-between text-violet-700">
                    <span>Descuento ({orderData.discount_percentage}%)</span>
                    <span className="font-semibold">−${fmtAR(calcDiscount())}</span>
                  </div>
                )}
                {orderData.include_tax && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">IVA 21%</span>
                    <span className="font-semibold">${fmtAR(calcTax())}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="font-bold text-gray-900">Total</span>
                  <span className="font-bold text-xl text-emerald-600">${fmtAR(calcTotal())}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowConfirmModal(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-all">Cancelar</button>
                <button onClick={confirmSubmit}
                  className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-bold text-sm shadow-lg transition-all">
                  Crear Orden
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewOrder;
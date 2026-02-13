import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Plus, Trash2, Search, User, Package, DollarSign,
  FileText, ArrowLeft, Check, AlertCircle, Minus, X, Mail, Phone, MapPin, UserPlus,
  CheckCircle
} from 'lucide-react';
import { orderService, inventoryService } from '../../services/api';
import AddressAutocomplete from '../../components/AddressAutocomplete';

const NewOrder = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchCustomer, setSearchCustomer] = useState('');
  const [searchProduct, setSearchProduct] = useState('');
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [toast, setToast] = useState(null); 


  const [newCustomerData, setNewCustomerData] = useState({
    name: '', phone: '', email: '', address: '', city: '', province: '', postal_code: '', notes: ''
  });
  const [customerErrors, setCustomerErrors] = useState({});

  const [orderData, setOrderData] = useState({
    customer: null, items: [], notes: '', shipping_address: '', customer_type: 'TIENDA',
    include_tax: false, apply_discount: false, discount_percentage: 0
  });

  const [validation, setValidation] = useState({
    hasCustomer: false, hasItems: false, isValid: false
  });

  useEffect(() => {
    loadCustomers();
    loadProducts();
  }, []);

  useEffect(() => {
    const hasCustomer = !!orderData.customer;
    const hasItems = orderData.items.length > 0;
    const isValid = hasCustomer && hasItems;
    setValidation({ hasCustomer, hasItems, isValid });
  }, [orderData.customer, orderData.items]);

    const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadCustomers = async () => {
    try {
      const data = await orderService.getCustomers({ page: 1, limit: 1000 });
      setCustomers(data.customers || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await inventoryService.getProducts({ page: 1, limit: 1000 });
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const handleSelectCustomer = (customer) => {
    setOrderData({ ...orderData, customer, shipping_address: customer.address || '' });
    setShowCustomerModal(false);
    setSearchCustomer('');
  };

  const handleOpenCreateCustomer = () => {
    setShowCustomerModal(false);
    setShowCreateCustomerModal(true);
    setNewCustomerData({ name: '', phone: '', email: '', address: '', city: '', province: '', postal_code: '', notes: '' });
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
      const response = await orderService.createCustomer(newCustomerData);
      const newCustomer = response.customer || response;
      setOrderData({ ...orderData, customer: newCustomer, shipping_address: newCustomer.address || '' });
      await loadCustomers();
      setShowCreateCustomerModal(false);
      setNewCustomerData({ name: '', phone: '', email: '', address: '', city: '', province: '', postal_code: '', notes: '' });
      
      // ✅ CAMBIADO: De alert a toast
      showToast('Cliente creado exitosamente', 'success');
    } catch (error) {
      console.error('Error creating customer:', error);
      // ✅ CAMBIADO: De alert a toast
      showToast(error.response?.data?.error || 'Error al crear cliente', 'error');
    } finally {
      setLoading(false);
    }
  };


  const handleAddProduct = (product) => {
    const existingItem = orderData.items.find(item => item.product_id === product.id);
    
    if (existingItem) {
      handleUpdateQuantity(product.id, existingItem.quantity + 1);
    } else {
      const priceField = orderData.customer_type === 'DISTRIBUIDOR' ? 'price_distributor'
        : orderData.customer_type === 'PETSHOP' ? 'price_petshop' : 'price_retail';

      const newItem = {
        product_id: product.id, sku: product.sku, name: product.name, product_line: product.product_line,
        weight: product.weight, quantity: 1, unit_price: parseFloat(product[priceField] || product.price),
        stock_available: product.stock
      };
      
      setOrderData({ ...orderData, items: [...orderData.items, newItem] });
    }
    
    setShowProductModal(false);
    setSearchProduct('');
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) return;
    const item = orderData.items.find(i => i.product_id === productId);
    if (item && newQuantity > item.stock_available) {
      // ✅ CAMBIADO: De alert a toast
      showToast(`Stock disponible: ${item.stock_available} unidades`, 'error');
      return;
    }
    
    const updatedItems = orderData.items.map(item =>
      item.product_id === productId ? { ...item, quantity: newQuantity } : item
    );
    
    setOrderData({ ...orderData, items: updatedItems });
  };

  const handleRemoveItem = (productId) => {
    const updatedItems = orderData.items.filter(item => item.product_id !== productId);
    setOrderData({ ...orderData, items: updatedItems });
  };

  const calculateSubtotal = () => orderData.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  
  const calculateDiscount = () => {
    if (!orderData.apply_discount || orderData.discount_percentage <= 0) return 0;
    return calculateSubtotal() * (orderData.discount_percentage / 100);
  };

  const calculateSubtotalAfterDiscount = () => calculateSubtotal() - calculateDiscount();
  const calculateTax = () => orderData.include_tax ? calculateSubtotalAfterDiscount() * 0.21 : 0;
  const calculateTotal = () => calculateSubtotalAfterDiscount() + calculateTax();

  const handleSubmit = async () => {
    if (!validation.isValid) return;
    setShowConfirmModal(true);
  };

  const confirmSubmit = async () => {
    try {
      setLoading(true);
      setShowConfirmModal(false);

      const orderPayload = {
        customer_id: orderData.customer.id,
        items: orderData.items.map(item => ({
          product_id: item.product_id, quantity: item.quantity, unit_price: item.unit_price
        })),
        notes: orderData.notes,
        shipping_address: orderData.shipping_address || orderData.customer.address,
        subtotal: calculateSubtotal(), discount: calculateDiscount(), tax: calculateTax(), total: calculateTotal(),
        include_tax: orderData.include_tax, apply_discount: orderData.apply_discount,
        discount_percentage: orderData.discount_percentage
      };

     await orderService.createOrder(orderPayload);
      
      // ✅ CAMBIADO: De alert a toast con navegación después del toast
      showToast('Orden creada exitosamente', 'success');
      setTimeout(() => {
        navigate('/seller/orders');
      }, 1000); // Esperar 1 segundo para que se vea el toast
    } catch (error) {
      console.error('Error creating order:', error);
      // ✅ CAMBIADO: De alert a toast
      showToast(error.response?.data?.error || 'Error al crear la orden', 'error');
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

return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* ✅ NUEVO: Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-in`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
      )}

      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate('/seller')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Nueva Orden de Venta</h1>
            <p className="text-gray-600 mt-1">Complete los datos para crear la orden</p>
          </div>
        </div>

        <div className="hidden md:flex items-center space-x-2 bg-gray-50 px-4 py-2 rounded-lg">
          <div className={`flex items-center space-x-2 ${validation.hasCustomer ? 'text-green-600' : 'text-gray-400'}`}>
            {validation.hasCustomer ? <Check size={16} /> : <div className="w-4 h-4 border-2 border-current rounded-full" />}
            <span className="text-sm font-medium">Cliente</span>
          </div>
   <div className="w-8 h-0.5 bg-gray-300" />
          <div className={`flex items-center space-x-2 ${validation.hasItems ? 'text-green-600' : 'text-gray-400'}`}>
            {validation.hasItems ? <Check size={16} /> : <div className="w-4 h-4 border-2 border-current rounded-full" />}
            <span className="text-sm font-medium">Productos</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* SECCIÓN CLIENTE */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  validation.hasCustomer ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  {validation.hasCustomer ? <Check className="text-green-600" size={16} /> : <User className="text-gray-400" size={16} />}
                </div>
                <h2 className="text-lg font-semibold text-gray-900">1. Seleccionar Cliente</h2>
              </div>
            </div>

            {orderData.customer ? (
              <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border-2 border-blue-200">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 text-lg">{orderData.customer.name}</p>
                    <div className="mt-2 space-y-1">
                      {orderData.customer.email && (
                        <p className="text-sm text-gray-600 flex items-center"><Mail size={14} className="mr-2" />{orderData.customer.email}</p>
                      )}
                      {orderData.customer.phone && (
                        <p className="text-sm text-gray-600 flex items-center"><Phone size={14} className="mr-2" />{orderData.customer.phone}</p>
                      )}
                      {orderData.customer.address && (
                        <p className="text-sm text-gray-600 flex items-start"><MapPin size={14} className="mr-2 mt-0.5" />{orderData.customer.address}</p>
                      )}
                    </div>
                  </div>
                  <button onClick={() => setOrderData({ ...orderData, customer: null })} className="p-2 hover:bg-blue-200 rounded-lg transition-colors">
                    <X size={18} className="text-blue-600" />
                  </button>
                </div>

                <div className="mt-4 pt-4 border-t border-blue-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Cliente</label>
                  <select value={orderData.customer_type} onChange={(e) => setOrderData({ ...orderData, customer_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                    <option value="DISTRIBUIDOR">🏢 Distribuidor</option>
                    <option value="PETSHOP">🐾 Pet-Shop</option>
                    <option value="TIENDA">🏪 Tienda</option>
                  </select>
                </div>

                <button onClick={() => setShowCustomerModal(true)}
                  className="mt-4 w-full px-4 py-2 bg-white text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50">
                  Cambiar Cliente
                </button>
              </div>
            ) : (
              <div className="p-8 text-center border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
                <User className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-600 font-medium mb-4">No hay cliente seleccionado</p>
                
                <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-xl mx-auto">
                  <button onClick={() => setShowCustomerModal(true)}
                    className="flex-1 px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md hover:shadow-lg flex items-center justify-center space-x-2 font-semibold transition-all">
                    <User size={20} />
                    <span>Seleccionar Cliente</span>
                  </button>
                  
                  <button onClick={handleOpenCreateCustomer}
                    className="flex-1 px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-md hover:shadow-lg flex items-center justify-center space-x-2 font-semibold transition-all">
                    <UserPlus size={20} />
                    <span>Crear Nuevo Cliente</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SECCIÓN PRODUCTOS */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  validation.hasItems ? 'bg-green-100' : 'bg-gray-100'
                }`}>
                  {validation.hasItems ? <Check className="text-green-600" size={16} /> : <Package className="text-gray-400" size={16} />}
                </div>
                <h2 className="text-lg font-semibold text-gray-900">2. Agregar Productos {orderData.items.length > 0 && `(${orderData.items.length})`}</h2>
              </div>
              <button onClick={() => setShowProductModal(true)} disabled={!orderData.customer}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center space-x-2 disabled:opacity-50">
                <Plus size={16} />
                <span>Agregar</span>
              </button>
            </div>

            {orderData.items.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
                <ShoppingCart className="mx-auto text-gray-400 mb-3" size={48} />
                <p className="text-gray-600 font-medium mb-2">No hay productos agregados</p>
                <p className="text-sm text-gray-500">Selecciona un cliente y agrega productos</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orderData.items.map((item) => (
                  <div key={item.product_id} className="p-4 bg-gradient-to-r from-gray-50 to-white rounded-lg border hover:shadow-md transition-shadow">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-gray-900">{item.name}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-xs text-gray-500">{item.sku}</span>
                            {item.product_line && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">{item.product_line}</span>}
                          </div>
                        </div>
                        <p className="text-sm font-medium">${item.unit_price.toLocaleString('es-AR')}</p>
                      </div>

                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity - 1)} disabled={item.quantity <= 1}
                            className="w-8 h-8 flex items-center justify-center bg-white border-2 rounded-lg hover:border-blue-500 disabled:opacity-50">
                            <Minus size={14} />
                          </button>
                          <input type="number" value={item.quantity}
                            onChange={(e) => handleUpdateQuantity(item.product_id, parseInt(e.target.value) || 1)}
                            className="w-20 text-center border-2 rounded-lg py-1.5 font-semibold" min="1" max={item.stock_available} />
                          <button onClick={() => handleUpdateQuantity(item.product_id, item.quantity + 1)} disabled={item.quantity >= item.stock_available}
                            className="w-8 h-8 flex items-center justify-center bg-white border-2 rounded-lg hover:border-blue-500 disabled:opacity-50">
                            <Plus size={14} />
                          </button>
                        </div>

                        <div className="text-xs text-gray-500">Stock: {item.stock_available}</div>

                        <div className="flex-1 text-right">
                          <p className="text-sm text-gray-500">Subtotal</p>
                          <p className="text-lg font-bold">${(item.quantity * item.unit_price).toLocaleString('es-AR')}</p>
                        </div>

                        <button onClick={() => handleRemoveItem(item.product_id)} className="p-2 hover:bg-red-100 rounded-lg group">
                          <Trash2 size={18} className="text-red-600" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* INFORMACIÓN ADICIONAL */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <FileText className="mr-2" size={20} />
              3. Información Adicional (Opcional)
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Dirección de Envío</label>
                <input type="text" value={orderData.shipping_address}
                  onChange={(e) => setOrderData({ ...orderData, shipping_address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg" placeholder="Si es diferente..." />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notas</label>
                <textarea value={orderData.notes} onChange={(e) => setOrderData({ ...orderData, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg" rows="3" placeholder="Notas especiales..." />
              </div>
            </div>
          </div>
        </div>

        {/* RESUMEN STICKY */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-xl border-2 p-6 sticky top-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b-2">
              <h2 className="text-xl font-bold flex items-center">
                <DollarSign className="mr-2 text-green-600" size={24} />
                Resumen
              </h2>
              {validation.isValid && (
                <div className="flex items-center space-x-1 text-green-600 text-sm">
                  <Check size={16} />
                  <span className="font-medium">Listo</span>
                </div>
              )}
            </div>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="font-medium">Subtotal:</span>
                <span className="font-semibold">${calculateSubtotal().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>

              {/* DESCUENTO */}
              <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center space-x-2 mb-2">
                  <input type="checkbox" id="apply_discount" checked={orderData.apply_discount}
                    onChange={(e) => setOrderData({ ...orderData, apply_discount: e.target.checked, discount_percentage: e.target.checked ? orderData.discount_percentage : 0 })}
                    className="w-4 h-4 text-purple-600 rounded" />
                  <label htmlFor="apply_discount" className="text-sm font-medium cursor-pointer">Aplicar Descuento</label>
                </div>
                
                {orderData.apply_discount && (
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center space-x-2">
                      <input type="number" value={orderData.discount_percentage}
                        onChange={(e) => {
                          const value = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                          setOrderData({ ...orderData, discount_percentage: value });
                        }}
                        className="flex-1 px-3 py-1.5 border border-purple-300 rounded-lg text-sm" min="0" max="100" step="0.1" />
                      <span className="text-sm font-medium">%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-purple-700">Descuento:</span>
                      <span className="font-semibold text-purple-700">-${calculateDiscount().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                )}
              </div>

              {orderData.apply_discount && orderData.discount_percentage > 0 && (
                <div className="flex justify-between pl-4 border-l-2 border-purple-300">
                  <span className="font-medium">Subtotal con descuento:</span>
                  <span className="font-semibold">${calculateSubtotalAfterDiscount().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              )}

              {/* IVA */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="include_tax" checked={orderData.include_tax}
                    onChange={(e) => setOrderData({ ...orderData, include_tax: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded" />
                  <label htmlFor="include_tax" className="text-sm font-medium cursor-pointer">Incluir IVA (21%)</label>
                </div>
                <span className="font-semibold">${calculateTax().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="pt-4 border-t-2">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">Total:</span>
                  <span className="text-2xl font-bold text-green-600">${calculateTotal().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="text-xs text-gray-500 space-y-1 pt-2">
                <p>• {orderData.items.length} producto{orderData.items.length !== 1 ? 's' : ''}</p>
                <p>• {orderData.items.reduce((sum, item) => sum + item.quantity, 0)} unidades</p>
                <p>• {orderData.customer_type.toLowerCase()}</p>
                {orderData.apply_discount && orderData.discount_percentage > 0 && (
                  <p>• Desc: {orderData.discount_percentage}%</p>
                )}
                <p>• {orderData.include_tax ? 'Con' : 'Sin'} IVA</p>
              </div>
            </div>

            <div className="space-y-3">
              <button onClick={handleSubmit} disabled={loading || !validation.isValid}
                className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2 text-lg font-semibold disabled:opacity-50">
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Procesando...</span>
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    <span>Crear Orden</span>
                  </>
                )}
              </button>

              <button onClick={() => navigate('/seller')} disabled={loading}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
                Cancelar
              </button>
            </div>

            {!validation.isValid && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertCircle className="text-yellow-600 mt-0.5" size={18} />
                  <div>
                    <p className="text-sm font-semibold text-yellow-800 mb-2">Requisitos:</p>
                    <ul className="text-xs text-yellow-700 space-y-1">
                      {!validation.hasCustomer && <li>• Seleccionar cliente</li>}
                      {!validation.hasItems && <li>• Agregar productos</li>}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL SELECCIONAR CLIENTE */}
{/* MODAL SELECCIONAR CLIENTE */}
{showCustomerModal && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => { setShowCustomerModal(false); setSearchCustomer(''); }}
  >
    <div 
      className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 border-b bg-gradient-to-r from-blue-500 to-purple-600 text-white">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-2xl font-bold">Seleccionar Cliente</h3>
            <p className="text-sm text-blue-100 mt-1">Elige un cliente o crea uno nuevo</p>
          </div>
          <button 
            onClick={() => { setShowCustomerModal(false); setSearchCustomer(''); }} 
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex space-x-3">
          <div className="relative flex-1">
            <input 
              type="text" 
              value={searchCustomer} 
              onChange={(e) => setSearchCustomer(e.target.value)}
              placeholder="Buscar..." 
              className="w-full pl-10 pr-4 py-2.5 border-2 border-white/20 bg-white/10 text-white placeholder-white/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/50" 
              autoFocus 
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" size={20} />
          </div>

          <button 
            onClick={handleOpenCreateCustomer}
            className="px-6 py-2.5 bg-white hover:bg-blue-50 text-blue-600 rounded-xl font-semibold flex items-center space-x-2 whitespace-nowrap transition-all shadow-lg"
          >
            <UserPlus size={18} />
            <span>Nuevo</span>
          </button>
        </div>
      </div>

      <div className="p-6 overflow-y-auto max-h-[calc(80vh-220px)]">
        {filteredCustomers.length === 0 ? (
          <div className="text-center py-12">
            <User className="mx-auto text-gray-300 mb-3" size={48} />
            <p className="text-gray-600 font-medium mb-2">No se encontraron clientes</p>
            <button 
              onClick={handleOpenCreateCustomer} 
              className="mt-4 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg"
            >
              Crear Primer Cliente
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredCustomers.map((customer) => (
              <button 
                key={customer.id} 
                onClick={() => handleSelectCustomer(customer)}
                className="w-full p-5 text-left hover:bg-blue-50 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all"
              >
                <p className="font-semibold text-gray-900 text-lg mb-2">{customer.name}</p>
                <div className="space-y-1">
                  {customer.email && (
                    <p className="text-sm text-gray-600 flex items-center">
                      <Mail size={14} className="mr-2 text-gray-400" />
                      {customer.email}
                    </p>
                  )}
                  {customer.phone && (
                    <p className="text-sm text-gray-600 flex items-center">
                      <Phone size={14} className="mr-2 text-gray-400" />
                      {customer.phone}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
)}

      {/* MODAL CREAR CLIENTE */}
{/* MODAL CREAR CLIENTE */}
{showCreateCustomerModal && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => { setShowCreateCustomerModal(false); setCustomerErrors({}); }}
  >
    <div 
      className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl transform transition-all"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 border-b bg-gradient-to-r from-green-500 to-green-600 text-white sticky top-0">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-2xl font-bold flex items-center mb-2">
              <UserPlus className="mr-2" size={28} />
              Crear Nuevo Cliente
            </h3>
            <p className="text-sm text-green-100">Complete los datos del cliente</p>
          </div>
          <button 
            onClick={() => { setShowCreateCustomerModal(false); setCustomerErrors({}); }}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>
      </div>

      <form onSubmit={handleCreateCustomer} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Nombre Completo <span className="text-red-500">*</span>
            </label>
            <input 
              type="text" 
              value={newCustomerData.name}
              onChange={(e) => setNewCustomerData({ ...newCustomerData, name: e.target.value })}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 ${customerErrors.name ? 'border-red-500' : 'border-gray-200'}`}
              placeholder="Ej: Juan Pérez" 
            />
            {customerErrors.name && <p className="text-xs text-red-600 mt-1 font-medium">{customerErrors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Teléfono</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Phone className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="tel" 
                value={newCustomerData.phone}
                onChange={(e) => setNewCustomerData({ ...newCustomerData, phone: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500" 
                placeholder="1234567890" 
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input 
                type="email" 
                value={newCustomerData.email}
                onChange={(e) => setNewCustomerData({ ...newCustomerData, email: e.target.value })}
                className={`w-full pl-10 pr-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 ${customerErrors.email ? 'border-red-500' : 'border-gray-200'}`}
                placeholder="cliente@example.com" 
              />
            </div>
            {customerErrors.email && <p className="text-xs text-red-600 mt-1 font-medium">{customerErrors.email}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Dirección <span className="text-xs text-gray-500">(comienza a escribir para autocompletar)</span>
            </label>
            <AddressAutocomplete
              value={newCustomerData.address}
              onChange={(value) => setNewCustomerData({ ...newCustomerData, address: value })}
              onAddressSelect={(addressData) => {
                setNewCustomerData({
                  ...newCustomerData,
                  address: addressData.formatted_address,
                  city: addressData.city,
                  province: addressData.province,
                  postal_code: addressData.postal_code
                });
              }}
              placeholder="Ej: Av. Corrientes 1234, CABA"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Ciudad</label>
            <input 
              type="text" 
              value={newCustomerData.city}
              readOnly
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed" 
              placeholder="Se autocompletará" 
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Provincia</label>
            <input 
              type="text" 
              value={newCustomerData.province}
              readOnly
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed" 
              placeholder="Se autocompletará" 
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Código Postal</label>
            <input 
              type="text" 
              value={newCustomerData.postal_code}
              readOnly
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 cursor-not-allowed" 
              placeholder="Se autocompletará" 
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Notas (Opcional)</label>
            <textarea 
              value={newCustomerData.notes}
              onChange={(e) => setNewCustomerData({ ...newCustomerData, notes: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500" 
              rows="3" 
              placeholder="Notas adicionales..." 
            />
          </div>
        </div>

        <div className="flex space-x-3 pt-6 mt-6 border-t-2 border-gray-100">
          <button 
            type="button" 
            onClick={() => { setShowCreateCustomerModal(false); setShowCustomerModal(true); }}
            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all" 
            disabled={loading}
          >
            Volver
          </button>
          <button 
            type="submit" 
            className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 transition-all"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                <span>Creando...</span>
              </span>
            ) : (
              <span className="flex items-center justify-center space-x-2">
                <Check size={18} />
                <span>Crear y Seleccionar</span>
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

      {/* MODAL SELECCIONAR PRODUCTO */}
{/* MODAL SELECCIONAR PRODUCTO */}
{showProductModal && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => { setShowProductModal(false); setSearchProduct(''); }}
  >
    <div 
      className="bg-white rounded-2xl max-w-5xl w-full max-h-[85vh] overflow-hidden shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
            <div className="p-6 border-b bg-gradient-to-r from-blue-50 to-white">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Catálogo de Productos</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Precios para: <span className="font-semibold text-blue-600">{orderData.customer_type}</span>
                  </p>
                </div>
                <button onClick={() => { setShowProductModal(false); setSearchProduct(''); }}
                  className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-lg">
                  <X size={24} />
                </button>
              </div>

              <div className="relative">
                <input type="text" value={searchProduct} onChange={(e) => setSearchProduct(e.target.value)}
                  placeholder="Buscar producto por nombre o SKU..." className="w-full pl-10 pr-4 py-3 border-2 rounded-lg" autoFocus />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              </div>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(85vh-220px)]">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="mx-auto text-gray-400 mb-3" size={48} />
                  <p className="text-gray-600 font-medium">No se encontraron productos</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.map((product) => {
                    const priceField = orderData.customer_type === 'DISTRIBUIDOR' ? 'price_distributor'
                      : orderData.customer_type === 'PETSHOP' ? 'price_petshop' : 'price_retail';
                    const price = product[priceField] || product.price;
                    const isInCart = orderData.items.some(item => item.product_id === product.id);

                    return (
                      <button key={product.id} onClick={() => handleAddProduct(product)}
                        className={`p-4 text-left rounded-xl border-2 ${
                          isInCart ? 'bg-green-50 border-green-300 hover:bg-green-100' 
                            : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-lg'
                        }`}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900 mb-1">{product.name}</p>
                            <p className="text-xs text-gray-500 mb-2">{product.sku}</p>
                            <div className="flex flex-wrap gap-1">
                              {product.product_line && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">{product.product_line}</span>}
                              {product.weight && <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">{product.weight}</span>}
                            </div>
                          </div>
                          <div className={`px-2 py-1 rounded text-xs font-medium ${
                            product.stock > product.min_stock ? 'bg-green-100 text-green-800' 
                              : product.stock > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                          }`}>
                            Stock: {product.stock}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <div className="text-left">
                            <p className="text-2xl font-bold text-gray-900">${parseFloat(price).toLocaleString('es-AR')}</p>
                            <p className="text-xs text-gray-500">por unidad</p>
                          </div>
                          {isInCart && (
                            <div className="flex items-center space-x-1 text-green-600 text-sm font-medium">
                              <Check size={16} />
                              <span>En carrito</span>
                            </div>
                          )}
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

{/* MODAL CONFIRMACIÓN */}
{showConfirmModal && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => setShowConfirmModal(false)}
  >
    <div 
      className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="text-blue-600" size={32} />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-3">Confirmar Orden</h3>
        <p className="text-gray-600 mb-6">¿Estás seguro de crear esta orden?</p>

        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-5 mb-6 space-y-3 text-sm border-2 border-gray-200">
          <div className="flex justify-between">
            <span className="text-gray-600">Cliente:</span>
            <span className="font-semibold text-gray-900">{orderData.customer?.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Productos:</span>
            <span className="font-semibold text-gray-900">{orderData.items.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Unidades:</span>
            <span className="font-semibold text-gray-900">{orderData.items.reduce((sum, item) => sum + item.quantity, 0)}</span>
          </div>
          {orderData.apply_discount && orderData.discount_percentage > 0 && (
            <div className="flex justify-between text-purple-600">
              <span>Descuento ({orderData.discount_percentage}%):</span>
              <span className="font-semibold">-${calculateDiscount().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          {orderData.include_tax && (
            <div className="flex justify-between">
              <span className="text-gray-600">IVA (21%):</span>
              <span className="font-semibold text-gray-900">${calculateTax().toLocaleString('es-AR', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t-2 border-gray-300">
            <span className="text-gray-900 font-bold text-lg">Total:</span>
            <span className="text-green-600 font-bold text-xl">
              ${calculateTotal().toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="flex space-x-3">
          <button 
            onClick={() => setShowConfirmModal(false)} 
            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
          >
            Cancelar
          </button>
          <button 
            onClick={confirmSubmit} 
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-semibold shadow-lg transition-all"
          >
            Confirmar y Crear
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
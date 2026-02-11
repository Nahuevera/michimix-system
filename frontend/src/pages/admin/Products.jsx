import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Package, AlertTriangle, ChevronDown, ChevronRight, CheckCircle, X, Power, ChevronLeft, ChevronRight as ChevronRightIcon, ArrowUpDown, ArrowUp, ArrowDown, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { inventoryService, stockService } from '../../services/api';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [filter, setFilter] = useState('all');
  const [toast, setToast] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  useEffect(() => {
    loadProducts();
  }, [filter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      
      if (filter === 'low_stock') {
        params.status = 'low';
      } else if (filter === 'active') {
        params.active = true;
      }

      let productsData = [];
      let dataSource = 'inventory';
      
      try {
        console.log('📊 Cargando desde Stock Service...');
        const stockResponse = await stockService.getAllStockLevels(params);
        
        if (stockResponse.success && stockResponse.data.stocks) {
          productsData = stockResponse.data.stocks;
          dataSource = 'stock';
          console.log(`✅ ${productsData.length} productos cargados desde Stock Service`);
        } else {
          throw new Error('Stock Service respuesta inválida');
        }
      } catch (stockError) {
        console.warn('⚠️ Stock Service no disponible:', stockError.message);
        console.log('📦 Fallback: Cargando desde Inventory Service...');
        
        const inventoryResponse = await inventoryService.getProducts(params);
        productsData = inventoryResponse.products || [];
        console.log(`✅ ${productsData.length} productos cargados desde Inventory Service`);
      }

      setProducts(productsData);
      
      if (productsData.length > 0) {
        console.log(`📍 Fuente de datos: ${dataSource === 'stock' ? 'Stock Service (puerto 3009)' : 'Inventory Service (puerto 3003)'}`);
      }
      
    } catch (error) {
      console.error('❌ Error loading products:', error);
      showToast('Error al cargar productos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (product) => {
    try {
      await inventoryService.updateProduct(product.id, {
        ...product,
        active: !product.active
      });
      showToast(
        product.active ? 'Producto desactivado' : 'Producto activado',
        'success'
      );
      loadProducts();
    } catch (error) {
      showToast('Error al cambiar estado del producto', 'error');
    }
  };

  const handleStockAdjustment = (product) => {
    setSelectedProduct(product);
    setShowStockModal(true);
  };

  const handleCreateOrUpdate = () => {
    setShowModal(false);
    setEditingProduct(null);
    loadProducts();
    showToast(
      editingProduct ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente',
      'success'
    );
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const getStockBadge = (product) => {
    const stock = product.current_stock || product.stock;
    const minStock = product.min_stock;
    
    if (stock === 0) {
      return { 
        text: 'Sin stock', 
        color: 'bg-red-500', 
        textColor: 'text-red-700', 
        bgLight: 'bg-red-50',
        icon: AlertTriangle
      };
    } else if (stock <= minStock) {
      return { 
        text: 'Stock bajo', 
        color: 'bg-yellow-500', 
        textColor: 'text-yellow-700', 
        bgLight: 'bg-yellow-50',
        icon: TrendingDown
      };
    }
    return { 
      text: 'Stock OK', 
      color: 'bg-green-500', 
      textColor: 'text-green-700', 
      bgLight: 'bg-green-50',
      icon: TrendingUp
    };
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  let processedProducts = products.filter(product => {
    const name = product.name || '';
    const sku = product.sku || '';
    const category = product.category || '';
    
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      category.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (sortConfig.key) {
    processedProducts = [...processedProducts].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'stock') {
        aValue = a.current_stock || a.stock || 0;
        bValue = b.current_stock || b.stock || 0;
      }

      if (sortConfig.key === 'price') {
        aValue = parseFloat(a.price_retail || a.price || 0);
        bValue = parseFloat(b.price_retail || b.price || 0);
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
  }

  const totalPages = Math.ceil(processedProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentProducts = processedProducts.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    setExpandedRow(null);
  };

  const filterButtons = [
    { id: 'all', label: 'Todos', icon: Package },
    { id: 'active', label: 'Activos', icon: CheckCircle },
    { id: 'low_stock', label: 'Stock Bajo', icon: AlertTriangle }
  ];

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    const direction = sortConfig.direction;

    return (
      <th 
        className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}
      >
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (
            direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} className="text-gray-400" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-green-50 to-gray-50">
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50`}>
          {toast.type === 'success' ? (
            <div className="p-2 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
            </div>
          ) : (
            <div className="p-2 bg-white/20 rounded-lg">
              <AlertTriangle size={24} />
            </div>
          )}
          <span className="font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 space-y-4 sm:space-y-0">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg">
                <Package className="text-white" size={24} />
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Productos</h1>
            </div>
            <p className="text-gray-600 ml-14">
              Gestión de inventario • {processedProducts.length} productos
            </p>
          </div>
          <button
            onClick={() => {
              setEditingProduct(null);
              setShowModal(true);
            }}
            className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-medium transition-all transform hover:scale-105 shadow-lg"
          >
            <Plus size={20} />
            <span>Nuevo Producto</span>
          </button>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre, SKU o categoría..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all shadow-sm"
            />
          </div>
        </div>

        <div className="mb-6 overflow-x-auto pb-2">
          <div className="flex space-x-2 min-w-max">
            {filterButtons.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                  filter === id
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-green-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
              </div>
              <p className="mt-6 text-gray-600 font-medium">Cargando productos...</p>
            </div>
          </div>
        ) : processedProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <Package className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">No hay productos disponibles</p>
            <p className="text-gray-500 mb-4">
              {searchTerm ? 'No se encontraron resultados' : 'Crea tu primer producto'}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-12"></th>
                      <SortableHeader column="name" label="Producto" className="text-left" />
                      <SortableHeader column="sku" label="SKU" className="text-left" />
                      <SortableHeader column="category" label="Categoría" className="text-left" />
                      <SortableHeader column="price" label="Precio" className="text-right" />
                      <SortableHeader column="stock" label="Stock" className="text-center" />
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Estado</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentProducts.map((product) => {
                      const stockBadge = getStockBadge(product);
                      const StockIcon = stockBadge.icon;
                      const isExpanded = expandedRow === product.id;
                      const currentStock = product.current_stock || product.stock;
                      
                      return (
                        <React.Fragment key={product.id}>
                          <tr className={`hover:bg-gray-50 transition-colors ${!product.active ? 'opacity-60' : ''}`}>
                            <td className="px-6 py-4">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : product.id)}
                                className="p-1 hover:bg-gray-200 rounded transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className={`flex-shrink-0 w-10 h-10 bg-gradient-to-br rounded-lg flex items-center justify-center ${
                                  product.active ? 'from-green-100 to-green-200' : 'from-gray-100 to-gray-200'
                                }`}>
                                  <Package size={20} className={product.active ? 'text-green-600' : 'text-gray-400'} />
                                </div>
                                <div>
                                  <div className="text-sm font-semibold text-gray-900">{product.name}</div>
                                  {product.product_line && (
                                    <div className="text-xs text-gray-500">{product.product_line}</div>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-600 font-mono">{product.sku}</span>
                            </td>

                            <td className="px-6 py-4">
                              {product.category ? (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-100 text-blue-800">
                                  {product.category}
                                </span>
                              ) : (
                                <span className="text-sm text-gray-400">-</span>
                              )}
                            </td>

                            <td className="px-6 py-4 text-right">
                              <span className="text-sm font-bold text-gray-900">
                                ${parseFloat(product.price_retail || product.price || 0).toLocaleString()}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-center">
                              <div className="flex flex-col items-center">
                                <span className="text-lg font-bold text-gray-900">{currentStock}</span>
                                <span className="text-xs text-gray-500">mín: {product.min_stock}</span>
                              </div>
                            </td>

                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${stockBadge.bgLight} ${stockBadge.textColor}`}>
                                <StockIcon size={12} className="mr-1" />
                                {stockBadge.text}
                              </span>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => handleStockAdjustment(product)}
                                  className="inline-flex items-center px-3 py-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-colors"
                                  title="Ajustar stock"
                                >
                                  <Minus size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setShowModal(true);
                                  }}
                                  className="inline-flex items-center px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                  title="Editar producto"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={() => handleToggleActive(product)}
                                  className={`inline-flex items-center px-3 py-2 rounded-lg transition-colors ${
                                    product.active
                                      ? 'bg-red-100 hover:bg-red-200 text-red-700'
                                      : 'bg-green-100 hover:bg-green-200 text-green-700'
                                  }`}
                                  title={product.active ? 'Desactivar producto' : 'Activar producto'}
                                >
                                  <Power size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-gray-50">
                              <td colSpan="8" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                  <div className="md:col-span-2">
                                    <h4 className="text-sm font-bold text-gray-700 mb-2">Descripción</h4>
                                    <p className="text-sm text-gray-600">
                                      {product.description || 'Sin descripción disponible'}
                                    </p>
                                  </div>

                                  <div className="space-y-3">
                                    <div>
                                      <span className="text-xs font-semibold text-gray-500 uppercase">Stock Actual</span>
                                      <p className="text-2xl font-bold text-gray-900">{currentStock} unidades</p>
                                    </div>
                                    <div>
                                      <span className="text-xs font-semibold text-gray-500 uppercase">Precio Distribuidor</span>
                                      <p className="text-sm font-bold text-gray-900">
                                        ${parseFloat(product.price_distributor || 0).toLocaleString()}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-xs font-semibold text-gray-500 uppercase">Precio Pet-Shop</span>
                                      <p className="text-sm font-bold text-gray-900">
                                        ${parseFloat(product.price_petshop || 0).toLocaleString()}
                                      </p>
                                    </div>
                                    {product.aroma && (
                                      <div>
                                        <span className="text-xs font-semibold text-gray-500 uppercase">Aroma</span>
                                        <p className="text-sm text-gray-900">{product.aroma}</p>
                                      </div>
                                    )}
                                    {product.weight && (
                                      <div>
                                        <span className="text-xs font-semibold text-gray-500 uppercase">Peso</span>
                                        <p className="text-sm text-gray-900">{product.weight}</p>
                                      </div>
                                    )}
                                    <div>
                                      <span className="text-xs font-semibold text-gray-500 uppercase">Estado</span>
                                      <p className="text-sm">
                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                                          product.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                        }`}>
                                          {product.active ? '✓ Activo' : '✗ Inactivo'}
                                        </span>
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(endIndex, processedProducts.length)}</span> de{' '}
                  <span className="font-semibold">{processedProducts.length}</span> productos
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex items-center space-x-1">
                    {[...Array(totalPages)].map((_, index) => {
                      const page = index + 1;
                      if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              currentPage === page
                                ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === currentPage - 2 || page === currentPage + 2) {
                        return <span key={page} className="px-2 text-gray-400">...</span>;
                      }
                      return null;
                    })}
                  </div>
                  
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRightIcon size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {showModal && (
          <ProductModal
            product={editingProduct}
            onClose={() => {
              setShowModal(false);
              setEditingProduct(null);
            }}
            onSuccess={handleCreateOrUpdate}
          />
        )}

        {showStockModal && selectedProduct && (
          <StockAdjustmentModal
            product={selectedProduct}
            onClose={() => {
              setShowStockModal(false);
              setSelectedProduct(null);
            }}
            onSuccess={() => {
              setShowStockModal(false);
              setSelectedProduct(null);
              loadProducts();
              showToast('Stock ajustado exitosamente', 'success');
            }}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
};

const ProductModal = ({ product, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    sku: product?.sku || '',
    name: product?.name || '',
    description: product?.description || '',
    category: product?.category || '',
    product_line: product?.product_line || '',
    weight: product?.weight || '',
    aroma: product?.aroma || '',
    price_distributor: product?.price_distributor || '',
    price_petshop: product?.price_petshop || '',
    price_retail: product?.price_retail || product?.price || '',
    active: product?.active ?? true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (product) {
        await inventoryService.updateProduct(product.id, formData);
      } else {
        await inventoryService.createProduct(formData);
      }
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header con gradiente */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 text-white flex justify-between items-center">
          <h2 className="text-2xl font-bold">{product ? 'Editar' : 'Nuevo'} Producto</h2>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border-2 border-red-200 rounded-xl text-sm text-red-800 flex items-center space-x-2">
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            {/* SKU */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">SKU *</label>
              <input 
                type="text" 
                value={formData.sku} 
                onChange={(e) => setFormData({...formData, sku: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" 
                required 
                disabled={!!product}
                placeholder="AROMA-JAZMIN-4KG"
              />
            </div>
            
            {/* Nombre */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre *</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" 
                required
                placeholder="Arena Sanitaria MichiMix Aroma Jazmín 4kg"
              />
            </div>
            
            {/* Categoría */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Categoría</label>
              <input 
                type="text" 
                value={formData.category} 
                onChange={(e) => setFormData({...formData, category: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                placeholder="Arena Sanitaria"
              />
            </div>
            
            {/* Línea */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Línea</label>
              <input 
                type="text" 
                value={formData.product_line} 
                onChange={(e) => setFormData({...formData, product_line: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                placeholder="Aromas"
              />
            </div>
            
            {/* Precio Distribuidor */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">P. Distribuidor</label>
              <input 
                type="number" 
                step="0.01" 
                value={formData.price_distributor} 
                onChange={(e) => setFormData({...formData, price_distributor: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                placeholder="4500.00"
              />
            </div>
            
            {/* Precio Pet-Shop */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">P. Pet-Shop</label>
              <input 
                type="number" 
                step="0.01" 
                value={formData.price_petshop} 
                onChange={(e) => setFormData({...formData, price_petshop: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                placeholder="5300.00"
              />
            </div>
            
            {/* Precio Retail */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">P. Retail *</label>
              <input 
                type="number" 
                step="0.01" 
                value={formData.price_retail} 
                onChange={(e) => setFormData({...formData, price_retail: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" 
                required
                placeholder="6200.00"
              />
            </div>            
            
            {/* Peso */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Peso</label>
              <input 
                type="text" 
                value={formData.weight} 
                onChange={(e) => setFormData({...formData, weight: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" 
                placeholder="4kg"
              />
            </div>
            
            {/* Aroma */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Aroma</label>
              <input 
                type="text" 
                value={formData.aroma} 
                onChange={(e) => setFormData({...formData, aroma: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                placeholder="Jazmin"
              />
            </div>
            
            {/* Descripción */}
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Descripción</label>
              <textarea 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})} 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" 
                rows="3"
                placeholder="Arena sanitaria con fragancia delicada de jazmín. Elegancia y frescura."
              />
            </div>
            
            {/* Producto activo */}
            <div className="col-span-2">
              <label className="flex items-center space-x-3 cursor-pointer p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <input 
                  type="checkbox" 
                  checked={formData.active} 
                  onChange={(e) => setFormData({...formData, active: e.target.checked})} 
                  className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500" 
                />
                <span className="text-sm font-semibold text-gray-700">Producto activo</span>
              </label>
            </div>
          </div>
          
          {/* Botones */}
          <div className="flex space-x-3 pt-6 mt-6 border-t-2 border-gray-100">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all" 
              disabled={loading}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed" 
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Guardando...</span>
                </span>
              ) : (
                product ? 'Actualizar' : 'Crear'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Stock Adjustment Modal
const StockAdjustmentModal = ({ product, onClose, onSuccess, showToast }) => {
  const [action, setAction] = useState('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const qty = parseInt(quantity);
      
      if (action === 'add') {
        await stockService.addStock(product.id, qty, reason);
      } else if (action === 'subtract') {
        await stockService.subtractStock(product.id, qty, reason);
      } else if (action === 'set') {
        await stockService.setStock(product.id, qty, reason);
      }

      onSuccess();
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Error al ajustar stock', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentStock = product.current_stock || product.stock;

  const getPreviewStock = () => {
    const qty = parseInt(quantity || 0);
    if (action === 'add') return currentStock + qty;
    if (action === 'subtract') return currentStock - qty;
    if (action === 'set') return qty;
    return currentStock;
  };

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-1">Ajustar Stock</h2>
              <p className="text-purple-100 text-sm">{product.name}</p>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* Stock Actual */}
          <div className="mb-6 p-5 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border-2 border-purple-200">
            <div className="text-center">
              <p className="text-sm font-medium text-purple-600 mb-1">Stock Actual</p>
              <p className="text-4xl font-bold text-purple-700">{currentStock}</p>
              <p className="text-xs text-purple-500 mt-2">Stock mínimo: {product.min_stock}</p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Acción */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Acción</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setAction('add')}
                  className={`px-4 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                    action === 'add'
                      ? 'bg-green-500 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  ➕ Agregar
                </button>
                <button
                  type="button"
                  onClick={() => setAction('subtract')}
                  className={`px-4 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                    action === 'subtract'
                      ? 'bg-red-500 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  ➖ Restar
                </button>
                <button
                  type="button"
                  onClick={() => setAction('set')}
                  className={`px-4 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 ${
                    action === 'set'
                      ? 'bg-blue-500 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📝 Establecer
                </button>
              </div>
            </div>

            {/* Cantidad */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {action === 'set' ? 'Nuevo Stock *' : 'Cantidad *'}
              </label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-lg font-semibold"
                placeholder={action === 'set' ? 'Stock total' : 'Unidades'}
                required
                min="0"
              />
            </div>

            {/* Motivo */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                rows="3"
                placeholder="Ej: Recepción de mercadería, Rotura, Inventario físico..."
              />
            </div>

            {/* Vista Previa */}
            {quantity && (
              <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border-2 border-purple-200">
                <p className="text-sm font-semibold text-gray-600 mb-2">Vista previa:</p>
                <div className="flex items-center justify-center space-x-3 text-xl font-bold">
                  <span className="text-gray-700">{currentStock}</span>
                  {action === 'add' && <span className="text-green-600">+ {quantity}</span>}
                  {action === 'subtract' && <span className="text-red-600">- {quantity}</span>}
                  {action === 'set' && <span className="text-blue-600">→ {quantity}</span>}
                  <span className="text-gray-400">=</span>
                  <span className="text-purple-600 text-2xl">{getPreviewStock()}</span>
                </div>
              </div>
            )}
          </div>

          {/* Botones */}
          <div className="flex space-x-3 pt-6 mt-6 border-t-2 border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !quantity}
            >
              {loading ? (
                <span className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Ajustando...</span>
                </span>
              ) : (
                'Ajustar Stock'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Products;
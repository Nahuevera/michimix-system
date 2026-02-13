import { useState, useEffect } from 'react';
import { 
  Search, 
  Package, 
  Filter,
  X,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  DollarSign,
  Tag,
  Box,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { inventoryService } from '../../services/api';

const SellerProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLine, setFilterLine] = useState('all');
  const [expandedRow, setExpandedRow] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  
  const itemsPerPage = 15;

  useEffect(() => {
    loadProducts();
  }, [filterLine]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      
      if (filterLine !== 'all') {
        params.product_line = filterLine;
      }

      const data = await inventoryService.getProducts(params);
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error loading products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Filtrar productos por término de búsqueda
  let filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Ordenar productos
  if (sortConfig.key) {
    filteredProducts = [...filteredProducts].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'stock' || sortConfig.key.includes('price')) {
        aValue = parseFloat(aValue || 0);
        bValue = parseFloat(bValue || 0);
      } else if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Paginación
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

  const getStockStatus = (product) => {
    if (product.stock === 0) {
      return { color: 'bg-red-500', bgLight: 'bg-red-50', textColor: 'text-red-700', label: 'Sin Stock' };
    } else if (product.stock <= product.min_stock) {
      return { color: 'bg-yellow-500', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700', label: 'Stock Bajo' };
    } else {
      return { color: 'bg-green-500', bgLight: 'bg-green-50', textColor: 'text-green-700', label: 'Disponible' };
    }
  };

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    return (
      <th 
        className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}
      >
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (
            sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} className="text-gray-400" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-green-50 to-gray-50">
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg">
              <Package className="text-white" size={24} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Catálogo de Productos</h1>
          </div>
          <p className="text-gray-600 ml-14">
            Explora productos disponibles • {filteredProducts.length} productos
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre o SKU..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all shadow-sm"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={filterLine}
              onChange={(e) => setFilterLine(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all shadow-sm font-medium text-gray-700"
            >
              <option value="all">Todas las líneas</option>
              <option value="Classic">Classic</option>
              <option value="Power">Power</option>
              <option value="Super Power">Super Power</option>
              <option value="Premium">Premium</option>
              <option value="Aromas">Aromas</option>
            </select>
          </div>
        </div>

        {/* Table */}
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
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <Package className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">
              {searchTerm 
                ? 'No se encontraron productos' 
                : filterLine !== 'all'
                ? `No hay productos en la línea "${filterLine}"`
                : 'No hay productos disponibles'}
            </p>
            <p className="text-gray-500 mb-6">
              {searchTerm || filterLine !== 'all' ? 'Intenta con otros filtros' : ''}
            </p>
            {(searchTerm || filterLine !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterLine('all');
                }}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-medium shadow-lg"
              >
                <X size={20} />
                <span>Limpiar Filtros</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 w-12"></th>
                      <SortableHeader column="name" label="Producto" className="text-left" />
                      <SortableHeader column="sku" label="SKU" className="text-left" />
                      <SortableHeader column="product_line" label="Línea" className="text-left" />
                      <SortableHeader column="stock" label="Stock" className="text-center" />
                      <SortableHeader column="price_retail" label="Precio Tienda" className="text-right" />
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentProducts.map((product) => {
                      const isExpanded = expandedRow === product.id;
                      const stockStatus = getStockStatus(product);
                      
                      return (
                        <>
                          <tr key={product.id} className="hover:bg-gray-50 transition-colors">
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
                                <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-green-100 to-green-200 rounded-lg flex items-center justify-center">
                                  <Box className="text-green-600" size={20} />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{product.name}</p>
                                  {product.aroma && (
                                    <p className="text-xs text-purple-600">🌸 {product.aroma}</p>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <span className="font-mono text-sm text-gray-600">{product.sku}</span>
                            </td>

                            <td className="px-6 py-4">
                              {product.product_line && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">
                                  <Tag size={12} className="mr-1" />
                                  {product.product_line}
                                </span>
                              )}
                            </td>

                            <td className="px-6 py-4 text-center">
                              <span className="text-lg font-bold text-gray-900">{product.stock}</span>
                            </td>

                            <td className="px-6 py-4 text-right">
                              <span className="text-lg font-bold text-green-600">
                                ${parseFloat(product.price_retail || 0).toLocaleString('es-AR')}
                              </span>
                            </td>

                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${stockStatus.bgLight} ${stockStatus.textColor}`}>
                                <span className={`w-2 h-2 rounded-full ${stockStatus.color} mr-2`}></span>
                                {stockStatus.label}
                              </span>
                            </td>
                          </tr>

                          {/* Expanded Row */}
                          {isExpanded && (
                            <tr className="bg-gradient-to-r from-gray-50 to-green-50">
                              <td colSpan="7" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                  {/* Precios */}
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <DollarSign size={16} className="mr-2 text-green-600" />
                                      Lista de Precios
                                    </h4>
                                    <div className="space-y-3">
                                      <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                                        <span className="text-sm font-medium text-gray-700">Distribuidor</span>
                                        <span className="text-lg font-bold text-blue-600">
                                          ${parseFloat(product.price_distributor || 0).toLocaleString('es-AR')}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                                        <span className="text-sm font-medium text-gray-700">Pet-Shop</span>
                                        <span className="text-lg font-bold text-purple-600">
                                          ${parseFloat(product.price_petshop || 0).toLocaleString('es-AR')}
                                        </span>
                                      </div>
                                      <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                                        <span className="text-sm font-medium text-gray-700">Tienda</span>
                                        <span className="text-lg font-bold text-green-600">
                                          ${parseFloat(product.price_retail || 0).toLocaleString('es-AR')}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Stock Info */}
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <Package size={16} className="mr-2 text-blue-600" />
                                      Información de Stock
                                    </h4>
                                    <div className="space-y-3">
                                      <div className="flex justify-between">
                                        <span className="text-sm text-gray-600">Stock Actual:</span>
                                        <span className="font-bold text-gray-900">{product.stock} unidades</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm text-gray-600">Stock Mínimo:</span>
                                        <span className="font-bold text-orange-600">{product.min_stock} unidades</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-sm text-gray-600">Estado:</span>
                                        <span className={`font-bold ${stockStatus.textColor}`}>
                                          {stockStatus.label}
                                        </span>
                                      </div>
                                    </div>
                                    
                                    {/* Progress Bar */}
                                    <div className="mt-4">
                                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                                        <span>Nivel de stock</span>
                                        <span>{Math.round((product.stock / (product.min_stock * 2)) * 100)}%</span>
                                      </div>
                                      <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div 
                                          className={`h-2 rounded-full ${
                                            product.stock === 0 ? 'bg-red-500' :
                                            product.stock <= product.min_stock ? 'bg-yellow-500' :
                                            'bg-green-500'
                                          }`}
                                          style={{ width: `${Math.min((product.stock / (product.min_stock * 2)) * 100, 100)}%` }}
                                        ></div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Product Details */}
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <Box size={16} className="mr-2 text-purple-600" />
                                      Detalles del Producto
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="text-gray-600">SKU:</span>
                                        <span className="font-mono font-semibold text-gray-900">{product.sku}</span>
                                      </div>
                                      {product.product_line && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Línea:</span>
                                          <span className="font-semibold text-blue-600">{product.product_line}</span>
                                        </div>
                                      )}
                                      {product.aroma && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Aroma:</span>
                                          <span className="font-semibold text-purple-600">{product.aroma}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between pt-2 border-t">
                                        <span className="text-gray-600">Estado:</span>
                                        <span className={`font-bold ${product.active ? 'text-green-600' : 'text-red-600'}`}>
                                          {product.active ? '✓ Activo' : '✗ Inactivo'}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(startIndex + itemsPerPage, filteredProducts.length)}</span> de{' '}
                  <span className="font-semibold">{filteredProducts.length}</span> productos
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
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
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRightIcon size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SellerProducts;
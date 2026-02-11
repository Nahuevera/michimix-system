import { useState, useEffect } from 'react';
import { Search, Package, Filter } from 'lucide-react';
import { inventoryService } from '../../services/api';

const SellerProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLine, setFilterLine] = useState('all');

  useEffect(() => {
    console.log('🔄 useEffect triggered - filterLine:', filterLine);
    loadProducts();
  }, [filterLine]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      
      if (filterLine !== 'all') {
        params.product_line = filterLine;
      }

      console.log('📤 Calling API with params:', params);
      const data = await inventoryService.getProducts(params);
      console.log('📥 API Response:', data);
      console.log('📦 Products received:', data.products?.length || 0);
      
      setProducts(data.products || []);
    } catch (error) {
      console.error('❌ Error loading products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Filtrar productos por término de búsqueda (en el frontend)
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Catálogo de Productos</h1>
        <p className="text-gray-600 mt-2">Explora los productos disponibles</p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[300px] max-w-md">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar producto por nombre o SKU..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Filter size={20} className="text-gray-600" />
          <select
            value={filterLine}
            onChange={(e) => setFilterLine(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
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

      {/* Results Count */}
      {!loading && (
        <div className="mb-4 text-sm text-gray-600">
          Mostrando {filteredProducts.length} de {products.length} productos
          {filterLine !== 'all' && ` en la línea "${filterLine}"`}
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando productos...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <Package className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 mb-2">
            {searchTerm 
              ? `No se encontraron productos con "${searchTerm}"`
              : filterLine !== 'all'
              ? `No hay productos en la línea "${filterLine}"`
              : 'No hay productos disponibles'}
          </p>
          {(searchTerm || filterLine !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterLine('all');
              }}
              className="mt-4 text-blue-600 hover:text-blue-700 underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6">
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-900 leading-tight">{product.name}</h3>
                  <span className={`px-2 py-1 text-xs rounded font-medium whitespace-nowrap ml-2 ${
                    product.stock > product.min_stock 
                      ? 'bg-green-100 text-green-800' 
                      : product.stock > 0
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    Stock: {product.stock}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{product.sku}</p>
                
                <div className="flex flex-wrap gap-2">
                  {product.product_line && (
                    <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded font-medium">
                      {product.product_line}
                    </span>
                  )}
                  {product.aroma && (
                    <span className="inline-block px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded font-medium">
                      {product.aroma}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Distribuidor:</span>
                  <span className="font-medium">${parseFloat(product.price_distributor || 0).toLocaleString('es-AR')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Pet-Shop:</span>
                  <span className="font-medium">${parseFloat(product.price_petshop || 0).toLocaleString('es-AR')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tienda:</span>
                  <span className="font-medium text-blue-600">${parseFloat(product.price_retail || 0).toLocaleString('es-AR')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerProducts;
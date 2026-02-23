import { useState, useEffect } from 'react';
import {
  Search, Package, Filter, X, ChevronDown, ChevronRight,
  ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft,
  ChevronRight as ChevronRightIcon, DollarSign, Tag, Box
} from 'lucide-react';
import { inventoryService } from '../../services/api';
import { logger } from '../../utils/logger';

const SellerProducts = () => {
  const [products, setProducts]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchTerm, setSearchTerm]   = useState('');
  const [filterLine, setFilterLine]   = useState('all');
  const [expandedRow, setExpandedRow] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig]   = useState({ key: 'name', direction: 'asc' });
  const itemsPerPage = 15;

  useEffect(() => { loadProducts(); }, [filterLine]);
  useEffect(() => { setCurrentPage(1); }, [searchTerm]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      if (filterLine !== 'all') params.product_line = filterLine;
      const data = await inventoryService.getProducts(params);
      setProducts(data.products || []);
    } catch (error) {
      logger.error('Error loading products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => setSortConfig({
    key,
    direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
  });

  let filtered = products
    .filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key];
      if (sortConfig.key === 'stock' || sortConfig.key.includes('price')) {
        av = parseFloat(av || 0); bv = parseFloat(bv || 0);
      } else if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 :  1;
      if (av > bv) return sortConfig.direction === 'asc' ?  1 : -1;
      return 0;
    });

  const totalPages      = Math.ceil(filtered.length / itemsPerPage);
  const startIndex      = (currentPage - 1) * itemsPerPage;
  const currentProducts = filtered.slice(startIndex, startIndex + itemsPerPage);

  const getStockStatus = (p) => {
    if (p.stock === 0)            return { dot: 'bg-red-400',     bg: 'bg-red-50',     text: 'text-red-600',     label: 'Sin Stock'   };
    if (p.stock <= p.min_stock)   return { dot: 'bg-amber-400',   bg: 'bg-amber-50',   text: 'text-amber-700',   label: 'Stock Bajo'  };
    return                               { dot: 'bg-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Disponible'  };
  };

  const SortableHeader = ({ column, label, className = '' }) => {
    const sorted = sortConfig.key === column;
    return (
      <th className={`px-5 py-4 text-xs font-bold text-gray-600 uppercase cursor-pointer hover:bg-gray-100 transition-colors ${className}`}
        onClick={() => handleSort(column)}>
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {sorted
            ? sortConfig.direction === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />
            : <ArrowUpDown size={13} className="text-gray-300" />}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/30 to-gray-50">
      <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg">
            <Package className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Catálogo</h1>
            <p className="text-xs text-gray-400">{filtered.length} productos</p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre o SKU..."
              className="w-full pl-11 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-400 transition-all shadow-sm text-sm" />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <select value={filterLine} onChange={e => setFilterLine(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-400 transition-all shadow-sm text-sm font-medium text-gray-700 appearance-none">
              <option value="all">Todas las líneas</option>
              {['Classic','Power','Super Power','Premium','Aromas'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
            <Package className="mx-auto text-gray-200 mb-3" size={56} />
            <p className="text-lg font-semibold text-gray-800 mb-1">Sin resultados</p>
            <p className="text-sm text-gray-400 mb-5">Intenta con otros filtros</p>
            {(searchTerm || filterLine !== 'all') && (
              <button onClick={() => { setSearchTerm(''); setFilterLine('all'); }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-lg">
                <X size={16} />Limpiar Filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-4 w-10" />
                      <SortableHeader column="name"         label="Producto"     className="text-left" />
                      <SortableHeader column="sku"          label="SKU"          className="text-left" />
                      <SortableHeader column="product_line" label="Línea"        className="text-left" />
                      <SortableHeader column="stock"        label="Stock"        className="text-center" />
                      <SortableHeader column="price_retail" label="P. Tienda"    className="text-right" />
                      <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {currentProducts.map(product => {
                      const isExp = expandedRow === product.id;
                      const ss    = getStockStatus(product);
                      return (
                        <>
                          <tr key={product.id} className="hover:bg-emerald-50/20 transition-colors">
                            <td className="px-5 py-3.5">
                              <button onClick={() => setExpandedRow(isExp ? null : product.id)}
                                className="p-1 hover:bg-gray-200 rounded-lg transition-colors">
                                {isExp ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                              </button>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-100 to-emerald-200 flex items-center justify-center flex-shrink-0">
                                  <Box size={16} className="text-emerald-600" />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</p>
                                  {product.aroma && <p className="text-[10px] text-violet-500 mt-0.5">🌸 {product.aroma}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="font-mono text-xs text-gray-500">{product.sku}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              {product.product_line && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                                  <Tag size={10} />{product.product_line}
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span className="font-bold text-gray-900">{product.stock}</span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span className="font-bold text-emerald-600">
                                ${parseFloat(product.price_retail || 0).toLocaleString('es-AR')}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-bold ${ss.bg} ${ss.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${ss.dot}`} />{ss.label}
                              </span>
                            </td>
                          </tr>

                          {/* Expanded */}
                          {isExp && (
                            <tr key={`${product.id}-exp`} className="bg-emerald-50/20">
                              <td colSpan={7} className="px-6 py-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                  {/* Precios */}
                                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-1.5">
                                      <DollarSign size={13} className="text-emerald-500" />Lista de Precios
                                    </h4>
                                    <div className="space-y-2">
                                      {[
                                        { label: 'Distribuidor', field: 'price_distributor', color: 'text-blue-600',    bg: 'bg-blue-50'    },
                                        { label: 'Pet-Shop',     field: 'price_petshop',     color: 'text-violet-600', bg: 'bg-violet-50'  },
                                        { label: 'Tienda',       field: 'price_retail',      color: 'text-emerald-600',bg: 'bg-emerald-50' },
                                      ].map(({ label, field, color, bg }) => (
                                        <div key={field} className={`flex justify-between items-center p-2.5 ${bg} rounded-lg`}>
                                          <span className="text-xs font-medium text-gray-600">{label}</span>
                                          <span className={`font-bold text-sm ${color}`}>
                                            ${parseFloat(product[field] || 0).toLocaleString('es-AR')}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Stock */}
                                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-1.5">
                                      <Package size={13} className="text-blue-500" />Stock
                                    </h4>
                                    <div className="space-y-2 text-xs mb-3">
                                      <div className="flex justify-between"><span className="text-gray-500">Actual</span><span className="font-bold text-gray-900">{product.stock} u.</span></div>
                                      <div className="flex justify-between"><span className="text-gray-500">Mínimo</span><span className="font-bold text-orange-500">{product.min_stock} u.</span></div>
                                      <div className="flex justify-between"><span className="text-gray-500">Estado</span><span className={`font-bold ${ss.text}`}>{ss.label}</span></div>
                                    </div>
                                    <div>
                                      <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                                        <span>Nivel</span>
                                        <span>{Math.round((product.stock / (product.min_stock * 2)) * 100)}%</span>
                                      </div>
                                      <div className="w-full bg-gray-200 rounded-full h-1.5">
                                        <div className={`h-1.5 rounded-full transition-all ${ss.dot}`}
                                          style={{ width: `${Math.min((product.stock / (product.min_stock * 2)) * 100, 100)}%` }} />
                                      </div>
                                    </div>
                                  </div>

                                  {/* Detalles */}
                                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-1.5">
                                      <Box size={13} className="text-violet-500" />Detalles
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between"><span className="text-gray-500">SKU</span><span className="font-mono font-bold text-gray-800">{product.sku}</span></div>
                                      {product.product_line && <div className="flex justify-between"><span className="text-gray-500">Línea</span><span className="font-bold text-blue-600">{product.product_line}</span></div>}
                                      {product.weight      && <div className="flex justify-between"><span className="text-gray-500">Peso</span><span className="font-bold text-gray-800">{product.weight}</span></div>}
                                      {product.aroma       && <div className="flex justify-between"><span className="text-gray-500">Aroma</span><span className="font-bold text-violet-600">{product.aroma}</span></div>}
                                      <div className="flex justify-between pt-1.5 border-t border-gray-100">
                                        <span className="text-gray-500">Estado</span>
                                        <span className={`font-bold ${product.active ? 'text-emerald-600' : 'text-red-500'}`}>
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
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 px-5 py-3.5 shadow-sm">
                <p className="text-xs text-gray-500">
                  <span className="font-semibold">{startIndex+1}</span>–<span className="font-semibold">{Math.min(startIndex+itemsPerPage, filtered.length)}</span> de <span className="font-semibold">{filtered.length}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronLeft size={17} /></button>
                  {[...Array(totalPages)].map((_, i) => {
                    const p = i + 1;
                    if (p === 1 || p === totalPages || (p >= currentPage-1 && p <= currentPage+1)) return (
                      <button key={p} onClick={() => setCurrentPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                          currentPage === p ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}>{p}</button>
                    );
                    if (p === currentPage-2 || p === currentPage+2) return <span key={p} className="text-gray-400 text-xs">…</span>;
                    return null;
                  })}
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronRightIcon size={17} /></button>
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
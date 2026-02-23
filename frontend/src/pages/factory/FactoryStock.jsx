import { useState, useEffect } from 'react';
import {
  Package, Search, AlertTriangle, CheckCircle, XCircle,
  Box, FileSpreadsheet, FlaskConical, PackagePlus, X, RefreshCw
} from 'lucide-react';
import { inventoryService, rawMaterialService } from '../../services/api';
import { logger } from '../../utils/logger';
import * as XLSX from 'xlsx';

// ─── HELPERS ────────────────────────────────────────────────────────────────
const getProductStatus = (product) => {
  const stock = product.stock ?? product.current_stock ?? 0;
  if (stock === 0)                return { status: 'out', bg: 'bg-red-50',     text: 'text-red-700',     label: 'Sin Stock',  icon: XCircle      };
  if (stock <= product.min_stock) return { status: 'low', bg: 'bg-amber-50',   text: 'text-amber-700',   label: 'Stock Bajo', icon: AlertTriangle };
  return                                 { status: 'ok',  bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Disponible', icon: CheckCircle   };
};

const getRawStatus = (rm) => {
  const s = parseFloat(rm.stock), m = parseFloat(rm.min_stock);
  if (s <= 0) return { bg: 'bg-red-50',     text: 'text-red-700',     label: 'Sin stock',  dot: 'bg-red-400'     };
  if (s <= m) return { bg: 'bg-amber-50',   text: 'text-amber-700',   label: 'Stock bajo', dot: 'bg-amber-400'   };
  return             { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'OK',         dot: 'bg-emerald-400' };
};

const CAT_LABELS = {
  PIEDRA: '🪨 Piedra', BOLSA: '🛍️ Bolsa', AROMA: '🌸 Aroma', CARBON: '⚫ Carbón', OTRO: '📦 Otro'
};

const KG_POR_BOLSON = 1500;

// ─── MODAL CARGA DE INSUMO ──────────────────────────────────────────────────
const AddStockModal = ({ item, onClose, onSuccess }) => {
  const [quantity, setQuantity] = useState('');
  const [reason, setReason]     = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const esPiedra  = item.category === 'PIEDRA';
  const esInterno = item.category === 'AROMA' || item.category === 'CARBON';
  const cantidadReal = esPiedra ? (parseFloat(quantity) || 0) * KG_POR_BOLSON : (parseFloat(quantity) || 0);
  const stockActual  = parseFloat(item.stock);
  const nuevoStock   = Math.round((stockActual + cantidadReal) * 100) / 100;
  const unit         = item.unit === 'KG' ? 'kg' : 'u.';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cantidadReal <= 0) return;
    setLoading(true);
    try {
      const motivo = esPiedra
        ? `Entrada ${quantity} bolsón${parseFloat(quantity) !== 1 ? 'es' : ''} (${cantidadReal.toLocaleString('es-AR')} kg) — ${reason || 'Compra proveedor'}`
        : reason || 'Carga de insumo';
      await rawMaterialService.addStock(item.id, cantidadReal, motivo);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Error al cargar stock');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>

        {/* Header */}
        <div className={`px-5 py-4 text-white flex justify-between items-start bg-gradient-to-r ${
          esPiedra ? 'from-stone-500 to-stone-700' : esInterno ? 'from-violet-500 to-violet-700' : 'from-emerald-500 to-teal-600'
        }`}>
          <div>
            <h2 className="text-base font-bold">Cargar Insumo</h2>
            <p className="text-white/80 text-sm">{item.name}</p>
            {esPiedra  && <p className="text-white/60 text-xs mt-0.5">1 bolsón = {KG_POR_BOLSON.toLocaleString('es-AR')} kg</p>}
            {esInterno && <p className="text-white/60 text-xs mt-0.5">control interno</p>}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">{error}</div>}

          {/* Stock actual */}
          <div className="p-4 bg-gray-50 rounded-xl flex justify-between">
            <div>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Stock actual</p>
              <p className="text-xl font-bold text-gray-900">{stockActual.toLocaleString('es-AR')} {unit}</p>
              {esPiedra && <p className="text-xs text-stone-500 font-medium">≈ {(stockActual / KG_POR_BOLSON).toFixed(2)} bolsones</p>}
            </div>
            <div className="text-right">
              <p className="text-[10px] text-gray-400 uppercase font-bold">Mínimo</p>
              <p className="text-lg font-bold text-gray-400">{parseFloat(item.min_stock).toLocaleString('es-AR')} {unit}</p>
              {esPiedra && <p className="text-[10px] text-gray-400">≈ {(parseFloat(item.min_stock) / KG_POR_BOLSON).toFixed(1)} bolsones</p>}
            </div>
          </div>

          {/* Cantidad */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">
              {esPiedra ? 'Bolsones a ingresar *' : 'Unidades a ingresar *'}
            </label>
            <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)}
              min="1" step="1" required
              placeholder={esPiedra ? 'Ej: 6 bolsones' : esInterno ? 'Ej: 50' : 'Ej: 100'}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 text-lg font-semibold" />
            {esPiedra && quantity && (
              <p className="text-xs text-stone-600 mt-1 font-medium">
                = {cantidadReal.toLocaleString('es-AR')} kg que se suman al stock
              </p>
            )}
          </div>

          {/* Motivo */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Motivo</label>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)}
              placeholder={esPiedra ? 'Ej: Compra proveedor Mendoza' : 'Ej: Compra, ajuste...'}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm" />
          </div>

          {/* Preview */}
          {quantity && (
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
              <p className="text-xs text-emerald-600 font-bold uppercase">Nuevo stock</p>
              <p className="text-2xl font-bold text-emerald-700">{nuevoStock.toLocaleString('es-AR')} {unit}</p>
              {esPiedra && <p className="text-xs text-emerald-600">≈ {(nuevoStock / KG_POR_BOLSON).toFixed(2)} bolsones totales</p>}
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm">Cancelar</button>
            <button type="submit" disabled={loading || !quantity}
              className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold text-sm disabled:opacity-50 shadow-lg">
              {loading
                ? <span className="flex items-center justify-center gap-2"><RefreshCw size={14} className="animate-spin" />Cargando...</span>
                : esPiedra ? `Cargar ${quantity || 0} bolsón${parseFloat(quantity || 0) !== 1 ? 'es' : ''}` : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── COMPONENTE PRINCIPAL ────────────────────────────────────────────────────
const FactoryStock = () => {
  const [tab, setTab]               = useState('products');
  const [products, setProducts]     = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [loading, setLoading]       = useState(true);

  const [searchP, setSearchP]           = useState('');
  const [filterStatusP, setFilterStatusP] = useState('all');
  const [filterLine, setFilterLine]     = useState('all');

  const [searchR, setSearchR]           = useState('');
  const [filterCat, setFilterCat]       = useState('all');
  const [filterStatusR, setFilterStatusR] = useState('all');

  const [addStockFor, setAddStockFor]   = useState(null);
  const [toast, setToast]               = useState(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, rRes] = await Promise.all([
        inventoryService.getProducts({ page: 1, limit: 1000 }),
        rawMaterialService.getAll()
      ]);
      setProducts(pRes.products || []);
      setRawMaterials(rRes.data || []);
    } catch (err) {
      logger.error('Error loading stock data:', err);
      showToast('Error al cargar datos', 'error');
    } finally { setLoading(false); }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const filteredProducts = products
    .filter(p => {
      const stock  = p.stock ?? p.current_stock ?? 0;
      const status = getProductStatus(p).status;
      return (
        (p.name.toLowerCase().includes(searchP.toLowerCase()) || p.sku.toLowerCase().includes(searchP.toLowerCase())) &&
        (filterStatusP === 'all' || status === filterStatusP) &&
        (filterLine    === 'all' || p.product_line === filterLine)
      );
    })
    .sort((a, b) => ({ out: 0, low: 1, ok: 2 }[getProductStatus(a).status] - { out: 0, low: 1, ok: 2 }[getProductStatus(b).status]));

  const filteredRaw = rawMaterials
    .filter(rm => {
      const st = getRawStatus(rm);
      return (
        (rm.name.toLowerCase().includes(searchR.toLowerCase()) || rm.sku.toLowerCase().includes(searchR.toLowerCase())) &&
        (filterCat     === 'all' || rm.category === filterCat) &&
        (filterStatusR === 'all' ||
         (filterStatusR === 'out' && st.label === 'Sin stock') ||
         (filterStatusR === 'low' && st.label === 'Stock bajo'))
      );
    })
    .sort((a, b) => ({ 'Sin stock': 0, 'Stock bajo': 1, 'OK': 2 }[getRawStatus(a).label] - { 'Sin stock': 0, 'Stock bajo': 1, 'OK': 2 }[getRawStatus(b).label]));

  const statsP = {
    total:     products.length,
    out:       products.filter(p => (p.stock ?? p.current_stock ?? 0) === 0).length,
    low:       products.filter(p => { const s = p.stock ?? p.current_stock ?? 0; return s > 0 && s <= p.min_stock; }).length,
    available: products.filter(p => (p.stock ?? p.current_stock ?? 0) > p.min_stock).length,
  };

  const statsR = {
    total: rawMaterials.length,
    out:   rawMaterials.filter(r => parseFloat(r.stock) <= 0).length,
    low:   rawMaterials.filter(r => parseFloat(r.stock) > 0 && parseFloat(r.stock) <= parseFloat(r.min_stock)).length,
    ok:    rawMaterials.filter(r => parseFloat(r.stock) > parseFloat(r.min_stock)).length,
  };

  const handleExport = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      filteredProducts.map(p => ({
        SKU: p.sku, Producto: p.name, Línea: p.product_line || '-',
        Stock: p.stock ?? p.current_stock ?? 0, Mínimo: p.min_stock,
        Estado: getProductStatus(p).label
      }))
    ), 'Productos');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      filteredRaw.map(r => ({
        SKU: r.sku, Insumo: r.name, Categoría: r.category, Unidad: r.unit,
        Stock: parseFloat(r.stock), Mínimo: parseFloat(r.min_stock),
        Estado: getRawStatus(r).label
      }))
    ), 'Insumos');
    XLSX.writeFile(wb, `Stock_Factory_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-5 px-4 sm:px-0">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium ${
          toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          <span className="flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg"><X size={16} /></button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-violet-600 rounded-2xl shadow-xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-1">Stock de Fábrica 📦</h1>
            <p className="text-blue-100 text-sm">
              {statsP.out + statsR.out} ítems sin stock • {statsP.low + statsR.low} con stock bajo
            </p>
          </div>
          <button onClick={handleExport}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl font-medium text-sm transition-colors">
            <FileSpreadsheet size={18} />Exportar Excel
          </button>
        </div>
      </div>

      {/* Tabs — full width mobile */}
      <div className="flex gap-2 bg-white rounded-xl shadow-sm border border-gray-100 p-1.5">
        <button onClick={() => setTab('products')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all ${
            tab === 'products' ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'
          }`}>
          <Package size={16} />
          <span className="hidden xs:inline">Producto terminado</span>
          <span className="xs:hidden">Productos</span>
          {(statsP.out + statsP.low) > 0 && (
            <span className="px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">{statsP.out + statsP.low}</span>
          )}
        </button>
        <button onClick={() => setTab('raw')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-all ${
            tab === 'raw' ? 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'
          }`}>
          <FlaskConical size={16} />Insumos
          {(statsR.out + statsR.low) > 0 && (
            <span className="px-1.5 py-0.5 bg-red-500 text-white text-[10px] rounded-full">{statsR.out + statsR.low}</span>
          )}
        </button>
      </div>

      {/* ── TAB PRODUCTOS ── */}
      {tab === 'products' && (
        <>
          {/* Stats — 2 cols mobile, 4 desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total',      value: statsP.total,     border: 'border-blue-100',    text: 'text-gray-900',    icon: <Box className="text-blue-400" size={28} /> },
              { label: 'Sin Stock',  value: statsP.out,       border: 'border-red-100',     text: 'text-red-700',     icon: <XCircle className="text-red-400" size={28} /> },
              { label: 'Stock Bajo', value: statsP.low,       border: 'border-amber-100',   text: 'text-amber-700',   icon: <AlertTriangle className="text-amber-400" size={28} /> },
              { label: 'Disponible', value: statsP.available, border: 'border-emerald-100', text: 'text-emerald-700', icon: <CheckCircle className="text-emerald-400" size={28} /> },
            ].map(s => (
              <div key={s.label} className={`bg-white rounded-xl p-4 shadow-sm border-2 ${s.border} flex justify-between items-center`}>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-bold">{s.label}</p>
                  <p className={`text-2xl sm:text-3xl font-bold ${s.text}`}>{s.value}</p>
                </div>
                {s.icon}
              </div>
            ))}
          </div>

          {/* Filtros */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input value={searchP} onChange={e => setSearchP(e.target.value)} placeholder="Buscar..."
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-sm" />
              </div>
              <select value={filterStatusP} onChange={e => setFilterStatusP(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-400 bg-white">
                <option value="all">Todos los estados</option>
                <option value="out">❌ Sin Stock</option>
                <option value="low">⚠️ Stock Bajo</option>
              </select>
              <select value={filterLine} onChange={e => setFilterLine(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-400 bg-white">
                <option value="all">Todas las líneas</option>
                {['Classic','Power','Super Power','Premium','Aromas'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl p-16 text-center border border-gray-100">
              <div className="relative w-12 h-12 mx-auto mb-4">
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
              </div>
              <p className="text-gray-400 text-sm">Cargando...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px]">
                  <thead className="bg-gradient-to-r from-blue-50 to-violet-50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Producto</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">SKU</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase hidden sm:table-cell">Línea</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Stock</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase hidden sm:table-cell">Mín.</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredProducts.map(product => {
                      const st = getProductStatus(product);
                      const StIcon = st.icon;
                      const stock  = product.stock ?? product.current_stock ?? 0;
                      return (
                        <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-gray-900 text-sm leading-tight">{product.name}</p>
                            {product.aroma && <p className="text-[10px] text-violet-500">🌸 {product.aroma}</p>}
                          </td>
                          <td className="px-5 py-3.5"><span className="font-mono text-xs text-gray-500">{product.sku}</span></td>
                          <td className="px-5 py-3.5 hidden sm:table-cell">
                            {product.product_line && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">{product.product_line}</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`text-xl font-bold ${stock === 0 ? 'text-red-600' : stock <= product.min_stock ? 'text-amber-600' : 'text-emerald-600'}`}>{stock}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center hidden sm:table-cell">
                            <span className="text-sm font-semibold text-gray-400">{product.min_stock}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${st.bg} ${st.text}`}>
                              <StIcon size={11} />{st.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── TAB INSUMOS ── */}
      {tab === 'raw' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total',      value: statsR.total, border: 'border-teal-100',    text: 'text-gray-900'    },
              { label: 'Sin stock',  value: statsR.out,   border: 'border-red-100',     text: 'text-red-700'     },
              { label: 'Stock bajo', value: statsR.low,   border: 'border-amber-100',   text: 'text-amber-700'   },
              { label: 'Normales',   value: statsR.ok,    border: 'border-emerald-100', text: 'text-emerald-700' },
            ].map(s => (
              <div key={s.label} className={`bg-white rounded-xl p-4 shadow-sm border-2 ${s.border}`}>
                <p className="text-[10px] text-gray-400 uppercase font-bold">{s.label}</p>
                <p className={`text-2xl sm:text-3xl font-bold ${s.text}`}>{s.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input value={searchR} onChange={e => setSearchR(e.target.value)} placeholder="Buscar insumo..."
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-teal-400 text-sm" />
              </div>
              <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-teal-400 bg-white">
                <option value="all">Todas las categorías</option>
                <option value="PIEDRA">🪨 Piedra</option>
                <option value="BOLSA">🛍️ Bolsas</option>
                <option value="AROMA">🌸 Aromas</option>
                <option value="CARBON">⚫ Carbón</option>
              </select>
              <select value={filterStatusR} onChange={e => setFilterStatusR(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:border-teal-400 bg-white">
                <option value="all">Todos los estados</option>
                <option value="out">❌ Sin stock</option>
                <option value="low">⚠️ Stock bajo</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl p-16 text-center border border-gray-100">
              <div className="relative w-12 h-12 mx-auto mb-4">
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
              </div>
              <p className="text-gray-400 text-sm">Cargando...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px]">
                  <thead className="bg-gradient-to-r from-teal-50 to-emerald-50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Insumo</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase hidden sm:table-cell">Categoría</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Stock</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase hidden sm:table-cell">Mín.</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredRaw.map(rm => {
                      const st     = getRawStatus(rm);
                      const unit   = rm.unit === 'KG' ? 'kg' : 'u.';
                      const isOper = rm.category === 'PIEDRA' || rm.category === 'BOLSA';
                      return (
                        <tr key={rm.id} className={`hover:bg-gray-50 transition-colors ${!isOper ? 'opacity-70' : ''}`}>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-gray-900 text-sm">{rm.name}</p>
                            <p className="text-[10px] text-gray-400 font-mono">{rm.sku}</p>
                            {!isOper && <span className="text-[10px] text-gray-400 italic">control interno</span>}
                          </td>
                          <td className="px-5 py-3.5 hidden sm:table-cell">
                            <span className="text-xs font-bold text-gray-600">{CAT_LABELS[rm.category] || rm.category}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`text-xl font-bold ${parseFloat(rm.stock) <= 0 ? 'text-red-600' : parseFloat(rm.stock) <= parseFloat(rm.min_stock) ? 'text-amber-600' : 'text-emerald-600'}`}>
                              {parseFloat(rm.stock).toLocaleString('es-AR')}
                            </span>
                            <span className="text-[10px] text-gray-400 ml-1">{unit}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center hidden sm:table-cell">
                            <span className="text-xs font-semibold text-gray-400">{parseFloat(rm.min_stock).toLocaleString('es-AR')} {unit}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${st.bg} ${st.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${st.dot}`} />{st.label}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <button onClick={() => setAddStockFor(rm)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg text-xs font-bold transition-colors active:scale-95">
                              <PackagePlus size={13} />Cargar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {addStockFor && (
        <AddStockModal
          item={addStockFor}
          onClose={() => setAddStockFor(null)}
          onSuccess={() => { setAddStockFor(null); showToast('Stock cargado correctamente', 'success'); loadAll(); }}
        />
      )}
    </div>
  );
};

export default FactoryStock;
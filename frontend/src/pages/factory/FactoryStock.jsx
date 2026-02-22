import { useState, useEffect } from 'react';
import {
  Package, Search, AlertTriangle, CheckCircle, XCircle,
  Box, FileSpreadsheet, FlaskConical, PackagePlus, Weight, X, RefreshCw
} from 'lucide-react';
import { inventoryService, rawMaterialService } from '../../services/api';
import * as XLSX from 'xlsx';

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const getProductStatus = (product) => {
  const stock = product.stock ?? product.current_stock ?? 0;
  if (stock === 0)              return { status: 'out', bg: 'bg-red-50',    text: 'text-red-700',    label: 'Sin Stock',   icon: XCircle };
  if (stock <= product.min_stock) return { status: 'low', bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Stock Bajo',  icon: AlertTriangle };
  return                               { status: 'ok',  bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Disponible',  icon: CheckCircle };
};

const getRawStatus = (rm) => {
  const stock = parseFloat(rm.stock);
  const min   = parseFloat(rm.min_stock);
  if (stock <= 0)   return { bg: 'bg-red-50',    text: 'text-red-700',    label: 'Sin stock',  dot: 'bg-red-500' };
  if (stock <= min) return { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'Stock bajo', dot: 'bg-amber-500' };
  return              { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'OK',         dot: 'bg-emerald-500' };
};

const CAT_LABELS = {
  PIEDRA: '🪨 Piedra', BOLSA: '🛍️ Bolsa', AROMA: '🌸 Aroma', CARBON: '⚫ Carbón', OTRO: '📦 Otro'
};

const KG_POR_BOLSON = 1500;

// ─── MODAL CARGA DE INSUMO ────────────────────────────────────────────────────
const AddStockModal = ({ item, onClose, onSuccess }) => {
  const [quantity, setQuantity] = useState('');
  const [reason, setReason]     = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const esPiedra  = item.category === 'PIEDRA';
  const esInterno = item.category === 'AROMA' || item.category === 'CARBON';

  const cantidadReal = esPiedra
    ? (parseFloat(quantity) || 0) * KG_POR_BOLSON
    : (parseFloat(quantity) || 0);

  const stockActual = parseFloat(item.stock);
  const nuevoStock  = Math.round((stockActual + cantidadReal) * 100) / 100;
  const unit        = item.unit === 'KG' ? 'kg' : 'u.';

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
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
           onClick={e => e.stopPropagation()}>
        <div className={`p-5 text-white flex justify-between items-start bg-gradient-to-r ${
          esPiedra ? 'from-stone-500 to-stone-700'
          : esInterno ? 'from-purple-500 to-purple-700'
          : 'from-emerald-500 to-teal-600'
        }`}>
          <div>
            <h2 className="text-lg font-bold">Cargar Insumo</h2>
            <p className="text-white/80 text-sm">{item.name}</p>
            {esPiedra  && <p className="text-white/60 text-xs mt-0.5">1 bolsón = {KG_POR_BOLSON.toLocaleString('es-AR')} kg</p>}
            {esInterno && <p className="text-white/60 text-xs mt-0.5">control interno • stock visual</p>}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}

          {/* Stock actual */}
          <div className="p-4 bg-gray-50 rounded-xl flex justify-between">
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Stock actual</p>
              <p className="text-xl font-bold text-gray-800">{stockActual.toLocaleString('es-AR')} {unit}</p>
              {esPiedra && (
                <p className="text-sm text-stone-600 font-medium">≈ {(stockActual / KG_POR_BOLSON).toFixed(2)} bolsones</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase font-semibold">Mínimo</p>
              <p className="text-lg font-bold text-gray-400">{parseFloat(item.min_stock).toLocaleString('es-AR')} {unit}</p>
              {esPiedra && (
                <p className="text-xs text-gray-400">≈ {(parseFloat(item.min_stock) / KG_POR_BOLSON).toFixed(1)} bolsones</p>
              )}
            </div>
          </div>

          {/* Input */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              {esPiedra ? 'Bolsones a ingresar *' : 'Unidades a ingresar *'}
            </label>
            <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)}
              min="1" step="1" required
              placeholder={esPiedra ? 'Ej: 6 bolsones' : esInterno ? 'Ej: 50 (al ojo)' : 'Ej: 100'}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-lg font-semibold" />
            {esPiedra && quantity && (
              <p className="text-sm text-stone-600 mt-1 font-medium">
                = {cantidadReal.toLocaleString('es-AR')} kg que se suman al stock
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Motivo</label>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)}
              placeholder={esPiedra ? 'Ej: Compra proveedor Mendoza' : 'Ej: Compra, ajuste...'}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>

          {/* Preview */}
          {quantity && (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
              <p className="text-xs text-emerald-600 font-semibold">Nuevo stock</p>
              <p className="text-2xl font-bold text-emerald-700">{nuevoStock.toLocaleString('es-AR')} {unit}</p>
              {esPiedra && (
                <p className="text-sm text-emerald-600">≈ {(nuevoStock / KG_POR_BOLSON).toFixed(2)} bolsones totales</p>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold">Cancelar</button>
            <button type="submit" disabled={loading || !quantity}
              className="flex-1 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold disabled:opacity-50 shadow-lg">
              {loading
                ? <span className="flex items-center justify-center gap-2"><RefreshCw size={14} className="animate-spin"/>Cargando...</span>
                : esPiedra ? `Cargar ${quantity || 0} bolsón${parseFloat(quantity||0)!==1?'es':''}` : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
const FactoryStock = () => {
  const [tab, setTab]               = useState('products'); // 'products' | 'raw'
  const [products, setProducts]     = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [loading, setLoading]       = useState(true);

  // filtros productos
  const [searchP, setSearchP]         = useState('');
  const [filterStatusP, setFilterStatusP] = useState('all');
  const [filterLine, setFilterLine]   = useState('all');

  // filtros insumos
  const [searchR, setSearchR]         = useState('');
  const [filterCat, setFilterCat]     = useState('all');
  const [filterStatusR, setFilterStatusR] = useState('all');

  const [addStockFor, setAddStockFor] = useState(null);
  const [toast, setToast]             = useState(null);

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
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Productos filtrados
  const filteredProducts = products
    .filter(p => {
      const stock  = p.stock ?? p.current_stock ?? 0;
      const status = getProductStatus(p).status;
      return (p.name.toLowerCase().includes(searchP.toLowerCase()) || p.sku.toLowerCase().includes(searchP.toLowerCase())) &&
             (filterStatusP === 'all' || status === filterStatusP) &&
             (filterLine    === 'all' || p.product_line === filterLine);
    })
    .sort((a, b) => {
      const ord = { out: 0, low: 1, ok: 2 };
      return ord[getProductStatus(a).status] - ord[getProductStatus(b).status];
    });

  // Insumos filtrados
  const filteredRaw = rawMaterials
    .filter(rm => {
      const status = getRawStatus(rm);
      return (rm.name.toLowerCase().includes(searchR.toLowerCase()) || rm.sku.toLowerCase().includes(searchR.toLowerCase())) &&
             (filterCat     === 'all' || rm.category === filterCat) &&
             (filterStatusR === 'all' ||
              (filterStatusR === 'out'  && status.label === 'Sin stock') ||
              (filterStatusR === 'low'  && status.label === 'Stock bajo'));
    })
    .sort((a, b) => {
      const ord = { 'Sin stock': 0, 'Stock bajo': 1, 'OK': 2 };
      return ord[getRawStatus(a).label] - ord[getRawStatus(b).label];
    });

  // Stats productos
  const statsP = {
    total:      products.length,
    out:        products.filter(p => (p.stock ?? p.current_stock ?? 0) === 0).length,
    low:        products.filter(p => { const s = p.stock ?? p.current_stock ?? 0; return s > 0 && s <= p.min_stock; }).length,
    available:  products.filter(p => (p.stock ?? p.current_stock ?? 0) > p.min_stock).length,
  };

  // Stats insumos
  const statsR = {
    total:     rawMaterials.length,
    out:       rawMaterials.filter(r => parseFloat(r.stock) <= 0).length,
    low:       rawMaterials.filter(r => parseFloat(r.stock) > 0 && parseFloat(r.stock) <= parseFloat(r.min_stock)).length,
    ok:        rawMaterials.filter(r => parseFloat(r.stock) > parseFloat(r.min_stock)).length,
  };

  const handleExport = () => {
    const wb = XLSX.utils.book_new();
    // Hoja productos
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      filteredProducts.map(p => ({
        SKU: p.sku, Producto: p.name, Línea: p.product_line || '-',
        Stock: p.stock ?? p.current_stock ?? 0, Mínimo: p.min_stock,
        Estado: getProductStatus(p).label
      }))
    ), 'Productos');
    // Hoja insumos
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
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl text-white ${
          toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>
          {toast.type === 'success' ? <CheckCircle size={18}/> : <AlertTriangle size={18}/>}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)}><X size={16}/></button>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Stock de Fábrica 📦</h1>
            <p className="text-blue-100">
              {statsP.out + statsR.out} ítems sin stock •{' '}
              {statsP.low + statsR.low} con stock bajo
            </p>
          </div>
          <button onClick={handleExport}
            className="hidden md:flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/30 rounded-xl font-medium transition-colors">
            <FileSpreadsheet size={18}/>
            Exportar Excel
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white rounded-xl shadow-md p-2 w-fit">
        <button onClick={() => setTab('products')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold transition-all ${
            tab === 'products'
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg'
              : 'text-gray-600 hover:bg-gray-100'
          }`}>
          <Package size={18}/> Producto terminado
          {(statsP.out + statsP.low) > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
              {statsP.out + statsP.low}
            </span>
          )}
        </button>
        <button onClick={() => setTab('raw')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold transition-all ${
            tab === 'raw'
              ? 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-lg'
              : 'text-gray-600 hover:bg-gray-100'
          }`}>
          <FlaskConical size={18}/> Insumos
          {(statsR.out + statsR.low) > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
              {statsR.out + statsR.low}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB PRODUCTOS ── */}
      {tab === 'products' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total',      value: statsP.total,     border: 'border-blue-100',    text: 'text-gray-900',    icon: <Box className="text-blue-500" size={32}/> },
              { label: 'Sin Stock',  value: statsP.out,       border: 'border-red-100',     text: 'text-red-700',     icon: <XCircle className="text-red-500" size={32}/> },
              { label: 'Stock Bajo', value: statsP.low,       border: 'border-amber-100',   text: 'text-amber-700',   icon: <AlertTriangle className="text-amber-500" size={32}/> },
              { label: 'Disponible', value: statsP.available, border: 'border-emerald-100', text: 'text-emerald-700', icon: <CheckCircle className="text-emerald-500" size={32}/> },
            ].map(s => (
              <div key={s.label} className={`bg-white rounded-xl p-5 shadow-md border-2 ${s.border} flex justify-between items-center`}>
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">{s.label}</p>
                  <p className={`text-3xl font-bold ${s.text}`}>{s.value}</p>
                </div>
                {s.icon}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-md p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative md:col-span-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                <input value={searchP} onChange={e => setSearchP(e.target.value)} placeholder="Buscar..."
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <select value={filterStatusP} onChange={e => setFilterStatusP(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium">
                <option value="all">Todos los estados</option>
                <option value="out">❌ Sin Stock</option>
                <option value="low">⚠️ Stock Bajo</option>
              </select>
              <select value={filterLine} onChange={e => setFilterLine(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium">
                <option value="all">Todas las líneas</option>
                <option value="Classic">Classic</option>
                <option value="Power">Power</option>
                <option value="Super Power">Super Power</option>
                <option value="Premium">Premium</option>
                <option value="Aromas">Aromas</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl p-16 text-center">
              <div className="animate-spin h-12 w-12 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto mb-4"/>
              <p className="text-gray-500">Cargando...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-blue-50 to-purple-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Producto</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">SKU</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Línea</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Stock</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Mínimo</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredProducts.map(product => {
                    const st = getProductStatus(product);
                    const StIcon = st.icon;
                    const stock = product.stock ?? product.current_stock ?? 0;
                    return (
                      <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900 text-sm">{product.name}</p>
                          {product.aroma && <p className="text-xs text-purple-500">🌸 {product.aroma}</p>}
                        </td>
                        <td className="px-5 py-4"><span className="font-mono text-sm text-gray-500">{product.sku}</span></td>
                        <td className="px-5 py-4">
                          {product.product_line && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700">{product.product_line}</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`text-xl font-bold ${stock === 0 ? 'text-red-600' : stock <= product.min_stock ? 'text-amber-600' : 'text-emerald-600'}`}>{stock}</span>
                        </td>
                        <td className="px-5 py-4 text-center"><span className="text-sm font-semibold text-gray-500">{product.min_stock}</span></td>
                        <td className="px-5 py-4 text-center">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${st.bg} ${st.text}`}>
                            <StIcon size={12}/>{st.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ── TAB INSUMOS ── */}
      {tab === 'raw' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total insumos', value: statsR.total, border: 'border-teal-100',    text: 'text-gray-900' },
              { label: 'Sin stock',     value: statsR.out,   border: 'border-red-100',     text: 'text-red-700' },
              { label: 'Stock bajo',    value: statsR.low,   border: 'border-amber-100',   text: 'text-amber-700' },
              { label: 'Normales',      value: statsR.ok,    border: 'border-emerald-100', text: 'text-emerald-700' },
            ].map(s => (
              <div key={s.label} className={`bg-white rounded-xl p-5 shadow-md border-2 ${s.border}`}>
                <p className="text-xs text-gray-500 font-semibold uppercase">{s.label}</p>
                <p className={`text-3xl font-bold ${s.text}`}>{s.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-md p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                <input value={searchR} onChange={e => setSearchR(e.target.value)} placeholder="Buscar insumo..."
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"/>
              </div>
              <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium">
                <option value="all">Todas las categorías</option>
                <option value="PIEDRA">🪨 Piedra</option>
                <option value="BOLSA">🛍️ Bolsas</option>
                <option value="AROMA">🌸 Aromas</option>
                <option value="CARBON">⚫ Carbón</option>
              </select>
              <select value={filterStatusR} onChange={e => setFilterStatusR(e.target.value)}
                className="px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium">
                <option value="all">Todos los estados</option>
                <option value="out">❌ Sin stock</option>
                <option value="low">⚠️ Stock bajo</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-xl p-16 text-center">
              <div className="animate-spin h-12 w-12 border-4 border-teal-200 border-t-teal-600 rounded-full mx-auto mb-4"/>
              <p className="text-gray-500">Cargando...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-teal-50 to-emerald-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Insumo</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Categoría</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Stock</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Mínimo</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRaw.map(rm => {
                    const st   = getRawStatus(rm);
                    const unit = rm.unit === 'KG' ? 'kg' : 'u.';
                    const isOper = rm.category === 'PIEDRA' || rm.category === 'BOLSA';
                    return (
                      <tr key={rm.id} className={`hover:bg-gray-50 transition-colors ${!isOper ? 'opacity-75' : ''}`}>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900 text-sm">{rm.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{rm.sku}</p>
                          {!isOper && <span className="text-xs text-gray-400 italic">control interno</span>}
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs font-bold">{CAT_LABELS[rm.category] || rm.category}</span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`text-xl font-bold ${parseFloat(rm.stock) <= 0 ? 'text-red-600' : parseFloat(rm.stock) <= parseFloat(rm.min_stock) ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {parseFloat(rm.stock).toLocaleString('es-AR')}
                          </span>
                          <span className="text-xs text-gray-400 ml-1">{unit}</span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="text-sm font-semibold text-gray-500">{parseFloat(rm.min_stock).toLocaleString('es-AR')} {unit}</span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${st.bg} ${st.text}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}/>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button onClick={() => setAddStockFor(rm)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg transition-colors text-sm font-semibold">
                            <PackagePlus size={14}/> Cargar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {addStockFor && (
        <AddStockModal
          item={addStockFor}
          onClose={() => setAddStockFor(null)}
          onSuccess={() => { setAddStockFor(null); showToast(`Stock cargado correctamente`, 'success'); loadAll(); }}
        />
      )}
    </div>
  );
};

export default FactoryStock;
import { useState, useEffect } from 'react';
import {
  FlaskConical, Plus, Search, AlertTriangle, CheckCircle,
  TrendingDown, PackagePlus, X, ChevronDown, ChevronRight,
  Layers, Weight, Box, RefreshCw
} from 'lucide-react';
import { rawMaterialService } from '../../services/api';
import { logger } from '../../utils/logger';

const CATEGORY_STYLES = {
  PIEDRA: { bg: 'bg-stone-100',  text: 'text-stone-700',  label: '🪨 Piedra' },
  BOLSA:  { bg: 'bg-blue-100',   text: 'text-blue-700',   label: '🛍️ Bolsa' },
  AROMA:  { bg: 'bg-purple-100', text: 'text-purple-700', label: '🌸 Aroma' },
  CARBON: { bg: 'bg-gray-200',   text: 'text-gray-800',   label: '⚫ Carbón' },
  OTRO:   { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '📦 Otro' },
};

const getStockStatus = (rm) => {
  const stock = parseFloat(rm.stock);
  const min   = parseFloat(rm.min_stock);
  if (stock <= 0)   return { label: 'Sin stock',  bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-500'    };
  if (stock <= min) return { label: 'Stock bajo', bg: 'bg-amber-50',  text: 'text-amber-700',  dot: 'bg-amber-500'  };
  return              { label: 'OK',             bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' };
};

const KG_POR_BOLSON = 1500;

// ─── MODAL CARGA DE STOCK ────────────────────────────────────────────────────
const AddStockModal = ({ item, onClose, onSuccess, showToast }) => {
  const [quantity, setQuantity] = useState('');
  const [reason, setReason]     = useState('');
  const [loading, setLoading]   = useState(false);

  const esPiedra  = item.category === 'PIEDRA';
  const esInterno = item.category === 'AROMA' || item.category === 'CARBON';

  const cantidadReal = esPiedra
    ? (parseFloat(quantity) || 0) * KG_POR_BOLSON
    : (parseFloat(quantity) || 0);

  const stockActualKg    = parseFloat(item.stock);
  const nuevoStock       = Math.round((stockActualKg + cantidadReal) * 100) / 100;
  const bolsonesActuales = esPiedra ? (stockActualKg / KG_POR_BOLSON).toFixed(2) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cantidadReal <= 0) return;
    setLoading(true);
    try {
      const motivoFinal = esPiedra
        ? `Entrada ${quantity} bolsón${parseFloat(quantity) !== 1 ? 'es' : ''} (${cantidadReal.toLocaleString('es-AR')} kg) — ${reason || 'Compra proveedor'}`
        : reason || 'Carga de insumo';
      await rawMaterialService.addStock(item.id, cantidadReal, motivoFinal);
      showToast(`${item.name} actualizado`, 'success');
      onSuccess();
    } catch (err) {
      logger.error('Error adding stock to raw material:', err);
      showToast(err.response?.data?.error?.message || 'Error al cargar stock', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[93vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
        <div className={`p-6 text-white flex justify-between items-start flex-shrink-0 bg-gradient-to-r ${
          esPiedra  ? 'from-stone-500 to-stone-700'
          : esInterno ? 'from-purple-500 to-purple-700'
          : 'from-emerald-500 to-teal-600'
        }`}>
          <div>
            <h2 className="text-xl font-bold">Cargar Insumo</h2>
            <p className="text-white/80 text-sm mt-1">{item.name}</p>
            {esPiedra  && <p className="text-white/60 text-xs mt-0.5">1 bolsón = {KG_POR_BOLSON.toLocaleString('es-AR')} kg</p>}
            {esInterno && <p className="text-white/60 text-xs mt-0.5">control interno • solo stock visual</p>}
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg"><X size={22} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Stock actual */}
          <div className="p-4 bg-gray-50 rounded-xl">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-gray-500 font-semibold uppercase">Stock actual</p>
                <p className="text-2xl font-bold text-gray-800">
                  {stockActualKg.toLocaleString('es-AR')} {item.unit === 'KG' ? 'kg' : 'u.'}
                </p>
                {esPiedra && <p className="text-sm text-stone-600 font-medium mt-0.5">≈ {bolsonesActuales} bolsones</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500 font-semibold uppercase">Mínimo</p>
                <p className="text-lg font-bold text-gray-400">
                  {parseFloat(item.min_stock).toLocaleString('es-AR')} {item.unit === 'KG' ? 'kg' : 'u.'}
                </p>
                {esPiedra && <p className="text-xs text-gray-400">≈ {(parseFloat(item.min_stock) / KG_POR_BOLSON).toFixed(1)} bolsones</p>}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              {esPiedra ? 'Bolsones a ingresar *' : 'Unidades a ingresar *'}
            </label>
            <input
              type="number"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              min="1" step="1" required
              placeholder={esPiedra ? 'Ej: 6 bolsones' : esInterno ? 'Ej: 50 unidades (al ojo)' : 'Ej: 100'}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-lg font-semibold"
            />
            {esPiedra && quantity && (
              <p className="text-sm text-stone-600 mt-1.5 font-medium">
                = {cantidadReal.toLocaleString('es-AR')} kg que se suman al stock
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo</label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={esPiedra ? 'Ej: Compra proveedor Mendoza' : 'Ej: Compra, ajuste...'}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {quantity && (
            <div className="p-4 bg-emerald-50 rounded-xl border-2 border-emerald-200">
              <p className="text-xs text-emerald-600 font-semibold mb-1 text-center">Nuevo stock</p>
              <p className="text-3xl font-bold text-emerald-700 text-center">
                {nuevoStock.toLocaleString('es-AR')} {item.unit === 'KG' ? 'kg' : 'u.'}
              </p>
              {esPiedra && (
                <p className="text-sm text-emerald-600 text-center mt-1">
                  ≈ {(nuevoStock / KG_POR_BOLSON).toFixed(2)} bolsones totales
                </p>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold">
              Cancelar
            </button>
            <button type="submit" disabled={loading || !quantity}
              className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold disabled:opacity-50 shadow-lg">
              {loading
                ? <span className="flex items-center justify-center gap-2"><RefreshCw size={16} className="animate-spin"/>Cargando...</span>
                : esPiedra
                  ? `Cargar ${quantity || 0} bolsón${parseFloat(quantity||0) !== 1 ? 'es' : ''}`
                  : 'Confirmar carga'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── MODAL CREAR INSUMO ───────────────────────────────────────────────────────
const CreateRawMaterialModal = ({ onClose, onSuccess, showToast }) => {
  const [form, setForm] = useState({
    sku: '', name: '', category: 'BOLSA', unit: 'UNIDAD', stock: 0, min_stock: 0, notes: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await rawMaterialService.create(form);
      showToast('Insumo creado exitosamente', 'success');
      onSuccess();
    } catch (err) {
      logger.error('Error creating raw material:', err);
      showToast(err.response?.data?.error?.message || 'Error al crear insumo', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[93vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white flex justify-between items-center flex-shrink-0">
          <h2 className="text-xl font-bold">Nuevo Insumo</h2>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg"><X size={22} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">SKU *</label>
              <input type="text" required value={form.sku}
                onChange={e => setForm({...form, sku: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="INS-BOLSA-NUEVO" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre *</label>
              <input type="text" required value={form.name}
                onChange={e => setForm({...form, name: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Bolsa Nueva Línea" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Categoría *</label>
              <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                <option value="PIEDRA">Piedra</option>
                <option value="BOLSA">Bolsa</option>
                <option value="AROMA">Aroma</option>
                <option value="CARBON">Carbón</option>
                <option value="OTRO">Otro</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Unidad *</label>
              <select value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                <option value="UNIDAD">Unidad</option>
                <option value="KG">Kilogramos (KG)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Stock inicial</label>
              <input type="number" min="0" step="0.01" value={form.stock}
                onChange={e => setForm({...form, stock: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Stock mínimo</label>
              <input type="number" min="0" step="0.01" value={form.min_stock}
                onChange={e => setForm({...form, min_stock: e.target.value})}
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Notas</label>
              <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
                rows={2} placeholder="Descripción del insumo..."
                className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold">Cancelar</button>
            <button type="submit" disabled={loading}
              className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold disabled:opacity-50 shadow-lg">
              {loading ? 'Creando...' : 'Crear insumo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
const RawMaterials = ({ userRole = 'ADMIN' }) => {
  const [items, setItems]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchTerm, setSearchTerm]     = useState('');
  const [filterCat, setFilterCat]       = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [toast, setToast]               = useState(null);
  const [expanded, setExpanded]         = useState(null);
  const [addStockFor, setAddStockFor]   = useState(null);
  const [showCreate, setShowCreate]     = useState(false);
  const [stats, setStats]               = useState(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        rawMaterialService.getAll(),
        rawMaterialService.getStats()
      ]);
      setItems(listRes.data || []);
      setStats(statsRes.data || null);
    } catch (err) {
      logger.error('Error loading raw materials:', err);
      showToast('Error al cargar insumos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const filtered = items.filter(rm => {
    const matchSearch  = rm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rm.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat     = filterCat === 'all' || rm.category === filterCat;
    const status       = getStockStatus(rm);
    const matchStatus  = filterStatus === 'all' ||
                         (filterStatus === 'low' && status.label === 'Stock bajo') ||
                         (filterStatus === 'out' && status.label === 'Sin stock');
    return matchSearch && matchCat && matchStatus;
  }).sort((a, b) => {
    const order = { 'Sin stock': 0, 'Stock bajo': 1, 'OK': 2 };
    return order[getStockStatus(a).label] - order[getStockStatus(b).label];
  });

  const isAdmin = userRole === 'ADMIN';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50 to-slate-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl text-white ${
          toast.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
          <span className="font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 p-1 hover:bg-white/20 rounded-lg"><X size={16} /></button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl shadow-lg">
              <FlaskConical className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Insumos</h1>
              <p className="text-gray-500 text-sm">{filtered.length} insumos • stock de materia prima</p>
            </div>
          </div>
          {isAdmin && (
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white rounded-xl font-medium shadow-lg transition-all">
              <Plus size={18} />Nuevo insumo
            </button>
          )}
        </div>

        {/* Stats cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total',      value: stats.total,      color: 'text-gray-800',    bg: 'bg-white',      border: 'border-gray-200'   },
              { label: 'Sin stock',  value: stats.sin_stock,  color: 'text-red-700',     bg: 'bg-red-50',     border: 'border-red-200'    },
              { label: 'Stock bajo', value: stats.stock_bajo, color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200'  },
              { label: 'Normales',   value: stats.ok,         color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
            ].map(s => (
              <div key={s.label} className={`${s.bg} border-2 ${s.border} rounded-xl p-4 sm:p-5 shadow-sm`}>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">{s.label}</p>
                <p className={`text-3xl font-bold ${s.color}`}>{s.value ?? 0}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-md p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o SKU..."
                className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500" />
            </div>
            <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium">
              <option value="all">Todas las categorías</option>
              <option value="PIEDRA">🪨 Piedra</option>
              <option value="BOLSA">🛍️ Bolsas</option>
              <option value="AROMA">🌸 Aromas</option>
              <option value="CARBON">⚫ Carbón</option>
            </select>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white font-medium">
              <option value="all">Todos los estados</option>
              <option value="out">❌ Sin stock</option>
              <option value="low">⚠️ Stock bajo</option>
            </select>
          </div>
        </div>

        {/* Tabla */}
        {loading ? (
          <div className="bg-white rounded-2xl shadow-md p-16 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-teal-200 border-t-teal-600 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">Cargando insumos...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-16 text-center">
            <FlaskConical className="mx-auto text-gray-200 mb-4" size={56} />
            <p className="text-lg font-semibold text-gray-700">Sin resultados</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-slate-50 to-teal-50 border-b-2 border-gray-100">
                  <tr>
                    <th className="px-5 py-4 w-10" />
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Insumo</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Categoría</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-blue-600 uppercase">Producido</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-rose-600 uppercase">Consumido</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-emerald-600 uppercase">Disponible</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(rm => {
                    const status   = getStockStatus(rm);
                    const catStyle = CATEGORY_STYLES[rm.category] || CATEGORY_STYLES.OTRO;
                    const unit     = rm.unit === 'KG' ? 'kg' : 'u.';
                    const isExp    = expanded === rm.id;

                    return (
                      <>
                        <tr key={rm.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-4">
                            <button onClick={() => setExpanded(isExp ? null : rm.id)}
                              className="p-1 hover:bg-gray-200 rounded transition-colors">
                              {isExp ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900 text-sm">{rm.name}</p>
                            <p className="text-xs text-gray-400 font-mono">{rm.sku}</p>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${catStyle.bg} ${catStyle.text}`}>
                              {catStyle.label}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="text-base font-bold text-blue-600">
                              {parseFloat(rm.produced || 0).toLocaleString('es-AR')}
                            </span>
                            <span className="text-xs text-gray-400 ml-1">{unit}</span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="text-base font-bold text-rose-500">
                              {parseFloat(rm.consumed || 0).toLocaleString('es-AR')}
                            </span>
                            <span className="text-xs text-gray-400 ml-1">{unit}</span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className={`text-lg font-bold ${
                              parseFloat(rm.stock) <= 0 ? 'text-red-600' :
                              parseFloat(rm.stock) <= parseFloat(rm.min_stock) ? 'text-amber-600' :
                              'text-emerald-600'
                            }`}>
                              {parseFloat(rm.stock).toLocaleString('es-AR')}
                            </span>
                            <span className="text-xs text-gray-400 ml-1">{unit}</span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${status.bg} ${status.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                              {status.label}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <button onClick={() => setAddStockFor(rm)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg transition-colors text-sm font-semibold">
                              <PackagePlus size={15} />Cargar
                            </button>
                          </td>
                        </tr>

                        {isExp && (
                          <tr key={`${rm.id}-exp`} className="bg-slate-50">
                            <td colSpan={8} className="px-8 py-5">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Unidad de medida</p>
                                  <p className="font-bold text-gray-800 flex items-center gap-1">
                                    {rm.unit === 'KG' ? <><Weight size={14}/> Kilogramos</> : <><Box size={14}/> Unidades</>}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-blue-500 font-semibold uppercase mb-1">📦 Producido total</p>
                                  <p className="font-bold text-blue-600">{parseFloat(rm.produced || 0).toLocaleString('es-AR')} {unit}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-rose-500 font-semibold uppercase mb-1">🔻 Consumido total</p>
                                  <p className="font-bold text-rose-600">{parseFloat(rm.consumed || 0).toLocaleString('es-AR')} {unit}</p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Diferencia vs mínimo</p>
                                  <p className={`font-bold ${parseFloat(rm.stock) >= parseFloat(rm.min_stock) ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {(parseFloat(rm.stock) - parseFloat(rm.min_stock)).toLocaleString('es-AR')} {unit}
                                  </p>
                                </div>
                                {rm.unit === 'KG' && (
                                  <div>
                                    <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Bolsones equivalentes</p>
                                    <p className="font-bold text-gray-800">{(parseFloat(rm.stock) / 1500).toFixed(1)} bolsones (~1500kg c/u)</p>
                                  </div>
                                )}
                                {rm.notes && (
                                  <div className="md:col-span-2">
                                    <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Notas</p>
                                    <p className="text-gray-700">{rm.notes}</p>
                                  </div>
                                )}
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
        )}
      </div>

      {addStockFor && (
        <AddStockModal
          item={addStockFor}
          onClose={() => setAddStockFor(null)}
          showToast={showToast}
          onSuccess={() => { setAddStockFor(null); loadAll(); }}
        />
      )}
      {showCreate && isAdmin && (
        <CreateRawMaterialModal
          onClose={() => setShowCreate(false)}
          showToast={showToast}
          onSuccess={() => { setShowCreate(false); loadAll(); }}
        />
      )}
    </div>
  );
};

export default RawMaterials;
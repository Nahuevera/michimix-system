import { useState, useEffect, useMemo } from 'react';
import {
  Eye, CheckCircle, XCircle, Clock, Search, ShoppingCart, Calendar,
  User, Package, X, ChevronDown, ChevronRight, ArrowUpDown, ArrowUp,
  ArrowDown, ChevronLeft, ChevronRight as ChevronRightIcon,
  AlertTriangle, FileText, SlidersHorizontal,
  Banknote, CreditCard, Building2
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';
import RemitoGenerator from './RemitoGenerator';

// ─── Constantes ───────────────────────────────────────────────
const PAYMENT_CFG = {
  EFECTIVO:      { label: 'Efectivo',      icon: Banknote,   bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  CHEQUE:        { label: 'Cheque',        icon: CreditCard, bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200'  },
  TRANSFERENCIA: { label: 'Transferencia', icon: Building2,  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200'    },
};

const STATUS_BADGE = {
  PENDIENTE:  { color: 'bg-yellow-500', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700' },
  APROBADO:   { color: 'bg-green-500',  bgLight: 'bg-green-50',  textColor: 'text-green-700'  },
  RECHAZADO:  { color: 'bg-red-500',    bgLight: 'bg-red-50',    textColor: 'text-red-700'    },
  PRODUCCION: { color: 'bg-blue-500',   bgLight: 'bg-blue-50',   textColor: 'text-blue-700'   },
  LISTA:      { color: 'bg-purple-500', bgLight: 'bg-purple-50', textColor: 'text-purple-700' },
  ENVIADO:    { color: 'bg-indigo-500', bgLight: 'bg-indigo-50', textColor: 'text-indigo-700' },
  ENTREGADO:  { color: 'bg-green-600',  bgLight: 'bg-green-50',  textColor: 'text-green-800'  },
  CANCELADO:  { color: 'bg-gray-500',   bgLight: 'bg-gray-50',   textColor: 'text-gray-700'   },
};
const getSB = (s) => STATUS_BADGE[s] || STATUS_BADGE.PENDIENTE;

const BOLSA_WEIGHTS = ['4kg', '8kg', '16kg'];
const isBolsaWeight = (w) =>
  w && BOLSA_WEIGHTS.some(bw => w.toLowerCase().replace(/\s/g, '').includes(bw));

// ─── B.Caramelo helpers ───────────────────────────────────────
function bolsaStatus(order) {
  const items    = order.items || [];
  const eligible = items.filter(i => isBolsaWeight(i.weight || i.product_weight));
  if (!eligible.length) return null;
  return eligible.some(i => i.bolsa_caramelo === true || i.bolsa_caramelo === 1) ? 'con' : 'sin';
}

// ─── Badges ───────────────────────────────────────────────────
const PaymentBadge = ({ method }) => {
  const cfg = PAYMENT_CFG[method];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <Icon size={11} />{cfg.label}
    </span>
  );
};

const BolsaBadge = ({ order }) => {
  const s = bolsaStatus(order);
  if (s === null) return <span className="text-xs text-gray-300">—</span>;
  return s === 'con'
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};

const ItemBolsaBadge = ({ item }) => {
  if (!isBolsaWeight(item.weight || item.product_weight)) return null;
  return item.bolsa_caramelo === true || item.bolsa_caramelo === 1
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 B.Caramelo</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};

// ─── FilterChip ───────────────────────────────────────────────
const FilterChip = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200">
    {label}
    <button onClick={onRemove} className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"><X size={10} /></button>
  </span>
);

const FilterSelect = ({ value, onChange, options, icon: Icon }) => (
  <div className="relative">
    {Icon && <Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />}
    <select value={value} onChange={e => onChange(e.target.value)}
      className={`appearance-none h-10 ${Icon ? 'pl-8' : 'pl-3'} pr-7 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 transition-all text-gray-700 font-medium cursor-pointer`}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
  </div>
);


const EMPTY_FILTERS = { status: '', payment: '', bolsa: '', dateFrom: '', dateTo: '' };

// ─────────────────────────────────────────────────────────────

const Orders = () => {
  const [orders, setOrders]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal]     = useState(false);
  const [searchTerm, setSearchTerm]   = useState('');
  const [expandedRow, setExpandedRow] = useState(null);
  const [toast, setToast]             = useState(null);
  const [filters, setFilters]         = useState(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal]   = useState(false);
  const [orderToProcess, setOrderToProcess]     = useState(null);
  const [rejectReason, setRejectReason]         = useState('');
  const [processing, setProcessing]             = useState(false);

  const [showRemitoModal, setShowRemitoModal] = useState(false);
  const [orderForRemito, setOrderForRemito]   = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });

  useEffect(() => { loadOrders(); }, []);
  useEffect(() => { setCurrentPage(1); }, [searchTerm, filters, sortConfig]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await orderService.getOrders({ page: 1, limit: 1000 });
      setOrders(data.orders || []);
    } catch (error) {
      logger.error('Error loading orders:', error);
      showToast('Error al cargar órdenes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      const order = await orderService.getOrder(orderId);
      setSelectedOrder(order);
      setShowModal(true);
    } catch (error) {
      logger.error('Error loading order detail:', error);
      showToast('Error al cargar orden', 'error');
    }
  };

  const handleGenerateRemito = async (order) => {
    try {
      const fullOrder = await orderService.getOrder(order.id);
      setOrderForRemito(fullOrder);
      setShowRemitoModal(true);
    } catch (error) {
      showToast('❌ Error al cargar orden para remito', 'error');
    }
  };

  const handleApproveClick = (order) => { setOrderToProcess(order); setShowApproveModal(true); };
  const handleRejectClick  = (order) => { setOrderToProcess(order); setRejectReason(''); setShowRejectModal(true); };

  const confirmApprove = async () => {
    if (!orderToProcess) return;
    try {
      setProcessing(true);
      await orderService.updateOrderStatus(orderToProcess.id, 'APROBADO', 'Orden aprobada por administrador');
      showToast('✅ Orden aprobada exitosamente', 'success');
      setShowApproveModal(false); setOrderToProcess(null);
      loadOrders();
    } catch (error) {
      showToast('❌ Error al aprobar orden', 'error');
    } finally { setProcessing(false); }
  };

  const confirmReject = async () => {
    if (!orderToProcess) return;
    if (!rejectReason.trim()) { showToast('⚠️ Debes especificar un motivo de rechazo', 'error'); return; }
    try {
      setProcessing(true);
      await orderService.updateOrderStatus(orderToProcess.id, 'RECHAZADO', rejectReason);
      showToast('✅ Orden rechazada. Stock liberado automáticamente.', 'success');
      setShowRejectModal(false); setOrderToProcess(null); setRejectReason('');
      loadOrders();
    } catch (error) {
      showToast('❌ Error al rechazar orden', 'error');
    } finally { setProcessing(false); }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const setFilter = (key, val) => setFilters(prev => ({ ...prev, [key]: val }));
  const clearFilters = () => { setFilters(EMPTY_FILTERS); setSearchTerm(''); };

  const activeFilterCount = Object.values(filters).filter(Boolean).length + (searchTerm ? 1 : 0);

  // ── Pipeline filter → sort ──
  const processedOrders = useMemo(() => {
    let list = [...orders];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(o =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        (o.customer_email?.toLowerCase().includes(q))
      );
    }
    if (filters.status)   list = list.filter(o => o.status === filters.status);
    if (filters.payment)  list = list.filter(o => o.payment_method === filters.payment);
    if (filters.bolsa) {
      list = list.filter(o => {
        const s = bolsaStatus(o);
        if (filters.bolsa === 'con')  return s === 'con';
        if (filters.bolsa === 'sin')  return s === 'sin';
        if (filters.bolsa === 'none') return s === null;
        return true;
      });
    }
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom); from.setHours(0,0,0,0);
      list = list.filter(o => new Date(o.created_at) >= from);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo); to.setHours(23,59,59,999);
      list = list.filter(o => new Date(o.created_at) <= to);
    }

    list.sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key];
      if (['total','subtotal'].includes(sortConfig.key)) { av = parseFloat(av||0); bv = parseFloat(bv||0); }
      else if (sortConfig.key === 'created_at')          { av = new Date(av); bv = new Date(bv); }
      else if (sortConfig.key === 'payment_method')      { av = (av||'').toLowerCase(); bv = (bv||'').toLowerCase(); }
      else if (sortConfig.key === 'bolsa') {
        const rank = { con: 0, sin: 1, null: 2 };
        av = rank[bolsaStatus(a) ?? 'null'] ?? 2;
        bv = rank[bolsaStatus(b) ?? 'null'] ?? 2;
      }
      else if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      return av < bv ? (sortConfig.direction === 'asc' ? -1 : 1)
           : av > bv ? (sortConfig.direction === 'asc' ?  1 : -1) : 0;
    });
    return list;
  }, [orders, searchTerm, filters, sortConfig]);

  const totalPages    = Math.ceil(processedOrders.length / itemsPerPage);
  const startIndex    = (currentPage - 1) * itemsPerPage;
  const endIndex      = startIndex + itemsPerPage;
  const currentOrders = processedOrders.slice(startIndex, endIndex);

  const goToPage = (page) => { setCurrentPage(Math.max(1, Math.min(page, totalPages))); setExpandedRow(null); };

  const activeChips = [
    filters.status   && { key: 'status',  label: `Estado: ${filters.status}` },
    filters.payment  && { key: 'payment', label: `Pago: ${PAYMENT_CFG[filters.payment]?.label}` },
    filters.bolsa    && { key: 'bolsa',   label: filters.bolsa === 'con' ? '🍬 Con B.C.' : filters.bolsa === 'sin' ? 'Sin B.C.' : 'Sin elegibles' },
    filters.dateFrom && { key: 'dateFrom',label: `Desde: ${new Date(filters.dateFrom).toLocaleDateString('es-AR')}` },
    filters.dateTo   && { key: 'dateTo',  label: `Hasta: ${new Date(filters.dateTo).toLocaleDateString('es-AR')}` },
  ].filter(Boolean);

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    return (
      <th className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}>
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted
            ? (sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-blue-500" /> : <ArrowDown size={14} className="text-blue-500" />)
            : <ArrowUpDown size={14} className="text-gray-400" />}
        </div>
      </th>
    );
  };

  return (
    // ✅ CAMBIO 1: fondo uniforme bg-white en lugar del degradado parcial
    <div className="min-h-screen bg-white">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-auto z-50 ${
          toast.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-5 py-4 rounded-xl shadow-2xl flex items-center space-x-3`}>
          {toast.type === 'success' ? <CheckCircle size={22} /> : <XCircle size={22} />}
          <span className="font-medium flex-1">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:bg-white/20 p-1 rounded-lg"><X size={18} /></button>
        </div>
      )}

      {/* ✅ CAMBIO 2: max-w-full para que ocupe todo el ancho, padding lateral conservado */}
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
              <ShoppingCart className="text-white" size={24} />
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-gray-900">Órdenes</h1>
          </div>
          <p className="text-gray-600 ml-14 text-sm sm:text-base">
            Gestión y aprobación de pedidos • {processedOrders.length} de {orders.length} órdenes
          </p>
        </div>

        {/* Barra búsqueda + filtros */}
        <div className="flex gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por orden, cliente o email..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm" />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-lg">
                <X size={15} className="text-gray-400" />
              </button>
            )}
          </div>
          <button onClick={() => setShowFilters(v => !v)}
            className={`relative flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all shadow-sm ${
              showFilters || activeFilterCount > 0
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-gray-200 text-gray-600 hover:border-blue-300'
            }`}>
            <SlidersHorizontal size={17} />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Panel filtros */}
        {showFilters && (
          <div className="mb-4 p-4 bg-white rounded-2xl border-2 border-blue-100 shadow-sm">
            <div className="flex flex-wrap gap-3">
              <FilterSelect value={filters.status} onChange={v => setFilter('status', v)}
                options={[
                  { value: '', label: '— Estado —' },
                  { value: 'PENDIENTE',  label: '🟡 Pendiente' },
                  { value: 'APROBADO',   label: '🟢 Aprobado'  },
                  { value: 'RECHAZADO',  label: '🔴 Rechazado' },
                  { value: 'PRODUCCION', label: '🔵 En Producción' },
                  { value: 'LISTA',      label: '🟣 Lista'     },
                  { value: 'ENVIADO',    label: '🔵 Enviado'   },
                  { value: 'ENTREGADO',  label: '⚫ Entregado' },
                  { value: 'CANCELADO',  label: '🔴 Cancelado' },
                ]} />
              <FilterSelect value={filters.payment} onChange={v => setFilter('payment', v)} icon={Banknote}
                options={[
                  { value: '',              label: '— Pago —'       },
                  { value: 'EFECTIVO',      label: 'Efectivo'       },
                  { value: 'CHEQUE',        label: 'Cheque'         },
                  { value: 'TRANSFERENCIA', label: 'Transferencia'  },
                ]} />
              <FilterSelect value={filters.bolsa} onChange={v => setFilter('bolsa', v)}
                options={[
                  { value: '',     label: '— B.Caramelo —' },
                  { value: 'con',  label: '🍬 Con'         },
                  { value: 'sin',  label: 'Sin B.C.'       },
                  { value: 'none', label: 'No aplica'      },
                ]} />
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input type="date" value={filters.dateFrom} onChange={e => setFilter('dateFrom', e.target.value)} title="Desde"
                  className="h-10 pl-8 pr-3 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 text-gray-700 font-medium cursor-pointer" />
              </div>
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input type="date" value={filters.dateTo} onChange={e => setFilter('dateTo', e.target.value)} title="Hasta"
                  className="h-10 pl-8 pr-3 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 text-gray-700 font-medium cursor-pointer" />
              </div>
              {activeFilterCount > 0 && (
                <button onClick={clearFilters}
                  className="h-10 px-4 flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border-2 border-red-200 rounded-xl transition-all">
                  <X size={13} />Limpiar todo
                </button>
              )}
            </div>
          </div>
        )}

        {/* Chips activos */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {activeChips.map(chip => (
              <FilterChip key={chip.key} label={chip.label} onRemove={() => setFilter(chip.key, '')} />
            ))}
          </div>
        )}

        {/* Tabla */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto" />
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent absolute top-0 left-1/2 -translate-x-1/2" />
            </div>
          </div>
        ) : processedOrders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <ShoppingCart className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">No hay órdenes</p>
            <p className="text-gray-500 mb-5">No se encontraron resultados con los filtros aplicados</p>
            <button onClick={clearFilters} className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-xl text-sm font-semibold">
              <X size={15} />Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            {/* ✅ CAMBIO 3: la tabla ocupa todo el ancho sin restricción de max-w */}
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden w-full">
              {/* ✅ CAMBIO 4: overflow-x-auto solo como fallback en mobile, min-w aumentado */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 w-10" />
                      <SortableHeader column="order_number"   label="N° Orden"    className="text-left" />
                      <SortableHeader column="customer_name"  label="Cliente"     className="text-left" />
                      <SortableHeader column="created_at"     label="Fecha"       className="text-left" />
                      <SortableHeader column="total"          label="Total"       className="text-right" />
                      <SortableHeader column="payment_method" label="Pago"        className="text-center" />
                      <SortableHeader column="bolsa"          label="B.Caramelo"  className="text-center" />
                      <SortableHeader column="status"         label="Estado"      className="text-center" />
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentOrders.map((order) => {
                      const sb = getSB(order.status);
                      const isExpanded = expandedRow === order.id;
                      const bs = bolsaStatus(order);
                      return (
                        <>
                          <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <button onClick={() => setExpandedRow(isExpanded ? null : order.id)}
                                className="p-1 hover:bg-gray-200 rounded transition-colors">
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-mono font-semibold text-blue-600">{order.order_number}</span>
                            </td>
                            <td className="px-6 py-4">
                              <p className="font-semibold text-gray-900">{order.customer_name}</p>
                              <p className="text-sm text-gray-500">{order.customer_email}</p>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">
                              {new Date(order.created_at).toLocaleDateString('es-AR', { year: 'numeric', month: 'short', day: 'numeric' })}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="text-lg font-bold text-gray-900">${parseFloat(order.total).toLocaleString('es-AR')}</span>
                            </td>
                            {/* ✅ CAMBIO 5: columnas Pago y B.Caramelo siempre visibles (sin hidden lg/xl) */}
                            <td className="px-6 py-4 text-center">
                              <PaymentBadge method={order.payment_method} />
                            </td>
                            <td className="px-6 py-4 text-center">
                              <BolsaBadge order={order} />
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${sb.bgLight} ${sb.textColor}`}>
                                <span className={`w-2 h-2 rounded-full ${sb.color} mr-2`} />{order.status}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <button onClick={() => handleViewOrder(order.id)} className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors" title="Ver detalles"><Eye size={16} /></button>
                                {['APROBADO','PRODUCCION','LISTA','ENVIADO'].includes(order.status) && (
                                  <button onClick={() => handleGenerateRemito(order)} className="p-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-colors" title="Generar remito"><FileText size={16} /></button>
                                )}
                                {order.status === 'PENDIENTE' && (
                                  <>
                                    <button onClick={() => handleApproveClick(order)} className="p-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-colors" title="Aprobar"><CheckCircle size={16} /></button>
                                    <button onClick={() => handleRejectClick(order)} className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors" title="Rechazar"><XCircle size={16} /></button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr key={`exp-${order.id}`} className="bg-gray-50">
                              <td colSpan="9" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">Cliente</h4>
                                    <div className="space-y-1.5 text-sm">
                                      <p><span className="font-semibold">Teléfono:</span> {order.customer_phone || '—'}</p>
                                      <p><span className="font-semibold">Vendedor:</span> {order.seller_email || '—'}</p>
                                    </div>
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">Medio de Pago</h4>
                                    <PaymentBadge method={order.payment_method} />
                                    {!order.payment_method && <span className="text-sm text-gray-400">—</span>}
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">B.Caramelo</h4>
                                    {bs === null
                                      ? <span className="text-sm text-gray-400">No aplica</span>
                                      : bs === 'con'
                                        ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con Bolsa Caramelo</span>
                                        : <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin Bolsa Caramelo</span>
                                    }
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">Resumen</h4>
                                    <div className="space-y-2 text-sm">
                                      <p className="flex justify-between"><span>Subtotal:</span><span className="font-semibold">${parseFloat(order.subtotal || order.total).toLocaleString('es-AR')}</span></p>
                                      <p className="flex justify-between text-lg font-bold border-t pt-2"><span>Total:</span><span className="text-blue-600">${parseFloat(order.total).toLocaleString('es-AR')}</span></p>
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

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4 gap-3">
                <div className="text-sm text-gray-600 hidden sm:block">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(endIndex, processedOrders.length)}</span> de{' '}
                  <span className="font-semibold">{processedOrders.length}</span> órdenes
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50"><ChevronLeft size={20} /></button>
                  <div className="flex space-x-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1))
                        return <button key={page} onClick={() => goToPage(page)}
                          className={`px-4 py-2 rounded-lg font-medium transition-all ${currentPage === page ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>{page}</button>;
                      if (page === currentPage - 2 || page === currentPage + 2)
                        return <span key={page} className="px-2 text-gray-400">...</span>;
                      return null;
                    })}
                  </div>
                  <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50"><ChevronRightIcon size={20} /></button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Modal Aprobación */}
        {showApproveModal && orderToProcess && (
          <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
            <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl">
              <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
              <div className="p-6 text-center">
                <div className="flex justify-center mb-4"><div className="p-4 bg-green-100 rounded-full"><CheckCircle className="text-green-600" size={48} /></div></div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">¿Aprobar Orden?</h3>
                <div className="mb-4 p-4 bg-gray-50 rounded-xl text-left text-sm space-y-2">
                  <p><span className="font-semibold">Orden:</span> {orderToProcess.order_number}</p>
                  <p><span className="font-semibold">Cliente:</span> {orderToProcess.customer_name}</p>
                  <p><span className="font-semibold">Total:</span> ${parseFloat(orderToProcess.total).toLocaleString('es-AR')}</p>
                  {orderToProcess.payment_method && <div className="flex items-center gap-2"><span className="font-semibold">Pago:</span><PaymentBadge method={orderToProcess.payment_method} /></div>}
                  {(() => { const bs = bolsaStatus(orderToProcess); return bs !== null && (
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">B.Caramelo:</span>
                      {bs === 'con'
                        ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con</span>
                        : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin</span>}
                    </div>
                  ); })()}
                </div>
                <p className="text-gray-600 mb-6">La orden será aprobada y enviada a producción.</p>
                <div className="flex space-x-3">
                  <button onClick={() => { setShowApproveModal(false); setOrderToProcess(null); }} disabled={processing}
                    className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-medium disabled:opacity-50">Cancelar</button>
                  <button onClick={confirmApprove} disabled={processing}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-medium shadow-lg disabled:opacity-50">
                    {processing ? 'Aprobando...' : 'Aprobar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Rechazo */}
        {showRejectModal && orderToProcess && (
          <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
            onClick={() => { if (!processing) { setShowRejectModal(false); setOrderToProcess(null); setRejectReason(''); } }}>
            <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
              <div className="p-6">
                <div className="flex justify-center mb-4"><div className="p-4 bg-red-100 rounded-full"><AlertTriangle className="text-red-600" size={48} /></div></div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3 text-center">Rechazar Orden</h3>
                <div className="mb-4 p-4 bg-gray-50 rounded-xl text-sm space-y-2">
                  <p><span className="font-semibold text-gray-700">Orden:</span> <span className="font-mono text-blue-600">{orderToProcess.order_number}</span></p>
                  <p><span className="font-semibold text-gray-700">Cliente:</span> {orderToProcess.customer_name}</p>
                  <p><span className="font-semibold text-gray-700">Total:</span> <span className="font-bold text-red-600">${parseFloat(orderToProcess.total).toLocaleString('es-AR')}</span></p>
                  {orderToProcess.payment_method && <div className="flex items-center gap-2"><span className="font-semibold text-gray-700">Pago:</span><PaymentBadge method={orderToProcess.payment_method} /></div>}
                </div>
                <div className="mb-4 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-xl flex items-start space-x-3">
                  <AlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" size={18} />
                  <p className="text-xs text-yellow-700">El stock reservado será liberado automáticamente.</p>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo del rechazo *</label>
                  <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                    placeholder="Ej: Stock insuficiente, cliente canceló, error en el pedido..."
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    rows="4" disabled={processing} />
                </div>
                <div className="flex space-x-3">
                  <button onClick={() => { setShowRejectModal(false); setOrderToProcess(null); setRejectReason(''); }} disabled={processing}
                    className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold disabled:opacity-50">Cancelar</button>
                  <button onClick={confirmReject} disabled={processing || !rejectReason.trim()}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50">
                    {processing
                      ? <span className="flex items-center justify-center space-x-2"><div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" /><span>Rechazando...</span></span>
                      : 'Rechazar Orden'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showModal && selectedOrder && (
          <OrderDetailModal order={selectedOrder} onClose={() => { setShowModal(false); setSelectedOrder(null); }} />
        )}
        {showRemitoModal && orderForRemito && (
          <RemitoGenerator order={orderForRemito}
            onClose={() => { setShowRemitoModal(false); setOrderForRemito(null); }}
            onSuccess={() => { setShowRemitoModal(false); setOrderForRemito(null); }}
            showToast={showToast} />
        )}
      </div>
    </div>
  );
};

/* ── Order Detail Modal ──────────────────────────────────────── */
const OrderDetailModal = ({ order, onClose }) => {
  const sb    = getSB(order.status);
  const pmCfg = PAYMENT_CFG[order.payment_method];
  const bs    = bolsaStatus(order);

  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onClick={onClose}>
      <div className="bg-white w-full sm:max-w-4xl rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 text-white flex-shrink-0">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center flex-wrap gap-2 mb-1">
                <h2 className="text-2xl sm:text-3xl font-bold">{order.order_number}</h2>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/20 text-white`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${sb.color} mr-1.5`} />{order.status}
                </span>
                {bs === 'con' && <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold bg-amber-400/30 text-amber-100 border border-amber-300/40">🍬 Con B.C.</span>}
              </div>
              <p className="text-blue-100 text-sm">
                {new Date(order.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors"><X size={24} /></button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {/* Cliente */}
          <div className="p-5 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl border-2 border-blue-100">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 p-3 bg-blue-500 rounded-xl shadow-lg"><User className="text-white" size={22} /></div>
              <div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">Información del Cliente</h3>
                <p className="font-semibold text-gray-900">{order.customer_name}</p>
                <p className="text-sm text-gray-600">{order.customer_email}</p>
                {order.customer_phone && <p className="text-sm text-gray-600">{order.customer_phone}</p>}
                {order.seller_email && (
                  <div className="pt-2 border-t border-blue-200 mt-2">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Vendedor</p>
                    <p className="text-sm text-gray-700">{order.seller_email}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pago */}
          {pmCfg && (() => {
            const PmIcon = pmCfg.icon;
            return (
              <div className={`p-4 rounded-xl border-2 flex items-center gap-4 ${pmCfg.bg} ${pmCfg.border}`}>
                <div className="p-2.5 rounded-xl bg-white/60 flex-shrink-0"><PmIcon size={22} className={pmCfg.text} /></div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase mb-0.5">Medio de Pago</p>
                  <p className={`font-bold text-base ${pmCfg.text}`}>{pmCfg.label}</p>
                </div>
              </div>
            );
          })()}

          {/* Productos */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg flex items-center space-x-2 text-gray-900">
                <Package className="text-blue-500" size={20} />
                <span>Productos ({order.items?.length || 0})</span>
              </h3>
              {bs !== null && (
                bs === 'con'
                  ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con B.Caramelo</span>
                  : <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.Caramelo</span>
              )}
            </div>
            <div className="space-y-3">
              {order.items?.length > 0 ? order.items.map((item, index) => (
                <div key={item.id || index} className="p-5 bg-white border-2 border-gray-200 rounded-xl hover:border-blue-300 transition-colors">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-base mb-1">{item.product_name}</p>
                      <div className="flex items-center flex-wrap gap-1.5 mt-1">
                        <p className="text-sm text-gray-500 font-mono">SKU: {item.sku}</p>
                        <ItemBolsaBadge item={item} />
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-sm text-gray-600 mb-1">{item.quantity} × ${parseFloat(item.unit_price).toLocaleString('es-AR')}</p>
                      <p className="text-xl font-bold text-blue-600">${parseFloat(item.subtotal).toLocaleString('es-AR')}</p>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="text-center py-8 text-gray-400">
                  <Package size={48} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No hay productos en esta orden</p>
                </div>
              )}
            </div>
          </div>

          {/* Totales */}
          <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-gray-200">
            <div className="flex justify-between items-center text-lg mb-3">
              <span className="font-semibold text-gray-700">Subtotal</span>
              <span className="font-bold text-gray-900">${parseFloat(order.subtotal || order.total).toLocaleString('es-AR')}</span>
            </div>
            <div className="flex justify-between items-center text-2xl font-bold pt-3 border-t-2 border-gray-300">
              <span className="text-gray-900">Total</span>
              <span className="text-blue-600">${parseFloat(order.total).toLocaleString('es-AR')}</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-t-2 border-gray-100 bg-gray-50 flex justify-end flex-shrink-0">
          <button onClick={onClose} className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-semibold shadow-lg transition-all">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default Orders;
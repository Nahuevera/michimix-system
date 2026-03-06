import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Search, Eye, Plus, ChevronLeft, ChevronRight,
  ArrowUpDown, ArrowUp, ArrowDown, X, User, Package,
  CheckCircle, AlertCircle, Banknote, CreditCard, Building2,
  SlidersHorizontal, Calendar, ChevronDown
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';

// ─── Constantes ───────────────────────────────────────────────
const PAYMENT_METHODS = {
  EFECTIVO:      { label: 'Efectivo',     icon: Banknote,   bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  CHEQUE:        { label: 'Cheque',        icon: CreditCard, bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200'  },
  TRANSFERENCIA: { label: 'Transferencia', icon: Building2,  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200'    },
};

const STATUS_CFG = {
  PENDIENTE:  { dot: 'bg-amber-400',   bg: 'bg-amber-50',   text: 'text-amber-700'   },
  APROBADO:   { dot: 'bg-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  RECHAZADO:  { dot: 'bg-red-400',     bg: 'bg-red-50',     text: 'text-red-600'     },
  PRODUCCION: { dot: 'bg-blue-400',    bg: 'bg-blue-50',    text: 'text-blue-700'    },
  LISTA:      { dot: 'bg-violet-400',  bg: 'bg-violet-50',  text: 'text-violet-700'  },
  ENVIADO:    { dot: 'bg-sky-400',     bg: 'bg-sky-50',     text: 'text-sky-700'     },
  ENTREGADO:  { dot: 'bg-gray-400',    bg: 'bg-gray-100',   text: 'text-gray-600'    },
  CANCELADO:  { dot: 'bg-red-300',     bg: 'bg-red-50',     text: 'text-red-500'     },
};
const getB = (s) => STATUS_CFG[s] || STATUS_CFG.PENDIENTE;

const BOLSA_WEIGHTS = ['4kg', '8kg', '16kg'];
const isBolsaWeight = (w) =>
  w && BOLSA_WEIGHTS.some(bw => w.toLowerCase().replace(/\s/g, '').includes(bw));

// ─── Helpers B.Caramelo ───────────────────────────────────────
function bolsaStatus(order) {
  const items    = order.items || [];
  const eligible = items.filter(i => isBolsaWeight(i.weight || i.product_weight));
  if (!eligible.length) return null;
  return eligible.some(i => i.bolsa_caramelo === true || i.bolsa_caramelo === 1) ? 'con' : 'sin';
}

// ─── Badges ───────────────────────────────────────────────────
const PaymentBadge = ({ method }) => {
  const cfg = PAYMENT_METHODS[method];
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

// ─── Dropdown select reutilizable ─────────────────────────────
const FilterSelect = ({ value, onChange, options, placeholder, icon: Icon }) => (
  <div className="relative">
    {Icon && <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />}
    <select value={value} onChange={e => onChange(e.target.value)}
      className={`appearance-none h-10 ${Icon ? 'pl-9' : 'pl-3'} pr-8 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 transition-all text-gray-700 font-medium cursor-pointer`}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
  </div>
);

// ─────────────────────────────────────────────────────────────

const EMPTY_FILTERS = { status: '', payment: '', bolsa: '', dateFrom: '', dateTo: '' };

const SellerOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchTerm, setSearchTerm]   = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig]   = useState({ key: 'created_at', direction: 'desc' });
  const [filters, setFilters]         = useState(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal]     = useState(false);
  const [toast, setToast]             = useState(null);
  const itemsPerPage = 15;

  useEffect(() => { loadOrders(); }, []);
  useEffect(() => { setCurrentPage(1); }, [searchTerm, filters]);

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
      logger.error('Error loading order:', error);
      showToast('Error al cargar orden', 'error');
    }
  };

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
    setCurrentPage(1);
  };

  const setFilter = (key, val) => setFilters(prev => ({ ...prev, [key]: val }));

  const clearFilters = () => { setFilters(EMPTY_FILTERS); setSearchTerm(''); };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Contar filtros activos ──
  const activeFilterCount = Object.values(filters).filter(Boolean).length + (searchTerm ? 1 : 0);

  // ── Pipeline: filter → sort ──
  const processedOrders = useMemo(() => {
    let list = [...orders];

    // Búsqueda texto
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(o =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q)
      );
    }

    // Filtro estado
    if (filters.status) list = list.filter(o => o.status === filters.status);

    // Filtro pago
    if (filters.payment) list = list.filter(o => o.payment_method === filters.payment);

    // Filtro B.Caramelo
    if (filters.bolsa) {
      list = list.filter(o => {
        const s = bolsaStatus(o);
        if (filters.bolsa === 'con')   return s === 'con';
        if (filters.bolsa === 'sin')   return s === 'sin';
        if (filters.bolsa === 'none')  return s === null;
        return true;
      });
    }

    // Filtro fecha desde
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      from.setHours(0, 0, 0, 0);
      list = list.filter(o => new Date(o.created_at) >= from);
    }

    // Filtro fecha hasta
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      to.setHours(23, 59, 59, 999);
      list = list.filter(o => new Date(o.created_at) <= to);
    }

    // Ordenamiento
    list.sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key];
      if (sortConfig.key === 'total')       { av = parseFloat(av||0); bv = parseFloat(bv||0); }
      else if (sortConfig.key === 'created_at') { av = new Date(av); bv = new Date(bv); }
      else if (sortConfig.key === 'payment_method') { av = (av||'').toLowerCase(); bv = (bv||'').toLowerCase(); }
      else if (sortConfig.key === 'bolsa')  {
        // orden: con → sin → null
        const rank = { con: 0, sin: 1, null: 2 };
        av = rank[bolsaStatus(a) ?? 'null'] ?? 2;
        bv = rank[bolsaStatus(b) ?? 'null'] ?? 2;
      }
      else if (typeof av === 'string') { av = av.toLowerCase(); bv = bv.toLowerCase(); }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 :  1;
      if (av > bv) return sortConfig.direction === 'asc' ?  1 : -1;
      return 0;
    });

    return list;
  }, [orders, searchTerm, filters, sortConfig]);

  const totalPages    = Math.ceil(processedOrders.length / itemsPerPage);
  const startIndex    = (currentPage - 1) * itemsPerPage;
  const currentOrders = processedOrders.slice(startIndex, startIndex + itemsPerPage);

  // ── Chips activos ──
  const activeChips = [
    filters.status   && { key: 'status',  label: `Estado: ${filters.status}` },
    filters.payment  && { key: 'payment', label: `Pago: ${PAYMENT_METHODS[filters.payment]?.label}` },
    filters.bolsa    && { key: 'bolsa',   label: filters.bolsa === 'con' ? '🍬 Con B.C.' : filters.bolsa === 'sin' ? 'Sin B.C.' : 'Sin elegibles' },
    filters.dateFrom && { key: 'dateFrom',label: `Desde: ${new Date(filters.dateFrom).toLocaleDateString('es-AR')}` },
    filters.dateTo   && { key: 'dateTo',  label: `Hasta: ${new Date(filters.dateTo).toLocaleDateString('es-AR')}` },
  ].filter(Boolean);

  const SortableHeader = ({ column, label, className = '' }) => {
    const sorted = sortConfig.key === column;
    return (
      <th className={`px-5 py-4 text-xs font-bold text-gray-600 uppercase cursor-pointer select-none hover:bg-gray-100 transition-colors ${className}`}
        onClick={() => handleSort(column)}>
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {sorted
            ? sortConfig.direction === 'asc' ? <ArrowUp size={13} className="text-blue-500" /> : <ArrowDown size={13} className="text-blue-500" />
            : <ArrowUpDown size={13} className="text-gray-300" />}
        </div>
      </th>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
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

      <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
              <ShoppingCart className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Mis Órdenes</h1>
              <p className="text-xs text-gray-400">{processedOrders.length} de {orders.length} órdenes</p>
            </div>
          </div>
          <button onClick={() => navigate('/seller/orders/new')}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl text-sm font-semibold shadow-lg transition-all active:scale-95">
            <Plus size={17} />Nueva Orden
          </button>
        </div>

        {/* ── Barra búsqueda + botón filtros ── */}
        <div className="flex gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por número de orden o cliente..."
              className="w-full pl-11 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 transition-all shadow-sm text-sm" />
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

        {/* ── Panel de filtros ── */}
        {showFilters && (
          <div className="mb-4 p-4 bg-white rounded-2xl border-2 border-blue-100 shadow-sm">
            <div className="flex flex-wrap gap-3">
              {/* Estado */}
              <FilterSelect
                value={filters.status}
                onChange={v => setFilter('status', v)}
                icon={null}
                options={[
                  { value: '', label: '— Estado —' },
                  { value: 'PENDIENTE',  label: '🟡 Pendiente'      },
                  { value: 'APROBADO',   label: '🟢 Aprobado'       },
                  { value: 'RECHAZADO',  label: '🔴 Rechazado'      },
                  { value: 'PRODUCCION', label: '🔵 En Producción'  },
                  { value: 'LISTA',      label: '🟣 Lista'          },
                  { value: 'ENVIADO',    label: '🔵 Enviado'        },
                  { value: 'ENTREGADO',  label: '⚫ Entregado'      },
                  { value: 'CANCELADO',  label: '🔴 Cancelado'      },
                ]}
              />
              {/* Pago */}
              <FilterSelect
                value={filters.payment}
                onChange={v => setFilter('payment', v)}
                icon={Banknote}
                options={[
                  { value: '',            label: '— Pago —'       },
                  { value: 'EFECTIVO',      label: 'Efectivo'     },
                  { value: 'CHEQUE',        label: 'Cheque'       },
                  { value: 'TRANSFERENCIA', label: 'Transferencia'},
                ]}
              />
              {/* B.Caramelo */}
              <FilterSelect
                value={filters.bolsa}
                onChange={v => setFilter('bolsa', v)}
                icon={null}
                options={[
                  { value: '',     label: '— B.Caramelo —' },
                  { value: 'con',  label: '🍬 Con'         },
                  { value: 'sin',  label: 'Sin B.C.'       },
                  { value: 'none', label: 'No aplica'      },
                ]}
              />
              {/* Fecha desde */}
              <div className="relative">
                <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input type="date" value={filters.dateFrom}
                  onChange={e => setFilter('dateFrom', e.target.value)}
                  title="Desde"
                  className="h-10 pl-9 pr-3 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 transition-all text-gray-700 font-medium cursor-pointer" />
              </div>
              {/* Fecha hasta */}
              <div className="relative">
                <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input type="date" value={filters.dateTo}
                  onChange={e => setFilter('dateTo', e.target.value)}
                  title="Hasta"
                  className="h-10 pl-9 pr-3 border-2 border-gray-200 rounded-xl bg-white text-sm focus:outline-none focus:border-blue-400 transition-all text-gray-700 font-medium cursor-pointer" />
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

        {/* ── Chips de filtros activos ── */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {activeChips.map(chip => (
              <FilterChip key={chip.key} label={chip.label} onRemove={() => setFilter(chip.key, '')} />
            ))}
          </div>
        )}

        {/* ── Contenido ── */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="relative w-14 h-14">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
            </div>
          </div>
        ) : processedOrders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
            <ShoppingCart className="mx-auto text-gray-200 mb-3" size={56} />
            <p className="text-lg font-semibold text-gray-800 mb-1">Sin resultados</p>
            <p className="text-sm text-gray-400 mb-5">Probá con otros filtros o buscá por otro término</p>
            <button onClick={clearFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-xl text-sm font-semibold">
              <X size={15} />Limpiar filtros
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50 border-b border-gray-200">
                    <tr>
                      <SortableHeader column="order_number"   label="N° Orden"   className="text-left" />
                      <SortableHeader column="customer_name"  label="Cliente"    className="text-left" />
                      <SortableHeader column="created_at"     label="Fecha"      className="text-left" />
                      <SortableHeader column="total"          label="Total"      className="text-right" />
                      <SortableHeader column="payment_method" label="Pago"       className="text-center hidden md:table-cell" />
                      <SortableHeader column="bolsa"          label="B.Caramelo" className="text-center hidden sm:table-cell" />
                      <SortableHeader column="status"         label="Estado"     className="text-center" />
                      <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Ver</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {currentOrders.map(order => {
                      const b = getB(order.status);
                      return (
                        <tr key={order.id} className="hover:bg-blue-50/20 transition-colors">
                          <td className="px-5 py-3.5">
                            <span className="font-mono font-bold text-blue-600 text-sm">{order.order_number}</span>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-gray-900 text-sm leading-tight">{order.customer_name}</p>
                            {order.customer_email && <p className="text-xs text-gray-400 truncate max-w-[140px]">{order.customer_email}</p>}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                            {new Date(order.created_at).toLocaleDateString('es-AR', { day:'2-digit', month:'short', year:'numeric' })}
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold text-gray-900 text-sm whitespace-nowrap">
                            ${parseFloat(order.total).toLocaleString('es-AR')}
                          </td>
                          <td className="px-5 py-3.5 text-center hidden md:table-cell">
                            <PaymentBadge method={order.payment_method} />
                          </td>
                          <td className="px-5 py-3.5 text-center hidden sm:table-cell">
                            <BolsaBadge order={order} />
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-bold ${b.bg} ${b.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${b.dot}`} />
                              {order.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <button onClick={() => handleViewOrder(order.id)}
                              className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors">
                              <Eye size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 px-5 py-3.5 shadow-sm">
                <p className="text-xs text-gray-500">
                  <span className="font-semibold">{startIndex + 1}</span>–
                  <span className="font-semibold">{Math.min(startIndex + itemsPerPage, processedOrders.length)}</span> de{' '}
                  <span className="font-semibold">{processedOrders.length}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors">
                    <ChevronLeft size={17} />
                  </button>
                  {[...Array(totalPages)].map((_, i) => {
                    const p = i + 1;
                    if (p === 1 || p === totalPages || (p >= currentPage-1 && p <= currentPage+1)) return (
                      <button key={p} onClick={() => setCurrentPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                          currentPage === p ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}>{p}</button>
                    );
                    if (p === currentPage-2 || p === currentPage+2) return <span key={p} className="text-gray-400 text-xs">…</span>;
                    return null;
                  })}
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40 transition-colors">
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {showModal && selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            onClose={() => { setShowModal(false); setSelectedOrder(null); }}
          />
        )}
      </div>
    </div>
  );
};

/* ── Order Detail Modal ─────────────────────────────────────── */
const OrderDetailModal = ({ order, onClose }) => {
  const b     = getB(order.status);
  const pmCfg = PAYMENT_METHODS[order.payment_method];
  const bs    = bolsaStatus(order);
  const bolsaItems = (order.items || []).filter(i => isBolsaWeight(i.weight || i.product_weight));

  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
      style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={onClose}>
      <div className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
        onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-5 text-white flex items-start justify-between flex-shrink-0">
          <div>
            <div className="flex items-center flex-wrap gap-2 mb-1">
              <h2 className="text-xl font-bold font-mono">{order.order_number}</h2>
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-bold bg-white/20 text-white">
                <span className={`w-1.5 h-1.5 rounded-full ${b.dot}`} />{order.status}
              </span>
              {bs === 'con' && (
                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold bg-amber-400/30 text-amber-100 border border-amber-300/40">
                  🍬 Con B.C.
                </span>
              )}
            </div>
            <p className="text-white/70 text-xs">
              {new Date(order.created_at).toLocaleDateString('es-AR', { day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' })}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"><X size={22} /></button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5">
          {/* Cliente */}
          <div className="p-4 bg-gradient-to-br from-blue-50 to-violet-50 rounded-xl border-2 border-blue-100 flex items-start gap-4">
            <div className="p-2.5 bg-blue-500 rounded-xl shadow-md flex-shrink-0">
              <User className="text-white" size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase mb-1">Cliente</p>
              <p className="font-bold text-gray-900">{order.customer_name}</p>
              {order.customer_email && <p className="text-xs text-gray-500 mt-0.5">{order.customer_email}</p>}
              {order.customer_phone && <p className="text-xs text-gray-500">{order.customer_phone}</p>}
            </div>
          </div>

          {/* Medio de pago */}
          {pmCfg && (() => {
            const PmIcon = pmCfg.icon;
            return (
              <div className={`p-4 rounded-xl border-2 flex items-center gap-4 ${pmCfg.bg} ${pmCfg.border}`}>
                <div className={`p-2.5 rounded-xl flex-shrink-0 ${pmCfg.bg}`}>
                  <PmIcon size={20} className={pmCfg.text} />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase mb-0.5">Medio de Pago</p>
                  <p className={`font-bold ${pmCfg.text}`}>{pmCfg.label}</p>
                </div>
              </div>
            );
          })()}

          {/* Productos */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package size={17} className="text-blue-500" />
                <h3 className="font-bold text-gray-900">Productos ({order.items?.length || 0})</h3>
              </div>
              {bs !== null && (
                bs === 'con'
                  ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con B.Caramelo</span>
                  : <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.Caramelo</span>
              )}
            </div>
            <div className="space-y-2">
              {order.items?.map((item, idx) => (
                <div key={item.id || idx} className="p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-blue-300 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{item.product_name}</p>
                      <div className="flex items-center flex-wrap gap-1.5 mt-1">
                        <p className="text-xs text-gray-400 font-mono">SKU: {item.sku}</p>
                        <ItemBolsaBadge item={item} />
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-gray-500">{item.quantity} × ${parseFloat(item.unit_price).toLocaleString('es-AR')}</p>
                      <p className="text-lg font-bold text-blue-600">${parseFloat(item.subtotal).toLocaleString('es-AR')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totales */}
          <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-200">
              {order.discount > 0 && (
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-gray-500">Descuento</span>
                  <span className="font-semibold text-violet-600">−${parseFloat(order.discount).toLocaleString('es-AR')}</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="px-4 py-2.5 flex justify-between text-sm">
                  <span className="text-gray-500">IVA 21%</span>
                  <span className="font-semibold">${parseFloat(order.tax).toLocaleString('es-AR')}</span>
                </div>
              )}
              <div className="px-4 py-3 flex justify-between items-center bg-white">
                <span className="font-bold text-gray-900 text-base">Total</span>
                <span className="text-2xl font-bold text-blue-600">${parseFloat(order.total).toLocaleString('es-AR')}</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-xs font-bold text-gray-500 uppercase mb-1">Notas</p>
              <p className="text-sm text-gray-700 italic">"{order.notes}"</p>
            </div>
          )}
          {order.rejection_reason && (
            <div className="p-4 bg-red-50 rounded-xl border border-red-200">
              <p className="text-xs font-bold text-red-500 uppercase mb-1">Motivo de rechazo</p>
              <p className="text-sm text-red-700">{order.rejection_reason}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/50 flex-shrink-0 flex justify-end">
          <button onClick={onClose}
            className="px-6 py-2.5 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-semibold text-sm shadow-lg transition-all">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default SellerOrders;
import { useState, useEffect } from 'react';
import {
  ClipboardList, Search, Calendar, Package, Filter, Download,
  ChevronDown, ChevronRight, Clock, Play, CheckCircle, User, X,
  ChevronLeft, ChevronsLeft, ChevronsRight,
  Banknote, CreditCard, Building2
} from 'lucide-react';
import { factoryService } from '../../services/api';
import { logger } from '../../utils/logger';
import * as XLSX from 'xlsx';

// ─── Pago ─────────────────────────────────────────────────────
const PAYMENT_CFG = {
  EFECTIVO:      { label: 'Efectivo',      icon: Banknote,   bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  CHEQUE:        { label: 'Cheque',        icon: CreditCard, bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200'  },
  TRANSFERENCIA: { label: 'Transferencia', icon: Building2,  bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200'    },
};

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

// ─── B.Caramelo ───────────────────────────────────────────────
const BOLSA_WEIGHTS = ['4kg', '8kg', '16kg'];
const isBolsaWeight = (w) => w && BOLSA_WEIGHTS.some(bw => w.toLowerCase().replace(/\s/g, '').includes(bw));

const ItemBolsaBadge = ({ item }) => {
  if (!isBolsaWeight(item.weight || item.product_weight)) return null;
  return item.bolsa_caramelo === true || item.bolsa_caramelo === 1
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 B.Caramelo</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};

function orderBolsaStatus(order) {
  const items    = order.items || [];
  const eligible = items.filter(i => isBolsaWeight(i.weight || i.product_weight));
  if (!eligible.length) return null;
  return eligible.some(i => i.bolsa_caramelo === true || i.bolsa_caramelo === 1) ? 'con' : 'sin';
}

// ─────────────────────────────────────────────────────────────

const FactoryOrders = () => {
  const [orders, setOrders]               = useState([]);
  const [loading, setLoading]             = useState(true);
  const [searchTerm, setSearchTerm]       = useState('');
  const [filterStatus, setFilterStatus]   = useState('all');
  const [expandedRow, setExpandedRow]     = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortConfig, setSortConfig]       = useState({ key: 'created_at', direction: 'desc' });
  const [currentPage, setCurrentPage]     = useState(1);
  const [dateFilterType, setDateFilterType] = useState('created');
  const [startDate, setStartDate]         = useState('');
  const [endDate, setEndDate]             = useState('');
  const [showFilters, setShowFilters]     = useState(false);
  const itemsPerPage = 15;

  useEffect(() => { loadOrders(); }, []);
  useEffect(() => { setCurrentPage(1); }, [searchTerm, filterStatus, startDate, endDate, dateFilterType]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await factoryService.getProductionOrders({ page: 1, limit: 1000 });
      setOrders(data.productionOrders || []);
    } catch (error) {
      logger.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (status) => ({
    PENDING:     { label: 'Pendiente',     bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   icon: Clock       },
    IN_PROGRESS: { label: 'En Producción', bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400',    icon: Play        },
    COMPLETED:   { label: 'Completado',    bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', icon: CheckCircle },
  }[status] || { label: 'Pendiente', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', icon: Clock });

  const filterByDateRange = (order) => {
    if (!startDate && !endDate) return true;
    if (dateFilterType === 'started' && !order.started_at) return false;
    const orderDate = new Date(dateFilterType === 'created' ? order.created_at : order.started_at);
    if (startDate && endDate) {
      const end = new Date(endDate); end.setHours(23,59,59,999);
      return orderDate >= new Date(startDate) && orderDate <= end;
    }
    if (startDate) return orderDate >= new Date(startDate);
    if (endDate) { const end = new Date(endDate); end.setHours(23,59,59,999); return orderDate <= end; }
    return true;
  };

  const filteredOrders = orders
    .filter(o =>
      o.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter(o => filterStatus === 'all' || o.status === filterStatus)
    .filter(filterByDateRange)
    .sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key];
      return sortConfig.direction === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });

  const totalPages      = Math.ceil(filteredOrders.length / itemsPerPage);
  const startIndex      = (currentPage - 1) * itemsPerPage;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

  const handleSort = (key) => setSortConfig({ key, direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc' });
  const clearFilters = () => { setSearchTerm(''); setStartDate(''); setEndDate(''); setFilterStatus('all'); };
  const hasFilters = searchTerm || startDate || endDate || filterStatus !== 'all';

  const handleExportExcel = () => {
    const ordersData = filteredOrders.map(o => ({
      'N° Orden':   o.order_number,
      'Cliente':    o.customer_name,
      'Email':      o.customer_email || '-',
      'Productos':  o.item_count || 0,
      'Estado':     o.status,
      'Pago':       PAYMENT_CFG[o.payment_method]?.label || o.payment_method || '-',
      'B.Caramelo': (() => { const s = orderBolsaStatus(o); return s === 'con' ? 'Con' : s === 'sin' ? 'Sin' : 'No aplica'; })(),
      'Creada':     new Date(o.created_at).toLocaleDateString('es-AR'),
      'Iniciada':   o.started_at   ? new Date(o.started_at).toLocaleDateString('es-AR')   : '-',
      'Completada': o.completed_at ? new Date(o.completed_at).toLocaleDateString('es-AR') : '-',
    }));
    const summaryData = [
      { 'Métrica': 'Total',          'Valor': filteredOrders.length },
      { 'Métrica': 'Pendientes',     'Valor': filteredOrders.filter(o => o.status === 'PENDING').length },
      { 'Métrica': 'En Producción',  'Valor': filteredOrders.filter(o => o.status === 'IN_PROGRESS').length },
      { 'Métrica': 'Completadas',    'Valor': filteredOrders.filter(o => o.status === 'COMPLETED').length },
      { 'Métrica': 'Con B.Caramelo', 'Valor': filteredOrders.filter(o => orderBolsaStatus(o) === 'con').length },
      { 'Métrica': 'Fecha Reporte',  'Valor': new Date().toLocaleString('es-AR') },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'Resumen');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ordersData),  'Órdenes');
    XLSX.writeFile(wb, `Ordenes_Produccion_${startDate||'Todas'}_${endDate||new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const SortableCol = ({ col, label }) => (
    <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase cursor-pointer hover:bg-gray-100 transition-colors"
      onClick={() => handleSort(col)}>
      <div className="flex items-center gap-1">
        <span>{label}</span>
        {sortConfig.key === col && (
          <ChevronDown size={13} className={`transition-transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} />
        )}
      </div>
    </th>
  );

  const renderTimeline = (order) => {
    const steps = [
      { label: 'Creada',        date: order.created_at,   color: 'violet',  icon: Calendar,    done: true                },
      { label: 'En Producción', date: order.started_at,   color: 'blue',    icon: Play,        done: !!order.started_at  },
      { label: 'Completada',    date: order.completed_at, color: 'emerald', icon: CheckCircle, done: !!order.completed_at },
    ];
    const colorMap = {
      violet:  { ring: 'border-violet-500',  bg: 'bg-violet-100',  icon: 'text-violet-600',  bar: 'bg-violet-400'  },
      blue:    { ring: 'border-blue-500',    bg: 'bg-blue-100',    icon: 'text-blue-600',    bar: 'bg-blue-400'    },
      emerald: { ring: 'border-emerald-500', bg: 'bg-emerald-100', icon: 'text-emerald-600', bar: 'bg-emerald-400' },
    };
    return (
      <div className="flex items-start justify-between py-3">
        {steps.map((step, idx) => {
          const c = step.done ? colorMap[step.color] : { ring: 'border-gray-300', bg: 'bg-gray-100', icon: 'text-gray-400', bar: 'bg-gray-200' };
          return (
            <div key={step.label} className="flex items-start flex-1">
              <div className="flex flex-col items-center flex-shrink-0">
                <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${c.bg} ${c.ring}`}>
                  <step.icon size={17} className={c.icon} />
                </div>
                <p className={`text-[10px] font-semibold mt-1.5 text-center ${step.done ? 'text-gray-800' : 'text-gray-400'}`}>{step.label}</p>
                {step.date && (
                  <p className="text-[9px] text-gray-400 mt-0.5 text-center">
                    {new Date(step.date).toLocaleDateString('es-AR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                  </p>
                )}
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mt-5 mx-1 ${steps[idx+1].done ? colorMap[steps[idx+1].color].bar : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-4">

        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl shadow-xl p-6 sm:p-8 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-1">Historial de Órdenes</h1>
              <p className="text-violet-200 text-sm">{filteredOrders.length} orden{filteredOrders.length !== 1 ? 'es' : ''} encontrada{filteredOrders.length !== 1 ? 's' : ''}</p>
            </div>
            <div className="hidden sm:flex p-3 bg-white/20 rounded-xl"><ClipboardList size={36} /></div>
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <button className="w-full flex items-center justify-between px-5 py-4 sm:hidden hover:bg-gray-50 transition-colors"
            onClick={() => setShowFilters(!showFilters)}>
            <div className="flex items-center gap-2">
              <Filter size={17} className="text-violet-500" />
              <span className="font-semibold text-gray-800 text-sm">Filtros</span>
              {hasFilters && <span className="w-2 h-2 bg-violet-500 rounded-full" />}
            </div>
            <ChevronDown size={17} className={`text-gray-400 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>

          <div className={`px-5 pb-5 ${showFilters ? 'block' : 'hidden sm:block'} pt-3 sm:pt-5`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar por orden o cliente..."
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm" />
              </div>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-violet-400 text-sm font-medium bg-white">
                <option value="all">Todos los estados</option>
                <option value="PENDING">⏱️ Pendiente</option>
                <option value="IN_PROGRESS">🏭 En Producción</option>
                <option value="COMPLETED">✅ Completado</option>
              </select>
            </div>

            <div className="border-t border-gray-100 pt-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Buscar por</label>
                <select value={dateFilterType} onChange={e => setDateFilterType(e.target.value)}
                  className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-xs font-medium bg-white">
                  <option value="created">📅 Fecha creación</option>
                  <option value="started">🏭 Fecha producción</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Desde</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                  <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5">Hasta</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                  <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-sm" />
                </div>
              </div>
              <div className="flex items-end">
                <button onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-sm font-semibold transition-all">
                  Limpiar fechas
                </button>
              </div>
            </div>

            {(startDate || endDate) && (
              <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                <Filter size={13} className="text-blue-500" />
                <span>
                  Filtrando por <span className="font-semibold text-blue-600">{dateFilterType === 'created' ? 'fecha de creación' : 'fecha de producción'}</span>
                  {startDate && endDate && <> del <span className="font-semibold">{new Date(startDate+'T00:00').toLocaleDateString('es-AR')}</span> al <span className="font-semibold">{new Date(endDate+'T00:00').toLocaleDateString('es-AR')}</span></>}
                  {startDate && !endDate && <> desde el <span className="font-semibold">{new Date(startDate+'T00:00').toLocaleDateString('es-AR')}</span></>}
                  {!startDate && endDate && <> hasta el <span className="font-semibold">{new Date(endDate+'T00:00').toLocaleDateString('es-AR')}</span></>}
                </span>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              {hasFilters && (
                <button onClick={clearFilters} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors">
                  <X size={13} />Limpiar todos los filtros
                </button>
              )}
              <button onClick={handleExportExcel}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md active:scale-95 sm:ml-auto">
                <Download size={16} /><span>Exportar Excel ({filteredOrders.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tabla */}
        {loading ? (
          <div className="bg-white rounded-2xl p-16 text-center border border-gray-100">
            <div className="relative w-14 h-14 mx-auto mb-4">
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
            </div>
            <p className="text-gray-400 text-sm">Cargando órdenes...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl p-16 text-center border border-gray-100">
            <ClipboardList className="mx-auto text-gray-200 mb-3" size={52} />
            <p className="text-lg font-semibold text-gray-800 mb-1">Sin órdenes</p>
            <p className="text-sm text-gray-400 mb-4">
              {hasFilters ? 'Sin resultados con los filtros aplicados' : 'No hay órdenes de producción disponibles'}
            </p>
            {hasFilters && (
              <button onClick={clearFilters} className="px-5 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold shadow-md">
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full" style={{ minWidth: '800px' }}>
                  <thead className="bg-gradient-to-r from-violet-50 to-blue-50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-3.5 w-10" />
                      <SortableCol col="order_number"  label="Orden"   />
                      <SortableCol col="customer_name" label="Cliente" />
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Prods.</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase hidden md:table-cell">Pago</th>
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase hidden lg:table-cell">B.Caramelo</th>
                      <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Estado</th>
                      <SortableCol col="created_at" label="Creada"   />
                      <SortableCol col="started_at" label="Iniciada" />
                      <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Ver</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedOrders.map(order => {
                      const sc     = getStatusConfig(order.status);
                      const ScIcon = sc.icon;
                      const isExp  = expandedRow === order.id;
                      const bs     = orderBolsaStatus(order);
                      return (
                        <>
                          <tr key={order.id} className="hover:bg-violet-50/20 transition-colors">
                            <td className="px-5 py-3.5">
                              <button onClick={() => setExpandedRow(isExp ? null : order.id)}
                                className="p-1 hover:bg-gray-200 rounded-lg transition-colors">
                                {isExp ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                              </button>
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="font-mono font-bold text-violet-600 text-sm">{order.order_number}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-gray-900 text-sm">{order.customer_name}</p>
                              {order.customer_email && <p className="text-xs text-gray-400 truncate max-w-[150px]">{order.customer_email}</p>}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs font-bold">
                                <Package size={11} />{order.item_count || 0}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 hidden md:table-cell">
                              <PaymentBadge method={order.payment_method} />
                            </td>
                            <td className="px-5 py-3.5 text-center hidden lg:table-cell">
                              {bs === 'con'
                                ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con</span>
                                : bs === 'sin'
                                  ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>
                                  : <span className="text-xs text-gray-300">—</span>}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${sc.bg} ${sc.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${sc.dot}`} />
                                <ScIcon size={11} />{sc.label}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString('es-AR', { day:'2-digit', month:'short', year:'numeric' })}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              <span className="text-xs text-gray-500">
                                {order.started_at
                                  ? new Date(order.started_at).toLocaleDateString('es-AR', { day:'2-digit', month:'short', year:'numeric' })
                                  : <span className="text-gray-300">—</span>}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <button onClick={() => { setSelectedOrder(order); setShowDetailModal(true); }}
                                className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg text-xs font-bold transition-colors">
                                Detalles
                              </button>
                            </td>
                          </tr>

                          {isExp && (
                            <tr key={`${order.id}-exp`} className="bg-violet-50/20">
                              <td colSpan={10} className="px-8 py-4">
                                <div className="flex items-center justify-between mb-2">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase">Timeline</p>
                                  <div className="flex items-center gap-2">
                                    <div className="md:hidden"><PaymentBadge method={order.payment_method} /></div>
                                    {bs === 'con'
                                      ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con B.C.</span>
                                      : bs === 'sin'
                                        ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>
                                        : null}
                                  </div>
                                </div>
                                {renderTimeline(order)}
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
              <div className="bg-white rounded-2xl border border-gray-100 px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
                <p className="text-xs text-gray-500">
                  <span className="font-semibold">{startIndex+1}</span>–<span className="font-semibold">{Math.min(startIndex+itemsPerPage, filteredOrders.length)}</span> de <span className="font-semibold">{filteredOrders.length}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronsLeft size={16} /></button>
                  <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronLeft size={16} /></button>
                  {[...Array(totalPages)].map((_, i) => {
                    const p = i+1;
                    if (p === 1 || p === totalPages || (p >= currentPage-2 && p <= currentPage+2))
                      return <button key={p} onClick={() => setCurrentPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                          currentPage === p ? 'bg-gradient-to-r from-violet-500 to-violet-600 text-white shadow-md' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}>{p}</button>;
                    if (p === currentPage - 3 || p === currentPage + 3)
                      return <span key={p} className="text-gray-400 text-xs">…</span>;
                    return null;
                  })}
                  <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronDown className="rotate-[-90deg]" size={16} /></button>
                  <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-40"><ChevronsRight size={16} /></button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Detail Modal */}
        {showDetailModal && selectedOrder && (
          <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => setShowDetailModal(false)}>
            <div className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
              onClick={e => e.stopPropagation()}>
              <div className="flex justify-center pt-3 sm:hidden flex-shrink-0"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>

              {/* Header modal */}
              <div className="bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-5 text-white flex items-start justify-between flex-shrink-0">
                <div>
                  <div className="flex items-center flex-wrap gap-2 mb-0.5">
                    <h2 className="text-xl font-bold font-mono">{selectedOrder.order_number}</h2>
                    {orderBolsaStatus(selectedOrder) === 'con' && (
                      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-400/30 text-amber-100 border border-amber-300/40">🍬 Con B.C.</span>
                    )}
                  </div>
                  <p className="flex items-center gap-2 text-violet-200 text-sm"><User size={14} />{selectedOrder.customer_name}</p>
                </div>
                <button onClick={() => setShowDetailModal(false)} className="p-1.5 hover:bg-white/20 rounded-lg"><X size={20} /></button>
              </div>

              <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5">

                {/* Pago */}
                {selectedOrder.payment_method && (() => {
                  const cfg = PAYMENT_CFG[selectedOrder.payment_method];
                  if (!cfg) return null;
                  const PmIcon = cfg.icon;
                  return (
                    <div className={`p-4 rounded-xl border-2 flex items-center gap-4 ${cfg.bg} ${cfg.border}`}>
                      <div className="p-2.5 rounded-xl bg-white/60 flex-shrink-0"><PmIcon size={20} className={cfg.text} /></div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Medio de Pago</p>
                        <p className={`font-bold ${cfg.text}`}>{cfg.label}</p>
                      </div>
                    </div>
                  );
                })()}

                {/* Timeline */}
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Timeline de Producción</p>
                  {renderTimeline(selectedOrder)}
                </div>

                {/* Productos con B.Caramelo */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Productos ({selectedOrder.items?.length || 0})</p>
                    {(() => {
                      const bs = orderBolsaStatus(selectedOrder);
                      return bs !== null && (
                        bs === 'con'
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con B.Caramelo</span>
                          : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.Caramelo</span>
                      );
                    })()}
                  </div>
                  <div className="space-y-2">
                    {selectedOrder.items?.length > 0 ? selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{item.product_name}</p>
                          <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                            <p className="text-xs text-gray-400 font-mono">{item.sku}</p>
                            <ItemBolsaBadge item={item} />
                          </div>
                        </div>
                        <span className="text-xl font-bold text-violet-600 ml-3">×{item.quantity}</span>
                      </div>
                    )) : <p className="text-center text-sm text-gray-400 py-4">Sin productos disponibles</p>}
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Notas</p>
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                      <p className="text-sm text-gray-700">{selectedOrder.notes}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/50 flex-shrink-0 flex justify-end">
                <button onClick={() => setShowDetailModal(false)}
                  className="px-6 py-2.5 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-semibold text-sm shadow-md transition-all">
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FactoryOrders;
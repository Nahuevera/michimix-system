import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Factory, Search, Filter, Clock, Play, CheckCircle, Package,
  User, Calendar, ChevronDown, ChevronRight, X, AlertCircle
} from 'lucide-react';
import { factoryService } from '../../services/api';
import { logger } from '../../utils/logger';

// ─── B.Caramelo ───────────────────────────────────────────────
const BOLSA_WEIGHTS = ['4kg', '8kg', '16kg'];
const isBolsaWeight = (w) => w && BOLSA_WEIGHTS.some(bw => w.toLowerCase().replace(/\s/g, '').includes(bw));

const ItemBolsaBadge = ({ item }) => {
  if (!isBolsaWeight(item.weight || item.product_weight)) return null;
  return item.bolsa_caramelo === true || item.bolsa_caramelo === 1
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 B.Caramelo</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};

// ─────────────────────────────────────────────────────────────

const FactoryProductionTable = () => {
  const [searchParams, setSearchParams]   = useSearchParams();
  const [orders, setOrders]               = useState([]);
  const [loading, setLoading]             = useState(true);
  const [filterStatus, setFilterStatus]   = useState(searchParams.get('status') || 'IN_PROGRESS');
  const [searchTerm, setSearchTerm]       = useState('');
  const [expandedRow, setExpandedRow]     = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [toast, setToast]                 = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(null);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  useEffect(() => {
    if (searchParams.get('status')) setFilterStatus(searchParams.get('status'));
  }, [searchParams]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      if (filterStatus !== 'all') params.status = filterStatus;
      const data = await factoryService.getProductionOrders(params);
      setOrders(data.productionOrders || []);
    } catch (error) {
      logger.error('Error loading orders:', error);
      showToast('Error al cargar órdenes', 'error');
    } finally { setLoading(false); }
  };

  const handleCompleteProduction = async (orderId) => {
    try {
      setActionLoading(orderId);
      setShowConfirmModal(null);
      await factoryService.completeProduction(orderId);
      showToast('Producción completada exitosamente', 'success');
      await loadOrders();
    } catch (error) {
      logger.error('Error completing production:', error);
      showToast(error.response?.data?.error || 'Error al completar producción', 'error');
    } finally { setActionLoading(null); }
  };

  const filteredOrders = orders.filter(o =>
    o.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    o.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => ({
    PENDING:     { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   label: 'Pendiente'     },
    IN_PROGRESS: { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400',    label: 'En Producción' },
    COMPLETED:   { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400', label: 'Completada'    },
  }[status] || { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400', label: 'Pendiente' });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-14 h-14 mx-auto mb-4">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          </div>
          <p className="text-gray-400 text-sm">Cargando órdenes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-4">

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

        {/* Confirm Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={() => setShowConfirmModal(null)}>
            <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
              onClick={e => e.stopPropagation()}>
              <div className="flex justify-center pt-3 sm:hidden"><div className="w-10 h-1 bg-gray-300 rounded-full" /></div>
              <div className="p-7 sm:p-8 text-center">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5">
                  <CheckCircle className="text-emerald-500" size={30} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Completar Producción</h3>
                <p className="text-gray-500 text-sm mb-1">¿Confirmar que la producción fue completada?</p>
                <p className="font-mono font-bold text-violet-600 mb-5">{showConfirmModal.order_number}</p>
                <div className="flex gap-3">
                  <button onClick={() => setShowConfirmModal(null)}
                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm">Cancelar</button>
                  <button onClick={() => handleCompleteProduction(showConfirmModal.id)}
                    className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-bold text-sm shadow-lg">
                    Confirmar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-violet-600 rounded-2xl shadow-xl p-6 sm:p-8 text-white">
          <h1 className="text-2xl sm:text-3xl font-bold mb-1">Órdenes en Producción 🏭</h1>
          <p className="text-blue-100 text-sm">
            {filteredOrders.length} orden{filteredOrders.length !== 1 ? 'es' : ''} activa{filteredOrders.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por orden o cliente..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-sm" />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-400 flex-shrink-0" />
              <select value={filterStatus}
                onChange={e => { setFilterStatus(e.target.value); setSearchParams(e.target.value !== 'all' ? { status: e.target.value } : {}); }}
                className="w-full sm:w-auto px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-400 text-sm font-medium bg-white">
                <option value="all">Todos</option>
                <option value="PENDING">⏱️ Pendientes</option>
                <option value="IN_PROGRESS">🏭 En Producción</option>
                <option value="COMPLETED">✅ Completadas</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 bg-gradient-to-r from-blue-50 to-violet-50 border-b border-blue-200 flex items-center gap-2">
            <Factory size={18} className="text-blue-500" />
            <div>
              <p className="font-bold text-gray-900">Órdenes Activas</p>
              <p className="text-xs text-gray-400">Órdenes en proceso de fabricación</p>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Factory className="mx-auto text-gray-200 mb-4" size={52} />
              <p className="text-lg font-semibold text-gray-800 mb-1">Sin órdenes en producción</p>
              <p className="text-sm text-gray-400">
                {searchTerm ? `Sin resultados para "${searchTerm}"` : 'Las órdenes iniciadas aparecerán aquí'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" style={{ minWidth: '700px' }}>
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3.5 w-10" />
                    <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">N° Orden</th>
                    <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Cliente</th>
                    <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Prods.</th>
                    <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Estado</th>
                    <th className="px-5 py-3.5 text-left text-xs font-bold text-gray-600 uppercase">Iniciada</th>
                    <th className="px-5 py-3.5 text-center text-xs font-bold text-gray-600 uppercase">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map(order => {
                    const sb    = getStatusBadge(order.status);
                    const isExp = expandedRow === order.id;
                    return (
                      <>
                        <tr key={order.id} className="hover:bg-blue-50/20 transition-colors">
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
                          <td className="px-5 py-3.5 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs font-bold">
                              <Package size={11} />{order.item_count || order.items?.length || 0}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${sb.bg} ${sb.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${sb.dot}`} />{sb.label}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="text-xs text-gray-500">
                              {order.started_at
                                ? new Date(order.started_at).toLocaleString('es-AR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })
                                : <span className="text-gray-300">—</span>}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            {order.status === 'IN_PROGRESS' && (
                              <button onClick={() => setShowConfirmModal(order)} disabled={actionLoading === order.id}
                                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-lg text-sm font-bold shadow-md transition-all disabled:opacity-50 active:scale-95 mx-auto">
                                {actionLoading === order.id
                                  ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                  : <><CheckCircle size={14} /><span className="hidden sm:inline">Completar</span></>}
                              </button>
                            )}
                            {order.status === 'COMPLETED' && (
                              <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-xs">
                                <CheckCircle size={14} />Completada
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Expanded row con B.Caramelo por item */}
                        {isExp && (
                          <tr key={`${order.id}-exp`} className="bg-blue-50/20">
                            <td colSpan={7} className="px-6 py-5">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Productos */}
                                <div>
                                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-2 flex items-center gap-1.5">
                                    <Package size={12} className="text-blue-500" />Productos en fabricación
                                  </p>
                                  <div className="space-y-2">
                                    {order.items?.length > 0 ? order.items.map((item, idx) => (
                                      <div key={idx} className="bg-white p-3 rounded-xl border border-blue-200">
                                        <div className="flex justify-between items-start">
                                          <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-gray-900 text-sm">{item.product_name}</p>
                                            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                                              <p className="text-xs text-gray-400 font-mono">SKU: {item.sku}</p>
                                              <ItemBolsaBadge item={item} />
                                            </div>
                                          </div>
                                          <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-bold ml-2 flex-shrink-0">{item.quantity} u.</span>
                                        </div>
                                      </div>
                                    )) : <p className="text-xs text-gray-400 italic">Sin productos</p>}
                                  </div>
                                </div>

                                {/* Timeline compacta */}
                                <div>
                                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Timeline</p>
                                  <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-3">
                                    {[
                                      { label: 'Creada',     date: order.created_at,   icon: Calendar,    color: 'bg-violet-100 text-violet-600'   },
                                      { label: 'Iniciada',   date: order.started_at,   icon: Play,        color: 'bg-blue-100 text-blue-600'       },
                                      { label: 'Completada', date: order.completed_at, icon: CheckCircle, color: 'bg-emerald-100 text-emerald-600' },
                                    ].filter(s => s.date).map(step => (
                                      <div key={step.label} className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${step.color}`}>
                                          <step.icon size={14} />
                                        </div>
                                        <div>
                                          <p className="text-[10px] font-bold text-gray-400 uppercase">{step.label}</p>
                                          <p className="text-xs font-semibold text-gray-800">{new Date(step.date).toLocaleString('es-AR')}</p>
                                        </div>
                                      </div>
                                    ))}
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
          )}
        </div>
      </div>
    </div>
  );
};

export default FactoryProductionTable;
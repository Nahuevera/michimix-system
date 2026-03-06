import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Factory, Play, CheckCircle, Package, ChevronDown, ChevronRight,
  Calendar, User, Hash, AlertCircle, X
} from 'lucide-react';
import { factoryService } from '../../services/api';
import { logger } from '../../utils/logger';
import { useNotifications } from '../../contexts/NotificationContext';

// ─── B.Caramelo ───────────────────────────────────────────────────────────────
const BOLSA_WEIGHTS = ['4kg', '8kg', '16kg'];
const isBolsaWeight = (w) => w && BOLSA_WEIGHTS.some(bw => w.toLowerCase().replace(/\s/g,'').includes(bw));

const ItemBolsaBadge = ({ item }) => {
  if (!isBolsaWeight(item.weight || item.product_weight)) return null;
  return item.bolsa_caramelo === true || item.bolsa_caramelo === 1
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 B.Caramelo</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};

function orderBolsaStatus(order) {
  const eligible = (order.items || []).filter(i => isBolsaWeight(i.weight || i.product_weight));
  if (!eligible.length) return null;
  return eligible.some(i => i.bolsa_caramelo === true || i.bolsa_caramelo === 1) ? 'con' : 'sin';
}

const OrderBolsaBadge = ({ order, size = 'sm' }) => {
  const bs = orderBolsaStatus(order);
  if (bs === null) return null;
  return bs === 'con'
    ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con B.C.</span>
    : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>;
};
// ─────────────────────────────────────────────────────────────────────────────

const FactoryDashboardTable = () => {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [loading, setLoading]               = useState(true);
  const [stats, setStats]                   = useState({ pendingOrders: 0, inProduction: 0, completedToday: 0 });
  const [approvedOrders, setApprovedOrders] = useState([]);
  const [expandedRow, setExpandedRow]       = useState(null);
  const [actionLoading, setActionLoading]   = useState(null);
  const [toast, setToast]                   = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [pendingData, inProgressData, completedData] = await Promise.all([
        factoryService.getProductionOrders({ page: 1, limit: 100, status: 'PENDING'     }),
        factoryService.getProductionOrders({ page: 1, limit: 100, status: 'IN_PROGRESS' }),
        factoryService.getProductionOrders({ page: 1, limit: 100, status: 'COMPLETED'   }),
      ]);
      const today = new Date(new Date().setHours(0,0,0,0));
      const completedToday = completedData.productionOrders.filter(o => new Date(o.completed_at) >= today);
      setStats({
        pendingOrders:  pendingData.productionOrders.length,
        inProduction:   inProgressData.productionOrders.length,
        completedToday: completedToday.length,
      });
      setApprovedOrders(pendingData.productionOrders);
    } catch (error) {
      logger.error('Error loading data:', error);
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleStartProduction = async (orderId) => {
    try {
      setActionLoading(orderId);
      setShowConfirmModal(null);
      await factoryService.startProduction(orderId);
      showToast('Producción iniciada exitosamente', 'success');
      await loadData();
    } catch (error) {
      logger.error('Error starting production:', error);
      showToast(error.response?.data?.error || 'Error al iniciar producción', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-14 h-14 mx-auto mb-5">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
          </div>
          <p className="text-gray-400 text-sm font-medium">Cargando órdenes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-5">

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
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5">
                  <Play className="text-blue-500" size={30} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Iniciar Producción</h3>
                <p className="text-gray-500 text-sm mb-1">¿Confirmar inicio de esta orden?</p>
                <p className="font-mono font-bold text-violet-600 mb-2">{showConfirmModal.order_number}</p>
                {/* B.Caramelo en el modal de confirmación */}
                <div className="mb-5"><OrderBolsaBadge order={showConfirmModal} /></div>
                <div className="flex gap-3">
                  <button onClick={() => setShowConfirmModal(null)}
                    className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold text-sm transition-all">Cancelar</button>
                  <button onClick={() => handleStartProduction(showConfirmModal.id)}
                    className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-bold text-sm shadow-lg transition-all">
                    Confirmar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl shadow-xl p-6 sm:p-8 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-1">Panel de Producción 🏭</h1>
              <p className="text-violet-200 text-sm sm:text-base">
                {stats.pendingOrders > 0
                  ? `${stats.pendingOrders} orden${stats.pendingOrders !== 1 ? 'es' : ''} lista${stats.pendingOrders !== 1 ? 's' : ''} para iniciar`
                  : '¡Sin órdenes pendientes de inicio!'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'Listas para Iniciar', value: stats.pendingOrders,  bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700',   sub: 'Aprobadas pendientes', icon: <AlertCircle className="text-amber-500" size={36} /> },
            { label: 'En Producción',        value: stats.inProduction,   bg: 'bg-blue-50',    border: 'border-blue-200',    text: 'text-blue-700',    sub: 'Click para ver →',     icon: <Factory className="text-blue-500" size={36} />,      onClick: () => navigate('/factory/production?status=IN_PROGRESS') },
            { label: 'Completadas Hoy',      value: stats.completedToday, bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', sub: 'Finalizadas hoy',       icon: <CheckCircle className="text-emerald-500" size={36} /> },
          ].map(({ label, value, bg, border, text, sub, icon, onClick }) => (
            <div key={label}
              className={`${bg} rounded-xl p-5 border-2 ${border} hover:shadow-md transition-all ${onClick ? 'cursor-pointer active:scale-95' : ''}`}
              onClick={onClick}>
              <div className="flex items-center justify-between mb-1">
                <div>
                  <p className={`text-xs font-bold uppercase ${text} mb-0.5`}>{label}</p>
                  <p className={`text-4xl font-bold ${text}`}>{value}</p>
                </div>
                {icon}
              </div>
              <p className={`text-xs ${text} mt-1`}>{sub}</p>
            </div>
          ))}
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 bg-gradient-to-r from-amber-50 to-orange-50 border-b-2 border-amber-200">
            <div className="flex items-center gap-2">
              <AlertCircle size={20} className="text-amber-500 flex-shrink-0" />
              <div>
                <h2 className="font-bold text-gray-900">Órdenes Listas para Iniciar</h2>
                <p className="text-xs text-gray-500 mt-0.5">Aprobadas y esperando inicio de producción</p>
              </div>
            </div>
          </div>

          {approvedOrders.length === 0 ? (
            <div className="text-center py-16 px-4">
              <CheckCircle className="mx-auto text-emerald-200 mb-4" size={56} />
              <p className="text-lg font-semibold text-gray-800 mb-1">¡Todo al día!</p>
              <p className="text-sm text-gray-400 mb-5">No hay órdenes pendientes de inicio</p>
              <button onClick={() => navigate('/factory/production')}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all">
                Ver Producción Activa
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" style={{ minWidth: '700px' }}>
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-4 w-10" />
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">N° Orden</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Cliente</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Prods.</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase hidden sm:table-cell">B.Caramelo</th>
                    <th className="px-5 py-4 text-right text-xs font-bold text-gray-600 uppercase">Total</th>
                    <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase">Aprobada</th>
                    <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {approvedOrders.map(order => {
                    const isExp = expandedRow === order.id;
                    const bs    = orderBolsaStatus(order);
                    return (
                      <>
                        <tr key={order.id} className="hover:bg-amber-50/30 transition-colors">
                          <td className="px-5 py-4">
                            <button onClick={() => setExpandedRow(isExp ? null : order.id)}
                              className="p-1 hover:bg-gray-200 rounded-lg transition-colors">
                              {isExp ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-mono font-bold text-violet-600 text-sm">{order.order_number}</span>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900 text-sm">{order.customer_name}</p>
                            {order.customer_email && <p className="text-xs text-gray-400 truncate max-w-[150px]">{order.customer_email}</p>}
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-violet-100 text-violet-700 rounded-full text-xs font-bold">
                              <Package size={12} />{order.item_count || order.items?.length || 0}
                            </span>
                          </td>
                          {/* B.Caramelo columna */}
                          <td className="px-5 py-4 text-center hidden sm:table-cell">
                            {bs === 'con'
                              ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">🍬 Con</span>
                              : bs === 'sin'
                                ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Sin B.C.</span>
                                : <span className="text-xs text-gray-300">—</span>}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <span className="font-bold text-gray-900 text-sm">${parseFloat(order.total).toLocaleString('es-AR')}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-xs text-gray-500">
                              {new Date(order.approved_at || order.updated_at).toLocaleString('es-AR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-center">
                              <button onClick={() => setShowConfirmModal(order)} disabled={actionLoading === order.id}
                                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-lg text-sm font-bold shadow-md transition-all disabled:opacity-50 active:scale-95">
                                {actionLoading === order.id
                                  ? <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                  : <><Play size={14} /><span className="hidden sm:inline">Iniciar</span></>}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded row: productos con ItemBolsaBadge + info orden */}
                        {isExp && (
                          <tr key={`${order.id}-exp`} className="bg-amber-50/30">
                            <td colSpan={8} className="px-6 py-5">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                {/* Productos */}
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1.5">
                                      <Package size={13} className="text-violet-500" />Productos a fabricar
                                    </h4>
                                    <OrderBolsaBadge order={order} />
                                  </div>
                                  <div className="space-y-2">
                                    {order.items?.length > 0 ? order.items.map((item, idx) => (
                                      <div key={idx} className="bg-white p-3 rounded-xl border border-violet-200">
                                        <div className="flex justify-between items-start">
                                          <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-gray-900 text-sm">{item.product_name}</p>
                                            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                                              <p className="text-xs text-gray-400 font-mono">SKU: {item.sku}</p>
                                              <ItemBolsaBadge item={item} />
                                            </div>
                                          </div>
                                          <span className="px-2.5 py-1 bg-violet-100 text-violet-700 rounded-full text-xs font-bold ml-2 flex-shrink-0">
                                            {item.quantity} u.
                                          </span>
                                        </div>
                                      </div>
                                    )) : <p className="text-xs text-gray-400 italic">Cargando productos...</p>}
                                  </div>
                                </div>

                                {/* Info orden */}
                                <div>
                                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Info de la Orden</h4>
                                  <div className="bg-white p-4 rounded-xl border border-amber-200 space-y-2 text-xs">
                                    <div className="flex items-center gap-2">
                                      <User size={13} className="text-amber-500 flex-shrink-0" />
                                      <span className="text-gray-500">Cliente:</span>
                                      <span className="font-semibold text-gray-800">{order.customer_name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Hash size={13} className="text-amber-500 flex-shrink-0" />
                                      <span className="text-gray-500">Teléfono:</span>
                                      <span className="text-gray-800">{order.customer_phone || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Calendar size={13} className="text-amber-500 flex-shrink-0" />
                                      <span className="text-gray-500">Aprobada:</span>
                                      <span className="text-gray-800">{new Date(order.approved_at || order.updated_at).toLocaleString('es-AR')}</span>
                                    </div>
                                    {order.admin_notes && (
                                      <div className="pt-2 border-t border-amber-100">
                                        <p className="text-gray-500 mb-0.5">Notas Admin:</p>
                                        <p className="text-gray-700 italic">"{order.admin_notes}"</p>
                                      </div>
                                    )}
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

export default FactoryDashboardTable;
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Factory,
  Play,
  CheckCircle,
  Package,
  ChevronDown,
  ChevronRight,
  Calendar,
  User,
  Hash,
  AlertCircle,
  X
} from 'lucide-react';
import { factoryService } from '../../services/api';
import { useNotifications } from '../../contexts/NotificationContext';

const FactoryDashboardTable = () => {
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingOrders: 0,
    inProduction: 0,
    completedToday: 0
  });
  const [approvedOrders, setApprovedOrders] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [toast, setToast] = useState(null); // ✅ NUEVO
  const [showConfirmModal, setShowConfirmModal] = useState(null); // ✅ NUEVO

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  // ✅ NUEVO: Función para mostrar toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    try {
      setLoading(true);

      // Órdenes PENDING (esperando ser iniciadas por Factory)
      const pendingData = await factoryService.getProductionOrders({ 
        page: 1, 
        limit: 100,
        status: 'PENDING'
      });

      // Órdenes EN PRODUCCIÓN (para stats)
      const inProgressData = await factoryService.getProductionOrders({ 
        page: 1, 
        limit: 100,
        status: 'IN_PROGRESS'
      });

      // Órdenes COMPLETADAS HOY (para stats)
      const completedData = await factoryService.getProductionOrders({ 
        page: 1, 
        limit: 100,
        status: 'COMPLETED'
      });

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const completedToday = completedData.productionOrders.filter(o => 
        new Date(o.completed_at) >= today
      );

      setStats({
        pendingOrders: pendingData.productionOrders.length,
        inProduction: inProgressData.productionOrders.length,
        completedToday: completedToday.length
      });

      setApprovedOrders(pendingData.productionOrders);

    } catch (error) {
      console.error('Error loading data:', error);
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ✅ MODIFICADO: Con toast y modal
  const handleStartProduction = async (orderId) => {
    try {
      setActionLoading(orderId);
      setShowConfirmModal(null);
      
      await factoryService.startProduction(orderId);
      
      showToast('Producción iniciada exitosamente', 'success');
      await loadData();
      
    } catch (error) {
      console.error('Error starting production:', error);
      showToast(error.response?.data?.error || 'Error al iniciar producción', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Cargando órdenes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ✅ NUEVO: Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-in`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
      )}

      {/* ✅ NUEVO: Modal de Confirmación */}
      {showConfirmModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center p-4 z-50"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
          onClick={() => setShowConfirmModal(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Play className="text-blue-600" size={32} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Iniciar Producción</h3>
              <p className="text-gray-600 mb-2">¿Confirmar el inicio de producción de esta orden?</p>
              <p className="text-sm text-gray-500 mb-6 font-mono">
                {showConfirmModal.order_number}
              </p>

              <div className="flex space-x-3">
                <button 
                  onClick={() => setShowConfirmModal(null)} 
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => handleStartProduction(showConfirmModal.id)} 
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-semibold shadow-lg transition-all"
                >
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl shadow-xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Panel de Producción 🏭</h1>
        <p className="text-purple-100 text-lg">
          {stats.pendingOrders > 0 
            ? `${stats.pendingOrders} orden${stats.pendingOrders !== 1 ? 'es' : ''} lista${stats.pendingOrders !== 1 ? 's' : ''} para iniciar producción`
            : '¡Sin órdenes pendientes de inicio!'
          }
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-yellow-50 rounded-xl p-6 border-2 border-yellow-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm text-yellow-600 font-semibold mb-1">Listas para Iniciar</p>
              <p className="text-4xl font-bold text-yellow-700">{stats.pendingOrders}</p>
            </div>
            <AlertCircle className="text-yellow-600" size={48} />
          </div>
          <p className="text-xs text-yellow-600 mt-2">Órdenes aprobadas pendientes de inicio</p>
        </div>

        <div className="bg-blue-50 rounded-xl p-6 border-2 border-blue-200 hover:shadow-lg transition-shadow cursor-pointer"
             onClick={() => navigate('/factory/production?status=IN_PROGRESS')}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm text-blue-600 font-semibold mb-1">En Producción</p>
              <p className="text-4xl font-bold text-blue-700">{stats.inProduction}</p>
            </div>
            <Factory className="text-blue-600" size={48} />
          </div>
          <p className="text-xs text-blue-600 mt-2">Click para ver →</p>
        </div>

        <div className="bg-green-50 rounded-xl p-6 border-2 border-green-200 hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm text-green-600 font-semibold mb-1">Completadas Hoy</p>
              <p className="text-4xl font-bold text-green-700">{stats.completedToday}</p>
            </div>
            <CheckCircle className="text-green-600" size={48} />
          </div>
          <p className="text-xs text-green-600 mt-2">Órdenes finalizadas hoy</p>
        </div>
      </div>

      {/* Approved Orders Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-yellow-50 to-orange-50 border-b-2 border-yellow-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <AlertCircle className="mr-2 text-yellow-600" size={24} />
            Órdenes Listas para Iniciar Producción
          </h2>
          <p className="text-sm text-gray-600 mt-1">Estas órdenes fueron aprobadas y están esperando ser iniciadas</p>
        </div>

        {approvedOrders.length === 0 ? (
          <div className="text-center py-16">
            <CheckCircle className="mx-auto text-green-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">¡Todo al día!</p>
            <p className="text-gray-500">No hay órdenes pendientes de inicio</p>
            <button
              onClick={() => navigate('/factory/production')}
              className="mt-4 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors"
            >
              Ver Producción Activa
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left w-12"></th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">N° Orden</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Cliente</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Productos</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">Total</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Aprobada</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {approvedOrders.map((order) => {
                  const isExpanded = expandedRow === order.id;
                  
                  return (
                    <>
                      <tr key={order.id} className="hover:bg-yellow-50 transition-colors">
                        <td className="px-6 py-4">
                          <button
                            onClick={() => setExpandedRow(isExpanded ? null : order.id)}
                            className="p-1 hover:bg-gray-200 rounded transition-colors"
                          >
                            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                          </button>
                        </td>

                        <td className="px-6 py-4">
                          <span className="font-mono font-semibold text-purple-600">
                            {order.order_number}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div>
                            <p className="font-semibold text-gray-900">{order.customer_name}</p>
                            <p className="text-sm text-gray-500">{order.customer_email}</p>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold">
                            <Package size={14} className="mr-1" />
                            {order.item_count || order.items?.length || 0}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-right">
                          <span className="text-lg font-bold text-gray-900">
                            ${parseFloat(order.total).toLocaleString('es-AR')}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-600">
                            {new Date(order.approved_at || order.updated_at).toLocaleString('es-AR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </td>

                        {/* ✅ MODIFICADO: Botón con modal */}
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center">
                            <button
                              onClick={() => setShowConfirmModal(order)}
                              disabled={actionLoading === order.id}
                              className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg flex items-center space-x-2 disabled:opacity-50"
                            >
                              {actionLoading === order.id ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                              ) : (
                                <>
                                  <Play size={16} />
                                  <span>Iniciar Producción</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Row */}
                      {isExpanded && (
                        <tr className="bg-gradient-to-r from-yellow-50 to-orange-50">
                          <td colSpan="7" className="px-6 py-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div>
                                <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                  <Package size={16} className="mr-2 text-purple-600" />
                                  Productos a Fabricar
                                </h4>
                                <div className="space-y-2">
                                  {order.items && order.items.length > 0 ? (
                                    order.items.map((item, idx) => (
                                      <div key={idx} className="bg-white p-3 rounded-lg border border-purple-200 flex justify-between items-center">
                                        <div>
                                          <p className="font-semibold text-gray-900">{item.product_name}</p>
                                          <p className="text-xs text-gray-500">SKU: {item.sku}</p>
                                        </div>
                                        <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-bold">
                                          {item.quantity} uds
                                        </span>
                                      </div>
                                    ))
                                  ) : (
                                    <p className="text-sm text-gray-500 italic">Cargando productos...</p>
                                  )}
                                </div>
                              </div>

                              <div>
                                <h4 className="text-sm font-bold text-gray-700 mb-3">Información de la Orden</h4>
                                <div className="space-y-2 text-sm bg-white p-4 rounded-lg border border-yellow-200">
                                  <div className="flex items-center space-x-2">
                                    <User size={14} className="text-yellow-600" />
                                    <span className="font-semibold">Cliente:</span>
                                    <span className="text-gray-700">{order.customer_name}</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Hash size={14} className="text-yellow-600" />
                                    <span className="font-semibold">Teléfono:</span>
                                    <span className="text-gray-700">{order.customer_phone || 'N/A'}</span>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <Calendar size={14} className="text-yellow-600" />
                                    <span className="font-semibold">Aprobada:</span>
                                    <span className="text-gray-700">
                                      {new Date(order.approved_at || order.updated_at).toLocaleString('es-AR')}
                                    </span>
                                  </div>
                                  {order.admin_notes && (
                                    <div className="pt-2 border-t">
                                      <p className="font-semibold text-gray-600 mb-1">Notas del Admin:</p>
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
  );
};

export default FactoryDashboardTable;
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Factory,
  Search,
  Filter,
  Clock,
  Play,
  CheckCircle,
  Package,
  User,
  Calendar,
  ChevronDown,
  ChevronRight,
  Hash,
  Loader,
  X,
  AlertCircle
} from 'lucide-react';
import { factoryService } from '../../services/api';

const FactoryProductionTable = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'IN_PROGRESS');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [toast, setToast] = useState(null); // ✅ NUEVO
  const [showConfirmModal, setShowConfirmModal] = useState(null); // ✅ NUEVO

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  useEffect(() => {
    if (searchParams.get('status')) {
      setFilterStatus(searchParams.get('status'));
    }
  }, [searchParams]);

  // ✅ NUEVO: Función para mostrar toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = { page: 1, limit: 1000 };
      
      if (filterStatus !== 'all') {
        params.status = filterStatus;
      }

      const data = await factoryService.getProductionOrders(params);
      setOrders(data.productionOrders || []);
    } catch (error) {
      console.error('Error loading orders:', error);
      showToast('Error al cargar órdenes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProduction = async (orderId) => {
    try {
      setActionLoading(orderId);
      setShowConfirmModal(null);
      await factoryService.completeProduction(orderId);
      showToast('Producción completada exitosamente', 'success');
      await loadOrders();
    } catch (error) {
      console.error('Error completing production:', error);
      showToast(error.response?.data?.error || 'Error al completar producción', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredOrders = orders.filter(order =>
    order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    const badges = {
      'PENDING': { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pendiente' },
      'IN_PROGRESS': { bg: 'bg-blue-100', text: 'text-blue-700', label: 'En Producción' },
      'COMPLETED': { bg: 'bg-green-100', text: 'text-green-700', label: 'Completada' }
    };
    return badges[status] || badges['PENDING'];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader className="animate-spin h-16 w-16 text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Cargando órdenes...</p>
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
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="text-green-600" size={32} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Completar Producción</h3>
              <p className="text-gray-600 mb-2">¿Confirmar que la producción de esta orden ha sido completada?</p>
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
                  onClick={() => handleCompleteProduction(showConfirmModal.id)} 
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
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Órdenes en Producción 🏭</h1>
        <p className="text-blue-100 text-lg">
          {filteredOrders.length} orden{filteredOrders.length !== 1 ? 'es' : ''} activa{filteredOrders.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* ... resto del código igual hasta la acción de completar ... */}
      
      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por orden o cliente..."
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="text-gray-400" size={20} />
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setSearchParams(e.target.value !== 'all' ? { status: e.target.value } : {});
              }}
              className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white font-medium"
            >
              <option value="all">Todos</option>
              <option value="PENDING">⏱️ Pendientes</option>
              <option value="IN_PROGRESS">🏭 En Producción</option>
              <option value="COMPLETED">✅ Completadas</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-purple-50 border-b-2 border-blue-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center">
            <Factory className="mr-2 text-blue-600" size={24} />
            Órdenes Activas
          </h2>
          <p className="text-sm text-gray-600 mt-1">Órdenes que están siendo fabricadas</p>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-16">
            <Factory className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">Sin órdenes en producción</p>
            <p className="text-gray-500">
              {searchTerm 
                ? `No se encontraron resultados para "${searchTerm}"`
                : 'Las órdenes iniciadas aparecerán aquí'
              }
            </p>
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
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Estado</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase">Iniciada</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedRow === order.id;
                  const statusBadge = getStatusBadge(order.status);
                  
                  return (
                    <>
                      <tr key={order.id} className="hover:bg-blue-50 transition-colors">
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

                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bg} ${statusBadge.text}`}>
                            {statusBadge.label}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-600">
                            {order.started_at ? new Date(order.started_at).toLocaleString('es-AR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : '-'}
                          </span>
                        </td>

                        {/* ✅ MODIFICADO: Botón de acción con modal de confirmación */}
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center">
                            {order.status === 'IN_PROGRESS' && (
                              <button
                                onClick={() => setShowConfirmModal(order)}
                                disabled={actionLoading === order.id}
                                className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg flex items-center space-x-2 disabled:opacity-50"
                              >
                                {actionLoading === order.id ? (
                                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                ) : (
                                  <>
                                    <CheckCircle size={16} />
                                    <span>Completar</span>
                                  </>
                                )}
                              </button>
                            )}
                            {order.status === 'COMPLETED' && (
                              <span className="text-green-600 font-semibold flex items-center space-x-1">
                                <CheckCircle size={16} />
                                <span>Completada</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Row - Products */}
                      {isExpanded && (
                        <tr className="bg-gradient-to-r from-blue-50 to-purple-50">
                          <td colSpan="7" className="px-6 py-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Product List */}
                              <div>
                                <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                  <Package size={16} className="mr-2 text-blue-600" />
                                  Productos en Fabricación
                                </h4>
                                <div className="space-y-2">
                                  {order.items && order.items.length > 0 ? (
                                    order.items.map((item, idx) => (
                                      <div key={idx} className="bg-white p-3 rounded-lg border border-blue-200 flex justify-between items-center">
                                        <div>
                                          <p className="font-semibold text-gray-900">{item.product_name}</p>
                                          <p className="text-xs text-gray-500">SKU: {item.sku}</p>
                                        </div>
                                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-bold">
                                          {item.quantity} uds
                                        </span>
                                      </div>
                                    ))
                                  ) : (
                                    <p className="text-sm text-gray-500 italic">Sin productos</p>
                                  )}
                                </div>
                              </div>

                              {/* Timeline */}
                              <div>
                                <h4 className="text-sm font-bold text-gray-700 mb-3">Timeline de Producción</h4>
                                <div className="space-y-3 bg-white p-4 rounded-lg border border-blue-200">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                                      <Calendar size={14} className="text-purple-600" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-semibold text-gray-600">Creada</p>
                                      <p className="text-sm text-gray-900">
                                        {new Date(order.created_at).toLocaleString('es-AR')}
                                      </p>
                                    </div>
                                  </div>
                                  {order.started_at && (
                                    <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                        <Play size={14} className="text-blue-600" />
                                      </div>
                                      <div>
                                        <p className="text-xs font-semibold text-gray-600">Iniciada</p>
                                        <p className="text-sm text-gray-900">
                                          {new Date(order.started_at).toLocaleString('es-AR')}
                                        </p>
                                      </div>
                                    </div>
                                  )}
                                  {order.completed_at && (
                                    <div className="flex items-center space-x-3">
                                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                        <CheckCircle size={14} className="text-green-600" />
                                      </div>
                                      <div>
                                        <p className="text-xs font-semibold text-gray-600">Completada</p>
                                        <p className="text-sm text-gray-900">
                                          {new Date(order.completed_at).toLocaleString('es-AR')}
                                        </p>
                                      </div>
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

export default FactoryProductionTable;
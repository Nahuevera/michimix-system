import { useState, useEffect } from 'react';
import { Eye, CheckCircle, XCircle, Clock, Search, ShoppingCart, Calendar, User, Package, X, ChevronDown, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight as ChevronRightIcon, Filter, AlertTriangle, FileText } from 'lucide-react';
import { orderService } from '../../services/api';
import RemitoGenerator from './RemitoGenerator';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);
  const [toast, setToast] = useState(null);
  
  // Modales de confirmación
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [orderToProcess, setOrderToProcess] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  
  // Modal de Remito
  const [showRemitoModal, setShowRemitoModal] = useState(false);
  const [orderForRemito, setOrderForRemito] = useState(null);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Ordenamiento
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });

  // Filtros de fecha
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadOrders();
  }, [filter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const params = {};
      
      if (filter !== 'all') {
        params.status = filter;
      }

      const data = await orderService.getOrders(params);
      setOrders(data.orders || []);
    } catch (error) {
      console.error('Error loading orders:', error);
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
      console.error('Error loading order:', error);
      showToast('Error al cargar orden', 'error');
    }
  };

  const handleGenerateRemito = async (order) => {
    try {
      // Cargar los detalles completos de la orden si es necesario
      const fullOrder = await orderService.getOrder(order.id);
      setOrderForRemito(fullOrder);
      setShowRemitoModal(true);
    } catch (error) {
      console.error('Error loading order for remito:', error);
      showToast('Error al cargar orden para remito', 'error');
    }
  };

  const handleApproveClick = (order) => {
    setOrderToProcess(order);
    setShowApproveModal(true);
  };

  const handleRejectClick = (order) => {
    setOrderToProcess(order);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const confirmApprove = async () => {
    if (!orderToProcess) return;
    
    try {
      setProcessing(true);
      await orderService.updateOrderStatus(orderToProcess.id, 'APROBADO', 'Orden aprobada por administrador');
      showToast('✅ Orden aprobada exitosamente', 'success');
      setShowApproveModal(false);
      setOrderToProcess(null);
      loadOrders();
    } catch (error) {
      console.error('Error approving order:', error);
      showToast('❌ Error al aprobar orden', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const confirmReject = async () => {
    if (!orderToProcess) return;
    
    if (!rejectReason.trim()) {
      showToast('⚠️ Debes especificar un motivo de rechazo', 'error');
      return;
    }

    try {
      setProcessing(true);
      await orderService.updateOrderStatus(orderToProcess.id, 'RECHAZADO', rejectReason);
      showToast('✅ Orden rechazada. Stock liberado automáticamente.', 'success');
      setShowRejectModal(false);
      setOrderToProcess(null);
      setRejectReason('');
      loadOrders();
    } catch (error) {
      console.error('Error rejecting order:', error);
      showToast('❌ Error al rechazar orden', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDIENTE: { color: 'bg-yellow-500', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700' },
      APROBADO: { color: 'bg-green-500', bgLight: 'bg-green-50', textColor: 'text-green-700' },
      RECHAZADO: { color: 'bg-red-500', bgLight: 'bg-red-50', textColor: 'text-red-700' },
      PRODUCCION: { color: 'bg-blue-500', bgLight: 'bg-blue-50', textColor: 'text-blue-700' },
      LISTA: { color: 'bg-purple-500', bgLight: 'bg-purple-50', textColor: 'text-purple-700' },
      ENVIADO: { color: 'bg-indigo-500', bgLight: 'bg-indigo-50', textColor: 'text-indigo-700' },
      ENTREGADO: { color: 'bg-green-600', bgLight: 'bg-green-50', textColor: 'text-green-800' },
      CANCELADO: { color: 'bg-gray-500', bgLight: 'bg-gray-50', textColor: 'text-gray-700' }
    };
    return badges[status] || badges.PENDIENTE;
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Filtrar y ordenar
  let processedOrders = orders.filter(order => {
    const matchesSearch = 
      order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.customer_email && order.customer_email.toLowerCase().includes(searchTerm.toLowerCase()));

    const orderDate = new Date(order.created_at);
    const matchesStartDate = !startDate || orderDate >= new Date(startDate);
    const matchesEndDate = !endDate || orderDate <= new Date(endDate + 'T23:59:59');

    return matchesSearch && matchesStartDate && matchesEndDate;
  });

  // Ordenar
  if (sortConfig.key) {
    processedOrders = [...processedOrders].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      if (sortConfig.key === 'total' || sortConfig.key === 'subtotal') {
        aValue = parseFloat(aValue || 0);
        bValue = parseFloat(bValue || 0);
      } else if (sortConfig.key === 'created_at') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      } else if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Paginación
  const totalPages = Math.ceil(processedOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentOrders = processedOrders.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    setExpandedRow(null);
  };

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    const direction = sortConfig.direction;

    return (
      <th 
        className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}
      >
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (
            direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} className="text-gray-400" />
          )}
        </div>
      </th>
    );
  };

  const filterButtons = [
    { id: 'all', label: 'Todas', icon: ShoppingCart },
    { id: 'PENDIENTE', label: 'Pendientes', icon: Clock },
    { id: 'APROBADO', label: 'Aprobadas', icon: CheckCircle },
    { id: 'PRODUCCION', label: 'Producción', icon: Package }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-up`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <XCircle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:bg-white/20 p-1 rounded-lg">
            <X size={20} />
          </button>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
              <ShoppingCart className="text-white" size={24} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Órdenes</h1>
          </div>
          <p className="text-gray-600 ml-14">
            Gestión y aprobación de pedidos • {processedOrders.length} órdenes
          </p>
        </div>

        {/* Search and Date Filters */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div className="relative md:col-span-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar orden..."
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
            />
          </div>

          {/* Start Date */}
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
              placeholder="Fecha inicio"
            />
          </div>

          {/* End Date */}
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
              placeholder="Fecha fin"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 overflow-x-auto pb-2">
          <div className="flex space-x-2 min-w-max">
            {filterButtons.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                  filter === id
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
              </div>
              <p className="mt-6 text-gray-600 font-medium">Cargando órdenes...</p>
            </div>
          </div>
        ) : processedOrders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <ShoppingCart className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">No hay órdenes</p>
            <p className="text-gray-500">
              {searchTerm || startDate || endDate ? 'No se encontraron resultados con los filtros aplicados' : 'Aún no hay órdenes registradas'}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-12"></th>
                      <SortableHeader column="order_number" label="N° Orden" className="text-left" />
                      <SortableHeader column="customer_name" label="Cliente" className="text-left" />
                      <SortableHeader column="created_at" label="Fecha" className="text-left" />
                      <SortableHeader column="total" label="Total" className="text-right" />
                      <SortableHeader column="status" label="Estado" className="text-center" />
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentOrders.map((order) => {
                      const statusBadge = getStatusBadge(order.status);
                      const isExpanded = expandedRow === order.id;
                      
                      return (
                        <>
                          <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                            {/* Expand */}
                            <td className="px-6 py-4">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : order.id)}
                                className="p-1 hover:bg-gray-200 rounded transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </td>

                            {/* Order Number */}
                            <td className="px-6 py-4">
                              <span className="font-mono font-semibold text-blue-600">{order.order_number}</span>
                            </td>

                            {/* Customer */}
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-semibold text-gray-900">{order.customer_name}</p>
                                <p className="text-sm text-gray-500">{order.customer_email}</p>
                              </div>
                            </td>

                            {/* Date */}
                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-600">
                                {new Date(order.created_at).toLocaleDateString('es-AR', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </span>
                            </td>

                            {/* Total */}
                            <td className="px-6 py-4 text-right">
                              <span className="text-lg font-bold text-gray-900">
                                ${parseFloat(order.total).toLocaleString()}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bgLight} ${statusBadge.textColor}`}>
                                <span className={`w-2 h-2 rounded-full ${statusBadge.color} mr-2`}></span>
                                {order.status}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => handleViewOrder(order.id)}
                                  className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
                                  title="Ver detalles"
                                >
                                  <Eye size={16} />
                                </button>
                                
                                {/* Botón de Remito - Solo para órdenes aprobadas o en producción */}
                                {(order.status === 'APROBADO' || order.status === 'PRODUCCION' || order.status === 'LISTA' || order.status === 'ENVIADO') && (
                                  <button
                                    onClick={() => handleGenerateRemito(order)}
                                    className="p-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-colors"
                                    title="Generar remito"
                                  >
                                    <FileText size={16} />
                                  </button>
                                )}
                                
                                {order.status === 'PENDIENTE' && (
                                  <>
                                    <button
                                      onClick={() => handleApproveClick(order)}
                                      className="p-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-colors"
                                      title="Aprobar"
                                    >
                                      <CheckCircle size={16} />
                                    </button>
                                    <button
                                      onClick={() => handleRejectClick(order)}
                                      className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-colors"
                                      title="Rechazar"
                                    >
                                      <XCircle size={16} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* Expanded Row */}
                          {isExpanded && (
                            <tr className="bg-gray-50">
                              <td colSpan="7" className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">Información del Cliente</h4>
                                    <div className="space-y-2 text-sm">
                                      <p><span className="font-semibold">Teléfono:</span> {order.customer_phone || '-'}</p>
                                      <p><span className="font-semibold">Vendedor:</span> {order.seller_email || '-'}</p>
                                    </div>
                                  </div>
                                  <div>
                                    <h4 className="text-sm font-bold text-gray-700 mb-3">Resumen</h4>
                                    <div className="space-y-2 text-sm">
                                      <p className="flex justify-between"><span>Subtotal:</span> <span className="font-semibold">${parseFloat(order.subtotal).toLocaleString()}</span></p>
                                      <p className="flex justify-between"><span>Envío:</span> <span className="font-semibold">${parseFloat(order.shipping || 0).toLocaleString()}</span></p>
                                      <p className="flex justify-between text-lg font-bold border-t pt-2"><span>Total:</span> <span className="text-blue-600">${parseFloat(order.total).toLocaleString()}</span></p>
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(endIndex, processedOrders.length)}</span> de{' '}
                  <span className="font-semibold">{processedOrders.length}</span> órdenes
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(totalPages)].map((_, index) => {
                      const page = index + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              currentPage === page
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === currentPage - 2 || page === currentPage + 2) {
                        return <span key={page} className="px-2 text-gray-400">...</span>;
                      }
                      return null;
                    })}
                  </div>
                  
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRightIcon size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Modal de Aprobación */}
        {showApproveModal && orderToProcess && (
          <div className="fixed inset-0 bg-gradient-to-r from-gray-10 to-gray-500 border-b-2 border-gray-200 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform animate-scale-in">
              <div className="p-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-green-100 rounded-full">
                    <CheckCircle className="text-green-600" size={48} />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3 ">
                  ¿Aprobar Orden?
                </h3>
                <div className="mb-4 p-4 bg-gray-50 rounded-xl text-left">
                  <p className="text-sm text-gray-600 mb-2">
                    <span className="font-semibold">Orden:</span> {orderToProcess.order_number}
                  </p>
                  <p className="text-sm text-gray-600 mb-2">
                    <span className="font-semibold">Cliente:</span> {orderToProcess.customer_name}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Total:</span> ${parseFloat(orderToProcess.total).toLocaleString('es-AR')}
                  </p>
                </div>
                <p className="text-gray-600 mb-6">
                  La orden será aprobada y enviada a producción.
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={() => {
                      setShowApproveModal(false);
                      setOrderToProcess(null);
                    }}
                    disabled={processing}
                    className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-medium transition-all disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmApprove}
                    disabled={processing}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl font-medium transition-all shadow-lg transform hover:scale-105 disabled:opacity-50"
                  >
                    {processing ? 'Aprobando...' : 'Aprobar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Rechazo */}
{/* Modal de Rechazo */}
{showRejectModal && orderToProcess && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => {
      if (!processing) {
        setShowRejectModal(false);
        setOrderToProcess(null);
        setRejectReason('');
      }
    }}
  >
    <div 
      className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6">
        <div className="flex justify-center mb-4">
          <div className="p-4 bg-red-100 rounded-full">
            <AlertTriangle className="text-red-600" size={48} />
          </div>
        </div>
        
        <h3 className="text-2xl font-bold text-gray-900 mb-3 text-center">
          Rechazar Orden
        </h3>
        
        <div className="mb-4 p-5 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border-2 border-gray-200">
          <div className="space-y-2 text-sm">
            <p>
              <span className="font-semibold text-gray-700">Orden:</span>{' '}
              <span className="font-mono text-blue-600">{orderToProcess.order_number}</span>
            </p>
            <p>
              <span className="font-semibold text-gray-700">Cliente:</span>{' '}
              <span className="text-gray-900">{orderToProcess.customer_name}</span>
            </p>
            <p>
              <span className="font-semibold text-gray-700">Total:</span>{' '}
              <span className="text-lg font-bold text-red-600">
                ${parseFloat(orderToProcess.total).toLocaleString('es-AR')}
              </span>
            </p>
          </div>
        </div>

        <div className="mb-4 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-xl flex items-start space-x-3">
          <AlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-xs font-semibold text-yellow-800 mb-1">Importante</p>
            <p className="text-xs text-yellow-700">
              El stock reservado será liberado automáticamente.
            </p>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Motivo del rechazo *
          </label>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Ej: Stock insuficiente, cliente canceló, error en el pedido..."
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
            rows="4"
            disabled={processing}
          />
        </div>

        <div className="flex space-x-3">
          <button
            onClick={() => {
              setShowRejectModal(false);
              setOrderToProcess(null);
              setRejectReason('');
            }}
            disabled={processing}
            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={confirmReject}
            disabled={processing || !rejectReason.trim()}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-semibold transition-all shadow-lg disabled:opacity-50"
          >
            {processing ? (
              <span className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                <span>Rechazando...</span>
              </span>
            ) : (
              'Rechazar Orden'
            )}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

        {/* Modal de Detalle */}
        {showModal && selectedOrder && (
          <OrderDetailModal
            order={selectedOrder}
            onClose={() => {
              setShowModal(false);
              setSelectedOrder(null);
            }}
          />
        )}

        {/* Modal de Remito */}
        {showRemitoModal && orderForRemito && (
          <RemitoGenerator
            order={orderForRemito}
            onClose={() => {
              setShowRemitoModal(false);
              setOrderForRemito(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

// Order Detail Modal
const OrderDetailModal = ({ order, onClose }) => {
  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">{order.order_number}</h2>
              <p className="text-blue-100 text-sm">
                {new Date(order.created_at).toLocaleDateString('es-AR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <button 
              onClick={onClose} 
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-180px)] p-6">
          {/* Cliente */}
          <div className="mb-6 p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl border-2 border-blue-100">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 p-3 bg-blue-500 rounded-xl shadow-lg">
                <User className="text-white" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg text-gray-900 mb-3">Información del Cliente</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <User size={16} className="text-gray-500" />
                    <p className="font-semibold text-gray-900">{order.customer_name}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Package size={16} className="text-gray-500" />
                    <p className="text-sm text-gray-600">{order.customer_email}</p>
                  </div>
                  {order.customer_phone && (
                    <div className="flex items-center space-x-2">
                      <Package size={16} className="text-gray-500" />
                      <p className="text-sm text-gray-600">{order.customer_phone}</p>
                    </div>
                  )}
                  {order.seller_email && (
                    <div className="pt-2 border-t border-blue-200">
                      <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Vendedor</p>
                      <p className="text-sm text-gray-700">{order.seller_email}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Productos */}
          <div className="mb-6">
            <h3 className="font-bold text-lg mb-4 flex items-center space-x-2 text-gray-900">
              <Package className="text-blue-500" size={20} />
              <span>Productos ({order.items?.length || 0})</span>
            </h3>
            <div className="space-y-3">
              {order.items && order.items.length > 0 ? (
                order.items.map((item, index) => (
                  <div 
                    key={item.id || index} 
                    className="p-5 bg-white border-2 border-gray-200 rounded-xl hover:border-blue-300 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 text-lg mb-1">{item.product_name}</p>
                        <p className="text-sm text-gray-500 font-mono">SKU: {item.sku}</p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-sm text-gray-600 mb-1">
                          {item.quantity} × ${parseFloat(item.unit_price).toLocaleString('es-AR')}
                        </p>
                        <p className="text-xl font-bold text-blue-600">
                          ${parseFloat(item.subtotal).toLocaleString('es-AR')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <Package size={48} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No hay productos en esta orden</p>
                </div>
              )}
            </div>
          </div>

          {/* Totales - SIN ENVÍO */}
          <div className="p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-gray-200">
            <div className="space-y-3">
              <div className="flex justify-between items-center text-lg">
                <span className="font-semibold text-gray-700">Subtotal</span>
                <span className="font-bold text-gray-900">
                  ${parseFloat(order.subtotal || order.total).toLocaleString('es-AR')}
                </span>
              </div>
              
              {/* ✅ ELIMINADO: Envío */}
              
              <div className="flex justify-between items-center text-2xl font-bold pt-3 border-t-2 border-gray-300">
                <span className="text-gray-900">Total</span>
                <span className="text-blue-600">
                  ${parseFloat(order.total).toLocaleString('es-AR')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t-2 border-gray-100 bg-gray-50 flex justify-end">
          <button 
            onClick={onClose} 
            className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-xl font-semibold shadow-lg transition-all"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default Orders;
import { useState, useEffect } from 'react';
import { Play, CheckCircle, Eye, Clock, Factory, X, Zap, ChevronDown, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight as ChevronRightIcon, Calendar, Search, User, Package, AlertCircle } from 'lucide-react';
import { factoryService, orderService } from '../../services/api';

const Production = () => {
  const [approvedOrders, setApprovedOrders] = useState([]);
  const [productionOrders, setProductionOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('approved');
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRow, setExpandedRow] = useState(null);
  const [toast, setToast] = useState(null);
  
  // Estados para modales de confirmación
  const [confirmModal, setConfirmModal] = useState(null);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadData();
  }, [filter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      if (filter === 'approved') {
        const data = await orderService.getOrders({ status: 'APROBADO' });
        setApprovedOrders(data.orders || []);
        setProductionOrders([]);
      } else {
        const params = {};
        if (filter !== 'all') params.status = filter;
        const data = await factoryService.getProductionOrders(params);
        setProductionOrders(data.productionOrders || []);
        setApprovedOrders([]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduction = async (orderId, priority = 'NORMAL') => {
    try {
      await factoryService.createProductionOrder({ 
        order_id: orderId, 
        priority, 
        notes: '' 
      });
      showToast('✅ Orden de producción creada exitosamente', 'success');
      
      setTimeout(() => {
        loadData();
      }, 500);
    } catch (error) {
      console.error('Error creating production:', error);
      const errorMsg = error.response?.data?.error || 'Error al crear orden de producción';
      showToast(`❌ ${errorMsg}`, 'error');
    }
  };

  const handleStart = (id) => {
    setConfirmModal({
      title: '¿Iniciar producción?',
      message: 'Se cambiará el estado de la orden a "En Progreso" y comenzará el proceso de fabricación.',
      type: 'start',
      icon: <Play className="text-blue-500" size={48} />,
      confirmText: 'Iniciar',
      confirmColor: 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700',
      onConfirm: async () => {
        try {
          await factoryService.startProduction(id);
          showToast('✅ Producción iniciada correctamente', 'success');
          setConfirmModal(null);
          setTimeout(() => loadData(), 500);
        } catch (error) {
          console.error('Error starting production:', error);
          showToast('❌ Error al iniciar producción', 'error');
          setConfirmModal(null);
        }
      }
    });
  };

  const handleComplete = (id) => {
    setConfirmModal({
      title: '¿Completar producción?',
      message: 'Se marcará la orden como completada y estará lista para envío.',
      type: 'complete',
      icon: <CheckCircle className="text-green-500" size={48} />,
      confirmText: 'Completar',
      confirmColor: 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700',
      onConfirm: async () => {
        try {
          await factoryService.completeProduction(id);
          showToast('✅ Producción completada exitosamente', 'success');
          setConfirmModal(null);
          setTimeout(() => loadData(), 500);
        } catch (error) {
          console.error('Error completing production:', error);
          const errorMsg = error.response?.data?.error || 'Error al completar producción';
          showToast(`❌ ${errorMsg}`, 'error');
          setConfirmModal(null);
        }
      }
    });
  };

  const handleViewDetail = async (id) => {
    try {
      const production = await factoryService.getProductionOrder(id);
      setSelectedProduction(production);
      setShowDetailModal(true);
    } catch (error) {
      console.error('Error loading production detail:', error);
      showToast('❌ Error al cargar detalles', 'error');
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      const order = await orderService.getOrder(orderId);
      setSelectedOrder(order);
      setShowOrderModal(true);
    } catch (error) {
      console.error('Error loading order:', error);
      showToast('❌ Error al cargar orden', 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: { color: 'bg-yellow-500', bgLight: 'bg-yellow-50', textColor: 'text-yellow-700', label: 'Pendiente', icon: Clock },
      IN_PROGRESS: { color: 'bg-blue-500', bgLight: 'bg-blue-50', textColor: 'text-blue-700', label: 'En Progreso', icon: Zap },
      COMPLETED: { color: 'bg-green-500', bgLight: 'bg-green-50', textColor: 'text-green-700', label: 'Completada', icon: CheckCircle },
      APROBADO: { color: 'bg-green-500', bgLight: 'bg-green-50', textColor: 'text-green-700', label: 'Aprobado', icon: CheckCircle }
    };
    return badges[status] || badges.PENDING;
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      URGENT: { color: 'bg-red-600', label: '🔥 Urgente' },
      HIGH: { color: 'bg-orange-500', label: '⚡ Alta' },
      NORMAL: { color: 'bg-blue-500', label: 'Normal' },
      LOW: { color: 'bg-gray-500', label: 'Baja' }
    };
    return badges[priority] || badges.NORMAL;
  };

  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    });
  };

  const dataToShow = filter === 'approved' ? approvedOrders : productionOrders;

  let processedData = dataToShow.filter(item => {
    const matchesSearch = 
      item.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const itemDate = new Date(item.created_at);
    const matchesStartDate = !startDate || itemDate >= new Date(startDate);
    const matchesEndDate = !endDate || itemDate <= new Date(endDate + 'T23:59:59');
    return matchesSearch && matchesStartDate && matchesEndDate;
  });

  if (sortConfig.key) {
    processedData = [...processedData].sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];
      if (sortConfig.key === 'total') {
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

  const totalPages = Math.ceil(processedData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentData = processedData.slice(startIndex, startIndex + itemsPerPage);

  const SortableHeader = ({ column, label, className = '' }) => {
    const isSorted = sortConfig.key === column;
    return (
      <th 
        className={`px-6 py-4 text-xs font-bold text-gray-700 uppercase cursor-pointer hover:bg-gray-200 transition-colors ${className}`}
        onClick={() => handleSort(column)}
      >
        <div className="flex items-center space-x-2">
          <span>{label}</span>
          {isSorted ? (
            sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />
          ) : (
            <ArrowUpDown size={14} className="text-gray-400" />
          )}
        </div>
      </th>
    );
  };

  const filterButtons = [
    { id: 'approved', label: 'Órdenes Aprobadas', icon: CheckCircle },
    { id: 'all', label: 'Todas', icon: Factory },
    { id: 'PENDING', label: 'Pendientes', icon: Clock },
    { id: 'IN_PROGRESS', label: 'En Progreso', icon: Zap },
    { id: 'COMPLETED', label: 'Completadas', icon: CheckCircle }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50 to-gray-50">
      {/* Toast Notification - Posición inferior derecha */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50 animate-slide-up max-w-md`}>
          {toast.type === 'success' ? (
            <div className="p-2 bg-white/20 rounded-lg">
              <CheckCircle size={24} />
            </div>
          ) : (
            <div className="p-2 bg-white/20 rounded-lg">
              <AlertCircle size={24} />
            </div>
          )}
          <span className="font-medium flex-1">{toast.message}</span>
          <button 
            onClick={() => setToast(null)} 
            className="ml-2 p-1 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Modal de Confirmación Personalizado */}
 {/* Modal de Confirmación Personalizado */}
{confirmModal && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => setConfirmModal(null)}
  >
    <div 
      className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 text-center">
        <div className="flex justify-center mb-4">
          <div className={`p-4 rounded-full ${
            confirmModal.type === 'complete' ? 'bg-green-100' : 'bg-blue-100'
          }`}>
            {confirmModal.icon}
          </div>
        </div>
        
        <h3 className="text-2xl font-bold text-gray-900 mb-3">
          {confirmModal.title}
        </h3>
        
        <p className="text-gray-600 mb-6">
          {confirmModal.message}
        </p>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setConfirmModal(null)}
            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={confirmModal.onConfirm}
            className={`flex-1 px-6 py-3 ${confirmModal.confirmColor} text-white rounded-xl font-semibold transition-all shadow-lg`}
          >
            {confirmModal.confirmText}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg">
              <Factory className="text-white" size={24} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Producción</h1>
          </div>
          <p className="text-gray-600 ml-14">
            {processedData.length} {filter === 'approved' ? 'órdenes aprobadas' : 'órdenes en producción'}
          </p>
        </div>

        {/* Filtros de búsqueda */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              placeholder="Buscar orden o cliente..." 
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all" 
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all" 
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent shadow-sm transition-all" 
            />
          </div>
        </div>

        {/* Botones de filtro */}
        <div className="mb-6 overflow-x-auto pb-2">
          <div className="flex space-x-2">
            {filterButtons.map(({ id, label, icon: Icon }) => (
              <button 
                key={id} 
                onClick={() => setFilter(id)} 
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                  filter === id 
                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg transform scale-105' 
                    : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-purple-300'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tabla de datos */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
              </div>
              <p className="mt-4 text-gray-600 font-medium">Cargando datos...</p>
            </div>
          </div>
        ) : processedData.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <Factory className="mx-auto text-gray-300 mb-4" size={64} />
            <p className="text-xl font-semibold text-gray-900 mb-2">No hay datos disponibles</p>
            <p className="text-gray-500">
              {searchTerm || startDate || endDate 
                ? 'No se encontraron resultados con los filtros aplicados' 
                : 'Aún no hay órdenes para mostrar'}
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 w-12"></th>
                      <SortableHeader column="order_number" label="N° Orden" className="text-left" />
                      <SortableHeader column="customer_name" label="Cliente" className="text-left" />
                      <SortableHeader column="created_at" label="Fecha" className="text-left" />
                      {filter !== 'approved' && <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Prioridad</th>}
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Estado</th>
                      <th className="px-6 py-4 text-center text-xs font-bold text-gray-700 uppercase">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {currentData.map((item) => {
                      const statusBadge = getStatusBadge(item.status || 'APROBADO');
                      const priorityBadge = item.priority ? getPriorityBadge(item.priority) : null;
                      const isExpanded = expandedRow === item.id;
                      
                      return (
                        <>
                          <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4">
                              <button 
                                onClick={() => setExpandedRow(isExpanded ? null : item.id)} 
                                className="p-1 hover:bg-gray-200 rounded transition-colors"
                              >
                                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                              </button>
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-mono font-semibold text-purple-600">{item.order_number}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                <p className="font-semibold text-gray-900">{item.customer_name}</p>
                                <p className="text-sm text-gray-500">{item.customer_email}</p>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-sm text-gray-600">
                                {new Date(item.created_at).toLocaleDateString('es-AR', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </span>
                            </td>
                            {filter !== 'approved' && (
                              <td className="px-6 py-4 text-center">
                                {priorityBadge && (
                                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-white ${priorityBadge.color} shadow-sm`}>
                                    {priorityBadge.label}
                                  </span>
                                )}
                              </td>
                            )}
                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bgLight} ${statusBadge.textColor} border-2 border-opacity-20`}>
                                <span className={`w-2 h-2 rounded-full ${statusBadge.color} mr-2`}></span>
                                {statusBadge.label}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex justify-center space-x-2 ">
                                {filter === 'approved' ? (
                                  <>
                                    <button 
                                      onClick={() => handleViewOrder(item.id)} 
                                      className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-all transform hover:scale-110" 
                                      title="Ver detalles de la orden"
                                    >
                                      <Eye size={16} />
                                    </button>
                                    <button 
                                      onClick={() => handleCreateProduction(item.id, 'NORMAL')} 
                                      className="p-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-all transform hover:scale-110" 
                                      title="Crear orden de producción normal"
                                    >
                                      <Factory size={16} />
                                    </button>
                                    <button 
                                      onClick={() => handleCreateProduction(item.id, 'URGENT')} 
                                      className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition-all transform hover:scale-110" 
                                      title="Crear orden de producción URGENTE"
                                    >
                                      <Zap size={16} />
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button 
                                      onClick={() => handleViewDetail(item.id)} 
                                      className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-all transform hover:scale-110"
                                      title="Ver detalles"
                                    >
                                      <Eye size={16} />
                                    </button>
                                    {item.status === 'PENDING' && (
                                      <button 
                                        onClick={() => handleStart(item.id)} 
                                        className="p-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-all transform hover:scale-110"
                                        title="Iniciar producción"
                                      >
                                        <Play size={16} />
                                      </button>
                                    )}
                                    {item.status === 'IN_PROGRESS' && (
                                      <button 
                                        onClick={() => handleComplete(item.id)} 
                                        className="p-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-all transform hover:scale-110"
                                        title="Completar producción"
                                      >
                                        <CheckCircle size={16} />
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>

                          {/* Fila expandida */}
                          {isExpanded && (
                            <tr className="bg-gradient-to-r from-gray-50 to-purple-50">
                              <td colSpan={filter === 'approved' ? 6 : 7} className="px-6 py-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                    <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                      <Package size={16} className="mr-2 text-purple-600" />
                                      Información de la Orden
                                    </h4>
                                    <div className="space-y-2 text-sm">
                                      <div className="flex justify-between">
                                        <span className="font-semibold text-gray-600">Teléfono:</span>
                                        <span className="text-gray-900">{item.customer_phone || 'No especificado'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="font-semibold text-gray-600">Total:</span>
                                        <span className="text-gray-900 font-bold">${parseFloat(item.total || 0).toLocaleString('es-AR')}</span>
                                      </div>
                                      {item.shipping_address && (
                                        <div className="pt-2 border-t">
                                          <span className="font-semibold text-gray-600">Dirección:</span>
                                          <p className="text-gray-900 mt-1">{item.shipping_address}</p>
                                        </div>
                                      )}
                                      {item.notes && (
                                        <div className="pt-2 border-t">
                                          <span className="font-semibold text-gray-600">Notas:</span>
                                          <p className="text-gray-700 italic mt-1">"{item.notes}"</p>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {filter !== 'approved' && (
                                    <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                      <h4 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                        <Clock size={16} className="mr-2 text-blue-600" />
                                        Timeline de Producción
                                      </h4>
                                      <div className="space-y-3 text-sm">
                                        {item.started_at && (
                                          <div className="flex items-start space-x-3">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>
                                            <div className="flex-1">
                                              <p className="font-semibold text-gray-700">Iniciado</p>
                                              <p className="text-gray-600">{new Date(item.started_at).toLocaleString('es-AR')}</p>
                                            </div>
                                          </div>
                                        )}
                                        {item.estimated_completion && (
                                          <div className="flex items-start space-x-3">
                                            <div className="w-2 h-2 bg-orange-500 rounded-full mt-1.5"></div>
                                            <div className="flex-1">
                                              <p className="font-semibold text-gray-700">Estimado</p>
                                              <p className="text-gray-600">{new Date(item.estimated_completion).toLocaleString('es-AR')}</p>
                                            </div>
                                          </div>
                                        )}
                                        {item.completed_at && (
                                          <div className="flex items-start space-x-3">
                                            <div className="w-2 h-2 bg-green-500 rounded-full mt-1.5"></div>
                                            <div className="flex-1">
                                              <p className="font-semibold text-gray-700">Completado</p>
                                              <p className="text-gray-600">{new Date(item.completed_at).toLocaleString('es-AR')}</p>
                                            </div>
                                          </div>
                                        )}
                                        {!item.started_at && !item.estimated_completion && !item.completed_at && (
                                          <p className="text-gray-500 italic">No hay información de timeline disponible</p>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {filter === 'approved' && (
                                    <div className="bg-white p-5 rounded-xl shadow-sm border-2 border-gray-100">
                                      <h4 className="text-sm font-bold text-gray-700 mb-3">Acciones Rápidas</h4>
                                      <div className="space-y-2">
                                        <button
                                          onClick={() => handleCreateProduction(item.id, 'NORMAL')}
                                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                                        >
                                          <Factory size={18} />
                                          <span>Crear Producción Normal</span>
                                        </button>
                                        <button
                                          onClick={() => handleCreateProduction(item.id, 'URGENT')}
                                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-medium transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                                        >
                                          <Zap size={18} />
                                          <span>Crear Producción Urgente</span>
                                        </button>
                                      </div>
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

            {/* Paginación */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between bg-white rounded-xl shadow-lg px-6 py-4">
                <div className="text-sm text-gray-600">
                  Mostrando <span className="font-semibold">{startIndex + 1}</span> a{' '}
                  <span className="font-semibold">{Math.min(startIndex + itemsPerPage, processedData.length)}</span> de{' '}
                  <span className="font-semibold">{processedData.length}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))} 
                    disabled={currentPage === 1} 
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(totalPages)].map((_, i) => {
                      const page = i + 1;
                      if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                        return (
                          <button 
                            key={page} 
                            onClick={() => setCurrentPage(page)} 
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              currentPage === page 
                                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg' 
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
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} 
                    disabled={currentPage === totalPages} 
                    className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRightIcon size={20} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Modales */}
        {showDetailModal && selectedProduction && (
          <ProductionDetailModal 
            production={selectedProduction} 
            onClose={() => { 
              setShowDetailModal(false); 
              setSelectedProduction(null); 
            }} 
          />
        )}

        {showOrderModal && selectedOrder && (
          <OrderDetailModal 
            order={selectedOrder} 
            onClose={() => { 
              setShowOrderModal(false); 
              setSelectedOrder(null); 
            }} 
          />
        )}
      </div>
    </div>
  );
};

// Los componentes OrderDetailModal y ProductionDetailModal permanecen sin cambios...
// (mantén el código anterior de estos dos componentes)

const OrderDetailModal = ({ order, onClose }) => (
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
            <div className="flex-shrink-0 p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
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
              </div>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="mb-6">
          <h3 className="font-bold text-lg mb-4 flex items-center space-x-2 text-gray-900">
            <Package className="text-blue-500" size={20} />
            <span>Items del Pedido ({order.items?.length || 0})</span>
          </h3>
          <div className="space-y-3">
            {order.items?.map((item) => (
              <div 
                key={item.id} 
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
            ))}
          </div>
        </div>

        {/* Totales - SIN ENVÍO */}
        <div className="p-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border-2 border-gray-200">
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

const ProductionDetailModal = ({ production, onClose }) => {
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    factoryService.getProductionLogs(production.id)
      .then(data => {
        setLogs(data);
        setLoadingLogs(false);
      })
      .catch(error => {
        console.error('Error loading logs:', error);
        setLoadingLogs(false);
      });
  }, [production.id]);
  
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
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-3xl font-bold mb-2">{production.order_number}</h2>
              <p className="text-purple-100">{production.customer_name}</p>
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
          {/* Items de Producción */}
          <div className="mb-6">
            <h3 className="font-bold text-lg mb-4 text-gray-900 flex items-center space-x-2">
              <Package className="text-purple-600" size={20} />
              <span>Items de Producción</span>
            </h3>
            <div className="space-y-3">
              {production.items?.map((item) => (
                <div 
                  key={item.id} 
                  className="p-5 bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl border-2 border-purple-200 hover:border-purple-300 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-lg mb-1">{item.product_name}</p>
                      <p className="text-sm text-gray-600 font-mono">SKU: {item.sku}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-bold text-gray-900 mb-2 text-lg">
                        {item.produced_quantity} / {item.quantity}
                      </p>
                      <span className={`text-xs px-3 py-1.5 rounded-full font-bold ${
                        item.status === 'COMPLETED' 
                          ? 'bg-green-500 text-white' 
                          : item.status === 'IN_PROGRESS'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-400 text-white'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Historial */}
          <div>
            <h3 className="font-bold text-lg mb-4 text-gray-900 flex items-center space-x-2">
              <Clock className="text-blue-600" size={20} />
              <span>Historial de Actividad</span>
            </h3>
            {loadingLogs ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-600 border-t-transparent mx-auto"></div>
                <p className="mt-2 text-gray-600">Cargando historial...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-gray-200">
                <Clock size={48} className="mx-auto text-gray-300 mb-2" />
                <p className="text-gray-500">No hay registros de actividad</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-purple-300 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-gray-900">{log.action}</span>
                      <span className="text-sm text-gray-500">
                        {new Date(log.created_at).toLocaleString('es-AR')}
                      </span>
                    </div>
                    {log.notes && (
                      <p className="text-gray-700 mb-1">{log.notes}</p>
                    )}
                    {log.user_email && (
                      <p className="text-xs text-gray-500">Por: {log.user_email}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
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

export default Production;
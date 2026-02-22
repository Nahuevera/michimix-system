import { useState, useEffect } from 'react';
import {
  ClipboardList,
  Search,
  Calendar,
  Package,
  Filter,
  Download,
  ChevronDown,
  ChevronRight,
  Clock,
  Play,
  CheckCircle,
  User,
  X,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { factoryService } from '../../services/api';
import * as XLSX from 'xlsx';

const FactoryOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedRow, setExpandedRow] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  
  // ✅ Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // ✅ NUEVO: Estados para filtros de fecha
  const [dateFilterType, setDateFilterType] = useState('created'); // 'created' o 'started'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await factoryService.getProductionOrders({ page: 1, limit: 1000 });
      setOrders(data.productionOrders || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      'PENDING': {
        label: 'Pendiente',
        color: 'bg-yellow-100 text-yellow-800',
        icon: Clock,
        iconColor: 'text-yellow-600'
      },
      'IN_PROGRESS': {
        label: 'En Producción',
        color: 'bg-blue-100 text-blue-800',
        icon: Play,
        iconColor: 'text-blue-600'
      },
      'COMPLETED': {
        label: 'Completado',
        color: 'bg-green-100 text-green-800',
        icon: CheckCircle,
        iconColor: 'text-green-600'
      }
    };
    return configs[status] || configs['PENDING'];
  };

  // ✅ NUEVO: Filtro por rango de fechas
  const filterByDateRange = (order) => {
    if (!startDate && !endDate) return true;

    const orderDate = new Date(
      dateFilterType === 'created' ? order.created_at : order.started_at
    );

    // Si no tiene fecha de producción y estamos filtrando por producción, excluir
    if (dateFilterType === 'started' && !order.started_at) return false;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // Incluir todo el día final
      return orderDate >= start && orderDate <= end;
    } else if (startDate) {
      const start = new Date(startDate);
      return orderDate >= start;
    } else if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      return orderDate <= end;
    }

    return true;
  };

  const filteredOrders = orders
    .filter(order =>
      order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .filter(order => filterStatus === 'all' || order.status === filterStatus)
    .filter(filterByDateRange)
    .sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (sortConfig.direction === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  // Calcular paginación
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedOrders = filteredOrders.slice(startIndex, endIndex);

  // Resetear página cuando cambian filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus, startDate, endDate, dateFilterType]);

  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    });
  };

  // ✅ NUEVO: Limpiar filtros de fecha
  const clearDateFilters = () => {
    setStartDate('');
    setEndDate('');
  };

 const handleExportExcel = () => {
    // Datos de las órdenes
    const ordersData = filteredOrders.map(order => ({
      'N° Orden': order.order_number,
      'Cliente': order.customer_name,
      'Email': order.customer_email || '-',
      'Productos': order.item_count || 0,
      'Estado': order.status,
      'Creada': new Date(order.created_at).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }),
      'Iniciada': order.started_at 
        ? new Date(order.started_at).toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          })
        : '-',
      'Completada': order.completed_at
        ? new Date(order.completed_at).toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          })
        : '-'
    }));

    // Hoja de resumen
    const summaryData = [
      { 'Métrica': 'Total de Órdenes', 'Valor': filteredOrders.length },
      { 'Métrica': 'Órdenes Pendientes', 'Valor': filteredOrders.filter(o => o.status === 'PENDING').length },
      { 'Métrica': 'En Producción', 'Valor': filteredOrders.filter(o => o.status === 'IN_PROGRESS').length },
      { 'Métrica': 'Completadas', 'Valor': filteredOrders.filter(o => o.status === 'COMPLETED').length },
      { 'Métrica': 'Fecha de Reporte', 'Valor': new Date().toLocaleString('es-AR') }
    ];

    // Agregar filtros aplicados al resumen
    if (filterStatus !== 'all') {
      summaryData.push({
        'Métrica': 'Filtro Estado',
        'Valor': filterStatus
      });
    }

    if (startDate || endDate) {
      summaryData.push({
        'Métrica': 'Rango de Fechas',
        'Valor': `${startDate || 'Inicio'} - ${endDate || 'Hoy'}`
      });
    }

    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    
    // Agregar hoja de resumen
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');
    
    // Agregar hoja de órdenes
    const wsOrders = XLSX.utils.json_to_sheet(ordersData);
    XLSX.utils.book_append_sheet(wb, wsOrders, 'Órdenes');

    // Generar nombre de archivo
    const fileName = `Ordenes_Produccion_${
      startDate ? startDate : 'Todas'
    }_${
      endDate ? endDate : new Date().toISOString().split('T')[0]
    }.xlsx`;

    // Descargar archivo
    XLSX.writeFile(wb, fileName);
  };

  const renderTimeline = (order) => {
    const steps = [
      {
        label: 'Creada',
        date: order.created_at,
        icon: Calendar,
        color: 'purple',
        completed: true
      },
      {
        label: 'En Producción',
        date: order.started_at,
        icon: Play,
        color: 'blue',
        completed: !!order.started_at
      },
      {
        label: 'Completada',
        date: order.completed_at,
        icon: CheckCircle,
        color: 'green',
        completed: !!order.completed_at
      }
    ];

    return (
      <div className="flex items-center justify-between py-4">
        {steps.map((step, index) => (
          <div key={index} className="flex items-center flex-1">
            <div className="flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                step.completed 
                  ? step.color === 'purple' ? 'bg-purple-100 border-2 border-purple-500'
                  : step.color === 'blue' ? 'bg-blue-100 border-2 border-blue-500'
                  : 'bg-green-100 border-2 border-green-500'
                  : 'bg-gray-100 border-2 border-gray-300'
              }`}>
                <step.icon 
                  size={20} 
                  className={step.completed 
                    ? step.color === 'purple' ? 'text-purple-600'
                    : step.color === 'blue' ? 'text-blue-600'
                    : 'text-green-600'
                    : 'text-gray-400'
                  } 
                />
              </div>
              <p className={`text-xs font-medium mt-2 ${
                step.completed ? 'text-gray-900' : 'text-gray-400'
              }`}>
                {step.label}
              </p>
              {step.date && (
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(step.date).toLocaleDateString('es-AR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              )}
            </div>
            {index < steps.length - 1 && (
              <div className={`flex-1 h-1 mx-2 ${
                steps[index + 1].completed 
                  ? steps[index + 1].color === 'blue' ? 'bg-blue-500'
                  : 'bg-green-500'
                  : 'bg-gray-300'
              }`} />
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl shadow-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Historial de Órdenes</h1>
            <p className="text-purple-100">
              {filteredOrders.length} orden{filteredOrders.length !== 1 ? 'es' : ''} encontrada{filteredOrders.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="hidden md:block p-4 bg-white/20 backdrop-blur-sm rounded-xl">
            <ClipboardList size={48} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="space-y-4">
          {/* Primera fila: Búsqueda y Estado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Buscar
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por orden o cliente..."
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estado
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="all">Todos los estados</option>
                <option value="PENDING">⏱️ Pendiente</option>
                <option value="IN_PROGRESS">🏭 En Producción</option>
                <option value="COMPLETED">✅ Completado</option>
              </select>
            </div>
          </div>

          {/* ✅ NUEVO: Segunda fila - Filtros de Fecha */}
          <div className="border-t pt-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Tipo de fecha */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Buscar por
                </label>
                <select
                  value={dateFilterType}
                  onChange={(e) => setDateFilterType(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                >
                  <option value="created">📅 Fecha de Creación</option>
                  <option value="started">🏭 Fecha de Producción</option>
                </select>
              </div>

              {/* Fecha desde */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Desde
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                </div>
              </div>

              {/* Fecha hasta */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hasta
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                </div>
              </div>

              {/* Botón limpiar */}
              <div className="flex items-end">
                <button
                  onClick={clearDateFilters}
                  className="w-full px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl transition-colors font-medium"
                >
                  Limpiar Fechas
                </button>
              </div>
            </div>

            {/* Indicador de filtro activo */}
            {(startDate || endDate) && (
              <div className="mt-3 flex items-center space-x-2 text-sm">
                <Filter size={16} className="text-blue-600" />
                <span className="text-gray-700">
                  Filtrando por{' '}
                  <span className="font-semibold text-blue-600">
                    {dateFilterType === 'created' ? 'fecha de creación' : 'fecha de producción'}
                  </span>
                  {startDate && endDate && (
                    <span> del <span className="font-semibold">{new Date(startDate).toLocaleDateString('es-AR')}</span> al <span className="font-semibold">{new Date(endDate).toLocaleDateString('es-AR')}</span></span>
                  )}
                  {startDate && !endDate && (
                    <span> desde el <span className="font-semibold">{new Date(startDate).toLocaleDateString('es-AR')}</span></span>
                  )}
                  {!startDate && endDate && (
                    <span> hasta el <span className="font-semibold">{new Date(endDate).toLocaleDateString('es-AR')}</span></span>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Export Button */}
        <div className="mt-4 pt-4 border-t flex justify-end">
          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
          >
            <Download size={18} />
            <span>Exportar Excel ({filteredOrders.length} órdenes)</span>
          </button>
        </div>
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Cargando órdenes...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <ClipboardList className="mx-auto text-gray-300 mb-4" size={64} />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay órdenes</h3>
          <p className="text-gray-600">
            {searchTerm || startDate || endDate
              ? 'No se encontraron resultados con los filtros aplicados'
              : 'No hay órdenes de producción disponibles'
            }
          </p>
          {(searchTerm || startDate || endDate || filterStatus !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStartDate('');
                setEndDate('');
                setFilterStatus('all');
              }}
              className="mt-4 px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
            >
              Limpiar todos los filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-purple-50 to-blue-50">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort('order_number')}
                        className="flex items-center space-x-1 text-xs font-semibold text-gray-700 uppercase hover:text-purple-600"
                      >
                        <span>Orden</span>
                        {sortConfig.key === 'order_number' && (
                          <ChevronDown className={`transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} size={14} />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort('customer_name')}
                        className="flex items-center space-x-1 text-xs font-semibold text-gray-700 uppercase hover:text-purple-600"
                      >
                        <span>Cliente</span>
                        {sortConfig.key === 'customer_name' && (
                          <ChevronDown className={`transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} size={14} />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">
                      Productos
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">
                      Estado
                    </th>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort('created_at')}
                        className="flex items-center space-x-1 text-xs font-semibold text-gray-700 uppercase hover:text-purple-600"
                      >
                        <span>Creada</span>
                        {sortConfig.key === 'created_at' && (
                          <ChevronDown className={`transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} size={14} />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-left">
                      <button
                        onClick={() => handleSort('started_at')}
                        className="flex items-center space-x-1 text-xs font-semibold text-gray-700 uppercase hover:text-blue-600"
                      >
                        <span>Iniciada</span>
                        {sortConfig.key === 'started_at' && (
                          <ChevronDown className={`transform ${sortConfig.direction === 'asc' ? 'rotate-180' : ''}`} size={14} />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {paginatedOrders.map((order) => {
                    const statusConfig = getStatusConfig(order.status);
                    const StatusIcon = statusConfig.icon;
                    const isExpanded = expandedRow === order.id;

                    return (
                      <>
                        <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <span className="font-mono font-semibold text-purple-600">{order.order_number}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <User size={16} className="text-gray-400" />
                              <span className="text-gray-700">{order.customer_name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <Package size={16} className="text-gray-400" />
                              <span className="text-gray-700 font-medium">{order.item_count || 0}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold ${statusConfig.color}`}>
                              <StatusIcon size={14} />
                              <span>{statusConfig.label}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-600">
                              {new Date(order.created_at).toLocaleDateString('es-AR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-600">
                              {order.started_at ? (
                                new Date(order.started_at).toLocaleDateString('es-AR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center space-x-2">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : order.id)}
                                className="p-2 hover:bg-purple-100 rounded-lg transition-colors"
                                title="Ver timeline"
                              >
                                {isExpanded ? <ChevronDown size={18} className="text-purple-600" /> : <ChevronRight size={18} className="text-purple-600" />}
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setShowDetailModal(true);
                                }}
                                className="px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors text-sm font-medium"
                              >
                                Detalles
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan="7" className="px-6 py-4 bg-gray-50">
                              <div className="max-w-5xl mx-auto">
                                {renderTimeline(order)}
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
            <div className="bg-white rounded-xl shadow-md p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Mostrando {startIndex + 1} - {Math.min(endIndex, filteredOrders.length)} de {filteredOrders.length} órdenes
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Primera página"
                  >
                    <ChevronsLeft size={20} className="text-gray-600" />
                  </button>

                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Página anterior"
                  >
                    <ChevronLeft size={20} className="text-gray-600" />
                  </button>

                  <div className="flex items-center space-x-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(page => {
                        return (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 2 && page <= currentPage + 2)
                        );
                      })
                      .map((page, index, array) => (
                        <>
                          {index > 0 && array[index - 1] !== page - 1 && (
                            <span key={`ellipsis-${page}`} className="px-2 text-gray-400">...</span>
                          )}
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                              currentPage === page
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {page}
                          </button>
                        </>
                      ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Página siguiente"
                  >
                    <ChevronDown className="rotate-[-90deg] text-gray-600" size={20} />
                  </button>

                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    title="Última página"
                  >
                    <ChevronsRight size={20} className="text-gray-600" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
{showDetailModal && selectedOrder && (
  <div 
    className="fixed inset-0 flex items-center justify-center p-4 z-50"
    style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
    onClick={() => setShowDetailModal(false)}
  >
    <div 
      className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">{selectedOrder.order_number}</h2>
            <p className="text-purple-100 flex items-center space-x-2">
              <User size={16} />
              <span>{selectedOrder.customer_name}</span>
            </p>
          </div>
          <button
            onClick={() => setShowDetailModal(false)}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>
      </div>

      <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">Timeline de Producción</h3>
            {renderTimeline(selectedOrder)}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">
              Productos ({selectedOrder.items?.length || 0})
            </h3>
            <div className="space-y-2">
              {selectedOrder.items?.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div>
                    <p className="font-semibold text-gray-900">{item.product_name}</p>
                    <p className="text-sm text-gray-500">{item.sku}</p>
                  </div>
                  <span className="text-2xl font-bold text-purple-600">x{item.quantity}</span>
                </div>
              )) || <p className="text-gray-500 text-center py-4">No hay items disponibles</p>}
            </div>
          </div>

          {selectedOrder.notes && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Notas</h3>
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <p className="text-gray-700">{selectedOrder.notes}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 border-t bg-gray-50 flex justify-end">
        <button
          onClick={() => setShowDetailModal(false)}
          className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors font-medium"
        >
          Cerrar
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}

export default FactoryOrders;
import { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Calendar,
  User,
  Filter,
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Package,
  X,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet
} from 'lucide-react';
import { orderService } from '../../services/api';
import * as XLSX from 'xlsx';

const SellerReports = () => {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [toast, setToast] = useState(null);
  
  // Filtros
  const [reportType, setReportType] = useState('orders'); // 'orders' | 'customers'
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });
  const [selectedCustomer, setSelectedCustomer] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  
  // Stats
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    avgOrderValue: 0
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [orders]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [ordersData, customersData] = await Promise.all([
        orderService.getOrders({ page: 1, limit: 10000 }),
        orderService.getCustomers({ page: 1, limit: 10000 })
      ]);
      
      setOrders(ordersData.orders || []);
      setCustomers(customersData.customers || []);
    } catch (error) {
      console.error('Error loading data:', error);
      showToast('Error al cargar datos', 'error');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const filteredOrders = getFilteredOrders();
    
    const totalRevenue = filteredOrders.reduce((sum, order) => 
      sum + parseFloat(order.total || 0), 0
    );
    
    const uniqueCustomers = new Set(filteredOrders.map(o => o.customer_id)).size;
    
    setStats({
      totalOrders: filteredOrders.length,
      totalRevenue,
      totalCustomers: uniqueCustomers,
      avgOrderValue: filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0
    });
  };

  const getFilteredOrders = () => {
    return orders.filter(order => {
      // Filtro por rango de fechas
      if (dateRange.start) {
        const orderDate = new Date(order.created_at);
        const startDate = new Date(dateRange.start);
        if (orderDate < startDate) return false;
      }
      
      if (dateRange.end) {
        const orderDate = new Date(order.created_at);
        const endDate = new Date(dateRange.end);
        endDate.setHours(23, 59, 59, 999);
        if (orderDate > endDate) return false;
      }
      
      // Filtro por cliente
      if (selectedCustomer !== 'all' && order.customer_id !== parseInt(selectedCustomer)) {
        return false;
      }
      
      // Filtro por estado
      if (selectedStatus !== 'all' && order.status !== selectedStatus) {
        return false;
      }
      
      return true;
    });
  };

  const getFilteredCustomers = () => {
    let filtered = [...customers];
    
    // Si hay rango de fechas, filtrar clientes que tienen órdenes en ese rango
    if (dateRange.start || dateRange.end) {
      const ordersInRange = getFilteredOrders();
      const customerIdsWithOrders = new Set(ordersInRange.map(o => o.customer_id));
      filtered = filtered.filter(c => customerIdsWithOrders.has(c.id));
    }
    
    return filtered;
  };

  const handleDownloadOrdersReport = () => {
    const filteredOrders = getFilteredOrders();
    
    if (filteredOrders.length === 0) {
      showToast('No hay datos para exportar con los filtros seleccionados', 'error');
      return;
    }

    const reportData = filteredOrders.map(order => ({
      'N° Orden': order.order_number,
      'Cliente': order.customer_name,
      'Email': order.customer_email || '-',
      'Teléfono': order.customer_phone || '-',
      'Estado': order.status,
      'Subtotal': parseFloat(order.subtotal || 0).toFixed(2),
      'IVA': parseFloat(order.tax || 0).toFixed(2),
      'Descuento': parseFloat(order.discount || 0).toFixed(2),
      'Total': parseFloat(order.total || 0).toFixed(2),
      'Fecha Creación': new Date(order.created_at).toLocaleDateString('es-AR'),
      'Dirección Envío': order.shipping_address || '-',
      'Notas': order.notes || '-'
    }));

    // Crear hoja de resumen
    const summaryData = [
      { 'Métrica': 'Total de Órdenes', 'Valor': stats.totalOrders },
    //   { 'Métrica': 'Ingresos Totales', 'Valor': `$${stats.totalRevenue.toFixed(2)}` },
      { 'Métrica': 'Clientes Únicos', 'Valor': stats.totalCustomers },
      { 'Métrica': 'Valor Promedio por Orden', 'Valor': `$${stats.avgOrderValue.toFixed(2)}` },
      { 'Métrica': 'Fecha de Reporte', 'Valor': new Date().toLocaleString('es-AR') }
    ];

    if (dateRange.start || dateRange.end) {
      summaryData.push({
        'Métrica': 'Rango de Fechas',
        'Valor': `${dateRange.start || 'Inicio'} - ${dateRange.end || 'Hoy'}`
      });
    }

    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    
    // Agregar hoja de resumen
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');
    
    // Agregar hoja de órdenes
    const wsOrders = XLSX.utils.json_to_sheet(reportData);
    XLSX.utils.book_append_sheet(wb, wsOrders, 'Órdenes');

    // Generar nombre de archivo
    const fileName = `Reporte_Ordenes_${
      dateRange.start ? dateRange.start : 'Todas'
    }_${
      dateRange.end ? dateRange.end : new Date().toISOString().split('T')[0]
    }.xlsx`;

    // Descargar archivo
    XLSX.writeFile(wb, fileName);
    showToast('Reporte de órdenes descargado exitosamente', 'success');
  };

  const handleDownloadCustomersReport = () => {
    const filteredCustomers = getFilteredCustomers();
    
    if (filteredCustomers.length === 0) {
      showToast('No hay datos para exportar con los filtros seleccionados', 'error');
      return;
    }

    // Calcular órdenes por cliente en el rango
    const ordersInRange = getFilteredOrders();
    const ordersByCustomer = {};
    const revenueByCustomer = {};
    
    ordersInRange.forEach(order => {
      ordersByCustomer[order.customer_id] = (ordersByCustomer[order.customer_id] || 0) + 1;
      revenueByCustomer[order.customer_id] = (revenueByCustomer[order.customer_id] || 0) + parseFloat(order.total || 0);
    });

    const reportData = filteredCustomers.map(customer => ({
      'Nombre': customer.name,
      'Email': customer.email || '-',
      'Teléfono': customer.phone || '-',
      'Ciudad': customer.city || '-',
      'Provincia': customer.province || '-',
      'Código Postal': customer.postal_code || '-',
      'Dirección': customer.address || '-',
      'Órdenes Totales': customer.total_orders || 0,
      'Órdenes en Rango': ordersByCustomer[customer.id] || 0,
      'Ingresos en Rango': `$${(revenueByCustomer[customer.id] || 0).toFixed(2)}`,
      'Fecha Registro': new Date(customer.created_at).toLocaleDateString('es-AR'),
      'Notas': customer.notes || '-'
    }));

    // Crear hoja de resumen
    const summaryData = [
      { 'Métrica': 'Total de Clientes', 'Valor': filteredCustomers.length },
      { 'Métrica': 'Clientes con Órdenes en Rango', 'Valor': Object.keys(ordersByCustomer).length },
      { 'Métrica': 'Ingresos Totales en Rango', 'Valor': `$${stats.totalRevenue.toFixed(2)}` },
      { 'Métrica': 'Fecha de Reporte', 'Valor': new Date().toLocaleString('es-AR') }
    ];

    if (dateRange.start || dateRange.end) {
      summaryData.push({
        'Métrica': 'Rango de Fechas',
        'Valor': `${dateRange.start || 'Inicio'} - ${dateRange.end || 'Hoy'}`
      });
    }

    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    
    // Agregar hoja de resumen
    const wsSummary = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');
    
    // Agregar hoja de clientes
    const wsCustomers = XLSX.utils.json_to_sheet(reportData);
    XLSX.utils.book_append_sheet(wb, wsCustomers, 'Clientes');

    // Generar nombre de archivo
    const fileName = `Reporte_Clientes_${
      dateRange.start ? dateRange.start : 'Todos'
    }_${
      dateRange.end ? dateRange.end : new Date().toISOString().split('T')[0]
    }.xlsx`;

    // Descargar archivo
    XLSX.writeFile(wb, fileName);
    showToast('Reporte de clientes descargado exitosamente', 'success');
  };

  const handleClearFilters = () => {
    setDateRange({ start: '', end: '' });
    setSelectedCustomer('all');
    setSelectedStatus('all');
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const hasFilters = dateRange.start || dateRange.end || selectedCustomer !== 'all' || selectedStatus !== 'all';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50 to-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-6 right-6 ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-500 to-green-600' 
            : 'bg-gradient-to-r from-red-500 to-red-600'
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center space-x-3 z-50`}>
          {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
          <span className="font-medium">{toast.message}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-white/20 rounded-lg">
            <X size={20} />
          </button>
        </div>
      )}

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg">
              <FileText className="text-white" size={24} />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Reportes</h1>
          </div>
          <p className="text-gray-600 ml-14">
            Genera reportes detallados de órdenes y clientes
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-blue-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                  <ShoppingCart size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Total Órdenes</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">{stats.totalOrders}</p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-blue-500 to-blue-600"></div>
          </div>

          {/* <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-green-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                  <DollarSign size={24} className="text-white" />
                </div>
              </div>
              {/* <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Ingresos Totales</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">
                  ${stats.totalRevenue.toLocaleString('es-AR')}
                </p>
              </div> 
            </div>
            <div className="h-1 bg-gradient-to-r from-green-500 to-green-600"></div>
          </div> */}

          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg">
                  <User size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Clientes Únicos</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">{stats.totalCustomers}</p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-orange-500 to-orange-600"></div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-purple-600 opacity-5"></div>
            <div className="relative p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                  <TrendingUp size={24} className="text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-2">Promedio por Orden</p>
                <p className="text-3xl md:text-4xl font-bold text-gray-900">
                  ${stats.avgOrderValue.toLocaleString('es-AR')}
                </p>
              </div>
            </div>
            <div className="h-1 bg-gradient-to-r from-purple-500 to-purple-600"></div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
              <Filter size={20} className="text-purple-600" />
              <span>Filtros de Reporte</span>
            </h2>
            {hasFilters && (
              <button
                onClick={handleClearFilters}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-all text-sm font-medium text-gray-700"
              >
                <X size={16} />
                <span>Limpiar Filtros</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Tipo de Reporte */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Tipo de Reporte
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all font-medium"
              >
                <option value="orders">📊 Órdenes</option>
                <option value="customers">👥 Clientes</option>
              </select>
            </div>

            {/* Fecha Inicio */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fecha Inicio
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Fecha Fin */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fecha Fin
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Cliente (solo para órdenes) */}
            {reportType === 'orders' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cliente
                </label>
                <select
                  value={selectedCustomer}
                  onChange={(e) => setSelectedCustomer(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all font-medium"
                >
                  <option value="all">Todos los clientes</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Estado (solo para órdenes) */}
            {reportType === 'orders' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Estado
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all font-medium"
                >
                  <option value="all">Todos los estados</option>
                  <option value="PENDIENTE">Pendiente</option>
                  <option value="APROBADO">Aprobado</option>
                  <option value="RECHAZADO">Rechazado</option>
                  <option value="PRODUCCION">Producción</option>
                  <option value="ENTREGADO">Entregado</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Download Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Reporte de Órdenes */}
          <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center space-x-4 mb-6">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <ShoppingCart className="text-white" size={32} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Reporte de Órdenes</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {getFilteredOrders().length} órdenes en el rango seleccionado
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Total de Órdenes:</span>
                <span className="text-lg font-bold text-blue-600">{getFilteredOrders().length}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Ingresos:</span>
                <span className="text-lg font-bold text-green-600">
                  ${stats.totalRevenue.toLocaleString('es-AR')}
                </span>
              </div>
            </div>

            <button
              onClick={handleDownloadOrdersReport}
              disabled={loading || getFilteredOrders().length === 0}
              className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
            >
              <FileSpreadsheet size={24} />
              <span>Descargar Excel de Órdenes</span>
              <Download size={20} />
            </button>
          </div>

          {/* Reporte de Clientes */}
          <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center space-x-4 mb-6">
              <div className="p-4 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg">
                <User className="text-white" size={32} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Reporte de Clientes</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {getFilteredCustomers().length} clientes en el rango seleccionado
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Total de Clientes:</span>
                <span className="text-lg font-bold text-orange-600">{getFilteredCustomers().length}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Con Órdenes:</span>
                <span className="text-lg font-bold text-purple-600">{stats.totalCustomers}</span>
              </div>
            </div>

            <button
              onClick={handleDownloadCustomersReport}
              disabled={loading || getFilteredCustomers().length === 0}
              className="w-full flex items-center justify-center space-x-3 px-6 py-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
            >
              <FileSpreadsheet size={24} />
              <span>Descargar Excel de Clientes</span>
              <Download size={20} />
            </button>
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-6 border-2 border-blue-100">
          <div className="flex items-start space-x-3">
            <Package className="text-blue-600 flex-shrink-0 mt-1" size={20} />
            <div>
              <h4 className="text-sm font-bold text-gray-900 mb-2">Información de los Reportes</h4>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Los reportes se generan en formato Excel (.xlsx) con múltiples hojas</li>
                <li>• Incluyen una hoja de resumen con estadísticas generales</li>
                <li>• Los filtros aplicados se reflejan en el nombre del archivo</li>
                <li>• Los datos incluyen toda la información relevante de cada entidad</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SellerReports;
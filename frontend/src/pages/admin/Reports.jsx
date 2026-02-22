import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  Package,
  Users,
  Download,
  BarChart3,
  PieChart,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Calendar,
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  Factory
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart as RechartsPie,
  Pie,
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';
import { orderService, inventoryService, factoryService } from '../../services/api';
import * as XLSX from 'xlsx';


const Reports = () => {
  const [dateRange, setDateRange] = useState('month');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    orders: null,
    inventory: null,
    production: null,
    revenue: 0,
    averageOrderValue: 0,
    salesByMonth: [],
    ordersByStatus: [],
    productionByStatus: [],
    topCustomers: [],
    revenueGrowth: 0,
    ordersGrowth: 0
  });

  useEffect(() => {
    loadReports();
  }, [dateRange]);

  const loadReports = async () => {
    try {
      setLoading(true);

      const [ordersData, inventoryData, productionData, allOrdersData] = await Promise.all([
        orderService.getOrderStats(),
        inventoryService.getInventoryStats(),
        factoryService.getProductionStats(),
        orderService.getOrders({ page: 1, limit: 1000 })
      ]);

      const filteredOrders = filterOrdersByDateRange(allOrdersData.orders || []);
      const salesByMonth = processSalesByMonth(filteredOrders);
      const ordersByStatus = processOrdersByStatus(ordersData);
      const productionByStatus = processProductionByStatus(productionData);
      const topCustomers = processTopCustomers(filteredOrders);
      const growth = calculateGrowth(filteredOrders);

      setStats({
        orders: ordersData,
        inventory: inventoryData,
        production: productionData,
        revenue: parseFloat(ordersData.total_revenue || 0),
        averageOrderValue: parseFloat(ordersData.average_order_value || 0),
        salesByMonth,
        ordersByStatus,
        productionByStatus,
        topCustomers,
        revenueGrowth: growth.revenue,
        ordersGrowth: growth.orders
      });
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterOrdersByDateRange = (orders) => {
    const now = new Date();
    const cutoffDate = new Date();

    switch (dateRange) {
      case 'week':
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        cutoffDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        return orders;
    }

    return orders.filter(order => new Date(order.created_at) >= cutoffDate);
  };

  const processSalesByMonth = (orders) => {
    if (!orders || orders.length === 0) return [];

    const monthlyData = {};
    
    orders.forEach(order => {
      const date = new Date(order.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: monthKey,
          ventas: 0,
          ordenes: 0,
          promedio: 0
        };
      }
      
      monthlyData[monthKey].ventas += parseFloat(order.total || 0);
      monthlyData[monthKey].ordenes += 1;
    });

    return Object.values(monthlyData)
      .map(item => ({
        ...item,
        promedio: item.ordenes > 0 ? item.ventas / item.ordenes : 0,
        month: new Date(item.month + '-01').toLocaleDateString('es-AR', { month: 'short', year: 'numeric' })
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  };

  const processOrdersByStatus = (ordersData) => {
    return [
      { name: 'Pendientes', value: parseInt(ordersData.pending_orders || 0), color: '#F59E0B', icon: Clock },
      { name: 'Aprobadas', value: parseInt(ordersData.approved_orders || 0), color: '#10B981', icon: CheckCircle },
      { name: 'Rechazadas', value: parseInt(ordersData.rejected_orders || 0), color: '#EF4444', icon: AlertCircle },
      { name: 'Entregadas', value: parseInt(ordersData.delivered_orders || 0), color: '#3B82F6', icon: CheckCircle }
    ].filter(item => item.value > 0);
  };

  const processProductionByStatus = (productionData) => {
    return [
      { name: 'Pendiente', value: parseInt(productionData?.pending_orders || 0), color: '#F59E0B' },
      { name: 'En Proceso', value: parseInt(productionData?.in_progress_orders || 0), color: '#3B82F6' },
      { name: 'Completada', value: parseInt(productionData?.completed_orders || 0), color: '#10B981' }
    ].filter(item => item.value > 0);
  };

  const processTopCustomers = (orders) => {
    const customerData = {};
    
    orders.forEach(order => {
      const customerId = order.customer_id;
      const customerName = order.customer_name;
      
      if (!customerData[customerId]) {
        customerData[customerId] = {
          name: customerName,
          total: 0,
          orders: 0
        };
      }
      
      customerData[customerId].total += parseFloat(order.total || 0);
      customerData[customerId].orders += 1;
    });

    return Object.values(customerData)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  };

  const calculateGrowth = (orders) => {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

    const lastMonthOrders = orders.filter(o => {
      const date = new Date(o.created_at);
      return date >= lastMonth && date < now;
    });

    const previousMonthOrders = orders.filter(o => {
      const date = new Date(o.created_at);
      return date >= twoMonthsAgo && date < lastMonth;
    });

    const lastMonthRevenue = lastMonthOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
    const previousMonthRevenue = previousMonthOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);

    const revenueGrowth = previousMonthRevenue > 0 
      ? ((lastMonthRevenue - previousMonthRevenue) / previousMonthRevenue) * 100 
      : 0;

    const ordersGrowth = previousMonthOrders.length > 0
      ? ((lastMonthOrders.length - previousMonthOrders.length) / previousMonthOrders.length) * 100
      : 0;

    return {
      revenue: revenueGrowth,
      orders: ordersGrowth
    };
  };

const handleExportReport = () => {
  const wb = XLSX.utils.book_new();

  // ✅ Hoja de Resumen
  const summaryData = [
    { 'Métrica': 'Fecha de Reporte', 'Valor': new Date().toLocaleString('es-AR') },
    { 'Métrica': 'Período', 'Valor': { week: 'Última Semana', month: 'Último Mes', year: 'Último Año', all: 'Todo el Tiempo' }[dateRange] },
    { 'Métrica': 'Ventas Totales', 'Valor': `$${stats.revenue.toLocaleString('es-AR')}` },
    { 'Métrica': 'Órdenes Totales', 'Valor': stats.orders?.total_orders || 0 },
    { 'Métrica': 'Valor Promedio por Orden', 'Valor': `$${stats.averageOrderValue.toLocaleString('es-AR')}` },
    { 'Métrica': 'Crecimiento de Ventas', 'Valor': `${stats.revenueGrowth.toFixed(1)}%` },
    { 'Métrica': 'Crecimiento de Órdenes', 'Valor': `${stats.ordersGrowth.toFixed(1)}%` },
    { 'Métrica': 'Productos Activos', 'Valor': stats.inventory?.active_products || 0 },
    { 'Métrica': 'Productos con Stock Bajo', 'Valor': stats.inventory?.low_stock_products || 0 },
    { 'Métrica': 'Valor Total Inventario', 'Valor': `$${(stats.inventory?.total_inventory_value || 0).toLocaleString('es-AR')}` },
    { 'Métrica': 'Producción Pendiente', 'Valor': stats.production?.pending_orders || 0 },
    { 'Métrica': 'Producción en Progreso', 'Valor': stats.production?.in_progress_orders || 0 },
    { 'Métrica': 'Producción Completada', 'Valor': stats.production?.completed_orders || 0 },
  ];

  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 35 }, { wch: 25 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

  // ✅ Hoja de Top Clientes
  if (stats.topCustomers.length > 0) {
    const topCustomersData = stats.topCustomers.map((c, i) => ({
      '#': i + 1,
      'Cliente': c.name,
      'Total Compras': `$${c.total.toLocaleString('es-AR')}`,
      'N° Órdenes': c.orders
    }));

    const wsCustomers = XLSX.utils.json_to_sheet(topCustomersData);
    wsCustomers['!cols'] = [{ wch: 5 }, { wch: 30 }, { wch: 20 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsCustomers, 'Top Clientes');
  }

  // ✅ Hoja de Ventas por Mes
  if (stats.salesByMonth.length > 0) {
    const salesData = stats.salesByMonth.map(m => ({
      'Mes': m.month,
      'Ventas': `$${m.ventas.toLocaleString('es-AR')}`,
      'Órdenes': m.ordenes,
      'Promedio por Orden': `$${m.promedio.toLocaleString('es-AR')}`
    }));

    const wsSales = XLSX.utils.json_to_sheet(salesData);
    wsSales['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 10 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsSales, 'Ventas por Mes');
  }

  // ✅ Descargar
  const fecha = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `reporte-michimix-${fecha}.xlsx`);
};

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-pink-50 to-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-pink-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
          </div>
          <p className="mt-6 text-gray-600 font-medium">Cargando reportes...</p>
        </div>
      </div>
    );
  }

  const StatCard = ({ icon: Icon, title, value, subtitle, color, trend, trendValue }) => {
    const colors = {
      green: 'from-green-500 to-green-600',
      blue: 'from-blue-500 to-blue-600',
      purple: 'from-purple-500 to-purple-600',
      orange: 'from-orange-500 to-orange-600',
      pink: 'from-pink-500 to-pink-600'
    };

    return (
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
        <div className={`absolute inset-0 bg-gradient-to-br ${colors[color]} opacity-5`}></div>
        <div className="relative p-6">
          <div className="flex items-start justify-between mb-4">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${colors[color]} shadow-lg`}>
              <Icon size={24} className="text-white" />
            </div>
            {trend !== undefined && (
              <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-bold ${
                trend >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                <span>{Math.abs(trend).toFixed(1)}%</span>
              </div>
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
            <p className={`text-3xl md:text-4xl font-bold bg-gradient-to-r ${colors[color]} bg-clip-text text-transparent mb-1`}>
              {value}
            </p>
            {subtitle && (
              <p className="text-sm text-gray-500 font-medium">{subtitle}</p>
            )}
          </div>
        </div>
        <div className={`h-1 bg-gradient-to-r ${colors[color]}`}></div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-pink-50 to-gray-50">
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-pink-500 to-pink-600 rounded-lg shadow-lg">
                  <BarChart3 className="text-white" size={24} />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Reportes & Analytics</h1>
              </div>
              <p className="text-gray-600 ml-14">Análisis detallado y estadísticas del negocio</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full sm:w-auto pl-12 pr-8 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all shadow-sm font-medium text-gray-700 appearance-none cursor-pointer"
                >
                  <option value="week">Última Semana</option>
                  <option value="month">Último Mes</option>
                  <option value="year">Último Año</option>
                  <option value="all">Todo el Tiempo</option>
                </select>
              </div>

              <button
                onClick={loadReports}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-white hover:bg-gray-50 border-2 border-gray-200 hover:border-pink-300 rounded-xl font-medium text-gray-700 transition-all transform hover:scale-105"
                title="Actualizar datos"
              >
                <RefreshCw size={18} />
                <span>Actualizar</span>
              </button>

              <button
                onClick={handleExportReport}
                className="flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white rounded-xl font-medium transition-all transform hover:scale-105 shadow-lg"
              >
                <Download size={18} />
                <span>Exportar Excel</span>
              </button>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <StatCard
            icon={DollarSign}
            title="Ventas Totales"
            value={`$${stats.revenue.toLocaleString('es-AR')}`}
            subtitle={`${stats.orders?.total_orders || 0} órdenes`}
            color="green"
            trend={stats.revenueGrowth}
          />

          <StatCard
            icon={ShoppingCart}
            title="Total Órdenes"
            value={stats.orders?.total_orders || 0}
            subtitle={`${stats.orders?.pending_orders || 0} pendientes`}
            color="blue"
            trend={stats.ordersGrowth}
          />

          <StatCard
            icon={Activity}
            title="Valor Promedio"
            value={`$${stats.averageOrderValue.toLocaleString('es-AR')}`}
            subtitle="Por orden"
            color="purple"
          />

          <StatCard
            icon={Package}
            title="Productos Activos"
            value={stats.inventory?.active_products || 0}
            subtitle={`${stats.inventory?.low_stock_products || 0} con stock bajo`}
            color="orange"
          />
        </div>

        {/* Charts Row 1: Ventas y Órdenes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Ventas por Mes */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <div className="p-2 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg">
                  <BarChart3 className="text-blue-600" size={20} />
                </div>
                <span>Ventas Mensuales</span>
              </h3>
              <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                Últimos 6 meses
              </span>
            </div>
            
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stats.salesByMonth}>
                <defs>
                  <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  stroke="#e5e7eb"
                />
                <YAxis 
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  stroke="#e5e7eb"
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '2px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                  formatter={(value, name) => {
                    if (name === 'ventas') return ['$' + value.toLocaleString('es-AR'), 'Ventas'];
                    if (name === 'ordenes') return [value, 'Órdenes'];
                    return [value, name];
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="ventas" 
                  stroke="#3B82F6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorVentas)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Órdenes por Estado */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <div className="p-2 bg-gradient-to-br from-pink-100 to-purple-100 rounded-lg">
                  <PieChart className="text-pink-600" size={20} />
                </div>
                <span>Distribución de Órdenes</span>
              </h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {stats.ordersByStatus.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div 
                    key={index}
                    className="p-4 rounded-xl border-2 transition-all hover:scale-105"
                    style={{ 
                      backgroundColor: `${item.color}10`,
                      borderColor: `${item.color}30`
                    }}
                  >
                    <div className="flex items-center space-x-3 mb-2">
                      <div 
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: `${item.color}20` }}
                      >
                        <Icon size={18} style={{ color: item.color }} />
                      </div>
                      <span className="text-sm font-semibold text-gray-700">{item.name}</span>
                    </div>
                    <p className="text-2xl font-bold" style={{ color: item.color }}>
                      {item.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Charts Row 2: Producción y Top Clientes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Estado de Producción */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <div className="p-2 bg-gradient-to-br from-purple-100 to-pink-100 rounded-lg">
                  <Factory className="text-purple-600" size={20} />
                </div>
                <span>Estado de Producción</span>
              </h3>
              <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                Actual
              </span>
            </div>

            {stats.productionByStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <RechartsPie>
                  <Pie
                    data={stats.productionByStatus}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {stats.productionByStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#fff', 
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-gray-400">
                <div className="text-center">
                  <Factory size={48} className="mx-auto mb-2 opacity-30" />
                  <p>No hay órdenes de producción</p>
                </div>
              </div>
            )}

            {/* Production Stats */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="text-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-xs text-gray-600 mb-1">Pendientes</p>
                <p className="text-xl font-bold text-yellow-600">{stats.production?.pending_orders || 0}</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-gray-600 mb-1">En Proceso</p>
                <p className="text-xl font-bold text-blue-600">{stats.production?.in_progress_orders || 0}</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xs text-gray-600 mb-1">Completadas</p>
                <p className="text-xl font-bold text-green-600">{stats.production?.completed_orders || 0}</p>
              </div>
            </div>
          </div>

          {/* Top Clientes */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <div className="p-2 bg-gradient-to-br from-green-100 to-blue-100 rounded-lg">
                  <Users className="text-green-600" size={20} />
                </div>
                <span>Top 5 Clientes</span>
              </h3>
              <span className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                Por ventas
              </span>
            </div>

            {stats.topCustomers.length > 0 ? (
              <div className="space-y-3">
                {stats.topCustomers.map((customer, index) => (
                  <div 
                    key={index}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl border-2 border-gray-100 hover:border-blue-200 transition-all"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{customer.name}</p>
                        <p className="text-sm text-gray-500">{customer.orders} órdenes</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                        ${customer.total.toLocaleString('es-AR')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-gray-400">
                <div className="text-center">
                  <Users size={48} className="mx-auto mb-2 opacity-30" />
                  <p>No hay datos de clientes</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Resumen Ejecutivo */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center space-x-2">
            <Activity className="text-pink-500" size={24} />
            <span>Resumen Ejecutivo</span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Órdenes Pendientes */}
            <div className="p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl border-2 border-yellow-100 hover:border-yellow-200 transition-all">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="text-yellow-600" size={20} />
                </div>
                <span className="text-xs font-bold text-yellow-600 bg-yellow-100 px-3 py-1 rounded-full">
                  Atención
                </span>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Órdenes Pendientes</p>
              <p className="text-3xl font-bold text-yellow-600">
                {stats.orders?.pending_orders || 0}
              </p>
            </div>

            {/* Órdenes Aprobadas */}
            <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border-2 border-green-100 hover:border-green-200 transition-all">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle className="text-green-600" size={20} />
                </div>
                <span className="text-xs font-bold text-green-600 bg-green-100 px-3 py-1 rounded-full">
                  Proceso
                </span>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Órdenes Aprobadas</p>
              <p className="text-3xl font-bold text-green-600">
                {stats.orders?.approved_orders || 0}
              </p>
            </div>

            {/* Órdenes Entregadas */}
            <div className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-100 hover:border-blue-200 transition-all">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <CheckCircle className="text-blue-600" size={20} />
                </div>
                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                  Completas
                </span>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Órdenes Entregadas</p>
              <p className="text-3xl font-bold text-blue-600">
                {stats.orders?.delivered_orders || 0}
              </p>
            </div>

            {/* Stock Bajo */}
            <div className="p-4 bg-gradient-to-br from-red-50 to-pink-50 rounded-xl border-2 border-red-100 hover:border-red-200 transition-all">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertCircle className="text-red-600" size={20} />
                </div>
                <span className="text-xs font-bold text-red-600 bg-red-100 px-3 py-1 rounded-full">
                  Urgente
                </span>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">Stock Bajo</p>
              <p className="text-3xl font-bold text-red-600">
                {stats.inventory?.low_stock_products || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Información Adicional */}
        <div className="bg-gradient-to-r from-pink-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-2xl font-bold mb-2">💡 Insights del Negocio</h3>
              <div className="space-y-2 text-pink-100">
                <p>• Valor total de inventario: <span className="font-bold text-white">${(stats.inventory?.total_inventory_value || 0).toLocaleString('es-AR')}</span></p>
                <p>• Tiempo promedio de producción: <span className="font-bold text-white">{Math.round(stats.production?.avg_production_time_minutes || 0)} minutos</span></p>
                <p>• Tasa de conversión de órdenes: <span className="font-bold text-white">
                  {stats.orders?.total_orders > 0 
                    ? ((stats.orders?.delivered_orders / stats.orders?.total_orders) * 100).toFixed(1) 
                    : 0}%
                </span></p>
              </div>
            </div>
            <div className="hidden md:block">
              <Zap size={80} className="text-white opacity-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
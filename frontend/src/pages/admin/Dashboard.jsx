import { useState, useEffect } from 'react';
import { 
  Package, 
  ShoppingCart, 
  Factory, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  RefreshCw,
  Users,
  DollarSign,
  Calendar,
  Bell,
  ChevronRight,
  Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { orderService, inventoryService, factoryService } from '../../services/api';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const Dashboard = () => {
    const navigate = useNavigate(); 

  const [stats, setStats] = useState({
    orders: null,
    inventory: null,
    production: null
  });
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);
  const [salesTrend, setSalesTrend] = useState([]);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      
      const [ordersData, inventoryData, productionData, recentOrders] = await Promise.all([
        orderService.getOrderStats(),
        inventoryService.getInventoryStats(),
        factoryService.getProductionStats(),
        orderService.getOrders({ page: 1, limit: 100 })
      ]);

      setStats({
        orders: ordersData,
        inventory: inventoryData,
        production: productionData
      });

      // Procesar actividad reciente
      const activity = processRecentActivity(recentOrders.orders || []);
      setRecentActivity(activity);

      // Procesar tendencia de ventas
      const trend = processSalesTrend(recentOrders.orders || []);
      setSalesTrend(trend);

    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const processRecentActivity = (orders) => {
    return orders
      .slice(0, 5)
      .map(order => ({
        id: order.id,
        type: 'order',
        title: `Nueva orden ${order.order_number}`,
        description: `${order.customer_name} - $${parseFloat(order.total).toLocaleString('es-AR')}`,
        status: order.status,
        time: new Date(order.created_at),
        icon: ShoppingCart
      }));
  };

  const processSalesTrend = (orders) => {
    const last7Days = {};
    const today = new Date();

    // Inicializar últimos 7 días
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = date.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      last7Days[key] = { date: key, ventas: 0, ordenes: 0 };
    }

    // Agregar órdenes
    orders.forEach(order => {
      const orderDate = new Date(order.created_at);
      const key = orderDate.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      
      if (last7Days[key]) {
        last7Days[key].ventas += parseFloat(order.total || 0);
        last7Days[key].ordenes += 1;
      }
    });

    return Object.values(last7Days);
  };

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Hace un momento';
    if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} h`;
    return `Hace ${Math.floor(seconds / 86400)} días`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-50">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 mx-auto"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent absolute top-0 left-1/2 transform -translate-x-1/2"></div>
          </div>
          <p className="mt-6 text-gray-600 font-medium">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const totalProducts = stats.inventory?.total_products || 0;
  const lowStock = stats.inventory?.low_stock_products || 0;
  const outOfStock = stats.inventory?.out_of_stock_products || 0;
  const healthyStock = totalProducts - lowStock - outOfStock;

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue', trend, onClick }) => {
    const colors = {
      blue: 'from-blue-500 to-blue-600',
      green: 'from-green-500 to-green-600',
      yellow: 'from-yellow-500 to-yellow-600',
      red: 'from-red-500 to-red-600',
      purple: 'from-purple-500 to-purple-600',
      orange: 'from-orange-500 to-orange-600'
    };

    return (
      <div 
        className={`relative overflow-hidden rounded-2xl bg-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${onClick ? 'cursor-pointer' : ''}`}
        onClick={onClick}
      >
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
            <p className="text-3xl md:text-4xl font-bold text-gray-900 mb-1">{value}</p>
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-50">
      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg">
                  <TrendingUp className="text-white" size={24} />
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Dashboard</h1>
                  <p className="text-sm text-gray-500">
                    {new Date().toLocaleDateString('es-AR', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>
            </div>
            
            <button
              onClick={loadStats}
              className="flex items-center space-x-2 px-6 py-3 bg-white hover:bg-gray-50 border-2 border-gray-200 hover:border-blue-300 rounded-xl font-medium text-gray-700 transition-all transform hover:scale-105 shadow-sm"
            >
              <RefreshCw size={18} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <StatCard
            icon={DollarSign}
            title="Ingresos Totales"
            value={`$${parseFloat(stats.orders?.total_revenue || 0).toLocaleString('es-AR')}`}
            subtitle={`${stats.orders?.total_orders || 0} órdenes`}
            color="green"
            trend={12.5}
          />
          
          <StatCard
            icon={ShoppingCart}
            title="Órdenes Pendientes"
            value={stats.orders?.pending_orders || 0}
            subtitle="Requieren atención"
            color="yellow"
            trend={-5.2}
          />
          
          <StatCard
            icon={Package}
            title="Productos Activos"
            value={stats.inventory?.active_products || 0}
            subtitle={`${lowStock} con stock bajo`}
            color="blue"
            trend={8.3}
          />
          
          <StatCard
            icon={Factory}
            title="En Producción"
            value={stats.production?.in_progress_orders || 0}
            subtitle={`${stats.production?.pending_orders || 0} pendientes`}
            color="purple"
            trend={15.7}
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Gráfico de Tendencia - 2 columns */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Tendencia de Ventas</h3>
                <p className="text-sm text-gray-500">Últimos 7 días</p>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Activity className="text-blue-500" size={20} />
                <span className="font-medium text-gray-600">
                  {salesTrend.reduce((sum, day) => sum + day.ordenes, 0)} órdenes
                </span>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={salesTrend}>
                <defs>
                  <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis 
                  dataKey="date" 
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
                    return [value, 'Órdenes'];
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

          {/* Actividad Reciente - 1 column */}
<div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col">
  <div className="flex items-center justify-between p-6 pb-4 flex-shrink-0">
    <h3 className="text-xl font-bold text-gray-900">Actividad Reciente</h3>
    <Bell className="text-blue-500" size={20} />
  </div>

  <div className="overflow-y-auto px-6 pb-6" style={{ maxHeight: '400px' }}>
    <div className="space-y-4">
              {recentActivity.length > 0 ? (
                recentActivity.map((activity, index) => {
                  const Icon = activity.icon;
                  const statusColors = {
                    PENDIENTE: 'bg-yellow-100 text-yellow-700',
                    APROBADO: 'bg-green-100 text-green-700',
                    RECHAZADO: 'bg-red-100 text-red-700'
                  };

                  return (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex-shrink-0 p-2 bg-blue-100 rounded-lg">
                        <Icon size={16} className="text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {activity.title}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {activity.description}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[activity.status] || 'bg-gray-100 text-gray-700'}`}>
                            {activity.status}
                          </span>
                          <span className="text-xs text-gray-400">
                            {getTimeAgo(activity.time)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <Activity size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No hay actividad reciente</p>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>

        {/* Status Cards Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Estado de Órdenes */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Estado de Órdenes</h3>
              <ShoppingCart className="text-blue-500" size={20} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border-2 border-green-100 hover:border-green-200 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle size={18} className="text-green-600" />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Aprobadas</span>
                </div>
                <span className="text-2xl font-bold text-green-600">{stats.orders?.approved_orders || 0}</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-xl border-2 border-yellow-100 hover:border-yellow-200 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <Clock size={18} className="text-yellow-600" />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Pendientes</span>
                </div>
                <span className="text-2xl font-bold text-yellow-600">{stats.orders?.pending_orders || 0}</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border-2 border-blue-100 hover:border-blue-200 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <CheckCircle size={18} className="text-blue-600" />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Entregadas</span>
                </div>
                <span className="text-2xl font-bold text-blue-600">{stats.orders?.delivered_orders || 0}</span>
              </div>

              <div className="flex items-center justify-between p-4 bg-red-50 rounded-xl border-2 border-red-100 hover:border-red-200 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <AlertCircle size={18} className="text-red-600" />
                  </div>
                  <span className="text-sm font-semibold text-gray-700">Rechazadas</span>
                </div>
                <span className="text-2xl font-bold text-red-600">{stats.orders?.rejected_orders || 0}</span>
              </div>
            </div>
          </div>

          {/* Inventario */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Inventario</h3>
              <Package className="text-green-500" size={20} />
            </div>
            
            {/* Valor Total */}
            <div className="mb-6 p-5 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border-2 border-blue-100">
              <p className="text-sm font-medium text-gray-600 mb-2">Valor Total Inventario</p>
              <p className="text-3xl font-bold text-blue-600">
                ${parseFloat(stats.inventory?.total_inventory_value || 0).toLocaleString('es-AR')}
              </p>
            </div>

            {/* Progress Bars */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-gray-700">Stock Saludable</span>
                  <span className="font-bold text-green-600">{healthyStock}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-green-500 to-green-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${totalProducts > 0 ? (healthyStock / totalProducts) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-gray-700">Stock Bajo</span>
                  <span className="font-bold text-yellow-600">{lowStock}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-yellow-500 to-yellow-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${totalProducts > 0 ? (lowStock / totalProducts) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-gray-700">Sin Stock</span>
                  <span className="font-bold text-red-600">{outOfStock}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-red-500 to-red-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${totalProducts > 0 ? (outOfStock / totalProducts) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Producción */}
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Producción</h3>
              <Factory className="text-purple-500" size={20} />
            </div>
            
            {/* Total Completadas */}
            <div className="text-center mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border-2 border-purple-100">
              <p className="text-sm font-medium text-gray-600 mb-2">Total Completadas</p>
              <p className="text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                {stats.production?.completed_orders || 0}
              </p>
            </div>
            
            {/* Grid Estados */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center p-4 bg-yellow-50 rounded-xl border-2 border-yellow-100 hover:scale-105 transition-transform cursor-pointer">
                <p className="text-xs font-medium text-gray-600 mb-1">Pendientes</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {stats.production?.pending_orders || 0}
                </p>
              </div>
              
              <div className="text-center p-4 bg-blue-50 rounded-xl border-2 border-blue-100 hover:scale-105 transition-transform cursor-pointer">
                <p className="text-xs font-medium text-gray-600 mb-1">En Proceso</p>
                <p className="text-2xl font-bold text-blue-600">
                  {stats.production?.in_progress_orders || 0}
                </p>
              </div>
            </div>
            
            {/* Tiempo Promedio */}
            {stats.production?.avg_production_time_minutes > 0 && (
              <div className="pt-4 border-t-2 border-gray-100">
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <Clock className="text-purple-500" size={16} />
                    <span className="text-sm font-medium text-gray-700">Tiempo promedio</span>
                  </div>
                  <span className="text-lg font-bold text-purple-600">
                    {Math.round(stats.production.avg_production_time_minutes)} min
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
              <Zap className="text-blue-500" size={24} />
              <span>Acciones Rápidas</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button 
  onClick={() => navigate('/admin/orders?status=PENDIENTE')}
  className="group p-6 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:bg-gradient-to-br hover:from-blue-50 hover:to-purple-50 transition-all text-left transform hover:scale-105"
>
  <div className="flex items-center justify-between mb-3">
    <ShoppingCart className="text-blue-500 group-hover:scale-110 transition-transform" size={28} />
    <ChevronRight className="text-gray-400 group-hover:text-blue-500 transition-colors" size={20} />
  </div>
  <p className="font-bold text-gray-900 mb-1">Órdenes Pendientes</p>
  <p className="text-sm text-gray-600">
    {stats.orders?.pending_orders || 0} órdenes esperando
  </p>
</button>

<button 
  onClick={() => navigate('/admin/inventory')}
  className="group p-6 border-2 border-gray-200 rounded-xl hover:border-green-300 hover:bg-gradient-to-br hover:from-green-50 hover:to-blue-50 transition-all text-left transform hover:scale-105"
>
  <div className="flex items-center justify-between mb-3">
    <Package className="text-green-500 group-hover:scale-110 transition-transform" size={28} />
    <ChevronRight className="text-gray-400 group-hover:text-green-500 transition-colors" size={20} />
  </div>
  <p className="font-bold text-gray-900 mb-1">Stock Bajo</p>
  <p className="text-sm text-gray-600">
    {lowStock} productos críticos
  </p>
</button>

<button 
  onClick={() => navigate('/admin/orders')}
  className="group p-6 border-2 border-gray-200 rounded-xl hover:border-purple-300 hover:bg-gradient-to-br hover:from-purple-50 hover:to-pink-50 transition-all text-left transform hover:scale-105"
>
  <div className="flex items-center justify-between mb-3">
    <Factory className="text-purple-500 group-hover:scale-110 transition-transform" size={28} />
    <ChevronRight className="text-gray-400 group-hover:text-purple-500 transition-colors" size={20} />
  </div>
  <p className="font-bold text-gray-900 mb-1">Producción</p>
  <p className="text-sm text-gray-600">
    {stats.production?.in_progress_orders || 0} en proceso
  </p>
</button>

<button 
  onClick={() => navigate('/admin/orders')}
  className="group p-6 border-2 border-gray-200 rounded-xl hover:border-orange-300 hover:bg-gradient-to-br hover:from-orange-50 hover:to-yellow-50 transition-all text-left transform hover:scale-105"
>
  <div className="flex items-center justify-between mb-3">
    <TrendingUp className="text-orange-500 group-hover:scale-110 transition-transform" size={28} />
    <ChevronRight className="text-gray-400 group-hover:text-orange-500 transition-colors" size={20} />
  </div>
  <p className="font-bold text-gray-900 mb-1">Ver Reportes</p>
  <p className="text-sm text-gray-600">
    Análisis completo
  </p>
</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
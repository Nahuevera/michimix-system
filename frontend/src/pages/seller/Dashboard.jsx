import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Users,
  Package,
  Plus,
  Eye,
  Clock,
  CheckCircle,
  TrendingUp,
  Activity,
  RefreshCw,
  Calendar,
  Bell,
  ChevronRight,
  Zap,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { orderService } from '../../services/api';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const SellerDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    todayOrders: 0,
    monthOrders: 0,
    totalCustomers: 0,
    pendingOrders: 0,
    approvedOrders: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersTrend, setOrdersTrend] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Cargar órdenes
      const ordersData = await orderService.getOrders({ page: 1, limit: 100 });
      const orders = ordersData.orders || [];

      // Cargar clientes
      const customersData = await orderService.getCustomers({ page: 1, limit: 1000 });
      const customers = customersData.customers || [];

      // Calcular estadísticas
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const todayOrders = orders.filter(o => new Date(o.created_at) >= today);
      const monthOrders = orders.filter(o => new Date(o.created_at) >= firstDayOfMonth);
      const pendingOrders = orders.filter(o => o.status === 'PENDIENTE');
      const approvedOrders = orders.filter(o => o.status === 'APROBADO');

      setStats({
        todayOrders: todayOrders.length,
        monthOrders: monthOrders.length,
        totalCustomers: customers.length,
        pendingOrders: pendingOrders.length,
        approvedOrders: approvedOrders.length
      });

      // Órdenes recientes (últimas 5)
      setRecentOrders(orders.slice(0, 5));

      // Tendencia de órdenes (últimos 7 días)
      const trend = processOrdersTrend(orders);
      setOrdersTrend(trend);

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const processOrdersTrend = (orders) => {
    const last7Days = {};
    const today = new Date();

    // Inicializar últimos 7 días
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = date.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      last7Days[key] = { date: key, ordenes: 0 };
    }

    // Agregar órdenes
    orders.forEach(order => {
      const orderDate = new Date(order.created_at);
      const key = orderDate.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      
      if (last7Days[key]) {
        last7Days[key].ordenes += 1;
      }
    });

    return Object.values(last7Days);
  };

  const getStatusBadgeColor = (status) => {
    const badges = {
      PENDIENTE: { bgLight: 'bg-yellow-50', textColor: 'text-yellow-700', color: 'bg-yellow-500' },
      APROBADO: { bgLight: 'bg-green-50', textColor: 'text-green-700', color: 'bg-green-500' },
      RECHAZADO: { bgLight: 'bg-red-50', textColor: 'text-red-700', color: 'bg-red-500' },
      PRODUCCION: { bgLight: 'bg-blue-50', textColor: 'text-blue-700', color: 'bg-blue-500' },
      ENTREGADO: { bgLight: 'bg-gray-50', textColor: 'text-gray-700', color: 'bg-gray-500' }
    };
    return badges[status] || badges.PENDIENTE;
  };

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    
    if (seconds < 60) return 'Hace un momento';
    if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} h`;
    return `Hace ${Math.floor(seconds / 86400)} días`;
  };

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue', trend, onClick }) => {
    const colors = {
      blue: 'from-blue-500 to-blue-600',
      green: 'from-green-500 to-green-600',
      yellow: 'from-yellow-500 to-yellow-600',
      orange: 'from-orange-500 to-orange-600',
      purple: 'from-purple-500 to-purple-600'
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
                  <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Panel de Ventas</h1>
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
            
            <div className="flex space-x-3">
              <button
                onClick={loadDashboardData}
                className="flex items-center space-x-2 px-6 py-3 bg-white hover:bg-gray-50 border-2 border-gray-200 hover:border-blue-300 rounded-xl font-medium text-gray-700 transition-all transform hover:scale-105 shadow-sm"
              >
                <RefreshCw size={18} />
                <span>Actualizar</span>
              </button>

              <button
                onClick={() => navigate('/seller/orders/new')}
                className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-medium transition-all transform hover:scale-105 shadow-lg"
              >
                <Plus size={20} />
                <span>Nueva Orden</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <StatCard
            icon={ShoppingCart}
            title="Órdenes Hoy"
            value={stats.todayOrders}
            subtitle="Creadas hoy"
            color="blue"
            trend={12.5}
          />
          
          <StatCard
            icon={Calendar}
            title="Órdenes del Mes"
            value={stats.monthOrders}
            subtitle="En este mes"
            color="purple"
            trend={8.3}
          />
          
          <StatCard
            icon={Clock}
            title="Pendientes"
            value={stats.pendingOrders}
            subtitle="Esperando aprobación"
            color="yellow"
            onClick={() => navigate('/seller/orders')}
          />
          
          <StatCard
            icon={Users}
            title="Mis Clientes"
            value={stats.totalCustomers}
            subtitle="Total registrados"
            color="orange"
            onClick={() => navigate('/seller/customers')}
          />
        </div>

{/* Main Content Grid */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
  {/* Gráfico de Tendencia - 2 columns */}
  <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
    <div className="flex items-center justify-between mb-6">
      <div>
        <h3 className="text-xl font-bold text-gray-900">Tendencia de Órdenes</h3>
        <p className="text-sm text-gray-500">Últimos 7 días</p>
      </div>
      <div className="flex items-center space-x-2 text-sm">
        <Activity className="text-blue-500" size={20} />
        <span className="font-medium text-gray-600">
          {ordersTrend.reduce((sum, day) => sum + day.ordenes, 0)} órdenes
        </span>
      </div>
    </div>

    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={ordersTrend}>
        <defs>
          <linearGradient id="colorOrdenes" x1="0" y1="0" x2="0" y2="1">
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
          formatter={(value) => [value, 'Órdenes']}
        />
        <Area 
          type="monotone" 
          dataKey="ordenes" 
          stroke="#3B82F6" 
          strokeWidth={3}
          fillOpacity={1} 
          fill="url(#colorOrdenes)"
        />
      </AreaChart>
    </ResponsiveContainer>
  </div>

  {/* Actividad Reciente - 1 column - SCROLLEABLE */}
  <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col">
    <div className="flex items-center justify-between p-6 pb-4 flex-shrink-0">
      <h3 className="text-xl font-bold text-gray-900">Actividad Reciente</h3>
      <Bell className="text-blue-500" size={20} />
    </div>

    <div className="overflow-y-auto px-6 pb-6" style={{ maxHeight: '400px' }}>
      <div className="space-y-4">
        {recentOrders.length > 0 ? (
          recentOrders.map((order) => {
            const statusBadge = getStatusBadgeColor(order.status);

            return (
              <div 
                key={order.id} 
                className="flex items-start space-x-3 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <div className="flex-shrink-0 p-2 bg-blue-100 rounded-lg">
                  <ShoppingCart size={16} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {order.order_number}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {order.customer_name}
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusBadge.bgLight} ${statusBadge.textColor}`}>
                      <span className={`inline-block w-1.5 h-1.5 rounded-full ${statusBadge.color} mr-1`}></span>
                      {order.status}
                    </span>
                    <span className="text-xs text-gray-400">
                      {getTimeAgo(order.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 text-gray-400">
            <Activity size={32} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No hay actividad reciente</p>
          </div>
        )}
      </div>
    </div>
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

  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    <button 
      onClick={() => navigate('/seller/orders/new')}
      className="group p-6 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:bg-gradient-to-br hover:from-blue-50 hover:to-purple-50 transition-all text-left transform hover:scale-105"
    >
      <div className="flex items-center justify-between mb-3">
        <Plus className="text-blue-500 group-hover:scale-110 transition-transform" size={28} />
        <ChevronRight className="text-gray-400 group-hover:text-blue-500 transition-colors" size={20} />
      </div>
      <p className="font-bold text-gray-900 mb-1">Crear Orden</p>
      <p className="text-sm text-gray-600">Nueva orden de venta</p>
    </button>

    <button 
      onClick={() => navigate('/seller/customers')}
      className="group p-6 border-2 border-gray-200 rounded-xl hover:border-orange-300 hover:bg-gradient-to-br hover:from-orange-50 hover:to-yellow-50 transition-all text-left transform hover:scale-105"
    >
      <div className="flex items-center justify-between mb-3">
        <Users className="text-orange-500 group-hover:scale-110 transition-transform" size={28} />
        <ChevronRight className="text-gray-400 group-hover:text-orange-500 transition-colors" size={20} />
      </div>
      <p className="font-bold text-gray-900 mb-1">Mis Clientes</p>
      <p className="text-sm text-gray-600">{stats.totalCustomers} clientes registrados</p>
    </button>

    <button 
      onClick={() => navigate('/seller/products')}
      className="group p-6 border-2 border-gray-200 rounded-xl hover:border-green-300 hover:bg-gradient-to-br hover:from-green-50 hover:to-blue-50 transition-all text-left transform hover:scale-105"
    >
      <div className="flex items-center justify-between mb-3">
        <Package className="text-green-500 group-hover:scale-110 transition-transform" size={28} />
        <ChevronRight className="text-gray-400 group-hover:text-green-500 transition-colors" size={20} />
      </div>
      <p className="font-bold text-gray-900 mb-1">Catálogo</p>
      <p className="text-sm text-gray-600">Ver productos disponibles</p>
    </button>
  </div>
</div>
      </div>
    </div>
  ); 
};

export default SellerDashboard;
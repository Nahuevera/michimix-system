import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Users, Package, Plus, Clock, TrendingUp,
  Activity, RefreshCw, Calendar, Bell, ChevronRight, Zap,
  ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import { orderService } from '../../services/api';
import { logger } from '../../utils/logger';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const SellerDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    todayOrders: 0, monthOrders: 0, totalCustomers: 0, pendingOrders: 0, approvedOrders: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersTrend, setOrdersTrend]   = useState([]);

  useEffect(() => { loadDashboardData(); }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const ordersData    = await orderService.getOrders({ page: 1, limit: 100 });
      const customersData = await orderService.getCustomers({ page: 1, limit: 1000 });
      const orders    = ordersData.orders    || [];
      const customers = customersData.customers || [];
      const now   = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const month = new Date(now.getFullYear(), now.getMonth(), 1);
      setStats({
        todayOrders:    orders.filter(o => new Date(o.created_at) >= today).length,
        monthOrders:    orders.filter(o => new Date(o.created_at) >= month).length,
        totalCustomers: customers.length,
        pendingOrders:  orders.filter(o => o.status === 'PENDIENTE').length,
        approvedOrders: orders.filter(o => o.status === 'APROBADO').length,
      });
      setRecentOrders(orders.slice(0, 6));
      setOrdersTrend(processOrdersTrend(orders));
    } catch (error) {
      logger.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const processOrdersTrend = (orders) => {
    const map = {};
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      map[key] = { date: key, ordenes: 0 };
    }
    orders.forEach(o => {
      const key = new Date(o.created_at).toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
      if (map[key]) map[key].ordenes++;
    });
    return Object.values(map);
  };

  const getStatusBadge = (status) => ({
    PENDIENTE:  { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400'   },
    APROBADO:   { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    RECHAZADO:  { bg: 'bg-red-50',     text: 'text-red-600',     dot: 'bg-red-400'     },
    PRODUCCION: { bg: 'bg-blue-50',    text: 'text-blue-700',    dot: 'bg-blue-400'    },
    ENTREGADO:  { bg: 'bg-gray-100',   text: 'text-gray-600',    dot: 'bg-gray-400'    },
  }[status] || { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400' });

  const getTimeAgo = (date) => {
    const s = Math.floor((new Date() - new Date(date)) / 1000);
    if (s < 60)    return 'Hace un momento';
    if (s < 3600)  return `Hace ${Math.floor(s/60)} min`;
    if (s < 86400) return `Hace ${Math.floor(s/3600)} h`;
    return `Hace ${Math.floor(s/86400)} días`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-50">
        <div className="text-center">
          <div className="relative mx-auto w-14 h-14 mb-5">
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-gray-100" />
            <div className="absolute inset-0 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          </div>
          <p className="text-gray-400 text-sm font-medium">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue', trend, onClick }) => {
    const grad = {
      blue:   'from-blue-500 to-blue-600',
      purple: 'from-violet-500 to-violet-600',
      yellow: 'from-amber-400 to-amber-500',
      orange: 'from-orange-500 to-orange-600',
    }[color];

    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-white shadow-sm border border-gray-100/80 transition-all duration-200 ${
          onClick ? 'cursor-pointer active:scale-95 hover:shadow-md hover:border-gray-200' : 'hover:shadow-md'
        }`}
        onClick={onClick}
      >
        <div className={`absolute inset-0 bg-gradient-to-br ${grad} opacity-[0.045]`} />
        <div className="relative p-4 sm:p-5">
          <div className="flex items-start justify-between mb-3">
            <div className={`p-2.5 rounded-xl bg-gradient-to-br ${grad} shadow-md`}>
              <Icon size={19} className="text-white" />
            </div>
            {trend !== undefined && (
              <span className={`flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
              }`}>
                {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {Math.abs(trend).toFixed(1)}%
              </span>
            )}
          </div>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{title}</p>
          <p className="text-3xl font-bold text-gray-900 leading-none">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`h-0.5 bg-gradient-to-r ${grad}`} />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
              <TrendingUp className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">Panel de Ventas</h1>
              <p className="text-xs text-gray-400 capitalize">
                {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={loadDashboardData}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-blue-300 rounded-xl text-sm font-medium text-gray-600 transition-all shadow-sm active:scale-95">
              <RefreshCw size={16} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
            <button onClick={() => navigate('/seller/orders/new')}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl text-sm font-semibold shadow-lg transition-all active:scale-95">
              <Plus size={17} />
              <span>Nueva Orden</span>
            </button>
          </div>
        </div>

        {/* ── Stats — 2 cols mobile, 4 desktop ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <StatCard icon={ShoppingCart} title="Órdenes Hoy"  value={stats.todayOrders}    subtitle="Creadas hoy"             color="blue"   trend={12.5} />
          <StatCard icon={Calendar}     title="Este Mes"      value={stats.monthOrders}    subtitle="En este mes"             color="purple" trend={8.3}  />
          <StatCard icon={Clock}        title="Pendientes"    value={stats.pendingOrders}  subtitle="Sin aprobar"             color="yellow" onClick={() => navigate('/seller/orders')} />
          <StatCard icon={Users}        title="Clientes"      value={stats.totalCustomers} subtitle="Registrados"             color="orange" onClick={() => navigate('/seller/customers')} />
        </div>

        {/* ── Chart + Feed — stack mobile ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* Chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-bold text-gray-900 text-sm sm:text-base">Tendencia de Órdenes</p>
                <p className="text-xs text-gray-400">Últimos 7 días</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 bg-gray-50 border border-gray-200 px-3 py-1 rounded-full">
                <Activity size={14} className="text-blue-400" />
                {ordersTrend.reduce((s, d) => s + d.ordenes, 0)} órdenes
              </span>
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={ordersTrend}>
                <defs>
                  <linearGradient id="gradOrdenes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} stroke="transparent" />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} stroke="transparent" width={24} />
                <Tooltip
                  contentStyle={{ backgroundColor:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', fontSize:12 }}
                  formatter={(v) => [v, 'Órdenes']}
                />
                <Area type="monotone" dataKey="ordenes" stroke="#3B82F6" strokeWidth={2.5} fill="url(#gradOrdenes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Feed */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <p className="font-bold text-gray-900 text-sm">Actividad Reciente</p>
              <Bell size={16} className="text-blue-400" />
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-2" style={{ maxHeight: 230 }}>
              {recentOrders.length > 0 ? recentOrders.map((order) => {
                const b = getStatusBadge(order.status);
                return (
                  <div key={order.id} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50/70 hover:bg-gray-100/80 transition-colors">
                    <div className="p-1.5 bg-blue-100 rounded-lg flex-shrink-0 mt-0.5">
                      <ShoppingCart size={13} className="text-blue-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-gray-900 truncate">{order.order_number}</p>
                      <p className="text-xs text-gray-400 truncate">{order.customer_name}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold ${b.bg} ${b.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${b.dot}`} />
                          {order.status}
                        </span>
                        <span className="text-[10px] text-gray-400">{getTimeAgo(order.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <div className="flex flex-col items-center justify-center h-full py-8 text-gray-300">
                  <Activity size={24} className="mb-2" />
                  <p className="text-xs">Sin actividad reciente</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Quick Actions ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={18} className="text-blue-500" />
            <p className="font-bold text-gray-900">Acciones Rápidas</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { icon: Plus,    label: 'Crear Orden',  sub: 'Nueva orden de venta',                color: 'blue',   hb: 'hover:border-blue-300   hover:bg-blue-50/60',   ic: 'text-blue-500'    },
              { icon: Users,   label: 'Mis Clientes', sub: `${stats.totalCustomers} registrados`, color: 'orange', hb: 'hover:border-orange-300 hover:bg-orange-50/60', ic: 'text-orange-500'  },
              { icon: Package, label: 'Catálogo',     sub: 'Ver productos disponibles',           color: 'green',  hb: 'hover:border-emerald-300 hover:bg-emerald-50/60', ic: 'text-emerald-500' },
            ].map(({ icon: Icon, label, sub, hb, ic, path }, i) => {
              const paths = ['/seller/orders/new', '/seller/customers', '/seller/products'];
              return (
                <button key={label} onClick={() => navigate(paths[i])}
                  className={`group flex items-center gap-4 p-4 border-2 border-gray-200 rounded-xl text-left transition-all active:scale-[0.98] ${hb}`}>
                  <Icon className={`${ic} flex-shrink-0 transition-transform group-hover:scale-110`} size={24} />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-gray-900">{label}</p>
                    <p className="text-xs text-gray-400 truncate">{sub}</p>
                  </div>
                  <ChevronRight size={17} className="ml-auto text-gray-300 flex-shrink-0 group-hover:text-gray-500 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default SellerDashboard;
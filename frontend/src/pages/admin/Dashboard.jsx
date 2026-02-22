import { useState, useEffect } from 'react';
import {
  Package, ShoppingCart, Factory, TrendingUp, AlertCircle,
  CheckCircle, Clock, ArrowUpRight, ArrowDownRight, Activity,
  RefreshCw, DollarSign, Bell, ChevronRight, Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { orderService, inventoryService, factoryService } from '../../services/api';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

/* ─────────────────────────────
   STAT CARD
───────────────────────────── */
const StatCard = ({ icon: Icon, title, value, subtitle, color = 'blue', trend, onClick }) => {
  const gradients = {
    blue:   'from-blue-500 to-blue-600',
    green:  'from-green-500 to-green-600',
    yellow: 'from-yellow-500 to-yellow-600',
    purple: 'from-purple-500 to-purple-600',
    red:    'from-red-500 to-red-600',
    orange: 'from-orange-500 to-orange-600',
  };
  const g = gradients[color];
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 ${onClick ? 'cursor-pointer active:scale-95' : ''}`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${g} opacity-[0.04]`} />
      <div className="relative p-4 sm:p-6">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 sm:p-3 rounded-xl bg-gradient-to-br ${g} shadow-md`}>
            <Icon size={20} className="text-white" />
          </div>
          {trend !== undefined && (
            <div className={`flex items-center space-x-0.5 px-2 py-1 rounded-full text-xs font-bold ${trend >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              <span>{Math.abs(trend).toFixed(1)}%</span>
            </div>
          )}
        </div>
        <p className="text-xs font-medium text-gray-500 mb-1">{title}</p>
        <p className="text-2xl sm:text-3xl font-bold text-gray-900 leading-none">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`h-0.5 bg-gradient-to-r ${g}`} />
    </div>
  );
};

/* ─────────────────────────────
   TOOLTIP CUSTOM
───────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border-2 border-gray-100 rounded-xl shadow-lg p-3 text-xs">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map(({ name, value, color }) => (
        <p key={name} style={{ color }}>
          {name === 'ventas' ? `$${value.toLocaleString('es-AR')}` : `${value} órdenes`}
        </p>
      ))}
    </div>
  );
};

/* ─────────────────────────────
   DASHBOARD
───────────────────────────── */
const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ orders: null, inventory: null, production: null });
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);
  const [salesTrend, setSalesTrend] = useState([]);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const [ordersData, inventoryData, productionData, recentOrders] = await Promise.all([
        orderService.getOrderStats(),
        inventoryService.getInventoryStats(),
        factoryService.getProductionStats(),
        orderService.getOrders({ page: 1, limit: 100 }),
      ]);
      setStats({ orders: ordersData, inventory: inventoryData, production: productionData });
      setRecentActivity((recentOrders.orders || []).slice(0, 5).map(o => ({
        id: o.id,
        title: o.order_number,
        description: `${o.customer_name} · $${parseFloat(o.total).toLocaleString('es-AR')}`,
        status: o.status,
        time: new Date(o.created_at),
        icon: ShoppingCart,
      })));
      const last7 = {};
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const k = d.toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
        last7[k] = { date: k, ventas: 0, ordenes: 0 };
      }
      (recentOrders.orders || []).forEach(o => {
        const k = new Date(o.created_at).toLocaleDateString('es-AR', { month: 'short', day: 'numeric' });
        if (last7[k]) { last7[k].ventas += parseFloat(o.total || 0); last7[k].ordenes += 1; }
      });
      setSalesTrend(Object.values(last7));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getTimeAgo = (date) => {
    const s = Math.floor((new Date() - date) / 1000);
    if (s < 60) return 'Ahora';
    if (s < 3600) return `Hace ${Math.floor(s / 60)}m`;
    if (s < 86400) return `Hace ${Math.floor(s / 3600)}h`;
    return `Hace ${Math.floor(s / 86400)}d`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent mx-auto mb-3" />
          <p className="text-sm text-gray-500 font-medium">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const totalProducts = stats.inventory?.total_products || 0;
  const lowStock = stats.inventory?.low_stock_products || 0;
  const outOfStock = stats.inventory?.out_of_stock_products || 0;
  const healthyStock = totalProducts - lowStock - outOfStock;

  const statusColors = {
    PENDIENTE: 'bg-yellow-100 text-yellow-700',
    APROBADO:  'bg-green-100 text-green-700',
    RECHAZADO: 'bg-red-100 text-red-700',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">

        {/* ── HEADER ── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-0.5 capitalize">
              {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </p>
          </div>
          <button
            onClick={loadStats}
            className="flex items-center space-x-2 px-3 sm:px-5 py-2.5 bg-white hover:bg-gray-50 border-2 border-gray-200 rounded-xl text-sm font-medium text-gray-600 transition-all shadow-sm"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>

        {/* ── STATS GRID ──
             2 cols mobile, 4 cols desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
            title="Pendientes"
            value={stats.orders?.pending_orders || 0}
            subtitle="Requieren atención"
            color="yellow"
            trend={-5.2}
          />
          <StatCard
            icon={Package}
            title="Productos"
            value={stats.inventory?.active_products || 0}
            subtitle={`${lowStock} con stock bajo`}
            color="blue"
            trend={8.3}
          />
          <StatCard
            icon={Factory}
            title="Producción"
            value={stats.production?.in_progress_orders || 0}
            subtitle={`${stats.production?.pending_orders || 0} pendientes`}
            color="purple"
            trend={15.7}
          />
        </div>

        {/* ── GRÁFICO + ACTIVIDAD
             Stacked en mobile, side-by-side en lg ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">

          {/* Gráfico — full en mobile, 2/3 en desktop */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">Tendencia de Ventas</h3>
                <p className="text-xs text-gray-400">Últimos 7 días</p>
              </div>
              <div className="flex items-center space-x-1.5 text-xs text-gray-500 bg-blue-50 px-3 py-1.5 rounded-full">
                <Activity size={14} className="text-blue-500" />
                <span className="font-medium">{salesTrend.reduce((s, d) => s + d.ordenes, 0)} órd.</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={salesTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#f3f4f6" />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} stroke="#f3f4f6" />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="ventas" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#gVentas)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Actividad reciente */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
              <h3 className="font-bold text-gray-900 text-sm">Actividad Reciente</h3>
              <Bell size={16} className="text-blue-400" />
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2" style={{ maxHeight: 240 }}>
              {recentActivity.length > 0 ? recentActivity.map((a, i) => {
                const Icon = a.icon;
                return (
                  <div key={i} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-xl">
                    <div className="p-1.5 bg-blue-100 rounded-lg flex-shrink-0">
                      <Icon size={14} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">{a.title}</p>
                      <p className="text-[11px] text-gray-500 truncate">{a.description}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${statusColors[a.status] || 'bg-gray-100 text-gray-600'}`}>
                          {a.status}
                        </span>
                        <span className="text-[10px] text-gray-400">{getTimeAgo(a.time)}</span>
                      </div>
                    </div>
                  </div>
                );
              }) : (
                <div className="text-center py-8 text-gray-300">
                  <Activity size={28} className="mx-auto mb-2" />
                  <p className="text-xs">Sin actividad reciente</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── STATUS CARDS
             1 col mobile, 3 cols desktop ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">

          {/* Estado de Órdenes */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-sm">Estado de Órdenes</h3>
              <ShoppingCart size={16} className="text-blue-400" />
            </div>
            {[
              { label: 'Aprobadas',  value: stats.orders?.approved_orders || 0,  color: 'green',  icon: CheckCircle },
              { label: 'Pendientes', value: stats.orders?.pending_orders || 0,   color: 'yellow', icon: Clock       },
              { label: 'Entregadas', value: stats.orders?.delivered_orders || 0, color: 'blue',   icon: CheckCircle },
              { label: 'Rechazadas', value: stats.orders?.rejected_orders || 0,  color: 'red',    icon: AlertCircle },
            ].map(({ label, value, color, icon: Icon }) => (
              <div key={label} className={`flex items-center justify-between p-3 bg-${color}-50 rounded-xl mb-2 last:mb-0`}>
                <div className="flex items-center space-x-2">
                  <div className={`p-1.5 bg-${color}-100 rounded-lg`}>
                    <Icon size={14} className={`text-${color}-600`} />
                  </div>
                  <span className="text-xs font-semibold text-gray-700">{label}</span>
                </div>
                <span className={`text-xl font-bold text-${color}-600`}>{value}</span>
              </div>
            ))}
          </div>

          {/* Inventario */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-sm">Inventario</h3>
              <Package size={16} className="text-green-400" />
            </div>
            <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl mb-4">
              <p className="text-xs text-gray-500 mb-1">Valor Total</p>
              <p className="text-xl font-bold text-blue-600">
                ${parseFloat(stats.inventory?.total_inventory_value || 0).toLocaleString('es-AR')}
              </p>
            </div>
            {[
              { label: 'Saludable', value: healthyStock, pct: totalProducts > 0 ? (healthyStock / totalProducts) * 100 : 0, color: 'green'  },
              { label: 'Stock Bajo', value: lowStock,    pct: totalProducts > 0 ? (lowStock / totalProducts) * 100 : 0,    color: 'yellow' },
              { label: 'Sin Stock',  value: outOfStock,  pct: totalProducts > 0 ? (outOfStock / totalProducts) * 100 : 0,  color: 'red'    },
            ].map(({ label, value, pct, color }) => (
              <div key={label} className="mb-3 last:mb-0">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600 font-medium">{label}</span>
                  <span className={`font-bold text-${color}-600`}>{value}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div className={`bg-gradient-to-r from-${color}-400 to-${color}-500 h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Producción */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-sm">Producción</h3>
              <Factory size={16} className="text-purple-400" />
            </div>
            <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl text-center mb-4">
              <p className="text-xs text-gray-500 mb-1">Completadas</p>
              <p className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                {stats.production?.completed_orders || 0}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-3 bg-yellow-50 rounded-xl border border-yellow-100">
                <p className="text-xs text-gray-500 mb-1">Pendientes</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.production?.pending_orders || 0}</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-gray-500 mb-1">En Proceso</p>
                <p className="text-2xl font-bold text-blue-600">{stats.production?.in_progress_orders || 0}</p>
              </div>
            </div>
            {stats.production?.avg_production_time_minutes > 0 && (
              <div className="mt-3 flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center space-x-1.5">
                  <Clock size={14} className="text-purple-500" />
                  <span className="text-xs text-gray-600">Promedio</span>
                </div>
                <span className="text-sm font-bold text-purple-600">
                  {Math.round(stats.production.avg_production_time_minutes)} min
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ── ACCIONES RÁPIDAS
             2 cols mobile, 4 cols desktop ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center space-x-2 mb-4">
            <Zap size={18} className="text-blue-500" />
            <h3 className="font-bold text-gray-900">Acciones Rápidas</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                icon: ShoppingCart, color: 'blue', label: 'Órdenes Pendientes',
                sub: `${stats.orders?.pending_orders || 0} esperando`,
                onClick: () => navigate('/admin/orders?status=PENDIENTE'),
                hover: 'hover:border-blue-200 hover:bg-blue-50/50',
              },
              {
                icon: Package, color: 'green', label: 'Stock Bajo',
                sub: `${lowStock} críticos`,
                onClick: () => navigate('/admin/inventory'),
                hover: 'hover:border-green-200 hover:bg-green-50/50',
              },
              {
                icon: Factory, color: 'purple', label: 'Producción',
                sub: `${stats.production?.in_progress_orders || 0} en proceso`,
                onClick: () => navigate('/admin/orders'),
                hover: 'hover:border-purple-200 hover:bg-purple-50/50',
              },
              {
                icon: TrendingUp, color: 'orange', label: 'Reportes',
                sub: 'Análisis completo',
                onClick: () => navigate('/admin/reports'),
                hover: 'hover:border-orange-200 hover:bg-orange-50/50',
              },
            ].map(({ icon: Icon, color, label, sub, onClick, hover }) => (
              <button
                key={label}
                onClick={onClick}
                className={`group p-4 border-2 border-gray-100 rounded-xl ${hover} transition-all text-left active:scale-95`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 bg-${color}-100 rounded-lg`}>
                    <Icon size={18} className={`text-${color}-600`} />
                  </div>
                  <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Users,
  Package,
  Plus,
  Eye,
  Clock
} from 'lucide-react';
import { orderService } from '../../services/api';

const SellerDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    todayOrders: 0,
    monthOrders: 0,
    todayRevenue: 0,
    monthRevenue: 0,
    totalCustomers: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);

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

      const todayRevenue = todayOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
      const monthRevenue = monthOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);

      setStats({
        todayOrders: todayOrders.length,
        monthOrders: monthOrders.length,
        todayRevenue,
        monthRevenue,
        totalCustomers: customers.length
      });

      // Órdenes recientes (últimas 5)
      setRecentOrders(orders.slice(0, 5));

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status) => {
    const colors = {
      'PENDIENTE': 'bg-yellow-100 text-yellow-800',
      'APROBADO': 'bg-green-100 text-green-800',
      'RECHAZADO': 'bg-red-100 text-red-800',
      'EN_PRODUCCION': 'bg-blue-100 text-blue-800',
      'ENTREGADO': 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Panel de Ventas</h1>
          <p className="text-gray-600 mt-2">Bienvenido a tu dashboard de vendedor</p>
        </div>

        <button
          onClick={() => navigate('/seller/orders/new')}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>Nueva Orden</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Órdenes Hoy */}
        <div className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <ShoppingCart className="text-blue-600" size={24} />
            </div>
            <div className="flex items-center text-blue-600 text-sm font-medium">
              <Clock size={16} className="mr-1" />
              Hoy
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Órdenes de Hoy</p>
          <p className="text-3xl font-bold text-gray-900">{stats.todayOrders}</p>
        </div>

        {/* Órdenes Mes */}
        <div className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <ShoppingCart className="text-purple-600" size={24} />
            </div>
            <div className="flex items-center text-purple-600 text-sm font-medium">
              <TrendingUp size={16} className="mr-1" />
              Este mes
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Órdenes del Mes</p>
          <p className="text-3xl font-bold text-gray-900">{stats.monthOrders}</p>
        </div>

        {/* Ventas Mes */}
        <div className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="text-green-600" size={24} />
            </div>
            <div className="flex items-center text-green-600 text-sm font-medium">
              <TrendingUp size={16} className="mr-1" />
              +{((stats.monthRevenue / (stats.todayRevenue || 1)) * 100).toFixed(0)}%
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Ventas del Mes</p>
          <p className="text-3xl font-bold text-gray-900">
            ${stats.monthRevenue.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </p>
        </div>

        {/* Clientes */}
        <div className="card hover:shadow-lg transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-orange-100 rounded-lg">
              <Users className="text-orange-600" size={24} />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Total Clientes</p>
          <p className="text-3xl font-bold text-gray-900">{stats.totalCustomers}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <button
          onClick={() => navigate('/seller/orders/new')}
          className="card hover:shadow-lg transition-all hover:scale-105 cursor-pointer group"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-primary-100 rounded-lg group-hover:bg-primary-200 transition-colors">
              <Plus className="text-primary-600" size={24} />
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">Crear Orden</p>
              <p className="text-sm text-gray-600">Nueva orden de venta</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => navigate('/seller/customers')}
          className="card hover:shadow-lg transition-all hover:scale-105 cursor-pointer group"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
              <Users className="text-blue-600" size={24} />
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">Mis Clientes</p>
              <p className="text-sm text-gray-600">Gestionar clientes</p>
            </div>
          </div>
        </button>

        <button
          onClick={() => navigate('/seller/products')}
          className="card hover:shadow-lg transition-all hover:scale-105 cursor-pointer group"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
              <Package className="text-green-600" size={24} />
            </div>
            <div className="text-left">
              <p className="font-semibold text-gray-900">Catálogo</p>
              <p className="text-sm text-gray-600">Ver productos</p>
            </div>
          </div>
        </button>
      </div>

      {/* Órdenes Recientes */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Órdenes Recientes</h2>
          <button
            onClick={() => navigate('/seller/orders')}
            className="text-primary-600 hover:text-primary-700 font-medium text-sm"
          >
            Ver todas →
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingCart className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600">No hay órdenes registradas</p>
            <button
              onClick={() => navigate('/seller/orders/new')}
              className="mt-4 btn btn-primary"
            >
              Crear Primera Orden
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Orden
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">{order.order_number}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {order.customer_name}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      ${parseFloat(order.total).toLocaleString('es-AR')}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(order.created_at).toLocaleDateString('es-AR')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => navigate(`/seller/orders/${order.id}`)}
                        className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Ver detalles"
                      >
                        <Eye size={18} className="text-blue-600" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerDashboard;
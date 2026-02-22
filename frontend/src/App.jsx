import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminLayout from './components/layout/AdminLayout';
import SellerLayout from './components/layout/SellerLayout';
import SellerDashboard from './pages/seller/Dashboard';
import { NotificationProvider } from './contexts/NotificationContext'; // ← NUEVO

// Pages
import Login from '../../frontend/src/pages/auth/Login';
import Dashboard from './pages/admin/Dashboard';
import Products from './pages/admin/Products';
import Orders from './pages/admin/Orders';
import Production from './pages/admin/Production';
import Customers from './pages/admin/Customers';
import Reports from './pages/admin/Reports';
import Users from './pages/admin/Users';
import NewOrder from './pages/seller/NewOrder';
import SellerCustomers from './pages/seller/Customers';
import SellerProducts from './pages/seller/Products';
import FactoryLayout from './components/layout/FactoryLayout';
import FactoryDashboard from './pages/factory/Dashboard';
import FactoryProduction from './pages/factory/Production';
import FactoryOrders from './pages/factory/Orders';
import FactoryDashboardTable from './pages/factory/Dashboard';
import FactoryProductionTable from './pages/factory/Production';
import SellerOrders from './pages/seller/SellerOrders';
import SellerReports from './pages/seller/SellerReports';
import FactoryStock from './pages/factory/FactoryStock';
import FactoryReports from './pages/factory/FactoryReports';
import AdminStockAlerts from './pages/admin/AdminStockAlerts';
import RawMaterials from './pages/admin/RawMaterials';



// Componente para redirigir según el rol
const RoleBasedRedirect = () => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  switch (user?.role) {
    case 'ADMIN':
      return <Navigate to="/admin" replace />;
    case 'SELLER':
      return <Navigate to="/seller" replace />;
    case 'FACTORY':
      return <Navigate to="/factory" replace />;
    case 'LOGISTICS':
      return <Navigate to="/logistics" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

const App = () => {
  return (
    <AuthProvider>
      <NotificationProvider> 
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="orders" element={<Orders />} />
            <Route path="production" element={<Production />} />
            <Route path="customers" element={<Customers />} />
            <Route path="reports" element={<Reports />} />
            <Route path="users" element={<Users />} />
            <Route path="/admin/stock-alerts" element={<AdminStockAlerts />} />
            <Route path="/admin/raw-materials" element={<RawMaterials userRole="ADMIN" />} />

          </Route>

          {/* Seller Routes */}
          <Route
            path="/seller"
            element={
              <ProtectedRoute requiredRole="SELLER">
                <SellerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<SellerDashboard />} />
            <Route path="orders/new" element={<NewOrder />} />
            <Route path="customers" element={<SellerCustomers />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="/seller/orders" element={<SellerOrders />} />
            <Route path="/seller/reports" element={<SellerReports />} />

          </Route>

          // Agregar rutas de Factory:
<Route path="/factory" element={
  <ProtectedRoute requiredRole="FACTORY">
    <FactoryLayout />
  </ProtectedRoute>
}>
  <Route index element={<FactoryDashboardTable />} />
  <Route path="production" element={<FactoryProductionTable />} />
  <Route path="orders" element={<FactoryOrders />} />,
  <Route path="/factory/stock" element={<FactoryStock />} />
<Route path="/factory/reports" element={<FactoryReports />} />
</Route>

          {/* Root Redirect - Redirige según el rol */}
          <Route path="/" element={<RoleBasedRedirect />} />
          
          {/* Catch all - Redirige según el rol */}
          <Route path="*" element={<RoleBasedRedirect />} />
        </Routes>
      </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Package, ShoppingCart, Factory, Users,
  BarChart3, LogOut, UserCog, AlertTriangle, Menu, X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/admin',               icon: Home,          label: 'Dashboard'  },
    { path: '/admin/products',      icon: Package,       label: 'Productos'  },
    { path: '/admin/orders',        icon: ShoppingCart,  label: 'Órdenes'    },
    { path: '/admin/production',    icon: Factory,       label: 'Producción' },
    { path: '/admin/customers',     icon: Users,         label: 'Clientes'   },
    { path: '/admin/reports',       icon: BarChart3,     label: 'Reportes'   },
    { path: '/admin/users',         icon: UserCog,       label: 'Usuarios'   },
    { path: '/admin/stock-alerts',  icon: AlertTriangle, label: 'Alertas'    },
    { path: '/admin/raw-materials', icon: Package,       label: 'Insumos'    },
  ];

  const tabBarItems = navItems.slice(0, 5);

  const isActive = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  const handleNav = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-6">

            {/* Logo — anclado a la izquierda con separador visual */}
            <div className="flex items-center gap-3 flex-shrink-0 pr-6 border-r border-gray-200">
              <div className="p-2 bg-blue-900 rounded-lg">
                <Factory size={18} className="text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-sm font-bold text-blue-900 leading-none">MichiMix</h1>
                <p className="text-[11px] text-gray-400 mt-0.5">Admin Panel</p>
              </div>
              <span className="sm:hidden text-sm font-bold text-blue-900">Admin</span>
            </div>

            {/* Desktop Nav — crece para ocupar el espacio central */}
            <nav className="hidden md:flex items-center gap-0.5 flex-nowrap flex-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  title={item.label}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg transition-all whitespace-nowrap ${
                    isActive(item.path)
                      ? 'bg-blue-900 text-white shadow-sm'
                      : 'text-gray-500 hover:bg-gray-100 hover:text-blue-900'
                  }`}
                >
                  <item.icon size={15} className="flex-shrink-0" />
                  <span className="hidden lg:inline text-xs font-medium">{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Right side — pegado a la derecha */}
            <div className="flex items-center gap-2 flex-shrink-0 ml-auto pl-6 border-l border-gray-200">

              {/* User pill */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-lg border border-blue-100">
                <div className="w-6 h-6 bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-[11px]">
                    {user?.email?.[0].toUpperCase()}
                  </span>
                </div>
                <div className="hidden lg:block">
                  <p className="text-[11px] font-semibold text-blue-900 leading-none">Admin</p>
                  <p className="text-[10px] text-gray-400 truncate max-w-[130px]">{user?.email}</p>
                </div>
              </div>

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-gray-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-colors border border-transparent hover:border-red-100"
              >
                <LogOut size={15} />
                <span className="hidden lg:inline text-xs font-medium">Salir</span>
              </button>

              {/* Hamburger — solo mobile */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile dropdown ───────────────────────────────────────── */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white shadow-lg">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${
                    isActive(item.path)
                      ? 'bg-blue-900 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-blue-900'
                  }`}
                >
                  <item.icon size={18} />
                  <span className="font-medium text-sm">{item.label}</span>
                </button>
              ))}

              {/* User + Logout en mobile */}
              <div className="pt-2 border-t border-gray-200 mt-2">
                <div className="flex items-center gap-3 px-4 py-2 mb-1">
                  <div className="w-7 h-7 bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-xs">
                      {user?.email?.[0].toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <LogOut size={18} />
                  <span className="font-medium text-sm">Cerrar Sesión</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Bottom tab bar mobile ─────────────────────────────────── */}
        {!mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="flex justify-around px-2 py-1">
              {tabBarItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all ${
                    isActive(item.path)
                      ? 'bg-blue-900 text-white'
                      : 'text-gray-400'
                  }`}
                >
                  <item.icon size={18} />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ── Content ────────────────────────────────────────────────── */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, User, Factory, ClipboardList, LayoutDashboard, Package, AlertTriangle, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import NotificationBell from '../NotificationBell.jsx';

const FactoryLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/factory',           icon: LayoutDashboard, label: 'Dashboard'  },
    { path: '/factory/production',icon: Factory,         label: 'Producción' },
    { path: '/factory/orders',    icon: ClipboardList,   label: 'Órdenes'    },
    { path: '/factory/stock',     icon: Package,         label: 'Stock'      },
    { path: '/factory/reports',   icon: AlertTriangle,   label: 'Reportes'   },
  ];

  const isActive = (path) => {
    if (path === '/factory') return location.pathname === '/factory';
    return location.pathname.startsWith(path);
  };

  const handleNav = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">

            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg">
                <Factory size={22} className="text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent leading-none">
                  MichiMix Factory
                </h1>
                <p className="text-xs text-gray-400">Sistema de Producción</p>
              </div>
              <span className="sm:hidden text-lg font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Factory
              </span>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                    isActive(item.path)
                      ? 'bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-md'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-2">
              <NotificationBell />

              {/* User info — solo desktop */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg">
                <div className="p-1.5 bg-purple-100 rounded-full">
                  <User size={14} className="text-purple-600" />
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-semibold text-gray-900 leading-none">Fábrica</p>
                  <p className="text-xs text-gray-400 truncate max-w-[120px]">{user?.email}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden lg:inline">Salir</span>
              </button>

              {/* Hamburger — solo mobile */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile dropdown menu ──────────────────────────────────── */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-white shadow-lg">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${
                    isActive(item.path)
                      ? 'bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-md'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <item.icon size={20} />
                  <span className="font-medium">{item.label}</span>
                </button>
              ))}

              {/* Logout en mobile */}
              <div className="pt-2 border-t mt-2">
                <div className="flex items-center gap-3 px-4 py-2 mb-2">
                  <div className="p-1.5 bg-purple-100 rounded-full">
                    <User size={14} className="text-purple-600" />
                  </div>
                  <p className="text-sm text-gray-600 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <LogOut size={20} />
                  <span className="font-medium">Cerrar Sesión</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Bottom tab bar — solo mobile cuando menú cerrado ─────── */}
        {!mobileMenuOpen && (
          <div className="md:hidden border-t bg-white">
            <div className="flex justify-around px-2 py-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all ${
                    isActive(item.path)
                      ? 'bg-gradient-to-r from-purple-500 to-blue-600 text-white'
                      : 'text-gray-500'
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  );
};

export default FactoryLayout;
import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Home, ShoppingCart, Users, Package, FileText, LogOut, User, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import logo from '../../assets/logo.png';

const SellerLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/seller',           icon: Home,         label: 'Dashboard' },
    { path: '/seller/orders',    icon: ShoppingCart, label: 'Órdenes'   },
    { path: '/seller/customers', icon: Users,        label: 'Clientes'  },
    { path: '/seller/products',  icon: Package,      label: 'Productos' },
    { path: '/seller/reports',   icon: FileText,     label: 'Reportes'  },
  ];

  const isActive = (path) => {
    if (path === '/seller') return location.pathname === '/seller';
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
      <header className="bg-white border-b shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">

            {/* Logo */}
            <div className="flex items-center gap-3">
              <img src={logo} alt="MichiMix" className="h-9 object-contain" />
              <div className="hidden sm:block">
                <p className="text-xs text-gray-400 leading-none mt-0.5">Panel Vendedor</p>
              </div>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium text-sm transition-all ${
                    isActive(item.path)
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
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
              {/* User info — solo desktop */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-lg">
                <div className="p-1.5 bg-blue-100 rounded-full">
                  <User size={14} className="text-blue-600" />
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-semibold text-gray-900 leading-none">Vendedor</p>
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
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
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
                  <div className="p-1.5 bg-blue-100 rounded-full">
                    <User size={14} className="text-blue-600" />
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
                      ? 'text-blue-600'
                      : 'text-gray-400'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg transition-all ${isActive(item.path) ? 'bg-blue-50' : ''}`}>
                    <item.icon size={18} />
                  </div>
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

export default SellerLayout;
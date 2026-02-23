import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Home, ShoppingCart, Users, Package, LogOut, Menu, FileText, X, Bell } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import NotificationBell from '../NotificationBell.jsx';
import logo from '../../assets/logo.png';

const SellerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { path: '/seller',          icon: Home,         label: 'Dashboard' },
    { path: '/seller/orders',   icon: ShoppingCart, label: 'Órdenes'   },
    { path: '/seller/customers',icon: Users,        label: 'Clientes'  },
    { path: '/seller/products', icon: Package,      label: 'Productos' },
    { path: '/seller/reports',  icon: FileText,     label: 'Reportes'  },
  ];

  const isActive = (path) => {
    if (path === '/seller') return location.pathname === '/seller';
    return location.pathname.startsWith(path);
  };

  const handleNav = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Overlay mobile ─────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:flex lg:flex-shrink-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="flex flex-col h-full">

          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-5 border-b bg-white">
            <img src={logo} alt="MichiMix" className="h-9 object-contain" />
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>

          {/* User Info */}
          <div className="px-4 py-3 border-b bg-blue-50">
            <p className="text-xs text-gray-500 uppercase font-semibold tracking-wide mb-0.5">Vendedor</p>
            <p className="text-sm font-semibold text-gray-900 truncate">{user?.email}</p>
          </div>

          {/* Menu */}
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left
                    ${active
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }
                  `}
                >
                  <Icon size={18} className="flex-shrink-0" />
                  <span className="font-medium text-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Logout */}
          <div className="px-3 py-4 border-t">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut size={18} />
              <span className="font-medium text-sm">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Content ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">

        {/* Mobile Header */}
        <header className="lg:hidden h-14 bg-white border-b flex items-center justify-between px-4 shadow-sm sticky top-0 z-30 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Abrir menú"
          >
            <Menu size={22} />
          </button>

          <img src={logo} alt="MichiMix" className="h-8 object-contain" />

          <NotificationBell />
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* ── Bottom tab bar mobile ─────────────────────────────────── */}
        <nav className="lg:hidden border-t bg-white flex-shrink-0 safe-area-pb">
          <div className="flex justify-around px-2 py-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all min-w-0 ${
                    active ? 'text-blue-600' : 'text-gray-400'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg transition-all ${active ? 'bg-blue-50' : ''}`}>
                    <Icon size={18} />
                  </div>
                  <span className="text-[10px] font-medium truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default SellerLayout;
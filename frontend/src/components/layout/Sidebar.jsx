import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, Package, ShoppingCart, Factory, Users,
  BarChart3, LogOut, UserCog, AlertTriangle, X, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const Sidebar = ({ onClose }) => {
  const location = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/admin',               icon: Home,          label: 'Dashboard'    },
    { path: '/admin/products',      icon: Package,       label: 'Productos'    },
    { path: '/admin/orders',        icon: ShoppingCart,  label: 'Órdenes'      },
    { path: '/admin/production',    icon: Factory,       label: 'Producción'   },
    { path: '/admin/customers',     icon: Users,         label: 'Clientes'     },
    { path: '/admin/reports',       icon: BarChart3,     label: 'Reportes'     },
    { path: '/admin/users',         icon: UserCog,       label: 'Usuarios'     },
    { path: '/admin/stock-alerts',  icon: AlertTriangle, label: 'Alertas Stock'},
    { path: '/admin/raw-materials', icon: Package,       label: 'Insumos'      },
  ];

  const isActive = (path) => {
    if (path === '/admin') return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-full flex flex-col shadow-lg">

      {/* ── Logo + botón cerrar ────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-blue-900 rounded-md">
            <Factory size={17} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-blue-900 leading-none">MichiMix</h1>
            <p className="text-[11px] text-gray-400 mt-0.5">Admin Panel</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* ── User Info ──────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-gray-200 bg-blue-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-900 rounded-full flex items-center justify-center flex-shrink-0 ring-2 ring-blue-200">
            <span className="text-white font-bold text-sm">
              {user?.email?.[0].toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-blue-900 truncate">{user?.email}</p>
            <p className="text-[11px] text-gray-400 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* ── Menu ───────────────────────────────────────────────────── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all
                ${active
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'text-gray-500 hover:bg-blue-50 hover:text-blue-900'
                }
              `}
            >
              <Icon size={17} className="flex-shrink-0" />
              <span className="font-medium text-sm flex-1">{item.label}</span>
              {active && <ChevronRight size={13} className="opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* ── Logout ─────────────────────────────────────────────────── */}
      <div className="px-3 py-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-all"
        >
          <LogOut size={17} />
          <span className="font-medium text-sm">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  Package,
  ShoppingCart,
  Factory,
  Users,
  BarChart3,
  LogOut,
  UserCog,
  AlertTriangle,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const Sidebar = ({ onClose }) => {
  const location = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/admin',              icon: Home,          label: 'Dashboard'      },
    { path: '/admin/products',     icon: Package,       label: 'Productos'      },
    { path: '/admin/orders',       icon: ShoppingCart,  label: 'Órdenes'        },
    { path: '/admin/production',   icon: Factory,       label: 'Producción'     },
    { path: '/admin/customers',    icon: Users,         label: 'Clientes'       },
    { path: '/admin/reports',      icon: BarChart3,     label: 'Reportes'       },
    { path: '/admin/users',        icon: UserCog,       label: 'Usuarios'       },
    { path: '/admin/stock-alerts', icon: AlertTriangle, label: 'Alertas Stock'  },
    { path: '/admin/raw-materials',icon: Package,       label: 'Insumos'        },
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
    <div className="w-64 bg-gray-700 h-full flex flex-col shadow-xl">

      {/* ── Logo + botón cerrar (solo mobile) ─────────────────────── */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-gray-600">
        <div>
          <h1 className="text-xl font-bold text-white leading-none">MichiMix</h1>
          <p className="text-xs text-gray-400 mt-0.5">Admin Panel</p>
        </div>
        {/* Botón X solo visible en mobile */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-600 transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* ── User Info ──────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-gray-600 bg-gray-800/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">
              {user?.email?.[0].toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.email}</p>
            <p className="text-xs text-gray-400">{user?.role}</p>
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
              onClick={onClose}   // cierra sidebar en mobile al navegar
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group
                ${active
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/30'
                  : 'text-gray-300 hover:bg-gray-600 hover:text-white'
                }
              `}
            >
              <Icon size={18} className="flex-shrink-0" />
              <span className="font-medium text-sm flex-1">{item.label}</span>
              {active && <ChevronRight size={14} className="opacity-70" />}
            </Link>
          );
        })}
      </nav>

      {/* ── Logout ─────────────────────────────────────────────────── */}
      <div className="px-3 py-4 border-t border-gray-600">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:bg-red-600/20 hover:text-red-400 transition-all"
        >
          <LogOut size={18} />
          <span className="font-medium text-sm">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
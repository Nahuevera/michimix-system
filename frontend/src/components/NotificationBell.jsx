import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';
import NotificationList from './NotificationList';

const NotificationBell = () => {
  const { unreadCount, isConnected } = useNotifications();
  const [showPanel, setShowPanel] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detectar mobile para ajustar comportamiento
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Bloquear scroll del body cuando el panel está abierto en mobile
  useEffect(() => {
    if (showPanel && isMobile) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showPanel, isMobile]);

  return (
    <>
      {/* ── Bell Button ────────────────────────────────────────────── */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Notificaciones"
      >
        <Bell size={22} />

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}

        {/* Indicador de conexión */}
        <span className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full border border-white ${
          isConnected ? 'bg-green-500' : 'bg-gray-400'
        }`} />
      </button>

      {showPanel && (
        <>
          {/* ── Backdrop ───────────────────────────────────────────── */}
          <div
            className="fixed inset-0 z-[9998] bg-black/40"
            onClick={() => setShowPanel(false)}
          />

          {/* ── Panel: fullscreen en mobile, dropdown en desktop ───── */}
          <div
            className={`
              fixed z-[9999] bg-white flex flex-col
              shadow-2xl overflow-hidden
              ${isMobile
                ? 'inset-x-0 bottom-0 top-14 rounded-t-2xl'           // mobile: sube desde abajo
                : 'top-16 right-4 w-96 max-h-[80vh] rounded-2xl'      // desktop: dropdown
              }
            `}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b bg-white flex-shrink-0">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-blue-600" />
                <h3 className="font-semibold text-gray-900">Notificaciones</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 rounded-full">
                    {unreadCount} nueva{unreadCount !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <button
                onClick={() => setShowPanel(false)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Cerrar"
              >
                <X size={18} className="text-gray-500" />
              </button>
            </div>

            {/* Lista */}
            <div className="flex-1 overflow-y-auto">
              <NotificationList onClose={() => setShowPanel(false)} />
            </div>

            {/* Barra de agarre visual en mobile */}
            {isMobile && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 bg-gray-300 rounded-full" />
            )}
          </div>
        </>
      )}
    </>
  );
};

export default NotificationBell;
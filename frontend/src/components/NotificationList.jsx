import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Package, Bell, Clock } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';

const NotificationList = ({ onClose }) => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  const getIcon = (type) => {
    switch (type) {
      case 'ORDER_APPROVED': return <CheckCircle size={18} className="text-green-600" />;
      case 'ORDER_REJECTED': return <XCircle size={18} className="text-red-600" />;
      case 'LOW_STOCK':      return <Package size={18} className="text-amber-500" />;
      default:               return <Bell size={18} className="text-blue-500" />;
    }
  };

  // Tiempo relativo en zona horaria Argentina
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs   = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs  = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1)   return 'Ahora';
    if (diffMins < 60)  return `Hace ${diffMins} min`;
    if (diffHrs < 24)   return `Hace ${diffHrs}h`;
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7)   return `Hace ${diffDays} días`;

    return date.toLocaleDateString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: 'short',
    });
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read_at) markAsRead(notification.id);
    if (notification.link) {
      navigate(notification.link);
      onClose();
    }
  };

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Bell size={28} className="text-gray-300" />
        </div>
        <p className="text-sm font-medium text-gray-500">Sin notificaciones</p>
        <p className="text-xs text-gray-400 mt-1">Te avisaremos cuando haya novedades</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">

      {/* Marcar todas como leídas */}
      {unreadCount > 0 && (
        <div className="px-5 py-2.5 border-b bg-gray-50 flex-shrink-0">
          <button
            onClick={markAllAsRead}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            Marcar todas como leídas
          </button>
        </div>
      )}

      {/* Lista */}
      <div className="divide-y divide-gray-100">
        {notifications.map((notification) => (
          <button
            key={notification.id}
            onClick={() => handleNotificationClick(notification)}
            className={`w-full px-5 py-4 text-left hover:bg-gray-50 transition-colors ${
              !notification.read_at ? 'bg-blue-50/60' : ''
            }`}
          >
            <div className="flex items-start gap-3">

              {/* Icono */}
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${
                !notification.read_at ? 'bg-blue-100' : 'bg-gray-100'
              }`}>
                {getIcon(notification.type)}
              </div>

              {/* Contenido */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-0.5">
                  <p className={`text-sm font-semibold leading-tight ${
                    !notification.read_at ? 'text-gray-900' : 'text-gray-700'
                  }`}>
                    {notification.title}
                  </p>
                  {!notification.read_at && (
                    <span className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-1.5" />
                  )}
                </div>

                <p className="text-xs text-gray-500 mb-2 line-clamp-2 leading-relaxed">
                  {notification.message}
                </p>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock size={11} />
                  <span>{formatTime(notification.created_at)}</span>
                  {notification.data?.order_number && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-gray-600">
                        {notification.data.order_number}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default NotificationList;
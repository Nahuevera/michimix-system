import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Package, Bell, Clock } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationContext';

const NotificationList = ({ onClose }) => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  const getIcon = (type) => {
    switch (type) {
      case 'ORDER_APPROVED':
        return <CheckCircle size={20} className="text-green-600" />;
      case 'ORDER_REJECTED':
        return <XCircle size={20} className="text-red-600" />;
      case 'LOW_STOCK':
        return <Package size={20} className="text-yellow-600" />;
      default:
        return <Bell size={20} className="text-blue-600" />;
    }
  };

  const handleNotificationClick = (notification) => {
    // Marcar como leída
    if (!notification.read_at) {
      markAsRead(notification.id);
    }
    
    // Navegar si tiene link
    if (notification.link) {
      navigate(notification.link);
      onClose();
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    if (diffDays < 7) return `Hace ${diffDays}d`;
    return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Mark All as Read Button */}
      {unreadCount > 0 && (
        <div className="px-4 py-2 border-b bg-gray-50">
          <button
            onClick={markAllAsRead}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Marcar todas como leídas
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
            <Bell size={48} className="mb-3 opacity-30" />
            <p className="text-sm">No hay notificaciones</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification) => (
              <button
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                  !notification.read_at ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-start space-x-3">
                  {/* Icon */}
                  <div className="flex-shrink-0 mt-1">
                    {getIcon(notification.type)}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <p className={`text-sm font-semibold ${
                        !notification.read_at ? 'text-gray-900' : 'text-gray-700'
                      }`}>
                        {notification.title}
                      </p>
                      {!notification.read_at && (
                        <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full ml-2 mt-1.5" />
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                      {notification.message}
                    </p>
                    
                    {/* Metadata */}
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <Clock size={12} />
                      <span>{formatTime(notification.created_at)}</span>
                      
                      {notification.data?.order_number && (
                        <>
                          <span>•</span>
                          <span className="font-medium">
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
        )}
      </div>
    </div>
  );
};

export default NotificationList;
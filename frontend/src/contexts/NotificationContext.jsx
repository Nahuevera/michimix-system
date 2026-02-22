import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const GATEWAY_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token || !user.role) {
      console.log('❌ No token or role found, skipping socket connection');
      return;
    }

    console.log('🔌 Connecting to Notification Service via Gateway...');

    // ✅ WebSocket conecta al gateway (:3000) con path /notifications/socket.io
    // El gateway debe proxear ws:// a notification-service (:3010)
    const newSocket = io(GATEWAY_URL, {
      path: '/notifications/socket.io',
      auth: { token },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('✅ Connected to Notification Service');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Disconnected from Notification Service');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      setIsConnected(false);
    });

    newSocket.on('new_notification', (notification) => {
      console.log('🔔 New notification received:', notification);
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);

      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/logo.png'
        });
      }
    });

    newSocket.on('unread_count', (count) => {
      setUnreadCount(count);
    });

    setSocket(newSocket);

    // ✅ Carga inicial usando el api.js (gateway)
    loadNotifications(token, user.role);

    return () => {
      console.log('🔌 Disconnecting socket...');
      newSocket.close();
    };
  }, []);

  const loadNotifications = async (token, role) => {
    try {
      // ✅ Usa gateway en lugar de :3010 directo
      const response = await fetch(`${GATEWAY_URL}/api/notifications/role/${role}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unread_count || 0);
        console.log(`✅ Loaded ${data.notifications?.length || 0} notifications`);
      } else {
        console.warn(`⚠️ Notifications responded with ${response.status}`);
      }
    } catch (error) {
      console.error('❌ Error loading notifications:', error);
    }
  };

  const markAsRead = async (notificationId) => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${GATEWAY_URL}/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setNotifications(prev =>
          prev.map(n => n.id === notificationId ? { ...n, read_at: new Date() } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    try {
      const response = await fetch(`${GATEWAY_URL}/api/notifications/role/${user.role}/read-all`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date() })));
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('❌ Error marking all as read:', error);
    }
  };

  const value = {
    socket,
    notifications,
    unreadCount,
    isConnected,
    markAsRead,
    markAllAsRead,
    reload: () => {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (token && user.role) loadNotifications(token, user.role);
    }
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Notification = require('../models/Notification');
const { subscriber } = require('../config/redis');

class SocketService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socket.id
  }

  /**
   * Inicializar Socket.IO
   */
  initialize(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true
      }
    });

    // Middleware de autenticación
    this.io.use((socket, next) => {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        socket.userEmail = decoded.email;
        socket.userRole = decoded.role;
        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });

    // Eventos de conexión
    this.io.on('connection', (socket) => {
      console.log(`🔌 User connected: ${socket.userEmail} (${socket.userRole})`);
      
      // Guardar conexión
      this.connectedUsers.set(socket.userId, socket.id);

      // Unirse a room de su rol
      socket.join(`role:${socket.userRole}`);
      console.log(`  → Joined room: role:${socket.userRole}`);

      // Unirse a room personal
      socket.join(`user:${socket.userId}`);

      // Enviar contador de notificaciones no leídas al conectarse
      this.sendUnreadCount(socket.userId, socket.userRole);

      // Manejar desconexión
      socket.on('disconnect', () => {
        console.log(`🔌 User disconnected: ${socket.userEmail}`);
        this.connectedUsers.delete(socket.userId);
      });

      // Marcar notificación como leída
      socket.on('mark_as_read', async (notificationId) => {
        try {
          await Notification.markAsRead(notificationId);
          await this.sendUnreadCount(socket.userId, socket.userRole);
        } catch (error) {
          console.error('Error marking notification as read:', error);
        }
      });

      // Marcar todas como leídas
      socket.on('mark_all_as_read', async () => {
        try {
          if (socket.userRole) {
            await Notification.markRoleNotificationsAsRead(socket.userRole);
          } else {
            await Notification.markAllAsRead(socket.userId);
          }
          await this.sendUnreadCount(socket.userId, socket.userRole);
        } catch (error) {
          console.error('Error marking all as read:', error);
        }
      });
    });

    // Escuchar eventos de Redis PubSub
    this.subscribeToRedisEvents();

    console.log('✓ Socket.IO initialized');
  }

  /**
   * Suscribirse a eventos de Redis
   */
  async subscribeToRedisEvents() {
    try {
      await subscriber.subscribe('notifications', async (message) => {
        try {
          const notification = JSON.parse(message);
          console.log('📨 Received notification from Redis:', notification);

          // Guardar en base de datos
          const saved = await Notification.create(notification);
          console.log('✅ Notification created and saved to DB');

          // Emitir por Socket.IO
          if (notification.user_id) {
            // Notificación para usuario específico
            this.emitToUser(notification.user_id, 'new_notification', saved);
          }
          
          if (notification.role) {
            // Notificación para rol
            this.emitToRole(notification.role, 'new_notification', saved);
          }
        } catch (error) {
          console.error('Error processing Redis notification:', error);
        }
      });

      console.log('✓ Subscribed to Redis notifications channel');
    } catch (error) {
      console.error('Error subscribing to Redis:', error);
    }
  }

  /**
   * Emitir notificación a un usuario específico
   */
  emitToUser(userId, event, data) {
    this.io.to(`user:${userId}`).emit(event, data);
    console.log(`📤 Emitted ${event} to user ${userId}`);
  }

  /**
   * Emitir notificación a un rol
   */
  emitToRole(role, event, data) {
    this.io.to(`role:${role}`).emit(event, data);
    console.log(`📤 Emitted ${event} to role ${role}`);
  }

  /**
   * Broadcast a todos los conectados
   */
  broadcast(event, data) {
    this.io.emit(event, data);
    console.log(`📤 Broadcasted ${event} to all users`);
  }

  /**
   * Enviar contador de notificaciones no leídas
   */
  async sendUnreadCount(userId, role) {
    try {
      // ✅ CORREGIDO: Usar this.io en lugar de io
      const count = role 
        ? await Notification.getRoleUnreadCount(role)
        : await Notification.getUnreadCount(userId);
      
      this.io.to(`user:${userId}`).emit('unread_count', count);
      console.log(`📤 Emitted unread_count (${count}) to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending unread count:', error);
    }
  }

  /**
   * Obtener IO instance
   */
  getIO() {
    if (!this.io) {
      throw new Error('Socket.IO not initialized');
    }
    return this.io;
  }

  /**
   * Verificar si un usuario está conectado
   */
  isUserConnected(userId) {
    return this.connectedUsers.has(userId);
  }
}

module.exports = new SocketService();
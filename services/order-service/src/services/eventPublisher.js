const redis = require('../config/redis');

class EventPublisher {
  async publish(channel, event, data) {
    try {
      const message = JSON.stringify({
        event,
        data,
        timestamp: new Date().toISOString()
      });

      await redis.publish(channel, message);
      console.log(`í³¢ Event published: ${event} on ${channel}`);
    } catch (error) {
      console.error('Error publishing event:', error.message);
    }
  }

  async orderCreated(order) {
    await this.publish('order_events', 'order.created', {
      order_id: order.id,
      order_number: order.order_number,
      seller_id: order.seller_id,
      customer_id: order.customer_id,
      total: order.total,
      status: order.status
    });
  }

  async orderApproved(order, approvedBy) {
    await this.publish('order_events', 'order.approved', {
      order_id: order.id,
      order_number: order.order_number,
      approved_by: approvedBy,
      approved_at: new Date().toISOString()
    });
  }

  async orderRejected(order, reason) {
    await this.publish('order_events', 'order.rejected', {
      order_id: order.id,
      order_number: order.order_number,
      reason
    });
  }

  async orderStatusChanged(order, oldStatus, newStatus) {
    await this.publish('order_events', 'order.status.changed', {
      order_id: order.id,
      order_number: order.order_number,
      old_status: oldStatus,
      new_status: newStatus
    });
  }
}

module.exports = new EventPublisher();

import { BaseComponent } from '../core/BaseComponent.js';

export class OrderCard extends BaseComponent {
    constructor(order, role = 'buyer') {
        super();
        this.order = order;
        this.role = role; // 'buyer' or 'seller'
    }

    getStatusBadge(status) {
        const statusMap = {
            'PENDING': { label: 'Pending', class: 'status-pending' },
            'CONFIRMED': { label: 'Confirmed', class: 'status-confirmed' },
            'PROCESSING': { label: 'Processing', class: 'status-processing' },
            'SHIPPED': { label: 'Shipped', class: 'status-shipped' },
            'DELIVERED': { label: 'Delivered', class: 'status-delivered' },
            'CANCELLED': { label: 'Cancelled', class: 'status-cancelled' }
        };
        const statusInfo = statusMap[status] || { label: status, class: '' };
        return `<span class="order-status-badge ${statusInfo.class}">${statusInfo.label}</span>`;
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatCurrency(amount) {
        return `NPR ${parseFloat(amount || 0).toFixed(2)}`;
    }

    render() {
        const { order } = this;

        const itemsHtml = order.items.map(item => `
            <div class="order-item">
                <div class="item-details">
                    <span class="item-name">${item.productName}</span>
                    <span class="item-quantity">× ${item.quantity}</span>
                </div>
                <span class="item-price">${this.formatCurrency(item.subtotal)}</span>
            </div>
        `).join('');

        const buyerInfo = this.role === 'seller' ? `
            <div class="order-buyer-info">
                <strong>Customer:</strong> ${order.buyerName || 'N/A'}
            </div>
        ` : '';

        return `
            <div class="order-card" data-order-id="${order.id}">
                <div class="order-header">
                    <div class="order-number">
                        <strong>Order #${order.orderNumber}</strong>
                        ${this.getStatusBadge(order.status)}
                    </div>
                    <div class="order-date">${this.formatDate(order.createdAt)}</div>
                </div>
                
                ${buyerInfo}
                
                <div class="order-items">
                    ${itemsHtml}
                </div>
                
                <div class="order-footer">
                    <div class="order-total">
                        <span>Total:</span>
                        <strong>${this.formatCurrency(order.total)}</strong>
                    </div>
                    <div class="order-actions">
                        <button class="btn btn-sm btn-view" data-order-id="${order.id}">View Details</button>
                        ${this.role === 'seller' ? `
                            <button class="btn btn-sm btn-update-status" data-order-id="${order.id}">Update Status</button>
                        ` : ''}
                    </div>
                </div>
                
                ${order.shippingAddress ? `
                    <div class="order-shipping">
                        <strong>Shipping Address:</strong> ${order.shippingAddress}
                    </div>
                ` : ''}
            </div>
        `;
    }
}

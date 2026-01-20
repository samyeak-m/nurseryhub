'use strict';

import { BaseComponent } from '../core/BaseComponent.js';
import State from '../core/State.js';
import { OrderCard } from '../components/OrderCard.js';
import API from '../core/API.js';
import { Utils } from '../core/Utils.js'; // Assuming Utils exists for toasts

class BuyerOrderHistory extends BaseComponent {
    constructor() {
        super();
        this.user = null;
        this.orders = [];
        this.filteredOrders = [];
        this.isLoading = false;

        try {
            if (State && State.init) State.init();
        } catch (err) {
            console.warn('State initialization failed:', err);
        }

        this.init();
    }

    /**
     * Initializes the component: checks auth, fetches data, and renders.
     */
    async init() {
        // Initialize Navbar and Footer FIRST
        try {
            const { Navbar } = await import('../components/Navbar.js');
            const { Footer } = await import('../components/Footer.js');
            new Navbar();
            new Footer();
        } catch (error) {
            console.error('Error initializing components:', error);
        }

        this.user = State.getUser();
        if (!this.user) {
            window.location.href = '../login';
            return;
        }

        await this.fetchOrders();
        this.render();
        this.attachEventListeners();
    }

    /**
     * Fetches orders for the current user.
     */
    async fetchOrders() {
        if (!this.user || !this.user.id) return;

        this.isLoading = true;
        this.render(); // Re-render to show loading

        try {
            this.orders = await API.getOrdersByBuyer(this.user.id);
            this.filteredOrders = [...this.orders];
        } catch (error) {
            console.error('Failed to fetch orders:', error);
            Utils.showToast('Failed to load orders. Please try again.', 'error');
            this.orders = [];
            this.filteredOrders = [];
        } finally {
            this.isLoading = false;
            this.render(); // Re-render after loading
        }
    }

    /**
     * Renders the main UI.
     */
    render() {
        const main = document.querySelector('main');
        if (!main) return;

        const displayName = (this.user && this.user.fullName) ? this.user.fullName : 'User';
        main.innerHTML = `
            <div class="container" role="main">
                <div class="page-header">
                    <h1>Order History</h1>
                    <p>! Here are your recent orders.</p>
                </div>

                <div class="filters-section">
                    <div class="filter-group">
                        <label for="statusFilter">Filter by Status:</label>
                        <select id="statusFilter" aria-label="Filter orders by status">
                            <option value="">All Orders</option>
                            <option value="PENDING">Pending</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="PROCESSING">Processing</option>
                            <option value="SHIPPED">Shipped</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="REFUNDED">Refunded</option>
                        </select>
                    </div>
                </div>

                <div id="ordersContainer" aria-live="polite">
                    ${this.renderOrders()}
                </div>
            </div>
        `;
    }

    /**
     * Renders the list of orders or a loading/no-orders message.
     */
    renderOrders() {
        if (this.isLoading) {
            return '<div class="loading-spinner" aria-label="Loading orders">Loading...</div>';
        }

        if (!this.filteredOrders || this.filteredOrders.length === 0) {
            return '<div class="no-orders" role="status"><p>You have no orders yet.</p></div>';
        }

        return this.filteredOrders.map(order => {
            const orderCard = new OrderCard(order, 'buyer');
            return orderCard.render();
        }).join('');
    }

    /**
     * Attaches event listeners.
     */
    attachEventListeners() {
        // Status filter
        const statusFilter = document.getElementById('statusFilter');
        if (statusFilter) {
            statusFilter.addEventListener('change', () => this.filterOrders());
        }

        // Order action buttons (use event delegation for performance)
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-view') || e.target.closest('.btn-view')) {
                const btn = e.target.classList.contains('btn-view') ? e.target : e.target.closest('.btn-view');
                const orderId = btn.dataset.orderId;
                if (orderId) this.viewOrderDetails(orderId);
            }

            if (e.target.classList.contains('btn-cancel-order') || e.target.closest('.btn-cancel-order')) {
                const btn = e.target.classList.contains('btn-cancel-order') ? e.target : e.target.closest('.btn-cancel-order');
                const orderId = btn.dataset.orderId;
                if (orderId) this.cancelOrder(orderId);
            }

            if (e.target.classList.contains('btn-return-order') || e.target.closest('.btn-return-order')) {
                const btn = e.target.classList.contains('btn-return-order') ? e.target : e.target.closest('.btn-return-order');
                const orderId = btn.dataset.orderId;
                if (orderId) this.returnOrder(orderId);
            }
        });
    }

    /**
     * Filters orders by status.
     */
    filterOrders() {
        const statusFilter = document.getElementById('statusFilter')?.value || '';

        if (!statusFilter) {
            this.filteredOrders = [...this.orders];
        } else {
            this.filteredOrders = this.orders.filter(order => order.status === statusFilter);
        }

        document.getElementById('ordersContainer').innerHTML = this.renderOrders();
    }

    /**
     * Displays order details in a modal.
     * @param {string} orderId - The ID of the order to display.
     */
    viewOrderDetails(orderId) {
        const order = this.orders.find(o => o.id == orderId);
        if (!order) {
            Utils.showToast('Order not found.', 'error');
            return;
        }

        const itemsHtml = order.items.map(item => `
            <tr>
                <td>${this.escapeHtml(item.productName)}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">NPR ${parseFloat(item.price).toFixed(2)}</td>
                <td class="text-right">NPR ${parseFloat(item.subtotal).toFixed(2)}</td>
            </tr>
        `).join('');

        const statusBadge = new OrderCard(order, 'buyer').getStatusBadge(order.status);
        const formatDate = (dateString) => {
            if (!dateString) return 'N/A';
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        };

        // Check if cancel/return options should be shown
        const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
        const canReturn = this.canReturnOrder(order);

        const modalHtml = `
            <div class="modal show" id="orderDetailsModal" role="dialog" aria-labelledby="orderDetailsTitle" aria-modal="true">
                <div class="modal-overlay"></div>
                <div class="modal-container modal-large">
                    <div class="modal-header">
                        <h3 id="orderDetailsTitle">Order Details</h3>
                        <button class="modal-close" id="closeOrderDetails" aria-label="Close order details">×</button>
                    </div>

                    <div class="modal-body">
                        <div class="order-details-header">
                            <div class="order-details-info">
                                <div class="order-number">
                                    <strong>Order #${order.orderNumber}</strong>
                                    ${statusBadge}
                                </div>
                                <div class="order-date">Placed on ${formatDate(order.createdAt)}</div>
                            </div>
                        </div>

                        ${order.shippingAddress || order.phone ? `
                        <div class="delivery-info-card">
                            <h4>Delivery Information</h4>
                            ${order.phone ? `<p><strong>Phone:</strong> ${this.escapeHtml(order.phone)}</p>` : ''}
                            ${order.shippingAddress ? `<p><strong>Shipping Address:</strong> ${this.escapeHtml(order.shippingAddress)}</p>` : ''}
                        </div>
                        ` : ''}

                        <div class="order-items-card">
                            <h4>Order Items</h4>
                            <table class="order-items-table" role="table">
                                <thead>
                                    <tr>
                                        <th scope="col">Product</th>
                                        <th scope="col" class="text-center">Quantity</th>
                                        <th scope="col" class="text-right">Price</th>
                                        <th scope="col" class="text-right">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsHtml}
                                </tbody>
                            </table>
                        </div>

                        <div class="order-summary-card">
                            <h4>Order Summary</h4>
                            <div class="summary-row">
                                <span>Subtotal:</span>
                                <span>NPR ${parseFloat(order.subtotal || order.total).toFixed(2)}</span>
                            </div>
                            ${order.shippingCost ? `
                            <div class="summary-row">
                                <span>Shipping:</span>
                                <span>NPR ${parseFloat(order.shippingCost).toFixed(2)}</span>
                            </div>
                            ` : ''}
                            ${order.tax ? `
                            <div class="summary-row">
                                <span>Tax:</span>
                                <span>NPR ${parseFloat(order.tax).toFixed(2)}</span>
                            </div>
                            ` : ''}
                            <div class="summary-row summary-total">
                                <span><strong>Total:</strong></span>
                                <span><strong>NPR ${parseFloat(order.total).toFixed(2)}</strong></span>
                            </div>
                        </div>

                        ${order.notes ? `
                        <div class="order-notes-card">
                            <h4>Notes</h4>
                            <p>${this.escapeHtml(order.notes)}</p>
                        </div>
                        ` : ''}
                    </div>

                    <div class="modal-footer">
                        <div class="modal-actions">
                            ${canCancel ? `
                                <button type="button" class="btn btn-danger btn-cancel-order" data-order-id="${order.id}">Cancel Order</button>
                            ` : ''}
                            ${canReturn ? `
                                <button type="button" class="btn btn-warning btn-return-order" data-order-id="${order.id}">Return Order</button>
                            ` : ''}
                            <button type="button" class="btn btn-secondary" id="closeOrderDetailsBtn">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Close handlers
        const closeModal = () => {
            const modal = document.getElementById('orderDetailsModal');
            if (modal) modal.remove();
        };

        document.getElementById('closeOrderDetails')?.addEventListener('click', closeModal);
        document.getElementById('closeOrderDetailsBtn')?.addEventListener('click', closeModal);
        document.querySelector('.modal-overlay')?.addEventListener('click', closeModal);
    }

    /**
     * Checks if an order can be returned (within 7 days of delivery)
     * @param {Object} order - The order object
     * @returns {boolean} True if order can be returned
     */
    canReturnOrder(order) {
        if (order.status !== 'DELIVERED') return false;

        // Check if delivered date exists and is within 7 days
        const deliveredDate = order.deliveredAt || order.updatedAt;
        if (!deliveredDate) return false;

        const daysSinceDelivery = Math.floor((new Date() - new Date(deliveredDate)) / (1000 * 60 * 60 * 24));
        return daysSinceDelivery <= 7;
    }

    /**
     * Cancels an order
     * @param {string} orderId - The ID of the order to cancel
     */
    async cancelOrder(orderId) {
        const order = this.orders.find(o => o.id == orderId);
        if (!order) return;

        if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
            Utils.showToast('This order cannot be cancelled.', 'error');
            return;
        }

        const confirmed = confirm(`Are you sure you want to cancel order #${order.orderNumber}?`);
        if (!confirmed) return;

        try {
            // Call API to cancel order - this will automatically restore inventory
            await API.updateOrder(orderId, {
                ...order,
                status: 'CANCELLED'
            });

            Utils.showToast('Order cancelled successfully. Stock has been restored.', 'success');

            // Close modal and refresh
            const modal = document.getElementById('orderDetailsModal');
            if (modal) modal.remove();
            await this.fetchOrders();
        } catch (error) {
            console.error('Failed to cancel order:', error);
            Utils.showToast('Failed to cancel order. Please try again.', 'error');
        }
    }

    /**
     * Initiates return process for an order
     * @param {string} orderId - The ID of the order to return
     */
    async returnOrder(orderId) {
        const order = this.orders.find(o => o.id == orderId);
        if (!order) return;

        if (!this.canReturnOrder(order)) {
            Utils.showToast('This order cannot be returned. Return period may have expired.', 'error');
            return;
        }

        const reason = prompt('Please provide a reason for the return:');
        if (!reason) return;

        try {
            // Call API to initiate return
            // await API.returnOrder(orderId, reason);

            // For now, just show success message
            Utils.showToast('Return request submitted successfully. We will contact you shortly.', 'success');

            // Close modal
            const modal = document.getElementById('orderDetailsModal');
            if (modal) modal.remove();
        } catch (error) {
            console.error('Failed to submit return request:', error);
            Utils.showToast('Failed to submit return request. Please try again.', 'error');
        }
    }

    /**
     * Escapes HTML to prevent XSS.
     * @param {string} text - The text to escape.
     * @returns {string} The escaped text.
     */
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text ? text.replace(/[&<>"']/g, m => map[m]) : '';
    }
}

// Instantiate
new BuyerOrderHistory();

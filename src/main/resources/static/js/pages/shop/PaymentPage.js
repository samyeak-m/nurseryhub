import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { Modal } from '../../components/Modal.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class PaymentPage extends BaseComponent {
    constructor() {
        super();
        this.cart = State.getCart();
        this.user = State.getUser();
        this.shops = [];
        this.paymentMethod = 'offline';
        this.deliveryInfo = {
            fullName: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: ''
        };
        this.init();
    }

    async init() {
        // Check if user is logged in
        if (!this.user) {
            window.location.href = 'login.html';
            return;
        }

        // Check if cart has items
        if (this.cart.items.length === 0) {
            Utils.showToast('Your cart is empty', 'error');
            setTimeout(() => {
                window.location.href = 'shop.html';
            }, 2000);
            return;
        }

        // Initialize components
        new Navbar();
        new Footer();

        // Load shop data to check QR codes
        await this.loadShopData();

        this.renderPage();
    }

    async loadShopData() {
        try {
            // Get unique shop IDs from cart items
            const shopIds = [...new Set(this.cart.items.map(item => item.shopId))];

            // Fetch shop details for all shops in cart
            const shopPromises = shopIds.map(id => API.getShopById(id));
            this.shops = await Promise.all(shopPromises);

            console.log('Loaded shops:', this.shops);

            // Check if any shop has QR code
            const hasQRCode = this.shops.some(shop => shop.qrcode && shop.qrcode.trim() !== '');

            // Set default payment method based on QR code availability
            this.paymentMethod = hasQRCode ? 'online' : 'offline';
        } catch (error) {
            console.error('Error loading shop data:', error);
            this.shops = [];
        }
    }

    renderPage() {
        this.renderOrderSummary();
        this.renderDeliveryForm();
        this.renderPaymentMethods();
        this.attachEventListeners();
    }

    renderOrderSummary() {
        const summary = document.getElementById('orderSummary');
        if (!summary) return;

        const subtotal = this.cart.total;
        const shipping = subtotal > 5000 ? 0 : 150; // Free shipping over Rs 5000, otherwise Rs 150
        const tax = subtotal * 0.13; // 13% VAT in Nepal
        const total = subtotal + shipping + tax;

        summary.innerHTML = `
            <div class="order-summary-card">
                <h2>Order Summary</h2>
                
                <div class="order-items">
                    ${this.cart.items.map(item => `
                        <div class="order-item">
                            <img src="${item.images[0]}" alt="${item.name}">
                            <div class="order-item-details">
                                <h4>${item.name}</h4>
                                <p class="item-quantity">Qty: ${item.quantity}</p>
                                <p class="item-price">${Utils.formatCurrency(item.price * item.quantity)}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="order-totals">
                    <div class="total-row">
                        <span>Subtotal (${this.cart.items.length} items)</span>
                        <span>${Utils.formatCurrency(subtotal)}</span>
                    </div>
                    <div class="total-row">
                        <span>Shipping</span>
                        <span>${shipping === 0 ? 'FREE' : Utils.formatCurrency(shipping)}</span>
                    </div>
                    <div class="total-row">
                        <span>Tax (13%)</span>
                        <span>${Utils.formatCurrency(tax)}</span>
                    </div>
                    <div class="total-row total-final">
                        <strong>Total</strong>
                        <strong>${Utils.formatCurrency(total)}</strong>
                    </div>
                </div>

                ${shipping === 0 ? `
                    <div class="free-shipping-badge">
                        ✓ You're getting FREE shipping!
                    </div>
                ` : `
                    <div class="shipping-notice">
                        Add ${Utils.formatCurrency(5000 - subtotal)} more for FREE shipping
                    </div>
                `}
            </div>
        `;
    }

    renderDeliveryForm() {
        const form = document.getElementById('deliveryForm');
        if (!form) return;

        form.innerHTML = `
            <div class="delivery-form-card">
                <h2>Delivery Information</h2>
                
                <form id="checkoutForm">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="fullName">Full Name *</label>
                            <input 
                                type="text" 
                                id="fullName" 
                                value="${this.user.name || ''}"
                                required
                            >
                        </div>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label for="email">Email *</label>
                            <input 
                                type="email" 
                                id="email" 
                                value="${this.user.email || ''}"
                                required
                            >
                        </div>
                        <div class="form-group">
                            <label for="phone">Phone Number *</label>
                            <input 
                                type="tel" 
                                id="phone" 
                                value="${this.user.phone || ''}"
                                required
                            >
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="address">Street Address *</label>
                        <input 
                            type="text" 
                            id="address" 
                            placeholder="123 Main Street, Apt 4"
                            required
                        >
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label for="city">City *</label>
                            <input 
                                type="text" 
                                id="city" 
                                required
                            >
                        </div>
                        <div class="form-group">
                            <label for="state">District *</label>
                            <input 
                                type="text" 
                                id="state" 
                                placeholder="e.g., Kathmandu, Lalitpur, Bhaktapur"
                                required
                            >
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="deliveryNotes">Delivery Notes (Optional)</label>
                        <textarea 
                            id="deliveryNotes" 
                            rows="3"
                            placeholder="Any special instructions for delivery..."
                        ></textarea>
                    </div>
                </form>
            </div>
        `;
    }

    renderPaymentMethods() {
        const payment = document.getElementById('paymentMethods');
        if (!payment) return;

        // Check if any shop has QR code
        const hasQRCode = this.shops.some(shop => shop.qrcode && shop.qrcode.trim() !== '');

        payment.innerHTML = `
            <div class="payment-methods-card">
                <h2>Payment Method</h2>
                
                <div class="payment-options">
                    ${hasQRCode ? `
                        <label class="payment-option ${this.paymentMethod === 'online' ? 'selected' : ''}">
                            <input 
                                type="radio" 
                                name="paymentMethod" 
                                value="online"
                                ${this.paymentMethod === 'online' ? 'checked' : ''}
                            >
                            <div class="payment-option-content">
                                <span class="payment-icon">📱</span>
                                <span class="payment-label">Online Payment</span>
                            </div>
                        </label>
                    ` : ''}

                    <label class="payment-option ${this.paymentMethod === 'offline' ? 'selected' : ''}">
                        <input 
                            type="radio" 
                            name="paymentMethod" 
                            value="offline"
                            ${this.paymentMethod === 'offline' ? 'checked' : ''}
                        >
                        <div class="payment-option-content">
                            <span class="payment-icon">💵</span>
                            <span class="payment-label">Offline Payment</span>
                        </div>
                    </label>
                </div>

                <div id="paymentDetails" class="payment-details">
                    ${this.getPaymentDetailsHTML()}
                </div>

                <div class="terms-agreement">
                    <label>
                        <input type="checkbox" id="agreeTerms" required>
                        I agree to the <a href="/terms" target="_blank">Terms & Conditions</a> 
                        and <a href="/privacy" target="_blank">Privacy Policy</a>
                    </label>
                </div>

                <button class="btn btn-primary btn-large btn-block" id="placeOrderBtn">
                    🛒 Place Order
                </button>

                <div class="secure-payment-notice">
                    🔒 Your payment information is secure
                </div>
            </div>
        `;
    }

    getPaymentDetailsHTML() {
        if (this.paymentMethod === 'online') {
            // Show QR codes for shops that have them
            const shopsWithQR = this.shops.filter(shop => shop.qrcode && shop.qrcode.trim() !== '');

            return `
                <div class="online-payment">
                    <h4>Scan QR Code to Pay</h4>
                    <p>Scan the QR code below to complete your payment</p>
                    
                    ${shopsWithQR.map(shop => `
                        <div class="qr-code-container">
                            <div class="shop-qr-header">
                                <h5>${shop.name}</h5>
                                ${shop.phone ? `<p class="shop-contact">📞 ${shop.phone}</p>` : ''}
                            </div>
                            <div class="qr-code-image">
                                <img src="${shop.qrcode}" alt="QR Code for ${shop.name}" />
                            </div>
                            <div class="qr-instructions">
                                <p><strong>How to pay:</strong></p>
                                <ol>
                                    <li>Open your mobile banking or payment app</li>
                                    <li>Scan this QR code</li>
                                    <li>Enter the total amount</li>
                                    <li>Complete the payment</li>
                                    <li>Take a screenshot of the transaction</li>
                                </ol>
                            </div>
                        </div>
                    `).join('')}
                    
                    <div class="payment-confirmation-note">
                        <p>⚠️ <strong>Important:</strong> Please save your payment confirmation screenshot. You may need to show it during delivery.</p>
                    </div>
                </div>
            `;
        } else {
            // Offline payment (Cash on Delivery)
            return `
                <div class="offline-payment">
                    <div class="offline-info">
                        <h4>💵 Cash on Delivery</h4>
                        <p>Pay when you receive your order</p>
                        <ul>
                            <li>✓ Inspect items before paying</li>
                            <li>✓ Pay in cash to the delivery person</li>
                            <li>✓ Available in all delivery areas</li>
                        </ul>
                    </div>
                </div>
            `;
        }
    }

    attachEventListeners() {
        // Payment method selection
        const paymentOptions = document.querySelectorAll('input[name="paymentMethod"]');
        paymentOptions.forEach(option => {
            option.addEventListener('change', (e) => {
                this.paymentMethod = e.target.value;

                // Update selected state
                document.querySelectorAll('.payment-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                e.target.closest('.payment-option').classList.add('selected');

                // Update payment details
                const detailsContainer = document.getElementById('paymentDetails');
                if (detailsContainer) {
                    detailsContainer.innerHTML = this.getPaymentDetailsHTML();
                }
            });
        });

        // Place order button
        const placeOrderBtn = document.getElementById('placeOrderBtn');
        placeOrderBtn?.addEventListener('click', () => {
            this.placeOrder();
        });
    }

    async placeOrder() {
        // Validate delivery form
        const form = document.getElementById('checkoutForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Validate terms agreement
        const agreeTerms = document.getElementById('agreeTerms');
        if (!agreeTerms?.checked) {
            Utils.showToast('Please agree to the terms and conditions', 'error');
            return;
        }

        // No additional validation needed for simplified payment

        // Collect delivery information
        this.deliveryInfo = {
            fullName: document.getElementById('fullName')?.value,
            email: document.getElementById('email')?.value,
            phone: document.getElementById('phone')?.value,
            address: document.getElementById('address')?.value,
            city: document.getElementById('city')?.value,
            state: document.getElementById('state')?.value,
            notes: document.getElementById('deliveryNotes')?.value
        };

        try {
            // Show loading
            Utils.showToast('Processing your order...', 'info');

            // Prepare order data
            const subtotal = this.cart.total;
            const shipping = subtotal > 5000 ? 0 : 150; // Free shipping over Rs 5000, otherwise Rs 150
            const tax = subtotal * 0.13; // 13% VAT in Nepal
            const total = subtotal + shipping + tax;

            const orderData = {
                buyerId: this.user.id,
                subtotal: this.cart.total,
                shippingCost: shipping,
                tax: tax,
                total: total,
                shippingAddress: `${this.deliveryInfo.address}, ${this.deliveryInfo.city}, ${this.deliveryInfo.state}`,  // Must be a string
                phone: this.deliveryInfo.phone,
                notes: this.deliveryInfo.notes,
                status: 'PENDING',
                paymentMethod: this.paymentMethod,  // Add this line to include the selected payment method
                items: this.cart.items.map(item => ({
                    productId: item.id,
                    quantity: item.quantity,
                    price: item.price,
                    subtotal: item.price * item.quantity
                }))
            };

            // Call API to create order
            const result = await API.createOrder(orderData);

            // Clear cart
            State.clearCart();

            // Show success message
            this.showOrderSuccess(result.orderNumber);  // Changed from result.orderId to result.orderNumber

        } catch (error) {
            console.error('Error placing order:', error);
            Utils.showToast('Failed to place order. Please try again.', 'error');
        }
    }

    showOrderSuccess(orderId) {
        const modal = new Modal({
            title: 'Order Placed Successfully! 🎉',
            size: 'medium',
            showClose: false,
            content: `
                <div class="order-success-content">
                    <div class="success-icon">✓</div>
                    <h3>Thank you for your order!</h3>
                    <p>Your order has been placed successfully.</p>
                    <div class="order-details">
                        <p><strong>Order Number:</strong> ${orderId}</p>
                        <p><strong>Estimated Delivery:</strong> 3-5 business days</p>
                    </div>
                    <p class="success-message">
                        We've sent a confirmation email to ${this.deliveryInfo.email}
                    </p>
                </div>
            `,
            footerContent: `
                <a href="/" class="btn btn-secondary">Back to Home</a>
                <a href="/buyer/order-history" class="btn btn-primary">View Order History</a>
            `
        });

        modal.open();

        // Prevent closing modal
        modal.options.onClose = () => {
            window.location.href = '../index.html';
        };
    }
}

// Initialize payment page
new PaymentPage();
import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ProductCard } from '../../components/ProductCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class CartPage extends BaseComponent {
    constructor() {
        super();
        this.cartItems = [];
        this.recommendedProducts = [];
        this.shippingCost = 0;
        this.taxRate = 0.13; // 13% VAT in Nepal
        this.freeShippingThreshold = 5000; // Free shipping over Rs 5000
        this.isUpdating = false; // Flag to prevent duplicate updates
        this.init();
    }

    async init() {
        // Initialize theme
        State.initTheme();

        // Initialize components
        new Navbar();
        new Footer();

        // Check if user is logged in
        this.user = State.getUser();
        if (!this.user) {
            Utils.showToast('Please login to view your cart', 'warning');
            setTimeout(() => {
                window.location.href = '/login';
            }, 1500);
            return;
        }

        // Load cart items from state (with fresh API fetches)
        await this.loadCartItems();

        // Load recommended products
        await this.loadRecommendedProducts();

        // Render page
        this.renderPage();

        // Subscribe to state changes
        this.subscribeToState();
    }

    subscribeToState() {
        State.subscribe((oldState, newState) => {
            if (oldState.cart.items !== newState.cart.items && !this.isUpdating) {
                this.loadCartItems().then(() => {
                    this.renderPage();
                });
            }
        });
    }

    async loadCartItems() {
        const cart = State.getCart();
        const cachedItems = cart.items || [];

        // Fetch fresh data for each item by ID
        const freshItems = [];
        let hasStockAdjustments = false;

        for (const cachedItem of cachedItems) {
            try {
                const freshProduct = await API.getProductById(cachedItem.id);
                if (freshProduct) {
                    // Normalize stock property - use stockQuantity if stock is not present
                    const availableStock = freshProduct.stock || freshProduct.stockQuantity || 0;
                    let adjustedQuantity = cachedItem.quantity;

                    if (availableStock > 0 && adjustedQuantity > availableStock) {
                        adjustedQuantity = availableStock;
                        hasStockAdjustments = true;
                        console.warn(`Product ${freshProduct.name}: Quantity adjusted from ${cachedItem.quantity} to ${availableStock} (max available)`);
                    }

                    // Merge fresh data with adjusted quantity and normalized stock
                    freshItems.push({
                        ...freshProduct,
                        stock: availableStock, // Normalize to 'stock' property
                        quantity: adjustedQuantity
                    });
                } else {
                    // Product no longer exists - remove from cart
                    console.warn(`Product ${cachedItem.id} not found, removing from cart`);
                    Utils.showToast(`Product "${cachedItem.name}" is no longer available and has been removed from your cart.`, 'warning');
                }
            } catch (error) {
                console.error(`Error fetching product ${cachedItem.id}:`, error);
                // Fall back to cached data if fetch fails
                freshItems.push(cachedItem);
                Utils.showToast(`Unable to refresh data for "${cachedItem.name}". Using cached info.`, 'info');
            }
        }

        // Update state with fresh items
        State.setState({ cart: { items: freshItems, total: State.calculateCartTotal(freshItems) } });

        this.cartItems = freshItems;
        this.calculateShipping();

        // Notify user if quantities were adjusted
        if (hasStockAdjustments) {
            Utils.showToast('Some quantities were adjusted to match available stock', 'warning');
        }
    }

    calculateShipping() {
        const subtotal = this.calculateSubtotal();
        this.shippingCost = subtotal >= this.freeShippingThreshold ? 0 : 150; // Rs 150 shipping
    }

    calculateSubtotal() {
        return this.cartItems.reduce((total, item) => {
            return total + (item.price * item.quantity);
        }, 0);
    }

    calculateTax() {
        return this.calculateSubtotal() * this.taxRate;
    }

    calculateTotal() {
        return this.calculateSubtotal() + this.calculateTax() + this.shippingCost;
    }

    async loadRecommendedProducts() {
        try {
            const products = await API.getProducts({ limit: 4 });
            this.recommendedProducts = products || [];
        } catch (error) {
            console.error('Error loading recommended products:', error);
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderCartItems();
        this.renderCartSummary();
        this.renderRecommendedProducts();
    }

    renderBreadcrumb() {
        const breadcrumb = document.getElementById('breadcrumb');
        if (!breadcrumb) return;

        breadcrumb.innerHTML = `
            <section class="breadcrumb-section">
                <div class="container">
                    <nav class="breadcrumb">
                        <a href="/">Home</a>
                        <span>/</span>
                        <span>Shopping Cart</span>
                    </nav>
                </div>
            </section>
        `;
    }

    renderCartItems() {
        const container = document.getElementById('cartItems');
        if (!container) return;

        if (this.cartItems.length === 0) {
            container.innerHTML = `
                <div class="empty-cart">
                    <div class="empty-cart-icon">🛒</div>
                    <h2>Your Cart is Empty</h2>
                    <p>Looks like you haven't added any items to your cart yet.</p>
                    <a href="/products" class="btn btn-primary">Continue Shopping</a>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="cart-items-header">
                <h2>Cart Items (${this.cartItems.length})</h2>
                <button class="btn btn-outline btn-sm" id="clearCartBtn">Clear Cart</button>
            </div>
            <div class="cart-items-list">
                ${this.cartItems.map(item => this.renderCartItem(item)).join('')}
            </div>
        `;

        this.attachCartItemListeners();
    }

    renderCartItem(item) {
        const itemTotal = item.price * item.quantity;
        const imageUrl = item.images && item.images.length > 0 ? item.images[0] :
            (item.image1 || item.image || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22100%22 height=%22100%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22 text-anchor=%22middle%22 x=%2250%22 y=%2250%22%3ENo Image%3C/text%3E%3C/svg%3E');

        return `
            <div class="cart-item" data-product-id="${item.id}">
                <div class="cart-item-image">
                    <img src="${imageUrl}" alt="${item.name}" 
                         onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22100%22 height=%22100%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2214%22 text-anchor=%22middle%22 x=%2250%22 y=%2250%22%3ENo Image%3C/text%3E%3C/svg%3E'">
                </div>
                <div class="cart-item-details">
                    <h3 class="cart-item-name">
                        <a href="/product?id=${item.id}">${item.name}</a>
                    </h3>
                    <p class="cart-item-shop">
                        <span class="shop-icon">🏪</span>
                        ${item.shopName || 'Shop'}
                    </p>
                    <p class="cart-item-price">
                        ${Utils.formatCurrency(item.price)} each
                    </p>
                    ${!item.inStock ? '<p class="out-of-stock-label">Out of Stock</p>' : ''}
                </div>
                <div class="cart-item-quantity">
                    <label>Quantity${item.stock ? ` (${item.stock} available)` : ''}:</label>
                    <div class="quantity-controls">
                        <button class="qty-btn" data-action="decrease" data-id="${item.id}" ${item.quantity <= 1 ? 'disabled' : ''}>
                            -
                        </button>
                        <input 
                            type="number" 
                            class="qty-input" 
                            value="${item.quantity}" 
                            min="1" 
                            max="${item.stock || 999}"
                            data-id="${item.id}"
                            data-stock="${item.stock || 999}"
                        />
                        <button class="qty-btn" data-action="increase" data-id="${item.id}" ${item.quantity >= (item.stock || 999) ? 'disabled' : ''}>
                            +
                        </button>
                    </div>
                    ${item.quantity >= (item.stock || 999) ? '<p class="stock-limit-warning" style="color: #f59e0b; font-size: 0.875rem; margin-top: 0.25rem;">⚠️ Maximum available</p>' : ''}
                </div>
                <div class="cart-item-total">
                    <p class="item-total-label">Total:</p>
                    <p class="item-total-amount">${Utils.formatCurrency(itemTotal)}</p>
                </div>
                <div class="cart-item-actions">
                    <button class="btn-icon btn-remove" data-id="${item.id}" title="Remove from cart">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }

    renderCartSummary() {
        const container = document.getElementById('cartSummary');
        if (!container) return;

        if (this.cartItems.length === 0) {
            container.innerHTML = '';
            return;
        }

        const subtotal = this.calculateSubtotal();
        const tax = this.calculateTax();
        const total = this.calculateTotal();
        const amountForFreeShipping = this.freeShippingThreshold - subtotal;

        container.innerHTML = `
            <div class="summary-card">
                <h3>Order Summary</h3>
                
                ${subtotal < this.freeShippingThreshold ? `
                    <div class="free-shipping-notice">
                        <p>🚚 Add ${Utils.formatCurrency(amountForFreeShipping)} more for FREE shipping!</p>
                        <div class="shipping-progress">
                            <div class="shipping-progress-bar" style="width: ${(subtotal / this.freeShippingThreshold) * 100}%"></div>
                        </div>
                    </div>
                ` : `
                    <div class="free-shipping-notice success">
                        <p>✓ You qualify for FREE shipping!</p>
                    </div>
                `}
                
                <div class="summary-row">
                    <span>Subtotal (${this.cartItems.length} items)</span>
                    <span>${Utils.formatCurrency(subtotal)}</span>
                </div>
                
                <div class="summary-row">
                    <span>Tax (${(this.taxRate * 100).toFixed(0)}%)</span>
                    <span>${Utils.formatCurrency(tax)}</span>
                </div>
                
                <div class="summary-row">
                    <span>Shipping</span>
                    <span>${this.shippingCost === 0 ? 'FREE' : Utils.formatCurrency(this.shippingCost)}</span>
                </div>
                
                <div class="summary-divider"></div>
                
                <div class="summary-row summary-total">
                    <span>Total</span>
                    <span>${Utils.formatCurrency(total)}</span>
                </div>
                
                <button class="btn btn-primary btn-large btn-checkout" id="checkoutBtn">
                    Proceed to Checkout
                </button>
                
                <button class="btn btn-outline btn-large" onclick="window.location.href='/products'">
                    Continue Shopping
                </button>
                
                <div class="payment-methods">
                    <p>We accept:</p>
                    <div class="payment-icons">
                        💳 💰 🏦
                    </div>
                </div>
            </div>
        `;

        // Attach checkout listener
        document.getElementById('checkoutBtn')?.addEventListener('click', () => {
            this.handleCheckout();
        });
    }

    renderRecommendedProducts() {
        const container = document.getElementById('recommendedProducts');
        if (!container || this.recommendedProducts.length === 0) return;

        container.innerHTML = `
            <div class="recommended-section">
                <h2>You May Also Like</h2>
                <div class="products-grid">
                    ${this.recommendedProducts.map(product => {
            const card = new ProductCard(product);
            return card.render().outerHTML;
        }).join('')}
                </div>
            </div>
        `;
    }

    attachCartItemListeners() {
        // Clear cart button
        const clearBtn = document.getElementById('clearCartBtn');
        if (clearBtn) {
            // Remove old listener if exists
            clearBtn.replaceWith(clearBtn.cloneNode(true));
            document.getElementById('clearCartBtn').addEventListener('click', () => {
                if (confirm('Are you sure you want to clear your cart?')) {
                    State.clearCart();
                    Utils.showToast('Cart cleared', 'success');
                }
            });
        }

        // Use event delegation for cart items to prevent duplicate listeners
        const cartItemsContainer = document.querySelector('.cart-items-list');
        if (!cartItemsContainer) return;

        // Remove old listener and add new one
        const newContainer = cartItemsContainer.cloneNode(true);
        cartItemsContainer.parentNode.replaceChild(newContainer, cartItemsContainer);

        // Add single delegated listener
        newContainer.addEventListener('click', (e) => {
            // Handle decrease button
            if (e.target.closest('.qty-btn[data-action="decrease"]')) {
                const btn = e.target.closest('.qty-btn[data-action="decrease"]');
                const productId = parseInt(btn.dataset.id);
                this.updateQuantity(productId, -1);
            }
            // Handle increase button
            else if (e.target.closest('.qty-btn[data-action="increase"]')) {
                const btn = e.target.closest('.qty-btn[data-action="increase"]');
                const productId = parseInt(btn.dataset.id);
                this.updateQuantity(productId, 1);
            }
            // Handle remove button
            else if (e.target.closest('.btn-remove')) {
                const btn = e.target.closest('.btn-remove');
                const productId = parseInt(btn.dataset.id);
                this.removeItem(productId);
            }
        });

        // Quantity input change - separate listener with debouncing
        newContainer.querySelectorAll('.qty-input').forEach(input => {
            let debounceTimer;
            input.addEventListener('change', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    const productId = parseInt(e.target.dataset.id);
                    const newQuantity = parseInt(e.target.value);
                    const maxStock = parseInt(e.target.dataset.stock) || 999;
                    const item = this.cartItems.find(i => i.id === productId);

                    if (!item) return;

                    // Validate minimum
                    if (newQuantity < 1) {
                        e.target.value = item.quantity;
                        Utils.showToast('Quantity must be at least 1', 'warning');
                        return;
                    }

                    // Validate maximum stock
                    if (newQuantity > maxStock) {
                        e.target.value = maxStock;
                        Utils.showToast(`Cannot exceed available stock (${maxStock} available)`, 'warning');
                        const difference = maxStock - item.quantity;
                        if (difference !== 0) {
                            this.updateQuantity(productId, difference);
                        }
                        return;
                    }

                    if (item) {
                        const difference = newQuantity - item.quantity;
                        if (difference !== 0) {
                            this.updateQuantity(productId, difference);
                        }
                    }
                }, 300); // 300ms debounce
            });
        });
    }

    updateQuantity(productId, change) {
        if (this.isUpdating) return; // Prevent concurrent updates

        const item = this.cartItems.find(i => i.id === productId);
        if (!item) return;

        const newQuantity = item.quantity + change;
        const maxStock = item.stock || 999;

        if (newQuantity < 1) {
            this.removeItem(productId);
            return;
        }

        if (newQuantity > maxStock) {
            Utils.showToast(`Cannot exceed available stock (${maxStock} available)`, 'warning');
            return;
        }

        this.isUpdating = true;

        // Update the local item quantity immediately for UI responsiveness
        item.quantity = newQuantity;

        // Update state
        State.updateCartItem(productId, newQuantity);

        // Re-render the page to show changes
        this.renderCartItems();
        this.renderCartSummary();

        // Reset flag after a short delay
        setTimeout(() => {
            this.isUpdating = false;
        }, 500);
    }

    removeItem(productId) {
        if (confirm('Remove this item from cart?')) {
            State.removeFromCart(productId);
            Utils.showToast('Item removed from cart', 'success');
        }
    }

    handleCheckout() {
        // Check if all items are in stock
        const outOfStockItems = this.cartItems.filter(item => !item.inStock);

        if (outOfStockItems.length > 0) {
            Utils.showToast('Please remove out of stock items before checkout', 'error');
            return;
        }

        // Redirect to checkout page
        Utils.showToast('Proceeding to checkout...', 'info');
        setTimeout(() => {
            window.location.href = '/checkout';
        }, 1000);
    }
}

// Initialize cart page
new CartPage();

import { BaseComponent } from '../core/BaseComponent.js';
import State from '../core/State.js';
import { Utils } from '../core/Utils.js';

export class ProductCard extends BaseComponent {
    constructor(product) {
        super();
        this.product = product;
    }

    getBasePath() {
        const path = window.location.pathname;
        if (path.includes('/src/pages/')) {
            return './'; // Already in pages folder
        } else if (path.includes('/src/')) {
            return './pages/';
        }
        return './src/pages/';
    }

    render() {
        const basePath = this.getBasePath();
        const card = this.createElement('div', {
            className: 'card product-card',
            dataset: {
                id: this.product.id,
                distance: this.product.distance || ''
            },
            style: 'cursor: pointer;'
        });

        card.innerHTML = `
    ${this.product.distance ? `
        <div class="product-distance-badge">
            📍 ${this.product.distance} km away
        </div>
    ` : ''}
    ${this.product.discount ? `
        <div class="product-badge discount-badge">-${this.product.discount}%</div>
    ` : ''}
    ${!this.product.inStock ? `
        <div class="product-badge out-of-stock-badge">Out of Stock</div>
    ` : ''}
    
    <div class="product-image-container">
        <img 
            src="${this.product.images && this.product.images.length > 0 ? this.product.images[0] : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3ENo Image%3C/text%3E%3C/svg%3E'}" 
            alt="${this.product.name}"
            class="product-image"
            loading="lazy"
            style="cursor: pointer;"
            data-product-id="${this.product.id}"
            onerror="if(this.src.indexOf('data:image/svg')===-1){this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3ENo Image%3C/text%3E%3C/svg%3E';}"
        />
        <div class="product-quick-actions">
            <button class="quick-action-btn" data-action="wishlist" title="Add to Wishlist">
                ❤️
            </button>
            <button class="quick-action-btn" data-action="quick-view" title="Quick View">
                👁️
            </button>
        </div>
    </div>

    <div class="card-content">
        <div class="product-category">${this.product.category || 'Uncategorized'}</div>
        <h3 class="product-title">
            <a href="/product?id=${this.product.id}">${this.product.name}</a>
        </h3>
        
        <div class="product-rating">
            ${this.renderStars(this.product.rating || 0)}
            <span class="rating-count">(${this.product.reviews || this.product.reviewCount || 0})</span>
        </div>

        <div class="product-shop">
            <span class="shop-icon">🏪</span>
            <a href="/shop-detail?id=${this.product.shopId}" class="shop-name">
                ${this.product.shopName || 'Shop'}
            </a>
        </div>

        <div class="product-price-container">
            ${this.product.originalPrice && this.product.originalPrice > this.product.price ? `
                <span class="product-price-original">${Utils.formatCurrency(this.product.originalPrice)}</span>
            ` : ''}
            <span class="product-price">${Utils.formatCurrency(this.product.price)}</span>
        </div>

        ${this.product.inStock && this.product.stock !== undefined ? `
            <div class="product-stock-info">
                <span class="stock-indicator ${this.product.stock < 10 ? 'low-stock' : 'in-stock'}">
                    ${this.product.stock < 10 ? '⚠️' : '✓'} ${this.product.stock} in stock
                </span>
            </div>
        ` : ''}

        ${this.product.inStock ? `
            <button class="btn btn-primary btn-add-to-cart" data-id="${this.product.id}">
                🛒 Add to Cart
            </button>
        ` : `
            <button class="btn btn-secondary" disabled>Out of Stock</button>
        `}
    </div>
`;

        this.attachCardEventListeners(card);
        return card;
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        let stars = '';
        for (let i = 0; i < fullStars; i++) stars += '⭐';
        if (hasHalfStar) stars += '✨';
        for (let i = 0; i < emptyStars; i++) stars += '☆';

        return `<span class="stars">${stars}</span> <span class="rating-value">${rating}</span>`;
    }

    attachCardEventListeners(card) {
        // Card click - navigate to product detail
        card.addEventListener('click', (e) => {
            // Don't navigate if clicking on interactive elements
            if (!e.target.closest('button') && !e.target.closest('a')) {
                window.location.href = `/product?id=${this.product.id}`;
            }
        });

        // Product image click
        const productImage = card.querySelector('.product-image');
        productImage?.addEventListener('click', (e) => {
            e.preventDefault();
            const productId = e.target.dataset.productId;
            window.location.href = `/product?id=${productId}`;
        });

        // Add to cart - stop propagation to prevent card click
        const addToCartBtn = card.querySelector('.btn-add-to-cart');
        addToCartBtn?.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.addToCart();
        });

        // Quick actions - stop propagation to prevent card click
        const quickActions = card.querySelectorAll('.quick-action-btn');
        quickActions.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const action = btn.dataset.action;
                if (action === 'wishlist') {
                    this.addToWishlist();
                } else if (action === 'quick-view') {
                    this.showQuickView();
                }
            });
        });

        // Prevent link clicks from bubbling (shop name link)
        const links = card.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        });
    }

    addToCart() {
        const user = State.getUser();
        if (!user) {
            Utils.showToast('Please log in to add items to cart.', 'warning');
            window.location.href = '/login';
            return;
        }

        console.log('ProductCard: Adding product to cart:', this.product.id, 'stock:', this.product.stock);
        const result = State.addToCart(this.product);
        console.log('ProductCard: Result from State.addToCart:', result);

        if (result.success) {
            Utils.showToast(`${this.product.name} added to cart!`, 'success');
            console.log('Toast shown: Product added successfully');
        } else {
            const toastType = result.error === 'already_in_cart' ? 'info' : 'error';
            console.log('Showing toast message:', result.message, 'Type:', toastType);
            Utils.showToast(result.message, toastType);
            console.log('Toast displayed for already in cart or error');
        }
    }

    addToWishlist() {
        // Implement wishlist functionality
        Utils.showToast(`${this.product.name} added to wishlist!`, 'success');
    }

    showQuickView() {
        // Implement quick view modal
        const event = new CustomEvent('quickView', {
            detail: { product: this.product }
        });
        document.dispatchEvent(event);
    }
}
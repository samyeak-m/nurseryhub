import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ProductCard } from '../../components/ProductCard.js';
import { Modal } from '../../components/Modal.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class ProductPage extends BaseComponent {
    constructor() {
        super();
        this.productId = null;
        this.product = null;
        this.quantity = 1;
        this.selectedImage = 0;
        this.relatedProducts = [];
        this.init();
    }

    async init() {
        // Get product ID from URL
        const params = Utils.getUrlParams();
        this.productId = params.id;

        if (!this.productId) {
            window.location.href = '/shop';
            return;
        }

        // Initialize components
        new Navbar();
        new Footer();

        // Load product data
        await this.loadProduct();
    }

    async loadProduct() {
        try {
            this.showLoading();
            const productData = await API.getProductById(this.productId);

            if (!productData) {
                throw new Error('Product not found');
            }

            // Consolidate all image sources into images array
            let imageArray = [];

            // Add images from images array if it exists
            if (productData.images && Array.isArray(productData.images)) {
                imageArray = [...productData.images];
            }

            // Add image1 if it exists and not already in array
            if (productData.image1 && typeof productData.image1 === 'string' && !imageArray.includes(productData.image1)) {
                imageArray.push(productData.image1);
            }

            // Add image if it exists and not already in array
            if (productData.image && typeof productData.image === 'string' && !imageArray.includes(productData.image)) {
                imageArray.push(productData.image);
            }

            // Set final images array (use placeholder only if no images found)
            productData.images = imageArray.length > 0 ? imageArray : ['data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3ENo Image%3C/text%3E%3C/svg%3E'];

            // Get category name if we have categoryId
            if (productData.categoryId && !productData.category) {
                try {
                    const categories = await API.getCategories();
                    const category = categories.find(c => c.id === productData.categoryId);
                    productData.category = category ? category.name : 'Uncategorized';
                } catch (err) {
                    console.warn('Could not load category:', err);
                    productData.category = 'Uncategorized';
                }
            } else if (!productData.category) {
                productData.category = 'Uncategorized';
            }

            // Set default values for missing fields
            if (!productData.features) productData.features = [];
            if (!productData.specifications) productData.specifications = {};
            if (typeof productData.rating !== 'number') productData.rating = 0;
            if (typeof productData.reviews !== 'number') productData.reviews = 0;

            // Map stockQuantity to stock for consistency
            if (productData.stockQuantity !== undefined) {
                productData.stock = productData.stockQuantity;
            }
            if (typeof productData.stock !== 'number') productData.stock = 0;

            // Set inStock based on stock availability
            if (productData.stock !== undefined) {
                productData.inStock = productData.stock > 0;
            } else if (typeof productData.inStock !== 'boolean') {
                productData.inStock = true;
            }

            this.product = productData;
            this.renderProduct();
            await this.loadRelatedProducts();
            this.hideLoading();
        } catch (error) {
            console.error('Error loading product:', error);
            Utils.showToast('Product not found', 'error');
            setTimeout(() => {
                window.location.href = '/shop';
            }, 2000);
        }
    }

    renderProduct() {
        this.renderBreadcrumb();
        this.renderProductMain();
        this.renderProductDetails();
        this.renderReviews();
        this.attachEventListeners();
    }

    renderBreadcrumb() {
        const breadcrumb = document.getElementById('breadcrumb');
        if (!breadcrumb) return;

        breadcrumb.innerHTML = `
            <div class="container">
                <nav class="breadcrumb">
                    <a href="/">Home</a>
                    <span>/</span>
                    <a href="/shop">Shop</a>
                    <span>/</span>
                    <a href="/shop-detail?id=${this.product.shopId}">${this.product.shopName}</a>
                    <span>/</span>
                    <span>${this.product.name}</span>
                </nav>
            </div>
        `;
    }

    renderProductMain() {
        const mainSection = document.getElementById('productMain');
        if (!mainSection) return;

        mainSection.innerHTML = `
            <div class="product-container">
                <div class="product-images">
                    <div class="product-image-main">
                        <img src="${this.product.image}" alt="${this.product.name}" id="mainProductImage">
                        ${this.product.discount ? `
                            <div class="product-badge discount-badge">-${this.product.discount}%</div>
                        ` : ''}
                        ${!this.product.inStock ? `
                            <div class="product-badge out-of-stock-badge">Out of Stock</div>
                        ` : ''}
                    </div>
                    <div class="product-image-thumbnails">
                        ${this.product.images.map((img, index) => `
                            <img 
                                src="${img}" 
                                alt="Thumbnail ${index + 1}" 
                                class="thumbnail ${index === 0 ? 'active' : ''}"
                                data-index="${index}"
                            >
                        `).join('')}
                    </div>
                </div>

                <div class="product-info">
                    <div class="product-category-badge">${this.product.category}</div>
                    <h1 class="product-title">${this.product.name}</h1>
                    
                    <div class="product-rating-section">
                        ${this.renderStars(this.product.rating)}
                        <span class="rating-value">${this.product.rating}</span>
                        <span class="review-count">(${this.product.reviews} reviews)</span>
                    </div>

                    <div class="product-shop-info">
                        <span>Sold by:</span>
                        <a href="/shop-detail?id=${this.product.shopId}" class="shop-link">
                            🏪 ${this.product.shopName}
                        </a>
                    </div>

                    <div class="product-price-section">
                        ${this.product.originalPrice && this.product.originalPrice > this.product.price ? `
                            <span class="price-original">${Utils.formatCurrency(this.product.originalPrice)}</span>
                        ` : ''}
                        <span class="price-current">${Utils.formatCurrency(this.product.price)}</span>
                        ${this.product.discount ? `
                            <span class="price-savings">Save ${Utils.formatCurrency(this.product.originalPrice - this.product.price)}</span>
                        ` : ''}
                    </div>

                    <div class="product-stock">
                        ${this.product.inStock ? `
                            <span class="stock-available">✓ In Stock (${this.product.stock} available)</span>
                        ` : `
                            <span class="stock-unavailable">✗ Out of Stock</span>
                        `}
                    </div>

                    <div class="product-description">
                        <p>${this.product.description}</p>
                    </div>

                    ${this.product.inStock ? `
                        <div class="product-quantity">
                            <label>Quantity:</label>
                            <div class="quantity-selector">
                                <button class="qty-btn" id="decreaseQty">-</button>
                                <input type="number" id="quantityInput" value="1" min="1" max="${this.product.stock}">
                                <button class="qty-btn" id="increaseQty">+</button>
                            </div>
                        </div>

                        <div class="product-actions">
                            <button class="btn btn-primary btn-large" id="addToCartBtn">
                                🛒 Add to Cart
                            </button>
                            <button class="btn btn-secondary btn-large" id="buyNowBtn">
                                ⚡ Buy Now
                            </button>
                            <button class="btn btn-outline btn-icon" id="addToWishlistBtn" title="Add to Wishlist">
                                ❤️
                            </button>
                        </div>
                    ` : ''}

                    <div class="product-share">
                        <span>Share:</span>
                        <button class="share-btn" id="shareProductBtn">🔗 Share</button>
                    </div>
                </div>
            </div>
        `;

        this.setupImageGallery();
    }

    setupImageGallery() {
        const mainImage = document.getElementById('mainProductImage');
        const thumbnails = document.querySelectorAll('.thumbnail');

        thumbnails.forEach(thumb => {
            thumb.addEventListener('click', () => {
                this.selectedImage = parseInt(thumb.dataset.index);
                mainImage.src = this.product.images[this.selectedImage];

                thumbnails.forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
            });
        });

        // Fullscreen on click
        mainImage?.addEventListener('click', () => {
            this.showFullscreenImage();
        });
    }

    showFullscreenImage() {
        const modal = new Modal({
            title: this.product.name,
            size: 'fullscreen',
            showFooter: false,
            content: `
                <div class="fullscreen-image-gallery">
                    <img src="${this.product.images[this.selectedImage]}" alt="${this.product.name}" id="fullscreenProductImage">
                    <div class="gallery-nav">
                        <button id="prevImage">‹</button>
                        <span>${this.selectedImage + 1} / ${this.product.images.length}</span>
                        <button id="nextImage">›</button>
                    </div>
                </div>
            `
        });

        modal.open();

        const fullscreenImage = document.getElementById('fullscreenProductImage');
        document.getElementById('prevImage')?.addEventListener('click', () => {
            this.selectedImage = (this.selectedImage - 1 + this.product.images.length) % this.product.images.length;
            fullscreenImage.src = this.product.images[this.selectedImage];
        });

        document.getElementById('nextImage')?.addEventListener('click', () => {
            this.selectedImage = (this.selectedImage + 1) % this.product.images.length;
            fullscreenImage.src = this.product.images[this.selectedImage];
        });
    }

    renderProductDetails() {
        const detailsSection = document.getElementById('productDetails');
        if (!detailsSection) return;

        detailsSection.innerHTML = `
            <div class="product-tabs">
                <button class="tab-btn active" data-tab="features">Features</button>
                <button class="tab-btn" data-tab="specifications">Specifications</button>
                <button class="tab-btn" data-tab="shipping">Shipping</button>
            </div>

            <div class="product-tab-content">
                <div class="tab-panel active" id="featuresPanel">
                    <h3>Product Features</h3>
                    <ul class="features-list">
                        ${this.product.features.map(feature => `
                            <li>✓ ${feature}</li>
                        `).join('')}
                    </ul>
                </div>

                <div class="tab-panel" id="specificationsPanel">
                    <h3>Technical Specifications</h3>
                    <table class="specifications-table">
                        ${Object.entries(this.product.specifications).map(([key, value]) => `
                            <tr>
                                <th>${key}</th>
                                <td>${value}</td>
                            </tr>
                        `).join('')}
                    </table>
                </div>

                <div class="tab-panel" id="shippingPanel">
                    <h3>Shipping Information</h3>
                    <ul class="shipping-list">
                        <li>📦 Free shipping on orders over $50</li>
                        <li>🚚 Standard delivery: 3-5 business days</li>
                        <li>⚡ Express delivery: 1-2 business days (additional cost)</li>
                        <li>↩️ 30-day return policy</li>
                        <li>✓ Secure packaging guaranteed</li>
                    </ul>
                </div>
            </div>
        `;

        // Tab switching
        const tabBtns = detailsSection.querySelectorAll('.tab-btn');
        const tabPanels = detailsSection.querySelectorAll('.tab-panel');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;

                tabBtns.forEach(b => b.classList.remove('active'));
                tabPanels.forEach(p => p.classList.remove('active'));

                btn.classList.add('active');
                document.getElementById(`${tabName}Panel`)?.classList.add('active');
            });
        });
    }

    renderReviews() {
        const reviewsSection = document.getElementById('productReviews');
        if (!reviewsSection) return;

        // Mock reviews data
        const reviews = [
            { id: 1, user: 'John Farmer', rating: 5, date: '2024-10-20', comment: 'Excellent quality seeds! High germination rate.', helpful: 15 },
            { id: 2, user: 'Sarah Green', rating: 4, date: '2024-10-15', comment: 'Good product, fast delivery. Will buy again.', helpful: 8 },
            { id: 3, user: 'Mike Agricultural', rating: 5, date: '2024-10-10', comment: 'Best fertilizer I have used. Highly recommend!', helpful: 12 }
        ];

        reviewsSection.innerHTML = `
            <h2>Customer Reviews</h2>
            <div class="reviews-summary">
                <div class="reviews-rating">
                    <span class="rating-large">${this.product.rating}</span>
                    <div>
                        ${this.renderStars(this.product.rating)}
                        <p>${this.product.reviews} reviews</p>
                    </div>
                </div>
                <button class="btn btn-primary" id="writeReviewBtn">Write a Review</button>
            </div>

            <div class="reviews-list">
                ${reviews.map(review => `
                    <div class="review-card">
                        <div class="review-header">
                            <div class="review-user">
                                <div class="user-avatar">${review.user.charAt(0)}</div>
                                <div>
                                    <strong>${review.user}</strong>
                                    <p class="review-date">${Utils.formatDate(review.date)}</p>
                                </div>
                            </div>
                            <div class="review-rating">
                                ${this.renderStars(review.rating)}
                            </div>
                        </div>
                        <p class="review-comment">${review.comment}</p>
                        <div class="review-actions">
                            <button class="helpful-btn">👍 Helpful (${review.helpful})</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Write review button
        document.getElementById('writeReviewBtn')?.addEventListener('click', () => {
            this.showReviewModal();
        });
    }

    showReviewModal() {
        const modal = new Modal({
            title: 'Write a Review',
            content: `
                <form id="reviewForm" class="review-form">
                    <div class="form-group">
                        <label>Rating *</label>
                        <div class="star-rating-input" id="starRatingInput">
                            ${[5, 4, 3, 2, 1].map(rating => `
                                <input type="radio" name="rating" id="star${rating}" value="${rating}" required>
                                <label for="star${rating}">⭐</label>
                            `).join('')}
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="reviewTitle">Review Title *</label>
                        <input type="text" id="reviewTitle" required>
                    </div>
                    <div class="form-group">
                        <label for="reviewComment">Your Review *</label>
                        <textarea id="reviewComment" rows="5" required></textarea>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="verifiedPurchase">
                            I am a verified purchaser
                        </label>
                    </div>
                </form>
            `,
            footerContent: `
                <button class="btn btn-secondary" id="modalCancel">Cancel</button>
                <button class="btn btn-primary" id="submitReview">Submit Review</button>
            `,
            onConfirm: () => {
                const form = document.getElementById('reviewForm');
                if (form.checkValidity()) {
                    this.submitReview();
                } else {
                    form.reportValidity();
                }
            }
        });

        modal.open();

        document.getElementById('submitReview')?.addEventListener('click', () => {
            const form = document.getElementById('reviewForm');
            if (form.checkValidity()) {
                this.submitReview();
                modal.close();
            } else {
                form.reportValidity();
            }
        });
    }

    submitReview() {
        // Implement review submission
        Utils.showToast('Thank you for your review!', 'success');
    }

    async loadRelatedProducts() {
        try {
            const products = await API.getProducts({
                categoryId: this.product.categoryId,
                limit: 4,
                exclude: this.productId
            });

            this.relatedProducts = products;
            this.renderRelatedProducts();
        } catch (error) {
            console.error('Error loading related products:', error);
        }
    }

    renderRelatedProducts() {
        const section = document.getElementById('relatedProducts');
        if (!section || this.relatedProducts.length === 0) {
            section?.remove();
            return;
        }

        section.innerHTML = '<h2>Related Products</h2><div class="products-grid" id="relatedProductsGrid"></div>';

        const grid = section.querySelector('#relatedProductsGrid');
        this.relatedProducts.forEach(product => {
            const productCard = new ProductCard(product);
            grid.appendChild(productCard.render());
        });
    }

    attachEventListeners() {
        // Quantity controls
        const decreaseBtn = document.getElementById('decreaseQty');
        const increaseBtn = document.getElementById('increaseQty');
        const quantityInput = document.getElementById('quantityInput');

        decreaseBtn?.addEventListener('click', () => {
            if (this.quantity > 1) {
                this.quantity--;
                quantityInput.value = this.quantity;
            }
        });

        increaseBtn?.addEventListener('click', () => {
            if (this.quantity < this.product.stock) {
                this.quantity++;
                quantityInput.value = this.quantity;
            }
        });

        quantityInput?.addEventListener('change', (e) => {
            let value = parseInt(e.target.value);
            if (value < 1) value = 1;
            if (value > this.product.stock) value = this.product.stock;
            this.quantity = value;
            e.target.value = value;
        });

        // Add to cart
        const addToCartBtn = document.getElementById('addToCartBtn');
        addToCartBtn?.addEventListener('click', () => {
            this.addToCart();
        });

        // Buy now
        const buyNowBtn = document.getElementById('buyNowBtn');
        buyNowBtn?.addEventListener('click', () => {
            this.buyNow();
        });

        // Wishlist
        const wishlistBtn = document.getElementById('addToWishlistBtn');
        wishlistBtn?.addEventListener('click', () => {
            this.addToWishlist();
        });

        // Share
        const shareBtn = document.getElementById('shareProductBtn');
        shareBtn?.addEventListener('click', () => {
            this.shareProduct();
        });
    }

    addToCart() {
        // First check if product is already in cart by trying to add quantity 1
        const checkProduct = {
            ...this.product,
            quantity: 1
        };

        // Check if already in cart
        const cart = State.getCart();
        const existingItem = cart.items.find(item => item.id === this.product.id);

        if (existingItem) {
            // Product already in cart, show message
            const message = `This product is already in your cart (${existingItem.quantity} item${existingItem.quantity > 1 ? 's' : ''}). Please update quantity in cart.`;
            console.log('ProductPage: Product already in cart, showing message:', message);
            Utils.showToast(message, 'info');
            console.log('ProductPage: Toast displayed for already in cart');
            return;
        }

        // Not in cart, proceed to add with selected quantity
        const productToAdd = {
            ...this.product,
            quantity: this.quantity
        };

        const result = State.addToCart(productToAdd);
        if (result.success) {
            Utils.showToast(`${this.quantity} x ${this.product.name} added to cart!`, 'success');
        } else {
            Utils.showToast(result.message, result.error === 'already_in_cart' ? 'info' : 'warning');
        }
    }

    buyNow() {
        this.addToCart();
        window.location.href = 'payment.html';
    }

    addToWishlist() {
        Utils.showToast(`${this.product.name} added to wishlist!`, 'success');
    }

    shareProduct() {
        if (navigator.share) {
            navigator.share({
                title: this.product.name,
                text: this.product.description,
                url: window.location.href
            }).catch(err => console.log('Error sharing:', err));
        } else {
            navigator.clipboard.writeText(window.location.href);
            Utils.showToast('Link copied to clipboard!', 'success');
        }
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        let stars = '';

        for (let i = 0; i < fullStars; i++) stars += '⭐';
        if (hasHalfStar) stars += '✨';

        return `<span class="stars">${stars}</span>`;
    }

    showLoading() {
        const main = document.querySelector('main');
        if (main) {
            main.innerHTML = `
                <div class="loading-container">
                    <div class="loading-spinner"></div>
                    <p>Loading product details...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Content will replace loading
    }
}

// Initialize product page
new ProductPage();
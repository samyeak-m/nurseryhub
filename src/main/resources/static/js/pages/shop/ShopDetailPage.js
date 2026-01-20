import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ProductCard } from '../../components/ProductCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class ShopDetailPage extends BaseComponent {
    constructor() {
        super();
        this.shopId = null;
        this.shop = null;
        this.galleryItems = [];
        this.currentGalleryIndex = 0;
        this.autoplayInterval = null;
        this.isAutoplayEnabled = true;
        this.popularProducts = [];
        this.init();
    }

    async init() {
        // Initialize theme
        State.initTheme();

        // Get shop ID from URL
        const params = Utils.getUrlParams();
        this.shopId = params.id;

        if (!this.shopId) {
            Utils.showToast('Shop not found', 'error');
            window.location.href = 'shop.html';
            return;
        }

        // Initialize components
        new Navbar();
        new Footer();

        // Load shop data
        await this.loadShopData();
    }

    async loadShopData() {
        try {
            console.log('Loading shop with ID:', this.shopId);

            // Show loading in the main container
            const mainContainer = document.querySelector('.shop-detail-section .container');
            if (mainContainer) {
                mainContainer.innerHTML = `
                    <div class="loading-container" style="text-align: center; padding: 4rem 2rem;">
                        <div class="loading-spinner"></div>
                        <p>Loading shop details...</p>
                    </div>
                `;
            }

            // Load shop details, products, and categories in parallel
            const [shop, products, categories] = await Promise.all([
                API.getShopById(this.shopId),
                API.getProducts({ shopId: this.shopId, limit: 8 }),
                API.getCategories()
            ]);

            console.log('Shop loaded:', shop);
            console.log('Products loaded:', products);

            if (!shop) {
                throw new Error('Shop not found');
            }

            // Preserve all shop data with proper fallbacks
            this.shop = {
                ...shop,
                image: shop.image || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%234CAF50%22 width=%22200%22 height=%22200%22/%3E%3Ctext fill=%22white%22 font-family=%22sans-serif%22 font-size=%2280%22 text-anchor=%22middle%22 x=%22100%22 y=%22130%22%3E🏪%3C/text%3E%3C/svg%3E',
                description: shop.description || 'No description available',
                rating: shop.rating || 0,
                reviews: shop.reviews || shop.reviewCount || 0,
                categories: shop.categories || [],
                branches: shop.branches || [],
                phone: shop.phone || '',
                email: shop.email || ''
            };

            // Process products to ensure proper data structure
            this.popularProducts = (products || []).map(product => {
                // Merge all image sources into images array
                const imageSet = new Set();

                if (product.images && Array.isArray(product.images)) {
                    product.images.forEach(img => imageSet.add(img));
                }
                if (product.image1) imageSet.add(product.image1);
                if (product.image) imageSet.add(product.image);

                const images = Array.from(imageSet).filter(img => img);

                // Get category name from categoryId
                let categoryName = product.category || 'Uncategorized';
                if (product.categoryId && !product.category) {
                    const category = categories.find(c => c.id === product.categoryId);
                    categoryName = category ? category.name : 'Uncategorized';
                }

                return {
                    ...product,
                    images: images.length > 0 ? images : ['data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3ENo Image%3C/text%3E%3C/svg%3E'],
                    category: categoryName,
                    rating: product.rating || 0,
                    reviews: product.reviews || product.reviewCount || 0,
                    shopName: product.shopName || this.shop.name
                };
            });

            // Prepare gallery items
            this.prepareGalleryItems();

            // Render page - THIS WILL CREATE ALL THE HTML STRUCTURE
            this.renderPage();

        } catch (error) {
            console.error('Error loading shop:', error);
            Utils.showToast('Error loading shop details', 'error');

            // Show error message
            const mainContainer = document.querySelector('.shop-detail-section .container');
            if (mainContainer) {
                mainContainer.innerHTML = `
                    <div class="error-container" style="text-align: center; padding: 4rem 2rem;">
                        <h2>Shop Not Found</h2>
                        <p>Sorry, we couldn't find the shop you're looking for.</p>
                        <a href="/shop" class="btn-primary">Back to Shops</a>
                    </div>
                `;
            }
        }
    }

    prepareGalleryItems() {
        this.galleryItems = [];

        // Add images
        if (this.shop.images && this.shop.images.length > 0) {
            this.shop.images.forEach(img => {
                this.galleryItems.push({ type: 'image', src: img });
            });
        } else {
            // Use shop main image if no gallery images
            this.galleryItems.push({ type: 'image', src: this.shop.image });
        }

        // Add videos
        if (this.shop.videos && this.shop.videos.length > 0) {
            this.shop.videos.forEach(video => {
                this.galleryItems.push({ type: 'video', src: video });
            });
        }

        console.log('Gallery items prepared:', this.galleryItems);
    }

    renderPage() {
        // Get the main container
        const mainContainer = document.querySelector('.shop-detail-section .container');
        if (!mainContainer) {
            console.error('Main container not found');
            return;
        }

        // Create the entire page structure
        mainContainer.innerHTML = `
            <!-- Shop Header -->
            <div id="shopHeader"></div>

            <!-- Gallery & Info Section -->
            <div class="shop-detail-layout">
                <!-- Gallery -->
                <div id="shopGallery"></div>

                <!-- Shop Info -->
                <div id="shopInfo"></div>
            </div>

            <!-- Shop Tabs -->
            <div id="shopTabs"></div>

            <!-- Branches Section -->
            <div id="branchesSection"></div>

            <!-- Owner Details -->
            <div id="ownerDetails"></div>

            <!-- Popular Products -->
            <div id="popularProducts"></div>
        `;

        // Now render each section
        this.renderBreadcrumb();
        this.renderShopHeader();
        this.renderGallery();
        this.renderQuickInfo();
        this.renderTabs();
        this.renderBranches();
        this.renderOwnerDetails();
        this.renderPopularProducts();
        this.attachEventListeners();
    }

    renderBreadcrumb() {
        const breadcrumbSection = document.querySelector('.breadcrumb-section');
        if (!breadcrumbSection) return;

        const breadcrumb = breadcrumbSection.querySelector('.breadcrumb');
        if (!breadcrumb) return;

        breadcrumb.innerHTML = `
        <a href="/">Home</a>
        <span>/</span>
        <a href="/shop">Shops</a>
        <span>/</span>
        <span>${this.shop.name}</span>
    `;
    }

    renderShopHeader() {
        const header = document.getElementById('shopHeader');
        if (!header) return;

        header.innerHTML = `
        <div class="shop-header-banner">
            <div class="shop-header-content">
                <img src="${this.shop.image}" 
                     alt="${this.shop.name}" 
                     class="shop-logo-large"
                     onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22%3E%3Crect fill=%22%234CAF50%22 width=%22200%22 height=%22200%22/%3E%3Ctext fill=%22white%22 font-family=%22sans-serif%22 font-size=%2280%22 text-anchor=%22middle%22 x=%22100%22 y=%22130%22%3E🏪%3C/text%3E%3C/svg%3E'">
                <div class="shop-header-info">
                    <h1>${this.shop.name}</h1>
                    <div class="shop-header-meta">
                        <div class="shop-rating-large">
                            ${this.renderStars(this.shop.rating)}
                            <span>${this.shop.rating}</span>
                            <span>(${this.shop.reviews} reviews)</span>
                        </div>
                    </div>
                    <div class="shop-stats">
                        <div class="shop-stat">
                            <strong>${this.shop.productCount || this.shop.products || 0}</strong>
                            <span>Products</span>
                        </div>
                        <div class="shop-stat">
                            <strong>${this.shop.branches?.length || 0}</strong>
                            <span>Branches</span>
                        </div>
                        <div class="shop-stat">
                            <strong>${this.shop.sales || '0'}</strong>
                            <span>Sales</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    }

    renderGallery() {
        const gallery = document.getElementById('shopGallery');
        console.log('renderGallery: shopGallery element:', gallery);
        console.log('renderGallery: galleryItems:', this.galleryItems);

        if (!gallery) {
            console.error('Gallery element not found');
            return;
        }

        if (!this.galleryItems || this.galleryItems.length === 0) {
            console.warn('No gallery items available');
            gallery.innerHTML = '<p>No images available</p>';
            return;
        }

        const currentItem = this.galleryItems[this.currentGalleryIndex];
        console.log('renderGallery: currentItem:', currentItem);

        gallery.innerHTML = `
            <div class="shop-gallery">
                <h2>Shop Gallery</h2>
                <div class="gallery-main" id="galleryMain">
                    ${currentItem.type === 'image' ? `
                        <img src="${currentItem.src}" alt="Gallery image">
                    ` : `
                        <video src="${currentItem.src}" controls autoplay muted loop></video>
                    `}
                    ${this.galleryItems.length > 1 ? `
                        <div class="gallery-nav">
                            <button class="gallery-nav-btn" id="prevGalleryBtn">‹</button>
                            <button class="gallery-nav-btn" id="nextGalleryBtn">›</button>
                        </div>
                    ` : ''}
                </div>
                ${this.galleryItems.length > 1 ? `
                    <div class="gallery-thumbnails" id="galleryThumbnails">
                        ${this.galleryItems.map((item, index) => `
                            <div class="gallery-thumbnail ${index === this.currentGalleryIndex ? 'active' : ''}" data-index="${index}">
                                ${item.type === 'image' ? `
                                    <img src="${item.src}" alt="Thumbnail">
                                ` : `
                                    <video src="${item.src}"></video>
                                    <div class="video-indicator">▶</div>
                                `}
                            </div>
                        `).join('')}
                    </div>
                    <div class="gallery-autoplay-toggle">
                        <label>
                            <input type="checkbox" id="autoplayToggle" ${this.isAutoplayEnabled ? 'checked' : ''}>
                            Auto-play gallery
                        </label>
                    </div>
                ` : ''}
            </div>
        `;

        if (this.isAutoplayEnabled && this.galleryItems.length > 1) {
            this.startAutoplay();
        }
    }

    renderQuickInfo() {
        const info = document.getElementById('shopInfo');
        if (!info) return;

        info.innerHTML = `
            <div class="shop-quick-info">
                <h2>Quick Information</h2>
                
                <div class="info-item">
                    <span class="info-icon">📞</span>
                    <div class="info-content">
                        <h4>Phone</h4>
                        <p><a href="tel:${this.shop.phone}">${this.shop.phone}</a></p>
                    </div>
                </div>

                <div class="info-item">
                    <span class="info-icon">📧</span>
                    <div class="info-content">
                        <h4>Email</h4>
                        <p><a href="mailto:${this.shop.email}">${this.shop.email}</a></p>
                    </div>
                </div>

                <div class="info-item">
                    <span class="info-icon">📍</span>
                    <div class="info-content">
                        <h4>Main Address</h4>
                        <p>${this.shop.address}</p>
                    </div>
                </div>

                <div class="info-item">
                    <span class="info-icon">⏰</span>
                    <div class="info-content">
                        <h4>Working Hours</h4>
                        <p>${this.shop.workingHours || 'Mon-Sat: 9AM - 6PM'}</p>
                    </div>
                </div>

                <div class="info-item">
                    <span class="info-icon">🏢</span>
                    <div class="info-content">
                        <h4>Established</h4>
                        <p>${this.shop.established || '2015'}</p>
                    </div>
                </div>

                <div class="shop-actions">
                    <a href="${Utils.createWhatsAppLink(this.shop.phone, `Hi, I'm interested in ${this.shop.name}`)}" 
                       class="btn btn-primary btn-whatsapp" 
                       target="_blank">
                        💬 WhatsApp
                    </a>
                    <a href="tel:${this.shop.phone}" class="btn btn-secondary">
                        📞 Call Now
                    </a>
                    <a href="mailto:${this.shop.email}" class="btn btn-outline">
                        📧 Email
                    </a>
                </div>
            </div>
        `;
    }

    renderTabs() {
        const tabs = document.getElementById('shopTabs');
        if (!tabs) return;

        const categories = this.shop.categories || [];
        const hasCategories = Array.isArray(categories) && categories.length > 0;

        tabs.innerHTML = `
            <div class="shop-tabs-container">
                <div class="shop-tabs">
                    <button class="shop-tab active" data-tab="about">About</button>
                    <button class="shop-tab" data-tab="reviews">Reviews</button>
                    <button class="shop-tab" data-tab="policies">Policies</button>
                </div>

                <div class="shop-tab-content active" id="aboutTab">
                    <h3>About ${this.shop.name}</h3>
                    <p>${this.shop.description}</p>
                    ${hasCategories ? `
                        <br>
                        <h4>Our Specialties:</h4>
                        <ul>
                            ${categories.map(cat => `<li>${typeof cat === 'object' ? cat.name : cat}</li>`).join('')}
                        </ul>
                    ` : ''}
                </div>

                <div class="shop-tab-content" id="reviewsTab">
                    <h3>Customer Reviews</h3>
                    <p>Reviews section coming soon...</p>
                </div>

                <div class="shop-tab-content" id="policiesTab">
                    <h3>Shop Policies</h3>
                    <h4>Return Policy:</h4>
                    <p>30-day return policy on all products.</p>
                    <br>
                    <h4>Shipping:</h4>
                    <p>We ship nationwide. Free shipping on orders above $50.</p>
                    <br>
                    <h4>Payment Methods:</h4>
                    <p>We accept Cash, Credit/Debit Cards, and Bank Transfers.</p>
                </div>
            </div>
        `;
    }

    renderBranches() {
        const branches = document.getElementById('branchesSection');
        if (!branches) return;

        const shopBranches = this.shop.branches || [];

        branches.innerHTML = `
            <div class="branches-section">
                <h2>Our Branches (${shopBranches.length})</h2>
                <p class="branches-subtitle">Visit any of our locations to explore our products</p>
                <div class="branches-grid">
                    ${shopBranches.map(branch => `
                        <div class="branch-card">
                            <div class="branch-header">
                                <h3>${branch.name}</h3>
                                ${branch.isMain ? '<span class="branch-badge">Main</span>' : ''}
                            </div>
                            
                            <div class="branch-manager">
                                <span class="manager-icon">👤</span>
                                <div>
                                    <strong>Branch Manager</strong>
                                    <p>${branch.manager}</p>
                                </div>
                            </div>

                            <div class="branch-info">
                                <div class="branch-info-item">
                                    <span>📍</span>
                                    <div>
                                        <strong>Address</strong>
                                        <p>${branch.address}</p>
                                    </div>
                                </div>
                                <div class="branch-info-item">
                                    <span>📞</span>
                                    <div>
                                        <strong>Phone</strong>
                                        <p><a href="tel:${branch.phone}">${branch.phone}</a></p>
                                    </div>
                                </div>
                                <div class="branch-info-item">
                                    <span>📧</span>
                                    <div>
                                        <strong>Email</strong>
                                        <p><a href="mailto:${branch.email}">${branch.email}</a></p>
                                    </div>
                                </div>
                                <div class="branch-info-item">
                                    <span>⏰</span>
                                    <div>
                                        <strong>Working Hours</strong>
                                        <p>${branch.workingHours}</p>
                                    </div>
                                </div>
                            </div>

                            <div class="branch-specialties">
                                <strong>Specialties:</strong>
                                <div class="specialties-tags">
                                    ${branch.specialties.map(spec => `
                                        <span class="specialty-tag">${spec}</span>
                                    `).join('')}
                                </div>
                            </div>

                            <div class="branch-actions">
                                <a href="branch-products?shopId=${this.shop.id}&branchId=${branch.id}" 
                                   class="btn btn-primary">
                                    🛒 View Products
                                </a>
                                <a href="${branch.mapLink}" 
                                   target="_blank" 
                                   class="btn btn-secondary">
                                    🗺️ Get Directions
                                </a>
                                <a href="${Utils.createWhatsAppLink(branch.phone, `Hi, I'm interested in visiting ${branch.name}`)}" 
                                   target="_blank" 
                                   class="btn btn-outline">
                                    💬 WhatsApp
                                </a>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderOwnerDetails() {
        const owner = document.getElementById('ownerDetails');
        if (!owner) return;

        // Use the actual owner data from the shop response
        const ownerData = {
            name: this.shop.ownerName || 'Shop Owner',
            title: 'Shop Owner',
            email: this.shop.email,
            phone: this.shop.phone
        };

        owner.innerHTML = `
            <div class="owner-card">
                <h2>Meet the Owner</h2>
                <div class="owner-content">
                    <div class="owner-avatar">${ownerData.name.charAt(0)}</div>
                    <div class="owner-info">
                        <h3>${ownerData.name}</h3>
                        <p class="owner-title">${ownerData.title}</p>
                        <div class="owner-details">
                            <div class="owner-detail-item">
                                <span>📧</span>
                                <a href="mailto:${ownerData.email}">${ownerData.email}</a>
                            </div>
                            <div class="owner-detail-item">
                                <span>📞</span>
                                <a href="tel:${ownerData.phone}">${ownerData.phone}</a>
                            </div>
                        </div>
                        <div class="owner-actions">
                            <a href="${Utils.createWhatsAppLink(ownerData.phone, `Hi ${ownerData.name}, I would like to schedule a meeting`)}" 
                               target="_blank" 
                               class="btn btn-primary btn-whatsapp-meeting">
                                💬 Schedule Meeting via WhatsApp
                            </a>
                            <a href="mailto:${ownerData.email}" class="btn btn-outline">
                                📧 Email Owner
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderPopularProducts() {
        const products = document.getElementById('popularProducts');
        if (!products) return;

        products.innerHTML = `
            <div class="popular-products-section">
                <h2>Popular Products</h2>
                <div class="popular-products-grid" id="popularProductsGrid"></div>
            </div>
        `;

        const grid = document.getElementById('popularProductsGrid');
        if (!grid) return;

        if (this.popularProducts.length === 0) {
            grid.innerHTML = '<p>No products available at the moment.</p>';
            return;
        }

        grid.innerHTML = '';
        this.popularProducts.slice(0, 8).forEach(product => {
            const productCard = new ProductCard(product);
            grid.appendChild(productCard.render());
        });
    }

    attachEventListeners() {
        // Gallery navigation
        const prevBtn = document.getElementById('prevGalleryBtn');
        const nextBtn = document.getElementById('nextGalleryBtn');

        prevBtn?.addEventListener('click', () => this.prevGalleryItem());
        nextBtn?.addEventListener('click', () => this.nextGalleryItem());

        // Gallery thumbnails
        const thumbnails = document.querySelectorAll('.gallery-thumbnail');
        thumbnails.forEach(thumb => {
            thumb.addEventListener('click', () => {
                const index = parseInt(thumb.dataset.index);
                this.goToGalleryItem(index);
            });
        });

        // Autoplay toggle
        const autoplayToggle = document.getElementById('autoplayToggle');
        autoplayToggle?.addEventListener('change', (e) => {
            this.isAutoplayEnabled = e.target.checked;
            if (this.isAutoplayEnabled) {
                this.startAutoplay();
            } else {
                this.stopAutoplay();
            }
        });

        // Tab switching
        const tabBtns = document.querySelectorAll('.shop-tab');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                this.switchTab(tabName);
            });
        });
    }

    goToGalleryItem(index) {
        this.currentGalleryIndex = index;
        this.renderGallery();
        this.resetAutoplay();
    }

    prevGalleryItem() {
        this.currentGalleryIndex = (this.currentGalleryIndex - 1 + this.galleryItems.length) % this.galleryItems.length;
        this.renderGallery();
        this.resetAutoplay();
    }

    nextGalleryItem() {
        this.currentGalleryIndex = (this.currentGalleryIndex + 1) % this.galleryItems.length;
        this.renderGallery();
        this.resetAutoplay();
    }

    startAutoplay() {
        this.stopAutoplay();
        this.autoplayInterval = setInterval(() => {
            this.nextGalleryItem();
        }, 5000);
    }

    stopAutoplay() {
        if (this.autoplayInterval) {
            clearInterval(this.autoplayInterval);
            this.autoplayInterval = null;
        }
    }

    resetAutoplay() {
        if (this.isAutoplayEnabled) {
            this.startAutoplay();
        }
    }

    switchTab(tabName) {
        // Remove active class from all tabs and contents
        document.querySelectorAll('.shop-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.shop-tab-content').forEach(content => content.classList.remove('active'));

        // Add active class to selected tab and content
        document.querySelector(`[data-tab="${tabName}"]`)?.classList.add('active');
        document.getElementById(`${tabName}Tab`)?.classList.add('active');
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        let stars = '';
        for (let i = 0; i < fullStars; i++) stars += '⭐';
        if (hasHalfStar) stars += '✨';
        for (let i = 0; i < emptyStars; i++) stars += '☆';

        return stars;
    }

    destroy() {
        this.stopAutoplay();
        super.destroy();
    }
}

// Initialize shop detail page
new ShopDetailPage();
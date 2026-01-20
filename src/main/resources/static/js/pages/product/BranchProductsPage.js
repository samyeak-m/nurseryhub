import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ProductCard } from '../../components/ProductCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class BranchProductsPage extends BaseComponent {
    constructor() {
        super();
        this.shopId = null;
        this.branchId = null;
        this.shop = null;
        this.branch = null;
        this.products = [];
        this.filteredProducts = [];
        this.categories = [];
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.sortBy = 'name';
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.init();
    }

    async init() {
        // Initialize theme
        State.initTheme();

        // Initialize components
        new Navbar();
        new Footer();

        // Get URL parameters
        const params = Utils.getUrlParams();
        this.shopId = params.shopId;
        this.branchId = params.branchId;

        if (!this.shopId || !this.branchId) {
            Utils.showToast('Invalid branch or shop', 'error');
            window.location.href = 'shop.html';
            return;
        }

        // Initialize components


        // Load data
        await this.loadData();

        // Render page
        this.renderPage();
    }

    async loadData() {
        try {
            this.showLoading();

            // Load shop and products
            const [shop, products] = await Promise.all([
                API.getShopById(this.shopId),
                API.getProducts({ shopId: this.shopId })
            ]);

            this.shop = shop;

            // Find the specific branch
            this.branch = shop.branches.find(b => b.id === parseInt(this.branchId));

            if (!this.branch) {
                throw new Error('Branch not found');
            }

            // Filter products by branch specialties (in real app, products would have branchId)
            // For now, we'll show all shop products

            // Fetch categories to map categoryId to names
            const categories = await API.getCategories();

            // Process products to ensure proper data structure
            this.products = (products || []).map(product => {
                // Consolidate all image sources into images array
                let imageArray = [];

                // Add images from images array if it exists
                if (product.images && Array.isArray(product.images)) {
                    imageArray = [...product.images];
                }

                // Add image1 if it exists and not already in array
                if (product.image1 && typeof product.image1 === 'string' && !imageArray.includes(product.image1)) {
                    imageArray.push(product.image1);
                }

                // Add image if it exists and not already in array
                if (product.image && typeof product.image === 'string' && !imageArray.includes(product.image)) {
                    imageArray.push(product.image);
                }

                // Set final images array (use placeholder only if no images found)
                product.images = imageArray.length > 0 ? imageArray : ['data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23999%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3ENo Image%3C/text%3E%3C/svg%3E'];

                // Get category name from categoryId
                if (product.categoryId && !product.category) {
                    const category = categories.find(c => c.id === product.categoryId);
                    product.category = category ? category.name : 'Uncategorized';
                } else if (!product.category) {
                    product.category = 'Uncategorized';
                }

                // Map stockQuantity to stock for consistency
                if (product.stockQuantity !== undefined) {
                    product.stock = product.stockQuantity;
                }

                // Set inStock based on stockQuantity
                if (product.stock !== undefined) {
                    product.inStock = product.stock > 0;
                }

                return product;
            });

            this.filteredProducts = [...this.products];

            // Extract unique categories
            const categoriesSet = new Set(this.products.map(p => p.category));
            this.categories = ['All', ...Array.from(categoriesSet)];

            this.hideLoading();
        } catch (error) {
            console.error('Error loading data:', error);
            Utils.showToast('Error loading branch products', 'error');
            this.hideLoading();
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderBranchHeader();
        this.renderSidebar();
        this.renderProductsHeader();
        this.renderProducts();
        this.renderPagination();
        this.attachEventListeners();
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
                        <a href="/shop">Shops</a>
                        <span>/</span>
                        <a href="/shop-detail?id=${this.shopId}">${this.shop.name}</a>
                        <span>/</span>
                        <span>${this.branch.name}</span>
                    </nav>
                </div>
            </section>
        `;
    }

    renderBranchHeader() {
        const header = document.getElementById('branchHeader');
        if (!header) return;

        header.innerHTML = `
            <div class="branch-detail-header">
                <div class="branch-detail-content">
                    <div class="branch-detail-badge">
                        ${this.branch.isMain ? '🏛️ Main Branch' : '🏢 Branch Location'}
                    </div>
                    <h1>${this.branch.name}</h1>
                    <p class="branch-detail-subtitle">${this.shop.name}</p>
                    
                    <div class="branch-detail-info">
                        <div class="info-item">
                            <span class="icon">📍</span>
                            <span>${this.branch.address}</span>
                        </div>
                        <div class="info-item">
                            <span class="icon">📞</span>
                            <a href="tel:${this.branch.phone}">${this.branch.phone}</a>
                        </div>
                        <div class="info-item">
                            <span class="icon">⏰</span>
                            <span>${this.branch.workingHours}</span>
                        </div>
                        <div class="info-item">
                            <span class="icon">👤</span>
                            <span>Manager: ${this.branch.manager}</span>
                        </div>
                    </div>

                    <div class="branch-specialties-header">
                        <strong>Branch Specialties:</strong>
                        <div class="specialties-list">
                            ${this.branch.specialties.map(spec => `
                                <span class="specialty-badge">${spec}</span>
                            `).join('')}
                        </div>
                    </div>

                    <div class="branch-actions-header">
                        <a href="${this.branch.mapLink}" target="_blank" class="btn btn-secondary">
                            🗺️ Get Directions
                        </a>
                        <a href="${Utils.createWhatsAppLink(this.branch.phone, `Hi, I'm interested in products at ${this.branch.name}`)}" 
                           target="_blank" 
                           class="btn btn-primary">
                            💬 Contact Branch
                        </a>
                    </div>
                </div>
            </div>
        `;
    }

    renderSidebar() {
        const sidebar = document.getElementById('shopSidebar');
        if (!sidebar) return;

        sidebar.innerHTML = `
            <div class="filters-card">
                <div class="filters-header">
                    <h3>🔍 Filters</h3>
                    <button class="btn-text" id="clearFilters">Clear All</button>
                </div>

                <!-- Search -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">🔎</span>
                        Search Products
                    </label>
                    <input 
                        type="text" 
                        id="productSearch" 
                        class="filter-search"
                        placeholder="Search products..."
                        value="${this.searchQuery}"
                    >
                </div>

                <!-- Categories -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">📦</span>
                        Categories
                    </label>
                    <select id="categoryFilter" class="filter-select">
                        ${this.categories.map(cat => `
                            <option value="${cat.toLowerCase()}" ${this.selectedCategory === cat.toLowerCase() ? 'selected' : ''}>
                                ${cat}
                            </option>
                        `).join('')}
                    </select>
                </div>

                <!-- Sort By -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">🔄</span>
                        Sort By
                    </label>
                    <select id="sortFilter" class="filter-select">
                        <option value="name">Name (A-Z)</option>
                        <option value="name-desc">Name (Z-A)</option>
                        <option value="price-asc">Price (Low to High)</option>
                        <option value="price-desc">Price (High to Low)</option>
                        <option value="rating">Highest Rated</option>
                    </select>
                </div>

                <!-- Back to Shop -->
                <div class="filter-group">
                    <a href="shop-detail?id=${this.shopId}" class="btn btn-outline" style="width: 100%; text-align: center;">
                        ← Back to Shop
                    </a>
                </div>
            </div>
        `;
    }

    renderProductsHeader() {
        const header = document.getElementById('productsHeader');
        if (!header) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = Math.min(startIndex + this.itemsPerPage, this.filteredProducts.length);

        header.innerHTML = `
            <div class="shop-header-content">
                <div>
                    <h2>Available Products</h2>
                    <p>Showing ${startIndex + 1}-${endIndex} of ${this.filteredProducts.length} products</p>
                </div>
            </div>
        `;
    }

    renderProducts() {
        const grid = document.getElementById('productsGrid');
        if (!grid) return;

        if (this.filteredProducts.length === 0) {
            grid.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">📦</div>
                    <h3>No products found</h3>
                    <p>Try adjusting your filters or search query</p>
                </div>
            `;
            return;
        }

        // Paginate products
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedProducts = this.filteredProducts.slice(startIndex, endIndex);

        grid.innerHTML = '';
        paginatedProducts.forEach(product => {
            const productCard = new ProductCard(product);
            grid.appendChild(productCard.render());
        });
    }

    renderPagination() {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);

        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '<div class="pagination-container">';

        // Previous button
        paginationHTML += `
            <button class="pagination-btn ${this.currentPage === 1 ? 'disabled' : ''}" 
                    data-page="${this.currentPage - 1}" 
                    ${this.currentPage === 1 ? 'disabled' : ''}>
                ‹ Previous
            </button>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
                paginationHTML += `
                    <button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" 
                            data-page="${i}">
                        ${i}
                    </button>
                `;
            } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
                paginationHTML += '<span class="pagination-ellipsis">...</span>';
            }
        }

        // Next button
        paginationHTML += `
            <button class="pagination-btn ${this.currentPage === totalPages ? 'disabled' : ''}" 
                    data-page="${this.currentPage + 1}"
                    ${this.currentPage === totalPages ? 'disabled' : ''}>
                Next ›
            </button>
        `;

        paginationHTML += '</div>';
        pagination.innerHTML = paginationHTML;

        // Attach pagination event listeners
        pagination.querySelectorAll('.pagination-btn:not(.disabled)').forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentPage = parseInt(btn.dataset.page);
                this.renderProducts();
                this.renderPagination();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    }

    attachEventListeners() {
        // Search
        const searchInput = document.getElementById('productSearch');
        const debouncedSearch = Utils.debounce(() => {
            this.searchQuery = searchInput.value.trim();
            this.currentPage = 1;
            this.applyFilters();
        }, 300);
        searchInput?.addEventListener('input', debouncedSearch);

        // Category filter
        const categoryFilter = document.getElementById('categoryFilter');
        categoryFilter?.addEventListener('change', (e) => {
            this.selectedCategory = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        // Sort filter
        const sortFilter = document.getElementById('sortFilter');
        sortFilter?.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.applyFilters();
        });

        // Clear filters
        const clearBtn = document.getElementById('clearFilters');
        clearBtn?.addEventListener('click', () => this.clearFilters());
    }

    applyFilters() {
        let filtered = [...this.products];

        // Apply search
        if (this.searchQuery) {
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                product.description.toLowerCase().includes(this.searchQuery.toLowerCase())
            );
        }

        // Apply category
        if (this.selectedCategory && this.selectedCategory !== 'all') {
            filtered = filtered.filter(product =>
                product.category.toLowerCase() === this.selectedCategory.toLowerCase()
            );
        }

        // Sort
        filtered = this.sortProducts(filtered, this.sortBy);

        this.filteredProducts = filtered;
        this.currentPage = 1;
        this.renderProductsHeader();
        this.renderProducts();
        this.renderPagination();
    }

    sortProducts(products, sortBy) {
        const sorted = [...products];
        switch (sortBy) {
            case 'name':
                return sorted.sort((a, b) => a.name.localeCompare(b.name));
            case 'name-desc':
                return sorted.sort((a, b) => b.name.localeCompare(a.name));
            case 'price-asc':
                return sorted.sort((a, b) => a.price - b.price);
            case 'price-desc':
                return sorted.sort((a, b) => b.price - a.price);
            case 'rating':
                return sorted.sort((a, b) => b.rating - a.rating);
            default:
                return sorted;
        }
    }

    clearFilters() {
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.sortBy = 'name';
        document.getElementById('productSearch').value = '';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('sortFilter').value = 'name';
        this.applyFilters();
    }

    showLoading() {
        const grid = document.getElementById('productsGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="loading-container" style="grid-column: 1/-1;">
                    <div class="loading-spinner"></div>
                    <p>Loading products...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Loading will be replaced by actual content
    }
}

// Initialize branch products page
new BranchProductsPage();
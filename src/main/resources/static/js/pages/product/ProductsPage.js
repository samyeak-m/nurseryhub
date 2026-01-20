import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ProductCard } from '../../components/ProductCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class ProductsPage extends BaseComponent {
    constructor() {
        super();
        this.products = [];
        this.filteredProducts = [];
        this.categories = ['All'];
        this.shops = [];
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.selectedShop = 'all';
        this.sortBy = 'name';
        this.priceRange = { min: 0, max: 1000 };
        this.currentPriceRange = { min: 0, max: 1000 };
        this.filters = {
            inStock: false,
            onSale: false,
            featured: false,
            organic: false
        };
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.viewMode = 'grid'; // grid or list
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
        this.searchQuery = params.search || '';
        this.selectedCategory = params.category || 'all';
        this.selectedShop = params.shop || 'all';

        // Load data
        await this.loadProducts();

        // Render page
        this.renderPage();
    }

    async loadProducts() {
        try {
            // Fetch products
            const products = await API.getProducts({
                search: this.searchQuery,
                category: this.selectedCategory !== 'all' ? this.selectedCategory : undefined,
                shop: this.selectedShop !== 'all' ? this.selectedShop : undefined
            });

            // Fetch categories first for mapping
            const categories = await API.getCategories();
            this.categories = ['All', ...(categories?.map(cat => cat.name) || [])];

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

            //Fetch shops
            const shops = await API.getShops();
            this.shops = shops || [];

            // Render page after all data is loaded
            this.renderPage();
        } catch (error) {
            console.error('Error loading products or categories:', error);
            Utils.showToast('Error loading products or categories', 'error');
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderSidebar();
        this.renderHeader();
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
                        <span>Products</span>
                        ${this.selectedCategory !== 'all' ? `
                            <span>/</span>
                            <span>${this.selectedCategory}</span>
                        ` : ''}
                        ${this.searchQuery ? `
                            <span>/</span>
                            <span>Search: "${this.searchQuery}"</span>
                        ` : ''}
                    </nav>
                </div>
            </section>
        `;
    }

    renderSidebar() {
        const sidebar = document.getElementById('productsSidebar');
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

                <!-- Shops -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">🏪</span>
                        Shops
                    </label>
                    <select id="shopFilter" class="filter-select">
                        <option value="all">All Shops</option>
                        ${this.shops.map(shop => `
                            <option value="${shop.id}" ${this.selectedShop == shop.id ? 'selected' : ''}>
                                ${shop.name}
                            </option>
                        `).join('')}
                    </select>
                </div>

                <!-- Price Range -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">💰</span>
                        Price Range
                    </label>
                    <div class="price-range">
                        <div class="price-inputs">
                            <input 
                                type="number" 
                                id="minPrice" 
                                min="${this.priceRange.min}" 
                                max="${this.priceRange.max}"
                                value="${this.currentPriceRange.min}"
                                placeholder="Min"
                            >
                            <span>-</span>
                            <input 
                                type="number" 
                                id="maxPrice" 
                                min="${this.priceRange.min}" 
                                max="${this.priceRange.max}"
                                value="${this.currentPriceRange.max}"
                                placeholder="Max"
                            >
                        </div>
                        <div class="price-slider">
                            <input 
                                type="range" 
                                id="priceSlider" 
                                min="${this.priceRange.min}" 
                                max="${this.priceRange.max}" 
                                value="${this.currentPriceRange.max}"
                                step="10"
                            >
                        </div>
                    </div>
                </div>

                <!-- Product Status -->
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">✓</span>
                        Availability
                    </label>
                    <label class="checkbox-container">
                        <input type="checkbox" id="inStockFilter" ${this.filters.inStock ? 'checked' : ''}>
                        In Stock Only
                    </label>
                    <label class="checkbox-container">
                        <input type="checkbox" id="onSaleFilter" ${this.filters.onSale ? 'checked' : ''}>
                        On Sale
                    </label>
                    <label class="checkbox-container">
                        <input type="checkbox" id="featuredFilter" ${this.filters.featured ? 'checked' : ''}>
                        Featured Products
                    </label>
                    <label class="checkbox-container">
                        <input type="checkbox" id="organicFilter" ${this.filters.organic ? 'checked' : ''}>
                        Organic Only
                    </label>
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
                        <option value="popular">Most Popular</option>
                        <option value="newest">Newest First</option>
                    </select>
                </div>
            </div>
        `;
    }

    renderHeader() {
        const header = document.getElementById('productsHeader');
        if (!header) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = Math.min(startIndex + this.itemsPerPage, this.filteredProducts.length);

        header.innerHTML = `
            <div class="shop-header-content">
                <div>
                    <h1>🛍️ All Products</h1>
                    <p>Showing ${startIndex + 1}-${endIndex} of ${this.filteredProducts.length} products</p>
                </div>
                <div class="shop-header-controls">
                    <div class="view-toggle">
                        <button class="${this.viewMode === 'grid' ? 'active' : ''}" data-view="grid" title="Grid View">
                            ⊞
                        </button>
                        <button class="${this.viewMode === 'list' ? 'active' : ''}" data-view="list" title="List View">
                            ☰
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderProducts() {
        const grid = document.getElementById('productsGrid');
        if (!grid) return;

        // Update grid class based on view mode
        grid.className = this.viewMode === 'list' ? 'products-list' : 'products-grid';

        if (this.filteredProducts.length === 0) {
            grid.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">📦</div>
                    <h3>No products found</h3>
                    <p>Try adjusting your filters or search query</p>
                    <button class="btn btn-primary" id="clearFiltersBtn">Clear Filters</button>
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

        // Shop filter
        const shopFilter = document.getElementById('shopFilter');
        shopFilter?.addEventListener('change', (e) => {
            this.selectedShop = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        // Price range
        const minPrice = document.getElementById('minPrice');
        const maxPrice = document.getElementById('maxPrice');
        const priceSlider = document.getElementById('priceSlider');

        minPrice?.addEventListener('change', (e) => {
            this.currentPriceRange.min = parseInt(e.target.value);
            this.currentPage = 1;
            this.applyFilters();
        });

        maxPrice?.addEventListener('change', (e) => {
            this.currentPriceRange.max = parseInt(e.target.value);
            priceSlider.value = e.target.value;
            this.currentPage = 1;
            this.applyFilters();
        });

        priceSlider?.addEventListener('input', (e) => {
            maxPrice.value = e.target.value;
            this.currentPriceRange.max = parseInt(e.target.value);
        });

        priceSlider?.addEventListener('change', () => {
            this.currentPage = 1;
            this.applyFilters();
        });

        // Checkboxes
        const inStockFilter = document.getElementById('inStockFilter');
        const onSaleFilter = document.getElementById('onSaleFilter');
        const featuredFilter = document.getElementById('featuredFilter');
        const organicFilter = document.getElementById('organicFilter');

        inStockFilter?.addEventListener('change', (e) => {
            this.filters.inStock = e.target.checked;
            this.currentPage = 1;
            this.applyFilters();
        });

        onSaleFilter?.addEventListener('change', (e) => {
            this.filters.onSale = e.target.checked;
            this.currentPage = 1;
            this.applyFilters();
        });

        featuredFilter?.addEventListener('change', (e) => {
            this.filters.featured = e.target.checked;
            this.currentPage = 1;
            this.applyFilters();
        });

        organicFilter?.addEventListener('change', (e) => {
            this.filters.organic = e.target.checked;
            this.currentPage = 1;
            this.applyFilters();
        });

        // Sort filter
        const sortFilter = document.getElementById('sortFilter');
        sortFilter?.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.applyFilters();
        });

        // View mode toggle
        const viewButtons = document.querySelectorAll('.view-toggle button');
        viewButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.viewMode = btn.dataset.view;
                viewButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderProducts();
            });
        });

        // Clear filters
        const clearBtn = document.getElementById('clearFilters');
        clearBtn?.addEventListener('click', () => this.clearFilters());

        // Clear filters from no results
        const clearFiltersBtn = document.getElementById('clearFiltersBtn');
        clearFiltersBtn?.addEventListener('click', () => this.clearFilters());
    }

    applyFilters() {
        let filtered = [...this.products];

        // Apply search
        if (this.searchQuery) {
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                product.description.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                product.category.toLowerCase().includes(this.searchQuery.toLowerCase())
            );
        }

        // Apply category
        if (this.selectedCategory && this.selectedCategory !== 'all') {
            filtered = filtered.filter(product =>
                product.category.toLowerCase() === this.selectedCategory.toLowerCase()
            );
        }

        // Apply shop
        if (this.selectedShop && this.selectedShop !== 'all') {
            filtered = filtered.filter(product =>
                product.shopId == this.selectedShop
            );
        }

        // Apply price range
        filtered = filtered.filter(product =>
            product.price >= this.currentPriceRange.min &&
            product.price <= this.currentPriceRange.max
        );

        // Apply in stock filter
        if (this.filters.inStock) {
            filtered = filtered.filter(product => product.inStock);
        }

        // Apply on sale filter
        if (this.filters.onSale) {
            filtered = filtered.filter(product => product.discount && product.discount > 0);
        }

        // Apply featured filter
        if (this.filters.featured) {
            filtered = filtered.filter(product => product.featured);
        }

        // Apply organic filter
        if (this.filters.organic) {
            filtered = filtered.filter(product =>
                product.tags && product.tags.includes('organic')
            );
        }

        // Sort
        filtered = this.sortProducts(filtered, this.sortBy);

        this.filteredProducts = filtered;
        this.currentPage = 1;
        this.renderHeader();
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
            case 'popular':
                return sorted.sort((a, b) => (b.sold || 0) - (a.sold || 0));
            case 'newest':
                return sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            default:
                return sorted;
        }
    }

    clearFilters() {
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.selectedShop = 'all';
        this.sortBy = 'name';
        this.currentPriceRange = { ...this.priceRange };
        this.filters = {
            inStock: false,
            onSale: false,
            featured: false,
            organic: false
        };

        // Reset form inputs
        document.getElementById('productSearch').value = '';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('shopFilter').value = 'all';
        document.getElementById('sortFilter').value = 'name';
        document.getElementById('minPrice').value = this.priceRange.min;
        document.getElementById('maxPrice').value = this.priceRange.max;
        document.getElementById('priceSlider').value = this.priceRange.max;
        document.getElementById('inStockFilter').checked = false;
        document.getElementById('onSaleFilter').checked = false;
        document.getElementById('featuredFilter').checked = false;
        document.getElementById('organicFilter').checked = false;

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

// Initialize products page
new ProductsPage();
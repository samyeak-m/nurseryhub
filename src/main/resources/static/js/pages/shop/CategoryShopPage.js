import { BaseComponent } from '../../core/BaseComponent.js';

import { ProductCard } from '../../components/ProductCard.js';
import API from '../../core/API.js';
import { Utils } from '../../core/Utils.js';

class CategoryShopPage extends BaseComponent {
    constructor() {
        super();
        this.shopId = null;
        this.categoryId = null;
        this.shop = null;
        this.categories = [];
        this.products = [];
        this.filteredProducts = [];
        this.searchQuery = '';
        this.sortBy = 'name';
        this.priceRange = { min: 0, max: 10000 };
        this.selectedFilters = {
            inStock: false,
            onSale: false
        };
        this.init();
    }

    async init() {
        // Get parameters from URL
        const params = Utils.getUrlParams();
        this.shopId = params.shopId;
        this.categoryId = params.categoryId;

        if (!this.shopId) {
            window.location.href = 'shop.html';
            return;
        }

        // Initialize components


        // Load data
        await this.loadShopData();
    }

    async loadShopData() {
        try {
            this.showLoading();

            // Load shop details
            this.shop = await API.getShopById(this.shopId);
            this.categories = this.shop.categories;

            // Load products
            await this.loadProducts();

            this.renderPage();
            this.hideLoading();
        } catch (error) {
            console.error('Error loading shop data:', error);
            Utils.showToast('Error loading shop data', 'error');
        }
    }

    async loadProducts() {
        try {
            if (this.categoryId) {
                this.products = await API.getProductsByCategory(this.categoryId, this.shopId);
            } else {
                this.products = await API.getProducts({ shopId: this.shopId });
            }

            this.filteredProducts = [...this.products];
            this.updatePriceRange();
        } catch (error) {
            console.error('Error loading products:', error);
            this.products = [];
            this.filteredProducts = [];
        }
    }

    updatePriceRange() {
        if (this.products.length > 0) {
            const prices = this.products.map(p => p.price);
            this.priceRange.min = Math.floor(Math.min(...prices));
            this.priceRange.max = Math.ceil(Math.max(...prices));
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderShopHeader();
        this.renderCategoryMenu();
        this.renderFilters();
        this.renderProducts();
        this.attachEventListeners();
    }

    renderBreadcrumb() {
        const breadcrumb = document.getElementById('breadcrumb');
        if (!breadcrumb) return;

        const currentCategory = this.categories.find(c => c.id == this.categoryId);

        breadcrumb.innerHTML = `
            <div class="container">
                <nav class="breadcrumb">
                    <a href="/">Home</a>
                    <span>/</span>
                    <a href="/shop">Shops</a>
                    <span>/</span>
                    <a href="/shop-detail?id=${this.shopId}">${this.shop.name}</a>
                    ${currentCategory ? `
                        <span>/</span>
                        <span>${currentCategory.name}</span>
                    ` : ''}
                </nav>
            </div>
        `;
    }

    renderShopHeader() {
        const header = document.getElementById('shopHeader');
        if (!header) return;

        header.innerHTML = `
            <div class="shop-header-simple">
                <img src="${this.shop.image}" alt="${this.shop.name}" class="shop-logo">
                <div class="shop-info">
                    <h1>${this.shop.name}</h1>
                    <div class="shop-rating">
                        ${this.renderStars(this.shop.rating)}
                        <span>${this.shop.rating}</span>
                    </div>
                </div>
                <a href="shop.html?id=${this.shopId}" class="btn-outline">View Full Shop</a>
            </div>
        `;
    }

    renderCategoryMenu() {
        const menu = document.getElementById('categoryMenu');
        if (!menu) return;

        menu.innerHTML = `
            <div class="category-sidebar">
                <h3>Categories</h3>
                <ul class="category-list">
                    <li>
                        <a href="category-shop.html?shopId=${this.shopId}" 
                           class="category-link ${!this.categoryId ? 'active' : ''}">
                            All Products
                            <span class="product-count">${this.products.length}</span>
                        </a>
                    </li>
                    ${this.categories.map(category => `
                        <li>
                            <a href="category-shop.html?shopId=${this.shopId}&categoryId=${category.id}" 
                               class="category-link ${category.id == this.categoryId ? 'active' : ''}">
                                ${category.name}
                                <span class="product-count">${category.productCount}</span>
                            </a>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    renderFilters() {
        const filters = document.getElementById('filters');
        if (!filters) return;

        filters.innerHTML = `
            <div class="filters-container">
                <div class="filters-header">
                    <h3>Filters</h3>
                    <button class="btn-text" id="clearFiltersBtn">Clear All</button>
                </div>

                <!-- Search -->
                <div class="filter-group">
                    <input 
                        type="text" 
                        id="productSearch" 
                        class="filter-search"
                        placeholder="Search products..."
                        value="${this.searchQuery}"
                    >
                </div>

                <!-- Sort -->
                <div class="filter-group">
                    <label>Sort By</label>
                    <select id="sortSelect" class="filter-select">
                        <option value="name" ${this.sortBy === 'name' ? 'selected' : ''}>Name (A-Z)</option>
                        <option value="name-desc" ${this.sortBy === 'name-desc' ? 'selected' : ''}>Name (Z-A)</option>
                        <option value="price-asc" ${this.sortBy === 'price-asc' ? 'selected' : ''}>Price (Low to High)</option>
                        <option value="price-desc" ${this.sortBy === 'price-desc' ? 'selected' : ''}>Price (High to Low)</option>
                        <option value="rating" ${this.sortBy === 'rating' ? 'selected' : ''}>Highest Rated</option>
                        <option value="popular" ${this.sortBy === 'popular' ? 'selected' : ''}>Most Popular</option>
                    </select>
                </div>

                <!-- Price Range -->
                <div class="filter-group">
                    <label>Price Range</label>
                    <div class="price-range">
                        <input 
                            type="range" 
                            id="priceMin" 
                            min="${this.priceRange.min}" 
                            max="${this.priceRange.max}" 
                            value="${this.priceRange.min}"
                            class="range-input"
                        >
                        <input 
                            type="range" 
                            id="priceMax" 
                            min="${this.priceRange.min}" 
                            max="${this.priceRange.max}" 
                            value="${this.priceRange.max}"
                            class="range-input"
                        >
                        <div class="price-values">
                            <span id="priceMinValue">${Utils.formatCurrency(this.priceRange.min)}</span>
                            <span id="priceMaxValue">${Utils.formatCurrency(this.priceRange.max)}</span>
                        </div>
                    </div>
                </div>

                <!-- Availability -->
                <div class="filter-group">
                    <label>
                        <input 
                            type="checkbox" 
                            id="inStockFilter" 
                            ${this.selectedFilters.inStock ? 'checked' : ''}
                        >
                        In Stock Only
                    </label>
                </div>

                <!-- On Sale -->
                <div class="filter-group">
                    <label>
                        <input 
                            type="checkbox" 
                            id="onSaleFilter" 
                            ${this.selectedFilters.onSale ? 'checked' : ''}
                        >
                        On Sale
                    </label>
                </div>
            </div>
        `;
    }

    renderProducts() {
        const container = document.getElementById('productsContainer');
        const resultsCount = document.getElementById('resultsCount');

        if (!container) return;

        if (resultsCount) {
            resultsCount.textContent = `Showing ${this.filteredProducts.length} products`;
        }

        if (this.filteredProducts.length === 0) {
            container.innerHTML = `
                <div class="no-results">
                    <h3>No products found</h3>
                    <p>Try adjusting your filters or search terms</p>
                    <button class="btn btn-primary" id="clearFiltersBtn2">Clear Filters</button>
                </div>
            `;
            return;
        }

        container.innerHTML = '';
        this.filteredProducts.forEach(product => {
            const productCard = new ProductCard(product);
            container.appendChild(productCard.render());
        });
    }

    attachEventListeners() {
        // Search
        const searchInput = document.getElementById('productSearch');
        const debouncedSearch = Utils.debounce(() => {
            this.searchQuery = searchInput.value.trim();
            this.applyFilters();
        }, 300);

        searchInput?.addEventListener('input', debouncedSearch);

        // Sort
        const sortSelect = document.getElementById('sortSelect');
        sortSelect?.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.applyFilters();
        });

        // Price range
        const priceMin = document.getElementById('priceMin');
        const priceMax = document.getElementById('priceMax');
        const priceMinValue = document.getElementById('priceMinValue');
        const priceMaxValue = document.getElementById('priceMaxValue');

        priceMin?.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            if (value <= parseInt(priceMax.value)) {
                priceMinValue.textContent = Utils.formatCurrency(value);
            }
        });

        priceMax?.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            if (value >= parseInt(priceMin.value)) {
                priceMaxValue.textContent = Utils.formatCurrency(value);
            }
        });

        priceMin?.addEventListener('change', () => this.applyFilters());
        priceMax?.addEventListener('change', () => this.applyFilters());

        // Checkboxes
        const inStockFilter = document.getElementById('inStockFilter');
        const onSaleFilter = document.getElementById('onSaleFilter');

        inStockFilter?.addEventListener('change', (e) => {
            this.selectedFilters.inStock = e.target.checked;
            this.applyFilters();
        });

        onSaleFilter?.addEventListener('change', (e) => {
            this.selectedFilters.onSale = e.target.checked;
            this.applyFilters();
        });

        // Clear filters
        const clearBtn = document.getElementById('clearFiltersBtn');
        const clearBtn2 = document.getElementById('clearFiltersBtn2');

        clearBtn?.addEventListener('click', () => this.clearFilters());
        clearBtn2?.addEventListener('click', () => this.clearFilters());
    }

    applyFilters() {
        let filtered = [...this.products];

        // Search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(p =>
                p.name.toLowerCase().includes(query) ||
                p.description.toLowerCase().includes(query)
            );
        }

        // Price filter
        const priceMin = parseInt(document.getElementById('priceMin')?.value || this.priceRange.min);
        const priceMax = parseInt(document.getElementById('priceMax')?.value || this.priceRange.max);
        filtered = filtered.filter(p => p.price >= priceMin && p.price <= priceMax);

        // In stock filter
        if (this.selectedFilters.inStock) {
            filtered = filtered.filter(p => p.inStock);
        }

        // On sale filter
        if (this.selectedFilters.onSale) {
            filtered = filtered.filter(p => p.discount > 0);
        }

        // Sort
        filtered = this.sortProducts(filtered, this.sortBy);

        this.filteredProducts = filtered;
        this.renderProducts();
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
                return sorted.sort((a, b) => b.reviews - a.reviews);
            default:
                return sorted;
        }
    }

    clearFilters() {
        this.searchQuery = '';
        this.sortBy = 'name';
        this.selectedFilters = { inStock: false, onSale: false };

        document.getElementById('productSearch').value = '';
        document.getElementById('sortSelect').value = 'name';
        document.getElementById('priceMin').value = this.priceRange.min;
        document.getElementById('priceMax').value = this.priceRange.max;
        document.getElementById('inStockFilter').checked = false;
        document.getElementById('onSaleFilter').checked = false;
        document.getElementById('priceMinValue').textContent = Utils.formatCurrency(this.priceRange.min);
        document.getElementById('priceMaxValue').textContent = Utils.formatCurrency(this.priceRange.max);

        this.applyFilters();
    }

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        let stars = '';
        for (let i = 0; i < fullStars; i++) stars += '⭐';
        return `<span class="stars">${stars}</span>`;
    }

    showLoading() {
        const main = document.querySelector('main');
        if (main) {
            main.innerHTML = `
                <div class="loading-container">
                    <div class="loading-spinner"></div>
                    <p>Loading products...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Content will replace loading
    }
}

// Initialize category shop page
new CategoryShopPage();
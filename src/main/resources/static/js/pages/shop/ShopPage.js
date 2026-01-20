import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { ShopCard } from '../../components/ShopCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class ShopPage extends BaseComponent {
    constructor() {
        super();
        this.shops = [];
        this.filteredShops = [];
        this.categories = ['All']; // Start with 'All'
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.sortBy = 'name';
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.showNearby = false;
        this.userLocation = null;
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
        this.showNearby = params.nearby === 'true';

        // Get categories from API
        try {
            const categories = await API.getCategories();
            this.categories = ['All', ...(categories?.map(cat => cat.name) || [])];
        } catch (error) {
            console.error('Error loading categories:', error);
            Utils.showToast('Error loading categories', 'error');
        }

        // Get user location if showing nearby
        if (this.showNearby) {
            try {
                this.userLocation = await Utils.getUserLocation();
            } catch (error) {
                console.warn('Could not get location:', error);
                Utils.showToast('Could not get your location', 'warning');
            }
        }

        // Load data
        await this.loadShops();

        // Render page
        this.renderPage();
    }

    async loadShops() {
        try {
            this.showLoading();

            let fetchedShops = [];
            if (this.showNearby && this.userLocation) {
                fetchedShops = await API.getNearbyShops(
                    this.userLocation.lat,
                    this.userLocation.lng,
                    50, // 50km radius
                    100 // get more shops for filtering
                );
            } else if (this.searchQuery) {
                fetchedShops = await API.searchShops(this.searchQuery);
            } else if (this.selectedCategory && this.selectedCategory !== 'all') {
                fetchedShops = await API.getShopsByCategory(this.selectedCategory);
            } else {
                fetchedShops = await API.getShops();
            }

            // Process shops to ensure proper data structure and preserve all fields
            this.shops = (fetchedShops || []).map(shop => {
                // Preserve all original shop data
                const processedShop = { ...shop };

                // Ensure image is set with fallback
                if (!processedShop.image) {
                    processedShop.image = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23e8f5e9%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23558b2f%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3E%F0%9F%8F%AA Shop%3C/text%3E%3C/svg%3E';
                }

                // Ensure description exists
                if (!processedShop.description) {
                    processedShop.description = 'No description available';
                }

                // Ensure rating is a number
                if (typeof processedShop.rating !== 'number') {
                    processedShop.rating = 0;
                }

                // Handle reviews vs reviewCount
                if (typeof processedShop.reviews !== 'number') {
                    processedShop.reviews = processedShop.reviewCount || 0;
                }

                // Ensure categories array exists
                if (!Array.isArray(processedShop.categories)) {
                    processedShop.categories = [];
                }

                // Ensure distance is set (default to null if not available)
                if (typeof processedShop.distance !== 'number') {
                    processedShop.distance = null;
                }

                // Ensure phone exists
                if (!processedShop.phone) {
                    processedShop.phone = '';
                }

                // Preserve additional fields from backend
                // ownerId, ownerName, email, address, businessModel, productCount, etc.

                return processedShop;
            });

            this.filteredShops = [...this.shops];
            this.applyFilters();

            this.hideLoading();
        } catch (error) {
            console.error('Error loading shops:', error);
            Utils.showToast('Error loading shops', 'error');
            this.hideLoading();
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderSidebar();
        this.renderHeader();
        this.renderShops();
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
                        <span>Shops</span>
                        ${this.showNearby ? `
                            <span>/</span>
                            <span>Near You</span>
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
                        Search Shops
                    </label>
                    <input 
                        type="text" 
                        id="shopSearch" 
                        class="filter-search"
                        placeholder="Search shops..."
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
                        <option value="all">All Categories</option>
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
                        <option value="rating">Highest Rated</option>
                        <option value="distance">Nearest First</option>
                        <option value="popular">Most Popular</option>
                    </select>
                </div>

                <!-- Nearby Filter -->
                <div class="filter-group">
                    <label class="checkbox-container">
                        <input type="checkbox" id="nearbyOnly" ${this.showNearby ? 'checked' : ''}>
                        <span class="checkmark"></span>
                        Show Nearby Only
                    </label>
                </div>
            </div>
        `;
    }

    renderHeader() {
        const header = document.getElementById('shopHeader');
        if (!header) return;

        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = Math.min(startIndex + this.itemsPerPage, this.filteredShops.length);

        header.innerHTML = `
            <div class="shop-header-content">
                <div>
                    <h1>${this.showNearby ? '📍 Shops Near You' : '🏪 All Shops'}</h1>
                    <p>Showing ${startIndex + 1}-${endIndex} of ${this.filteredShops.length} shops</p>
                </div>
            </div>
        `;
    }

    renderShops() {
        const grid = document.getElementById('shopsGrid');
        if (!grid) return;

        if (this.filteredShops.length === 0) {
            grid.innerHTML = `
                <div class="no-results">
                    <div class="no-results-icon">🏪</div>
                    <h3>No shops found</h3>
                    <p>Try adjusting your filters or search query</p>
                </div>
            `;
            return;
        }

        // Paginate shops
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedShops = this.filteredShops.slice(startIndex, endIndex);

        grid.innerHTML = '';
        paginatedShops.forEach(shop => {
            const shopCard = new ShopCard(shop);
            grid.appendChild(shopCard.render());
        });
    }

    renderPagination() {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.filteredShops.length / this.itemsPerPage);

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
                this.renderShops();
                this.renderPagination();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        });
    }

    attachEventListeners() {
        // Search
        const searchInput = document.getElementById('shopSearch');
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
            this.loadShops();
        });

        // Sort filter
        const sortFilter = document.getElementById('sortFilter');
        sortFilter?.addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.applyFilters();
        });

        // Nearby checkbox
        const nearbyCheck = document.getElementById('nearbyOnly');
        nearbyCheck?.addEventListener('change', async (e) => {
            this.showNearby = e.target.checked;
            if (this.showNearby && !this.userLocation) {
                try {
                    this.userLocation = await Utils.getUserLocation();
                } catch (error) {
                    Utils.showToast('Could not get your location', 'error');
                    e.target.checked = false;
                    this.showNearby = false;
                    return;
                }
            }
            this.currentPage = 1;
            await this.loadShops();
        });

        // Clear filters
        const clearBtn = document.getElementById('clearFilters');
        clearBtn?.addEventListener('click', () => this.clearFilters());
    }

    applyFilters() {
        let filtered = [...this.shops];

        // Apply search
        if (this.searchQuery) {
            filtered = filtered.filter(shop =>
                shop.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                shop.description.toLowerCase().includes(this.searchQuery.toLowerCase())
            );
        }

        // Sort
        filtered = this.sortShops(filtered, this.sortBy);

        this.filteredShops = filtered;
        this.currentPage = 1;
        this.renderHeader();
        this.renderShops();
        this.renderPagination();
    }

    sortShops(shops, sortBy) {
        const sorted = [...shops];
        switch (sortBy) {
            case 'name':
                return sorted.sort((a, b) => a.name.localeCompare(b.name));
            case 'name-desc':
                return sorted.sort((a, b) => b.name.localeCompare(a.name));
            case 'rating':
                return sorted.sort((a, b) => b.rating - a.rating);
            case 'distance':
                return sorted.sort((a, b) => (a.distance || 999) - (b.distance || 999));
            case 'popular':
                return sorted.sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
            default:
                return sorted;
        }
    }

    clearFilters() {
        this.searchQuery = '';
        this.selectedCategory = 'all';
        this.sortBy = 'name';
        this.showNearby = false;
        document.getElementById('shopSearch').value = '';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('sortFilter').value = 'name';
        document.getElementById('nearbyOnly').checked = false;
        this.loadShops();
    }

    showLoading() {
        const grid = document.getElementById('shopsGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="loading-container" style="grid-column: 1/-1;">
                    <div class="loading-spinner"></div>
                    <p>Loading shops...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Loading will be replaced by actual content
    }
}

// Initialize shop page
new ShopPage();
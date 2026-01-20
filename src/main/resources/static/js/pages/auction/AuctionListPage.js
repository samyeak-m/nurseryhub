import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { AuctionCard } from '../../components/AuctionCard.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class AuctionListPage extends BaseComponent {
    constructor() {
        super();
        this.auctions = [];
        this.filteredAuctions = [];
        this.filters = {
            status: 'all',
            category: 'all',
            sortBy: 'ending-soon'
        };
        this.init();
    }

    async init() {
        // Initialize theme
        State.initTheme();

        // Initialize components
        new Navbar();
        new Footer();

        // Load auctions
        await this.loadAuctions();
    }

    async loadAuctions() {
        try {
            this.showLoading();
            const auctions = await API.getAuctions();
            this.auctions = auctions;
            this.filteredAuctions = auctions;
            this.renderPage();
            this.hideLoading();
        } catch (error) {
            console.error('Error loading auctions:', error);
            Utils.showToast('Error loading auctions', 'error');
        }
    }

    renderPage() {
        this.renderBreadcrumb();
        this.renderHeader();
        this.renderFilters();
        this.renderAuctions();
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
                        <span>Live Auctions</span>
                    </nav>
                </div>
            </section>
        `;
    }

    renderHeader() {
        const header = document.querySelector('.auctions-header');
        if (!header) return;

        const liveCount = this.auctions.filter(a => new Date(a.endDate) > new Date()).length;

        header.innerHTML = `
            <div class="auctions-header-content">
                <div class="auctions-header-text">
                    <h1>🔴 Live Auctions</h1>
                    <p>${liveCount} active auctions • Bid on premium agricultural products</p>
                </div>
                <a href="/auction-seller" class="btn btn-primary">
                    + Create Auction
                </a>
            </div>
        `;
    }

    renderFilters() {
        const sidebar = document.getElementById('auctionsSidebar');
        if (!sidebar) return;

        const categories = [...new Set(this.auctions.map(a => a.category))];

        sidebar.innerHTML = `
            <div class="filters-card">
                <div class="filters-header">
                    <h3>🔍 Filters</h3>
                    <button class="btn-text" id="clearFilters">Clear All</button>
                </div>
                
                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">📊</span>
                        Status
                    </label>
                    <select id="statusFilter" class="filter-select">
                        <option value="all">All Auctions</option>
                        <option value="active">Active</option>
                        <option value="ending-soon">Ending Soon (24h)</option>
                        <option value="ended">Ended</option>
                    </select>
                </div>

                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">📦</span>
                        Category
                    </label>
                    <select id="categoryFilter" class="filter-select">
                        <option value="all">All Categories</option>
                        ${categories.map(cat => `
                            <option value="${cat}">${cat}</option>
                        `).join('')}
                    </select>
                </div>

                <div class="filter-group">
                    <label class="filter-label">
                        <span class="filter-icon">🔄</span>
                        Sort By
                    </label>
                    <select id="sortFilter" class="filter-select">
                        <option value="ending-soon">Ending Soon</option>
                        <option value="newly-listed">Newly Listed</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="most-bids">Most Bids</option>
                    </select>
                </div>

                <div class="filter-stats">
                    <h4>Quick Stats</h4>
                    <div class="stat-item">
                        <span class="stat-icon">🔴</span>
                        <div class="stat-info">
                            <strong>${this.auctions.filter(a => new Date(a.endDate) > new Date()).length}</strong>
                            <span>Active Auctions</span>
                        </div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">⏰</span>
                        <div class="stat-info">
                            <strong>${this.getEndingSoonCount()}</strong>
                            <span>Ending in 24h</span>
                        </div>
                    </div>
                    <div class="stat-item">
                        <span class="stat-icon">🏆</span>
                        <div class="stat-info">
                            <strong>${this.auctions.reduce((sum, a) => sum + a.bidCount, 0)}</strong>
                            <span>Total Bids</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    getEndingSoonCount() {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        return this.auctions.filter(a => {
            const endDate = new Date(a.endDate);
            return endDate > now && endDate <= tomorrow;
        }).length;
    }

    renderAuctions() {
        const grid = document.getElementById('auctionsGrid');
        const controls = document.getElementById('auctionsControls');

        if (!grid) return;

        // Apply filters
        this.applyFilters();

        // Render controls
        if (controls) {
            controls.innerHTML = `
                <div class="auctions-results-info">
                    <h2>Live Auctions</h2>
                    <p>${this.filteredAuctions.length} ${this.filteredAuctions.length === 1 ? 'auction' : 'auctions'} found</p>
                </div>
                <div class="view-options">
                    <button class="view-btn active" data-view="grid" title="Grid View">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <rect x="3" y="3" width="7" height="7"></rect>
                            <rect x="14" y="3" width="7" height="7"></rect>
                            <rect x="3" y="14" width="7" height="7"></rect>
                            <rect x="14" y="14" width="7" height="7"></rect>
                        </svg>
                    </button>
                    <button class="view-btn" data-view="list" title="List View">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <rect x="3" y="4" width="18" height="3"></rect>
                            <rect x="3" y="11" width="18" height="3"></rect>
                            <rect x="3" y="18" width="18" height="3"></rect>
                        </svg>
                    </button>
                </div>
            `;
        }

        // Render auctions
        if (this.filteredAuctions.length === 0) {
            grid.innerHTML = `
                <div class="no-results-state">
                    <div class="no-results-icon">🔍</div>
                    <h3>No auctions found</h3>
                    <p>Try adjusting your filters or check back later</p>
                    <button class="btn btn-primary" id="clearFiltersBtn2">Clear Filters</button>
                </div>
            `;
            return;
        }

        grid.innerHTML = '';
        this.filteredAuctions.forEach(auction => {
            const auctionCard = new AuctionCard(auction);
            grid.appendChild(auctionCard.render());
        });
    }

    applyFilters() {
        let filtered = [...this.auctions];

        // Status filter
        if (this.filters.status !== 'all') {
            const now = new Date();
            if (this.filters.status === 'active') {
                filtered = filtered.filter(a => new Date(a.endDate) > now);
            } else if (this.filters.status === 'ending-soon') {
                const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
                filtered = filtered.filter(a => {
                    const endDate = new Date(a.endDate);
                    return endDate > now && endDate <= tomorrow;
                });
            } else if (this.filters.status === 'ended') {
                filtered = filtered.filter(a => new Date(a.endDate) <= now);
            }
        }

        // Category filter
        if (this.filters.category !== 'all') {
            filtered = filtered.filter(a => a.category === this.filters.category);
        }

        // Sort
        filtered = this.sortAuctions(filtered, this.filters.sortBy);

        this.filteredAuctions = filtered;
    }

    sortAuctions(auctions, sortBy) {
        const sorted = [...auctions];

        switch (sortBy) {
            case 'ending-soon':
                return sorted.sort((a, b) => new Date(a.endDate) - new Date(b.endDate));
            case 'newly-listed':
                return sorted.sort((a, b) => new Date(b.startDate || b.endDate) - new Date(a.startDate || a.endDate));
            case 'price-low':
                return sorted.sort((a, b) => a.currentBid - b.currentBid);
            case 'price-high':
                return sorted.sort((a, b) => b.currentBid - a.currentBid);
            case 'most-bids':
                return sorted.sort((a, b) => b.bidCount - a.bidCount);
            default:
                return sorted;
        }
    }

    attachEventListeners() {
        const statusFilter = document.getElementById('statusFilter');
        const categoryFilter = document.getElementById('categoryFilter');
        const sortFilter = document.getElementById('sortFilter');
        const clearFilters = document.getElementById('clearFilters');
        const clearFiltersBtn2 = document.getElementById('clearFiltersBtn2');

        statusFilter?.addEventListener('change', (e) => {
            this.filters.status = e.target.value;
            this.renderAuctions();
        });

        categoryFilter?.addEventListener('change', (e) => {
            this.filters.category = e.target.value;
            this.renderAuctions();
        });

        sortFilter?.addEventListener('change', (e) => {
            this.filters.sortBy = e.target.value;
            this.renderAuctions();
        });

        clearFilters?.addEventListener('click', () => this.clearFilters());
        clearFiltersBtn2?.addEventListener('click', () => this.clearFilters());

        // View toggle
        const viewBtns = document.querySelectorAll('.view-btn');
        const grid = document.getElementById('auctionsGrid');

        viewBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                viewBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const view = btn.dataset.view;
                if (view === 'list') {
                    grid?.classList.add('list-view');
                } else {
                    grid?.classList.remove('list-view');
                }
            });
        });
    }

    clearFilters() {
        this.filters = {
            status: 'all',
            category: 'all',
            sortBy: 'ending-soon'
        };
        document.getElementById('statusFilter').value = 'all';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('sortFilter').value = 'ending-soon';
        this.renderAuctions();
    }

    showLoading() {
        const grid = document.getElementById('auctionsGrid');
        if (grid) {
            grid.innerHTML = `
                <div class="loading-container" style="grid-column: 1/-1;">
                    <div class="loading-spinner"></div>
                    <p>Loading auctions...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Loading will be replaced by actual content
    }
}

// Initialize auction list page
new AuctionListPage();
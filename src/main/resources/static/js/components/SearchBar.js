import { BaseComponent } from '../core/BaseComponent.js';
import API from '../core/API.js';
import { Utils } from '../core/Utils.js';

export class SearchBar extends BaseComponent {
    constructor(elementId, options = {}) {
        super(elementId);
        this.options = {
            placeholder: 'Search products, shops, info, auctions...',
            showSuggestions: true,
            ...options
        };
        this.suggestions = [];
        this.selectedIndex = -1;
        this.init();
    }

    init() {
        this.render(this.getTemplate());
        this.attachEventListeners();
    }

    getTemplate() {
        return `
            <div class="search-bar-container">
                <div class="search-input-wrapper">
                    <input 
                        type="text" 
                        class="search-input" 
                        id="searchInput"
                        placeholder="${this.options.placeholder}"
                        autocomplete="off"
                    />
                    <button class="search-btn" id="searchBtn">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                    </button>
                </div>
                <div class="search-suggestions" id="searchSuggestions"></div>
            </div>
        `;
    }

    attachEventListeners() {
        const searchInput = this.$('#searchInput');
        const searchBtn = this.$('#searchBtn');
        const suggestionsContainer = this.$('#searchSuggestions');

        // Debounced search
        const debouncedSearch = Utils.debounce((query) => {
            this.fetchSuggestions(query);
        }, 300);

        searchInput?.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (query.length > 2) {
                debouncedSearch(query);
            } else {
                this.hideSuggestions();
            }
        });

        searchInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.handleSearch(searchInput.value);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.navigateSuggestions('down');
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.navigateSuggestions('up');
            } else if (e.key === 'Escape') {
                this.hideSuggestions();
            }
        });

        searchBtn?.addEventListener('click', () => {
            this.handleSearch(searchInput.value);
        });

        // Click outside to close
        document.addEventListener('click', (e) => {
            if (!this.element.contains(e.target)) {
                this.hideSuggestions();
            }
        });
    }

    async fetchSuggestions(query) {
        if (!this.options.showSuggestions) return;

        try {
            const results = await API.globalSearch(query);
            this.suggestions = results;
            this.displaySuggestions(results);
        } catch (error) {
            console.error('Search error:', error);
        }
    }

    displaySuggestions(results) {
        const container = this.$('#searchSuggestions');
        if (!container || !results || results.length === 0) {
            this.hideSuggestions();
            return;
        }

        const html = `
            <div class="suggestions-list">
                ${this.groupSuggestions(results)}
            </div>
        `;

        container.innerHTML = html;
        container.classList.add('show');

        // Add click handlers
        container.querySelectorAll('.suggestion-item').forEach((item, index) => {
            item.addEventListener('click', () => {
                this.selectSuggestion(index);
            });
        });
    }

    groupSuggestions(results) {
        const grouped = {
            products: results.filter(r => r.type === 'product').slice(0, 3),
            shops: results.filter(r => r.type === 'shop').slice(0, 3),
            info: results.filter(r => r.type === 'information').slice(0, 2),
            auctions: results.filter(r => r.type === 'auction').slice(0, 2)
        };

        let html = '';

        if (grouped.products.length > 0) {
            html += `
                <div class="suggestion-group">
                    <div class="suggestion-group-title">Products</div>
                    ${grouped.products.map((item, index) => this.getSuggestionHTML(item, index)).join('')}
                </div>
            `;
        }

        if (grouped.shops.length > 0) {
            html += `
                <div class="suggestion-group">
                    <div class="suggestion-group-title">Shops</div>
                    ${grouped.shops.map((item, index) => this.getSuggestionHTML(item, index + grouped.products.length)).join('')}
                </div>
            `;
        }

        if (grouped.info.length > 0) {
            html += `
                <div class="suggestion-group">
                    <div class="suggestion-group-title">Information</div>
                    ${grouped.info.map((item, index) => this.getSuggestionHTML(item, index + grouped.products.length + grouped.shops.length)).join('')}
                </div>
            `;
        }

        if (grouped.auctions.length > 0) {
            html += `
                <div class="suggestion-group">
                    <div class="suggestion-group-title">Auctions</div>
                    ${grouped.auctions.map((item, index) => this.getSuggestionHTML(item, index + grouped.products.length + grouped.shops.length + grouped.info.length)).join('')}
                </div>
            `;
        }

        return html;
    }

    getSuggestionHTML(item, index) {
        return `
            <div class="suggestion-item" data-index="${index}">
                <div class="suggestion-icon">${this.getIcon(item.type)}</div>
                <div class="suggestion-content">
                    <div class="suggestion-title">${item.title || item.name}</div>
                    <div class="suggestion-meta">${this.getMeta(item)}</div>
                </div>
            </div>
        `;
    }

    getIcon(type) {
        const icons = {
            product: '📦',
            shop: '🏪',
            information: '📚',
            auction: '⚡'
        };
        return icons[type] || '🔍';
    }

    getMeta(item) {
        if (item.type === 'product') {
            return `${Utils.formatCurrency(item.price)} • ${item.shopName}`;
        } else if (item.type === 'shop') {
            return `⭐ ${item.rating} • ${item.distance}km away`;
        } else if (item.type === 'information') {
            return `${item.category} • ${item.readTime} read`;
        } else if (item.type === 'auction') {
            return `Current bid: ${Utils.formatCurrency(item.currentBid)}`;
        }
        return '';
    }

    navigateSuggestions(direction) {
        const items = this.$$('.suggestion-item');
        if (items.length === 0) return;

        // Remove previous selection
        if (this.selectedIndex >= 0) {
            items[this.selectedIndex]?.classList.remove('selected');
        }

        // Update selection
        if (direction === 'down') {
            this.selectedIndex = (this.selectedIndex + 1) % items.length;
        } else {
            this.selectedIndex = this.selectedIndex <= 0 ? items.length - 1 : this.selectedIndex - 1;
        }

        // Add new selection
        items[this.selectedIndex]?.classList.add('selected');
        items[this.selectedIndex]?.scrollIntoView({ block: 'nearest' });
    }

    selectSuggestion(index) {
        const suggestion = this.suggestions[index];
        if (!suggestion) return;

        const urls = {
            product: `/product?id=${suggestion.id}`,
            shop: `/shop?id=${suggestion.id}`,
            information: `/information?id=${suggestion.id}`,
            auction: `/auction?id=${suggestion.id}`
        };

        window.location.href = urls[suggestion.type];
    }

    handleSearch(query) {
        const trimmedQuery = query.trim();
        if (!trimmedQuery) return;

        // If suggestion is selected, navigate to it
        if (this.selectedIndex >= 0) {
            this.selectSuggestion(this.selectedIndex);
            return;
        }

        // Otherwise, go to shop page with search query
        window.location.href = `/shop?search=${encodeURIComponent(trimmedQuery)}`;
    }

    hideSuggestions() {
        const container = this.$('#searchSuggestions');
        container?.classList.remove('show');
        this.selectedIndex = -1;
    }
}
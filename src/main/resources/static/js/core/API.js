/**
 * API Service Layer
 * Handles all backend communications with mock data support
 */
import { Utils } from './Utils.js';
import State from './State.js';

class APIService {
    constructor() {
        // use relative path so cookies and protocol always match the page origin
        this.baseURL = '/api';
        this.useMockData = false;
    }

    async request(endpoint, options = {}) {
        if (this.useMockData) return this.mockRequest(endpoint, options);

        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            }
        };

        try {
            console.debug('API.request', url, config);
            const response = await fetch(url, config);

            // Auto-logout on 401 (session expired)
            if (response.status === 401) {
                try { State.logout(); } catch (e) { /* ignore */ }

                // Notify the app that the session expired instead of forcing navigation.
                // Callers can catch the error and decide whether to redirect to /login.
                try {
                    window.dispatchEvent(new CustomEvent('session:expired', { detail: { status: 401 } }));
                } catch (e) { /* ignore */ }

                const err = new Error('Unauthorized');
                err.status = 401;
                throw err;
            }

            // try to parse JSON, fall back to text
            let data;
            const text = await response.text();
            try {
                data = text ? JSON.parse(text) : null;
            } catch (e) {
                // if backend returned an encrypted envelope string, try keep as object
                data = text;
            }

            console.debug('API.response', url, response.status, data);

            if (!response.ok) {
                // if encrypted error envelope, try decrypting
                if (data && typeof data === 'object' && typeof data.data === 'string') {
                    const decryptedErr = await this.decryptPayload(data.data);
                    throw new Error((decryptedErr && decryptedErr.error) || JSON.stringify(decryptedErr));
                }
                throw new Error((data && (data.error || data.message)) || `Request failed: ${response.status}`);
            }

            // handle encrypted envelope { data: '...' }
            if (data && typeof data === 'object' && typeof data.data === 'string') {
                const decrypted = await this.decryptPayload(data.data);
                return decrypted;
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // helper to call secure decrypt endpoint
    async decryptPayload(ciphertext) {
        const resp = await fetch('/api/secure/decrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ciphertext }),
            credentials: 'include'
        });

        const text = await resp.text();
        if (!resp.ok) {
            // try parse error JSON
            try {
                const errObj = JSON.parse(text);
                throw new Error(errObj.error || 'Decryption failed');
            } catch (e) {
                throw new Error('Decryption failed');
            }
        }

        // resp body from server is raw JSON text; parse it safely
        try {
            return text ? JSON.parse(text) : null;
        } catch (e) {
            // if it's not JSON, return raw text
            return text;
        }
    }

    // Encrypt an object via server secure/encrypt endpoint for multipart requests
    async encryptPayload(obj) {
        const resp = await fetch('/api/secure/encrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(obj),
            credentials: 'include'
        });
        if (!resp.ok) {
            const txt = await resp.text().catch(() => '');
            throw new Error(txt || 'Encryption failed');
        }
        const json = await resp.json();
        // return the envelope expected by backend controllers: { data: ciphertext } or { ciphertext }
        return { data: json.ciphertext || json.data || json };
    }

    // Mock data responses
    async mockRequest(endpoint, options = {}) {
        await this.delay(500); // Simulate network delay

        const { mockData } = await import('../data/mockData.js');

        // Parse endpoint and return appropriate mock data
        if (endpoint.includes('/shops')) {
            if (endpoint.includes('/nearby')) {
                return mockData.shops.slice(0, 8);
            }
            const shopId = endpoint.match(/\/shops\/(\d+)/)?.[1];
            if (shopId) {
                return mockData.shops.find(s => s.id === parseInt(shopId));
            }
            return mockData.shops;
        }

        if (endpoint.includes('/products')) {
            const productId = endpoint.match(/\/products\/(\d+)/)?.[1];
            if (productId) {
                return mockData.products.find(p => p.id === parseInt(productId));
            }
            return mockData.products;
        }

        if (endpoint.includes('/auctions')) {
            const auctionId = endpoint.match(/\/auctions\/(\d+)/)?.[1];
            if (auctionId) {
                return mockData.auctions.find(a => a.id === parseInt(auctionId));
            }
            return mockData.auctions;
        }

        if (endpoint.includes('/information')) {
            const infoId = endpoint.match(/\/information\/(\d+)/)?.[1];
            if (infoId) {
                // Find the article by ID
                const article = mockData.information.find(i => i.id === parseInt(infoId));
                console.log('Found article:', article); // Debug log
                return article;
            }
            // Return all information articles
            return mockData.information;
        }

        if (endpoint.includes('/categories')) {
            return mockData.categories;
        }

        return null;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Shop APIs
    async getShops(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/shops?${query}`);
    }

    async getShopById(id) {
        if (this.useMockData) {
            await this.delay(500);
            const { mockData } = await import('../data/mockData.js');
            const shop = mockData.shops.find(s => s.id === parseInt(id));
            console.log('API: Found shop:', shop); // Debug log
            return shop;
        }
        return this.request(`/shops/${id}`);
    }

    async getNearbyShops(lat, lng, radius = 10, limit = 8) {
        if (this.useMockData) {
            await this.delay(500);
            const { mockData } = await import('../data/mockData.js');

            // Calculate distances for shops
            const shopsWithDistance = mockData.shops.map(shop => {
                // Mock shop coordinates (in real app, these would be from database)
                const shopLat = lat + (Math.random() - 0.5) * 0.5;
                const shopLng = lng + (Math.random() - 0.5) * 0.5;

                const distance = Utils.calculateDistance(lat, lng, shopLat, shopLng);

                return {
                    ...shop,
                    distance: parseFloat(distance)
                };
            }).filter(shop => shop.distance <= radius);

            // Sort by distance and limit
            return shopsWithDistance
                .sort((a, b) => a.distance - b.distance)
                .slice(0, limit);
        }

        return this.request(`/shops/nearby?lat=${lat}&lng=${lng}&radius=${radius}&limit=${limit}`);
    }

    async getShopsByCategory(category) {
        if (this.useMockData) {
            await this.delay(500);
            const { mockData } = await import('../data/mockData.js');

            if (category === 'all') {
                return mockData.shops;
            }

            return mockData.shops.filter(shop =>
                shop.categories.some(cat => cat.name.toLowerCase() === category.toLowerCase())
            );
        }

        return this.request(`/shops?category=${category}`);
    }

    async searchShops(query) {
        if (this.useMockData) {
            await this.delay(500);
            const { mockData } = await import('../data/mockData.js');

            return mockData.shops.filter(shop =>
                shop.name.toLowerCase().includes(query.toLowerCase()) ||
                shop.description.toLowerCase().includes(query.toLowerCase()) ||
                shop.categories.some(cat => cat.name.toLowerCase().includes(query.toLowerCase()))
            );
        }

        return this.request(`/shops/search?q=${encodeURIComponent(query)}`);
    }

    // Product APIs
    async getProducts(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/products?${query}`);
    }

    async getProductById(id) {
        return this.request(`/products/${id}`);
    }

    async getProductsByCategory(categoryId, shopId) {
        return this.request(`/products?categoryId=${categoryId}&shopId=${shopId}`);
    }

    async getNearbyProducts(lat, lng, radius = 50, limit = 8) {
        if (this.useMockData) {
            await this.delay(500);
            const { mockData } = await import('../data/mockData.js');

            // Calculate distances and filter by radius
            const productsWithDistance = mockData.products.map(product => {
                const shop = mockData.shops.find(s => s.id === product.shopId);
                if (!shop) return null;

                // Mock shop coordinates (in real app, these would be from database)
                const shopLat = lat + (Math.random() - 0.5) * 0.5;
                const shopLng = lng + (Math.random() - 0.5) * 0.5;

                const distance = Utils.calculateDistance(lat, lng, shopLat, shopLng);

                return {
                    ...product,
                    distance: parseFloat(distance),
                    shopDistance: shop.distance
                };
            }).filter(p => p && p.distance <= radius);

            // Sort by distance and limit
            return productsWithDistance
                .sort((a, b) => a.distance - b.distance)
                .slice(0, limit);
        }

        return this.request(`/products/nearby?lat=${lat}&lng=${lng}&radius=${radius}&limit=${limit}`);
    }

    // Auction APIs
    async getAuctions(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/auctions?${query}`);
    }

    async getAuctionById(id) {
        return this.request(`/auctions/${id}`);
    }

    async placeBid(auctionId, amount) {
        return this.request(`/auctions/${auctionId}/bid`, {
            method: 'POST',
            body: JSON.stringify({ amount })
        });
    }

    async createAuction(data) {
        return this.request('/auctions', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // Information APIs
    async getInformation(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/information?${query}`);
    }

    async getInformationById(id) {
        return this.request(`/information/${id}`);
    }

    // Category APIs
    async getCategories() {
        return this.request('/categories');
    }

    // Search API
    async globalSearch(query) {
        return this.request(`/search?q=${encodeURIComponent(query)}`);
    }

    // User APIs
    async login(email, password, rememberMe = false) {
        if (this.useMockData) {
            await this.delay(800);

            // Mock login validation
            if (email === 'test@example.com' && password === 'password') {
                return {
                    user: {
                        id: 1,
                        name: 'Test User',
                        email: email,
                        role: 'buyer',
                        phone: '+1234567890'
                    },
                    token: 'mock-jwt-token'
                };
            } else if (email === 'seller@example.com' && password === 'password') {
                return {
                    user: {
                        id: 2,
                        name: 'Test Seller',
                        email: email,
                        role: 'seller',
                        phone: '+1234567891'
                    },
                    token: 'mock-jwt-token-seller'
                };
            }

            throw new Error('Invalid email or password');
        }

        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password, rememberMe })
        });
    }

    async signup(userData) {
        return this.request('/auth/signup', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async getUserProfile() {
        return this.request('/user/profile');
    }

    // Update profile using multipart/form-data (payload JSON blob + optional image)
    async updateProfile(formData) {
        // Send as PUT to /api/users/profile (controller expects @RequestPart("payload") and @RequestPart("image"))
        const resp = await fetch('/api/users/profile', {
            method: 'PUT',
            credentials: 'include',
            body: formData
        });

        const text = await resp.text();
        if (!resp.ok) {
            // try parse error JSON or encrypted envelope
            try {
                const parsed = text ? JSON.parse(text) : null;
                const cipher = parsed && (parsed.data || parsed.ciphertext);
                if (cipher) {
                    const dec = await this.decryptPayload(cipher);
                    throw new Error((dec && (dec.error || dec.message)) || 'Profile update failed');
                }
                throw new Error((parsed && (parsed.error || parsed.message)) || `Request failed: ${resp.status}`);
            } catch (e) {
                throw e;
            }
        }

        // success — parse JSON, decrypt if necessary
        try {
            const parsed = text ? JSON.parse(text) : null;
            const cipher = parsed && (parsed.data || parsed.ciphertext);
            if (cipher) {
                return await this.decryptPayload(cipher);
            }
            return parsed;
        } catch (e) {
            // non-JSON response
            return text;
        }
    }

    // Change password (sends encrypted payload expected by backend)
    async changePassword(oldPassword, newPassword) {
        const envelope = await this.encryptPayload({ oldPassword, newPassword });
        return this.request('/users/change-password', {
            method: 'POST',
            body: JSON.stringify(envelope)
        });
    }

    // Payment APIs
    async createPaymentIntent(amount) {
        return this.request('/payment/create-intent', {
            method: 'POST',
            body: JSON.stringify({ amount })
        });
    }

    async processPayment(paymentData) {
        return this.request('/payment/process', {
            method: 'POST',
            body: JSON.stringify(paymentData)
        });
    }

    // Live Video API
    async getLiveVideoStatus() {
        return this.request('/live/status');
    }

    async getLiveVideoStream() {
        return this.request('/live/stream');
    }

    // Shop Data Loader
    async loadShopData() {
        try {
            this.showLoading();

            console.log('Loading shop with ID:', this.shopId); // Debug log

            // Load shop details and products in parallel
            const [shop, products] = await Promise.all([
                API.getShopById(this.shopId),
                API.getProducts({ shopId: this.shopId, limit: 8 })
            ]);

            console.log('Shop loaded:', shop); // Debug log
            console.log('Products loaded:', products); // Debug log

            if (!shop) {
                throw new Error('Shop not found');
            }

            this.shop = shop;
            this.popularProducts = products || [];

            // Prepare gallery items
            this.prepareGalleryItems();

            // Render page
            this.renderPage();

            this.hideLoading();
        } catch (error) {
            console.error('Error loading shop:', error);
            Utils.showToast('Error loading shop details', 'error');
            this.hideLoading();

            // Show error message
            const main = document.querySelector('.shop-detail-section .container');
            if (main) {
                main.innerHTML = `
                    <div class="error-container">
                        <h2>Shop Not Found</h2>
                        <p>Sorry, we couldn't find the shop you're looking for.</p>
                        <a href="shop.html" class="btn btn-primary">Back to Shops</a>
                    </div>
                `;
            }
        }
    }

    async createOrder(orderData) {
        return this.request('/orders', { method: 'POST', body: JSON.stringify(orderData) });
    }

    async getOrdersByBuyer(buyerId) {
        return this.request(`/orders/buyer/${buyerId}`);
    }

    // Sponsor APIs
    async getSponsors() {
        return this.request('/sponsors'); // Public endpoint
    }

    async updateOrder(orderId, orderData) {
        return this.request(`/orders/${orderId}`, { method: 'PUT', body: JSON.stringify(orderData) });
    }
}

export default new APIService();


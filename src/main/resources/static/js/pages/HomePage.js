import { BaseComponent } from '../core/BaseComponent.js';
import { ProductCard } from '../components/ProductCard.js';
import { AuctionCard } from '../components/AuctionCard.js';
import { ShopCard } from '../components/ShopCard.js';
import API from '../core/API.js';
import State from '../core/State.js';
import { Utils } from '../core/Utils.js';

class HomePage extends BaseComponent {
    constructor() {
        super();
        // E-commerce features
        // Removed: this.featuredProducts, this.allProducts, this.activeAuctions, this.nearbyShops, this.shops
        this.userLocation = null;

        // Portal features
        this.sponsors = [];
        this.members = [];
        this.partners = [];
        this.events = [];
        this.advertisers = [];
        this.successStories = [];
        this.advertisements = {
            top: null,
            sidebar: null,
            middle: null,
            bottom: null
        };

        this.categories = []; // Keep categories

        this.init();
    }

    async init() {
        console.log('HomePage: Initializing unified homepage...');

        // Initialize theme
        State.initTheme();

        // Initialize components (Navbar and Footer) FIRST
        try {
            const { Navbar } = await import('../components/Navbar.js');
            const { Footer } = await import('../components/Footer.js');
            new Navbar();
            new Footer();
        } catch (error) {
            console.error('Error loading components:', error);
        }

        // Try to get current user from session (use API helper for credentials + decryption)
        try {
            const userJson = await API.request('/users/me');
            if (userJson) State.setUser(userJson);
        } catch (error) {
            console.log('No active session');
        }

        // Initialize hero section
        this.initHeroHoneycomb();

        // Render features
        this.renderFeatures();

        // Try to get user location
        await this.getUserLocation();

        // Only load categories (remove products, shops, featured products, auctions)
        await this.loadCategories();

        // Load sponsors and render after loading
        await this.loadSponsors();
        this.renderSponsors();  // Add this to render after loading

        // Lazy load images
        Utils.lazyLoadImages();

        console.log('HomePage initialized successfully');
    }

    initHeroHoneycomb() {
        const honeycombCells = [
            {
                id: 1,
                label: 'Floriculture',
                link: '/products',
                image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800'
            },
            {
                id: 2,
                label: 'Horticulture',
                link: '/products',
                image: null
            },
            {
                id: 3,
                label: 'Nursery',
                link: '/shop',
                image: null
            },
            {
                id: 4,
                label: 'Forestry',
                link: '#forestry',
                image: null
            },
            {
                id: 5,
                label: 'Agriculture',
                link: '#agriculture',
                image: null
            },
            {
                id: 6,
                label: 'Birds/Poultry',
                link: '#birds-poultry',
                image: null
            },
            {
                id: 7,
                label: 'Animal Husbandry',
                link: '#animal-husbandry',
                image: null
            },
            {
                id: 8,
                label: 'Organic Shop',
                link: '/products',
                image: null
            },
            {
                id: 9,
                label: 'Whole Sale Market',
                link: '/information',
                image: null
            },
            {
                id: 10,
                label: 'Agro Vehicles',
                link: '/about',
                image: null
            },
            {
                id: 11,
                label: 'Agro books',
                link: '/about',
                image: null
            },
            {
                id: 12,
                label: 'Agro Banks',
                link: '/about',
                image: null
            },
            {
                id: 13,
                label: 'Online Market',
                link: '/shop',
                image: null
            },
            {
                id: 14,
                label: 'Fisheries',
                link: '#fisheries',
                image: null
            },
            {
                id: 15,
                label: 'Dairy Farm',
                link: '#dairy',
                image: null
            },
            {
                id: 16,
                label: 'Beekeeping',
                link: '#beekeeping',
                image: null
            },
            {
                id: 17,
                label: 'Irrigation',
                link: '#irrigation',
                image: null
            },
            {
                id: 18,
                label: 'Seeds',
                link: '#seeds',
                image: null
            },
            {
                id: 19,
                label: 'Fertilizers',
                link: '#fertilizers',
                image: null
            },
            {
                id: 20,
                label: 'Pesticides',
                link: '#pesticides',
                image: null
            },
            {
                id: 21,
                label: 'Machinery',
                link: '#machinery',
                image: null
            },
            {
                id: 22,
                label: 'Weather',
                link: '#weather',
                image: null
            },
            {
                id: 23,
                label: 'Research',
                link: '#research',
                image: null
            }
        ];

        import('./layout/honeycomb.js').then(({ Honeycomb }) => {
            new Honeycomb('heroSlider', {
                cells: honeycombCells
            });
        }).catch(err => {
            console.error('Failed to load honeycomb:', err);
        });
    }

    async getUserLocation() {
        try {
            this.userLocation = await Utils.getUserLocation();
            console.log('User location:', this.userLocation);
        } catch (error) {
            console.warn('Could not get user location:', error);
            // Use default location or continue without location
            this.userLocation = { lat: 40.7128, lng: -74.0060 }; // Default: New York
        }
    }

    renderFeatures() {
        const featuresGrid = document.getElementById('featuresGrid');
        if (!featuresGrid) return;

        const features = [
            {
                icon: '🛒',
                title: 'Easy Shopping',
                description: 'Browse and purchase from multiple verified agricultural shops'
            },
            {
                icon: '🔨',
                title: 'Live Auctions',
                description: 'Participate in real-time auctions for equipment and produce'
            },
            {
                icon: '📚',
                title: 'Expert Knowledge',
                description: 'Access agricultural information and best practices'
            },
            {
                icon: '🚚',
                title: 'Fast Delivery',
                description: 'Quick and reliable shipping to your doorstep'
            }
        ];

        featuresGrid.innerHTML = features.map(feature => `
            <div class="feature-card">
                <div class="feature-icon">${feature.icon}</div>
                <h3>${feature.title}</h3>
                <p>${feature.description}</p>
            </div>
        `).join('');
    }

    async loadCategories() {
        try {
            const categories = await API.getCategories();
            this.categories = categories;
            this.renderCategories();
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    }

    renderCategories() {
        const container = document.getElementById('categoriesGrid');
        if (!container) return;
        if (!this.categories || this.categories.length === 0) {
            container.innerHTML = '<p class="no-results">No categories available</p>';
            return;
        }
        container.innerHTML = this.categories.map(cat => `
            <div class="category-card">
                <span>${cat.name}</span>
            </div>
        `).join('');
    }

    showLoading() {
        const productsGrid = document.getElementById('productsGrid');
        const shopsGrid = document.getElementById('nearbyShopsGrid');
        const auctionsGrid = document.getElementById('auctionsGrid');

        const loadingHTML = `
            <div class="loading-container" style="grid-column: 1/-1;">
                <div class="loading-spinner"></div>
                <p>Loading...</p>
            </div>
        `;

        if (productsGrid) productsGrid.innerHTML = loadingHTML;
        if (shopsGrid) shopsGrid.innerHTML = loadingHTML;
        if (auctionsGrid) auctionsGrid.innerHTML = loadingHTML;
    }

    hideLoading() {
        // Loading will be replaced by actual content
    }



    // ===== PORTAL FEATURES =====

    loadSponsors() {
        this.sponsors = [
            {
                id: 1,
                name: 'AgroTech Global',
                logo: 'https://ui-avatars.com/api/?name=AgroTech+Global&size=200&background=059669&color=fff&bold=true&format=svg',
                website: 'https://agrotech.com'
            },
            {
                id: 2,
                name: 'FarmEquip Inc',
                logo: 'https://ui-avatars.com/api/?name=FarmEquip+Inc&size=200&background=047857&color=fff&bold=true&format=svg',
                website: 'https://farmequip.com'
            }
        ];
    }

    loadMembers() {
        this.members = [
            {
                id: 1,
                name: 'John Smith',
                avatar: 'https://ui-avatars.com/api/?name=John+Smith&size=200&background=059669&color=fff&bold=true',
                role: 'Premium Farmer',
                location: 'California, USA',
                joinDate: '2023-01-15',
                products: 45,
                sales: 1250
            },
            {
                id: 2,
                name: 'Sarah Johnson',
                avatar: 'https://ui-avatars.com/api/?name=Sarah+Johnson&size=200&background=f59e0b&color=fff&bold=true',
                role: 'Organic Supplier',
                location: 'Texas, USA',
                joinDate: '2023-03-20',
                products: 32,
                sales: 890
            },
            {
                id: 3,
                name: 'Michael Chen',
                avatar: 'https://ui-avatars.com/api/?name=Michael+Chen&size=200&background=3b82f6&color=fff&bold=true',
                role: 'Equipment Dealer',
                location: 'Oregon, USA',
                joinDate: '2023-02-10',
                products: 28,
                sales: 2100
            },
            {
                id: 4,
                name: 'Emily Rodriguez',
                avatar: 'https://ui-avatars.com/api/?name=Emily+Rodriguez&size=200&background=8b5cf6&color=fff&bold=true',
                role: 'Seeds Specialist',
                location: 'Florida, USA',
                joinDate: '2023-04-05',
                products: 56,
                sales: 1450
            },
            {
                id: 5,
                name: 'David Wilson',
                avatar: 'https://ui-avatars.com/api/?name=David+Wilson&size=200&background=ef4444&color=fff&bold=true',
                role: 'Livestock Farmer',
                location: 'Iowa, USA',
                joinDate: '2023-05-12',
                products: 18,
                sales: 3200
            },
            {
                id: 6,
                name: 'Lisa Anderson',
                avatar: 'https://ui-avatars.com/api/?name=Lisa+Anderson&size=200&background=10b981&color=fff&bold=true',
                role: 'Greenhouse Expert',
                location: 'Colorado, USA',
                joinDate: '2023-06-18',
                products: 42,
                sales: 980
            }
        ];
    }

    loadPartners() {
        this.partners = {
            corporate: [
                {
                    id: 1,
                    name: 'AgriBank Corporation',
                    logo: 'https://ui-avatars.com/api/?name=AgriBank&size=150&background=059669&color=fff&bold=true&format=svg',
                    type: 'corporate'
                },
                {
                    id: 2,
                    name: 'FarmTech Solutions',
                    logo: 'https://ui-avatars.com/api/?name=FarmTech&size=150&background=047857&color=fff&bold=true&format=svg',
                    type: 'corporate'
                },
                {
                    id: 3,
                    name: 'Green Energy Co',
                    logo: 'https://ui-avatars.com/api/?name=GreenEnergy&size=150&background=10b981&color=fff&bold=true&format=svg',
                    type: 'corporate'
                }
            ],
            government: [
                {
                    id: 4,
                    name: 'USDA',
                    logo: 'https://ui-avatars.com/api/?name=USDA&size=150&background=1e293b&color=fff&bold=true&format=svg',
                    type: 'government'
                },
                {
                    id: 5,
                    name: 'State Agriculture Dept',
                    logo: 'https://ui-avatars.com/api/?name=Ag+Dept&size=150&background=334155&color=fff&bold=true&format=svg',
                    type: 'government'
                }
            ],
            academic: [
                {
                    id: 6,
                    name: 'Agricultural University',
                    logo: 'https://ui-avatars.com/api/?name=Ag+University&size=150&background=3b82f6&color=fff&bold=true&format=svg',
                    type: 'academic'
                },
                {
                    id: 7,
                    name: 'Farm Research Institute',
                    logo: 'https://ui-avatars.com/api/?name=Research+Inst&size=150&background=2563eb&color=fff&bold=true&format=svg',
                    type: 'academic'
                },
                {
                    id: 8,
                    name: 'Extension Services',
                    logo: 'https://ui-avatars.com/api/?name=Extension&size=150&background=60a5fa&color=fff&bold=true&format=svg',
                    type: 'academic'
                }
            ]
        };
    }

    loadEvents() {
        this.events = [
            {
                id: 1,
                title: 'Organic Farming Workshop',
                organizer: 'Green Farmers Association',
                date: '2024-12-15',
                time: '09:00 AM',
                location: 'Community Center, CA',
                category: 'workshop',
                price: 25,
                image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&h=400&fit=crop',
                attendees: 45
            },
            {
                id: 2,
                title: 'Agricultural Technology Seminar',
                organizer: 'FarmTech Solutions',
                date: '2024-12-20',
                time: '02:00 PM',
                location: 'Virtual Event',
                category: 'seminar',
                price: 0,
                image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=600&h=400&fit=crop',
                attendees: 120
            },
            {
                id: 3,
                title: 'National Farmers Conference',
                organizer: 'Agriculture Department',
                date: '2025-01-10',
                time: '08:00 AM',
                location: 'Convention Center, TX',
                category: 'conference',
                price: 150,
                image: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=600&h=400&fit=crop',
                attendees: 500
            }
        ];
    }

    loadAdvertisers() {
        this.advertisers = [
            {
                id: 1,
                name: 'Premium Seeds Co',
                logo: 'https://ui-avatars.com/api/?name=Seeds&size=100&background=059669&color=fff&bold=true&format=svg',
                image: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=600&h=400&fit=crop',
                title: 'Premium Quality Seeds',
                description: 'High-yield, disease-resistant varieties',
                url: '#',
                stats: { reach: '50K', engagement: '12%' }
            },
            {
                id: 2,
                name: 'TractorMax',
                logo: 'https://ui-avatars.com/api/?name=Tractor&size=100&background=f59e0b&color=fff&bold=true&format=svg',
                image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=600&h=400&fit=crop',
                title: 'Latest Tractor Models',
                description: 'Powerful farm equipment',
                url: '#',
                stats: { reach: '75K', engagement: '18%' }
            },
            {
                id: 3,
                name: 'BioFertilizers',
                logo: 'https://ui-avatars.com/api/?name=Bio&size=100&background=10b981&color=fff&bold=true&format=svg',
                image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=600&h=400&fit=crop',
                title: 'Organic Fertilizers',
                description: 'Eco-friendly nutrients',
                url: '#',
                stats: { reach: '40K', engagement: '15%' }
            }
        ];
    }

    loadAdvertisements() {
        this.advertisements = {
            top: {
                id: 'ad-1',
                type: 'banner',
                sponsor: 'Premium Seeds Co',
                logo: 'https://ui-avatars.com/api/?name=Seeds+Co&size=120&background=059669&color=fff&bold=true&format=svg',
                title: '🌾 Premium Seeds - Season Sale 30% OFF',
                description: 'High-yield varieties | Free shipping over $100',
                cta: 'Shop Now',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                url: '#'
            },
            sidebar: {
                id: 'ad-2',
                type: 'vertical',
                sponsor: 'TractorMax',
                logo: 'https://ui-avatars.com/api/?name=TractorMax&size=120&background=f59e0b&color=fff&bold=true&format=svg',
                title: 'New 2024 Models',
                description: 'Powerful tractors | 0% APR financing',
                cta: 'Learn More',
                image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=300&h=250&fit=crop',
                url: '#'
            },
            middle: {
                id: 'ad-3',
                type: 'banner',
                sponsor: 'Agricultural Academy',
                logo: 'https://ui-avatars.com/api/?name=Academy&size=120&background=3b82f6&color=fff&bold=true&format=svg',
                title: '📚 Free Farming Courses - Limited Time',
                description: 'Learn from experts | 100% Online',
                cta: 'Enroll Free',
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                url: '#events'
            },
            bottom: {
                id: 'ad-4',
                type: 'banner',
                sponsor: 'FarmTech Solutions',
                logo: 'https://ui-avatars.com/api/?name=FarmTech&size=120&background=8b5cf6&color=fff&bold=true&format=svg',
                title: '🚁 Drone Technology for Agriculture',
                description: 'Increase efficiency by 50%',
                cta: 'Book Demo',
                background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                url: '#'
            }
        };
    }

    loadSuccessStories() {
        this.successStories = [
            {
                id: 1,
                name: 'Robert Martinez',
                avatar: 'https://ui-avatars.com/api/?name=Robert+Martinez&size=200&background=059669&color=fff&bold=true',
                role: 'Organic Farmer',
                story: 'Joining this platform increased my crop yield by 40% and connected me with premium buyers.',
                impact: { yield: '+40%', income: '+$50K', customers: '25+' }
            },
            {
                id: 2,
                name: 'Jennifer Lee',
                avatar: 'https://ui-avatars.com/api/?name=Jennifer+Lee&size=200&background=f59e0b&color=fff&bold=true',
                role: 'Equipment Supplier',
                story: 'The marketplace helped me reach farmers nationwide and triple my business revenue.',
                impact: { sales: '+200%', reach: '1000+', partners: '50+' }
            }
        ];
    }

    async loadSponsors() {
        try {
            this.sponsors = await API.getSponsors();  // Store in this.sponsors
            console.log('Sponsors loaded:', this.sponsors);
        } catch (e) {
            console.error('Error loading sponsors:', e);
        }
    }

    renderSponsors() {
        const container = document.getElementById('allSponsors');
        if (!container) return;

        if (!this.sponsors || this.sponsors.length === 0) {
            container.innerHTML = '<p>No sponsors available.</p>';
            return;
        }

        const types = {};
        this.sponsors.forEach(s => {
            if (!types[s.type]) types[s.type] = [];
            types[s.type].push(s);
        });

        container.innerHTML = Object.keys(types).map(type => `
            <div class="sponsor-type">
                <h3>${type.charAt(0).toUpperCase() + type.slice(1)} Sponsors</h3>
                <div class="sponsor-grid">
                    ${types[type].map(s => `
                        <div class="sponsor-card">
                            <img src="${s.logo || '/image/default-logo.png'}" alt="${s.name}" onerror="this.style.display='none'">
                            <p>${s.name}</p>
                            ${s.website ? `<a href="${s.website}" target="_blank">Visit</a>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    renderAllSections() {
        console.log('Rendering all sections...');

        // Render advertisements
        this.renderAdvertisement('topAdBanner', this.advertisements.top);
        this.renderAdvertisement('sidebarAd', this.advertisements.sidebar);
        this.renderAdvertisement('middleAdBanner', this.advertisements.middle);
        this.renderAdvertisement('bottomAdBanner', this.advertisements.bottom);

        // Render portal sections
        this.renderSponsors();
        this.renderMembers();
        this.renderPartners();
        this.renderEvents();
        this.renderAdvertisers();
        this.renderStakeholderCards();
        this.renderSuccessStories();

        // E-commerce sections are already rendered by their individual methods

        // Attach event listeners
        this.attachEventListeners();
    }

    renderAdvertisement(containerId, ad) {
        const container = document.getElementById(containerId);
        if (!container || !ad) {
            return;
        }

        if (ad.type === 'banner') {
            container.innerHTML = `
                <a href="${ad.url}" class="ad-banner-link" target="_blank">
                    <div class="ad-banner-content">
                        <div class="ad-sponsor-badge">
                            <img src="${ad.logo}" alt="${ad.sponsor}" onerror="this.style.display='none'">
                            <span>Sponsored</span>
                        </div>
                        <div class="ad-main-content">
                            <h3>${ad.title}</h3>
                            <p>${ad.description}</p>
                            <button class="ad-cta-btn">${ad.cta} →</button>
                        </div>
                        <div class="ad-close-btn" onclick="event.preventDefault();">✕</div>
                    </div>
                </a>
            `;
        } else if (ad.type === 'vertical') {
            container.innerHTML = `
                <div class="ad-vertical-card">
                    <div class="ad-sponsor-header">
                        <img src="${ad.logo}" alt="${ad.sponsor}" onerror="this.style.display='none'">
                        <span class="sponsored-tag">Sponsored</span>
                    </div>
                    ${ad.image ? `<img src="${ad.image}" alt="${ad.title}" class="ad-main-image">` : ''}
                    <div class="ad-content-box">
                        <h4>${ad.title}</h4>
                        <p>${ad.description}</p>
                        <a href="${ad.url}" class="ad-cta-btn-vertical" target="_blank">
                            ${ad.cta} →
                        </a>
                    </div>
                </div>
            `;
        }
    }

    renderSponsors() {
        const container = document.getElementById('allSponsors');
        if (!container) return;

        if (!this.sponsors || this.sponsors.length === 0) {
            container.innerHTML = '<p>No sponsors available.</p>';
            return;
        }

        const types = {};
        this.sponsors.forEach(s => {
            if (!types[s.type]) types[s.type] = [];
            types[s.type].push(s);
        });

        container.innerHTML = Object.keys(types).map(type => `
            <div class="sponsor-type">
                <h3>${type.charAt(0).toUpperCase() + type.slice(1)} Sponsors</h3>
                <div class="sponsor-grid">
                    ${types[type].map(s => `
                        <div class="sponsor-card">
                            <img src="${s.logo || '/image/default-logo.png'}" alt="${s.name}" onerror="this.style.display='none'">
                            <p>${s.name}</p>
                            ${s.website ? `<a href="${s.website}" target="_blank">Visit</a>` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    renderMembers() {
        const container = document.querySelector('.members-grid');
        if (!container) {
            return;
        }

        container.innerHTML = this.members.map(member => `
            <div class="member-card">
                <img src="${member.avatar}" 
                     alt="${member.name}" 
                     class="member-avatar"
                     onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&size=200&background=059669&color=fff&bold=true'">
                <div class="member-name">${member.name}</div>
                <div class="member-role">${member.role}</div>
                <div class="member-location">📍 ${member.location}</div>
                <div class="member-stats">
                    <div class="member-stat">
                        <strong>${member.products}</strong>
                        <span>Products</span>
                    </div>
                    <div class="member-stat">
                        <strong>${member.sales}</strong>
                        <span>Sales</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderPartners() {
        const allPartners = [
            ...(this.partners.corporate || []),
            ...(this.partners.government || []),
            ...(this.partners.academic || [])
        ];

        const partnersContainer = document.querySelector('.partners-grid');
        if (partnersContainer && allPartners.length > 0) {
            partnersContainer.innerHTML = allPartners.map(partner => `
            <div class="partner-card">
                <img src="${partner.logo}" 
                     alt="${partner.name}" 
                     class="partner-logo"
                     onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(partner.name)}&size=150&background=059669&color=fff&bold=true&format=svg'">
                <div class="partner-name">${partner.name}</div>
            </div>
        `).join('');
        }
    }

    renderEvents() {
        const container = document.getElementById('upcomingEvents');
        if (!container) {
            return;
        }

        container.innerHTML = this.events.map(event => `
            <div class="event-card">
                <img src="${event.image}" alt="${event.title}" class="event-image">
                <div class="event-content">
                    <span class="event-date-badge">📅 ${event.date}</span>
                    <h3 class="event-title">${event.title}</h3>
                    <p class="event-organizer">By ${event.organizer}</p>
                    <div class="event-meta">
                        <span>🕐 ${event.time}</span>
                        <span>📍 ${event.location}</span>
                        <span>👥 ${event.attendees} attendees</span>
                    </div>
                    <div class="event-footer">
                        <span class="event-price ${event.price === 0 ? 'free' : ''}">
                            ${event.price === 0 ? 'FREE' : Utils.formatCurrency(event.price)}
                        </span>
                        <button class="btn btn-primary">Register Now</button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderAdvertisers() {
        const container = document.getElementById('featuredAds');
        if (!container) {
            return;
        }

        container.innerHTML = this.advertisers.map(advertiser => `
            <div class="featured-ad-card">
                <div class="ad-sponsor-logo">
                    <img src="${advertiser.logo}" 
                         alt="${advertiser.name}"
                         onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(advertiser.name)}&size=100&background=059669&color=fff&bold=true&format=svg'">
                    <span class="sponsored-label">Sponsored</span>
                </div>
                <img src="${advertiser.image}" alt="${advertiser.title}" class="ad-featured-image">
                <div class="ad-featured-content">
                    <h3>${advertiser.title}</h3>
                    <p>${advertiser.description}</p>
                    <div class="ad-stats-row">
                        <span>📊 Reach: ${advertiser.stats.reach}</span>
                        <span>💡 Engagement: ${advertiser.stats.engagement}</span>
                    </div>
                    <a href="${advertiser.url}" class="btn btn-primary">Learn More</a>
                </div>
            </div>
        `).join('');
    }

    renderStakeholderCards() {
        const container = document.querySelector('.stakeholder-cards');
        if (!container) return;

        const stakeholders = [
            {
                icon: '👨‍🌾',
                title: 'Farmers',
                description: 'Join our community of successful farmers',
                benefits: ['Premium listings', 'Marketing support', 'Expert guidance']
            },
            {
                icon: '💰',
                title: 'Sponsors',
                description: 'Support agriculture and grow your brand',
                benefits: ['Brand visibility', 'CSR impact', 'Networking']
            },
            {
                icon: '🤝',
                title: 'Partners',
                description: 'Collaborate with industry leaders',
                benefits: ['Strategic growth', 'Market access', 'Innovation']
            },
            {
                icon: '📢',
                title: 'Advertisers',
                description: 'Reach your target audience effectively',
                benefits: ['High engagement', 'Targeted ads', 'Analytics']
            }
        ];

        container.innerHTML = stakeholders.map(sh => `
            <div class="stakeholder-card">
                <span class="stakeholder-icon">${sh.icon}</span>
                <h3>${sh.title}</h3>
                <p>${sh.description}</p>
                <ul>
                    ${sh.benefits.map(b => `<li>${b}</li>`).join('')}
                </ul>
                <button class="btn btn-primary">Join Now</button>
            </div>
        `).join('');
    }

    renderSuccessStories() {
        const container = document.getElementById('successStories');
        if (!container) return;

        container.innerHTML = this.successStories.map(story => `
            <div class="story-card">
                <img src="${story.avatar}" 
                     alt="${story.name}" 
                     class="story-avatar"
                     onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(story.name)}&size=200&background=059669&color=fff&bold=true'">
                <h4 class="story-author">${story.name}</h4>
                <p class="story-title">${story.role}</p>
                <p class="story-content">"${story.story}"</p>
                <div class="impact-stats">
                    ${Object.entries(story.impact).map(([key, value]) => `
                        <div class="impact-stat">
                            <strong>${value}</strong>
                            <span>${key}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    attachEventListeners() {
        // Event filter tabs
        const eventTabs = document.querySelectorAll('.event-tab');
        eventTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                eventTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                const category = tab.dataset.category;
                this.filterEvents(category);
            });
        });
    }

    filterEvents(category) {
        const filtered = category === 'all'
            ? this.events
            : this.events.filter(e => e.category === category);

        const container = document.getElementById('upcomingEvents');
        if (container) {
            this.events = filtered;
            this.renderEvents();
        }
    }
}

// Initialize homepage
new HomePage();

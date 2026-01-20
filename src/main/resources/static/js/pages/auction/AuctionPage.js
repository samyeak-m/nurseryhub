import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { Modal } from '../../components/Modal.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class AuctionPage extends BaseComponent {
    constructor() {
        super();
        this.auctionId = null;
        this.auction = null;
        this.bidAmount = 0;
        this.timerInterval = null;
        this.user = State.getUser();
        this.init();
    }

    async init() {
        // Get auction ID from URL
        const params = Utils.getUrlParams();
        this.auctionId = params.id;

        if (!this.auctionId) {
            window.location.href = '/auction-list';
            return;
        }

        // Initialize components
        new Navbar();
        new Footer();

        // Load auction data
        await this.loadAuction();
    }

    async loadAuction() {
        try {
            this.showLoading();
            this.auction = await API.getAuctionById(this.auctionId);

            if (!this.auction) {
                throw new Error('Auction not found');
            }

            this.bidAmount = this.auction.currentBid + this.auction.minIncrement;
            this.renderAuction();
            this.startTimer();
            this.hideLoading();
        } catch (error) {
            console.error('Error loading auction:', error);
            Utils.showToast('Auction not found', 'error');
            setTimeout(() => {
                window.location.href = '/auction-list';
            }, 2000);
        }
    }

    renderAuction() {
        this.renderBreadcrumb();
        this.renderAuctionHeader();
        this.renderAuctionDetails();
        this.renderBidSection();
        this.renderBidHistory();
        this.renderSellerInfo();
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
                    <a href="/auction-list">Auctions</a>
                    <span>/</span>
                    <span>${this.auction.title}</span>
                </nav>
            </div>
        `;
    }

    renderAuctionHeader() {
        const header = document.getElementById('auctionHeader');
        if (!header) return;

        const isEnded = new Date(this.auction.endDate) < new Date();

        header.innerHTML = `
            <div class="auction-header-container">
                <div class="auction-images">
                    <div class="auction-main-image">
                        <img src="${this.auction.images[0]}" alt="${this.auction.title}" id="mainAuctionImage">
                        <div class="auction-status-badge ${isEnded ? 'ended' : 'live'}">
                            ${isEnded ? '⏰ Ended' : '🔴 Live Auction'}
                        </div>
                    </div>
                    <div class="auction-thumbnails">
                        ${this.auction.images.map((img, index) => `
                            <img 
                                src="${img}" 
                                alt="Thumbnail ${index + 1}"
                                class="auction-thumbnail ${index === 0 ? 'active' : ''}"
                                data-index="${index}"
                            >
                        `).join('')}
                    </div>
                </div>

                <div class="auction-info">
                    <div class="auction-category-badge">${this.auction.category}</div>
                    <h1 class="auction-title">${this.auction.title}</h1>
                    
                    <div class="auction-seller-info">
                        <span>Seller:</span>
                        <strong>${this.auction.sellerName}</strong>
                        <span class="seller-rating">⭐ ${this.auction.sellerRating}</span>
                    </div>

                    <div class="auction-timer-section">
                        <h3>${isEnded ? 'Auction Ended' : 'Time Remaining'}</h3>
                        <div class="auction-timer" id="auctionTimer">
                            ${isEnded ? '<div class="timer-ended">This auction has ended</div>' : this.getTimeRemainingHTML()}
                        </div>
                    </div>

                    <div class="auction-bid-info">
                        <div class="bid-stats">
                            <div class="bid-stat">
                                <span class="stat-label">Current Bid</span>
                                <span class="stat-value current-bid">${Utils.formatCurrency(this.auction.currentBid)}</span>
                            </div>
                            <div class="bid-stat">
                                <span class="stat-label">Starting Bid</span>
                                <span class="stat-value">${Utils.formatCurrency(this.auction.startingBid)}</span>
                            </div>
                            <div class="bid-stat">
                                <span class="stat-label">Total Bids</span>
                                <span class="stat-value">${this.auction.bidCount}</span>
                            </div>
                            <div class="bid-stat">
                                <span class="stat-label">Min Increment</span>
                                <span class="stat-value">${Utils.formatCurrency(this.auction.minIncrement)}</span>
                            </div>
                        </div>
                    </div>

                    <div class="auction-actions">
                        <button class="btn btn-secondary" id="shareAuctionBtn">
                            🔗 Share
                        </button>
                        <button class="btn btn-outline" id="watchAuctionBtn">
                            👁️ Watch
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.setupImageGallery();
    }

    setupImageGallery() {
        const mainImage = document.getElementById('mainAuctionImage');
        const thumbnails = document.querySelectorAll('.auction-thumbnail');

        thumbnails.forEach(thumb => {
            thumb.addEventListener('click', () => {
                const index = parseInt(thumb.dataset.index);
                mainImage.src = this.auction.images[index];

                thumbnails.forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
            });
        });
    }

    renderAuctionDetails() {
        const detailsSection = document.getElementById('auctionDetails');
        if (!detailsSection) return;

        detailsSection.innerHTML = `
            <div class="auction-tabs">
                <button class="tab-btn active" data-tab="description">Description</button>
                <button class="tab-btn" data-tab="specifications">Specifications</button>
                <button class="tab-btn" data-tab="terms">Terms & Conditions</button>
            </div>

            <div class="auction-tab-content">
                <div class="tab-panel active" id="descriptionPanel">
                    <h3>Auction Description</h3>
                    <p>${this.auction.description}</p>
                    
                    <h4>Important Information:</h4>
                    <ul class="info-list">
                        <li>🔍 Inspection available by appointment</li>
                        <li>📦 Buyer responsible for pickup/shipping</li>
                        <li>💰 Payment required within 48 hours of auction end</li>
                        <li>✓ All sales are final</li>
                    </ul>
                </div>

                <div class="tab-panel" id="specificationsPanel">
                    <h3>Item Specifications</h3>
                    <table class="specifications-table">
                        ${Object.entries(this.auction.specifications).map(([key, value]) => `
                            <tr>
                                <th>${key}</th>
                                <td>${value}</td>
                            </tr>
                        `).join('')}
                    </table>
                </div>

                <div class="tab-panel" id="termsPanel">
                    <h3>Auction Terms & Conditions</h3>
                    <ul class="terms-list">
                        <li>All bids are binding and cannot be retracted</li>
                        <li>Winning bidder must complete payment within 48 hours</li>
                        <li>Items must be picked up within 7 days of payment</li>
                        <li>Buyer is responsible for all shipping/transportation costs</li>
                        <li>Items are sold "as-is" with no warranty</li>
                        <li>Seller reserves the right to cancel auction if reserve not met</li>
                        <li>Disputes will be handled according to platform policies</li>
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

    renderBidSection() {
        const bidSection = document.getElementById('bidSection');
        if (!bidSection) return;

        const isEnded = new Date(this.auction.endDate) < new Date();
        const isOwner = this.user && this.user.id === this.auction.sellerId;

        if (isEnded || isOwner) {
            bidSection.innerHTML = `
                <div class="bid-section-ended">
                    <h2>${isEnded ? 'Auction Ended' : 'Your Auction'}</h2>
                    <p>${isEnded ? 'This auction has ended. No more bids can be placed.' : 'You cannot bid on your own auction.'}</p>
                </div>
            `;
            return;
        }

        bidSection.innerHTML = `
            <div class="bid-section-container">
                <h2>Place Your Bid</h2>
                
                ${!this.user ? `
                    <div class="bid-login-required">
                        <p>Please login to place a bid</p>
                        <a href="login.html" class="btn btn-primary">Login to Bid</a>
                    </div>
                ` : `
                    <div class="bid-form">
                        <div class="bid-input-group">
                            <label for="bidAmount">Your Bid Amount</label>
                            <div class="bid-input-container">
                                <span class="currency-symbol">$</span>
                                <input 
                                    type="number" 
                                    id="bidAmount" 
                                    value="${this.bidAmount}"
                                    min="${this.auction.currentBid + this.auction.minIncrement}"
                                    step="${this.auction.minIncrement}"
                                    class="bid-input"
                                >
                            </div>
                            <small class="bid-help-text">
                                Minimum bid: ${Utils.formatCurrency(this.auction.currentBid + this.auction.minIncrement)}
                            </small>
                        </div>

                        <div class="quick-bid-buttons">
                            <button class="quick-bid-btn" data-amount="${this.auction.minIncrement}">
                                +${Utils.formatCurrency(this.auction.minIncrement)}
                            </button>
                            <button class="quick-bid-btn" data-amount="${this.auction.minIncrement * 2}">
                                +${Utils.formatCurrency(this.auction.minIncrement * 2)}
                            </button>
                            <button class="quick-bid-btn" data-amount="${this.auction.minIncrement * 5}">
                                +${Utils.formatCurrency(this.auction.minIncrement * 5)}
                            </button>
                        </div>

                        <div class="bid-confirmation">
                            <label>
                                <input type="checkbox" id="agreeTerms" required>
                                I agree to the auction terms and conditions
                            </label>
                        </div>

                        <button class="btn btn-primary btn-large" id="placeBidBtn">
                            🔨 Place Bid
                        </button>

                        <div class="auto-bid-section">
                            <h4>Auto Bid (Optional)</h4>
                            <p>Set a maximum bid and we'll automatically bid for you</p>
                            <div class="auto-bid-input">
                                <input 
                                    type="number" 
                                    id="maxBidAmount" 
                                    placeholder="Maximum bid amount"
                                    min="${this.auction.currentBid + this.auction.minIncrement}"
                                >
                                <button class="btn-outline" id="setAutoBidBtn">Set Auto Bid</button>
                            </div>
                        </div>
                    </div>
                `}
            </div>
        `;
    }

    renderBidHistory() {
        const historySection = document.getElementById('bidHistory');
        if (!historySection) return;

        historySection.innerHTML = `
            <h2>Bid History</h2>
            <div class="bid-history-container">
                ${this.auction.bids && this.auction.bids.length > 0 ? `
                    <table class="bid-history-table">
                        <thead>
                            <tr>
                                <th>Bidder</th>
                                <th>Bid Amount</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.auction.bids.map(bid => `
                                <tr>
                                    <td>
                                        <div class="bidder-info">
                                            <span class="bidder-avatar">${bid.userName.charAt(0)}</span>
                                            <span class="bidder-name">${this.maskUserName(bid.userName)}</span>
                                        </div>
                                    </td>
                                    <td class="bid-amount">${Utils.formatCurrency(bid.amount)}</td>
                                    <td class="bid-time">${Utils.formatRelativeTime(bid.time)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                ` : `
                    <p class="no-bids">No bids placed yet. Be the first to bid!</p>
                `}
            </div>
        `;
    }

    maskUserName(name) {
        // Mask username for privacy (show first 3 chars + ***)
        if (name.length <= 3) return name;
        return name.substring(0, 3) + '***';
    }

    renderSellerInfo() {
        const sellerSection = document.getElementById('sellerInfo');
        if (!sellerSection) return;

        sellerSection.innerHTML = `
            <h2>Seller Information</h2>
            <div class="seller-info-card">
                <div class="seller-avatar-large">${this.auction.sellerName.charAt(0)}</div>
                <div class="seller-details">
                    <h3>${this.auction.sellerName}</h3>
                    <div class="seller-rating-large">
                        ${this.renderStars(this.auction.sellerRating)}
                        <span>${this.auction.sellerRating} / 5.0</span>
                    </div>
                    <div class="seller-stats">
                        <div class="stat">
                            <strong>Active Auctions</strong>
                            <span>12</span>
                        </div>
                        <div class="stat">
                            <strong>Completed</strong>
                            <span>156</span>
                        </div>
                        <div class="stat">
                            <strong>Member Since</strong>
                            <span>2022</span>
                        </div>
                    </div>
                    <div class="seller-actions">
                        <button class="btn btn-outline" id="contactSellerBtn">
                            📧 Contact Seller
                        </button>
                        <a href="seller-profile.html?id=${this.auction.sellerId}" class="btn btn-secondary">
                            View Profile
                        </a>
                    </div>
                </div>
            </div>
        `;
    }

    attachEventListeners() {
        // Bid amount input
        const bidAmountInput = document.getElementById('bidAmount');
        bidAmountInput?.addEventListener('change', (e) => {
            this.bidAmount = parseFloat(e.target.value);
        });

        // Quick bid buttons
        const quickBidBtns = document.querySelectorAll('.quick-bid-btn');
        quickBidBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const increment = parseFloat(btn.dataset.amount);
                this.bidAmount += increment;
                if (bidAmountInput) {
                    bidAmountInput.value = this.bidAmount;
                }
            });
        });

        // Place bid button
        const placeBidBtn = document.getElementById('placeBidBtn');
        placeBidBtn?.addEventListener('click', () => {
            this.placeBid();
        });

        // Auto bid
        const setAutoBidBtn = document.getElementById('setAutoBidBtn');
        setAutoBidBtn?.addEventListener('click', () => {
            this.setAutoBid();
        });

        // Share auction
        const shareBtn = document.getElementById('shareAuctionBtn');
        shareBtn?.addEventListener('click', () => {
            this.shareAuction();
        });

        // Watch auction
        const watchBtn = document.getElementById('watchAuctionBtn');
        watchBtn?.addEventListener('click', () => {
            this.watchAuction();
        });

        // Contact seller
        const contactBtn = document.getElementById('contactSellerBtn');
        contactBtn?.addEventListener('click', () => {
            this.contactSeller();
        });
    }

    placeBid() {
        const agreeTerms = document.getElementById('agreeTerms');

        if (!agreeTerms?.checked) {
            Utils.showToast('Please agree to the terms and conditions', 'error');
            return;
        }

        const minBid = this.auction.currentBid + this.auction.minIncrement;

        if (this.bidAmount < minBid) {
            Utils.showToast(`Minimum bid is ${Utils.formatCurrency(minBid)}`, 'error');
            return;
        }

        Modal.confirm(
            'Confirm Your Bid',
            `Are you sure you want to bid ${Utils.formatCurrency(this.bidAmount)} on this auction?`,
            async () => {
                try {
                    // Show loading
                    Utils.showToast('Placing bid...', 'info');

                    // Call API to place bid
                    await API.placeBid(this.auctionId, this.bidAmount);

                    // Success
                    Utils.showToast('Bid placed successfully!', 'success');

                    // Reload auction data
                    await this.loadAuction();

                } catch (error) {
                    console.error('Error placing bid:', error);
                    Utils.showToast('Failed to place bid. Please try again.', 'error');
                }
            }
        );
    }

    setAutoBid() {
        const maxBidInput = document.getElementById('maxBidAmount');
        const maxBid = parseFloat(maxBidInput?.value || 0);

        if (maxBid < this.auction.currentBid + this.auction.minIncrement) {
            Utils.showToast('Maximum bid must be higher than current bid', 'error');
            return;
        }

        Modal.confirm(
            'Set Auto Bid',
            `Set maximum auto bid to ${Utils.formatCurrency(maxBid)}? We'll automatically bid for you up to this amount.`,
            () => {
                Utils.showToast('Auto bid set successfully!', 'success');
                maxBidInput.value = '';
            }
        );
    }

    shareAuction() {
        if (navigator.share) {
            navigator.share({
                title: this.auction.title,
                text: this.auction.description,
                url: window.location.href
            }).catch(err => console.log('Error sharing:', err));
        } else {
            navigator.clipboard.writeText(window.location.href);
            Utils.showToast('Link copied to clipboard!', 'success');
        }
    }

    watchAuction() {
        Utils.showToast('Auction added to watchlist!', 'success');
    }

    contactSeller() {
        const modal = new Modal({
            title: 'Contact Seller',
            content: `
                <form id="contactSellerForm" class="contact-form">
                    <div class="form-group">
                        <label for="contactMessage">Your Message</label>
                        <textarea id="contactMessage" rows="5" required placeholder="Ask about the item..."></textarea>
                    </div>
                    <div class="form-group">
                        <label for="contactEmail">Your Email</label>
                        <input type="email" id="contactEmail" required placeholder="your@email.com">
                    </div>
                </form>
            `,
            footerContent: `
                <button class="btn btn-secondary" id="modalCancel">Cancel</button>
                <button class="btn btn-primary" id="sendMessageBtn">Send Message</button>
            `
        });

        modal.open();

        document.getElementById('sendMessageBtn')?.addEventListener('click', () => {
            const form = document.getElementById('contactSellerForm');
            if (form.checkValidity()) {
                Utils.showToast('Message sent to seller!', 'success');
                modal.close();
            } else {
                form.reportValidity();
            }
        });
    }

    getTimeRemainingHTML() {
        const time = Utils.getTimeRemaining(this.auction.endDate);

        if (time.total <= 0) {
            return '<div class="timer-ended">Auction Ended</div>';
        }

        return `
            <div class="time-remaining">
                ${time.days > 0 ? `
                    <div class="time-unit">
                        <span class="time-value">${time.days}</span>
                        <span class="time-label">Days</span>
                    </div>
                ` : ''}
                <div class="time-unit">
                    <span class="time-value">${time.hours}</span>
                    <span class="time-label">Hours</span>
                </div>
                <div class="time-unit">
                    <span class="time-value">${time.minutes}</span>
                    <span class="time-label">Minutes</span>
                </div>
                <div class="time-unit">
                    <span class="time-value">${time.seconds}</span>
                    <span class="time-label">Seconds</span>
                </div>
            </div>
        `;
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            const timerElement = document.getElementById('auctionTimer');
            if (!timerElement) return;

            const time = Utils.getTimeRemaining(this.auction.endDate);

            if (time.total <= 0) {
                timerElement.innerHTML = '<div class="timer-ended">Auction Ended</div>';
                clearInterval(this.timerInterval);

                // Reload page to show ended state
                setTimeout(() => {
                    window.location.reload();
                }, 2000);
                return;
            }

            timerElement.innerHTML = this.getTimeRemainingHTML();
        }, 1000);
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
                    <p>Loading auction details...</p>
                </div>
            `;
        }
    }

    hideLoading() {
        // Content will replace loading
    }

    destroy() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        super.destroy();
    }
}

// Initialize auction page
new AuctionPage();
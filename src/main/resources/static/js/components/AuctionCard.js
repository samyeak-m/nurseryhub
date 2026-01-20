import { BaseComponent } from '../core/BaseComponent.js';
import { Utils } from '../core/Utils.js';

export class AuctionCard extends BaseComponent {
    constructor(auction) {
        super();
        this.auction = auction;
        this.timerInterval = null;
    }

    getBasePath() {
        const path = window.location.pathname;
        if (path.includes('/src/pages/')) {
            return './'; // Already in pages folder
        } else if (path.includes('/src/')) {
            return './pages/';
        }
        return './src/pages/';
    }

    render() {
        const basePath = this.getBasePath();
        const card = this.createElement('div', {
            className: 'card auction-card',
            dataset: { id: this.auction.id },
            style: 'cursor: pointer;'
        });

        const isEnded = new Date(this.auction.endDate) < new Date();

        card.innerHTML = `
            <div class="auction-status ${this.auction.status}">
                ${isEnded ? '⏰ Ended' : '🔴 Live'}
            </div>

            <div class="auction-image-container">
                <img 
                    src="${this.auction.images[0]}" 
                    alt="${this.auction.title}"
                    class="auction-image"
                    loading="lazy"
                />
            </div>

            <div class="card-content">
                <div class="auction-category">${this.auction.category}</div>
                
                <h3 class="auction-title">
                    <a href="auction?id=${this.auction.id}">${this.auction.title}</a>
                </h3>

                <div class="auction-seller">
                    <span>Seller:</span>
                    <strong>${this.auction.sellerName}</strong>
                    <span class="seller-rating">⭐ ${this.auction.sellerRating}</span>
                </div>

                <div class="auction-bid-info">
                    <div class="current-bid">
                        <span class="bid-label">Current Bid</span>
                        <span class="bid-amount">${Utils.formatCurrency(this.auction.currentBid)}</span>
                    </div>
                    <div class="bid-count">
                        ${this.auction.bidCount} bids
                    </div>
                </div>

                <div class="auction-timer" id="auctionTimer${this.auction.id}">
                    ${isEnded ? 'Auction Ended' : this.getTimeRemainingHTML()}
                </div>

                <div class="auction-actions">
                    ${!isEnded ? `
                        <a href="auction?id=${this.auction.id}" class="btn btn-primary">
                            Place Bid
                        </a>
                    ` : `
                        <button class="btn-secondary" disabled>
                            Auction Ended
                        </button>
                    `}
                    <a href="auction?id=${this.auction.id}" class="btn btn-outline">
                        View Details
                    </a>
                </div>
            </div>
        `;

        if (!isEnded) {
            this.startTimer(card);
        }

        this.attachCardEventListeners(card);
        return card;
    }

    attachCardEventListeners(card) {
        // Card click - navigate to auction detail
        card.addEventListener('click', (e) => {
            // Don't navigate if clicking on interactive elements
            if (!e.target.closest('button') && !e.target.closest('a')) {
                window.location.href = `/auction?id=${this.auction.id}`;
            }
        });

        // Prevent link and button clicks from bubbling
        const interactiveElements = card.querySelectorAll('a, button');
        interactiveElements.forEach(element => {
            element.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        });
    }

    getTimeRemainingHTML() {
        const time = Utils.getTimeRemaining(this.auction.endDate);

        if (time.total <= 0) {
            return '<div class="time-ended">Auction Ended</div>';
        }

        return `
            <div class="time-remaining">
                ${time.days > 0 ? `<div class="time-unit"><span>${time.days}</span><label>Days</label></div>` : ''}
                <div class="time-unit"><span>${time.hours}</span><label>Hours</label></div>
                <div class="time-unit"><span>${time.minutes}</span><label>Mins</label></div>
                <div class="time-unit"><span>${time.seconds}</span><label>Secs</label></div>
            </div>
        `;
    }

    startTimer(card) {
        const timerElement = card.querySelector(`#auctionTimer${this.auction.id}`);

        this.timerInterval = setInterval(() => {
            const time = Utils.getTimeRemaining(this.auction.endDate);

            if (time.total <= 0) {
                timerElement.innerHTML = '<div class="time-ended">Auction Ended</div>';
                clearInterval(this.timerInterval);
                return;
            }

            timerElement.innerHTML = this.getTimeRemainingHTML();
        }, 1000);
    }

    destroy() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        super.destroy();
    }
}
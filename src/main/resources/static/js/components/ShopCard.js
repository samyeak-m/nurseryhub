import { BaseComponent } from '../core/BaseComponent.js';
import { Utils } from '../core/Utils.js';

export class ShopCard extends BaseComponent {
    constructor(shop) {
        super();
        this.shop = shop;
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
            className: 'card shop-card',
            dataset: { id: this.shop.id },
            style: 'cursor: pointer;'
        });

        card.innerHTML = `
            <div class="shop-image-container">
                <img 
                    src="${this.shop.image || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23e8f5e9%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23558b2f%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3E%F0%9F%8F%AA Shop%3C/text%3E%3C/svg%3E'}" 
                    alt="${this.shop.name}"
                    class="shop-image"
                    loading="lazy"
                    onerror="if(this.src.indexOf('data:image/svg')===-1){this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23e8f5e9%22 width=%22300%22 height=%22300%22/%3E%3Ctext fill=%22%23558b2f%22 font-family=%22sans-serif%22 font-size=%2224%22 text-anchor=%22middle%22 x=%22150%22 y=%22150%22%3E%F0%9F%8F%AA Shop%3C/text%3E%3C/svg%3E';}"
                />
                ${this.shop.distance ? `
                    <div class="shop-distance">
                        📍 ${this.shop.distance} km
                    </div>
                ` : ''}
            </div>

            <div class="card-content">
                <h3 class="shop-title">
                    <a href="/shop-detail?id=${this.shop.id}">${this.shop.name}</a>
                </h3>
                
                <p class="shop-description">${this.shop.description || 'No description available'}</p>

                <div class="shop-rating">
                    ${this.renderStars(this.shop.rating || 0)}
                    <span class="rating-count">(${this.shop.reviews || this.shop.reviewCount || 0} reviews)</span>
                </div>

                ${this.shop.categories && this.shop.categories.length > 0 ? `
                    <div class="shop-categories">
                        ${this.shop.categories.slice(0, 3).map(cat => `
                            <span class="category-tag">${typeof cat === 'object' ? cat.name : cat}</span>
                        `).join('')}
                    </div>
                ` : ''}

                <div class="shop-actions">
                    <a href="/shop-detail?id=${this.shop.id}" class="btn btn-primary">
                        Visit Shop
                    </a>
                    ${this.shop.phone ? `
                        <a href="${Utils.createWhatsAppLink(this.shop.phone, `Hi, I'm interested in ${this.shop.name}`)}" 
                           class="btn btn-secondary btn-whatsapp" 
                           target="_blank">
                            💬 WhatsApp
                        </a>
                    ` : ''}
                </div>
            </div>
        `;

        this.attachCardEventListeners(card);
        return card;
    }

    attachCardEventListeners(card) {
        // Card click - navigate to shop detail
        card.addEventListener('click', (e) => {
            // Don't navigate if clicking on interactive elements
            if (!e.target.closest('button') && !e.target.closest('a')) {
                window.location.href = `/shop-detail?id=${this.shop.id}`;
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

    renderStars(rating) {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

        let stars = '';
        for (let i = 0; i < fullStars; i++) stars += '⭐';
        if (hasHalfStar) stars += '✨';
        for (let i = 0; i < emptyStars; i++) stars += '☆';

        return `<span class="stars">${stars}</span> <span class="rating-value">${rating}</span>`;
    }
}
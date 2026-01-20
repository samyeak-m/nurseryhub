import { BaseComponent } from '../core/BaseComponent.js';

export class Slider extends BaseComponent {
    constructor(elementId, options = {}) {
        super(elementId);
        this.options = {
            autoPlay: true,
            interval: 5000,
            showDots: true,
            showArrows: true,
            ...options
        };
        this.currentSlide = 0;
        this.slides = [];
        this.autoPlayInterval = null;
        this.init();
    }

    init() {
        if (!this.element) return;
        this.slides = this.options.slides || this.getDefaultSlides();
        this.render(this.getTemplate());
        this.attachEventListeners();
        if (this.options.autoPlay) {
            this.startAutoPlay();
        }
    }

    getDefaultSlides() {
        return [
            {
                image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1920',
                title: 'Welcome to Agricultural Marketplace',
                description: 'Your one-stop destination for all farming needs',
                cta: { text: 'Shop Now', link: 'pages/shop.html' }
            },
            {
                image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1920',
                title: 'Fresh Organic Products',
                description: 'Quality seeds and supplies from trusted sellers',
                cta: { text: 'Browse Products', link: 'pages/shop.html' }
            },
            {
                image: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=1920',
                title: 'Live Auctions',
                description: 'Bid on premium agricultural equipment',
                cta: { text: 'View Auctions', link: 'pages/auction.html' }
            }
        ];
    }

    getTemplate() {
        return `
            <div class="slider-container">
                <div class="slider-wrapper">
                    ${this.slides.map((slide, index) => `
                        <div class="slide ${index === 0 ? 'active' : ''}" data-index="${index}">
                            <img src="${slide.image}" alt="${slide.title}" class="slide-image">
                            <div class="slide-overlay"></div>
                            <div class="slide-content">
                                <h2 class="slide-title">${slide.title}</h2>
                                <p class="slide-description">${slide.description}</p>
                                ${slide.cta ? `
                                    <a href="${slide.cta.link}" class="slide-cta">
                                        ${slide.cta.text}
                                    </a>
                                ` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>

                ${this.options.showArrows ? `
                    <button class="slider-arrow slider-prev" id="sliderPrev">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M15 18l-6-6 6-6"/>
                        </svg>
                    </button>
                    <button class="slider-arrow slider-next" id="sliderNext">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M9 18l6-6-6-6"/>
                        </svg>
                    </button>
                ` : ''}

                ${this.options.showDots ? `
                    <div class="slider-dots" id="sliderDots">
                        ${this.slides.map((_, index) => `
                            <button class="slider-dot ${index === 0 ? 'active' : ''}" data-index="${index}"></button>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }

    attachEventListeners() {
        // Previous button
        const prevBtn = this.$('#sliderPrev');
        prevBtn?.addEventListener('click', () => {
            this.prevSlide();
            this.resetAutoPlay();
        });

        // Next button
        const nextBtn = this.$('#sliderNext');
        nextBtn?.addEventListener('click', () => {
            this.nextSlide();
            this.resetAutoPlay();
        });

        // Dot navigation
        const dots = this.$$('.slider-dot');
        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const index = parseInt(dot.dataset.index);
                this.goToSlide(index);
                this.resetAutoPlay();
            });
        });

        // Touch/swipe support
        let touchStartX = 0;
        let touchEndX = 0;

        this.element.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        });

        this.element.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            this.handleSwipe();
        });

        const handleSwipe = () => {
            if (touchEndX < touchStartX - 50) {
                this.nextSlide();
                this.resetAutoPlay();
            }
            if (touchEndX > touchStartX + 50) {
                this.prevSlide();
                this.resetAutoPlay();
            }
        };

        this.handleSwipe = handleSwipe;

        // Pause on hover
        this.element.addEventListener('mouseenter', () => {
            this.stopAutoPlay();
        });

        this.element.addEventListener('mouseleave', () => {
            if (this.options.autoPlay) {
                this.startAutoPlay();
            }
        });
    }

    goToSlide(index) {
        const slides = this.$$('.slide');
        const dots = this.$$('.slider-dot');

        slides[this.currentSlide]?.classList.remove('active');
        dots[this.currentSlide]?.classList.remove('active');

        this.currentSlide = index;

        slides[this.currentSlide]?.classList.add('active');
        dots[this.currentSlide]?.classList.add('active');
    }

    nextSlide() {
        const nextIndex = (this.currentSlide + 1) % this.slides.length;
        this.goToSlide(nextIndex);
    }

    prevSlide() {
        const prevIndex = (this.currentSlide - 1 + this.slides.length) % this.slides.length;
        this.goToSlide(prevIndex);
    }

    startAutoPlay() {
        this.autoPlayInterval = setInterval(() => {
            this.nextSlide();
        }, this.options.interval);
    }

    stopAutoPlay() {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
    }

    resetAutoPlay() {
        this.stopAutoPlay();
        if (this.options.autoPlay) {
            this.startAutoPlay();
        }
    }

    destroy() {
        super.destroy();
        this.stopAutoPlay();
    }
}
import { BaseComponent } from '../core/BaseComponent.js';

export class Footer extends BaseComponent {
    constructor() {
        super();
        this.init();
    }

    init() {
        this.createFooter();
    }

    createFooter() {
        const footer = this.createElement('footer', { className: 'footer', id: 'footer' });

        footer.innerHTML = `
            <div class="container">
                <div class="footer-content">
                    <div class="footer-section">
                        <h3>🌱 AgroHub</h3>
                        <p>Your trusted agricultural marketplace connecting farmers, buyers, and suppliers worldwide.</p>
                        <div class="social-links">
                            <a href="#" aria-label="Facebook"><i class="social-icon">📘</i></a>
                            <a href="#" aria-label="Twitter"><i class="social-icon">🐦</i></a>
                            <a href="#" aria-label="Instagram"><i class="social-icon">📷</i></a>
                            <a href="#" aria-label="LinkedIn"><i class="social-icon">💼</i></a>
                        </div>
                    </div>

                    <div class="footer-section">
                        <h4>Quick Links</h4>
                        <ul>
                            <li><a href="../index.html">Home</a></li>
                            <li><a href="shop.html">Shop</a></li>
                            <li><a href="auction.html">Auctions</a></li>
                            <li><a href="information.html">Information</a></li>
                            <li><a href="about.html">About Us</a></li>
                        </ul>
                    </div>

                    <div class="footer-section">
                        <h4>For Sellers</h4>
                        <ul>
                            <li><a href="seller-register.html">Become a Seller</a></li>
                            <li><a href="seller-dashboard.html">Seller Dashboard</a></li>
                            <li><a href="auction-seller.html">Create Auction</a></li>
                            <li><a href="shop-management.html">Manage Shop</a></li>
                        </ul>
                    </div>

                    <div class="footer-section">
                        <h4>Support</h4>
                        <ul>
                            <li><a href="contact.html">Contact Us</a></li>
                            <li><a href="faq.html">FAQ</a></li>
                            <li><a href="terms.html">Terms & Conditions</a></li>
                            <li><a href="privacy.html">Privacy Policy</a></li>
                        </ul>
                    </div>

                    <div class="footer-section">
                        <h4>Contact Info</h4>
                        <ul class="contact-info">
                            <li>📧 info@agrimarket.com</li>
                            <li>📞 +977 (234) 567-8900</li>
                            <li>📍 123 Farm Road, Agriculture City</li>
                            <li>⏰ Mon-Sat: 9AM - 6PM</li>
                        </ul>
                    </div>
                </div>

                <div class="footer-bottom">
                    <p>&copy; ${new Date().getFullYear()} Agricultural Marketplace. All rights reserved.</p>
                    <div class="footer-links">
                        <a href="sitemap.html">Sitemap</a>
                        <span>|</span>
                        <a href="accessibility.html">Accessibility</a>
                        <span>|</span>
                        <a href="cookies.html">Cookie Policy</a>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(footer);
    }
}
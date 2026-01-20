import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import State from '../../core/State.js';

class AboutPage extends BaseComponent {
    constructor() {
        super();
        this.init();
    }

    init() {
        // Initialize theme
        State.initTheme();

        // Initialize components
        new Navbar();
        new Footer();

        // Add animations
        this.addScrollAnimations();
    }

    addScrollAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.value-card, .stat-box, .team-member').forEach(el => {
            observer.observe(el);
        });
    }
}

// Initialize about page
new AboutPage();
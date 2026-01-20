import { BaseComponent } from '../../core/BaseComponent.js';

import State from '../../core/State.js';
import API from '../../core/API.js';
import { Utils } from '../../core/Utils.js';

class LoginPage extends BaseComponent {
    constructor() {
        super();
        this.init();
    }

    init() {
        // Check if already logged in


        // Initialize components


        this.renderPage();
    }

    renderPage() {
        const main = document.querySelector('main');
        if (!main) return;

        main.innerHTML = `
            <section class="auth-section">
                <div class="auth-container">
                    <div class="auth-layout two-column">
                        <!-- Left Side - Login Form -->
                        <div class="auth-card">
                            <div class="auth-header">
                                <span class="auth-logo">🌱</span>
                                <h1>AgroHub</h1>
                                <h2>Welcome Back!</h2>
                                <p>Sign in to continue to your account</p>
                            </div>

                            <form class="auth-form" id="loginForm">
                                <div class="form-group">
                                    <label for="email">📧 Email Address</label>
                                    <input 
                                        type="email" 
                                        id="email" 
                                        placeholder="your@email.com"
                                        required
                                    >
                                </div>

                                <div class="form-group">
                                    <label for="password">🔒 Password</label>
                                    <div class="form-input-wrapper">
                                        <input 
                                            type="password" 
                                            id="password" 
                                            placeholder="Enter your password"
                                            required
                                        >
                                        <button type="button" class="password-toggle" id="passwordToggle">
                                            👁️
                                        </button>
                                    </div>
                                </div>

                                <div class="form-options">
                                    <label class="remember-me">
                                        <input type="checkbox" id="rememberMe">
                                        <span>Remember me</span>
                                    </label>
                                    <a href="#" class="forgot-password">Forgot password?</a>
                                </div>

                                <button type="submit" class="btn btn-primary" id="loginBtn">
                                    Sign In ➜
                                </button>
                            </form>

                            <div class="auth-divider">
                                <span>Or continue with</span>
                            </div>

                            <div class="social-login">
                                <button class="social-login-btn google" id="googleLogin">
                                    <img src="https://www.google.com/favicon.ico" alt="Google" />
                                    <span>Google</span>
                                </button>
                                <button class="social-login-btn facebook" id="facebookLogin">
                                    <img src="https://www.facebook.com/favicon.ico" alt="Facebook" />
                                    <span>Facebook</span>
                                </button>
                            </div>

                            <div class="auth-footer">
                                <p>Don't have an account? <a href="/register">Create one</a></p>
                            </div>

                            <div class="demo-credentials">
                                <h4>🎯 Demo Credentials</h4>
                                <p><strong>Buyer:</strong> test@example.com / password</p>
                                <p><strong>Seller:</strong> seller@example.com / password</p>
                            </div>
                        </div>

                        <!-- Right Side - Benefits -->
                        <div class="auth-benefits">
                            <h2>Join Our Agricultural Community</h2>
                            <p>Access thousands of products and connect with farmers worldwide</p>

                            <div class="benefit-item">
                                <div class="benefit-icon">🛒</div>
                                <div class="benefit-content">
                                    <h3>Easy Shopping</h3>
                                    <p>Browse and purchase from multiple verified agricultural shops with secure payment</p>
                                </div>
                            </div>

                            <div class="benefit-item">
                                <div class="benefit-icon">🔨</div>
                                <div class="benefit-content">
                                    <h3>Live Auctions</h3>
                                    <p>Participate in real-time auctions for premium equipment and produce</p>
                                </div>
                            </div>

                            <div class="benefit-item">
                                <div class="benefit-icon">📚</div>
                                <div class="benefit-content">
                                    <h3>Expert Knowledge</h3>
                                    <p>Access agricultural information, guides, and best practices from experts</p>
                                </div>
                            </div>

                            <div class="benefit-item">
                                <div class="benefit-icon">🤝</div>
                                <div class="benefit-content">
                                    <h3>Community</h3>
                                    <p>Connect with farmers, buyers, and agricultural experts worldwide</p>
                                </div>
                            </div>

                            <div class="stats-row">
                                <div class="stat-box">
                                    <strong>10,000+</strong>
                                    <span>Active Users</span>
                                </div>
                                <div class="stat-box">
                                    <strong>5,000+</strong>
                                    <span>Products</span>
                                </div>
                                <div class="stat-box">
                                    <strong>500+</strong>
                                    <span>Verified Sellers</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        `;

        this.attachEventListeners();
    }

    attachEventListeners() {
        const loginForm = document.getElementById('loginForm');
        const passwordToggle = document.getElementById('passwordToggle');
        const googleLogin = document.getElementById('googleLogin');
        const facebookLogin = document.getElementById('facebookLogin');
        const forgotPasswordLink = document.querySelector('.forgot-password');

        loginForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        passwordToggle?.addEventListener('click', () => {
            const passwordInput = document.getElementById('password');
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                passwordToggle.textContent = '🙈';
            } else {
                passwordInput.type = 'password';
                passwordToggle.textContent = '👁️';
            }
        });

        googleLogin?.addEventListener('click', () => this.handleSocialLogin('google'));
        facebookLogin?.addEventListener('click', () => this.handleSocialLogin('facebook'));

        forgotPasswordLink?.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleForgotPassword();
        });
    }

    async handleLogin() {
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        if (!email || !password) {
            alert('Please fill in all fields');
            return;
        }

        try {
            const loginBtn = document.getElementById('loginBtn');
            loginBtn.disabled = true;
            loginBtn.textContent = 'Signing in...';

            const creds = { email, password };

            // encrypt credentials
            const encResp = await fetch('/api/secure/encrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(creds),
                credentials: 'include'
            });
            if (!encResp.ok) throw new Error('Encryption failed');
            const encJson = await encResp.json();

            // send encrypted payload to auth/login with credentials included so session cookie is set
            const loginResp = await fetch('/api/users/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: encJson.ciphertext }),
                credentials: 'include'
            });

            if (!loginResp.ok) {
                const err = await loginResp.json().catch(() => ({ error: 'Login failed' }));
                alert(err.error || 'Login failed');
                loginBtn.disabled = false;
                loginBtn.textContent = 'Sign In ➜';
                return;
            }

            const loginPayload = await loginResp.json();
            // decrypt server response
            const decryptResp = await fetch('/api/secure/decrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ciphertext: loginPayload.data }),
                credentials: 'include'
            });
            const userJson = await decryptResp.json();

            State.setUser(userJson);
            alert('Login successful');
            // redirect to app root (adjust if your home page is a different mapped route)
            const role = (userJson.role || '').toString().toLowerCase();
            if (role === 'seller') {
                window.location.href = '/seller-dashboard';
            } else {
                window.location.href = '/';
            }

        } catch (error) {
            alert(error.message || 'Login failed');
            const loginBtn = document.getElementById('loginBtn');
            loginBtn.disabled = false;
            loginBtn.textContent = 'Sign In ➜';
        }
    }

    handleSocialLogin(provider) {
        alert(`${provider} login coming soon!`);
    }

    async handleForgotPassword() {
        window.location.href = '/forgot-password';
    }
}

// Initialize login page
new LoginPage();
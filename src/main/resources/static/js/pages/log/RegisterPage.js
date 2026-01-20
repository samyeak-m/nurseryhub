import { BaseComponent } from '../../core/BaseComponent.js';

import State from '../../core/State.js';
import API from '../../core/API.js';
import { Utils } from '../../core/Utils.js';

class RegisterPage extends BaseComponent {
    constructor() {
        super();
        this.userType = 'buyer';
        this.init();
    }

    init() {
        const user = State.getUser();
        this.renderPage();
    }

    // Helper function for decryption
    async decryptPayload(encrypted) {
        const res = await fetch('/api/secure/decrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ciphertext: encrypted.data })
        });
        if (!res.ok) throw new Error('Decryption failed');
        return await res.json();
    }

    // Password strength validation function
    isPasswordStrong(password) {
        // Check for at least 8 characters, one uppercase, one lowercase, one digit, one special character
        const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
        return strongPasswordRegex.test(password);
    }

    renderPage() {
        const main = document.querySelector('main');
        if (!main) return;

        main.innerHTML = `
            <section class="auth-section">
                <div class="auth-container">
                    <div class="auth-layout single-column">
                        <div class="auth-card">
                            <div class="auth-header">
                                <span class="auth-logo">🌱</span>
                                <h1>Create Your Account</h1>
                                <p>Join our agricultural marketplace community</p>
                            </div>

                            <!-- User Type Selection -->
                            <div class="user-type-selection">
                                <label class="user-type-card active" data-type="buyer">
                                    <input type="radio" name="userType" value="buyer" checked>
                                    <span class="user-type-icon">🛒</span>
                                    <h3>Buyer</h3>
                                    <p>Purchase products and bid</p>
                                </label>
                                <label class="user-type-card" data-type="seller">
                                    <input type="radio" name="userType" value="seller">
                                    <span class="user-type-icon">🏪</span>
                                    <h3>Seller</h3>
                                    <p>Sell products and create auctions</p>
                                </label>
                            </div>

                            <form class="auth-form" id="registerForm">
                                <!-- Name Fields -->
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="firstName">First Name <span class="required">*</span></label>
                                        <input type="text" id="firstName" placeholder="John" required>
                                    </div>
                                    <div class="form-group">
                                        <label for="lastName">Last Name <span class="required">*</span></label>
                                        <input type="text" id="lastName" placeholder="Doe" required>
                                    </div>
                                </div>

                                <!-- Email & Phone -->
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="email">📧 Email <span class="required">*</span></label>
                                        <input type="email" id="email" placeholder="your@email.com" required>
                                    </div>
                                    <div class="form-group">
                                        <label for="phone">📱 Phone <span class="required">*</span></label>
                                        <input type="tel" id="phone" placeholder="+1 (555) 123-4567" required>
                                    </div>
                                </div>

                                <!-- Address -->
                                <div class="form-group">
                                    <label for="address">🏠 Address</label>
                                    <input type="text" id="address" placeholder="Your address (optional)">
                                </div>

                                <!-- Password Fields -->
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="password">🔒 Password <span class="required">*</span></label>
                                        <div class="form-input-wrapper">
                                            <input type="password" id="password" placeholder="Min. 8 characters, include uppercase, lowercase, digit, special char (!@#$%^&*)" required minlength="8">
                                            <button type="button" class="password-toggle" id="passwordToggle">👁️</button>
                                        </div>
                                        <div class="password-strength" id="passwordStrength">
                                            <div class="strength-bar"></div>
                                            <div class="strength-bar"></div>
                                            <div class="strength-bar"></div>
                                            <div class="strength-bar"></div>
                                        </div>
                                    </div>
                                    <div class="form-group">
                                        <label for="confirmPassword">🔒 Confirm Password <span class="required">*</span></label>
                                        <input type="password" id="confirmPassword" placeholder="Re-enter password" required>
                                    </div>
                                </div>

                                <!-- Agreements -->
                                <div class="checkbox-group">
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="agreeTerms" required>
                                        <span>I agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a></span>
                                    </label>
                                    <label class="checkbox-label">
                                        <input type="checkbox" id="subscribe">
                                        <span>Subscribe to newsletter for updates and tips</span>
                                    </label>
                                </div>

                                <button type="submit" class="btn btn-primary" id="registerBtn">Create Account</button>
                            </form>

                            <div class="auth-divider">
                                <span>OR</span>
                            </div>

                            <div class="social-login">
                                <button class="social-login-btn google" id="googleRegister">
                                    <img src="https://www.google.com/favicon.ico" alt="Google" />
                                    <span>Google</span>
                                </button>
                                <button class="social-login-btn facebook" id="facebookRegister">
                                    <img src="https://www.facebook.com/favicon.ico" alt="Facebook" />
                                    <span>Facebook</span>
                                </button>
                            </div>

                            <div class="auth-footer">
                                <p>Already have an account? <a href="/login">Sign in</a></p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        `;

        this.attachEventListeners();
    }

    attachEventListeners() {
        const registerForm = document.getElementById('registerForm');
        const passwordInput = document.getElementById('password');
        const passwordToggle = document.getElementById('passwordToggle');
        const userTypeCards = document.querySelectorAll('.user-type-card');

        userTypeCards.forEach(card => {
            card.addEventListener('click', () => {
                userTypeCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                this.userType = card.dataset.type;
                card.querySelector('input').checked = true;
            });
        });

        passwordInput?.addEventListener('input', (e) => {
            this.updatePasswordStrength(e.target.value);
        });

        passwordToggle?.addEventListener('click', () => {
            const confirmPasswordInput = document.getElementById('confirmPassword');
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                confirmPasswordInput.type = 'text';
                passwordToggle.textContent = '🙈';
            } else {
                passwordInput.type = 'password';
                confirmPasswordInput.type = 'password';
                passwordToggle.textContent = '👁️';
            }
        });

        registerForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        document.getElementById('googleRegister')?.addEventListener('click', () => this.handleSocialLogin('google'));
        document.getElementById('facebookRegister')?.addEventListener('click', () => this.handleSocialLogin('facebook'));
    }

    updatePasswordStrength(password) {
        const strengthBars = document.querySelectorAll('.strength-bar');
        let strength = 0;

        if (password.length >= 8) strength++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        if (/[0-9]/.test(password)) strength++;
        if (/[!@#$%^&*]/.test(password)) strength++;

        strengthBars.forEach((bar, index) => {
            bar.classList.remove('active', 'weak', 'medium', 'strong');
            if (index < strength) {
                bar.classList.add('active');
                if (strength <= 2) bar.classList.add('weak');
                else if (strength === 3) bar.classList.add('medium');
                else bar.classList.add('strong');
            }
        });
    }

    async handleRegister() {
        const firstName = document.getElementById('firstName').value;
        const lastName = document.getElementById('lastName').value;
        const email = document.getElementById('email').value;
        const phone = document.getElementById('phone').value;
        const address = document.getElementById('address').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const agreeTerms = document.getElementById('agreeTerms').checked;

        if (!agreeTerms) {
            alert('Please agree to terms and conditions');
            return;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return;
        }

        if (!this.isPasswordStrong(password)) {
            alert('Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one digit, and one special character (!@#$%^&*).');
            return;
        }

        try {
            const registerBtn = document.getElementById('registerBtn');
            registerBtn.disabled = true;
            registerBtn.textContent = 'Creating account...';

            const fullName = `${firstName} ${lastName}`.trim();
            const userData = {
                fullName,
                email,
                phone,
                address,
                password,
                role: this.userType.toUpperCase()
            };

            // Encrypt userData
            const encResp = await fetch('/api/secure/encrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
                credentials: 'include'
            });
            if (!encResp.ok) throw new Error('Encryption failed');
            const encJson = await encResp.json();

            // Send encrypted payload to /api/users
            const registerResp = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: encJson.ciphertext }),
                credentials: 'include'
            });

            if (!registerResp.ok) {
                const encrypted = await registerResp.json();
                const err = await this.decryptPayload(encrypted);
                let errorMessage = err.error || 'Registration failed';

                // Improve error handling for specific cases
                if (errorMessage.includes('Email already exists')) {
                    errorMessage = 'This email is already registered. Please try logging in instead or use a different email.';
                } else if (errorMessage.includes('Password is required')) {
                    errorMessage = 'Password is required and cannot be empty.';
                } else if (errorMessage.includes('Invalid payload')) {
                    errorMessage = 'Invalid registration data. Please check your inputs.';
                }

                alert(errorMessage);
                registerBtn.disabled = false;
                registerBtn.textContent = 'Create Account';
                return;
            }

            // Decrypt server response if needed (though for registration, you might not need the user data)
            const registerPayload = await registerResp.json();
            // If the response has encrypted data, decrypt it
            // const decryptResp = await fetch('/api/secure/decrypt', {
            //     method: 'POST',
            //     headers: { 'Content-Type': 'application/json' },
            //     body: JSON.stringify({ ciphertext: registerPayload.data }),
            //     credentials: 'include'
            // });
            // const userJson = await decryptResp.json();

            alert('Registration successful! Please check your email to verify your account.');
            setTimeout(() => window.location.href = '/login', 1000);
        } catch (error) {
            alert(error.message || 'Registration failed');
            const registerBtn = document.getElementById('registerBtn');
            registerBtn.disabled = false;
            registerBtn.textContent = 'Create Account';
        }
    }

    handleSocialLogin(provider) {
        alert(`${provider} registration coming soon!`);
    }
}

new RegisterPage();
import { BaseComponent } from '../../core/BaseComponent.js';

class ForgotPasswordPage extends BaseComponent {
    constructor() {
        super();
        this.init();
    }

    init() {
        this.renderPage();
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
                                <h1>AgroHub</h1>
                                <h2>Forgot Your Password?</h2>
                                <p>Enter your email address and we'll send you a link to reset your password</p>
                            </div>

                            <form class="auth-form" id="forgotPasswordForm">
                                <div class="form-group">
                                    <label for="email">📧 Email Address</label>
                                    <input type="email" id="email" placeholder="your@email.com" required>
                                </div>

                                <button type="submit" class="btn-primary" id="forgotPasswordBtn">
                                    Send Reset Link ➜
                                </button>
                            </form>

                            <div class="auth-footer">
                                <p>Remember your password? <a href="/login">Back to Login</a></p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        `;

        this.attachEventListeners();
    }

    attachEventListeners() {
        const forgotPasswordForm = document.getElementById('forgotPasswordForm');
        forgotPasswordForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleForgotPassword();
        });
    }

    async handleForgotPassword() {
        const email = document.getElementById('email').value;

        if (!email || !email.trim()) {
            alert('Please enter your email address');
            return;
        }

        const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');
        forgotPasswordBtn.disabled = true;
        forgotPasswordBtn.textContent = 'Sending...';

        try {
            const data = { email };

            // Encrypt the data
            const encResp = await fetch('/api/secure/encrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
                credentials: 'include'
            });
            if (!encResp.ok) throw new Error('Encryption failed');
            const encJson = await encResp.json();

            // Send encrypted payload
            const response = await fetch('/api/users/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: encJson.ciphertext }),
                credentials: 'include'
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({ error: 'Failed to send reset email' }));
                // Decrypt error response if needed
                const decryptResp = await fetch('/api/secure/decrypt', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ciphertext: err.data || err.error }),
                    credentials: 'include'
                });
                const errorJson = await decryptResp.json();
                alert(errorJson.error || 'Failed to send reset email');
            } else {
                const result = await response.json();
                // Decrypt success response
                const decryptResp = await fetch('/api/secure/decrypt', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ciphertext: result.data }),
                    credentials: 'include'
                });
                const successJson = await decryptResp.json();
                alert(successJson.message);
                // Redirect to login page
                setTimeout(() => window.location.href = '/login', 2000);
            }

        } catch (error) {
            alert('Error: ' + error.message);
        } finally {
            forgotPasswordBtn.disabled = false;
            forgotPasswordBtn.textContent = 'Send Reset Link ➜';
        }
    }
}

// Initialize forgot password page
new ForgotPasswordPage();
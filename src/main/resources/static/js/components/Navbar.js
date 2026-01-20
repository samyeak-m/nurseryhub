import API from '../core/API.js';
import { BaseComponent } from '../core/BaseComponent.js';
import State from '../core/State.js';
import { Utils } from '../core/Utils.js';

export class Navbar extends BaseComponent {
    constructor() {
        super();
        this.user = State.getUser();
        this.cartCount = State.getCartItemCount();
        this.init();
        this.subscribeToState();
        this.avatarRemoved = false;
        this.selectedAvatarFile = null;
    }

    init() {
        this.createNavbar();
        this.attachEventListeners();
        this.setActiveLink();
    }

    subscribeToState() {
        State.subscribe((oldState, newState) => {
            try {
                if (oldState.cart.items.length !== newState.cart.items.length) {
                    this.updateCartCount(newState.cart.items.length);
                }
                if (oldState.user !== newState.user) {
                    this.user = newState.user;
                    this.updateUserSection();
                }
            } catch (err) {
                console.error('Navbar state subscription error:', err);
            }
        });
    }

    createNavbar() {
        const nav = this.createElement('nav', { className: 'navbar', id: 'navbar' });

        nav.innerHTML = `
            <div class="container">
                <div class="nav-brand">
                    <a href="/">
                        <h1>🌱 AgroHub</h1>
                    </a>
                </div>
                
                <div class="nav-search">
                    <input type="text" id="navSearch" placeholder="Search products, shops, info..." />
                    <button class="search-btn" id="navSearchBtn">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                    </button>
                </div>

                <ul class="nav-menu" id="navMenu">
                    <li><a href="/" data-page="home">Home</a></li>
                    <li><a href="/products" data-page="products">Products</a></li>
                    <li><a href="/shop" data-page="shop">Shops</a></li>
                    <li><a href="/auction-list" data-page="auction">Auction</a></li>
                    <li><a href="/information" data-page="information">Information</a></li>
                    <li><a href="/about" data-page="about">About</a></li>
                    <li class="nav-cart">
                        <a href="/cart" class="cart-link">
                            🛒 <span class="cart-count" id="cartCount">${this.cartCount}</span>
                        </a>
                    </li>
                    ${this.getUserMenuHTML()}
                </ul>

                <div class="hamburger" id="hamburger">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;

        const navbarContainer = document.getElementById('navbar');
        if (navbarContainer) {
            try {
                navbarContainer.replaceWith(nav);
            } catch (err) {
                navbarContainer.innerHTML = '';
                navbarContainer.appendChild(nav);
            }
        } else {
            document.body.insertBefore(nav, document.body.firstChild);
        }
    }

    getUserMenuHTML() {
        if (this.user) {
            const role = (this.user.role || '').toString().toLowerCase();
            const displayName = (this.user.fullName || this.user.name || 'User');
            return `
                <li class="nav-user">
<div class="dropdown-backdrop"></div>
<a href="#" class="user-link">
    <span class="user-avatar">
        ${this.user && this.user.avatar
                    ? `<img src="${this.user.avatar}" alt="${displayName}" class="avatar-img" />`
                    : displayName.charAt(0).toUpperCase()}
    </span>
    <span class="user-name">${displayName}</span>
</a>
                    <div class="user-dropdown">
                        <a href="#" class="user-action" id="dropdownProfile">Profile</a>
                        <a href="#" class="user-action" id="dropdownChangePassword">Change Password</a>
                        ${role === 'buyer' ? `<a href="/my-orders" class="user-action">My Orders</a>` : ''}
                        ${role === 'seller' ? `<a href="/seller-dashboard" class="user-action">Dashboard</a>` : ''}
                        ${role === 'admin' ? `<a href="/superdashboard" class="user-action">Admin Panel</a>` : ''}
                        <a href="#" class="user-action" id="logoutBtn">Logout</a>
                    </div>
                </li>
            `;
        } else {
            return `
                <li><a href="/login" class="btn-login">Login</a></li>
                <li><a href="/register" class="btn-signup">Sign Up</a></li>
            `;
        }
    }

    setActiveLink() {
        const currentPath = window.location.pathname;
        const links = document.querySelectorAll('.nav-menu a');

        links.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href');
            if (href && (href === currentPath ||
                (currentPath === '/' && link.dataset.page === 'home'))) {
                link.classList.add('active');
            }
        });
    }

    attachEventListeners() {
        const hamburger = document.getElementById('hamburger');
        const navMenu = document.getElementById('navMenu');

        hamburger?.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        });

        const searchBtn = document.getElementById('navSearchBtn');
        const searchInput = document.getElementById('navSearch');

        searchBtn?.addEventListener('click', () => this.handleSearch());
        searchInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });

        const themeToggle = document.getElementById('themeToggle');
        const themeDropdown = document.getElementById('themeDropdown');

        themeToggle?.addEventListener('click', (e) => {
            e.stopPropagation();
            themeDropdown?.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.theme-selector')) {
                themeDropdown?.classList.remove('show');
            }
        });

        const themeButtons = themeDropdown?.querySelectorAll('button[data-theme]');
        themeButtons?.forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const selectedTheme = button.dataset.theme;
                State.setTheme(selectedTheme);

                themeButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                themeDropdown?.classList.remove('show');
                Utils.showToast(`Theme changed to ${button.textContent}`, 'success');
            });

            if (button.dataset.theme === State.getTheme()) {
                button.classList.add('active');
            }
        });

        // Delegated listener for logout, profile and orders
        document.body.addEventListener('click', (e) => {
            const target = e.target;
            if (!target) return;

            // Handle user dropdown toggle on click
            if (target.closest('.user-link')) {
                e.preventDefault();
                e.stopPropagation();
                const navUser = target.closest('.nav-user');
                if (navUser) {
                    // Toggle active class for click interaction
                    navUser.classList.toggle('active');
                }
                return;
            }

            // Handle backdrop click to close dropdown
            if (target.classList.contains('dropdown-backdrop')) {
                const navUser = document.querySelector('.nav-user');
                if (navUser) navUser.classList.remove('active');
                return;
            }

            // Handle dropdown actions (all links inside dropdown)
            if (target.closest('.user-action')) {
                const actionLink = target.closest('.user-action');
                const navUser = document.querySelector('.nav-user');

                // Close dropdown after a short delay to allow action to process
                setTimeout(() => {
                    if (navUser) navUser.classList.remove('active');
                }, 100);

                // Handle specific actions that need preventDefault
                if (actionLink.id === 'logoutBtn') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.handleLogout();
                    return;
                }

                if (actionLink.id === 'dropdownProfile') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.showProfileModal();
                    return;
                }

                if (actionLink.id === 'dropdownChangePassword') {
                    e.preventDefault();
                    e.stopPropagation();
                    this.showPasswordChangeModal();
                    return;
                }

                // For navigation links (My Orders, Dashboard, etc.), let them navigate naturally
                // The dropdown will close after the short delay
                return;
            }

            // Close dropdown when clicking outside
            if (!target.closest('.nav-user')) {
                const navUser = document.querySelector('.nav-user');
                if (navUser && navUser.classList.contains('active')) {
                    navUser.classList.remove('active');
                }
            }
        });
    }

    handleSearch() {
        const query = document.getElementById('navSearch')?.value.trim();
        if (query) {
            State.setState({ searchQuery: query });
            window.location.href = `/shop?search=${encodeURIComponent(query)}`;
        }
    }

    async handleLogout() {
        if (confirm('Are you sure you want to logout?')) {
            try {
                // Call backend to invalidate session
                const response = await fetch('/api/users/logout', {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    // Clear local state
                    State.logout();
                    // Redirect to home
                    window.location.href = '/';
                } else {
                    console.error('Logout failed on server');
                    // Still clear local state and redirect
                    State.logout();
                    window.location.href = '/';
                }
            } catch (error) {
                console.error('Logout error:', error);
                // Still clear local state and redirect even if request fails
                State.logout();
                window.location.href = '/';
            }
        }
    }

    updateCartCount(count) {
        const cartCount = document.getElementById('cartCount');
        if (cartCount) {
            cartCount.textContent = count;
            cartCount.style.display = count > 0 ? 'flex' : 'none';
        }
    }

    updateUserSection() {
        this.user = State.getUser();
        const navMenu = document.getElementById('navMenu');
        if (!navMenu) return;

        const existingUserLi =
            navMenu.querySelector('.nav-user') ||
            navMenu.querySelector('.btn-login')?.closest('li') ||
            navMenu.querySelector('.btn-signup')?.closest('li');

        const newUserHTML = this.getUserMenuHTML();

        if (existingUserLi) {
            existingUserLi.outerHTML = newUserHTML;
        } else {
            navMenu.insertAdjacentHTML('beforeend', newUserHTML);
        }
    }

    async showProfileModal() {
        const { Modal } = await import('./Modal.js');

        const modal = new Modal({
            title: 'Edit Profile',
            size: 'medium',
            content: `
                <form id="profileForm" class="profile-form">
                    <div class="form-group avatar-upload-group">
                        <label>Profile Picture</label>
                        <div class="avatar-upload-container">
                            <div class="avatar-preview-wrapper">
                                <div class="avatar-preview" id="avatarPreview">
                                    ${(this.user && this.user.avatar) ?
                    `<img src="${this.user.avatar}" alt="Avatar" id="avatarImage" />` :
                    `<div class="avatar-placeholder">${(this.user && (this.user.fullName || this.user.name) ? (this.user.fullName || this.user.name).charAt(0).toUpperCase() : 'U')}</div>`
                }
                                </div>
                                <div class="avatar-meta">
                                    <div class="avatar-name" id="avatarName">${this.user ? (this.user.fullName || this.user.name || '') : ''}</div>
                                </div>
                            </div>
                            <div class="avatar-upload-controls">
                                <input type="file" id="avatarInput" accept="image/jpeg,image/png,image/jpg" style="display: none;" />
                                <button type="button" class="btn btn-outline" id="uploadAvatarBtn">📷 Choose Photo</button>
                                ${this.user && this.user.avatar ? `<button type="button" class="btn btn-outline btn-danger" id="removeAvatarBtn">🗑️ Remove</button>` : ''}
                                <p class="form-hint">JPG, PNG. Max 5MB</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="profileName">Full Name *</label>
                        <input
                            type="text"
                            id="profileName"
                            name="fullName"
                            value="${this.user ? (this.user.fullName || this.user.name || '') : ''}"
                            required
                            placeholder="Enter your full name"
                        />
                    </div>
                    
                    <div class="form-group">
                        <label for="profileEmail">Email *</label>
                        <input 
                            type="email" 
                            id="profileEmail" 
                            name="email"
                            value="${this.user.email || ''}" 
                            required 
                            placeholder="your.email@example.com"
                            readonly
                            style="background-color: #f5f5f5; cursor: not-allowed;"
                        />
                        <p class="form-hint">Email cannot be changed</p>
                    </div>
                    
                    <div class="form-group">
                        <label for="profilePhone">Phone Number</label>
                        <input 
                            type="tel" 
                            id="profilePhone" 
                            name="phone"
                            value="${this.user.phone || ''}" 
                            placeholder="+1234567890"
                        />
                    </div>
                    
                    <div class="form-group">
                        <label for="profileAddress">Address</label>
                        <textarea 
                            id="profileAddress" 
                            name="address"
                            rows="3"
                            placeholder="Enter your address"
                        >${this.user.address || ''}</textarea>
                    </div>
                </form>
            `,
            footerContent: `
                <button class="btn btn-secondary" id="cancelProfileBtn">Cancel</button>
                <button class="btn btn-primary" id="saveProfileBtn">Save Changes</button>
            `
        });

        modal.open();

        // Attach event listeners
        let selectedAvatarFile = null;

        // Avatar upload handlers
        const uploadBtn = document.getElementById('uploadAvatarBtn');
        const avatarInput = document.getElementById('avatarInput');
        const removeBtn = document.getElementById('removeAvatarBtn');
        const avatarPreview = document.getElementById('avatarPreview');

        uploadBtn?.addEventListener('click', () => {
            avatarInput?.click();
        });

        avatarInput?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) {
                // Validate file size (5MB max)
                if (file.size > 5 * 1024 * 1024) {
                    Utils.showToast('Image size must be less than 5MB', 'error');
                    return;
                }

                // Validate file type
                if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
                    Utils.showToast('Only JPG and PNG images are allowed', 'error');
                    return;
                }

                // Preview the image
                const reader = new FileReader();
                reader.onload = (event) => {
                    avatarPreview.innerHTML = `<img src="${event.target.result}" alt="Avatar preview" id="avatarImage" />`;
                    selectedAvatarFile = file;
                };
                reader.readAsDataURL(file);
            }
        });

        removeBtn?.addEventListener('click', () => {
            if (!confirm('This will remove the picture from your profile. Continue?')) return;
            this.avatarRemoved = true;
            this.selectedAvatarFile = null;
            if (avatarInput) avatarInput.value = '';
            const initial = (this.user && (this.user.fullName || this.user.name)) ? (this.user.fullName || this.user.name).charAt(0).toUpperCase() : 'U';
            avatarPreview.innerHTML = `<div class="avatar-placeholder">${initial}</div>`;
        });

        // Form submit handlers
        document.getElementById('cancelProfileBtn')?.addEventListener('click', () => {
            modal.close();
        });

        document.getElementById('saveProfileBtn')?.addEventListener('click', async () => {
            await this.handleProfileUpdate(modal);
        });

        // Store selectedAvatarFile for access in handleProfileUpdate
        this.selectedAvatarFile = null;
        avatarInput?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) {
                // Validate file size (5MB max)
                if (file.size > 5 * 1024 * 1024) {
                    Utils.showToast('Image size must be less than 5MB', 'error');
                    return;
                }

                // Validate file type
                if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
                    Utils.showToast('Only JPG and PNG images are allowed', 'error');
                    return;
                }

                // Preview the image
                const reader = new FileReader();
                reader.onload = (event) => {
                    avatarPreview.innerHTML = `<img src="${event.target.result}" alt="Avatar preview" id="avatarImage" />`;
                    this.selectedAvatarFile = file;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    async handleProfileUpdate(modal) {
        const form = document.getElementById('profileForm');
        if (!form) return;

        const fullName = (document.getElementById('profileName')?.value || '').trim();
        const email = (document.getElementById('profileEmail')?.value || '').trim();
        const phone = (document.getElementById('profilePhone')?.value || '').trim();
        const address = (document.getElementById('profileAddress')?.value || '').trim();

        if (!fullName || !email) {
            Utils.showToast('Name and email are required', 'error');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            Utils.showToast('Please enter a valid email address', 'error');
            return;
        }

        const saveBtn = document.getElementById('saveProfileBtn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving...';
        }

        try {
            const payloadObj = { fullName, email, phone, address };
            if (this.avatarRemoved) payloadObj.avatar = '';

            const encrypted = await API.encryptPayload(payloadObj);

            const formData = new FormData();
            formData.append('payload', new Blob([JSON.stringify(encrypted)], { type: 'application/json' }));
            if (this.selectedAvatarFile) {
                formData.append('image', this.selectedAvatarFile);
            }

            const result = await API.updateProfile(formData);
            const updatedUser = result && (result.data || result.user || result);

            if (updatedUser) {
                State.setUser(updatedUser);
                alert('Profile updated successfully', 'success');
                modal.close();
            } else {
                Utils.showToast('Failed to update profile', 'error');
            }
        } catch (err) {
            alert('An error occurred while saving profile', 'error');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save Changes';
            }
        }
    }

    async showPasswordChangeModal() {
        const { Modal } = await import('./Modal.js');

        const modal = new Modal({
            title: 'Change Password',
            size: 'small',
            content: `
            <form id="changePasswordForm" class="form">
                <div class="form-group">
                    <label for="oldPassword">Current Password</label>
                    <input type="password" id="oldPassword" required placeholder="Current password" />
                </div>
                <div class="form-group">
                    <label for="newPassword">New Password</label>
                    <input type="password" id="newPassword" required placeholder="New password (min 8 chars)" />
                </div>
                <div class="form-group">
                    <label for="confirmPassword">Confirm New Password</label>
                    <input type="password" id="confirmPassword" required placeholder="Confirm new password" />
                </div>
            </form>
        `,
            footerContent: `
            <button class="btn btn-secondary" id="cancelPwdBtn">Cancel</button>
            <button class="btn btn-primary" id="savePwdBtn">Change Password</button>
        `
        });

        modal.open();

        document.getElementById('cancelPwdBtn')?.addEventListener('click', () => modal.close());

        document.getElementById('savePwdBtn')?.addEventListener('click', async (e) => {
            e.preventDefault();
            const saveBtn = document.getElementById('savePwdBtn');
            const oldPwd = document.getElementById('oldPassword')?.value || '';
            const newPwd = document.getElementById('newPassword')?.value || '';
            const confirmPwd = document.getElementById('confirmPassword')?.value || '';

            if (!oldPwd || !newPwd || !confirmPwd) {
                Utils.showToast('All fields are required', 'error');
                return;
            }
            if (newPwd.length < 8) {
                Utils.showToast('New password must be at least 8 characters', 'error');
                return;
            }
            if (newPwd !== confirmPwd) {
                Utils.showToast('Password confirmation does not match', 'error');
                return;
            }

            if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Changing...'; }

            try {
                const resp = await API.changePassword(oldPwd, newPwd);
                // resp shape may vary; treat success if no throw
                Utils.showToast('Password changed successfully', 'success');
                modal.close();
            } catch (err) {
                Utils.showToast(err && err.message ? err.message : 'Failed to change password', 'error');
                console.error('Change password error:', err);
            } finally {
                if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Change Password'; }
            }
        });
    }
}
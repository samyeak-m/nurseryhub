import { BaseComponent } from '../core/BaseComponent.js';
import State from '../core/State.js';
import { OrderCard } from '../components/OrderCard.js';

// Helper functions for encryption/decryption
async function encryptPayload(obj) {
    const json = JSON.stringify(obj);
    const res = await fetch('/api/secure/encrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json
    });
    if (!res.ok) throw new Error('Encryption failed');
    const data = await res.json();
    return { data: data.ciphertext };
}

async function decryptPayload(encrypted) {
    const res = await fetch('/api/secure/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext: encrypted.data })
    });
    if (!res.ok) throw new Error('Decryption failed');
    return await res.json();
}

// Helper that fetches JSON and auto-decrypts if the response is encrypted
async function fetchJsonWithOptionalDecrypt(url, options = {}) {
    options.credentials = 'include';
    const res = await fetch(url, options);
    if (!res.ok) {
        // try to extract error body for diagnostics
        let errBody = null;
        try {
            errBody = await res.text();
        } catch (e) { }
        const msg = typeof errBody === 'string' ? errBody : JSON.stringify(errBody);
        throw new Error(`Request failed: ${res.status} ${msg}`);
    }
    const json = await res.json().catch(() => null);
    if (!json) return null;
    const cipher = json.ciphertext || json.data;
    if (cipher) {
        return await decryptPayload({ data: cipher });
    }
    return json;
}

// SellerDashboard.js
// Seller dashboard UI for managing products with real data fetching

class SellerDashboard extends BaseComponent {
    constructor() {
        super();

        this.user = null;

        // initialize theme/state similarly to other pages (safe-guard if State is present)
        try {
            if (State && State.init) State.init();
        } catch (err) { }

        this.productsPerPage = 8;
        this.currentPage = 1;
        this.currentView = 'products'; // 'products' or 'orders'

        this.categories = [];
        this.shops = [];

        this.products = [];
        this.filtered = [];

        this.orders = [];
        this.filteredOrders = [];

        this.selectedFiles = [];
        this.existingImages = [];

        this.currentShopImage = null;
        this.shopImageRemoved = false;
        this.currentShopQr = null;
        this.shopQrRemoved = false;

        this.init();
    }

    async init() {

        await this.fetchProfile();
        await this.fetchCategories();
        await this.fetchShops();
        await this.fetchProducts();
        await this.fetchOrders();
        this.render();
        this.attachEventListeners();
        this.updateCategoryDropdowns();
        window.sellerDashboard = this;

    }

    async fetchProfile() {
        try {
            const res = await fetch('/api/users/me', { credentials: 'include' });
            if (!res.ok) {
                if (res.status === 401) {
                    alert('User not authenticated');
                    window.location.href = '/login';
                    return;
                }
                throw new Error(`HTTP ${res.status}`);
            }
            const encrypted = await res.json();
            this.user = await decryptPayload(encrypted);
        } catch (error) {
            console.error('Failed to fetch profile:', error);
        }
    }

    async fetchCategories() {
        try {
            this.categories = await fetchJsonWithOptionalDecrypt('/api/categories');
        } catch (error) {
            console.error('Failed to fetch categories:', error);
        }
    }

    async fetchShops() {
        if (!this.user || !this.user.id) return;
        try {
            this.shops = await fetchJsonWithOptionalDecrypt('/api/shops/my');
        } catch (error) {
            console.error('Failed to fetch shops:', error);
        }
    }

    async fetchProducts() {
        if (!this.shops.length) return;
        const shopId = this.shops[0].id; // Assume first shop
        try {
            this.products = await fetchJsonWithOptionalDecrypt(`/api/products/shop/${shopId}`);
            this.products.forEach(p => {
                p.inStock = !!p.inStock;
            });
            this.filtered = [...this.products];
        } catch (error) {
            console.error('Failed to fetch products:', error);
        }
    }

    async fetchOrders() {
        if (!this.user || !this.user.id) return;
        try {
            // Fetch orders for this seller
            this.orders = await fetchJsonWithOptionalDecrypt(`/api/orders/seller/${this.user.id}`);
            this.filteredOrders = [...this.orders];
        } catch (error) {
            console.error('Failed to fetch orders:', error);
            this.orders = [];
            this.filteredOrders = [];
        }
    }

    async saveCategoryFromForm() {
        const id = document.getElementById('sdCategoryId').value;
        const name = document.getElementById('sdCategoryName').value.trim();
        const description = document.getElementById('sdCategoryDescription').value.trim();
        const imageFile = document.getElementById('sdCategoryImage').files[0];

        if (!name) {
            this.showToast('Category name is required', 'error');
            return;
        }

        try {
            const category = { name, description, image: '' };
            const encrypted = await encryptPayload(category);
            const formData = new FormData();
            // Create a Blob with explicit JSON content type for the payload part
            const payloadBlob = new Blob([JSON.stringify(encrypted)], { type: 'application/json' });
            formData.append('payload', payloadBlob);
            if (imageFile) {
                formData.append('image', imageFile);
            }

            let res;
            if (id) {
                // Update: Use the correct URL
                res = await fetch(`/api/categories/my/${id}`, {
                    method: 'PUT',
                    credentials: 'include',
                    body: formData
                });
            } else {
                // Create: Use the correct URL
                res = await fetch('/api/categories/my', {
                    method: 'POST',
                    credentials: 'include',
                    body: formData
                });
            }

            if (res.ok) {
                const data = await res.json();
                const decrypted = await decryptPayload({ data: data.data });
                this.showToast(id ? 'Category updated successfully' : 'Category added successfully', 'success');
                this.closeCategoryModal();
                await this.fetchCategories();
                this.updateCategoryDropdowns();
            } else {
                const errorData = await res.json();
                this.showToast('Failed to save category: ' + (errorData.error || 'Unknown error'), 'error');
            }
        } catch (error) {
            this.showToast('An error occurred: ' + error.message, 'error');
        }
    }

    updateCategoryDropdowns() {
        const productSelect = document.getElementById('sdCategoryInput');
        const filterSelect = document.getElementById('sdCategory');
        const options = this.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        productSelect.innerHTML = options;
        filterSelect.innerHTML = '<option value="">All categories</option>' + options;
    }

    render() {
        const main = document.querySelector('main');
        if (!main) return;

        // safe display values from this.user
        const displayName = (this.user && this.user.fullName) ? this.user.fullName : 'Seller Name';
        const displayRole = (this.user && this.user.role) ? (String(this.user.role).toLowerCase()) : 'Seller';
        const avatarInitial = displayName.charAt(0).toUpperCase();

        let avatarContent = avatarInitial;
        if (this.user && this.user.avatar) {
            avatarContent = `<img src="${this.user.avatar}" alt="Avatar" style="width:100%; height:100%; object-fit:cover; border-radius:50%;" />`;
        }

        main.innerHTML = `
            <section class="seller-dashboard container">
                <header class="dashboard-header">
                    <div>
                        <div class="dashboard-header-title">
                            <h1>Seller Dashboard</h1>
                            <p class="muted">Manage your products, inventory and listings</p>
                        </div>
                        
                        <div class="user-controls" id="sdUserControls">
                            <div class="profile" id="sdProfile">
                                <div class="avatar">${avatarContent}</div>
                                <div class="name">
                                    <div class="p-name" id="sdProfileName">${displayName}</div>
                                    <div class="p-role" id="sdHeaderRole">${displayRole}</div>
                                </div>
                                <div class="profile-dropdown" id="sdProfileDropdown">
                                    <a href="#" id="sdProfileLink">Profile</a>
                                </div>
                            </div>
                            <button class="btn-logout" id="sdLogoutBtn">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; margin-right: 6px;">
                                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                                    <polyline points="16 17 21 12 16 7"></polyline>
                                    <line x1="21" y1="12" x2="9" y2="12"></line>
                                </svg>
                                Logout
                            </button>
                        </div>
                    </div>
                    
                    <!-- Navigation Tabs -->
                    <div class="dashboard-tabs">
                        <button class="tab-btn ${this.currentView === 'products' ? 'active' : ''}" data-view="products">
                            Products
                        </button>
                        <button class="tab-btn ${this.currentView === 'orders' ? 'active' : ''}" data-view="orders">
                            Orders (${this.orders.length})
                        </button>
                    </div>
                    
                    <div class="dashboard-actions">
                        ${this.currentView === 'products' ? this.renderProductsHeader() : this.renderOrdersHeader()}
                    </div>
                </header>

                ${this.currentView === 'products' ? this.renderProductsView() : this.renderOrdersView()}
            </section>

<!-- Modal (unchanged) -->
<div id="sdModal" class="modal hidden">
    <div class="modal-content">
        <button class="modal-close" id="sdModalClose" aria-label="Close"></button>
        <h3 id="sdModalTitle">Add Product</h3>
        <form id="sdProductForm" class="form">
            <input type="hidden" id="sdProductId" />
            
            <!-- Group Name and Price side by side -->
            <div class="form-row-group">
                <div class="form-row">
                    <label>Name</label>
                    <input type="text" id="sdName" required />
                </div>
                <div class="form-row">
                    <label>Price</label>
                    <input type="number" id="sdPrice" min="0" step="0.01" required />
                </div>
            </div>
            
            <!-- Group Original Price and Stock side by side -->
            <div class="form-row-group">
                <div class="form-row">
                    <label>Original Price (optional)</label>
                    <input type="number" id="sdOriginalPrice" min="0" step="0.01" />
                </div>
                <div class="form-row">
                    <label>Stock</label>
                    <input type="number" id="sdStock" min="0" step="1" required />
                </div>
            </div>
            
            <!-- Group Unit and Category side by side -->
            <div class="form-row-group">
                <div class="form-row">
                    <label>Unit (e.g., kg, pieces)</label>
                    <input type="text" id="sdUnit" placeholder="kg" />
                </div>
                <div class="form-row">
                    <label>Category</label>
                    <select id="sdCategoryInput">
                        ${this.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                    </select>
                </div>
            </div>
            
            <!-- Full-width for Images -->
            <div class="form-row">
                <label>Images</label>
                <input type="file" id="sdImage" accept="image/*" multiple />
                <div id="sdImagePreviewContainer" style="display: flex; flex-wrap: wrap; margin-top: 10px;"></div>
            </div>
            
            <!-- Full-width for Description -->
            <div class="form-row">
                <label>Description</label>
                <textarea id="sdDescription" rows="3"></textarea>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn btn-primary" id="sdSaveBtn">Save</button>
                <button type="button" class="btn" id="sdCancelBtn">Cancel</button>
            </div>
        </form>
    </div>
</div>
            <!-- Category Modal (modified) -->
            <div id="sdCategoryModal" class="modal hidden">
                <div class="modal-content">
                    <button class="modal-close" id="sdCategoryModalClose" aria-label="Close"></button>
                    <h3>Add New Category</h3>
                    <form id="sdCategoryForm" class="form">
                        <input type="hidden" id="sdCategoryId">
                        <div class="form-row">
                            <label>Name</label>
                            <input type="text" id="sdCategoryName" required />
                        </div>
                        <div class="form-row">
                            <label>Description (optional)</label>
                            <textarea id="sdCategoryDescription" rows="2"></textarea>
                        </div>
                        <div class="form-row">
                            <label>Image</label>
                            <input type="file" id="sdCategoryImage" accept="image/*" />
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn" onclick="window.sellerDashboard.closeCategoryModal()">Cancel</button>
                            <button type="submit" class="btn btn-primary">Save</button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Shop / Branch Modal -->
            <div id="sdShopModal" class="modal hidden">
                <div class="modal-content">
                    <button class="modal-close" id="sdShopModalClose" aria-label="Close"></button>
                    <h3 id="sdShopModalTitle">Manage Branches</h3>
                    <div id="sdShopListWrap">
                        <table class="table">
                            <thead>
                                <tr><th>Name</th><th>Phone</th><th>Email</th><th>Business</th><th>Actions</th></tr>
                            </thead>
                            <tbody id="sdShopTbody"></tbody>
                        </table>
                        <div class="form-actions">
                            <button class="btn" id="sdCloseShopListBtn">Close</button>
                            <button class="btn btn-primary" id="sdAddShopBtn">+ Add Branch</button>
                        </div>
                    </div>

                    <form id="sdShopForm" class="form hidden">
                        <input type="hidden" id="sdShopId" />
                        <div class="form-row"><label>Name</label><input type="text" id="sdShopName" required /></div>
                        <div class="form-row"><label>Phone</label><input type="text" id="sdShopPhone" /></div>
                        <div class="form-row"><label>Email</label><input type="email" id="sdShopEmail" /></div>
                        <div class="form-row"><label>Business Model</label>
                            <select id="sdShopBusinessModel">
                                <option value="B2B">B2B</option>
                                <option value="B2C">B2C</option>
                                <option value="C2C">C2C</option>
                            </select>
                        </div>
                        <div class="form-row"><label>Address</label><textarea id="sdShopAddress" rows="2"></textarea></div>
                        <div class="form-row"><label>Description</label><textarea id="sdShopDescription" rows="2"></textarea></div>
                        <div class="form-row">
  <label>Image</label>
  <input type="file" id="sdShopImage" accept="image/*" />
</div>
<div class="form-row">
  <div id="sdShopImagePreviewWrap" style="display:inline-block;position:relative;">
    <img id="sdShopImagePreview"
         style="display:none;max-width:140px;max-height:100px;object-fit:cover;border:1px solid #ddd" />
    <button type="button" id="sdRemoveShopImageBtn"
            style="display:none;position:absolute;top:-5px;right:-5px;background:red;color:#fff;border:none;border-radius:50%;width:20px;height:20px;line-height:18px;cursor:pointer;font-size:12px">
      ×
    </button>
  </div>
</div>

<div class="form-row">
  <label>QR Code</label>
  <input type="file" id="sdShopQrImage" accept="image/*" />
</div>
<div class="form-row">
  <div id="sdShopQrImagePreviewWrap" style="display:inline-block;position:relative;">
    <img id="sdShopQrImagePreview"
         style="display:none;max-width:140px;max-height:100px;object-fit:cover;border:1px solid #ddd" />
    <button type="button" id="sdRemoveShopQrBtn"
            style="display:none;position:absolute;top:-5px;right:-5px;background:red;color:#fff;border:none;border-radius:50%;width:20px;height:20px;line-height:18px;cursor:pointer;font-size:12px">
      ×
    </button>
  </div>
</div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary" id="sdSaveShopBtn">Save</button>
                            <button type="button" class="btn" id="sdCancelShopBtn">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>

                        <!-- Profile Modal -->
            <div id="sdProfileModal" class="modal hidden">
                <div class="modal-content">
                    <button class="modal-close" id="sdProfileModalClose" aria-label="Close"></button>
                    <h3>Edit Profile</h3>
                    <form id="sdProfileForm" class="form">
                        <input type="hidden" id="sdProfileId" />
                        <div class="form-row"><label>Full Name</label><input type="text" id="sdProfileFullName" required /></div>
                        <div class="form-row"><label>Phone</label><input type="text" id="sdProfilePhone" /></div>
                        <div class="form-row"><label>Profile Picture</label><input type="file" id="sdProfileImage" accept="image/*" /></div>
                        <div class="form-row"><label>Role</label><input type="text" id="sdProfileRole" readonly /></div>
                        <div class="form-row"><label>Address</label><textarea id="sdProfileAddress" rows="2"></textarea></div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary" id="sdSaveProfileBtn">Save</button>
                            <button type="button" class="btn" id="sdCancelProfileBtn">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
            
            <div id="modal-container"></div>
            <div id="sdToast" class="toast hidden"></div>
        `;

        if (this.currentView === 'products') {
            this.renderProducts();
            this.renderPagination();
            this.updateStats();
        } else if (this.currentView === 'orders') {
            this.renderOrders();
        }
    }

    renderProductsHeader() {
        return `
            <div class="stats">
                <div class="stat">
                    <strong id="totalProducts">${this.products.length}</strong>
                    <span>Total Products</span>
                </div>
                <div class="stat">
                    <strong id="activeProducts">${this.products.filter(p => (p.display === undefined || p.display) && p.inStock && p.stockQuantity > 0).length}</strong>
                    <span>Active</span>
                </div>
                <div class="stat">
                    <strong id="outOfStock">${this.products.filter(p => (p.display === undefined || p.display) && (!p.inStock || p.stockQuantity <= 0)).length}</strong>
                    <span>Out of stock</span>
                </div>
            </div>

            <div class="controls">
                <input type="text" id="sdSearch" placeholder="Search products..." />
                <select id="sdCategory">
                    <option value="">All categories</option>
                    ${this.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                </select>
                <button class="btn btn-primary" id="sdAddBtn">+ Add Product</button>
                <button class="btn" id="sdAddCategoryBtn">Manage Categories</button>
                <button class="btn" id="sdManageBranchesBtn">Manage Branches</button>
            </div>
        `;
    }

    renderOrdersHeader() {
        const pending = this.orders.filter(o => o.status === 'PENDING').length;
        const processing = this.orders.filter(o => o.status === 'PROCESSING' || o.status === 'CONFIRMED').length;
        const completed = this.orders.filter(o => o.status === 'DELIVERED').length;

        return `
            <div class="stats">
                <div class="stat">
                    <strong>${this.orders.length}</strong>
                    <span>Total Orders</span>
                </div>
                <div class="stat">
                    <strong>${pending}</strong>
                    <span>Pending</span>
                </div>
                <div class="stat">
                    <strong>${processing}</strong>
                    <span>Processing</span>
                </div>
                <div class="stat">
                    <strong>${completed}</strong>
                    <span>Completed</span>
                </div>
            </div>

            <div class="controls">
                <input type="text" id="sdOrderSearch" placeholder="Search orders..." />
                <select id="sdOrderStatus">
                    <option value="">All statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="CONFIRMED">Confirmed</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                </select>
            </div>
        `;
    }

    renderProductsView() {
        return `
            <section class="product-list-wrap">
                <div class="table-wrap">
                    <table class="product-table" id="sdProductTable">
                        <thead>
                            <tr>
                                <th>Image</th>
                                <th>Name & Description</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Unit</th>
                                <th>Stock</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="sdProductTbody"></tbody>
                    </table>
                </div>
            </section>

            <footer class="dashboard-footer">
                <div class="pagination" id="sdPagination"></div>
            </footer>
        `;
    }

    renderOrdersView() {
        return `
            <section class="orders-list-wrap">
                <div id="sdOrdersList"></div>
            </section>
        `;
    }

    renderOrders() {
        const container = document.getElementById('sdOrdersList');
        if (!container) return;

        if (this.filteredOrders.length === 0) {
            container.innerHTML = '<p class="no-orders">No orders found</p>';
            return;
        }

        container.innerHTML = this.filteredOrders.map(order => {
            const orderCard = new OrderCard(order, 'seller');
            return orderCard.render();
        }).join('');
    }

    updateStats() {
    }

    // Add a new method to update only the header/avatar
    updateHeader() {
        const main = document.querySelector('main');
        if (!main) return;

        // safe display values from this.user
        const displayName = (this.user && this.user.fullName) ? this.user.fullName : 'Seller Name';
        const displayRole = (this.user && this.user.role) ? (String(this.user.role).toLowerCase()) : 'Seller';
        const avatarInitial = displayName.charAt(0).toUpperCase();

        let avatarContent = avatarInitial;
        if (this.user && this.user.avatar) {
            avatarContent = `<img src="${this.user.avatar}" alt="Avatar" style="width:100%; height:100%; object-fit:cover; border-radius:50%;" />`;
        }

        // Assuming the header is inside main, find and update it
        const header = main.querySelector('.dashboard-header');
        if (header) {
            // Update the avatar part, assuming it's in a specific div
            // You may need to adjust the selector based on your HTML structure
            const avatarDiv = header.querySelector('.avatar'); // Add class to avatar div in render
            if (avatarDiv) {
                avatarDiv.innerHTML = avatarContent;
            }
        }
    }

    attachEventListeners() {
        // Search and filters
        const searchInput = document.getElementById('sdSearch');
        const categorySelect = document.getElementById('sdCategory');
        const addBtn = document.getElementById('sdAddBtn');
        const addCategoryBtn = document.getElementById('sdAddCategoryBtn');
        const modal = document.getElementById('sdModal');
        const categoryModal = document.getElementById('sdCategoryModal');
        const cancelBtn = document.getElementById('sdCancelBtn');
        const categoryCancelBtn = document.getElementById('sdCategoryCancelBtn');
        const form = document.getElementById('sdProductForm');
        const categoryForm = document.getElementById('sdCategoryForm');

        // Use document for delegation to survive re-renders
        document.addEventListener('input', (e) => {
            if (e.target.id === 'sdSearch') {
                const categorySelect = document.getElementById('sdCategory');
                this.applyFilters(e.target.value, categorySelect?.value || '');
            } else if (e.target.id === 'sdOrderSearch') {
                this.filterOrders();
            }
        });

        document.addEventListener('change', (e) => {
            if (e.target.id === 'sdCategory') {
                const searchInput = document.getElementById('sdSearch');
                this.applyFilters(searchInput?.value || '', e.target.value);
            } else if (e.target.id === 'sdOrderStatus') {
                this.filterOrders();
            } else if (e.target.id === 'sdImage') {
                this.selectedFiles = Array.from(e.target.files);
                this.renderImagePreviews();
            }
        });

        document.addEventListener('click', (e) => {
            // Tab navigation
            if (e.target.classList.contains('tab-btn')) {
                const view = e.target.dataset.view;
                if (view && view !== this.currentView) {
                    this.currentView = view;
                    this.render();
                    this.attachEventListeners();
                }
            }
            // Order actions
            else if (e.target.classList.contains('btn-view')) {
                const orderId = e.target.dataset.orderId;
                this.viewOrderDetails(orderId);
            }
            else if (e.target.classList.contains('btn-update-status')) {
                const orderId = e.target.dataset.orderId;
                this.showUpdateStatusModal(orderId);
            }
            // Existing handlers
            else if (e.target.id === 'sdAddBtn') {
                this.openModalForNew();
            } else if (e.target.id === 'sdAddCategoryBtn') {
                this.openCategoryModal();
            } else if (e.target.id === 'sdManageBranchesBtn') {
                this.openShopModal();
            } else if (e.target.id === 'sdAddShopBtn') {
                this.openShopModalForNew();
            } else if (e.target.id === 'sdCancelShopBtn') {
                this.closeShopModal();
            } else if (e.target.id === 'sdCancelBtn') {
                this.closeModal();
            } else if (e.target.id === 'sdModalClose') {
                this.closeModal();
            } else if (e.target.id === 'sdCategoryCancelBtn') {
                this.closeCategoryModal();
            } else if (e.target.id === 'sdCategoryModalClose') {
                this.closeCategoryModal();
            } else if (e.target.id === 'sdShopModalClose') {
                this.closeShopModal();
            } else if (e.target.id === 'sdProfileModalClose') {
                this.closeProfileModal();
            } else if (e.target.id === 'sdCloseShopListBtn') {
                this.closeShopModal();
            } else if (e.target.closest && e.target.closest('#sdLogoutBtn')) {
                if (!confirm('Are you sure you want to logout?')) return;
                fetch('/api/users/logout', { method: 'POST', credentials: 'include' })
                    .then(async (res) => {
                        if (res.ok) {
                            window.location.href = '/login';
                        } else {
                            const txt = await res.text().catch(() => '');
                            throw new Error(txt || `Logout failed (${res.status})`);
                        }
                    })
                    .catch((err) => {
                        console.error('Logout failed', err);
                        alert('Logout failed. Check console for details.');
                    });
            } else if (e.target.closest('#sdProfile') && e.target.id !== 'sdProfileLink') {
                const dropdown = document.getElementById('sdProfileDropdown');
                dropdown?.classList.toggle('show');
            }
            else if (e.target.id === 'sdProfileLink') {
                e.preventDefault();
                this.openProfileModal();
                const dropdown = document.getElementById('sdProfileDropdown');
                dropdown?.classList.remove('show');
            } else if (e.target.id === 'sdCancelProfileBtn') {
                this.closeProfileModal();
            } else if (e.target.classList.contains('sd-edit')) {
                const id = e.target.dataset.id;
                this.openModalForEdit(id);
            } else if (e.target.classList.contains('sd-delete')) {
                const id = e.target.dataset.id;
                this.handleDelete(id);
            } else if (e.target.classList.contains('sd-toggle')) {
                const id = e.target.dataset.id;
                this.toggleActive(id);
            }
            // Handle modal outside clicks
            else if (e.target.id === 'sdModal') {
                this.closeModal();
            } else if (e.target.id === 'sdCategoryModal') {
                this.closeCategoryModal();
            } else if (e.target.id === 'sdShopModal') {
                this.closeShopModal();
            } else if (e.target.id === 'sdProfileModal') {
                this.closeProfileModal();
            }
            // Auto-hide profile dropdown
            else {
                const profile = document.getElementById('sdProfile');
                const dropdown = document.getElementById('sdProfileDropdown');
                if (profile && !profile.contains(e.target)) {
                    dropdown?.classList.remove('show');
                }
            }
        });

        document.addEventListener('submit', (e) => {
            if (e.target.id === 'sdProductForm') {
                e.preventDefault();
                this.saveProductFromForm();
            } else if (e.target.id === 'sdCategoryForm') {
                e.preventDefault();
                this.saveCategoryFromForm();
            } else if (e.target.id === 'sdShopForm') {
                e.preventDefault();
                this.saveShopFromForm();
            } else if (e.target.id === 'sdProfileForm') {
                e.preventDefault();
                this.saveProfileFromForm();
            }
        });

        // ESC key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeCategoryModal();
                this.closeShopModal();
                this.closeProfileModal();
            }
        });
    }

    renderImagePreviews() {
        const container = document.getElementById('sdImagePreviewContainer');
        container.innerHTML = '';

        this.existingImages.forEach((imgSrc, index) => {
            const div = document.createElement('div');
            div.style.position = 'relative';
            div.style.display = 'inline-block';
            div.style.margin = '5px';
            const img = document.createElement('img');
            img.src = imgSrc;
            img.style.width = '50px';
            img.style.height = '50px';
            img.style.objectFit = 'cover';
            img.style.border = '1px solid #ddd';
            const removeBtn = document.createElement('button');
            removeBtn.textContent = '×';
            removeBtn.style.position = 'absolute';
            removeBtn.style.top = '-5px';
            removeBtn.style.right = '-5px';
            removeBtn.style.background = 'red';
            removeBtn.style.color = 'white';
            removeBtn.style.border = 'none';
            removeBtn.style.borderRadius = '50%';
            removeBtn.style.width = '20px';
            removeBtn.style.height = '20px';
            removeBtn.style.cursor = 'pointer';
            removeBtn.style.fontSize = '12px';
            removeBtn.style.lineHeight = '18px';
            removeBtn.onclick = (e) => {
                e.preventDefault();
                this.existingImages.splice(index, 1);
                this.renderImagePreviews();
            };
            div.appendChild(img);
            div.appendChild(removeBtn);
            container.appendChild(div);
        });

        this.selectedFiles.forEach((file, index) => {
            const div = document.createElement('div');
            div.style.position = 'relative';
            div.style.display = 'inline-block';
            div.style.margin = '5px';
            const img = document.createElement('img');
            const reader = new FileReader();
            reader.onload = (event) => {
                img.src = event.target.result;
                img.style.width = '50px';
                img.style.height = '50px';
                img.style.objectFit = 'cover';
                img.style.border = '1px solid #ddd';
            };
            reader.readAsDataURL(file);
            const removeBtn = document.createElement('button');
            removeBtn.textContent = '×';
            removeBtn.style.position = 'absolute';
            removeBtn.style.top = '-5px';
            removeBtn.style.right = '-5px';
            removeBtn.style.background = 'red';
            removeBtn.style.color = 'white';
            removeBtn.style.border = 'none';
            removeBtn.style.borderRadius = '50%';
            removeBtn.style.width = '20px';
            removeBtn.style.height = '20px';
            removeBtn.style.cursor = 'pointer';
            removeBtn.style.fontSize = '12px';
            removeBtn.style.lineHeight = '18px';
            removeBtn.onclick = (e) => {
                e.preventDefault();
                this.selectedFiles.splice(index, 1);
                this.renderImagePreviews();
            };
            div.appendChild(img);
            div.appendChild(removeBtn);
            container.appendChild(div);
        });
    }

    applyFilters(query = '', category = '') {
        this.currentPage = 1;
        this.filtered = this.products.filter(p => {
            const matchesQuery = !query || p.name.toLowerCase().includes(query.toLowerCase()) || p.description.toLowerCase().includes(query.toLowerCase());
            const matchesCategory = !category || p.categoryId == category;
            return matchesQuery && matchesCategory;
        });
        this.renderProducts();
        this.renderPagination();
    }

    filterOrders() {
        const searchInput = document.getElementById('sdOrderSearch');
        const statusSelect = document.getElementById('sdOrderStatus');

        const query = searchInput?.value.toLowerCase() || '';
        const status = statusSelect?.value || '';

        this.filteredOrders = this.orders.filter(order => {
            const matchesQuery = !query ||
                order.orderNumber.toLowerCase().includes(query) ||
                order.buyerName.toLowerCase().includes(query);
            const matchesStatus = !status || order.status === status;
            return matchesQuery && matchesStatus;
        });

        this.renderOrders();
    }

    viewOrderDetails(orderId) {
        const order = this.orders.find(o => o.id == orderId);
        if (!order) {
            alert('Order not found');
            return;
        }

        const itemsHtml = order.items.map(item => `
            <tr>
                <td>${this.escapeHtml(item.productName)}</td>
                <td class="text-center">${item.quantity}</td>
                <td class="text-right">NPR ${parseFloat(item.price).toFixed(2)}</td>
                <td class="text-right">NPR ${parseFloat(item.subtotal).toFixed(2)}</td>
            </tr>
        `).join('');

        const statusBadge = new OrderCard(order, 'seller').getStatusBadge(order.status);
        const formatDate = new OrderCard(order, 'seller').formatDate;

        const modalHtml = `
            <div class="modal" id="orderDetailsModal" style="pointer-events: none;">
                <div class="modal-content" style="max-width: 800px; pointer-events: auto;">
                    <button class="modal-close" id="closeOrderDetails" aria-label="Close"></button>
                    <h3>Order Details</h3>
                    
                    <div style="margin-bottom: 2rem;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <div>
                                <strong>Order #${order.orderNumber}</strong>
                                ${statusBadge}
                            </div>
                            <div style="color: #666;">${formatDate(order.createdAt)}</div>
                        </div>
                        
                        <div style="background: #f5f5f5; padding: 1rem; border-radius: 6px; margin-bottom: 1rem;">
                            <strong>Customer Information</strong>
                            <p style="margin: 0.5rem 0;"><strong>Name:</strong> ${this.escapeHtml(order.buyerName)}</p>
                            ${order.phone ? `<p style="margin: 0.5rem 0;"><strong>Phone:</strong> ${this.escapeHtml(order.phone)}</p>` : ''}
                            ${order.shippingAddress ? `<p style="margin: 0.5rem 0;"><strong>Shipping Address:</strong> ${this.escapeHtml(order.shippingAddress)}</p>` : ''}
                        </div>
                        
                        <table class="table" style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr>
                                    <th style="text-align: left; padding: 0.5rem; border-bottom: 2px solid #ddd;">Product</th>
                                    <th style="text-align: center; padding: 0.5rem; border-bottom: 2px solid #ddd;">Quantity</th>
                                    <th style="text-align: right; padding: 0.5rem; border-bottom: 2px solid #ddd;">Price</th>
                                    <th style="text-align: right; padding: 0.5rem; border-bottom: 2px solid #ddd;">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${itemsHtml}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="3" style="text-align: right; padding: 0.5rem; border-top: 2px solid #ddd;"><strong>Subtotal:</strong></td>
                                    <td style="text-align: right; padding: 0.5rem; border-top: 2px solid #ddd;">NPR ${parseFloat(order.subtotal).toFixed(2)}</td>
                                </tr>
                                ${order.shippingCost ? `
                                <tr>
                                    <td colspan="3" style="text-align: right; padding: 0.5rem;"><strong>Shipping:</strong></td>
                                    <td style="text-align: right; padding: 0.5rem;">NPR ${parseFloat(order.shippingCost).toFixed(2)}</td>
                                </tr>
                                ` : ''}
                                ${order.tax ? `
                                <tr>
                                    <td colspan="3" style="text-align: right; padding: 0.5rem;"><strong>Tax:</strong></td>
                                    <td style="text-align: right; padding: 0.5rem;">NPR ${parseFloat(order.tax).toFixed(2)}</td>
                                </tr>
                                ` : ''}
                                <tr>
                                    <td colspan="3" style="text-align: right; padding: 0.5rem; border-top: 2px solid #ddd;"><strong>Total:</strong></td>
                                    <td style="text-align: right; padding: 0.5rem; border-top: 2px solid #ddd;"><strong>NPR ${parseFloat(order.total).toFixed(2)}</strong></td>
                                </tr>
                            </tfoot>
                        </table>
                        
                        ${order.notes ? `
                        <div style="margin-top: 1rem; padding: 1rem; background: #fff8e1; border-radius: 6px;">
                            <strong>Notes:</strong>
                            <p style="margin: 0.5rem 0;">${this.escapeHtml(order.notes)}</p>
                        </div>
                        ` : ''}
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn" id="closeOrderDetailsBtn">Close</button>
                        <button type="button" class="btn btn-primary" id="updateOrderStatusBtn" data-order-id="${order.id}">Update Status</button>
                    </div>
                </div>
            </div>
        `;

        const container = document.getElementById('modal-container');
        if (container) {
            container.innerHTML = modalHtml;
            document.getElementById('closeOrderDetails')?.addEventListener('click', () => container.innerHTML = '');
            document.getElementById('closeOrderDetailsBtn')?.addEventListener('click', () => container.innerHTML = '');
            document.getElementById('updateOrderStatusBtn')?.addEventListener('click', () => {
                container.innerHTML = '';
                this.showUpdateStatusModal(orderId);
            });
        }
    }

    showUpdateStatusModal(orderId) {
        const order = this.orders.find(o => o.id == orderId);
        if (!order) return;

        const modalHtml = `
            <div class="modal" id="updateStatusModal" style="pointer-events: none;">
                <div class="modal-content" style="max-width: 500px; pointer-events: auto;">
                    <button class="modal-close" id="closeUpdateStatus" aria-label="Close"></button>
                    <h3>Update Order Status</h3>
                    
                    <form id="updateStatusForm" class="form">
                        <div class="form-row">
                            <label>Current Order: <strong>${order.orderNumber}</strong></label>
                        </div>
                        <div class="form-row">
                            <label>Current Status: ${new OrderCard(order, 'seller').getStatusBadge(order.status)}</label>
                        </div>
                        <div class="form-row">
                            <label>New Status</label>
                            <select id="newOrderStatus" required>
                                <option value="">Select status...</option>
                                <option value="PENDING" ${order.status === 'PENDING' ? 'selected' : ''}>Pending</option>
                                <option value="CONFIRMED" ${order.status === 'CONFIRMED' ? 'selected' : ''}>Confirmed</option>
                                <option value="PROCESSING" ${order.status === 'PROCESSING' ? 'selected' : ''}>Processing</option>
                                <option value="SHIPPED" ${order.status === 'SHIPPED' ? 'selected' : ''}>Shipped</option>
                                <option value="DELIVERED" ${order.status === 'DELIVERED' ? 'selected' : ''}>Delivered</option>
                                <option value="CANCELLED" ${order.status === 'CANCELLED' ? 'selected' : ''}>Cancelled</option>
                            </select>
                        </div>
                        <div class="form-actions">
                            <button type="button" class="btn" id="cancelUpdateStatus">Cancel</button>
                            <button type="submit" class="btn btn-primary">Update</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const container = document.getElementById('modal-container');
        if (container) {
            container.innerHTML = modalHtml;
            document.getElementById('closeUpdateStatus')?.addEventListener('click', () => container.innerHTML = '');
            document.getElementById('cancelUpdateStatus')?.addEventListener('click', () => container.innerHTML = '');
            document.getElementById('updateStatusForm')?.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.updateOrderStatus(orderId, document.getElementById('newOrderStatus').value);
                container.innerHTML = '';
            });
        }
    }

    async updateOrderStatus(orderId, newStatus) {
        if (!newStatus) {
            alert('Please select a status');
            return;
        }

        try {
            const order = this.orders.find(o => o.id == orderId);
            if (!order) throw new Error('Order not found');

            const updatedOrder = { ...order, status: newStatus };

            const res = await fetch(`/api/orders/${orderId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(updatedOrder)
            });

            if (!res.ok) throw new Error('Failed to update order status');

            const updated = await res.json();
            const idx = this.orders.findIndex(o => o.id == orderId);
            if (idx !== -1) {
                this.orders[idx] = updated;
                this.filterOrders();
            }

            this.showToast('Order status updated successfully', 'success');
        } catch (error) {
            console.error('Failed to update order status:', error);
            this.showToast('Failed to update order status', 'danger');
        }
    }

    renderProducts() {
        const tbody = document.getElementById('sdProductTbody');
        if (!tbody) return;

        const start = (this.currentPage - 1) * this.productsPerPage;
        const pageItems = this.filtered.slice(start, start + this.productsPerPage);

        if (pageItems.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No products found</td></tr>';
            return;
        }

        tbody.innerHTML = pageItems.map(p => this.productRowHTML(p)).join('');
    }

    productCardHTML(p) {
        // kept for backward compatibility if any other code calls it; delegate to row HTML
        return this.productRowHTML(p);
    }

    productRowHTML(p) {
        const stockClass = p.stockQuantity <= 0 ? 'out' : 'in';
        let statusLabel = 'Out of Stock';
        if ((p.display === undefined || p.display) && p.inStock && p.stockQuantity > 0) {
            statusLabel = 'Active';
        }
        const buttonText = p.inStock ? 'Deactivate' : 'Activate';

        // Fix: Prioritize the first image from the images array for correct preview
        let imgPath = (p.images && p.images.length > 0) ? p.images[0] : (p.image ? p.image.split(',')[0] : null);
        let imgSrc = '/uploads/placeholder.png';
        if (imgPath) {
            imgSrc = encodeURI(imgPath); // render fetched path exactly as stored
        }

        const name = this.escapeHtml(p.name || '');
        const desc = this.escapeHtml((p.description || '').substring(0, 80));
        const category = this.escapeHtml(this.categories.find(c => c.id == p.categoryId)?.name || '');
        const price = Number(p.price || 0).toFixed(2);
        const unit = this.escapeHtml(p.unit || '');  // Add unit if essential

        return `
        <tr data-id="${p.id}">
            <td class="pt-image">
                <img src="${imgSrc}" alt="${name}" style="height:48px;width:48px;object-fit:cover;border-radius:4px" />
            </td>
            <td class="pt-name">
                <div class="pt-name-main">${name}</div>
                <div class="pt-desc muted">${desc}</div>
            </td>
            <td class="pt-category">${category}</td>
            <td class="pt-price">NPR ${price}</td>
            <td class="pt-unit">${unit}</td>
            <td class="pt-stock ${stockClass}">${p.stockQuantity}</td>
            <td class="pt-status">${statusLabel}</td>
            <td class="pt-actions">
                <button class="btn btn-sm sd-toggle" data-id="${p.id}">${buttonText}</button>
                <button class="btn btn-sm sd-edit" data-id="${p.id}">Edit</button>
                <button class="btn btn-sm btn-danger sd-delete" data-id="${p.id}">Delete</button>
            </td>
        </tr>
    `;
    }

    renderPagination() {
        const pagination = document.getElementById('sdPagination');
        if (!pagination) return;

        const total = this.filtered.length;
        const pages = Math.max(1, Math.ceil(total / this.productsPerPage));
        let html = '';

        // previous
        html += `<button class="btn btn-sm" data-page="${Math.max(1, this.currentPage - 1)}" ${this.currentPage === 1 ? 'disabled' : ''}>&larr;</button>`;

        // pages (show up to 5)
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(pages, startPage + 4);
        for (let i = startPage; i <= endPage; i++) {
            html += `<button class="btn btn-sm ${i === this.currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        }

        // next
        html += `<button class="btn btn-sm" data-page="${Math.min(pages, this.currentPage + 1)}" ${this.currentPage === pages ? 'disabled' : ''}>&rarr;</button>`;

        pagination.innerHTML = html;

        // attach listeners
        pagination.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const page = parseInt(e.target.dataset.page);
                if (page && page !== this.currentPage) {
                    this.currentPage = page;
                    this.renderProducts();
                    this.renderPagination();
                }
            });
        });
    }

    openModalForNew() {
        this.clearForm();
        document.getElementById('sdModalTitle').textContent = 'Add Product';
        this.openModal();
    }

    openModalForEdit(id) {
        const product = this.products.find(p => p.id == id);
        if (!product) return;

        document.getElementById('sdProductId').value = product.id;
        document.getElementById('sdName').value = product.name;
        document.getElementById('sdPrice').value = product.price;
        document.getElementById('sdOriginalPrice').value = product.originalPrice || '';
        document.getElementById('sdStock').value = product.stockQuantity;
        document.getElementById('sdUnit').value = product.unit || '';
        document.getElementById('sdCategoryInput').value = product.categoryId;
        document.getElementById('sdImage').value = '';
        document.getElementById('sdDescription').value = product.description || '';

        this.existingImages = product.images || [];
        this.selectedFiles = [];
        this.renderImagePreviews();

        document.getElementById('sdModalTitle').textContent = 'Edit Product';
        this.openModal();
    }

    openModal() {
        document.getElementById('sdModal').classList.remove('hidden');
    }

    closeModal() {
        document.getElementById('sdModal').classList.add('hidden');
    }

    openCategoryModal() {
        this.categoryModalMode = 'list';
        this.renderCategoryList();
        document.getElementById('sdCategoryModal').classList.remove('hidden');
    }

    closeCategoryModal() {
        document.getElementById('sdCategoryModal').classList.add('hidden');
    }

    openCategoryModalForNew() {
        this.categoryModalMode = 'add';
        this.renderCategoryForm();
    }

    clearForm() {
        document.getElementById('sdProductId').value = '';
        document.getElementById('sdName').value = '';
        document.getElementById('sdPrice').value = '';
        document.getElementById('sdOriginalPrice').value = '';
        document.getElementById('sdStock').value = '';
        document.getElementById('sdUnit').value = '';
        document.getElementById('sdCategoryInput').value = '';
        document.getElementById('sdImage').value = '';
        document.getElementById('sdImagePreviewContainer').innerHTML = '';
        document.getElementById('sdDescription').value = '';
        this.selectedFiles = [];
        this.existingImages = [];
        this.renderImagePreviews();
    }

    // Shop modal helpers
    openShopModal() {
        this.renderShopListModal();
        document.getElementById('sdShopModal').classList.remove('hidden');
    }

    closeShopModal() {
        document.getElementById('sdShopModal').classList.add('hidden');
    }

    openShopModalForNew() {
        this.categoryModalMode = 'add';
        this.renderShopFormModal();
    }

    openShopModalForEdit(id) {
        this.renderShopFormModal();
        const shop = this.shops.find(s => s.id == id);
        if (!shop) return;
        document.getElementById('sdShopId').value = shop.id;
        document.getElementById('sdShopName').value = shop.name;
        document.getElementById('sdShopPhone').value = shop.phone || '';
        document.getElementById('sdShopEmail').value = shop.email || '';
        document.getElementById('sdShopBusinessModel').value = shop.businessModel;
        document.getElementById('sdShopAddress').value = shop.address || '';
        document.getElementById('sdShopDescription').value = shop.description || '';

        this.currentShopImage = shop.image || null;
        this.shopImageRemoved = false;
        const preview = document.getElementById('sdShopImagePreview');
        const removeBtn = document.getElementById('sdRemoveShopImageBtn');
        if (preview) {
            if (shop.image) {
                preview.src = encodeURI(shop.image);
                preview.style.display = 'inline-block';
                if (removeBtn) removeBtn.style.display = 'inline-block';
            } else {
                preview.style.display = 'none';
                preview.removeAttribute('src');
                if (removeBtn) removeBtn.style.display = 'none';
            }
        }

        this.currentShopQr = shop.qrcode || null;
        this.shopQrRemoved = false;
        const qrPreview = document.getElementById('sdShopQrImagePreview');
        const qrRemoveBtn = document.getElementById('sdRemoveShopQrBtn');
        if (qrPreview) {
            if (shop.qrcode) {
                qrPreview.src = encodeURI(shop.qrcode);
                qrPreview.style.display = 'inline-block';
                if (qrRemoveBtn) qrRemoveBtn.style.display = 'inline-block';
            } else {
                qrPreview.style.display = 'none';
                qrPreview.removeAttribute('src');
                if (qrRemoveBtn) qrRemoveBtn.style.display = 'none';
            }
        }
    }

    renderShopListModal() {
        const modalContent = document.querySelector('#sdShopModal .modal-content');
        modalContent.innerHTML = `
        <button class="modal-close" id="sdShopModalClose" aria-label="Close"></button>
        <h3>Manage Branches</h3>
        <div class="table-wrap">
            <table class="category-table">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Business</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.shops.map(s => {
            const imgSrc = s.image ? encodeURI(s.image) : '';
            const imgHtml = imgSrc ? `<img src="${imgSrc}" alt="${this.escapeHtml(s.name)}" style="height:48px;width:48px;object-fit:cover;border-radius:4px" />` : '';
            return `
                            <tr data-id="${s.id}">
                                <td class="pt-image">${imgHtml}</td>
                                <td>${this.escapeHtml(s.name)}</td>
                                <td>${this.escapeHtml(s.phone || '')}</td>
                                <td>${this.escapeHtml(s.email || '')}</td>
                                <td>${this.escapeHtml(s.businessModel)}</td>
                                <td>
                                    <button class="btn btn-sm sd-edit-shop" data-id="${s.id}">Edit</button>
                                    <button class="btn btn-sm btn-danger sd-delete-shop" data-id="${s.id}">Delete</button>
                                </td>
                            </tr>
                        `;
        }).join('')}
                </tbody>
            </table>
        </div>
        <div class="form-actions">
            <button class="btn" onclick="window.sellerDashboard.closeShopModal()">Close</button>
            <button class="btn btn-primary" onclick="window.sellerDashboard.openShopModalForNew()">+ Add Branch</button>
        </div>
    `;
        // Re-attach close button event
        document.getElementById('sdShopModalClose')?.addEventListener('click', () => this.closeShopModal());
        // attach listeners
        modalContent.querySelectorAll('.sd-edit-shop').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.openShopModalForEdit(e.target.dataset.id);
            });
        });
        modalContent.querySelectorAll('.sd-delete-shop').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.deleteShop(e.target.dataset.id);
            });
        });
    }

    renderShopFormModal() {
        const modalContent = document.querySelector('#sdShopModal .modal-content');
        modalContent.innerHTML = `
            <button class="modal-close" id="sdShopModalClose" aria-label="Close"></button>
            <h3>Add New Branch</h3>
            <form id="sdShopForm" class="form">
                <input type="hidden" id="sdShopId" />
                <div class="form-row"><label>Name</label><input type="text" id="sdShopName" required /></div>
                <div class="form-row"><label>Phone</label><input type="text" id="sdShopPhone" /></div>
                <div class="form-row"><label>Email</label><input type="email" id="sdShopEmail" /></div>
                <div class="form-row"><label>Business Model</label>
                    <select id="sdShopBusinessModel">
                        <option value="B2B">B2B</option>
                        <option value="B2C">B2C</option>
                        <option value="C2C">C2C</option>
                    </select>
                </div>
                <div class="form-row"><label>Address</label><textarea id="sdShopAddress" rows="2"></textarea></div>
                <div class="form-row"><label>Description</label><textarea id="sdShopDescription" rows="2"></textarea></div>
                <div class="form-row">
  <label>Image</label>
  <input type="file" id="sdShopImage" accept="image/*" />
</div>
<div class="form-row">
  <div id="sdShopImagePreviewWrap" style="display:inline-block;position:relative;">
    <img id="sdShopImagePreview"
         style="display:none;max-width:140px;max-height:100px;object-fit:cover;border:1px solid #ddd" />
    <button type="button" id="sdRemoveShopImageBtn"
            style="display:none;position:absolute;top:-5px;right:-5px;background:red;color:#fff;border:none;border-radius:50%;width:20px;height:20px;line-height:18px;cursor:pointer;font-size:12px">
      ×
    </button>
  </div>
</div>

<div class="form-row">
  <label>QR Code</label>
  <input type="file" id="sdShopQrImage" accept="image/*" />
</div>
<div class="form-row">
  <div id="sdShopQrImagePreviewWrap" style="display:inline-block;position:relative;">
    <img id="sdShopQrImagePreview"
         style="display:none;max-width:140px;max-height:100px;object-fit:cover;border:1px solid #ddd" />
    <button type="button" id="sdRemoveShopQrBtn"
            style="display:none;position:absolute;top:-5px;right:-5px;background:red;color:#fff;border:none;border-radius:50%;width:20px;height:20px;line-height:18px;cursor:pointer;font-size:12px">
      ×
    </button>
  </div>
</div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary" id="sdSaveShopBtn">Save</button>
                    <button type="button" class="btn" id="sdCancelShopBtn">Cancel</button>
                </div>
            </form>
        `;
        document.getElementById('sdShopForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveShopFromForm();
        });
        document.getElementById('sdCancelShopBtn').addEventListener('click', () => {
            this.closeShopModal();
        });
        document.getElementById('sdShopModalClose')?.addEventListener('click', () => this.closeShopModal());

        const imageInput = document.getElementById('sdShopImage');
        const preview = document.getElementById('sdShopImagePreview');
        const removeBtn = document.getElementById('sdRemoveShopImageBtn');

        imageInput?.addEventListener('change', (e) => {
            const f = e.target.files[0];
            if (f && preview) {
                preview.src = URL.createObjectURL(f);
                preview.style.display = 'inline-block';
                removeBtn.style.display = 'inline-block';
                this.shopImageRemoved = false;
                this.currentShopImage = null; // new file will replace existing
            } else if (preview) {
                preview.style.display = 'none';
                preview.removeAttribute('src');
                removeBtn.style.display = 'none';
            }
        });

        removeBtn?.addEventListener('click', () => {
            if (imageInput) imageInput.value = '';
            if (preview) { preview.style.display = 'none'; preview.removeAttribute('src'); }
            removeBtn.style.display = 'none';
            this.shopImageRemoved = true;
            this.currentShopImage = null;
        });

        const qrInput = document.getElementById('sdShopQrImage');
        const qrPreview = document.getElementById('sdShopQrImagePreview');
        const qrRemoveBtn = document.getElementById('sdRemoveShopQrBtn');

        qrInput?.addEventListener('change', (e) => {
            const f = e.target.files[0];
            if (f && qrPreview) {
                qrPreview.src = URL.createObjectURL(f);
                qrPreview.style.display = 'inline-block';
                qrRemoveBtn.style.display = 'inline-block';
                this.shopQrRemoved = false;
                this.currentShopQr = null;
            } else if (qrPreview) {
                qrPreview.style.display = 'none';
                qrPreview.removeAttribute('src');
                qrRemoveBtn.style.display = 'none';
            }
        });

        qrRemoveBtn?.addEventListener('click', () => {
            if (qrInput) qrInput.value = '';
            if (qrPreview) { qrPreview.style.display = 'none'; qrPreview.removeAttribute('src'); }
            qrRemoveBtn.style.display = 'none';
            this.shopQrRemoved = true;
            this.currentShopQr = null;
        });
    }

    async saveShopFromForm() {
        const id = document.getElementById('sdShopId').value;
        const name = document.getElementById('sdShopName').value.trim();
        const phone = document.getElementById('sdShopPhone').value.trim();
        const email = document.getElementById('sdShopEmail').value.trim();
        const businessModel = document.getElementById('sdShopBusinessModel').value;
        const address = document.getElementById('sdShopAddress').value.trim();
        const description = document.getElementById('sdShopDescription').value.trim();

        if (!name) {
            alert('Branch name is required');
            return;
        }

        const saveBtn = document.getElementById('sdSaveShopBtn');
        if (saveBtn.disabled) return;
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            const shopData = { name, phone, email, businessModel, address, description };

            // preserve or clear fields when editing
            if (id) {
                // image: empty string "" means explicit clear; omit field to keep unchanged
                if (this.shopImageRemoved) {
                    shopData.image = "";
                } else if (this.currentShopImage) {
                    shopData.image = this.currentShopImage;
                }

                if (this.shopQrRemoved) {
                    shopData.qrcode = "";
                } else if (this.currentShopQr) {
                    shopData.qrcode = this.currentShopQr;
                }
            }

            // encrypt payload
            const encrypted = await encryptPayload(shopData);

            // build multipart/form-data: part "payload" is the encrypted JSON, part "file" is optional image
            const formData = new FormData();
            formData.append('payload', new Blob([JSON.stringify(encrypted)], { type: 'application/json' }));
            const fileInput = document.getElementById('sdShopImage');
            const file = fileInput?.files?.[0];
            if (file) formData.append('file', file);

            const qrInput = document.getElementById('sdShopQrImage');
            const qrFile = qrInput?.files?.[0];
            if (qrFile) formData.append('qrcodeFile', qrFile);

            const url = id ? `/api/shops/my/${id}` : '/api/shops/my';
            const method = id ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                body: formData,
                credentials: 'include'
            });

            let body = null;
            const text = await res.text().catch(() => '');
            try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }

            if (!res.ok) {
                const errMsg = (body && (body.error || body.message)) ? (body.error || body.message) : `Server returned ${res.status}`;
                throw new Error(errMsg);
            }

            // Decrypt response if encrypted
            let savedShop = body;
            if (body && (body.ciphertext || body.data)) {
                savedShop = await decryptPayload({ data: body.ciphertext || body.data });
            }

            if (id) {
                const index = this.shops.findIndex(s => s.id == id);
                if (index !== -1) this.shops[index] = savedShop;
            } else {
                this.shops.push(savedShop);
            }
            this.renderShopListModal();
            alert('Branch saved successfully');
        } catch (error) {
            console.error('Failed to save shop:', error);
            alert('Failed to save branch: ' + (error.message || 'unknown'));
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save';
        }
    }

    async deleteShop(id) {
        if (!confirm('Are you sure you want to delete this branch?')) return;

        try {
            const res = await fetch(`/api/shops/my/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) throw new Error('Failed to delete branch');
            this.shops = this.shops.filter(s => s.id != id);
            this.renderShopListModal();
            alert('Branch deleted successfully');
        } catch (error) {
            console.error('Failed to delete shop:', error);
            alert('Failed to delete branch');
        }
    }

    async saveProductFromForm() {
        const id = document.getElementById('sdProductId').value;
        const name = document.getElementById('sdName').value.trim();
        const priceRaw = document.getElementById('sdPrice').value;
        const price = priceRaw ? parseFloat(priceRaw) : NaN;
        const originalPriceValue = document.getElementById('sdOriginalPrice').value;
        const originalPrice = originalPriceValue ? (parseFloat(originalPriceValue) || null) : null;
        const stockRaw = document.getElementById('sdStock').value;
        const stock = stockRaw ? parseInt(stockRaw) : NaN;
        const unit = document.getElementById('sdUnit').value.trim();
        const categoryId = document.getElementById('sdCategoryInput').value;
        const imageFiles = this.selectedFiles;
        const description = document.getElementById('sdDescription').value.trim();

        // Basic validation
        const errors = [];
        if (!name) errors.push('Product name is required');
        if (!Number.isFinite(price) || price <= 0) errors.push('Price must be a number greater than 0');
        if (!Number.isInteger(stock) || stock < 0) errors.push('Stock must be 0 or greater');
        if (!categoryId) errors.push('Please choose a category');
        if (!unit) errors.push('Unit is required');

        if (errors.length) {
            this.showToast(errors.join('; '), 'danger');
            return;
        }

        // Disable submit buttons to prevent double submit
        const modal = document.getElementById('sdModal');
        const submitBtns = modal ? Array.from(modal.querySelectorAll('button[type="submit"], button.sd-save-product')) : [];
        submitBtns.forEach(b => { b.dataset.origText = b.textContent; b.disabled = true; b.textContent = 'Saving...'; });

        try {
            const inStock = true; // default for new products
            const display = true; // default

            const productData = {
                name,
                price,
                originalPrice,
                stockQuantity: stock,
                unit,
                categoryId: Number(categoryId),
                description,
                shopId: this.shops && this.shops.length ? this.shops[0].id : null,
                inStock,
                display
            };

            if (id) {
                productData.images = this.existingImages;
            }

            const encrypted = await encryptPayload(productData);

            const formData = new FormData();
            formData.append('payload', new Blob([JSON.stringify(encrypted)], { type: 'application/json' }));
            if (imageFiles.length > 0) {
                for (let i = 0; i < imageFiles.length; i++) {
                    formData.append('images', imageFiles[i]);
                }
            }

            const url = id ? `/api/products/my/${id}` : '/api/products/my';
            const method = id ? 'PUT' : 'POST';

            const res = await fetch(url, { method, body: formData, credentials: 'include' });

            const text = await res.text().catch(() => '');
            let body = null;
            try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }

            // Decrypt if encrypted format
            if (body && (body.ciphertext || body.data)) {
                try {
                    body = await decryptPayload({ data: body.ciphertext || body.data });
                } catch (e) {
                    console.warn('Failed to decrypt response', e);
                }
            }

            if (!res.ok) {
                const errMsg = (body && (body.error || body.message)) ? (body.error || body.message) : `Server returned ${res.status}`;
                this.showToast(`Failed to save product: ${errMsg}`, 'danger');
                console.error('saveProductFromForm error body:', body);
                return;
            }

            // Update local products array
            const savedProduct = body || {};
            if (id) {
                const index = this.products.findIndex(p => p.id == id);
                if (index !== -1) this.products[index] = savedProduct;
            } else {
                this.products.push(savedProduct);
            }
            this.filtered = [...this.products];
            this.renderProducts();
            this.updateStats();
            this.closeModal();
            this.showToast('Product saved successfully', 'success');
        } catch (error) {
            console.error('Failed to save product:', error);
            this.showToast('Failed to save product. Check console for details.', 'danger');
        } finally {
            submitBtns.forEach(b => { b.disabled = false; if (b.dataset.origText) b.textContent = b.dataset.origText; });
        }
    }


    async handleDelete(id) {
        if (!confirm('Are you sure you want to delete this product?')) return;

        try {
            const res = await fetch(`/api/products/my/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) throw new Error('Failed to delete product');
            this.products = this.products.filter(p => p.id != id);
            this.filtered = [...this.products];
            this.renderProducts();
            this.updateStats();
            alert('Product deleted successfully');
        } catch (error) {
            console.error('Failed to delete product:', error);
            alert('Failed to delete product');
        }
    }

    toggleActive(id) {
        const product = this.products.find(p => p.id == id);
        if (!product) return;

        const action = product.inStock ? 'deactivate' : 'activate';
        if (!confirm(`Are you sure you want to ${action} this product?`)) return;

        product.inStock = !product.inStock;
        this.updateProduct(product);
    }

    async updateProduct(product) {
        try {
            const encrypted = await encryptPayload(product);
            const formData = new FormData();
            formData.append('payload', new Blob([JSON.stringify(encrypted)], { type: 'application/json' }));

            const res = await fetch(`/api/products/my/${product.id}`, {
                method: 'PUT',
                body: formData,
                credentials: 'include'
            });

            if (!res.ok) throw new Error('Update failed');

            const body = await res.json();
            if (body.ciphertext || body.data) {
                const updated = await decryptPayload({ data: body.ciphertext || body.data });
                const index = this.products.findIndex(p => p.id == product.id);
                if (index !== -1) this.products[index] = updated;
            }

            this.filtered = [...this.products];
            this.renderProducts();
            this.updateStats();
            this.showToast('Product status updated', 'success');
        } catch (error) {
            // Revert
            product.inStock = !product.inStock;
            this.renderProducts();
            this.showToast('Failed to update product status', 'danger');
        }
    }

    updateStats() {
        document.getElementById('totalProducts').textContent = this.products.length;
        document.getElementById('activeProducts').textContent = this.products.filter(p => (p.display === undefined || p.display) && p.inStock && p.stockQuantity > 0).length;
        document.getElementById('outOfStock').textContent = this.products.filter(p => (p.display === undefined || p.display) && (!p.inStock || p.stockQuantity <= 0)).length;
    }

    showToast(message, type = 'info') {
        const toast = document.getElementById('sdToast');
        if (!toast) return;

        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.remove('hidden');
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
            toast.classList.add('hidden');
        }, 3000);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    renderCategoryTable() {
        const tbody = document.getElementById('sdCategoryTbody');
        tbody.innerHTML = this.categories.map(c => {
            let imgPath = c.image;
            let imgSrc = '/uploads/placeholder.png';
            if (imgPath) {
                imgSrc = encodeURI(imgPath);
            }

            return `
                <tr>
                    <td class="pt-image">
                        <img src="${imgSrc}" alt="${this.escapeHtml(c.name)}" style="height:48px;width:48px;object-fit:cover;border-radius:4px" />
                    </td>
                    <td>${this.escapeHtml(c.name)}</td>
                    <td>${this.escapeHtml(c.description || '')}</td>
                    <td>
                        <button class="btn btn-sm btn-danger" onclick="window.sellerDashboard.deleteCategory(${c.id})">Delete</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    renderCategoryForm() {
        const modalContent = document.querySelector('#sdCategoryModal .modal-content');
        modalContent.innerHTML = `
        <button class="modal-close" id="sdCategoryModalClose" aria-label="Close"></button>
        <h3>Add New Category</h3>
        <form id="sdCategoryForm" class="form">
            <input type="hidden" id="sdCategoryId">
            <div class="form-row">
                <label>Name</label>
                <input type="text" id="sdCategoryName" required />
            </div>
            <div class="form-row">
                <label>Description (optional)</label>
                <textarea id="sdCategoryDescription" rows="2"></textarea>
            </div>
            <div class="form-row">
                <label>Image</label>
                <input type="file" id="sdCategoryImage" accept="image/*" />
            </div>
            <div class="form-actions">
                <button type="button" class="btn" onclick="window.sellerDashboard.closeCategoryModal()">Cancel</button>
                <button type="submit" class="btn btn-primary">Save</button>
            </div>
        </form>
    `;
        document.getElementById('sdCategoryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCategoryFromForm();
        });
        // Re-attach close button event
        document.getElementById('sdCategoryModalClose')?.addEventListener('click', () => this.closeCategoryModal());
    }

    renderCategoryList() {
        const modalContent = document.querySelector('#sdCategoryModal .modal-content');
        modalContent.innerHTML = `
        <button class="modal-close" id="sdCategoryModalClose" aria-label="Close"></button>
        <h3>Manage Categories</h3>
        <div class="table-wrap">
            <table class="category-table">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Description</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.categories.map(c => {
            let imgSrc = '/uploads/placeholder.png';
            if (c.image) {
                imgSrc = encodeURI(c.image);
            }
            return `
                            <tr>
                                <td class="pt-image">
                                    <img src="${imgSrc}" alt="${this.escapeHtml(c.name)}" style="height:48px;width:48px;object-fit:cover;border-radius:4px" />
                                </td>
                                <td>${this.escapeHtml(c.name)}</td>
                                <td>${this.escapeHtml(c.description || '')}</td>
                                <td>
                                    <button class="btn btn-sm btn-danger" onclick="window.sellerDashboard.deleteCategory(${c.id})">Delete</button>
                                </td>
                            </tr>
                        `;
        }).join('')}
                </tbody>
            </table>
        </div>
        <div class="form-actions">
            <button class="btn" onclick="window.sellerDashboard.closeCategoryModal()">Close</button>
            <button class="btn btn-primary" onclick="window.sellerDashboard.openCategoryModalForNew()">+ Add New Category</button>
        </div>
    `;
        // Re-attach close button event
        document.getElementById('sdCategoryModalClose')?.addEventListener('click', () => this.closeCategoryModal());
    }

    async deleteCategory(id) {
        if (!confirm('Are you sure you want to delete this category?')) return;

        try {
            const res = await fetch(`/api/categories/my/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            let body = null;
            try { body = await res.json(); } catch (e) { body = null; }
            if (body && (body.ciphertext || body.data)) {
                body = await decryptPayload(body);
            }

            if (!res.ok) {
                const errMsg = (body && (body.error || body.message)) ? (body.error || body.message) : `Server returned ${res.status}`;
                throw new Error(errMsg);
            }

            this.categories = this.categories.filter(c => c.id != id);
            this.updateCategoryDropdowns();
            this.renderCategoryList();
            this.showToast('Category deleted', 'success');
        } catch (error) {
            console.error('Failed to delete category:', error);
            this.showToast('Failed to delete category', 'danger');
        }
    }

    openProfileModal() {
        if (!this.user) return;
        document.getElementById('sdProfileId').value = this.user.id || '';
        document.getElementById('sdProfileFullName').value = this.user.fullName || '';
        document.getElementById('sdProfilePhone').value = this.user.phone || '';
        document.getElementById('sdProfileRole').value = (this.user.role ? String(this.user.role).charAt(0).toUpperCase() + String(this.user.role).slice(1).toLowerCase() : 'Seller');
        document.getElementById('sdProfileAddress').value = this.user.address || '';
        document.getElementById('sdProfileModal').classList.remove('hidden');
    }

    closeProfileModal() {
        document.getElementById('sdProfileModal').classList.add('hidden');
    }

    async saveProfileFromForm() {
        const id = document.getElementById('sdProfileId').value;
        const fullName = document.getElementById('sdProfileFullName').value.trim();
        const phone = document.getElementById('sdProfilePhone').value.trim();
        const address = document.getElementById('sdProfileAddress').value.trim();
        const imageFile = document.getElementById('sdProfileImage').files[0];

        if (!fullName) {
            alert('Full name is required');
            return;
        }

        const saveBtn = document.getElementById('sdSaveProfileBtn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            const profileData = { fullName, phone, address };
            const encrypted = await encryptPayload(profileData);
            const formData = new FormData();
            formData.append('payload', new Blob([JSON.stringify(encrypted)], { type: 'application/json' }));
            if (imageFile) {
                formData.append('image', imageFile);
            }
            const res = await fetch('/api/users/profile', {
                method: 'PUT',
                body: formData,
                credentials: 'include'
            });
            if (!res.ok) throw new Error('Failed to save profile');
            const encryptedResponse = await res.json();
            const updatedUser = await decryptPayload(encryptedResponse);
            this.user = updatedUser;
            this.updateHeader(); // Update only header instead of full render
            this.closeProfileModal();
            this.showToast('Profile saved successfully', 'success');
        } catch (error) {
            console.error('Failed to save profile:', error);
            this.showToast('Failed to save profile', 'danger');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save';
        }
    }
}

// instantiate
new SellerDashboard();
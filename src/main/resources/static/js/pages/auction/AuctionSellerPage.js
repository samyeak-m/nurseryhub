import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import { Modal } from '../../components/Modal.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class AuctionSellerPage extends BaseComponent {
    constructor() {
        super();
        this.user = State.getUser();
        this.images = [];
        this.currentStep = 1;
        this.formData = {
            title: '',
            category: '',
            description: '',
            startingBid: 0,
            minIncrement: 0,
            duration: 7,
            specifications: {},
            images: []
        };
        this.init();
    }

    init() {
        // Check if user is logged in and is a seller
        if (!this.user) {
            window.location.href = 'login.html';
            return;
        }

        if (this.user.role !== 'seller' && this.user.role !== 'admin') {
            Utils.showToast('You need seller privileges to create auctions', 'error');
            setTimeout(() => {
                window.location.href = '../index.html';
            }, 2000);
            return;
        }

        // Initialize components


        this.renderPage();
    }

    renderPage() {
        this.renderProgressBar();
        this.renderStepContent();
        this.attachEventListeners();
    }

    renderProgressBar() {
        const progressBar = document.getElementById('progressBar');
        if (!progressBar) return;

        const steps = [
            { num: 1, label: 'Basic Info' },
            { num: 2, label: 'Details' },
            { num: 3, label: 'Images' },
            { num: 4, label: 'Review' }
        ];

        progressBar.innerHTML = `
            <div class="progress-steps">
                ${steps.map(step => `
                    <div class="progress-step ${this.currentStep >= step.num ? 'active' : ''} ${this.currentStep === step.num ? 'current' : ''}">
                        <div class="step-number">${step.num}</div>
                        <div class="step-label">${step.label}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderStepContent() {
        const content = document.getElementById('stepContent');
        if (!content) return;

        switch (this.currentStep) {
            case 1:
                content.innerHTML = this.getStep1HTML();
                break;
            case 2:
                content.innerHTML = this.getStep2HTML();
                break;
            case 3:
                content.innerHTML = this.getStep3HTML();
                break;
            case 4:
                content.innerHTML = this.getStep4HTML();
                break;
        }

        this.renderNavigationButtons();
    }

    getStep1HTML() {
        return `
            <div class="form-step">
                <h2>Basic Auction Information</h2>
                
                <div class="form-group">
                    <label for="auctionTitle">Auction Title *</label>
                    <input 
                        type="text" 
                        id="auctionTitle" 
                        value="${this.formData.title}"
                        placeholder="e.g., Premium Organic Produce - 50kg Mixed Vegetables"
                        required
                    >
                    <small>Be specific and descriptive</small>
                </div>

                <div class="form-group">
                    <label for="auctionCategory">Category *</label>
                    <select id="auctionCategory" required>
                        <option value="">Select a category</option>
                        <option value="Produce" ${this.formData.category === 'Produce' ? 'selected' : ''}>Produce</option>
                        <option value="Equipment" ${this.formData.category === 'Equipment' ? 'selected' : ''}>Equipment</option>
                        <option value="Seeds" ${this.formData.category === 'Seeds' ? 'selected' : ''}>Seeds</option>
                        <option value="Livestock" ${this.formData.category === 'Livestock' ? 'selected' : ''}>Livestock</option>
                        <option value="Infrastructure" ${this.formData.category === 'Infrastructure' ? 'selected' : ''}>Infrastructure</option>
                        <option value="Other" ${this.formData.category === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="auctionDescription">Description *</label>
                    <textarea 
                        id="auctionDescription" 
                        rows="6"
                        placeholder="Provide a detailed description of the item..."
                        required
                    >${this.formData.description}</textarea>
                    <small>Minimum 50 characters</small>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label for="startingBid">Starting Bid ($) *</label>
                        <input 
                            type="number" 
                            id="startingBid" 
                            value="${this.formData.startingBid}"
                            min="1"
                            step="0.01"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label for="minIncrement">Minimum Increment ($) *</label>
                        <input 
                            type="number" 
                            id="minIncrement" 
                            value="${this.formData.minIncrement || 5}"
                            min="1"
                            step="0.01"
                            required
                        >
                        <small>Minimum bid increase</small>
                    </div>
                </div>

                <div class="form-group">
                    <label for="auctionDuration">Auction Duration *</label>
                    <select id="auctionDuration" required>
                        <option value="1" ${this.formData.duration === 1 ? 'selected' : ''}>1 Day</option>
                        <option value="3" ${this.formData.duration === 3 ? 'selected' : ''}>3 Days</option>
                        <option value="5" ${this.formData.duration === 5 ? 'selected' : ''}>5 Days</option>
                        <option value="7" ${this.formData.duration === 7 ? 'selected' : ''}>7 Days</option>
                        <option value="10" ${this.formData.duration === 10 ? 'selected' : ''}>10 Days</option>
                        <option value="14" ${this.formData.duration === 14 ? 'selected' : ''}>14 Days</option>
                    </select>
                </div>
            </div>
        `;
    }

    getStep2HTML() {
        return `
            <div class="form-step">
                <h2>Item Specifications</h2>
                <p>Add specific details about your item to help bidders make informed decisions.</p>

                <div id="specificationsContainer">
                    ${Object.entries(this.formData.specifications).map(([key, value], index) => `
                        <div class="specification-row" data-index="${index}">
                            <input 
                                type="text" 
                                class="spec-key" 
                                placeholder="e.g., Weight"
                                value="${key}"
                            >
                            <input 
                                type="text" 
                                class="spec-value" 
                                placeholder="e.g., 50kg"
                                value="${value}"
                            >
                            <button type="button" class="btn-remove-spec" data-index="${index}">✕</button>
                        </div>
                    `).join('')}
                </div>

                <button type="button" class="btn-outline" id="addSpecBtn">
                    + Add Specification
                </button>

                <div class="form-group" style="margin-top: 2rem;">
                    <label>Additional Terms</label>
                    <div class="checkbox-group">
                        <label>
                            <input type="checkbox" id="inspectionAvailable">
                            Inspection available before auction end
                        </label>
                        <label>
                            <input type="checkbox" id="pickupOnly">
                            Pickup only (no shipping)
                        </label>
                        <label>
                            <input type="checkbox" id="immediatePayment">
                            Require immediate payment after auction
                        </label>
                    </div>
                </div>
            </div>
        `;
    }

    getStep3HTML() {
        return `
            <div class="form-step">
                <h2>Upload Images</h2>
                <p>Add high-quality images of your item. First image will be the main display image.</p>

                <div class="image-upload-area">
                    <input 
                        type="file" 
                        id="imageUpload" 
                        accept="image/*" 
                        multiple 
                        style="display: none;"
                    >
                    <label for="imageUpload" class="upload-label">
                        <div class="upload-icon">📷</div>
                        <p>Click to upload or drag and drop</p>
                        <small>PNG, JPG, GIF up to 10MB each (Max 10 images)</small>
                    </label>
                </div>

                <div class="uploaded-images" id="uploadedImages">
                    ${this.images.map((img, index) => `
                        <div class="uploaded-image-item" data-index="${index}">
                            <img src="${img.url}" alt="Upload ${index + 1}">
                            <button class="remove-image-btn" data-index="${index}">✕</button>
                            ${index === 0 ? '<span class="main-image-badge">Main</span>' : ''}
                        </div>
                    `).join('')}
                </div>

                ${this.images.length > 0 ? `
                    <div class="image-tips">
                        <h4>📝 Image Tips:</h4>
                        <ul>
                            <li>First image will be shown as the main image</li>
                            <li>Drag images to reorder</li>
                            <li>Use clear, well-lit photos</li>
                            <li>Show item from multiple angles</li>
                            <li>Include any defects or damage</li>
                        </ul>
                    </div>
                ` : ''}
            </div>
        `;
    }

    getStep4HTML() {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + this.formData.duration);

        return `
            <div class="form-step">
                <h2>Review Your Auction</h2>
                <p>Please review all details before creating your auction.</p>

                <div class="review-section">
                    <h3>Basic Information</h3>
                    <div class="review-grid">
                        <div class="review-item">
                            <label>Title:</label>
                            <span>${this.formData.title}</span>
                        </div>
                        <div class="review-item">
                            <label>Category:</label>
                            <span>${this.formData.category}</span>
                        </div>
                        <div class="review-item">
                            <label>Starting Bid:</label>
                            <span>${Utils.formatCurrency(this.formData.startingBid)}</span>
                        </div>
                        <div class="review-item">
                            <label>Minimum Increment:</label>
                            <span>${Utils.formatCurrency(this.formData.minIncrement)}</span>
                        </div>
                        <div class="review-item">
                            <label>Duration:</label>
                            <span>${this.formData.duration} days</span>
                        </div>
                        <div class="review-item">
                            <label>End Date:</label>
                            <span>${Utils.formatDate(endDate)}</span>
                        </div>
                    </div>
                </div>

                <div class="review-section">
                    <h3>Description</h3>
                    <p>${this.formData.description}</p>
                </div>

                ${Object.keys(this.formData.specifications).length > 0 ? `
                    <div class="review-section">
                        <h3>Specifications</h3>
                        <table class="review-table">
                            ${Object.entries(this.formData.specifications).map(([key, value]) => `
                                <tr>
                                    <th>${key}</th>
                                    <td>${value}</td>
                                </tr>
                            `).join('')}
                        </table>
                    </div>
                ` : ''}

                ${this.images.length > 0 ? `
                    <div class="review-section">
                        <h3>Images (${this.images.length})</h3>
                        <div class="review-images">
                            ${this.images.map((img, index) => `
                                <img src="${img.url}" alt="Image ${index + 1}">
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <div class="review-agreement">
                    <label class="checkbox-label">
                        <input type="checkbox" id="agreeToTerms" required>
                        I agree to the <a href="terms.html" target="_blank">terms and conditions</a> and confirm that all information provided is accurate
                    </label>
                </div>
            </div>
        `;
    }

    renderNavigationButtons() {
        const navigation = document.getElementById('navigationButtons');
        if (!navigation) return;

        navigation.innerHTML = `
            ${this.currentStep > 1 ? `
                <button type="button" class="btn-secondary" id="prevStepBtn">
                    ← Previous
                </button>
            ` : '<div></div>'}
            
            ${this.currentStep < 4 ? `
                <button type="button" class="btn btn-primary" id="nextStepBtn">
                    Next →
                </button>
            ` : `
                <button type="button" class="btn btn-primary" id="createAuctionBtn">
                    Create Auction
                </button>
            `}
        `;
    }

    attachEventListeners() {
        // Navigation buttons
        const prevBtn = document.getElementById('prevStepBtn');
        const nextBtn = document.getElementById('nextStepBtn');
        const createBtn = document.getElementById('createAuctionBtn');

        prevBtn?.addEventListener('click', () => this.previousStep());
        nextBtn?.addEventListener('click', () => this.nextStep());
        createBtn?.addEventListener('click', () => this.createAuction());

        // Step-specific listeners
        if (this.currentStep === 2) {
            this.attachStep2Listeners();
        } else if (this.currentStep === 3) {
            this.attachStep3Listeners();
        }
    }

    attachStep2Listeners() {
        // Add specification button
        const addSpecBtn = document.getElementById('addSpecBtn');
        addSpecBtn?.addEventListener('click', () => {
            this.addSpecification();
        });

        // Remove specification buttons
        const removeSpecBtns = document.querySelectorAll('.btn-remove-spec');
        removeSpecBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const index = btn.dataset.index;
                this.removeSpecification(index);
            });
        });
    }

    attachStep3Listeners() {
        // Image upload
        const imageUpload = document.getElementById('imageUpload');
        imageUpload?.addEventListener('change', (e) => {
            this.handleImageUpload(e.target.files);
        });

        // Drag and drop
        const uploadArea = document.querySelector('.image-upload-area');
        uploadArea?.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });

        uploadArea?.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });

        uploadArea?.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            this.handleImageUpload(e.dataTransfer.files);
        });

        // Remove image buttons
        const removeImageBtns = document.querySelectorAll('.remove-image-btn');
        removeImageBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.index);
                this.removeImage(index);
            });
        });
    }

    nextStep() {
        if (this.validateCurrentStep()) {
            this.saveCurrentStepData();
            this.currentStep++;
            this.renderPage();
            window.scrollTo(0, 0);
        }
    }

    previousStep() {
        this.saveCurrentStepData();
        this.currentStep--;
        this.renderPage();
        window.scrollTo(0, 0);
    }

    validateCurrentStep() {
        switch (this.currentStep) {
            case 1:
                return this.validateStep1();
            case 2:
                return true; // Optional step
            case 3:
                return this.validateStep3();
            default:
                return true;
        }
    }

    validateStep1() {
        const title = document.getElementById('auctionTitle')?.value.trim();
        const category = document.getElementById('auctionCategory')?.value;
        const description = document.getElementById('auctionDescription')?.value.trim();
        const startingBid = parseFloat(document.getElementById('startingBid')?.value || 0);
        const minIncrement = parseFloat(document.getElementById('minIncrement')?.value || 0);

        if (!title || title.length < 10) {
            Utils.showToast('Title must be at least 10 characters', 'error');
            return false;
        }

        if (!category) {
            Utils.showToast('Please select a category', 'error');
            return false;
        }

        if (!description || description.length < 50) {
            Utils.showToast('Description must be at least 50 characters', 'error');
            return false;
        }

        if (startingBid < 1) {
            Utils.showToast('Starting bid must be at least $1', 'error');
            return false;
        }

        if (minIncrement < 1) {
            Utils.showToast('Minimum increment must be at least $1', 'error');
            return false;
        }

        return true;
    }

    validateStep3() {
        if (this.images.length === 0) {
            Utils.showToast('Please upload at least one image', 'error');
            return false;
        }
        return true;
    }

    saveCurrentStepData() {
        switch (this.currentStep) {
            case 1:
                this.formData.title = document.getElementById('auctionTitle')?.value.trim();
                this.formData.category = document.getElementById('auctionCategory')?.value;
                this.formData.description = document.getElementById('auctionDescription')?.value.trim();
                this.formData.startingBid = parseFloat(document.getElementById('startingBid')?.value);
                this.formData.minIncrement = parseFloat(document.getElementById('minIncrement')?.value);
                this.formData.duration = parseInt(document.getElementById('auctionDuration')?.value);
                break;
            case 2:
                this.saveSpecifications();
                break;
        }
    }

    saveSpecifications() {
        const specs = {};
        const specRows = document.querySelectorAll('.specification-row');

        specRows.forEach(row => {
            const key = row.querySelector('.spec-key')?.value.trim();
            const value = row.querySelector('.spec-value')?.value.trim();
            if (key && value) {
                specs[key] = value;
            }
        });

        this.formData.specifications = specs;
    }

    addSpecification() {
        const container = document.getElementById('specificationsContainer');
        const index = document.querySelectorAll('.specification-row').length;

        const row = document.createElement('div');
        row.className = 'specification-row';
        row.dataset.index = index;
        row.innerHTML = `
            <input type="text" class="spec-key" placeholder="e.g., Weight">
            <input type="text" class="spec-value" placeholder="e.g., 50kg">
            <button type="button" class="btn-remove-spec" data-index="${index}">✕</button>
        `;

        container.appendChild(row);

        // Attach remove listener
        row.querySelector('.btn-remove-spec').addEventListener('click', () => {
            row.remove();
        });
    }

    removeSpecification(index) {
        const row = document.querySelector(`.specification-row[data-index="${index}"]`);
        row?.remove();
    }

    async handleImageUpload(files) {
        if (!files || files.length === 0) return;

        const maxImages = 10;
        const maxSize = 10 * 1024 * 1024; // 10MB

        if (this.images.length + files.length > maxImages) {
            Utils.showToast(`Maximum ${maxImages} images allowed`, 'error');
            return;
        }

        for (const file of files) {
            if (file.size > maxSize) {
                Utils.showToast(`${file.name} is too large. Max size is 10MB`, 'error');
                continue;
            }

            if (!file.type.startsWith('image/')) {
                Utils.showToast(`${file.name} is not an image file`, 'error');
                continue;
            }

            // Convert to base64 for preview
            const reader = new FileReader();
            reader.onload = (e) => {
                this.images.push({
                    file: file,
                    url: e.target.result
                });
                this.renderStepContent();
            };
            reader.readAsDataURL(file);
        }
    }

    removeImage(index) {
        this.images.splice(index, 1);
        this.renderStepContent();
    }

    async createAuction() {
        const agreeToTerms = document.getElementById('agreeToTerms');

        if (!agreeToTerms?.checked) {
            Utils.showToast('Please agree to the terms and conditions', 'error');
            return;
        }

        try {
            // Show loading
            Utils.showToast('Creating auction...', 'info');

            // Prepare auction data
            const auctionData = {
                ...this.formData,
                sellerId: this.user.id,
                sellerName: this.user.name,
                images: this.images.map(img => img.url),
                status: 'active',
                currentBid: this.formData.startingBid,
                bidCount: 0,
                bids: [],
                startDate: new Date().toISOString(),
                endDate: new Date(Date.now() + this.formData.duration * 24 * 60 * 60 * 1000).toISOString()
            };

            // Call API to create auction
            const result = await API.createAuction(auctionData);

            // Success
            Utils.showToast('Auction created successfully!', 'success');

            // Redirect to auction page
            setTimeout(() => {
                window.location.href = `auction.html?id=${result.id}`;
            }, 1500);

        } catch (error) {
            console.error('Error creating auction:', error);
            Utils.showToast('Failed to create auction. Please try again.', 'error');
        }
    }
}

// Initialize auction seller page
new AuctionSellerPage();
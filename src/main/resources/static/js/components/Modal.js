import { BaseComponent } from '../core/BaseComponent.js';

export class Modal extends BaseComponent {
    constructor(options = {}) {
        super();
        this.options = {
            title: 'Modal',
            content: '',
            showClose: true,
            showFooter: true,
            size: 'medium', // small, medium, large, fullscreen
            onOpen: null,
            onClose: null,
            ...options
        };
        this.isOpen = false;
    }

    create() {
        const modal = this.createElement('div', {
            className: `modal modal-${this.options.size}`,
            id: 'modal'
        });

        modal.innerHTML = `
            <div class="modal-overlay" id="modalOverlay"></div>
            <div class="modal-container">
                <div class="modal-header">
                    <h3 class="modal-title">${this.options.title}</h3>
                    ${this.options.showClose ? `
                        <button class="modal-close" id="modalClose">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    ` : ''}
                </div>
                <div class="modal-body" id="modalBody">
                    ${this.options.content}
                </div>
                ${this.options.showFooter ? `
                    <div class="modal-footer" id="modalFooter">
                        ${this.getFooterContent()}
                    </div>
                ` : ''}
            </div>
        `;

        document.body.appendChild(modal);
        this.element = modal;
        this.attachModalEventListeners();
    }

    getFooterContent() {
        if (this.options.footerContent) {
            return this.options.footerContent;
        }
        return `
            <button class="btn btn-secondary" id="modalCancel">Cancel</button>
            <button class="btn btn-primary" id="modalConfirm">Confirm</button>
        `;
    }

    attachModalEventListeners() {
        // Close button
        const closeBtn = this.$('#modalClose');
        closeBtn?.addEventListener('click', () => this.close());

        // Overlay click
        const overlay = this.$('#modalOverlay');
        overlay?.addEventListener('click', () => this.close());

        // Cancel button
        const cancelBtn = this.$('#modalCancel');
        cancelBtn?.addEventListener('click', () => this.close());

        // Confirm button
        const confirmBtn = this.$('#modalConfirm');
        confirmBtn?.addEventListener('click', () => {
            if (this.options.onConfirm) {
                this.options.onConfirm();
            }
            this.close();
        });

        // ESC key
        this.escHandler = (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        };
        document.addEventListener('keydown', this.escHandler);
    }

    open() {
        if (!this.element) {
            this.create();
        }

        this.element.classList.add('show');
        document.body.style.overflow = 'hidden';
        this.isOpen = true;

        if (this.options.onOpen) {
            this.options.onOpen();
        }
    }

    close() {
        if (this.element) {
            this.element.classList.remove('show');
            document.body.style.overflow = '';
            this.isOpen = false;

            if (this.options.onClose) {
                this.options.onClose();
            }

            // Remove from DOM after animation
            setTimeout(() => {
                this.destroy();
            }, 300);
        }
    }

    setContent(content) {
        const body = this.$('#modalBody');
        if (body) {
            body.innerHTML = content;
        }
    }

    setTitle(title) {
        const titleElement = this.$('.modal-title');
        if (titleElement) {
            titleElement.textContent = title;
        }
    }

    destroy() {
        document.removeEventListener('keydown', this.escHandler);
        if (this.element) {
            this.element.remove();
            this.element = null;
        }
        super.destroy();
    }

    // Static method for quick alerts
    static alert(title, message, callback) {
        const modal = new Modal({
            title: title,
            content: `<p>${message}</p>`,
            footerContent: '<button class="btn btn-primary" id="modalConfirm">OK</button>',
            onConfirm: callback
        });
        modal.open();
    }

    // Static method for confirmations
    static confirm(title, message, onConfirm, onCancel) {
        const modal = new Modal({
            title: title,
            content: `<p>${message}</p>`,
            onConfirm: onConfirm,
            onClose: onCancel
        });
        modal.open();
    }
}
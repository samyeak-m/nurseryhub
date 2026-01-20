import { BaseComponent } from '../../core/BaseComponent.js';
import { Navbar } from '../../components/Navbar.js';
import { Footer } from '../../components/Footer.js';
import API from '../../core/API.js';
import State from '../../core/State.js';
import { Utils } from '../../core/Utils.js';

class InformationPage extends BaseComponent {
    constructor() {
        super();
        this.infoId = null;
        this.info = null;
        this.relatedArticles = [];
        this.articles = [];
        this.category = null;
        this.tag = null;
        this.init();
    }

    async init() {
        console.log('InformationPage: Initializing...'); // Debug

        // Initialize theme
        State.initTheme();

        // Get info ID from URL
        const params = Utils.getUrlParams();
        this.infoId = params.id;
        this.category = params.category;
        this.tag = params.tag;

        console.log('URL params:', { id: this.infoId, category: this.category, tag: this.tag }); // Debug

        // Initialize components
        new Navbar();
        new Footer();

        if (this.infoId) {
            console.log('Loading single article with ID:', this.infoId);
            await this.loadArticle();
        } else {
            console.log('Loading articles list');
            await this.loadArticlesList();
        }
    }

    async loadArticle() {
        try {
            console.log('loadArticle: Starting...'); // Debug
            this.showLoading();

            // Get the article from API
            const info = await API.getInformationById(this.infoId);

            console.log('loadArticle: Received data:', info); // Debug

            if (!info) {
                console.error('Article not found for ID:', this.infoId);
                this.showError('Article Not Found', 'The article you\'re looking for doesn\'t exist.');
                return;
            }

            this.info = info;
            await this.loadRelatedArticles();
            this.renderArticle();

        } catch (error) {
            console.error('Error loading article:', error);
            Utils.showToast('Error loading article', 'error');
            this.showError('Error Loading Article', error.message);
        }
    }

    async loadRelatedArticles() {
        try {
            const articles = await API.getInformation({
                category: this.info.category,
                limit: 3
            });

            // Filter out the current article
            this.relatedArticles = articles.filter(a => a.id !== this.info.id).slice(0, 3);
            console.log('Related articles:', this.relatedArticles);
        } catch (error) {
            console.error('Error loading related articles:', error);
            this.relatedArticles = [];
        }
    }

    async loadArticlesList() {
        try {
            console.log('loadArticlesList: Starting...'); // Debug
            this.showLoading();

            const params = {};
            if (this.category) params.category = this.category;
            if (this.tag) params.tag = this.tag;

            const articles = await API.getInformation(params);
            console.log('loadArticlesList: Received articles:', articles); // Debug

            this.articles = articles || [];

            this.renderArticlesList(this.articles, this.category, this.tag);

        } catch (error) {
            console.error('Error loading articles:', error);
            Utils.showToast('Error loading articles', 'error');
            this.showError('Error Loading Articles', error.message);
        }
    }

    renderArticle() {
        console.log('renderArticle: Starting with info:', this.info); // Debug

        const main = document.getElementById('mainContent');
        if (!main) {
            console.error('Main content element not found!');
            return;
        }

        // Render breadcrumb
        const breadcrumb = document.getElementById('breadcrumb');
        if (breadcrumb) {
            breadcrumb.innerHTML = `
                <section class="breadcrumb-section">
                    <div class="container">
                        <nav class="breadcrumb">
                            <a href="/">Home</a>
                            <span>/</span>
                            <a href="/information">Information</a>
                            <span>/</span>
                            <a href="/information?category=${encodeURIComponent(this.info.category)}">${this.info.category}</a>
                            <span>/</span>
                            <span>${this.info.title}</span>
                        </nav>
                    </div>
                </section>
            `;
        }

        // Render full article
        main.innerHTML = `
            <!-- Article Header -->
            <section class="article-header-section" ${this.info.featuredImage || this.info.image ? `style="--header-bg-image: url('${this.info.featuredImage || this.info.image}')"` : ''}>
                <div class="container">
                    <div class="article-header-container">
                        <div class="article-category-badge">${this.info.category}</div>
                        <h1 class="article-title">${this.info.title}</h1>
                        
                        <div class="article-meta">
                            <div class="author-info">
                                <div class="author-avatar">${this.info.author?.name?.charAt(0) || 'A'}</div>
                                <div class="author-details">
                                    <strong>${this.info.author?.name || 'Agricultural Expert'}</strong>
                                    <span>${this.info.author?.title || 'Expert'}</span>
                                </div>
                            </div>
                            <div class="article-stats">
                                <span>📅 ${Utils.formatDate(this.info.publishedDate || this.info.date)}</span>
                                <span>📖 ${this.info.readTime || '5 min read'}</span>
                                <span>👁️ ${this.info.views || 0} views</span>
                                <span>❤️ ${this.info.likes || 0} likes</span>
                            </div>
                        </div>

                        <div class="article-actions">
                            <button class="btn-icon" id="likeBtn" title="Like">
                                ❤️ ${this.info.likes || 0}
                            </button>
                            <button class="btn-icon" id="bookmarkBtn" title="Bookmark">
                                🔖 Save
                            </button>
                            <button class="btn-icon" id="shareBtn" title="Share">
                                🔗 Share
                            </button>
                        </div>

                        ${this.info.pdf || this.info.featuredImage || this.info.image ? `
                            <div class="article-featured-media">
                                ${this.isPDF(this.info.pdf) ? `
                                    <div class="pdf-viewer-container">
                                        <div class="pdf-custom-controls">
                                            <div class="pdf-nav-controls">
                                                <button id="pdfPrevPage" class="btn-pdf-control" title="Previous Page">
                                                    ◀
                                                </button>
                                                <span id="pdfPageInfo" class="pdf-page-info">Page 1 / 1</span>
                                                <button id="pdfNextPage" class="btn-pdf-control" title="Next Page">
                                                    ▶
                                                </button>
                                            </div>
                                            <div class="pdf-zoom-controls">
                                                <button id="pdfZoomOut" class="btn-pdf-control" title="Zoom Out">
                                                    ➖
                                                </button>
                                                <span id="pdfZoomLevel" class="pdf-zoom-info">100%</span>
                                                <button id="pdfZoomIn" class="btn-pdf-control" title="Zoom In">
                                                    ➕
                                                </button>
                                            </div>
                                            <button id="pdfFullscreenBtn" class="btn-pdf-control" title="Fullscreen">
                                                🔍 Fullscreen
                                            </button>
                                        </div>
                                        <div id="pdfCanvasContainer" class="pdf-canvas-container">
                                            <canvas id="pdfCanvas"></canvas>
                                        </div>
                                    </div>
                                ` : `
                                    <img src="${this.info.featuredImage || this.info.image}" alt="${this.info.title}">
                                `}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </section>

            <!-- Article Content -->
            <section class="article-content-section">
                <div class="container">
                    <div class="article-content-container">
                        <div class="article-body">
                            ${this.info.content || `<p>${this.info.description || this.info.excerpt || 'No content available.'}</p>`}
                        </div>

                        ${this.info.tags && this.info.tags.length > 0 ? `
                            <div class="article-tags">
                                <h4>Tags:</h4>
                                <div class="tag-list">
                                    ${this.info.tags.map(tag => `
                                        <a href="/information?tag=${encodeURIComponent(tag)}" class="tag">#${tag}</a>
                                    `).join('')}
                                </div>
                            </div>
                        ` : ''}

                        ${this.info.references && this.info.references.length > 0 ? `
                            <div class="article-references">
                                <h4>References:</h4>
                                <ol class="references-list">
                                    ${this.info.references.map(ref => `
                                        <li>
                                            ${ref.url ? `<a href="${ref.url}" target="_blank" rel="noopener">${ref.title}</a>` : ref.title}
                                        </li>
                                    `).join('')}
                                </ol>
                            </div>
                        ` : ''}

                        <div class="article-footer">
                            <div class="author-bio">
                                <div class="author-avatar-large">${this.info.author?.name?.charAt(0) || 'A'}</div>
                                <div class="author-bio-content">
                                    <h4>${this.info.author?.name || 'Agricultural Expert'}</h4>
                                    <p class="author-title">${this.info.author?.title || 'Expert in Sustainable Farming'}</p>
                                    <p class="author-description">${this.info.author?.bio || 'Experienced agricultural expert sharing knowledge and best practices.'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Comments Section -->
            <section class="comments-section">
                <div class="container">
                    ${this.renderCommentsHTML()}
                </div>
            </section>

            <!-- Related Articles -->
            ${this.relatedArticles.length > 0 ? `
                <section class="related-articles-section">
                    <div class="container">
                        <h2>Related Articles</h2>
                        <div class="related-articles-grid">
                            ${this.relatedArticles.map(article => this.renderRelatedArticleCard(article)).join('')}
                        </div>
                    </div>
                </section>
            ` : ''}
        `;

        this.attachEventListeners();
    }

    renderCommentsHTML() {
        const comments = [
            { id: 1, user: 'Farm Owner', date: '2024-10-28', comment: 'Very informative article! Thank you for sharing.', likes: 5 },
            { id: 2, user: 'Green Thumb', date: '2024-10-27', comment: 'This helped me improve my crop yield significantly.', likes: 3 },
            { id: 3, user: 'Organic Farmer', date: '2024-10-26', comment: 'Great tips! Would love to see more content like this.', likes: 7 }
        ];

        return `
            <div class="comments-container">
                <h2>Comments (${comments.length})</h2>
                
                <div class="comment-form">
                    <h3>Leave a Comment</h3>
                    <form id="commentForm">
                        <textarea 
                            id="commentText" 
                            rows="4" 
                            placeholder="Share your thoughts..."
                            required
                        ></textarea>
                        <button type="submit" class="btn btn-primary">Post Comment</button>
                    </form>
                </div>

                <div class="comments-list">
                    ${comments.map(comment => `
                        <div class="comment-card">
                            <div class="comment-header">
                                <div class="comment-user">
                                    <div class="user-avatar">${comment.user.charAt(0)}</div>
                                    <div>
                                        <strong>${comment.user}</strong>
                                        <span class="comment-date">${Utils.formatDate(comment.date)}</span>
                                    </div>
                                </div>
                                <button class="comment-like-btn">👍 ${comment.likes}</button>
                            </div>
                            <p class="comment-text">${comment.comment}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderRelatedArticleCard(article) {
        return `
            <a href="/information?id=${article.id}" class="related-article-card">
                <img src="${article.image || article.featuredImage}" alt="${article.title}" loading="lazy">
                <div class="related-article-content">
                    <span class="article-category">${article.category}</span>
                    <h3>${article.title}</h3>
                    <p>${article.excerpt || article.description || ''}</p>
                    <div class="article-meta-small">
                        <span>📖 ${article.readTime || '5 min read'}</span>
                        <span>👁️ ${article.views || 0}</span>
                    </div>
                </div>
            </a>
        `;
    }

    renderArticlesList(articles, category, tag) {
        const main = document.getElementById('mainContent');
        if (!main) {
            console.error('Main element not found');
            return;
        }

        // Render breadcrumb
        const breadcrumb = document.getElementById('breadcrumb');
        if (breadcrumb) {
            let breadcrumbHTML = `
                <section class="breadcrumb-section">
                    <div class="container">
                        <nav class="breadcrumb">
                            <a href="/">Home</a>
                            <span>/</span>
                            <a href="/information">Information</a>
            `;

            if (category) {
                breadcrumbHTML += `
                    <span>/</span>
                    <span>${category}</span>
                `;
            }

            if (tag) {
                breadcrumbHTML += `
                    <span>/</span>
                    <span>#${tag}</span>
                `;
            }

            breadcrumbHTML += `
                        </nav>
                    </div>
                </section>
            `;

            breadcrumb.innerHTML = breadcrumbHTML;
        }

        let title = 'All Articles';
        if (category) title = `${category} Articles`;
        if (tag) title = `Articles tagged: ${tag}`;

        main.innerHTML = `
            <section class="information-list-section">
                <div class="container">
                    <div class="section-header">
                        <h1>${title}</h1>
                        <p class="section-subtitle">Discover expert agricultural knowledge and best practices</p>
                    </div>

                    ${articles.length === 0 ? `
                        <div class="no-results">
                            <div class="no-results-icon">📚</div>
                            <h3>No articles found</h3>
                            <p>Try adjusting your filters or check back later for new content.</p>
                            <a href="/information" class="btn btn-primary">View All Articles</a>
                        </div>
                    ` : `
                        <div class="articles-grid">
                            ${articles.map(article => this.renderArticleCard(article)).join('')}
                        </div>
                    `}
                </div>
            </section>
        `;
    }

    renderArticleCard(article) {
        return `
            <article class="article-card">
                <a href="/information?id=${article.id}" class="article-image">
                    <img src="${article.image || article.featuredImage || 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800'}" 
                         alt="${article.title}" 
                         loading="lazy">
                </a>
                <div class="article-card-content">
                    <div class="article-meta-top">
                        <span class="article-category">${article.category}</span>
                        <span class="article-date">📅 ${Utils.formatDate(article.publishedDate || article.date)}</span>
                    </div>
                    <h3 class="article-title">
                        <a href="/information?id=${article.id}">${article.title}</a>
                    </h3>
                    <p class="article-excerpt">${article.excerpt || article.description || 'Learn more about this agricultural topic...'}</p>
                    <div class="article-card-footer">
                        <div class="article-author">
                            <span class="author-avatar">${(article.author?.name || 'Expert').charAt(0)}</span>
                            <span class="author-name">${article.author?.name || 'Agricultural Expert'}</span>
                        </div>
                        <div class="article-stats">
                            <span>📖 ${article.readTime || '5 min read'}</span>
                            <span>👁️ ${article.views || 0}</span>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }

    isPDF(url) {
        if (!url) return false;
        return url.toLowerCase().endsWith('.pdf') || url.includes('pdf');
    }

    attachEventListeners() {
        // Initialize PDF.js viewer if PDF exists
        if (this.isPDF(this.info?.pdf)) {
            this.loadPDFJS();
        }

        // PDF controls
        const pdfFullscreenBtn = document.getElementById('pdfFullscreenBtn');
        const pdfPrevPage = document.getElementById('pdfPrevPage');
        const pdfNextPage = document.getElementById('pdfNextPage');
        const pdfZoomIn = document.getElementById('pdfZoomIn');
        const pdfZoomOut = document.getElementById('pdfZoomOut');

        pdfFullscreenBtn?.addEventListener('click', () => this.togglePDFFullscreen());
        pdfPrevPage?.addEventListener('click', () => this.changePDFPage(-1));
        pdfNextPage?.addEventListener('click', () => this.changePDFPage(1));
        pdfZoomIn?.addEventListener('click', () => this.changePDFZoom(0.2));
        pdfZoomOut?.addEventListener('click', () => this.changePDFZoom(-0.2));

        // Like button
        const likeBtn = document.getElementById('likeBtn');
        likeBtn?.addEventListener('click', () => this.likeArticle());

        // Bookmark button
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        bookmarkBtn?.addEventListener('click', () => this.bookmarkArticle());

        // Share button
        const shareBtn = document.getElementById('shareBtn');
        shareBtn?.addEventListener('click', () => this.shareArticle());

        // Comment form
        const commentForm = document.getElementById('commentForm');
        commentForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.postComment();
        });
    }

    async loadPDFJS() {
        // Load PDF.js library dynamically
        if (!window.pdfjsLib) {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            document.head.appendChild(script);

            await new Promise(resolve => {
                script.onload = () => {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                    resolve();
                };
            });
        }

        this.initPDFViewer();
    }

    async initPDFViewer() {
        // Set initial scale based on screen size
        const isMobile = window.innerWidth <= 768;
        this.currentPDFPage = 1;
        this.currentScale = isMobile ? 0.5 : 1.5; // Lower zoom for mobile

        const container = document.getElementById('pdfCanvasContainer');
        container.innerHTML = '<p style="color: white; padding: 2rem;">Loading PDF...</p>';

        try {
            const loadingTask = pdfjsLib.getDocument(this.info.pdf);
            this.pdfDocument = await loadingTask.promise;
            this.totalPDFPages = this.pdfDocument.numPages;

            // Clear loading message and create container for all pages
            container.innerHTML = '<div id="pdfPagesWrapper"></div>';
            const wrapper = document.getElementById('pdfPagesWrapper');

            // Render all pages
            const renderPromises = [];
            for (let pageNum = 1; pageNum <= this.totalPDFPages; pageNum++) {
                const pageContainer = document.createElement('div');
                pageContainer.className = 'pdf-page-container';
                pageContainer.setAttribute('data-page', pageNum);
                pageContainer.innerHTML = `<canvas id="pdfCanvas${pageNum}" class="pdf-page-canvas"></canvas>`;
                wrapper.appendChild(pageContainer);

                renderPromises.push(this.renderPDFPage(pageNum, `pdfCanvas${pageNum}`));
            }

            await Promise.all(renderPromises);

            this.updatePDFPageInfo();
            this.updatePDFZoomInfo();

            // Track current page on scroll
            this.enableScrollTracking();
        } catch (error) {
            console.error('Error loading PDF:', error);
            container.innerHTML = '<p style="color: white; padding: 2rem;">Error loading PDF. Please try again.</p>';
        }
    }

    async renderPDFPage(pageNum, canvasId = 'pdfCanvas') {
        if (!this.pdfDocument) return;

        try {
            const page = await this.pdfDocument.getPage(pageNum);
            const canvas = document.getElementById(canvasId);
            const context = canvas.getContext('2d');

            const viewport = page.getViewport({ scale: this.currentScale });
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            const renderContext = {
                canvasContext: context,
                viewport: viewport
            };

            await page.render(renderContext).promise;
        } catch (error) {
            console.error('Error rendering PDF page:', error);
        }
    }

    updatePDFPageInfo() {
        const pdfPageInfo = document.getElementById('pdfPageInfo');
        if (pdfPageInfo) {
            pdfPageInfo.textContent = `Page ${this.currentPDFPage} / ${this.totalPDFPages}`;
        }
    }

    updatePDFZoomInfo() {
        const pdfZoomLevel = document.getElementById('pdfZoomLevel');
        if (pdfZoomLevel) {
            pdfZoomLevel.textContent = `${Math.round(this.currentScale * 100)}%`;
        }
    }

    async changePDFZoom(delta) {
        const container = document.getElementById('pdfCanvasContainer');
        const previousScrollTop = container ? container.scrollTop : 0;
        const previousScrollLeft = container ? container.scrollLeft : 0;
        const previousScrollRatioY = container ? previousScrollTop / container.scrollHeight : 0;
        const previousScrollRatioX = container ? previousScrollLeft / container.scrollWidth : 0;

        this.currentScale += delta;

        if (this.currentScale < 0.5) this.currentScale = 0.5;
        if (this.currentScale > 3) this.currentScale = 3;

        // Re-render all pages with new scale
        const wrapper = document.getElementById('pdfPagesWrapper');
        if (wrapper && this.pdfDocument) {
            // Clear and re-render
            wrapper.innerHTML = '';

            // Use Promise.all to render all pages in parallel
            const renderPromises = [];
            for (let pageNum = 1; pageNum <= this.totalPDFPages; pageNum++) {
                const pageContainer = document.createElement('div');
                pageContainer.className = 'pdf-page-container';
                pageContainer.setAttribute('data-page', pageNum);
                pageContainer.innerHTML = `<canvas id="pdfCanvas${pageNum}" class="pdf-page-canvas"></canvas>`;
                wrapper.appendChild(pageContainer);

                renderPromises.push(this.renderPDFPage(pageNum, `pdfCanvas${pageNum}`));
            }

            // Wait for all pages to render
            await Promise.all(renderPromises);

            // Restore scroll position proportionally (both X and Y)
            if (container) {
                setTimeout(() => {
                    container.scrollTop = container.scrollHeight * previousScrollRatioY;
                    container.scrollLeft = container.scrollWidth * previousScrollRatioX;
                }, 100);
            }
        }

        this.updatePDFZoomInfo();
    }
    changePDFPage(direction) {
        if (!this.pdfDocument) return;

        const newPage = this.currentPDFPage + direction;

        if (newPage < 1 || newPage > this.totalPDFPages) return;

        this.currentPDFPage = newPage;

        // Scroll to the specific page with smooth animation
        const targetPage = document.querySelector(`.pdf-page-container[data-page="${this.currentPDFPage}"]`);
        const container = document.getElementById('pdfCanvasContainer');

        if (targetPage && container) {
            const containerTop = container.getBoundingClientRect().top;
            const pageTop = targetPage.getBoundingClientRect().top;
            const scrollOffset = pageTop - containerTop + container.scrollTop - 20; // 20px padding

            container.scrollTo({
                top: scrollOffset,
                behavior: 'smooth'
            });
        }

        this.updatePDFPageInfo();
    }

    enableScrollTracking() {
        const container = document.getElementById('pdfCanvasContainer');
        if (!container) return;

        let scrollTimeout;
        container.addEventListener('scroll', () => {
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                // Detect which page is currently in view
                const pages = document.querySelectorAll('.pdf-page-container');
                const containerRect = container.getBoundingClientRect();
                const containerMiddle = containerRect.top + (containerRect.height / 2);

                let closestPage = 1;
                let closestDistance = Infinity;

                pages.forEach((page, index) => {
                    const pageRect = page.getBoundingClientRect();
                    const pageMiddle = pageRect.top + (pageRect.height / 2);
                    const distance = Math.abs(pageMiddle - containerMiddle);

                    if (distance < closestDistance) {
                        closestDistance = distance;
                        closestPage = index + 1;
                    }
                });

                if (this.currentPDFPage !== closestPage) {
                    this.currentPDFPage = closestPage;
                    this.updatePDFPageInfo();
                }
            }, 100);
        });
    }

    togglePDFFullscreen() {
        const container = document.querySelector('.pdf-viewer-container');
        if (container) {
            if (!document.fullscreenElement) {
                container.requestFullscreen().catch(err => {
                    console.error('Error attempting to enable fullscreen:', err);
                });
            } else {
                document.exitFullscreen();
            }
        }
    }

    likeArticle() {
        if (this.info) {
            this.info.likes = (this.info.likes || 0) + 1;
            const likeBtn = document.getElementById('likeBtn');
            if (likeBtn) {
                likeBtn.innerHTML = `❤️ ${this.info.likes}`;
            }
            Utils.showToast('Article liked!', 'success');
        }
    }

    bookmarkArticle() {
        Utils.showToast('Article saved to bookmarks!', 'success');
    }

    shareArticle() {
        if (navigator.share) {
            navigator.share({
                title: this.info.title,
                text: this.info.excerpt || this.info.description,
                url: window.location.href
            }).catch(err => console.log('Error sharing:', err));
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(window.location.href);
            Utils.showToast('Link copied to clipboard!', 'success');
        }
    }

    postComment() {
        const commentText = document.getElementById('commentText');
        if (commentText && commentText.value.trim()) {
            Utils.showToast('Comment posted successfully!', 'success');
            commentText.value = '';
        }
    }

    showLoading() {
        const main = document.getElementById('mainContent');
        if (main) {
            main.innerHTML = `
                <div class="loading-container" style="min-height: 60vh; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                    <div class="loading-spinner"></div>
                    <p style="margin-top: 1rem; color: var(--text-secondary); font-size: 1.125rem;">Loading article...</p>
                </div>
            `;
        }
    }

    showError(title, message) {
        const main = document.getElementById('mainContent');
        if (main) {
            main.innerHTML = `
                <div class="container" style="padding: 4rem 2rem; text-align: center;">
                    <h1>${title}</h1>
                    <p>${message}</p>
                    <a href="/information" class="btn btn-primary">Back to Articles</a>
                </div>
            `;
        }
    }
}

// Initialize information page
new InformationPage();
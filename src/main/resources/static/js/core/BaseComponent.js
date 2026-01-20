/**
 * BaseComponent - Foundation class for all components
 * Provides reusable methods for DOM manipulation, event handling, and lifecycle management
 */
export class BaseComponent {
    constructor(elementId = null) {
        this.element = elementId ? document.getElementById(elementId) : null;
        this.state = {};
        this.listeners = [];
    }

    // Create element with attributes
    createElement(tag, attributes = {}, content = '') {
        const element = document.createElement(tag);

        Object.entries(attributes).forEach(([key, value]) => {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'dataset') {
                Object.entries(value).forEach(([dataKey, dataValue]) => {
                    element.dataset[dataKey] = dataValue;
                });
            } else if (key.startsWith('on')) {
                const event = key.substring(2).toLowerCase();
                element.addEventListener(event, value);
                this.listeners.push({ element, event, handler: value });
            } else {
                element.setAttribute(key, value);
            }
        });

        if (content) {
            element.innerHTML = content;
        }

        return element;
    }

    // Render content to element
    render(content) {
        if (this.element) {
            this.element.innerHTML = content;
        }
    }

    // Append child element
    append(child) {
        if (this.element && child) {
            this.element.appendChild(child);
        }
    }

    // Show element
    show() {
        if (this.element) {
            this.element.style.display = 'block';
        }
    }

    // Hide element
    hide() {
        if (this.element) {
            this.element.style.display = 'none';
        }
    }

    // Toggle visibility
    toggle() {
        if (this.element) {
            this.element.style.display =
                this.element.style.display === 'none' ? 'block' : 'none';
        }
    }

    // Add event listener
    addEventListener(event, selector, handler) {
        if (this.element) {
            this.element.addEventListener(event, (e) => {
                if (e.target.matches(selector)) {
                    handler(e);
                }
            });
        }
    }

    // Set state and trigger update
    setState(newState) {
        this.state = { ...this.state, ...newState };
        this.onStateChange();
    }

    // Override in child classes
    onStateChange() { }

    // Cleanup
    destroy() {
        this.listeners.forEach(({ element, event, handler }) => {
            element.removeEventListener(event, handler);
        });
        this.listeners = [];
    }

    // Query selector helper
    $(selector) {
        return this.element ? this.element.querySelector(selector) : null;
    }

    // Query selector all helper
    $$(selector) {
        return this.element ? this.element.querySelectorAll(selector) : [];
    }
}
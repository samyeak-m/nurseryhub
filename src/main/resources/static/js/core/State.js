/**
 * State Management System
 * Centralized state management with observer pattern
 */
class StateManager {
    constructor() {
        this.state = {
            user: null,
            cart: {
                items: [],
                total: 0
            },
            theme: 'theme1-green',
            searchQuery: '',
            filters: {},
            currentPage: 'home'
        };
        this.observers = [];
        this.loadPersistedState();
    }

    // Load persisted state from localStorage
    loadPersistedState() {
        // Load user
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                this.state.user = JSON.parse(storedUser);
            } catch (e) {
                console.error('Error loading user:', e);
            }
        }

        // Load cart
        const storedCart = localStorage.getItem('cart');
        if (storedCart) {
            try {
                const cartItems = JSON.parse(storedCart);
                this.state.cart = {
                    items: cartItems,
                    total: this.calculateCartTotal(cartItems)
                };
            } catch (e) {
                console.error('Error loading cart:', e);
            }
        }

        // Load theme
        const storedTheme = localStorage.getItem('theme');
        if (storedTheme) {
            this.state.theme = storedTheme;
        }
    }

    // Get state
    getState() {
        return { ...this.state };
    }

    // Set state and notify observers
    setState(newState) {
        const oldState = { ...this.state };
        this.state = { ...this.state, ...newState };
        this.notifyObservers(oldState, this.state);
    }

    // Subscribe to state changes
    subscribe(observer) {
        this.observers.push(observer);
        return () => {
            this.observers = this.observers.filter(obs => obs !== observer);
        };
    }

    // Notify all observers
    notifyObservers(oldState, newState) {
        this.observers.forEach(observer => observer(oldState, newState));
    }

    // User methods
    setUser(user) {
        this.setState({ user });
        localStorage.setItem('user', JSON.stringify(user));
    }

    getUser() {
        return this.state.user;
    }

    logout() {
        this.setState({
            user: null,
            cart: { items: [], total: 0 }
        });
        localStorage.removeItem('user');
        localStorage.removeItem('cart');
    }

    // Cart methods
    getCart() {
        return this.state.cart;
    }

    addToCart(item) {
        console.log('State.addToCart called with:', item.id, 'quantity:', item.quantity, 'stock:', item.stock);
        const cartItems = [...this.state.cart.items];
        const existingIndex = cartItems.findIndex(i => i.id === item.id);
        const quantityToAdd = item.quantity || 1;
        const itemStock = item.stock || item.stockQuantity || 999;

        console.log('existingIndex:', existingIndex, 'quantityToAdd:', quantityToAdd, 'itemStock:', itemStock);

        if (existingIndex > -1) {
            // Item already exists in cart
            const currentQuantity = cartItems[existingIndex].quantity;
            console.log('Item exists in cart. Current quantity:', currentQuantity);

            // If trying to add just 1 item (from product card), show already in cart message
            if (quantityToAdd === 1) {
                console.log('Returning already_in_cart message');
                return {
                    success: false,
                    error: 'already_in_cart',
                    message: `This product is already in your cart (${currentQuantity} item${currentQuantity > 1 ? 's' : ''})`,
                    currentInCart: currentQuantity,
                    stock: itemStock
                };
            }

            const newQuantity = currentQuantity + quantityToAdd;

            // Check stock limit
            if (newQuantity > itemStock) {
                // Return error info
                return {
                    success: false,
                    error: 'stock_limit',
                    message: `Cannot add more. Only ${itemStock} items available (${currentQuantity} already in cart)`,
                    currentInCart: currentQuantity,
                    stock: itemStock
                };
            }

            cartItems[existingIndex].quantity = newQuantity;
        } else {
            // New item - check if quantity exceeds stock
            if (quantityToAdd > itemStock) {
                return {
                    success: false,
                    error: 'stock_limit',
                    message: `Cannot add ${quantityToAdd} items. Only ${itemStock} available`,
                    stock: itemStock
                };
            }

            cartItems.push({ ...item, quantity: quantityToAdd });
        }

        const cart = {
            items: cartItems,
            total: this.calculateCartTotal(cartItems)
        };

        this.setState({ cart });
        localStorage.setItem('cart', JSON.stringify(cartItems));

        console.log('Returning success');
        return {
            success: true,
            message: 'Item added to cart'
        };
    }

    removeFromCart(itemId) {
        const cartItems = this.state.cart.items.filter(item => item.id !== itemId);
        const cart = {
            items: cartItems,
            total: this.calculateCartTotal(cartItems)
        };
        this.setState({ cart });
        localStorage.setItem('cart', JSON.stringify(cartItems));
    }

    updateCartItem(itemId, quantity) {
        const cartItems = this.state.cart.items.map(item =>
            item.id === itemId ? { ...item, quantity } : item
        );
        const cart = {
            items: cartItems,
            total: this.calculateCartTotal(cartItems)
        };
        this.setState({ cart });
        localStorage.setItem('cart', JSON.stringify(cartItems));
    }

    clearCart() {
        this.setState({ cart: { items: [], total: 0 } });
        localStorage.removeItem('cart');
    }

    calculateCartTotal(items) {
        return items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    getCartTotal() {
        return this.state.cart.total;
    }

    getCartItemCount() {
        return this.state.cart.items.length;
    }

    // Theme methods
    setTheme(theme) {
        this.setState({ theme });
        localStorage.setItem('theme', theme);
        this.applyTheme(theme);
    }

    applyTheme(theme) {
        // Remove all theme classes
        const themes = ['theme1-green', 'theme2-modern', 'theme3-minimal', 'theme4-vibrant', 'theme5-dark'];
        themes.forEach(t => document.body.classList.remove(t));

        // Add selected theme class
        document.body.classList.add(theme);

        console.log('Theme applied:', theme); // Debug log
    }

    initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'theme1-green';
        this.applyTheme(savedTheme);
        this.state.theme = savedTheme;
    }

    getTheme() {
        return this.state.theme;
    }
}

export default new StateManager();
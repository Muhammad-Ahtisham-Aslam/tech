// API Configuration
const API_URL = 'http://localhost:5000/api';

// Global state
let currentUser = null;
let authToken = null;
let cartItems = [];

// DOM Elements
const productsGrid = document.getElementById('products-grid');
const dealsGrid = document.getElementById('deals-grid');
const cartButton = document.getElementById('cart-button');
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const closeCart = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotal = document.getElementById('cart-total');
const cartCount = document.getElementById('cart-count');
const userButton = document.getElementById('user-button');
const authModal = document.getElementById('auth-modal');
const checkoutModal = document.getElementById('checkout-modal');
const closeModal = document.getElementById('close-modal');
const closeCheckout = document.getElementById('close-checkout');
const showSignup = document.getElementById('show-signup');
const showLogin = document.getElementById('show-login');
const loginFormContainer = document.getElementById('login-form-container');
const signupFormContainer = document.getElementById('signup-form-container');
const checkoutBtn = document.getElementById('checkout-btn');
const checkoutForm = document.getElementById('checkout-form');
const paymentSelect = document.getElementById('checkout-payment');
const paymentDetails = document.getElementById('payment-details');

// Helper Functions
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-5 z-50 px-6 py-3 rounded-lg shadow-lg text-white font-bold ${
        type === 'success' ? 'bg-green-500' : 'bg-red-500'
    }`;
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

function getAuthHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
    };
}

// Load products
async function loadProducts() {
    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();
        
        const regularProducts = products.filter(p => !p.isDeal);
        const deals = products.filter(p => p.isDeal);
        
        renderProducts(regularProducts);
        renderDeals(deals);
    } catch (error) {
        console.error('Error loading products:', error);
        showNotification('Failed to load products', 'error');
    }
}

function renderProducts(products) {
    if (!productsGrid) return;
    productsGrid.innerHTML = products.map((product, index) => `
        <div class="product-card bg-gray-700 rounded-lg shadow-lg overflow-hidden fade-in" style="animation-delay: ${index * 0.1}s">
            <div class="relative">
                <div class="product-image-container h-64">
                    <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover" onerror="this.src='https://via.placeholder.com/300x300?text=${product.name}'">
                </div>
                ${product.originalPrice ? `
                    <div class="absolute top-2 right-2 bg-red-600 text-white px-2 py-1 rounded-full text-xs font-bold">
                        ${Math.round((1 - product.price/product.originalPrice) * 100)}% OFF
                    </div>
                ` : ''}
            </div>
            <div class="p-6">
                <h3 class="text-xl font-semibold mb-2 text-white">${product.name}</h3>
                <p class="text-gray-400 text-sm mb-4">${product.description}</p>
                <div class="flex justify-between items-center">
                    <span class="text-blue-400 font-bold">Rs.${product.price.toLocaleString()}</span>
                    ${product.originalPrice ? `<span class="text-gray-500 line-through text-sm">Rs.${product.originalPrice.toLocaleString()}</span>` : ''}
                </div>
                <div class="mt-3 flex items-center">
                    <div class="flex text-yellow-400">
                        ${renderStars(product.rating)}
                    </div>
                    <span class="text-gray-400 text-sm ml-2">(${product.reviews} reviews)</span>
                </div>
                <button onclick="addToCart('${product.id}')" class="mt-4 w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 transition duration-300">
                    Add to Cart
                </button>
            </div>
        </div>
    `).join('');
}

function renderDeals(deals) {
    if (!dealsGrid) return;
    dealsGrid.innerHTML = deals.map((deal, index) => `
        <div class="deal-card bg-gray-800 border border-gray-700 rounded-lg p-6 transform hover:scale-105 transition duration-300 fade-in" style="animation-delay: ${index * 0.1}s">
            <div class="relative">
                <img src="${deal.image}" alt="${deal.name}" class="w-full rounded-lg mb-4" onerror="this.src='https://via.placeholder.com/400x300?text=${deal.name}'">
                <div class="absolute top-2 right-2 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                    -${deal.discount || Math.round((1 - deal.price/deal.originalPrice) * 100)}%
                </div>
            </div>
            <h3 class="text-xl font-bold mb-2 text-white">${deal.name}</h3>
            <div class="flex items-center mb-4">
                <p class="font-bold text-blue-400 mr-2">Rs.${deal.price.toLocaleString()}</p>
                <p class="text-gray-500 line-through text-sm">Rs.${deal.originalPrice.toLocaleString()}</p>
            </div>
            <p class="text-gray-400 text-sm mb-4">${deal.description}</p>
            <div class="flex justify-between items-center mb-4">
                <div class="flex text-yellow-400 text-sm">
                    ${renderStars(deal.rating)}
                </div>
                <span class="text-gray-400 text-sm">(${deal.reviews} reviews)</span>
            </div>
            <button onclick="addToCart('${deal.id}')" class="block w-full px-4 py-2 bg-blue-600 text-white text-center rounded hover:bg-blue-500 transition duration-300">
                Add to Cart
            </button>
        </div>
    `).join('');
}

function renderStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '<i class="fas fa-star"></i>';
    if (hasHalfStar) stars += '<i class="fas fa-star-half-alt"></i>';
    const emptyStars = 5 - Math.ceil(rating);
    for (let i = 0; i < emptyStars; i++) stars += '<i class="far fa-star"></i>';
    return stars;
}

// ============= CART FUNCTIONS =============

window.addToCart = async function(productId) {
    if (currentUser && currentUser.role === 'admin') {
        showNotification('Admin cannot add items to cart', 'error');
        return;
    }
    if (!authToken) {
        showNotification('Please login first', 'error');
        openAuthModal();
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/cart/add`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ productId, quantity: 1 })
        });
        
        if (response.ok) {
            showNotification('Product added to cart!');
            await loadCart();
        } else {
            const error = await response.json();
            showNotification(error.error || 'Failed to add to cart', 'error');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showNotification('Failed to add to cart', 'error');
    }
};

async function loadCart() {
    if (!authToken) return;
    if (currentUser && currentUser.role === 'admin') {
        cartItems = [];
        updateCartUI();
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/cart`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const cart = await response.json();
            cartItems = cart.items || [];
            updateCartUI();
        } else if (response.status === 401) {
            logout();
        }
    } catch (error) {
        console.error('Error loading cart:', error);
    }
}

function updateCartUI() {
    const itemCount = cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);
    if (cartCount) cartCount.textContent = itemCount;
    
    if (!cartItemsContainer) return;
    
    if (cartItems.length === 0) {
        cartItemsContainer.innerHTML = '<div class="text-center text-gray-400 py-8">Your cart is empty</div>';
        if (cartTotal) cartTotal.textContent = 'Rs. 0';
        return;
    }
    
    const total = cartItems.reduce((sum, item) => sum + ((item.product?.price || item.price) * (item.quantity || 1)), 0);
    if (cartTotal) cartTotal.textContent = `Rs. ${total.toLocaleString()}`;
    
    cartItemsContainer.innerHTML = cartItems.map(item => `
        <div class="flex gap-4 border-b border-gray-700 pb-4">
            <img src="${item.product?.image || 'https://via.placeholder.com/80'}" alt="${item.product?.name}" class="w-20 h-20 object-cover rounded" onerror="this.src='https://via.placeholder.com/80'">
            <div class="flex-1">
                <h4 class="font-semibold text-white">${item.product?.name || 'Product'}</h4>
                <p class="text-blue-400">Rs. ${((item.product?.price || item.price)).toLocaleString()}</p>
                <div class="flex items-center gap-2 mt-2">
                    <button onclick="updateQuantity('${item.productId}', ${(item.quantity || 1) - 1})" class="px-2 py-1 bg-gray-700 rounded hover:bg-gray-600 text-white">-</button>
                    <span class="text-white">${item.quantity || 1}</span>
                    <button onclick="updateQuantity('${item.productId}', ${(item.quantity || 1) + 1})" class="px-2 py-1 bg-gray-700 rounded hover:bg-gray-600 text-white">+</button>
                    <button onclick="removeFromCart('${item.productId}')" class="ml-auto text-red-500 hover:text-red-400">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

window.updateQuantity = async function(productId, quantity) {
    if (quantity <= 0) {
        await removeFromCart(productId);
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/cart/update`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ productId, quantity })
        });
        
        if (response.ok) {
            await loadCart();
        }
    } catch (error) {
        console.error('Error updating quantity:', error);
    }
};

window.removeFromCart = async function(productId) {
    try {
        const response = await fetch(`${API_URL}/cart/remove/${productId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            await loadCart();
            showNotification('Item removed from cart');
        }
    } catch (error) {
        console.error('Error removing from cart:', error);
    }
};

// ============= AUTH FUNCTIONS =============

function openAuthModal() {
    if (authModal) {
        authModal.classList.add('open');
    } else {
        console.error('Auth modal not found');
        alert('Login feature is loading. Please try again in a moment.');
    }
}

function closeAuthModal() {
    if (authModal) authModal.classList.remove('open');
}

async function login(email, password) {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showNotification(`Welcome back, ${currentUser.name}!`);
            closeAuthModal();
            updateCartForAdmin();
            await loadCart();
            updateUserUI();
        } else {
            const error = await response.json();
            showNotification(error.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showNotification('Login failed', 'error');
    }
}

async function signup(name, email, password) {
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        
        if (response.ok) {
            const data = await response.json();
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showNotification(`Welcome to Twin Gadget, ${name}!`);
            closeAuthModal();
            updateCartForAdmin();
            await loadCart();
            updateUserUI();
        } else {
            const error = await response.json();
            showNotification(error.error || 'Signup failed', 'error');
        }
    } catch (error) {
        console.error('Signup error:', error);
        showNotification('Signup failed', 'error');
    }
}

function logout() {
    currentUser = null;
    authToken = null;
    cartItems = [];
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    showNotification('Logged out successfully');
    updateUserUI();
    updateCartUI();
    updateCartForAdmin();
}

function updateCartForAdmin() {
    if (cartButton) {
        if (currentUser && currentUser.role === 'admin') {
            cartButton.style.display = 'none';
        } else {
            cartButton.style.display = 'flex';
        }
    }
}

function updateUserUI() {
    if (currentUser) {
        if (currentUser.role === 'admin') {
            userButton.innerHTML = `<i class="fas fa-user-cog text-xl"></i>`;
            userButton.title = `Admin: ${currentUser.name}`;
            userButton.onclick = () => openAdminModal();
            const myOrdersBtn = document.getElementById('my-orders-btn');
            if (myOrdersBtn) myOrdersBtn.style.display = 'none';
        } else {
            userButton.innerHTML = `<i class="fas fa-user-circle text-xl"></i>`;
            userButton.title = `${currentUser.name} (Click for profile)`;
            userButton.onclick = () => openProfileModal();
            const myOrdersBtn = document.getElementById('my-orders-btn');
            if (myOrdersBtn) myOrdersBtn.style.display = 'block';
        }
    } else {
        userButton.innerHTML = `<i class="fas fa-user text-xl"></i>`;
        userButton.title = 'Login/Signup';
        userButton.onclick = () => openAuthModal();
        const myOrdersBtn = document.getElementById('my-orders-btn');
        if (myOrdersBtn) myOrdersBtn.style.display = 'none';
    }
}

// ============= USER PROFILE FUNCTIONS =============

async function loadUserProfile() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const user = await response.json();
            const profileName = document.getElementById('profile-name');
            const profileEmail = document.getElementById('profile-email');
            const profilePhone = document.getElementById('profile-phone');
            const profileAddress = document.getElementById('profile-address');
            const profileCreated = document.getElementById('profile-created');
            
            if (profileName) profileName.value = user.name || '';
            if (profileEmail) profileEmail.value = user.email || '';
            if (profilePhone) profilePhone.value = user.phone || '';
            if (profileAddress) profileAddress.value = user.address || '';
            if (profileCreated) profileCreated.textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '';
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

async function updateUserProfile() {
    const profileData = {
        name: document.getElementById('profile-name')?.value,
        phone: document.getElementById('profile-phone')?.value,
        address: document.getElementById('profile-address')?.value
    };
    
    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(profileData)
        });
        
        if (response.ok) {
            const updatedUser = await response.json();
            currentUser = { ...currentUser, ...updatedUser };
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showNotification('Profile updated successfully!');
            closeProfileModal();
        } else {
            showNotification('Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showNotification('Failed to update profile', 'error');
    }
}

function openProfileModal() {
    loadUserProfile();
    const profileModal = document.getElementById('profile-modal');
    if (profileModal) profileModal.classList.add('open');
}

function closeProfileModal() {
    const profileModal = document.getElementById('profile-modal');
    if (profileModal) profileModal.classList.remove('open');
}

// ============= ORDER HISTORY & TRACKING FUNCTIONS =============

async function loadUserOrders() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_URL}/orders/user`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const orders = await response.json();
            renderOrders(orders);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        showNotification('Failed to load orders', 'error');
    }
}

function renderOrders(orders) {
    const container = document.getElementById('orders-list');
    if (!container) return;
    
    if (orders.length === 0) {
        container.innerHTML = '<div class="text-center text-gray-400 py-8">No orders yet</div>';
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="bg-gray-700 p-4 rounded-lg">
            <div class="flex justify-between items-start mb-3">
                <div>
                    <p class="text-sm text-gray-400">Order ID: ${order.id}</p>
                    <p class="text-sm text-gray-400">Date: ${new Date(order.orderDate).toLocaleDateString()}</p>
                </div>
                <div class="text-right">
                    <span class="px-2 py-1 rounded text-xs font-bold ${getStatusColor(order.status)}">${order.status}</span>
                    <p class="text-blue-400 font-bold mt-1">Rs. ${order.totalAmount.toLocaleString()}</p>
                </div>
            </div>
            <div class="border-t border-gray-600 pt-3">
                <p class="text-sm text-gray-400 mb-2">Items:</p>
                ${order.items.map(item => `
                    <div class="flex justify-between text-sm">
                        <span>${item.productName} x ${item.quantity}</span>
                        <span>Rs. ${item.total.toLocaleString()}</span>
                    </div>
                `).join('')}
            </div>
            <div class="border-t border-gray-600 pt-3 mt-3">
                <p class="text-sm"><span class="text-gray-400">Payment:</span> ${order.paymentMethod}</p>
                <p class="text-sm"><span class="text-gray-400">Shipping:</span> ${order.shippingAddress}</p>
                <p class="text-sm"><span class="text-gray-400">Phone:</span> ${order.phoneNumber}</p>
            </div>
        </div>
    `).join('');
}

function getStatusColor(status) {
    switch(status) {
        case 'pending': return 'bg-yellow-600';
        case 'processing': return 'bg-blue-600';
        case 'shipped': return 'bg-purple-600';
        case 'delivered': return 'bg-green-600';
        case 'cancelled': return 'bg-red-600';
        default: return 'bg-gray-600';
    }
}

async function trackOrder(orderId) {
    if (!orderId) {
        showNotification('Please enter Order ID', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/orders/track/${orderId}`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const order = await response.json();
            const trackContent = document.getElementById('track-order-content');
            trackContent.innerHTML = `
                <div class="space-y-4">
                    <div class="bg-gray-700 p-4 rounded-lg">
                        <div class="flex justify-between">
                            <h3 class="font-bold">Order ID: ${order.id}</h3>
                            <span class="px-2 py-1 rounded text-xs font-bold ${getStatusColor(order.status)}">${order.status}</span>
                        </div>
                        <p class="text-sm text-gray-400 mt-2">Date: ${new Date(order.orderDate).toLocaleDateString()}</p>
                        <p class="text-blue-400 font-bold mt-2">Total: Rs. ${order.totalAmount.toLocaleString()}</p>
                    </div>
                    <div class="bg-gray-700 p-4 rounded-lg">
                        <h4 class="font-bold mb-3">Order Items</h4>
                        ${order.items.map(item => `
                            <div class="flex justify-between py-2 border-b border-gray-600">
                                <span>${item.productName} x ${item.quantity}</span>
                                <span>Rs. ${item.total.toLocaleString()}</span>
                            </div>
                        `).join('')}
                    </div>
                    <div class="bg-gray-700 p-4 rounded-lg">
                        <h4 class="font-bold mb-3">Shipping Info</h4>
                        <p class="text-sm">Address: ${order.shippingAddress}</p>
                        <p class="text-sm">Phone: ${order.phoneNumber}</p>
                        <p class="text-sm">Payment: ${order.paymentMethod}</p>
                    </div>
                    <button onclick="closeTrackModal()" class="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-500">Close</button>
                </div>
            `;
        } else {
            showNotification('Order not found', 'error');
        }
    } catch (error) {
        console.error('Error tracking order:', error);
        showNotification('Failed to track order', 'error');
    }
}

function closeTrackModal() {
    const modal = document.getElementById('track-order-modal');
    if (modal) modal.classList.remove('open');
    document.getElementById('track-order-content').innerHTML = `
        <div class="text-center py-8">
            <i class="fas fa-truck fa-4x text-blue-400 mb-4"></i>
            <p class="text-gray-400">Enter your Order ID to track</p>
            <input type="text" id="track-order-id" placeholder="Order ID" class="w-full mt-4 px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white">
            <button id="track-order-btn" class="mt-4 px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-500">Track Order</button>
        </div>
    `;
    document.getElementById('track-order-btn')?.addEventListener('click', () => {
        const orderId = document.getElementById('track-order-id')?.value;
        trackOrder(orderId);
    });
}

// ============= ADMIN DASHBOARD FUNCTIONS =============

async function loadAdminDashboard() {
    if (!authToken || currentUser?.role !== 'admin') return;
    
    try {
        const usersResponse = await fetch(`${API_URL}/admin/users-with-orders`, {
            headers: getAuthHeaders()
        });
        
        const ordersResponse = await fetch(`${API_URL}/admin/all-orders`, {
            headers: getAuthHeaders()
        });
        
        if (usersResponse.ok) {
            const users = await usersResponse.json();
            renderUsersList(users);
        }
        
        if (ordersResponse.ok) {
            const orders = await ordersResponse.json();
            renderAllOrders(orders);
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Failed to load dashboard', 'error');
    }
}

function renderUsersList(users) {
    const container = document.getElementById('users-list');
    if (!container) return;
    
    container.innerHTML = users.map(user => `
        <div class="bg-gray-700 p-4 rounded-lg">
            <div class="flex justify-between items-start">
                <div>
                    <h4 class="font-bold text-white">${user.name}</h4>
                    <p class="text-sm text-gray-400">${user.email}</p>
                    <p class="text-sm text-gray-400">Member since: ${new Date(user.createdAt).toLocaleDateString()}</p>
                </div>
                <div class="text-right">
                    <p class="text-blue-400">Total Orders: ${user.totalOrders}</p>
                    <p class="text-green-400">Total Spent: Rs. ${user.totalSpent.toLocaleString()}</p>
                </div>
            </div>
            ${user.orders && user.orders.length > 0 ? `
                <div class="mt-3 border-t border-gray-600 pt-3">
                    <p class="text-sm font-semibold mb-2">Recent Orders:</p>
                    ${user.orders.slice(0, 3).map(order => `
                        <div class="flex justify-between text-sm py-1">
                            <span>${order.id.slice(0, 8)}...</span>
                            <span class="${getStatusColor(order.status)} px-2 py-0.5 rounded text-xs">${order.status}</span>
                            <span>Rs. ${order.totalAmount.toLocaleString()}</span>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `).join('');
}

function renderAllOrders(orders) {
    const container = document.getElementById('all-orders-list');
    if (!container) return;
    
    container.innerHTML = orders.map(order => `
        <div class="bg-gray-700 p-4 rounded-lg">
            <div class="flex justify-between items-start">
                <div>
                    <p class="text-sm text-gray-400">Order ID: ${order.id}</p>
                    <p class="text-sm text-gray-400">Customer: ${order.user?.name || 'Unknown'}</p>
                    <p class="text-sm text-gray-400">Email: ${order.user?.email || 'Unknown'}</p>
                    <p class="text-sm text-gray-400">Date: ${new Date(order.orderDate).toLocaleString()}</p>
                </div>
                <div class="text-right">
                    <select onchange="updateOrderStatus('${order.id}', this.value)" class="px-2 py-1 rounded text-sm ${getStatusColor(order.status)}">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                        <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                    <p class="text-blue-400 font-bold mt-2">Rs. ${order.totalAmount.toLocaleString()}</p>
                    <p class="text-sm text-gray-400">Payment: ${order.paymentMethod}</p>
                </div>
            </div>
            <div class="mt-3 border-t border-gray-600 pt-3">
                <p class="text-sm font-semibold mb-2">Items:</p>
                ${order.items.map(item => `
                    <div class="flex justify-between text-sm">
                        <span>${item.productName} x ${item.quantity}</span>
                        <span>Rs. ${item.total.toLocaleString()}</span>
                    </div>
                `).join('')}
            </div>
            <div class="mt-3 border-t border-gray-600 pt-3">
                <p class="text-sm"><span class="text-gray-400">Shipping:</span> ${order.shippingAddress}</p>
                <p class="text-sm"><span class="text-gray-400">Phone:</span> ${order.phoneNumber}</p>
            </div>
        </div>
    `).join('');
}

window.updateOrderStatus = async function(orderId, status) {
    try {
        const response = await fetch(`${API_URL}/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ status })
        });
        
        if (response.ok) {
            showNotification('Order status updated successfully!');
            loadAdminDashboard();
        } else {
            showNotification('Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification('Failed to update status', 'error');
    }
};

// ============= ADMIN FUNCTIONS =============

async function loadAdminProducts() {
    if (!authToken || currentUser?.role !== 'admin') return;
    
    try {
        const response = await fetch(`${API_URL}/admin/products`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const products = await response.json();
            renderAdminProducts(products);
        }
    } catch (error) {
        console.error('Error loading admin products:', error);
    }
}

function renderAdminProducts(products) {
    const container = document.getElementById('admin-products-list');
    if (!container) return;
    
    container.innerHTML = products.map(product => `
        <div class="bg-gray-700 p-4 rounded-lg flex justify-between items-center">
            <div class="flex-1">
                <div class="flex items-center gap-4">
                    <img src="${product.image}" class="w-16 h-16 object-cover rounded" onerror="this.src='https://via.placeholder.com/64'">
                    <div>
                        <h4 class="font-bold text-white">${product.name}</h4>
                        <p class="text-blue-400">Rs. ${product.price.toLocaleString()}</p>
                        <p class="text-sm text-gray-400">${product.category}</p>
                    </div>
                </div>
            </div>
            <div class="flex gap-2">
                <button onclick="editProduct('${product.id}')" class="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-500">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteProduct('${product.id}')" class="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-500">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Edit Product with Popup
function openEditProductModal(product) {
    document.getElementById('edit-product-id').value = product.id;
    document.getElementById('edit-product-name').value = product.name;
    document.getElementById('edit-product-price').value = product.price;
    document.getElementById('edit-product-original').value = product.originalPrice || '';
    document.getElementById('edit-product-category').value = product.category;
    document.getElementById('edit-product-image').value = product.image || '';
    document.getElementById('edit-product-desc').value = product.description || '';
    
    document.getElementById('edit-product-modal').classList.add('open');
}

window.editProduct = async function(productId) {
    const response = await fetch(`${API_URL}/products`);
    const products = await response.json();
    const product = products.find(p => p.id === productId);
    
    if (product) {
        openEditProductModal(product);
    }
};

window.deleteProduct = async function(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    
    try {
        const response = await fetch(`${API_URL}/admin/products/${productId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            showNotification('Product deleted successfully!');
            loadAdminProducts();
            loadProducts();
        } else {
            showNotification('Failed to delete product', 'error');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('Failed to delete product', 'error');
    }
};

async function addProduct(event) {
    event.preventDefault();
    
    const productData = {
        name: document.getElementById('prod-name')?.value,
        price: parseFloat(document.getElementById('prod-price')?.value),
        originalPrice: document.getElementById('prod-original')?.value ? parseFloat(document.getElementById('prod-original').value) : null,
        description: document.getElementById('prod-desc')?.value,
        image: document.getElementById('prod-image')?.value,
        category: document.getElementById('prod-category')?.value,
        inStock: true
    };
    
    try {
        const response = await fetch(`${API_URL}/admin/products`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(productData)
        });
        
        if (response.ok) {
            showNotification('Product added successfully!');
            const addProductForm = document.getElementById('add-product-form');
            if (addProductForm) addProductForm.reset();
            loadAdminProducts();
            loadProducts();
        } else {
            showNotification('Failed to add product', 'error');
        }
    } catch (error) {
        console.error('Error adding product:', error);
        showNotification('Failed to add product', 'error');
    }
}

function openAdminModal() {
    loadAdminProducts();
    const adminModal = document.getElementById('admin-modal');
    if (adminModal) adminModal.classList.add('open');
}

function closeAdminModal() {
    const adminModal = document.getElementById('admin-modal');
    if (adminModal) adminModal.classList.remove('open');
}

// ============= CHECKOUT FUNCTIONS =============

function openCheckoutModal() {
    if (!authToken) {
        showNotification('Please login first', 'error');
        openAuthModal();
        return;
    }
    
    if (cartItems.length === 0) {
        showNotification('Your cart is empty', 'error');
        return;
    }
    
    const checkoutName = document.getElementById('checkout-name');
    if (checkoutName && currentUser) {
        checkoutName.value = currentUser.name;
    }
    
    if (checkoutModal) checkoutModal.classList.add('open');
    closeCartSidebar();
}

function closeCheckoutModal() {
    if (checkoutModal) checkoutModal.classList.remove('open');
}

if (paymentSelect) {
    paymentSelect.addEventListener('change', (e) => {
        if (paymentDetails) {
            paymentDetails.style.display = e.target.value !== 'cod' ? 'block' : 'none';
        }
    });
}

async function placeOrder(event) {
    event.preventDefault();
    
    const orderData = {
        paymentMethod: document.getElementById('checkout-payment')?.value,
        shippingAddress: document.getElementById('checkout-address')?.value,
        phoneNumber: document.getElementById('checkout-phone')?.value,
        deliveryNote: document.getElementById('checkout-notes')?.value    };
    
    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            const data = await response.json();
            showNotification(`Order placed successfully! Order ID: ${data.orderId}`);
            closeCheckoutModal();
            await loadCart();
            
            alert(`Order Confirmed!\n\nOrder ID: ${data.orderId}\nTotal Amount: Rs. ${data.order.totalAmount.toLocaleString()}\nPayment Method: ${orderData.paymentMethod}\n\nThank you for shopping at Twin Gadget!`);
        } else {
            const error = await response.json();
            showNotification(error.error || 'Order failed', 'error');
        }
    } catch (error) {
        console.error('Order error:', error);
        showNotification('Failed to place order', 'error');
    }
}

// ============= UI FUNCTIONS =============

function openCartSidebar() {
    if (cartSidebar) cartSidebar.classList.add('open');
    if (cartOverlay) cartOverlay.classList.add('open');
}

function closeCartSidebar() {
    if (cartSidebar) cartSidebar.classList.remove('open');
    if (cartOverlay) cartOverlay.classList.remove('open');
}

// ============= EVENT LISTENERS =============

if (cartButton) cartButton.addEventListener('click', openCartSidebar);
if (closeCart) closeCart.addEventListener('click', closeCartSidebar);
if (cartOverlay) cartOverlay.addEventListener('click', closeCartSidebar);
if (closeModal) closeModal.addEventListener('click', closeAuthModal);
if (closeCheckout) closeCheckout.addEventListener('click', closeCheckoutModal);
if (checkoutBtn) checkoutBtn.addEventListener('click', openCheckoutModal);

if (showSignup) {
    showSignup.addEventListener('click', () => {
        if (loginFormContainer) loginFormContainer.style.display = 'none';
        if (signupFormContainer) signupFormContainer.style.display = 'block';
        const authTitle = document.getElementById('auth-title');
        if (authTitle) authTitle.textContent = 'Sign Up';
    });
}

if (showLogin) {
    showLogin.addEventListener('click', () => {
        if (signupFormContainer) signupFormContainer.style.display = 'none';
        if (loginFormContainer) loginFormContainer.style.display = 'block';
        const authTitle = document.getElementById('auth-title');
        if (authTitle) authTitle.textContent = 'Login';
    });
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email')?.value;
        const password = document.getElementById('login-password')?.value;
        login(email, password);
    });
}

const signupForm = document.getElementById('signup-form');
if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name')?.value;
        const email = document.getElementById('signup-email')?.value;
        const password = document.getElementById('signup-password')?.value;
        signup(name, email, password);
    });
}

if (checkoutForm) checkoutForm.addEventListener('submit', placeOrder);

const contactForm = document.getElementById('contact-form');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        showNotification('Message sent! We will contact you soon.');
        e.target.reset();
    });
}

const updateProfileBtn = document.getElementById('update-profile');
if (updateProfileBtn) updateProfileBtn.addEventListener('click', updateUserProfile);

const closeProfileBtn = document.getElementById('close-profile');
if (closeProfileBtn) closeProfileBtn.addEventListener('click', closeProfileModal);

const closeAdminBtn = document.getElementById('close-admin');
if (closeAdminBtn) closeAdminBtn.addEventListener('click', closeAdminModal);

const addProductForm = document.getElementById('add-product-form');
if (addProductForm) addProductForm.addEventListener('submit', addProduct);

// Edit product form submit
const editProductForm = document.getElementById('edit-product-form');
if (editProductForm) {
    editProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const productId = document.getElementById('edit-product-id').value;
        const productData = {
            name: document.getElementById('edit-product-name').value,
            price: parseFloat(document.getElementById('edit-product-price').value),
            originalPrice: document.getElementById('edit-product-original').value ? parseFloat(document.getElementById('edit-product-original').value) : null,
            category: document.getElementById('edit-product-category').value,
            image: document.getElementById('edit-product-image').value,
            description: document.getElementById('edit-product-desc').value
        };
        
        try {
            const response = await fetch(`${API_URL}/admin/products/${productId}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify(productData)
            });
            
            if (response.ok) {
                showNotification('Product updated successfully!');
                document.getElementById('edit-product-modal').classList.remove('open');
                loadAdminProducts();
                loadProducts();
            } else {
                showNotification('Failed to update product', 'error');
            }
        } catch (error) {
            console.error('Error updating product:', error);
            showNotification('Failed to update product', 'error');
        }
    });
}

// Close edit modal
const closeEditProduct = document.getElementById('close-edit-product');
if (closeEditProduct) {
    closeEditProduct.addEventListener('click', () => {
        document.getElementById('edit-product-modal').classList.remove('open');
    });
}

const cancelEdit = document.getElementById('cancel-edit');
if (cancelEdit) {
    cancelEdit.addEventListener('click', () => {
        document.getElementById('edit-product-modal').classList.remove('open');
    });
}

// Logout buttons
const logoutFromProfile = document.getElementById('logout-from-profile');
if (logoutFromProfile) {
    logoutFromProfile.addEventListener('click', () => {
        closeProfileModal();
        logout();
    });
}

const logoutFromAdmin = document.getElementById('logout-from-admin');
if (logoutFromAdmin) {
    logoutFromAdmin.addEventListener('click', () => {
        closeAdminModal();
        logout();
    });
}

// My Orders Button
const myOrdersBtn = document.getElementById('my-orders-btn');
if (myOrdersBtn) {
    myOrdersBtn.addEventListener('click', () => {
        loadUserOrders();
        document.getElementById('order-history-modal').classList.add('open');
    });
}

// Close Orders Modal
const closeOrdersModal = document.getElementById('close-orders-modal');
if (closeOrdersModal) {
    closeOrdersModal.addEventListener('click', () => {
        document.getElementById('order-history-modal').classList.remove('open');
    });
}

// Track Order Button in Profile
const trackOrderBtnProfile = document.getElementById('track-order-btn-profile');
if (trackOrderBtnProfile) {
    trackOrderBtnProfile.addEventListener('click', () => {
        document.getElementById('track-order-modal').classList.add('open');
        setTimeout(() => {
            const trackBtn = document.getElementById('track-order-btn');
            if (trackBtn) {
                trackBtn.addEventListener('click', () => {
                    const orderId = document.getElementById('track-order-id')?.value;
                    trackOrder(orderId);
                });
            }
        }, 100);
    });
}

// Close Track Modal
const closeTrackModalBtn = document.getElementById('close-track-modal');
if (closeTrackModalBtn) {
    closeTrackModalBtn.addEventListener('click', closeTrackModal);
}

// Admin Dashboard Button
const dashboardBtn = document.getElementById('dashboard-btn');
if (dashboardBtn) {
    dashboardBtn.addEventListener('click', () => {
        loadAdminDashboard();
        document.getElementById('admin-dashboard-modal').classList.add('open');
    });
}

// Close Dashboard Modal
const closeDashboard = document.getElementById('close-dashboard');
if (closeDashboard) {
    closeDashboard.addEventListener('click', () => {
        document.getElementById('admin-dashboard-modal').classList.remove('open');
    });
}

// Dashboard Tabs
const tabUsers = document.getElementById('tab-users');
const tabOrders = document.getElementById('tab-orders');

if (tabUsers) {
    tabUsers.addEventListener('click', () => {
        document.getElementById('users-list').style.display = 'block';
        document.getElementById('all-orders-list').style.display = 'none';
        tabUsers.className = 'px-4 py-2 text-blue-400 border-b-2 border-blue-400';
        tabOrders.className = 'px-4 py-2 text-gray-400 hover:text-white';
    });
}

if (tabOrders) {
    tabOrders.addEventListener('click', () => {
        document.getElementById('users-list').style.display = 'none';
        document.getElementById('all-orders-list').style.display = 'block';
        tabOrders.className = 'px-4 py-2 text-blue-400 border-b-2 border-blue-400';
        tabUsers.className = 'px-4 py-2 text-gray-400 hover:text-white';
    });
}

// ============= BANNER ROTATION =============

let currentSlide = 0;
const slides = document.querySelectorAll('.banner-slide');
const totalSlides = slides.length;

function rotateBanner() {
    if (slides.length === 0) return;
    slides[currentSlide].classList.remove('active');
    currentSlide = (currentSlide + 1) % totalSlides;
    slides[currentSlide].classList.add('active');
    const content = slides[currentSlide].querySelector('.fade-in');
    if (content) {
        content.style.animation = 'none';
        void content.offsetWidth;
        content.style.animation = 'fadeIn 1s ease-out forwards';
    }
}

if (slides.length > 0) setInterval(rotateBanner, 5000);

// ============= MOBILE MENU =============

const mobileMenuButton = document.getElementById('mobile-menu-button');
const mobileMenu = document.getElementById('mobile-menu');
if (mobileMenuButton) {
    mobileMenuButton.addEventListener('click', () => {
        if (mobileMenu) mobileMenu.classList.toggle('hidden');
    });
}

// ============= SMOOTH SCROLLING =============

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        if (mobileMenu) mobileMenu.classList.add('hidden');
        const targetId = this.getAttribute('href');
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - 80,
                behavior: 'smooth'
            });
        }
    });
});

// ============= INITIALIZE APP =============

const savedToken = localStorage.getItem('authToken');
const savedUser = localStorage.getItem('currentUser');
if (savedToken && savedUser) {
    authToken = savedToken;
    currentUser = JSON.parse(savedUser);
    updateUserUI();
    updateCartForAdmin();
    loadCart();
} else {
    // Ensure user button works when not logged in
    if (userButton) {
        userButton.onclick = () => openAuthModal();
    }
}

loadProducts();
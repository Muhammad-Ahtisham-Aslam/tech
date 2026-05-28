const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 5000;
const SECRET_KEY = 'twin-gadget-secret-key-2024';

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Data file paths
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const CARTS_FILE = path.join(DATA_DIR, 'carts.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize data files if they don't exist
function initializeDataFiles() {
    if (!fs.existsSync(USERS_FILE)) {
        const defaultUsers = {
            users: [
                {
                    id: 'admin1',
                    name: 'Admin User',
                    email: 'admin@twingadget.com',
                    password: bcrypt.hashSync('admin123', 10),
                    role: 'admin',
                    createdAt: new Date().toISOString()
                }
            ]
        };
        fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
    }

    if (!fs.existsSync(PRODUCTS_FILE)) {
        const defaultProducts = {
            products: [
                {
                    id: 'prod1',
                    name: 'Premium Smart Watch',
                    price: 5999,
                    originalPrice: 12000,
                    description: 'Advanced features with health monitoring',
                    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=300&h=300&fit=crop',
                    category: 'wearables',
                    rating: 4.5,
                    reviews: 42,
                    inStock: true
                },
                {
                    id: 'prod2',
                    name: 'Wireless Earbuds Pro',
                    price: 3499,
                    originalPrice: 7000,
                    description: 'Noise cancellation with crystal clear sound',
                    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&h=300&fit=crop',
                    category: 'audio',
                    rating: 4,
                    reviews: 36,
                    inStock: true
                },
                {
                    id: 'prod3',
                    name: 'Portable Bluetooth Speaker',
                    price: 4299,
                    originalPrice: 8500,
                    description: '20W stereo sound with 12hrs battery',
                    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=300&h=300&fit=crop',
                    category: 'audio',
                    rating: 5,
                    reviews: 58,
                    inStock: true
                },
                {
                    id: 'prod4',
                    name: 'Pro Gaming Headset',
                    price: 6499,
                    originalPrice: 9999,
                    description: '7.1 Surround Sound with mic',
                    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=300&h=300&fit=crop',
                    category: 'gaming',
                    rating: 4.5,
                    reviews: 47,
                    inStock: true
                },
                {
                    id: 'prod5',
                    name: 'Mechanical Keyboard',
                    price: 7999,
                    originalPrice: 12500,
                    description: 'RGB Backlit with blue switches',
                    image: 'https://images.unsplash.com/photo-1618384887929-16ec33b4b6c9?w=300&h=300&fit=crop',
                    category: 'gaming',
                    rating: 4,
                    reviews: 39,
                    inStock: true
                },
                {
                    id: 'prod6',
                    name: 'Wireless Gaming Mouse',
                    price: 4999,
                    originalPrice: 8200,
                    description: '16000 DPI with 6 programmable buttons',
                    image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=300&h=300&fit=crop',
                    category: 'gaming',
                    rating: 5,
                    reviews: 62,
                    inStock: true
                },
                {
                    id: 'deal1',
                    name: 'Ultimate Gaming Bundle',
                    price: 15999,
                    originalPrice: 24700,
                    description: 'Headset + Keyboard + Mouse + Mouse Pad',
                    image: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=400&h=300&fit=crop',
                    category: 'bundle',
                    rating: 4.5,
                    reviews: 27,
                    inStock: true,
                    isDeal: true,
                    discount: 35
                },
                {
                    id: 'deal2',
                    name: 'Work From Home Bundle',
                    price: 12499,
                    originalPrice: 20800,
                    description: 'Webcam + Mic + Ring Light + Headset',
                    image: 'https://images.unsplash.com/photo-1592155931584-901ac15763e3?w=400&h=300&fit=crop',
                    category: 'bundle',
                    rating: 4,
                    reviews: 18,
                    inStock: true,
                    isDeal: true,
                    discount: 40
                }
            ]
        };
        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(defaultProducts, null, 2));
    }

    if (!fs.existsSync(ORDERS_FILE)) {
        fs.writeFileSync(ORDERS_FILE, JSON.stringify({ orders: [] }, null, 2));
    }

    if (!fs.existsSync(CARTS_FILE)) {
        fs.writeFileSync(CARTS_FILE, JSON.stringify({ carts: [] }, null, 2));
    }
}

initializeDataFiles();

// Helper functions
function readJSONFile(filePath) {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
}

function writeJSONFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Authentication middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
}

function isAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

// ============= AUTH ROUTES =============

app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const usersData = readJSONFile(USERS_FILE);
    
    if (usersData.users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'User already exists' });
    }

    const newUser = {
        id: uuidv4(),
        name,
        email,
        password: bcrypt.hashSync(password, 10),
        role: 'user',
        createdAt: new Date().toISOString()
    };

    usersData.users.push(newUser);
    writeJSONFile(USERS_FILE, usersData);

    const cartsData = readJSONFile(CARTS_FILE);
    cartsData.carts.push({
        userId: newUser.id,
        items: [],
        total: 0
    });
    writeJSONFile(CARTS_FILE, cartsData);

    const token = jwt.sign(
        { id: newUser.id, email: newUser.email, role: newUser.role },
        SECRET_KEY,
        { expiresIn: '7d' }
    );

    res.json({
        token,
        user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role
        }
    });
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;

    const usersData = readJSONFile(USERS_FILE);
    const user = usersData.users.find(u => u.email === email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        SECRET_KEY,
        { expiresIn: '7d' }
    );

    res.json({
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
});

// ============= PRODUCT ROUTES =============

app.get('/api/products', (req, res) => {
    const productsData = readJSONFile(PRODUCTS_FILE);
    res.json(productsData.products);
});

app.get('/api/products/:id', (req, res) => {
    const productsData = readJSONFile(PRODUCTS_FILE);
    const product = productsData.products.find(p => p.id === req.params.id);
    
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json(product);
});

// ============= CART ROUTES =============

app.get('/api/cart', authenticateToken, (req, res) => {
    const cartsData = readJSONFile(CARTS_FILE);
    const userCart = cartsData.carts.find(c => c.userId === req.user.id);
    
    if (!userCart) {
        return res.json({ items: [], total: 0 });
    }
    
    const productsData = readJSONFile(PRODUCTS_FILE);
    const cartWithDetails = {
        items: userCart.items.map(item => {
            const product = productsData.products.find(p => p.id === item.productId);
            return {
                ...item,
                product: product
            };
        }),
        total: userCart.total
    };
    
    res.json(cartWithDetails);
});

app.post('/api/cart/add', authenticateToken, (req, res) => {
    const { productId, quantity = 1 } = req.body;
    
    const productsData = readJSONFile(PRODUCTS_FILE);
    const product = productsData.products.find(p => p.id === productId);
    
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    const cartsData = readJSONFile(CARTS_FILE);
    let userCart = cartsData.carts.find(c => c.userId === req.user.id);
    
    if (!userCart) {
        userCart = {
            userId: req.user.id,
            items: [],
            total: 0
        };
        cartsData.carts.push(userCart);
    }
    
    const existingItem = userCart.items.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        userCart.items.push({
            productId,
            quantity,
            price: product.price
        });
    }
    
    userCart.total = userCart.items.reduce((sum, item) => {
        return sum + (item.price * item.quantity);
    }, 0);
    
    writeJSONFile(CARTS_FILE, cartsData);
    res.json({ message: 'Product added to cart', cart: userCart });
});

app.put('/api/cart/update', authenticateToken, (req, res) => {
    const { productId, quantity } = req.body;
    
    const cartsData = readJSONFile(CARTS_FILE);
    const userCart = cartsData.carts.find(c => c.userId === req.user.id);
    
    if (!userCart) {
        return res.status(404).json({ error: 'Cart not found' });
    }
    
    const item = userCart.items.find(item => item.productId === productId);
    
    if (!item) {
        return res.status(404).json({ error: 'Item not found in cart' });
    }
    
    if (quantity <= 0) {
        userCart.items = userCart.items.filter(item => item.productId !== productId);
    } else {
        item.quantity = quantity;
    }
    
    const productsData = readJSONFile(PRODUCTS_FILE);
    userCart.total = userCart.items.reduce((sum, item) => {
        const product = productsData.products.find(p => p.id === item.productId);
        return sum + ((product?.price || item.price) * item.quantity);
    }, 0);
    
    writeJSONFile(CARTS_FILE, cartsData);
    res.json({ message: 'Cart updated', cart: userCart });
});

app.delete('/api/cart/remove/:productId', authenticateToken, (req, res) => {
    const cartsData = readJSONFile(CARTS_FILE);
    const userCart = cartsData.carts.find(c => c.userId === req.user.id);
    
    if (!userCart) {
        return res.status(404).json({ error: 'Cart not found' });
    }
    
    userCart.items = userCart.items.filter(item => item.productId !== req.params.productId);
    
    const productsData = readJSONFile(PRODUCTS_FILE);
    userCart.total = userCart.items.reduce((sum, item) => {
        const product = productsData.products.find(p => p.id === item.productId);
        return sum + ((product?.price || item.price) * item.quantity);
    }, 0);
    
    writeJSONFile(CARTS_FILE, cartsData);
    res.json({ message: 'Item removed from cart', cart: userCart });
});

// ============= ORDER ROUTES =============

app.post('/api/orders', authenticateToken, (req, res) => {
    const { paymentMethod, shippingAddress, phoneNumber, deliveryNote } = req.body;
    
    if (!paymentMethod || !shippingAddress || !phoneNumber) {
        return res.status(400).json({ error: 'Payment method, shipping address and phone number are required' });
    }
    
    const cartsData = readJSONFile(CARTS_FILE);
    const userCart = cartsData.carts.find(c => c.userId === req.user.id);
    
    if (!userCart || userCart.items.length === 0) {
        return res.status(400).json({ error: 'Cart is empty' });
    }
    
    const productsData = readJSONFile(PRODUCTS_FILE);
    const orderItems = userCart.items.map(item => {
        const product = productsData.products.find(p => p.id === item.productId);
        return {
            productId: item.productId,
            productName: product.name,
            quantity: item.quantity,
            price: product.price,
            total: product.price * item.quantity
        };
    });
    
    const totalAmount = orderItems.reduce((sum, item) => sum + item.total, 0);
    
    const newOrder = {
        id: uuidv4(),
        userId: req.user.id,
        items: orderItems,
        totalAmount,
        paymentMethod,
        shippingAddress,
        phoneNumber,
        deliveryNote: deliveryNote || '',
        status: paymentMethod === 'cod' ? 'pending' : 'processing',
        paymentStatus: paymentMethod === 'cod' ? 'pending' : 'awaiting_payment',
        orderDate: new Date().toISOString()
    };
    
    const ordersData = readJSONFile(ORDERS_FILE);
    ordersData.orders.push(newOrder);
    writeJSONFile(ORDERS_FILE, ordersData);
    
    userCart.items = [];
    userCart.total = 0;
    writeJSONFile(CARTS_FILE, cartsData);
    
    res.status(201).json({ 
        message: 'Order placed successfully', 
        order: newOrder,
        orderId: newOrder.id
    });
});

app.get('/api/orders', authenticateToken, (req, res) => {
    const ordersData = readJSONFile(ORDERS_FILE);
    const userOrders = ordersData.orders.filter(o => o.userId === req.user.id);
    res.json(userOrders);
});

// ============= ADMIN ROUTES =============

app.get('/api/admin/products', authenticateToken, isAdmin, (req, res) => {
    const productsData = readJSONFile(PRODUCTS_FILE);
    res.json(productsData.products);
});

app.post('/api/admin/products', authenticateToken, isAdmin, (req, res) => {
    const { name, price, originalPrice, description, image, category, inStock } = req.body;
    
    const newProduct = {
        id: uuidv4(),
        name,
        price: parseFloat(price),
        originalPrice: parseFloat(originalPrice) || null,
        description,
        image: image || 'https://via.placeholder.com/300',
        category,
        rating: 0,
        reviews: 0,
        inStock: inStock !== false,
        createdAt: new Date().toISOString()
    };

    const productsData = readJSONFile(PRODUCTS_FILE);
    productsData.products.push(newProduct);
    writeJSONFile(PRODUCTS_FILE, productsData);

    res.status(201).json(newProduct);
});

app.put('/api/admin/products/:id', authenticateToken, isAdmin, (req, res) => {
    const productsData = readJSONFile(PRODUCTS_FILE);
    const productIndex = productsData.products.findIndex(p => p.id === req.params.id);
    
    if (productIndex === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }

    productsData.products[productIndex] = {
        ...productsData.products[productIndex],
        ...req.body,
        updatedAt: new Date().toISOString()
    };
    
    writeJSONFile(PRODUCTS_FILE, productsData);
    res.json(productsData.products[productIndex]);
});

app.delete('/api/admin/products/:id', authenticateToken, isAdmin, (req, res) => {
    const productsData = readJSONFile(PRODUCTS_FILE);
    const filteredProducts = productsData.products.filter(p => p.id !== req.params.id);
    
    if (filteredProducts.length === productsData.products.length) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    productsData.products = filteredProducts;
    writeJSONFile(PRODUCTS_FILE, productsData);
    res.json({ message: 'Product deleted successfully' });
});

app.get('/api/admin/orders', authenticateToken, isAdmin, (req, res) => {
    const ordersData = readJSONFile(ORDERS_FILE);
    res.json(ordersData.orders);
});

app.get('/api/admin/users', authenticateToken, isAdmin, (req, res) => {
    const usersData = readJSONFile(USERS_FILE);
    const usersWithoutPassword = usersData.users.map(({ password, ...user }) => user);
    res.json(usersWithoutPassword);
});

// ============= USER PROFILE ROUTES =============

app.get('/api/user/profile', authenticateToken, (req, res) => {
    const usersData = readJSONFile(USERS_FILE);
    const user = usersData.users.find(u => u.id === req.user.id);
    
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
});

app.put('/api/user/profile', authenticateToken, (req, res) => {
    const { name, phone, address } = req.body;
    const usersData = readJSONFile(USERS_FILE);
    const userIndex = usersData.users.findIndex(u => u.id === req.user.id);
    
    if (userIndex === -1) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    usersData.users[userIndex] = {
        ...usersData.users[userIndex],
        name: name || usersData.users[userIndex].name,
        phone: phone || usersData.users[userIndex].phone,
        address: address || usersData.users[userIndex].address,
        updatedAt: new Date().toISOString()
    };
    
    writeJSONFile(USERS_FILE, usersData);
    
    const { password, ...userWithoutPassword } = usersData.users[userIndex];
    res.json(userWithoutPassword);
});
// ============= ORDER MANAGEMENT ROUTES =============

// Get user orders with tracking
app.get('/api/orders/user', authenticateToken, (req, res) => {
    const ordersData = readJSONFile(ORDERS_FILE);
    const userOrders = ordersData.orders.filter(o => o.userId === req.user.id);
    res.json(userOrders);
});

// Get single order with tracking details
app.get('/api/orders/track/:orderId', authenticateToken, (req, res) => {
    const ordersData = readJSONFile(ORDERS_FILE);
    const order = ordersData.orders.find(o => o.id === req.params.orderId);
    
    if (!order) {
        return res.status(404).json({ error: 'Order not found' });
    }
    
    if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(order);
});

// Admin: Update order status
app.put('/api/admin/orders/:orderId/status', authenticateToken, isAdmin, (req, res) => {
    const { status } = req.body;
    const ordersData = readJSONFile(ORDERS_FILE);
    const orderIndex = ordersData.orders.findIndex(o => o.id === req.params.orderId);
    
    if (orderIndex === -1) {
        return res.status(404).json({ error: 'Order not found' });
    }
    
    ordersData.orders[orderIndex].status = status;
    ordersData.orders[orderIndex].updatedAt = new Date().toISOString();
    
    // Add tracking history
    if (!ordersData.orders[orderIndex].trackingHistory) {
        ordersData.orders[orderIndex].trackingHistory = [];
    }
    ordersData.orders[orderIndex].trackingHistory.push({
        status: status,
        timestamp: new Date().toISOString(),
        note: `Order status updated to ${status}`
    });
    
    writeJSONFile(ORDERS_FILE, ordersData);
    res.json({ message: 'Order status updated', order: ordersData.orders[orderIndex] });
});

// Admin: Get all users with their orders
app.get('/api/admin/users-with-orders', authenticateToken, isAdmin, (req, res) => {
    const usersData = readJSONFile(USERS_FILE);
    const ordersData = readJSONFile(ORDERS_FILE);
    
    const usersWithOrders = usersData.users.map(user => {
        const userOrders = ordersData.orders.filter(o => o.userId === user.id);
        const { password, ...userWithoutPassword } = user;
        return {
            ...userWithoutPassword,
            orders: userOrders,
            totalOrders: userOrders.length,
            totalSpent: userOrders.reduce((sum, o) => sum + o.totalAmount, 0)
        };
    });
    
    res.json(usersWithOrders);
});

// Admin: Get all orders with user details
app.get('/api/admin/all-orders', authenticateToken, isAdmin, (req, res) => {
    const ordersData = readJSONFile(ORDERS_FILE);
    const usersData = readJSONFile(USERS_FILE);
    
    const ordersWithUsers = ordersData.orders.map(order => {
        const user = usersData.users.find(u => u.id === order.userId);
        return {
            ...order,
            user: user ? { name: user.name, email: user.email } : null
        };
    });
    
    res.json(ordersWithUsers);
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📦 Data directory: ${DATA_DIR}`);
    console.log(`👨‍💼 Admin: admin@twingadget.com / admin123`);
});
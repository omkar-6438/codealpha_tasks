const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
const JWT_SECRET = 'supersecretkey123';

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://omkarthombre270_db_user:GnYMUYwfAPyfRwVX@cluster0.jldybek.mongodb.net/codealpha_store?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch(err => console.log('MongoDB Connection Error: ', err.message));

// Schemas
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

const ProductSchema = new mongoose.Schema({
  name: String,
  price: Number,
  category: String,
  image: String,
  description: String
});

const OrderSchema = new mongoose.Schema({
  userId: String,
  userEmail: String,
  items: Array,
  totalAmount: Number,
  taxAmount: Number,
  finalTotal: Number,
  paymentMethod: String,
  paymentStatus: { type: String, default: 'PAID (VERIFIED)' },
  orderStatus: { type: String, default: 'Processing' },
  shippingAddress: Object,
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Product = mongoose.model('Product', ProductSchema);
const Order = mongoose.model('Order', OrderSchema);

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;

  if (!token) {
    return res.status(401).json({ message: 'Access Denied: No Token Provided' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or Expired Token' });
    }
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword });
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(400).json({ error: 'User registration failed or email already exists' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: String(user._id), email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, email: user.email });
  } catch (err) {
    res.status(500).json({ message: 'Login error' });
  }
});

// Balanced, Fair Indian Retail Prices (₹799 to ₹4,499)
const initialProducts = [
  { name: 'boAt Rockerz 550 Over-Ear ANC', price: 1999, category: 'Audio', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500', description: '50mm dynamic drivers with 20 hours playback and deep bass.' },
  { name: 'Noise ColorFit Pulse 4 Calling Smartwatch', price: 2199, category: 'Wearables', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500', description: '1.85-inch HD display with Bluetooth calling and heart rate monitor.' },
  { name: 'Cosmic Byte CB-GK-16 RGB Mechanical Keyboard', price: 2499, category: 'Accessories', image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500', description: 'Outemu blue switches with rainbow backlighting and aluminum body.' },
  { name: 'Portronics Toad One Wireless Optical Mouse', price: 799, category: 'Accessories', image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500', description: 'Ergonomic dual-mode 2.4GHz + Bluetooth rechargeable mouse.' },
  { name: 'boAt Stone 352 Bluetooth Speaker', price: 1499, category: 'Audio', image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500', description: '10W stereo sound, IPX7 splash resistance, and 12-hour battery.' },
  { name: 'Fire-Boltt Phoenix Pro Smartwatch', price: 1799, category: 'Wearables', image: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=500', description: 'Metallic casing, AI voice assistant, and 120+ sports modes.' },
  { name: 'Maono AU-PM461TR Studio USB Condenser Mic', price: 2299, category: 'Audio', image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500', description: 'Cardioid pickup microphone with gain knob for streaming and calls.' },
  { name: 'Portronics 7-in-1 Type-C USB Hub', price: 1699, category: 'Accessories', image: 'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=500', description: '4K HDMI, 100W Power Delivery, SD card reader, and 3x USB 3.0 ports.' },
  { name: 'Amazfit Bip 5 AMOLED Smartwatch', price: 4499, category: 'Wearables', image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=500', description: '1.91-inch ultra-large display, 4-satellite GPS, and 10-day battery.' }
];

app.get('/api/products', async (req, res) => {
  try {
    let products = await Product.find();
    // Auto-reseed if database has previous overpriced catalog
    if (products.length === 0 || products.some(p => p.price > 10000)) {
      await Product.deleteMany({});
      products = await Product.insertMany(initialProducts);
    }
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Orders API
app.post('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { items, totalAmount, taxAmount, finalTotal, paymentMethod, shippingAddress } = req.body;
    const paymentStatus = paymentMethod === 'Cash on Delivery' ? 'PENDING (COD)' : 'PAID (VERIFIED)';

    const order = new Order({
      userId: String(req.user.userId),
      userEmail: req.user.email,
      items,
      totalAmount,
      taxAmount,
      finalTotal,
      paymentMethod,
      paymentStatus,
      shippingAddress
    });
    await order.save();
    console.log(`Order created: ${order._id} for ${req.user.email}`);
    res.status(201).json({ message: 'Order placed successfully!', order });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.get('/api/my-orders', authenticateToken, async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [
        { userId: String(req.user.userId) },
        { userEmail: req.user.email }
      ]
    }).sort({ createdAt: -1 });

    res.json(orders);
  } catch (err) {
    console.error('My-orders error:', err);
    res.status(500).json({ error: 'Failed to retrieve order history' });
  }
});

app.listen(PORT, () => console.log(`Advanced Server running on http://localhost:${PORT}`));
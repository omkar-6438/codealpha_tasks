let allProducts = [];
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let token = localStorage.getItem('token') || null;

// Currency Formatter Helper (INR)
function formatINR(amount) {
  return new Intl.NumberFormat('en-IN').format(amount);
}

// Toast Notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-emerald-600' : type === 'error' ? 'bg-red-600' : 'bg-indigo-600';
  
  toast.className = `${bg} text-white px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2 transform translate-y-2 opacity-0 transition duration-300 pointer-events-auto`;
  toast.innerHTML = `<i class="fa-solid ${type === 'success' ? 'fa-check' : 'fa-info-circle'}"></i> <span>${message}</span>`;
  
  container.appendChild(toast);
  setTimeout(() => toast.classList.remove('translate-y-2', 'opacity-0'), 10);
  setTimeout(() => {
    toast.classList.add('opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function toggleModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden');
}

function toggleCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-drawer-backdrop');
  if (drawer) drawer.classList.toggle('cart-drawer-open');
  if (backdrop) backdrop.classList.toggle('hidden');
}

// User Authentication
async function register() {
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value.trim();
  if (!email || !password) return showToast('Please fill out all fields', 'error');

  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (res.ok) {
      showToast('Registration successful! Please login.', 'success');
      toggleModal('register-modal');
    } else {
      const data = await res.json();
      showToast(data.error || 'Registration failed', 'error');
    }
  } catch (err) {
    showToast('Server error during registration', 'error');
  }
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value.trim();
  if (!email || !password) return showToast('Please enter email and password', 'error');

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok && data.token) {
      token = data.token;
      localStorage.setItem('token', token);
      localStorage.setItem('userEmail', data.email);
      showToast('Logged in successfully!', 'success');
      toggleModal('login-modal');
      renderAuthUI();
    } else {
      showToast(data.message || 'Invalid email or password', 'error');
    }
  } catch (err) {
    showToast('Unable to connect to login server', 'error');
  }
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  localStorage.removeItem('userEmail');
  showToast('Logged out', 'info');
  renderAuthUI();
}

function renderAuthUI() {
  const authContainer = document.getElementById('auth-actions');
  const userEmail = localStorage.getItem('userEmail');
  if (token && userEmail) {
    authContainer.innerHTML = `
      <div class="flex items-center gap-2">
        <button onclick="openMyOrdersModal()" class="px-3 py-1.5 text-xs font-semibold bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600 hover:text-white border border-indigo-500/30 rounded-xl transition flex items-center gap-1.5">
          <i class="fa-solid fa-box-archive"></i> My Orders
        </button>
        <span class="text-xs font-semibold text-slate-400 hidden sm:inline"><i class="fa-solid fa-user-circle text-indigo-400"></i> ${userEmail.split('@')[0]}</span>
        <button onclick="logout()" class="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-slate-700 rounded-lg transition">Logout</button>
      </div>
    `;
  } else {
    authContainer.innerHTML = `
      <button onclick="toggleModal('login-modal')" class="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition">Login</button>
      <button onclick="toggleModal('register-modal')" class="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-sm transition">Sign Up</button>
    `;
  }
}

// Order History
async function openMyOrdersModal() {
  if (!token) {
    showToast('Please sign in to view your orders', 'info');
    toggleModal('login-modal');
    return;
  }

  const container = document.getElementById('orders-list-container');
  container.innerHTML = '<div class="text-center py-8 text-slate-400">Loading order history...</div>';
  
  const modal = document.getElementById('orders-modal');
  if (modal.classList.contains('hidden')) {
    toggleModal('orders-modal');
  }

  try {
    const res = await fetch('/api/my-orders', {
      headers: { 
        'Authorization': `Bearer ${token}` 
      }
    });

    if (res.status === 401 || res.status === 403) {
      logout();
      showToast('Session expired. Please sign in again.', 'error');
      toggleModal('orders-modal');
      toggleModal('login-modal');
      return;
    }

    const orders = await res.json();

    if (!Array.isArray(orders) || orders.length === 0) {
      container.innerHTML = `
        <div class="text-center py-12 text-slate-400">
          <i class="fa-solid fa-box-open text-4xl mb-3 text-slate-300"></i>
          <p class="font-medium text-sm">You have not placed any orders yet.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = orders.map(order => `
      <div class="border rounded-xl p-4 bg-slate-50 hover:bg-white transition border-slate-200 mb-3">
        <div class="flex justify-between items-start border-b pb-3 mb-3">
          <div>
            <span class="text-xs font-mono font-bold text-indigo-600 block">Order #${(order._id || '').slice(-8).toUpperCase()}</span>
            <span class="text-[11px] text-slate-400">${new Date(order.createdAt).toLocaleDateString()} at ${new Date(order.createdAt).toLocaleTimeString()}</span>
          </div>
          <div class="text-right">
            <span class="px-2.5 py-1 text-[11px] font-bold rounded-full ${order.paymentStatus && order.paymentStatus.includes('PAID') ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
              ${order.paymentStatus || 'PAID'}
            </span>
            <span class="block text-xs font-black text-slate-800 mt-1">₹${formatINR(order.finalTotal || order.totalAmount)}</span>
          </div>
        </div>

        <div class="space-y-1.5 mb-3 text-xs text-slate-600">
          ${(order.items || []).map(item => `
            <div class="flex justify-between">
              <span>${item.qty}x ${item.name}</span>
              <span class="font-medium">₹${formatINR(item.price * item.qty)}</span>
            </div>
          `).join('')}
        </div>

        <div class="flex justify-between items-center pt-2 border-t text-[11px] text-slate-500">
          <span>Method: <strong class="text-slate-700">${order.paymentMethod || 'UPI'}</strong></span>
          <button onclick='displayInvoice(${JSON.stringify(order).replace(/'/g, "&apos;")})' class="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1">
            <i class="fa-solid fa-receipt"></i> View Invoice
          </button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<div class="text-center py-8 text-red-500 text-sm">Failed to load order history.</div>';
  }
}

// Products Catalog
async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    allProducts = await res.json();
    renderProducts(allProducts);
  } catch (err) {
    showToast('Error loading catalog', 'error');
  }
}

function renderProducts(products) {
  const container = document.getElementById('product-container');
  const countLabel = document.getElementById('product-count');
  if (countLabel) countLabel.innerText = `${products.length} item(s) found`;

  if (!container) return;

  container.innerHTML = products.map(p => `
    <div class="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition group flex flex-col justify-between">
      <div class="relative overflow-hidden bg-slate-100 h-52">
        <img src="${p.image}" alt="${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
        <span class="absolute top-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700 shadow-sm">${p.category}</span>
      </div>
      <div class="p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 class="font-bold text-slate-900 text-base leading-snug group-hover:text-indigo-600 transition">${p.name}</h3>
          <p class="text-xs text-slate-500 mt-1 line-clamp-2">${p.description || ''}</p>
        </div>
        <div class="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
          <div>
            <span class="text-xs text-slate-400 block font-medium">Price</span>
            <span class="text-xl font-black text-slate-900">₹${formatINR(p.price)}</span>
          </div>
          <button onclick="addToCart('${p._id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${p.image}')" 
                  class="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white font-semibold rounded-xl text-sm transition shadow-sm flex items-center gap-1.5">
            <i class="fa-solid fa-plus text-xs"></i> Add
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function filterCategory(category) {
  const title = document.getElementById('section-title');
  if (title) title.innerText = category === 'All' ? 'All Products' : `${category} Gear`;

  document.querySelectorAll('.category-btn').forEach(btn => {
    const isCurrent = btn.innerText.includes(category);
    btn.classList.toggle('bg-indigo-600', isCurrent);
    btn.classList.toggle('text-white', isCurrent);
    btn.classList.toggle('bg-slate-800', !isCurrent);
    btn.classList.toggle('text-slate-300', !isCurrent);
  });

  const filtered = category === 'All' ? allProducts : allProducts.filter(p => p.category.toLowerCase() === category.toLowerCase());
  renderProducts(filtered);
}

function handleSearch(query) {
  const q = query.toLowerCase();
  const matched = allProducts.filter(p => 
    p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
  renderProducts(matched);
}

// Cart Management
function addToCart(id, name, price, image) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price, image, qty: 1 });
  }
  saveCart();
  renderCart();
  showToast(`Added ${name} to cart`, 'success');
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
}

function getCartCalculations() {
  const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  const tax = Math.round(subtotal * 0.18); // Standard 18% GST in India
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const badge = document.getElementById('cart-badge');
  const { subtotal, tax, total } = getCartCalculations();

  if (badge) badge.innerText = cart.reduce((sum, i) => sum + i.qty, 0);
  if (document.getElementById('cart-subtotal')) document.getElementById('cart-subtotal').innerText = formatINR(subtotal);
  if (document.getElementById('cart-tax')) document.getElementById('cart-tax').innerText = formatINR(tax);
  if (document.getElementById('cart-total')) document.getElementById('cart-total').innerText = formatINR(total);

  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 text-slate-400">
        <i class="fa-solid fa-basket-shopping text-4xl mb-3"></i>
        <p class="font-medium text-sm">Your cart is empty.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="flex items-center gap-3 pt-3">
      <img src="${item.image}" class="w-14 h-14 object-cover rounded-xl border border-slate-100">
      <div class="flex-1 min-w-0">
        <h4 class="font-bold text-slate-800 text-sm truncate">${item.name}</h4>
        <span class="text-xs text-slate-500 font-semibold">₹${formatINR(item.price)} each</span>
      </div>
      <div class="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
        <button onclick="updateQty('${item.id}', -1)" class="w-6 h-6 rounded bg-white text-slate-600 font-bold hover:bg-slate-200 transition text-xs flex items-center justify-center">-</button>
        <span class="text-xs font-bold text-slate-800 px-1">${item.qty}</span>
        <button onclick="updateQty('${item.id}', 1)" class="w-6 h-6 rounded bg-white text-slate-600 font-bold hover:bg-slate-200 transition text-xs flex items-center justify-center">+</button>
      </div>
    </div>
  `).join('');
}

// Payment Rendering
function renderPaymentFields(type) {
  const container = document.getElementById('payment-input-container');
  const { total } = getCartCalculations();
  if (!container) return;

  if (type === 'UPI') {
    const upiUri = `upi://pay?pa=apexstore@upi&pn=ApexStoreIndia&am=${total}&cu=INR`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(upiUri)}`;

    container.innerHTML = `
      <div class="flex flex-col items-center text-center space-y-3">
        <span class="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Scan & Pay via UPI</span>
        <div class="bg-white p-2 rounded-xl border shadow-sm inline-block">
          <img src="${qrUrl}" alt="UPI QR Code" class="w-36 h-36 mx-auto">
        </div>
        <p class="text-xs text-slate-500">Scan using Google Pay, PhonePe, Paytm, or BHIM</p>
        <div class="w-full flex items-center gap-2 pt-2 border-t">
          <input type="text" placeholder="username@upi / mobile@okhdfcbank" class="flex-1 border text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-indigo-500">
          <button type="button" class="bg-slate-800 text-white text-xs px-3 py-2 rounded-lg font-semibold hover:bg-slate-700">Verify VPA</button>
        </div>
      </div>
    `;
  } else if (type === 'Card') {
    container.innerHTML = `
      <div class="space-y-2">
        <input type="text" placeholder="Card Number (e.g. 4532 •••• •••• 8921)" maxlength="19" class="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500">
        <div class="grid grid-cols-2 gap-2">
          <input type="text" placeholder="MM / YY" maxlength="5" class="border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500">
          <input type="password" placeholder="CVV" maxlength="3" class="border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500">
        </div>
        <input type="text" placeholder="Name on Card" class="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500">
      </div>
    `;
  } else if (type === 'NetBanking') {
    container.innerHTML = `
      <div class="space-y-2">
        <label class="text-xs font-semibold text-slate-600 block">Select Your Bank:</label>
        <select class="w-full border rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 bg-white">
          <option>HDFC Bank</option>
          <option>State Bank of India (SBI)</option>
          <option>ICICI Bank</option>
          <option>Axis Bank</option>
          <option>Kotak Mahindra Bank</option>
        </select>
        <p class="text-[11px] text-slate-400">You will be securely redirected to your bank portal.</p>
      </div>
    `;
  } else if (type === 'Cash on Delivery') {
    container.innerHTML = `
      <div class="text-center py-2 text-slate-600 space-y-1">
        <i class="fa-solid fa-hand-holding-rupee text-2xl text-emerald-600 mb-1"></i>
        <p class="text-xs font-bold text-slate-800">Cash on Delivery Selected</p>
        <p class="text-xs text-slate-500">Pay ₹<span class="font-bold text-slate-800">${formatINR(total)}</span> via cash or delivery UPI when package arrives.</p>
      </div>
    `;
  }
}

// Checkout & Order Placement
function openCheckoutModal() {
  if (!token) {
    showToast('Please sign in to complete checkout', 'info');
    toggleModal('login-modal');
    return;
  }
  if (cart.length === 0) return showToast('Your cart is empty!', 'error');

  const { subtotal, tax, total } = getCartCalculations();
  document.getElementById('modal-subtotal').innerText = formatINR(subtotal);
  document.getElementById('modal-tax').innerText = formatINR(tax);
  document.getElementById('modal-total').innerText = formatINR(total);

  renderPaymentFields('UPI');
  toggleCartDrawer();
  toggleModal('checkout-modal');
}

async function confirmOrder() {
  const name = document.getElementById('ship-name').value.trim();
  const phone = document.getElementById('ship-phone').value.trim();
  const street = document.getElementById('ship-street').value.trim();
  const city = document.getElementById('ship-city').value.trim();
  const zip = document.getElementById('ship-zip').value.trim();

  if (!name || !phone || !street || !city || !zip) {
    return showToast('Please enter all shipping address fields', 'error');
  }

  const selectedPayment = document.querySelector('input[name="payment-method"]:checked').value;
  const { subtotal, tax, total } = getCartCalculations();

  const payload = {
    items: cart,
    totalAmount: subtotal,
    taxAmount: tax,
    finalTotal: total,
    paymentMethod: selectedPayment,
    shippingAddress: { name, phone, street, city, zip }
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (res.ok) {
      toggleModal('checkout-modal');
      displayInvoice(data.order);
      cart = [];
      saveCart();
      renderCart();
    } else {
      showToast(data.message || 'Payment processing failed', 'error');
    }
  } catch (err) {
    showToast('Network error during checkout', 'error');
  }
}

// Invoice Generator
function displayInvoice(order) {
  document.getElementById('invoice-order-id').innerText = order._id;
  document.getElementById('invoice-date').innerText = new Date(order.createdAt).toLocaleString('en-IN');
  document.getElementById('invoice-customer-name').innerText = (order.shippingAddress && order.shippingAddress.name) || 'Customer';
  document.getElementById('invoice-customer-email').innerText = order.userEmail || '';
  document.getElementById('invoice-customer-address').innerText = order.shippingAddress ? `${order.shippingAddress.street}, ${order.shippingAddress.city} - ${order.shippingAddress.zip}` : 'N/A';
  document.getElementById('invoice-payment-method').innerText = order.paymentMethod || 'UPI';

  const statusBadge = document.getElementById('invoice-payment-status');
  const detailStatus = document.getElementById('invoice-payment-detail-status');

  statusBadge.innerText = order.paymentStatus || 'PAID';
  detailStatus.innerText = order.paymentStatus || 'PAID';

  if ((order.paymentStatus || '').includes('PAID')) {
    statusBadge.className = 'px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full';
    detailStatus.className = 'text-emerald-600 font-semibold';
  } else {
    statusBadge.className = 'px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full';
    detailStatus.className = 'text-amber-600 font-semibold';
  }

  const tbody = document.getElementById('invoice-items-body');
  tbody.innerHTML = (order.items || []).map(i => `
    <tr>
      <td class="p-2.5 font-medium">${i.name}</td>
      <td class="p-2.5 text-center">${i.qty}</td>
      <td class="p-2.5 text-right">₹${formatINR(i.price)}</td>
      <td class="p-2.5 text-right font-bold">₹${formatINR(i.price * i.qty)}</td>
    </tr>
  `).join('');

  document.getElementById('invoice-subtotal').innerText = `₹${formatINR(order.totalAmount)}`;
  document.getElementById('invoice-tax').innerText = `₹${formatINR(order.taxAmount || 0)}`;
  document.getElementById('invoice-total').innerText = `₹${formatINR(order.finalTotal || order.totalAmount)}`;

  const orderModal = document.getElementById('orders-modal');
  if (orderModal && !orderModal.classList.contains('hidden')) {
    orderModal.classList.add('hidden');
  }

  const invoiceModal = document.getElementById('invoice-modal');
  if (invoiceModal.classList.contains('hidden')) {
    invoiceModal.classList.remove('hidden');
  }
}

function closeInvoice() {
  toggleModal('invoice-modal');
  showToast('Order saved! Check "My Orders" anytime.', 'success');
}

// Initial Run
renderAuthUI();
renderCart();
loadProducts();
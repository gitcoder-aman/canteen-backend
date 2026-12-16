/**
 * Campus Canteen Management System - Main Frontend Application
 */

const AppState = {
    user: null,
    currentView: 'student', // 'student', 'staff', 'admin'
    currentPortalTab: 'queue', // staff/admin sub-tab
    cart: [],
    selectedSlotId: null,
    activeCategory: null,
    activeCounter: null,
    menuItems: [],
    categories: [],
    counters: [],
    slots: [],
    myOrders: [],
    activeTrackingOrderId: null,
    pollTimer: null
};

// Initial setup on DOM ready
document.addEventListener('DOMContentLoaded', async () => {
    initAuth();
    setupEventListeners();
    await loadInitialData();
    renderView();
});

// Authentication & Session
function initAuth() {
    AppState.user = API.getUser();
    loadSavedCart();
    renderUserBar();
}

function renderUserBar() {
    const userContainer = document.getElementById('user-session-container');
    if (!userContainer) return;

    if (AppState.user) {
        userContainer.innerHTML = `
            <div class="user-pill">
                <span>👤 ${escapeHtml(AppState.user.name)}</span>
                <span class="user-role-badge">${AppState.user.role}</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="logoutUser()">Logout</button>
        `;
    } else {
        userContainer.innerHTML = `
            <button class="btn btn-secondary btn-sm" onclick="openLoginModal()">Login</button>
            <button class="btn btn-primary btn-sm" onclick="openRegisterModal()">Register</button>
        `;
    }
}

async function quickLogin(email, password, targetView) {
    try {
        showToast('Logging in...', 'info');
        const res = await API.login(email, password);
        AppState.user = res.data;
        renderUserBar();
        showToast(`Welcome, ${AppState.user.name}!`, 'success');

        if (targetView) {
            switchView(targetView);
        } else if (AppState.user.role === 'STAFF') {
            switchView('staff');
        } else if (AppState.user.role === 'ADMIN') {
            switchView('admin');
        } else {
            switchView('student');
        }
    } catch (err) {
        showToast(err.message || 'Login failed', 'error');
    }
}

function logoutUser() {
    API.clearSession();
    AppState.user = null;
    if (AppState.pollTimer) clearInterval(AppState.pollTimer);
    renderUserBar();
    switchView('student');
    showToast('Logged out successfully', 'success');
}

// Navigation & Views
function switchView(view) {
    AppState.currentView = view;

    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Check Role Restrictions
    if (view === 'staff' && (!AppState.user || (AppState.user.role !== 'STAFF' && AppState.user.role !== 'ADMIN'))) {
        showToast('Please login with a Staff account to access Staff Order Queue', 'info');
        quickLogin('staff.south@canteen.edu', 'Staff@123', 'staff');
        return;
    }
    if (view === 'admin' && (!AppState.user || AppState.user.role !== 'ADMIN')) {
        showToast('Please login with an Admin account to access Admin Console', 'info');
        quickLogin('admin@canteen.edu', 'Admin@123', 'admin');
        return;
    }

    renderView();
}

function renderView() {
    const studentView = document.getElementById('student-view');
    const staffView = document.getElementById('staff-view');
    const adminView = document.getElementById('admin-view');

    if (studentView) studentView.style.display = AppState.currentView === 'student' ? 'block' : 'none';
    if (staffView) staffView.style.display = AppState.currentView === 'staff' ? 'block' : 'none';
    if (adminView) adminView.style.display = AppState.currentView === 'admin' ? 'block' : 'none';

    if (AppState.currentView === 'student') {
        renderStudentMenu();
        loadAvailableSlots();
    } else if (AppState.currentView === 'staff') {
        renderStaffPortal();
    } else if (AppState.currentView === 'admin') {
        renderAdminPortal();
    }
}

// Data Loaders
async function loadInitialData() {
    try {
        const [catsRes, countersRes, menuRes] = await Promise.all([
            API.getCategories(),
            API.getCounters(),
            API.getMenu()
        ]);

        AppState.categories = catsRes.data || [];
        AppState.counters = countersRes.data || [];
        AppState.menuItems = menuRes.data || [];

        renderCategoryPills();
        renderCounterSelects();
    } catch (err) {
        console.error('Failed to load initial data:', err);
    }
}

async function loadAvailableSlots() {
    try {
        const res = await API.getAvailableSlots();
        AppState.slots = res.data || [];
        renderSlotPicker();
    } catch (err) {
        console.error('Failed to load slots:', err);
    }
}

// Student View Logic
function renderCategoryPills() {
    const container = document.getElementById('category-pills-container');
    if (!container) return;

    let html = `
        <button class="cat-pill ${AppState.activeCategory === null ? 'active' : ''}" onclick="filterCategory(null)">
            ✨ All Items
        </button>
    `;

    AppState.categories.forEach(c => {
        const active = AppState.activeCategory === c.id ? 'active' : '';
        html += `
            <button class="cat-pill ${active}" onclick="filterCategory(${c.id})">
                ${escapeHtml(c.name)}
            </button>
        `;
    });

    container.innerHTML = html;
}

function renderCounterSelects() {
    const counterSelect = document.getElementById('counter-filter-select');
    if (!counterSelect) return;

    let html = `<option value="">All Canteen Counters</option>`;
    AppState.counters.forEach(c => {
        html += `<option value="${c.id}">${escapeHtml(c.name)}</option>`;
    });
    counterSelect.innerHTML = html;
}

function filterCategory(catId) {
    AppState.activeCategory = catId;
    renderCategoryPills();
    fetchFilteredMenu();
}

function filterCounter(counterId) {
    AppState.activeCounter = counterId ? parseInt(counterId) : null;
    fetchFilteredMenu();
}

async function fetchFilteredMenu() {
    try {
        const res = await API.getMenu(AppState.activeCounter, AppState.activeCategory);
        AppState.menuItems = res.data || [];
        renderStudentMenu();
    } catch (err) {
        showToast('Error filtering menu: ' + err.message, 'error');
    }
}

function renderStudentMenu() {
    const grid = document.getElementById('menu-items-grid');
    if (!grid) return;

    const visibleItems = (AppState.menuItems || []).filter(item =>
        item.active !== false &&
        (!item.counter || item.counter.active !== false) &&
        (!item.category || item.category.active !== false)
    );

    if (!visibleItems.length) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;">
                <p style="font-size: 1.1rem; color: #64748b;">No food items available for this selection.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = visibleItems.map(item => {
        const isAvailable = item.available && item.stockQuantity > 0;
        const tagClass = isAvailable ? 'tag-available' : 'tag-soldout';
        const tagText = isAvailable ? 'Available' : 'Sold Out';
        const imgUrl = item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';

        return `
            <div class="food-card ${!isAvailable ? 'sold-out' : ''}">
                <div class="food-img-wrapper">
                    <img class="food-img" src="${imgUrl}" alt="${escapeHtml(item.name)}" loading="lazy">
                    <span class="availability-tag ${tagClass}">${tagText}</span>
                </div>
                <div class="food-body">
                    <div class="food-badges">
                        <span class="badge badge-counter">📍 ${escapeHtml(item.counter.name)}</span>
                        <span class="badge badge-category">🏷️ ${escapeHtml(item.category.name)}</span>
                    </div>
                    <h3 class="food-title">${escapeHtml(item.name)}</h3>
                    <p class="food-desc">${escapeHtml(item.description || '')}</p>
                    <div class="food-footer">
                        <div>
                            <div class="food-price">₹${item.price.toFixed(2)}</div>
                            <div class="food-stock-label">${isAvailable ? item.stockQuantity + ' in stock' : 'Out of stock'}</div>
                        </div>
                        <button class="btn btn-primary" 
                                ${!isAvailable ? 'disabled' : ''} 
                                onclick="addToCart(${item.id})">
                            🛒 Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// LocalStorage Cart Persistence
function loadSavedCart() {
    try {
        const raw = localStorage.getItem('canteen_student_cart');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                AppState.cart = parsed;
            }
        }
    } catch (e) {
        AppState.cart = [];
    }
}

function saveCart() {
    try {
        if (AppState.cart && AppState.cart.length > 0) {
            localStorage.setItem('canteen_student_cart', JSON.stringify(AppState.cart));
        } else {
            localStorage.removeItem('canteen_student_cart');
        }
    } catch (e) {
        console.error('Error saving cart:', e);
    }
}

function clearSavedCart() {
    try {
        localStorage.removeItem('canteen_student_cart');
    } catch (e) {}
}

function validateCartWithMenu() {
    if (!AppState.cart || !AppState.cart.length || !AppState.menuItems.length) return;
    let changed = false;
    AppState.cart = AppState.cart.filter(cartItem => {
        const menuItem = AppState.menuItems.find(m => m.id === cartItem.id);
        if (!menuItem || !menuItem.available || menuItem.stockQuantity <= 0) {
            changed = true;
            return false;
        }
        if (cartItem.quantity > menuItem.stockQuantity) {
            cartItem.quantity = menuItem.stockQuantity;
            changed = true;
        }
        cartItem.price = menuItem.price;
        cartItem.name = menuItem.name;
        cartItem.stockQuantity = menuItem.stockQuantity;
        return true;
    });
    if (changed) saveCart();
}

// Cart Management
function addToCart(itemId) {
    const item = AppState.menuItems.find(i => i.id === itemId);
    if (!item || !item.available || item.stockQuantity <= 0) {
        showToast('Item is sold out and cannot be added', 'error');
        return;
    }

    const existing = AppState.cart.find(i => i.id === itemId);
    if (existing) {
        if (existing.quantity >= item.stockQuantity) {
            showToast(`Maximum available stock (${item.stockQuantity}) already in cart`, 'warning');
            return;
        }
        existing.quantity += 1;
    } else {
        AppState.cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: 1,
            stockQuantity: item.stockQuantity,
            counterName: item.counter.name
        });
    }

    updateCartUI();
    showToast(`Added ${item.name} to cart`, 'success');
}

function updateCartQty(itemId, delta) {
    const item = AppState.cart.find(i => i.id === itemId);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity > item.stockQuantity) {
        item.quantity = item.stockQuantity;
        showToast(`Stock limit reached for ${item.name}`, 'warning');
    }

    if (item.quantity <= 0) {
        AppState.cart = AppState.cart.filter(i => i.id !== itemId);
    }

    updateCartUI();
}

function removeCartItem(itemId) {
    AppState.cart = AppState.cart.filter(i => i.id !== itemId);
    updateCartUI();
}

function updateCartUI() {
    saveCart();

    const countBadge = document.getElementById('cart-floating-count');
    const totalCount = AppState.cart.reduce((sum, i) => sum + i.quantity, 0);
    if (countBadge) countBadge.innerText = totalCount;

    const drawerBody = document.getElementById('cart-drawer-items');
    const drawerTotal = document.getElementById('cart-drawer-total-amount');

    if (!drawerBody) return;

    if (!AppState.cart.length) {
        drawerBody.innerHTML = `
            <div style="text-align: center; padding: 2rem 0; color: #64748b;">
                <p style="font-size: 2.5rem; margin-bottom: 0.5rem;">🛒</p>
                <p style="font-weight: 600;">Your cart is empty.</p>
                <p style="font-size: 0.85rem;">Browse our delicious canteen menu and add items.</p>
            </div>
        `;
        if (drawerTotal) drawerTotal.innerText = '₹0.00';
        return;
    }

    let total = 0;
    drawerBody.innerHTML = AppState.cart.map(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${escapeHtml(item.name)}</h4>
                    <span>₹${item.price.toFixed(2)} × ${item.quantity} = ₹${itemTotal.toFixed(2)}</span>
                </div>
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateCartQty(${item.id}, -1)">−</button>
                    <span class="qty-number">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateCartQty(${item.id}, 1)">+</button>
                    <button class="btn btn-sm" style="color: #ef4444; background: none; border: none; padding: 2px 6px; cursor: pointer;" onclick="removeCartItem(${item.id})">✕</button>
                </div>
            </div>
        `;
    }).join('');

    if (drawerTotal) drawerTotal.innerText = `₹${total.toFixed(2)}`;
}

function renderSlotPicker() {
    const container = document.getElementById('slot-picker-container');
    if (!container) return;

    if (!AppState.slots.length) {
        container.innerHTML = `<p style="font-size: 0.85rem; color: #64748b;">No pickup slots available.</p>`;
        return;
    }

    container.innerHTML = AppState.slots.map(slot => {
        const isFull = slot.isFull || slot.remainingCapacity <= 0;
        const isSelected = AppState.selectedSlotId === slot.id;
        const capClass = isFull ? 'capacity-full' : 'capacity-available';
        const capText = isFull ? 'FULL (0 left)' : `${slot.remainingCapacity}/${slot.maxCapacity} Available`;

        return `
            <div class="slot-card ${isFull ? 'full' : ''} ${isSelected ? 'selected' : ''}" 
                 onclick="${isFull ? '' : `selectPickupSlot(${slot.id})`}">
                <div>
                    <div class="slot-time">⏰ ${escapeHtml(slot.slotName)}</div>
                    <div style="font-size: 0.75rem; color: #64748b;">${slot.startTime} - ${slot.endTime}</div>
                </div>
                <span class="slot-capacity ${capClass}">${capText}</span>
            </div>
        `;
    }).join('');
}

function selectPickupSlot(slotId) {
    AppState.selectedSlotId = slotId;
    renderSlotPicker();
}

function openCartDrawer() {
    loadAvailableSlots();
    document.getElementById('cart-drawer').classList.add('active');
    document.getElementById('cart-drawer-backdrop').classList.add('active');
}

function closeCartDrawer() {
    document.getElementById('cart-drawer').classList.remove('active');
    document.getElementById('cart-drawer-backdrop').classList.remove('active');
}

// Checkout & Stripe Payment Modal
function proceedToCheckout() {
    if (!AppState.user) {
        showToast('Please login as a student to place an order', 'warning');
        openLoginModal();
        return;
    }

    if (!AppState.cart.length) {
        showToast('Cart is empty. Please add items first.', 'warning');
        return;
    }

    if (!AppState.selectedSlotId) {
        showToast('Please select a pickup time slot before checkout', 'warning');
        return;
    }

    // Verify slot is still valid
    const slot = AppState.slots.find(s => s.id === AppState.selectedSlotId);
    if (!slot || slot.remainingCapacity <= 0) {
        showToast('Selected slot is full. Please choose another slot.', 'error');
        loadAvailableSlots();
        return;
    }

    closeCartDrawer();
    openPaymentModal();
}

function openPaymentModal() {
    const modal = document.getElementById('payment-modal');
    const backdrop = document.getElementById('payment-modal-backdrop');

    const total = AppState.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const slot = AppState.slots.find(s => s.id === AppState.selectedSlotId);

    document.getElementById('pay-modal-amount').innerText = `₹${total.toFixed(2)}`;
    document.getElementById('pay-modal-slot').innerText = slot ? slot.slotName : 'Pickup Slot';
    document.getElementById('pay-btn-label').innerText = `Pay ₹${total.toFixed(2)} via Stripe`;

    modal.classList.add('active');
    backdrop.classList.add('active');
}

function closePaymentModal() {
    document.getElementById('payment-modal').classList.remove('active');
    document.getElementById('payment-modal-backdrop').classList.remove('active');
}

async function submitPayment() {
    const isSuccessSim = document.querySelector('input[name="sim_payment"]:checked').value === 'success';
    const payBtn = document.getElementById('pay-confirm-btn');

    try {
        payBtn.disabled = true;
        payBtn.innerText = 'Processing with Stripe...';

        // 1. Create Order and Reserve Slot
        const orderItems = AppState.cart.map(i => ({ menuItemId: i.id, quantity: i.quantity }));
        const orderRes = await API.placeOrder(AppState.selectedSlotId, orderItems, 'STRIPE_TEST_CARD');
        const order = orderRes.data;

        // 2. Generate Payment Intent Reference
        const intentRes = await API.createPaymentIntent(order.id);
        const ref = intentRes.data.paymentReference;

        // 3. Confirm Payment (or simulate decline to test alternate flow UC-05 A-2)
        const confirmRes = await API.confirmPayment(order.id, ref, 'STRIPE_TEST_CARD', isSuccessSim);

        if (isSuccessSim) {
            showToast('Payment successful! Order placed and confirmed.', 'success');
            AppState.cart = [];
            AppState.selectedSlotId = null;
            updateCartUI();
            closePaymentModal();

            // Open Order Tracker
            openTrackingModal(order.id);
        } else {
            showToast('Simulated Payment Declined! Reserved pickup slot released.', 'error');
            closePaymentModal();
            loadAvailableSlots();
        }
    } catch (err) {
        showToast(err.message || 'Payment failed', 'error');
        loadAvailableSlots();
    } finally {
        payBtn.disabled = false;
        payBtn.innerText = 'Confirm Payment';
    }
}

// Order Tracking (UC-06 / PB-09)
async function openTrackingModal(orderId) {
    AppState.activeTrackingOrderId = orderId;
    const modal = document.getElementById('tracking-modal');
    const backdrop = document.getElementById('tracking-modal-backdrop');

    modal.classList.add('active');
    backdrop.classList.add('active');

    await fetchAndRenderTracking(orderId);

    // Start 4-second live polling for status progression
    if (AppState.pollTimer) clearInterval(AppState.pollTimer);
    AppState.pollTimer = setInterval(() => {
        if (AppState.activeTrackingOrderId) {
            fetchAndRenderTracking(AppState.activeTrackingOrderId);
        }
    }, 4000);
}

function closeTrackingModal() {
    AppState.activeTrackingOrderId = null;
    if (AppState.pollTimer) clearInterval(AppState.pollTimer);
    document.getElementById('tracking-modal').classList.remove('active');
    document.getElementById('tracking-modal-backdrop').classList.remove('active');
}

async function fetchAndRenderTracking(orderId) {
    try {
        const res = await API.getOrderDetails(orderId);
        const order = res.data;
        if (!order) return;

        document.getElementById('track-order-number').innerText = order.orderNumber;
        document.getElementById('track-order-slot').innerText = order.pickupSlot.slotName;
        document.getElementById('track-order-total').innerText = `₹${order.totalAmount.toFixed(2)}`;

        // Stepper Progress
        const steps = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COLLECTED'];
        const currentIdx = steps.indexOf(order.status);

        const nodes = document.querySelectorAll('.step-node');
        nodes.forEach((node, idx) => {
            const stepName = node.dataset.step;
            node.classList.remove('active', 'completed');

            if (order.status === 'CANCELLED') {
                // Cancelled display
            } else if (idx < currentIdx) {
                node.classList.add('completed');
            } else if (idx === currentIdx) {
                node.classList.add('active');
            }
        });

        const progressBar = document.getElementById('stepper-progress-bar');
        if (progressBar) {
            if (order.status === 'CANCELLED') {
                progressBar.style.width = '0%';
            } else {
                const percent = currentIdx >= 0 ? (currentIdx / (steps.length - 1)) * 100 : 0;
                progressBar.style.width = `${percent}%`;
            }
        }

        const alertBox = document.getElementById('track-status-message');
        if (alertBox) {
            if (order.status === 'CANCELLED') {
                alertBox.className = 'badge badge-counter';
                alertBox.style.background = '#fee2e2';
                alertBox.style.color = '#dc2626';
                alertBox.style.padding = '0.5rem 1rem';
                alertBox.innerHTML = `⚠️ <b>Order Cancelled:</b> ${escapeHtml(order.cancelReason || 'Cancelled')}`;
            } else if (order.status === 'READY') {
                alertBox.className = 'badge badge-counter';
                alertBox.style.background = '#dcfce7';
                alertBox.style.color = '#15803d';
                alertBox.style.padding = '0.5rem 1rem';
                alertBox.innerHTML = `🎉 <b>Food is Ready!</b> Please visit your canteen counter to collect your order.`;
            } else if (order.status === 'COLLECTED') {
                alertBox.className = 'badge badge-counter';
                alertBox.style.background = '#e0f2fe';
                alertBox.style.color = '#0284c7';
                alertBox.style.padding = '0.5rem 1rem';
                alertBox.innerHTML = `✅ <b>Order Collected!</b> Thank you for using Campus Canteen System.`;
            } else {
                alertBox.className = 'badge badge-counter';
                alertBox.style.background = '#fef9c3';
                alertBox.style.color = '#ca8a04';
                alertBox.style.padding = '0.5rem 1rem';
                alertBox.innerHTML = `⏳ Current Status: <b>${order.status}</b>. We are updating status in real-time...`;
            }
        }

        // Render Items List
        const itemsList = document.getElementById('track-order-items');
        if (itemsList && order.items) {
            itemsList.innerHTML = order.items.map(i => `
                <div style="display: flex; justify-content: space-between; padding: 0.35rem 0; font-size: 0.85rem; border-bottom: 1px dashed #e2e8f0;">
                    <span>${escapeHtml(i.menuItem.name)} × ${i.quantity} (📍 ${escapeHtml(i.menuItem.counter.name)})</span>
                    <b>₹${i.itemTotal.toFixed(2)}</b>
                </div>
            `).join('');
        }
    } catch (err) {
        console.error('Error tracking order:', err);
    }
}

async function openMyOrdersModal() {
    if (!AppState.user) {
        openLoginModal();
        return;
    }
    const modal = document.getElementById('my-orders-modal');
    const backdrop = document.getElementById('my-orders-backdrop');
    modal.classList.add('active');
    backdrop.classList.add('active');

    try {
        const res = await API.getMyOrders();
        const orders = res.data || [];
        const container = document.getElementById('my-orders-list');

        if (!orders.length) {
            container.innerHTML = `<p style="text-align: center; color: #64748b; padding: 2rem;">No orders found.</p>`;
            return;
        }

        container.innerHTML = orders.map(o => `
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                <div>
                    <h4 style="color: #0f172a; margin-bottom: 0.2rem;">${o.orderNumber}</h4>
                    <div style="font-size: 0.8rem; color: #64748b;">Slot: ${escapeHtml(o.pickupSlot.slotName)}</div>
                    <div style="font-size: 0.8rem; color: #64748b;">Total: <b>₹${o.totalAmount.toFixed(2)}</b> (${o.items.length} items)</div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <span class="badge ${getStatusBadgeClass(o.status)}">${o.status}</span>
                    <button class="btn btn-secondary btn-sm" onclick="closeMyOrdersModal(); openTrackingModal(${o.id})">Track Status</button>
                </div>
            </div>
        `).join('');
    } catch (err) {
        showToast('Failed to load orders: ' + err.message, 'error');
    }
}

function closeMyOrdersModal() {
    document.getElementById('my-orders-modal').classList.remove('active');
    document.getElementById('my-orders-backdrop').classList.remove('active');
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'PLACED': return 'badge-category';
        case 'ACCEPTED': return 'badge-counter';
        case 'PREPARING': return 'badge-category';
        case 'READY': return 'tag-available';
        case 'COLLECTED': return 'badge-counter';
        case 'CANCELLED': return 'tag-soldout';
        default: return 'badge-counter';
    }
}

// Staff Portal Logic
async function renderStaffPortal() {
    const staffTitle = document.getElementById('staff-portal-title');
    const counterBadge = document.getElementById('staff-counter-badge');

    if (staffTitle && AppState.user) {
        staffTitle.innerText = `${AppState.user.name}'s Counter Portal`;
    }
    if (counterBadge && AppState.user && AppState.user.counterName) {
        counterBadge.innerText = `📍 Assigned: ${AppState.user.counterName}`;
    }

    switchStaffTab(AppState.currentPortalTab || 'queue');
}

function switchStaffTab(tab) {
    AppState.currentPortalTab = tab;
    document.querySelectorAll('.staff-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    document.getElementById('staff-tab-queue').style.display = tab === 'queue' ? 'block' : 'none';
    document.getElementById('staff-tab-stock').style.display = tab === 'stock' ? 'block' : 'none';
    document.getElementById('staff-tab-stats').style.display = tab === 'stats' ? 'block' : 'none';

    if (tab === 'queue') loadStaffQueue();
    if (tab === 'stock') loadStaffStock();
    if (tab === 'stats') loadStaffStats();
}

async function loadStaffQueue() {
    try {
        const res = await API.getStaffQueue();
        const queue = res.data || [];
        const container = document.getElementById('staff-queue-container');

        if (!queue.length) {
            container.innerHTML = `
                <div style="text-align: center; padding: 3rem; background: #fff; border-radius: 10px; border: 1px dashed #cbd5e1;">
                    <p style="font-size: 1.1rem; color: #64748b;">No active orders in your queue.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = queue.map(order => {
            const nextAction = getNextStaffAction(order);
            return `
                <div class="data-table-card" style="padding: 1.25rem; margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.75rem; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
                        <div>
                            <span style="font-weight: 800; font-size: 1.05rem; color: #0f172a;">${order.orderNumber}</span>
                            <span style="font-size: 0.85rem; color: #64748b; margin-left: 0.5rem;">👤 ${escapeHtml(order.student.name)}</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <span style="font-size: 0.85rem; font-weight: 700; color: #c2410c; background: #ffedd5; padding: 0.2rem 0.6rem; border-radius: 4px;">
                                ⏰ Pickup: ${escapeHtml(order.pickupSlot.slotName)}
                            </span>
                            <span class="badge ${getStatusBadgeClass(order.status)}">${order.status}</span>
                        </div>
                    </div>

                    <div style="margin-bottom: 1rem;">
                        <h5 style="font-size: 0.8rem; color: #64748b; text-transform: uppercase; margin-bottom: 0.35rem;">Items to Prepare:</h5>
                        ${order.items.map(i => `
                            <div style="font-size: 0.9rem; color: #1e293b; padding: 0.2rem 0;">
                                • <b>${i.quantity}x</b> ${escapeHtml(i.menuItem.name)} (₹${i.itemTotal.toFixed(2)})
                            </div>
                        `).join('')}
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 0.75rem;">
                        <span style="font-size: 0.95rem; font-weight: 800; color: #0f172a;">Total: ₹${order.totalAmount.toFixed(2)}</span>
                        <div style="display: flex; gap: 0.5rem;">
                            ${nextAction ? `
                                <button class="btn btn-primary btn-sm" onclick="advanceOrderStatus(${order.id}, '${nextAction.status}')">
                                    ${nextAction.label}
                                </button>
                            ` : ''}
                            ${order.status !== 'COLLECTED' && order.status !== 'CANCELLED' ? `
                                <button class="btn btn-danger btn-sm" onclick="promptCancelOrder(${order.id})">
                                    Cancel
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        showToast('Failed to load queue: ' + err.message, 'error');
    }
}

function getNextStaffAction(order) {
    switch (order.status) {
        case 'PLACED': return { status: 'ACCEPTED', label: '✓ Accept Order' };
        case 'ACCEPTED': return { status: 'PREPARING', label: '🔥 Start Preparing' };
        case 'PREPARING': return { status: 'READY', label: '🔔 Mark Ready for Pickup' };
        case 'READY': return { status: 'COLLECTED', label: '🤝 Mark as Collected' };
        default: return null;
    }
}

async function advanceOrderStatus(orderId, nextStatus) {
    try {
        await API.updateOrderStatus(orderId, nextStatus);
        showToast(`Order updated to ${nextStatus}`, 'success');
        loadStaffQueue();
    } catch (err) {
        showToast('Error updating status: ' + err.message, 'error');
    }
}

async function promptCancelOrder(orderId) {
    const reason = prompt('Please enter cancellation reason for student:', 'Out of ingredients / Kitchen overload');
    if (!reason) return;

    try {
        await API.updateOrderStatus(orderId, 'CANCELLED', reason);
        showToast('Order cancelled and student notified', 'success');
        loadStaffQueue();
    } catch (err) {
        showToast('Error cancelling order: ' + err.message, 'error');
    }
}

// Staff Stock & Item Availability (PB-12, PB-13)
async function loadStaffStock() {
    try {
        const res = await API.getStaffMenu();
        const items = res.data || [];
        const tableBody = document.getElementById('staff-stock-table-body');

        tableBody.innerHTML = items.map(item => `
            <tr>
                <td><b>${escapeHtml(item.name)}</b><br><span style="font-size: 0.75rem; color: #64748b;">${escapeHtml(item.category.name)}</span></td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 0.4rem;">
                        <input type="number" id="stock-val-${item.id}" value="${item.stockQuantity}" min="0" style="width: 70px; padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 4px;">
                        <button class="btn btn-secondary btn-sm" onclick="saveStaffStock(${item.id})">Save</button>
                    </div>
                </td>
                <td>
                    <button class="btn btn-sm ${item.available ? 'btn-success' : 'btn-danger'}" onclick="toggleStaffAvailability(${item.id}, ${!item.available})">
                        ${item.available ? '✓ Available' : '✕ Sold Out'}
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load menu stock: ' + err.message, 'error');
    }
}

async function saveStaffStock(itemId) {
    const input = document.getElementById(`stock-val-${itemId}`);
    const newQty = parseInt(input.value);
    if (isNaN(newQty) || newQty < 0) {
        showToast('Please enter a valid stock quantity', 'error');
        return;
    }

    try {
        await API.updateStock(itemId, newQty, newQty > 0 ? true : false);
        showToast('Stock quantity updated', 'success');
        loadStaffStock();
    } catch (err) {
        showToast('Failed to update stock: ' + err.message, 'error');
    }
}

async function toggleStaffAvailability(itemId, newAvailable) {
    try {
        await API.updateStock(itemId, null, newAvailable);
        showToast(`Item marked as ${newAvailable ? 'Available' : 'Sold Out'}`, 'success');
        loadStaffStock();
    } catch (err) {
        showToast('Failed to update availability: ' + err.message, 'error');
    }
}

// Staff Counter Statistics (PB-14 / UC-09)
async function loadStaffStats() {
    try {
        const res = await API.getStaffStatistics();
        const stats = res.data;

        document.getElementById('staff-stat-total-orders').innerText = stats.totalOrders;
        document.getElementById('staff-stat-active-orders').innerText = stats.activeOrders;
        document.getElementById('staff-stat-completed-orders').innerText = stats.completedOrders;
        document.getElementById('staff-stat-revenue').innerText = `₹${stats.totalRevenue.toFixed(2)}`;
        document.getElementById('staff-stat-today-revenue').innerText = `₹${stats.todayRevenue.toFixed(2)}`;

        const topContainer = document.getElementById('staff-stat-top-items');
        if (topContainer) {
            topContainer.innerHTML = stats.topSellingItems.map(i => `
                <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #f1f5f9;">
                    <span><b>${escapeHtml(i.itemName)}</b></span>
                    <span class="badge badge-counter">${i.quantity} sold</span>
                </div>
            `).join('') || `<p style="color: #64748b;">No sales records yet.</p>`;
        }
    } catch (err) {
        showToast('Failed to load statistics: ' + err.message, 'error');
    }
}

// Admin Portal Logic
function renderAdminPortal() {
    switchAdminTab('slots');
}

function switchAdminTab(tab) {
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    document.getElementById('admin-tab-slots').style.display = tab === 'slots' ? 'block' : 'none';
    document.getElementById('admin-tab-menu').style.display = tab === 'menu' ? 'block' : 'none';
    document.getElementById('admin-tab-counters').style.display = tab === 'counters' ? 'block' : 'none';
    document.getElementById('admin-tab-reports').style.display = tab === 'reports' ? 'block' : 'none';

    if (tab === 'slots') loadAdminSlots();
    if (tab === 'menu') loadAdminMenu();
    if (tab === 'counters') loadAdminCountersAndCats();
    if (tab === 'reports') loadAdminReports();
}

// Admin Pickup Slot Management (PB-15 / UC-10)
async function loadAdminSlots() {
    try {
        const res = await API.getAdminSlots();
        const slots = res.data || [];
        const tbody = document.getElementById('admin-slots-table-body');

        tbody.innerHTML = slots.map(slot => `
            <tr>
                <td><b>${escapeHtml(slot.slotName)}</b></td>
                <td>${slot.startTime} - ${slot.endTime}</td>
                <td><span class="badge badge-counter">${slot.bookedOrders} Booked</span></td>
                <td><b>${slot.maxCapacity} Orders</b></td>
                <td>
                    <button class="btn btn-sm ${slot.active ? 'btn-success' : 'btn-secondary'}" onclick="toggleAdminSlot(${slot.id})">
                        ${slot.active ? 'Active' : 'Inactive'}
                    </button>
                </td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="openEditSlotModal(${slot.id}, ${slot.maxCapacity}, ${slot.bookedOrders})">
                        ✏️ Edit Capacity
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load slots: ' + err.message, 'error');
    }
}

async function toggleAdminSlot(slotId) {
    try {
        await API.toggleSlot(slotId);
        showToast('Slot status updated', 'success');
        loadAdminSlots();
    } catch (err) {
        showToast('Failed to toggle slot: ' + err.message, 'error');
    }
}

function openAddSlotModal() {
    document.getElementById('add-slot-modal').classList.add('active');
    document.getElementById('add-slot-backdrop').classList.add('active');
}

function closeAddSlotModal() {
    document.getElementById('add-slot-modal').classList.remove('active');
    document.getElementById('add-slot-backdrop').classList.remove('active');
}

async function submitAddSlot() {
    const name = document.getElementById('slot-in-name').value;
    const start = document.getElementById('slot-in-start').value;
    const end = document.getElementById('slot-in-end').value;
    const cap = parseInt(document.getElementById('slot-in-capacity').value);

    if (!start || !end || isNaN(cap) || cap <= 0) {
        showToast('Please provide valid start, end, and positive capacity', 'error');
        return;
    }

    try {
        await API.createSlot({ slotName: name, startTime: start, endTime: end, maxCapacity: cap });
        showToast('New pickup slot created!', 'success');
        closeAddSlotModal();
        loadAdminSlots();
    } catch (err) {
        showToast('Failed to create slot: ' + err.message, 'error');
    }
}

function openEditSlotModal(slotId, currentCap, currentBooked) {
    const newCapStr = prompt(`Edit max capacity for this slot (Current Booked: ${currentBooked}):`, currentCap);
    if (!newCapStr) return;

    const newCap = parseInt(newCapStr);
    if (isNaN(newCap) || newCap < 0) {
        showToast('Please enter a valid capacity number', 'error');
        return;
    }

    // SRS 3.4.9 constraint enforcement
    if (newCap < currentBooked) {
        showToast(`Cannot reduce capacity below currently booked orders (${currentBooked})!`, 'error');
        return;
    }

    API.updateSlot(slotId, { maxCapacity: newCap })
        .then(() => {
            showToast('Slot capacity updated successfully', 'success');
            loadAdminSlots();
        })
        .catch(err => showToast(err.message, 'error'));
}

// Admin Menu Management (PB-18 / UC-10)
async function loadAdminMenu() {
    try {
        const res = await API.getAdminMenu();
        const items = res.data || [];
        const tbody = document.getElementById('admin-menu-table-body');

        tbody.innerHTML = items.map(item => `
            <tr>
                <td><b>${escapeHtml(item.name)}</b></td>
                <td>${escapeHtml(item.category.name)}</td>
                <td>${escapeHtml(item.counter.name)}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>${item.stockQuantity}</td>
                <td><span class="badge ${item.available ? 'tag-available' : 'tag-soldout'}">${item.available ? 'Available' : 'Sold Out'}</span></td>
                <td><span class="badge ${item.active ? 'badge-counter' : 'badge-category'}">${item.active ? 'Active' : 'Deactivated'}</span></td>
                <td>
                    <button class="btn btn-danger btn-sm" onclick="confirmDeleteMenuItem(${item.id}, '${escapeHtml(item.name)}')">
                        Delete / Deactivate
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load menu: ' + err.message, 'error');
    }
}

function openAddMenuItemModal() {
    const catSelect = document.getElementById('item-in-cat');
    const counterSelect = document.getElementById('item-in-counter');

    catSelect.innerHTML = AppState.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    counterSelect.innerHTML = AppState.counters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

    document.getElementById('add-item-modal').classList.add('active');
    document.getElementById('add-item-backdrop').classList.add('active');
}

function closeAddMenuItemModal() {
    document.getElementById('add-item-modal').classList.remove('active');
    document.getElementById('add-item-backdrop').classList.remove('active');
}

async function submitAddMenuItem() {
    const name = document.getElementById('item-in-name').value;
    const desc = document.getElementById('item-in-desc').value;
    const price = parseFloat(document.getElementById('item-in-price').value);
    const catId = parseInt(document.getElementById('item-in-cat').value);
    const counterId = parseInt(document.getElementById('item-in-counter').value);
    const stock = parseInt(document.getElementById('item-in-stock').value);
    const img = document.getElementById('item-in-img').value;

    if (!name || isNaN(price) || price <= 0) {
        showToast('Please provide valid name and price', 'error');
        return;
    }

    try {
        await API.createMenuItem({
            name,
            description: desc,
            price,
            categoryId: catId,
            counterId: counterId,
            stockQuantity: stock || 50,
            imageUrl: img
        });
        showToast('Menu item added successfully!', 'success');
        closeAddMenuItemModal();
        loadAdminMenu();
    } catch (err) {
        showToast('Failed to add item: ' + err.message, 'error');
    }
}

async function confirmDeleteMenuItem(itemId, itemName) {
    if (!confirm(`Are you sure you want to delete or deactivate '${itemName}'?\n\nNote: As specified in SRS 3.4.10, if this item has been used in past orders, it will be safely deactivated instead of permanently deleted.`)) {
        return;
    }

    try {
        const res = await API.deleteMenuItem(itemId);
        showToast(res.message || 'Menu item removed/deactivated', 'info');
        loadAdminMenu();
    } catch (err) {
        showToast('Error removing item: ' + err.message, 'error');
    }
}

// Admin Counters & Categories (PB-16, PB-17)
async function loadAdminCountersAndCats() {
    try {
        const [catsRes, countersRes] = await Promise.all([
            API.getAdminCategories(),
            API.getAdminCounters()
        ]);

        const cats = catsRes.data || [];
        const counters = countersRes.data || [];

        document.getElementById('admin-categories-list').innerHTML = cats.map(c => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid #e2e8f0;">
                <div>
                    <b>${escapeHtml(c.name)}</b>
                    <div style="font-size: 0.75rem; color: #64748b;">${escapeHtml(c.description || '')}</div>
                </div>
                <button class="btn btn-sm ${c.active ? 'btn-success' : 'btn-secondary'}" onclick="toggleCategory(${c.id})">
                    ${c.active ? 'Active' : 'Inactive'}
                </button>
            </div>
        `).join('');

        document.getElementById('admin-counters-list').innerHTML = counters.map(c => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0; border-bottom: 1px solid #e2e8f0;">
                <div>
                    <b>${escapeHtml(c.name)}</b>
                    <div style="font-size: 0.75rem; color: #64748b;">${escapeHtml(c.description || '')}</div>
                </div>
                <button class="btn btn-sm ${c.active ? 'btn-success' : 'btn-secondary'}" onclick="toggleCounter(${c.id})">
                    ${c.active ? 'Active' : 'Inactive'}
                </button>
            </div>
        `).join('');
    } catch (err) {
        showToast('Error loading counters/categories: ' + err.message, 'error');
    }
}

async function addCategoryPrompt() {
    const name = prompt('Enter Category Name (e.g. Italian, Desserts):');
    if (!name) return;
    const desc = prompt('Enter Category Description:');

    try {
        await API.createCategory(name, desc);
        showToast('Category created!', 'success');
        loadAdminCountersAndCats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function toggleCategory(id) {
    try {
        await API.toggleCategory(id);
        showToast('Category updated', 'success');
        loadAdminCountersAndCats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function addCounterPrompt() {
    const name = prompt('Enter Counter Name (e.g. South Indian Counter, Chinese Counter):');
    if (!name) return;
    const desc = prompt('Enter Counter Description:');

    try {
        await API.createCounter(name, desc);
        showToast('Counter created!', 'success');
        loadAdminCountersAndCats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function toggleCounter(id) {
    try {
        await API.toggleCounter(id);
        showToast('Counter updated', 'success');
        loadAdminCountersAndCats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// Admin Reports & Analytics (PB-19, PB-20 / UC-11)
async function loadAdminReports() {
    const startIn = document.getElementById('report-start-date');
    const endIn = document.getElementById('report-end-date');
    const counterSel = document.getElementById('report-counter-select');
    const catSel = document.getElementById('report-cat-select');

    if (counterSel && !counterSel.options.length) {
        counterSel.innerHTML = `<option value="">All Counters</option>` + AppState.counters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }
    if (catSel && !catSel.options.length) {
        catSel.innerHTML = `<option value="">All Categories</option>` + AppState.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    }

    const startDate = startIn ? startIn.value : null;
    const endDate = endIn ? endIn.value : null;
    const counterId = counterSel ? counterSel.value : null;
    const categoryId = catSel ? catSel.value : null;

    try {
        const res = await API.getAdminReports(startDate, endDate, counterId, categoryId);
        const rep = res.data;

        document.getElementById('rep-total-orders').innerText = rep.totalOrders;
        document.getElementById('rep-total-revenue').innerText = `₹${rep.totalRevenue.toFixed(2)}`;
        document.getElementById('rep-completed-orders').innerText = rep.completedOrders;
        document.getElementById('rep-cancelled-orders').innerText = rep.cancelledOrders;
        document.getElementById('rep-active-orders').innerText = rep.activeOrders;

        // Counter Breakdown
        const counterBreakdown = document.getElementById('rep-counter-breakdown');
        if (counterBreakdown) {
            counterBreakdown.innerHTML = Object.entries(rep.counterRevenue || {}).map(([cName, rev]) => `
                <div style="display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.9rem;">
                    <span>📍 <b>${escapeHtml(cName)}</b></span>
                    <b>₹${rev.toFixed(2)}</b>
                </div>
            `).join('') || `<p style="color: #64748b; font-size: 0.85rem;">No data for counters.</p>`;
        }

        // Category Breakdown
        const catBreakdown = document.getElementById('rep-category-breakdown');
        if (catBreakdown) {
            catBreakdown.innerHTML = Object.entries(rep.categoryRevenue || {}).map(([catName, rev]) => `
                <div style="display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.9rem;">
                    <span>🏷️ <b>${escapeHtml(catName)}</b></span>
                    <b>₹${rev.toFixed(2)}</b>
                </div>
            `).join('') || `<p style="color: #64748b; font-size: 0.85rem;">No data for categories.</p>`;
        }

        // Top Selling Items
        const topItemsContainer = document.getElementById('rep-top-items');
        if (topItemsContainer) {
            topItemsContainer.innerHTML = rep.topItems.map(i => `
                <div style="display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px dashed #e2e8f0; font-size: 0.9rem;">
                    <span>🍽️ <b>${escapeHtml(i.itemName)}</b></span>
                    <span class="badge badge-counter">${i.quantitySold} Sold</span>
                </div>
            `).join('') || `<p style="color: #64748b; font-size: 0.85rem;">No sales data.</p>`;
        }

        // Orders Table
        const ordersTbody = document.getElementById('rep-orders-tbody');
        if (ordersTbody) {
            if (!rep.orders || !rep.orders.length) {
                ordersTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #64748b; padding: 2rem;">No orders found for the selected period.</td></tr>`;
            } else {
                ordersTbody.innerHTML = rep.orders.map(o => `
                    <tr>
                        <td><b>${o.orderNumber}</b></td>
                        <td>${escapeHtml(o.student.name)}</td>
                        <td>${escapeHtml(o.pickupSlot.slotName)}</td>
                        <td>₹${o.totalAmount.toFixed(2)}</td>
                        <td><span class="badge ${getStatusBadgeClass(o.status)}">${o.status}</span></td>
                        <td>${new Date(o.createdAt).toLocaleString()}</td>
                    </tr>
                `).join('');
            }
        }
    } catch (err) {
        showToast('Failed to load reports: ' + err.message, 'error');
    }
}

function resetReportFilters() {
    document.getElementById('report-start-date').value = '';
    document.getElementById('report-end-date').value = '';
    document.getElementById('report-counter-select').value = '';
    document.getElementById('report-cat-select').value = '';
    loadAdminReports();
}

// Authentication Modals
function openLoginModal() {
    document.getElementById('login-modal').classList.add('active');
    document.getElementById('login-modal-backdrop').classList.add('active');
}

function closeLoginModal() {
    document.getElementById('login-modal').classList.remove('active');
    document.getElementById('login-modal-backdrop').classList.remove('active');
}

async function submitLogin() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;

    if (!email || !pass) {
        showToast('Please enter both email and password', 'error');
        return;
    }

    try {
        const res = await API.login(email, pass);
        AppState.user = res.data;
        renderUserBar();
        closeLoginModal();
        showToast(`Welcome back, ${AppState.user.name}!`, 'success');

        if (AppState.user.role === 'STAFF') switchView('staff');
        else if (AppState.user.role === 'ADMIN') switchView('admin');
        else switchView('student');
    } catch (err) {
        showToast(err.message || 'Login failed', 'error');
    }
}

function openRegisterModal() {
    document.getElementById('register-modal').classList.add('active');
    document.getElementById('register-modal-backdrop').classList.add('active');
}

function closeRegisterModal() {
    document.getElementById('register-modal').classList.remove('active');
    document.getElementById('register-modal-backdrop').classList.remove('active');
}

async function submitRegister() {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-password').value;

    if (!name || !email || !pass) {
        showToast('Please fill all required fields', 'error');
        return;
    }

    try {
        await API.register(name, email, pass);
        showToast('Registration successful! Please login.', 'success');
        closeRegisterModal();
        openLoginModal();
    } catch (err) {
        showToast(err.message || 'Registration failed', 'error');
    }
}

// Toast System
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span> <span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(30px)';
        setTimeout(() => toast.remove(), 250);
    }, 3500);
}

// Utility
function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

function setupEventListeners() {
    // Backdrop click handlers
    document.querySelectorAll('.drawer-backdrop, .modal-backdrop').forEach(b => {
        b.addEventListener('click', e => {
            if (e.target === b) {
                b.classList.remove('active');
                const modal = b.nextElementSibling || b.previousElementSibling;
                if (modal && modal.classList.contains('active')) modal.classList.remove('active');
            }
        });
    });
}

/**
 * Student Portal JavaScript - Dedicated for Student Ordering, Cart, Slots & Tracking
 */

const StudentApp = {
    user: null,
    cart: [],
    selectedSlotId: null,
    activeCategory: null,
    activeCounter: null,
    menuItems: [],
    categories: [],
    counters: [],
    slots: [],
    activeTrackingOrderId: null,
    pollTimer: null,
    activeDetailItemId: null
};

document.addEventListener('DOMContentLoaded', async () => {
    initStudentAuth();
    await loadInitialData();
    setupStudentUI();
});

function initStudentAuth() {
    const user = API.getUser();
    if (user && user.role === 'STUDENT') {
        StudentApp.user = user;
    } else {
        StudentApp.user = null;
    }
    loadSavedCart();
    renderAuthSection();
}

function renderAuthSection() {
    const authBox = document.getElementById('student-auth-box');
    const portalContent = document.getElementById('student-portal-content');
    const userPill = document.getElementById('student-user-pill');

    if (StudentApp.user) {
        if (authBox) authBox.style.display = 'none';
        if (portalContent) portalContent.style.display = 'block';
        if (userPill) {
            userPill.innerHTML = `
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-primary px-3 py-2">🎓 ${escapeHtml(StudentApp.user.name)}</span>
                    <button class="btn btn-outline-danger btn-sm" onclick="studentLogout()">Logout</button>
                </div>
            `;
        }
    } else {
        if (authBox) authBox.style.display = 'block';
        if (portalContent) portalContent.style.display = 'none';
        if (userPill) userPill.innerHTML = '';
    }
}

function switchAuthTab(tab) {
    const loginForm = document.getElementById('student-login-form');
    const registerForm = document.getElementById('student-register-form');
    const tabLogin = document.getElementById('tab-btn-login');
    const tabRegister = document.getElementById('tab-btn-register');

    if (tab === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        tabLogin.classList.remove('active');
        tabRegister.classList.add('active');
    }
}

async function handleStudentLogin(e) {
    if (e) e.preventDefault();
    const email = document.getElementById('student-login-email').value;
    const password = document.getElementById('student-login-password').value;

    if (!email || !password) {
        showToast('Please enter email and password', 'error');
        return;
    }

    try {
        const res = await API.login(email, password);
        if (res.data.role !== 'STUDENT') {
            API.clearSession();
            showToast('Access restricted: This portal is for Students only. Please use the Staff or Admin portal.', 'error');
            return;
        }
        StudentApp.user = res.data;
        loadSavedCart();
        validateCartWithMenu();
        renderAuthSection();
        updateCartUI();
        showToast(`Welcome back, ${StudentApp.user.name}!`, 'success');
        loadAvailableSlots();
    } catch (err) {
        showToast(err.message || 'Login failed', 'error');
    }
}

async function handleStudentRegister(e) {
    if (e) e.preventDefault();
    const name = document.getElementById('student-reg-name').value;
    const email = document.getElementById('student-reg-email').value;
    const password = document.getElementById('student-reg-password').value;

    if (!name || !email || !password) {
        showToast('Please fill all required fields', 'error');
        return;
    }

    try {
        await API.register(name, email, password);
        showToast('Registration successful! Please sign in.', 'success');
        document.getElementById('student-login-email').value = email;
        document.getElementById('student-login-password').value = password;
        switchAuthTab('login');
    } catch (err) {
        showToast(err.message || 'Registration failed', 'error');
    }
}

function quickFillStudent(email, password) {
    document.getElementById('student-login-email').value = email;
    document.getElementById('student-login-password').value = password;
    handleStudentLogin();
}

function studentLogout() {
    clearSavedCart();
    API.clearSession();
    StudentApp.user = null;
    StudentApp.cart = [];
    StudentApp.selectedSlotId = null;
    updateCartUI();
    if (StudentApp.pollTimer) clearInterval(StudentApp.pollTimer);
    renderAuthSection();
    showToast('Logged out successfully', 'info');
}

// Data Loading
async function loadInitialData() {
    try {
        const [catsRes, countersRes, menuRes] = await Promise.all([
            API.getCategories(),
            API.getCounters(),
            API.getMenu()
        ]);

        StudentApp.categories = catsRes.data || [];
        StudentApp.counters = countersRes.data || [];
        StudentApp.menuItems = menuRes.data || [];

        validateCartWithMenu();

        renderCategoryPills();
        renderCounterSelect();
        renderMenuGrid();
        await loadAvailableSlots();
        updateCartUI();
    } catch (err) {
        console.error('Error loading initial data:', err);
    }
}

async function loadAvailableSlots() {
    try {
        const res = await API.getAvailableSlots();
        StudentApp.slots = res.data || [];

        // Restore selected slot from localStorage if still valid
        const savedSlot = localStorage.getItem('canteen_student_slot');
        if (savedSlot) {
            const slotId = parseInt(savedSlot, 10);
            const found = StudentApp.slots.find(s => s.id === slotId);
            if (found && !found.isFull && found.remainingCapacity > 0) {
                StudentApp.selectedSlotId = slotId;
            } else {
                StudentApp.selectedSlotId = null;
                localStorage.removeItem('canteen_student_slot');
            }
        }

        renderSlotPicker();
    } catch (err) {
        console.error('Error loading pickup slots:', err);
    }
}

function renderCategoryPills() {
    const container = document.getElementById('category-pills-container');
    if (!container) return;

    let html = `
        <button class="cat-pill ${StudentApp.activeCategory === null ? 'active' : ''}" onclick="filterCategory(null)">
            ✨ All Items
        </button>
    `;

    StudentApp.categories.forEach(c => {
        const active = StudentApp.activeCategory === c.id ? 'active' : '';
        html += `
            <button class="cat-pill ${active}" onclick="filterCategory(${c.id})">
                ${escapeHtml(c.name)}
            </button>
        `;
    });

    container.innerHTML = html;
}

function renderCounterSelect() {
    const select = document.getElementById('counter-filter-select');
    if (!select) return;

    let html = `<option value="">All Canteen Counters</option>`;
    StudentApp.counters.forEach(c => {
        html += `<option value="${c.id}">${escapeHtml(c.name)}</option>`;
    });
    select.innerHTML = html;
}

function filterCategory(catId) {
    StudentApp.activeCategory = catId;
    renderCategoryPills();
    fetchFilteredMenu();
}

function filterCounter(counterId) {
    StudentApp.activeCounter = counterId ? parseInt(counterId) : null;
    fetchFilteredMenu();
}

async function fetchFilteredMenu() {
    try {
        const res = await API.getMenu(StudentApp.activeCounter, StudentApp.activeCategory);
        StudentApp.menuItems = res.data || [];
        renderMenuGrid();
    } catch (err) {
        showToast('Error filtering menu: ' + err.message, 'error');
    }
}

function renderMenuGrid() {
    const grid = document.getElementById('menu-items-grid');
    if (!grid) return;

    // Filter out any item whose counter or category is inactive
    const visibleItems = (StudentApp.menuItems || []).filter(item =>
        item.active !== false &&
        (!item.counter || item.counter.active !== false) &&
        (!item.category || item.category.active !== false)
    );

    if (!visibleItems.length) {
        grid.innerHTML = `
            <div class="col-12 text-center py-5 bg-white rounded border border-dashed">
                <p class="text-muted fs-5 mb-0">No food items found for this selection.</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = visibleItems.map(item => {
        const isAvailable = item.available && item.stockQuantity > 0;
        const tagClass = isAvailable ? 'tag-available' : 'tag-soldout';
        const tagText = isAvailable ? 'Available' : 'Sold Out';
        const imgUrl = item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';

        const cartItem = StudentApp.cart.find(c => c.id === item.id);
        const qtyInCart = cartItem ? cartItem.quantity : 0;

        let actionButtonHtml = '';
        if (!isAvailable) {
            actionButtonHtml = `<button class="btn btn-secondary btn-sm" disabled>Sold Out</button>`;
        } else if (qtyInCart > 0) {
            actionButtonHtml = `
                <div class="card-qty-stepper">
                    <button type="button" title="Decrease" onclick="event.stopPropagation(); updateCartQty(${item.id}, -1)">−</button>
                    <span>${qtyInCart}</span>
                    <button type="button" title="Increase" ${qtyInCart >= item.stockQuantity ? 'disabled' : ''} onclick="event.stopPropagation(); updateCartQty(${item.id}, 1)">+</button>
                </div>
            `;
        } else {
            actionButtonHtml = `
                <button class="btn btn-primary btn-sm fw-bold px-3" onclick="event.stopPropagation(); addToCart(${item.id})">
                    🛒 Add to Cart
                </button>
            `;
        }

        return `
            <div class="col-md-4 col-sm-6 mb-4">
                <div class="food-card ${!isAvailable ? 'sold-out' : ''}">
                    <div class="food-img-wrapper" title="Click to view full details" onclick="openFoodDetailModal(${item.id})">
                        <img class="food-img" src="${imgUrl}" alt="${escapeHtml(item.name)}" loading="lazy">
                        <span class="availability-tag ${tagClass}">${tagText}</span>
                        <div class="food-img-overlay">
                            <span>🔍 View Details</span>
                        </div>
                    </div>
                    <div class="food-body">
                        <div class="food-badges">
                            <span class="badge badge-counter">📍 ${escapeHtml(item.counter.name)}</span>
                            <span class="badge badge-category">🏷️ ${escapeHtml(item.category.name)}</span>
                        </div>
                        <h4 class="food-title cursor-pointer" title="Click to view details" onclick="openFoodDetailModal(${item.id})">${escapeHtml(item.name)}</h4>
                        <p class="food-desc cursor-pointer" onclick="openFoodDetailModal(${item.id})">${escapeHtml(item.description || '')}</p>
                        <div class="food-footer">
                            <div>
                                <div class="food-price">₹${item.price.toFixed(2)}</div>
                                <div class="food-stock-label">${isAvailable ? item.stockQuantity + ' in stock' : 'Out of stock'}</div>
                            </div>
                            <div id="card-action-${item.id}">
                                ${actionButtonHtml}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Food Item Detail Modal (PB-03 & Detailed View Requirement)
function openFoodDetailModal(itemId) {
    const item = StudentApp.menuItems.find(i => i.id === itemId);
    if (!item) return;

    StudentApp.activeDetailItemId = itemId;
    const backdrop = document.getElementById('food-detail-backdrop');
    if (!backdrop) return;

    const isAvailable = item.available && item.stockQuantity > 0;
    const imgUrl = item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600';

    document.getElementById('detail-food-img').src = imgUrl;
    document.getElementById('detail-food-title').innerText = item.name;
    document.getElementById('detail-food-price').innerText = `₹${item.price.toFixed(2)}`;
    document.getElementById('detail-food-counter').innerText = `📍 ${item.counter.name}`;
    document.getElementById('detail-food-category').innerText = `🏷️ ${item.category.name}`;
    document.getElementById('detail-food-desc').innerText = item.description || 'Delicious campus-prepared food item made fresh upon pre-order. 100% campus hygienic kitchen certified.';

    const tagEl = document.getElementById('detail-food-tag');
    tagEl.className = `badge ${isAvailable ? 'bg-success' : 'bg-danger'} shadow-sm px-3 py-1 fw-bold fs-6`;
    tagEl.innerText = isAvailable ? '✓ Available for Order' : '✕ Sold Out';

    const stockEl = document.getElementById('detail-food-stock');
    stockEl.innerText = isAvailable ? `${item.stockQuantity} in stock` : 'Out of stock';
    stockEl.className = isAvailable ? 'fw-bold text-dark small' : 'fw-bold text-danger small';

    renderDetailModalAction(item);

    backdrop.classList.add('active');
}

function closeFoodDetailModal() {
    StudentApp.activeDetailItemId = null;
    const backdrop = document.getElementById('food-detail-backdrop');
    if (backdrop) backdrop.classList.remove('active');
}

function renderDetailModalAction(item) {
    if (typeof item === 'number') {
        item = StudentApp.menuItems.find(i => i.id === item);
    }
    if (!item) return;

    const actionContainer = document.getElementById('detail-food-action');
    if (!actionContainer) return;

    const isAvailable = item.available && item.stockQuantity > 0;
    const cartItem = StudentApp.cart.find(c => c.id === item.id);
    const qtyInCart = cartItem ? cartItem.quantity : 0;

    if (!isAvailable) {
        actionContainer.innerHTML = `<button class="btn btn-secondary px-4 py-2 fw-bold" disabled>Sold Out</button>`;
    } else if (qtyInCart > 0) {
        actionContainer.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <span class="small text-muted fw-bold">Quantity:</span>
                <div class="card-qty-stepper">
                    <button type="button" title="Decrease" onclick="updateCartQty(${item.id}, -1)">−</button>
                    <span>${qtyInCart}</span>
                    <button type="button" title="Increase" ${qtyInCart >= item.stockQuantity ? 'disabled' : ''} onclick="updateCartQty(${item.id}, 1)">+</button>
                </div>
                <span class="fw-bold text-primary small ms-2">Total: ₹${(item.price * qtyInCart).toFixed(2)}</span>
            </div>
        `;
    } else {
        actionContainer.innerHTML = `
            <button class="btn btn-primary fw-bold px-4 py-2" onclick="addToCart(${item.id})">
                🛒 Add to Cart
            </button>
        `;
    }
}

// ==========================================
// LocalStorage Cart & Slot Persistence
// ==========================================
function getCartStorageKey() {
    if (StudentApp.user && StudentApp.user.id) {
        return `canteen_cart_student_${StudentApp.user.id}`;
    }
    return 'canteen_student_cart';
}

function loadSavedCart() {
    try {
        const key = getCartStorageKey();
        const raw = localStorage.getItem(key) || localStorage.getItem('canteen_student_cart');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                StudentApp.cart = parsed;
            }
        }
    } catch (e) {
        console.error('Error loading saved cart from localStorage:', e);
        StudentApp.cart = [];
    }
}

function saveCart() {
    try {
        const key = getCartStorageKey();
        if (StudentApp.cart && StudentApp.cart.length > 0) {
            const json = JSON.stringify(StudentApp.cart);
            localStorage.setItem(key, json);
            localStorage.setItem('canteen_student_cart', json);
        } else {
            localStorage.removeItem(key);
            localStorage.removeItem('canteen_student_cart');
        }
    } catch (e) {
        console.error('Error saving cart to localStorage:', e);
    }
}

function clearSavedCart() {
    try {
        const key = getCartStorageKey();
        localStorage.removeItem(key);
        localStorage.removeItem('canteen_student_cart');
        localStorage.removeItem('canteen_student_slot');
    } catch (e) {
        console.error('Error clearing saved cart:', e);
    }
}

function validateCartWithMenu() {
    if (!StudentApp.cart || !StudentApp.cart.length || !StudentApp.menuItems.length) return;
    let changed = false;
    StudentApp.cart = StudentApp.cart.filter(cartItem => {
        const menuItem = StudentApp.menuItems.find(m => m.id === cartItem.id);
        if (!menuItem || !menuItem.available || menuItem.stockQuantity <= 0 ||
            menuItem.active === false ||
            (menuItem.counter && menuItem.counter.active === false) ||
            (menuItem.category && menuItem.category.active === false)) {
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
        if (menuItem.counter) cartItem.counterName = menuItem.counter.name;
        return true;
    });
    if (changed) {
        saveCart();
    }
}

// Cart Logic
function addToCart(itemId) {
    if (!StudentApp.user) {
        showToast('Please sign in as a student to add items to cart', 'warning');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
    }

    const item = StudentApp.menuItems.find(i => i.id === itemId);
    if (!item || !item.available || item.stockQuantity <= 0 ||
        item.active === false ||
        (item.counter && item.counter.active === false) ||
        (item.category && item.category.active === false)) {
        showToast('Item is currently unavailable as its counter or category is inactive', 'error');
        return;
    }

    const existing = StudentApp.cart.find(i => i.id === itemId);
    if (existing) {
        if (existing.quantity >= item.stockQuantity) {
            showToast(`Maximum stock available (${item.stockQuantity}) already in cart`, 'warning');
            return;
        }
        existing.quantity += 1;
    } else {
        StudentApp.cart.push({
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
    const item = StudentApp.cart.find(i => i.id === itemId);
    if (!item) return;

    item.quantity += delta;
    if (item.quantity > item.stockQuantity) {
        item.quantity = item.stockQuantity;
        showToast(`Stock limit reached for ${item.name}`, 'warning');
    }

    if (item.quantity <= 0) {
        StudentApp.cart = StudentApp.cart.filter(i => i.id !== itemId);
    }

    updateCartUI();
}

function removeCartItem(itemId) {
    StudentApp.cart = StudentApp.cart.filter(i => i.id !== itemId);
    updateCartUI();
}

function updateCartUI() {
    saveCart();

    const countBadge = document.getElementById('cart-floating-count');
    const totalCount = StudentApp.cart.reduce((sum, i) => sum + i.quantity, 0);
    if (countBadge) countBadge.innerText = totalCount;

    const drawerBody = document.getElementById('cart-drawer-items');
    const drawerTotal = document.getElementById('cart-drawer-total-amount');

    if (!drawerBody) return;

    if (!StudentApp.cart.length) {
        drawerBody.innerHTML = `
            <div class="text-center py-5 text-muted">
                <div style="font-size: 2.5rem;">🛒</div>
                <p class="fw-bold mb-1">Your cart is empty.</p>
                <small>Select delicious items from the menu above.</small>
            </div>
        `;
        if (drawerTotal) drawerTotal.innerText = '₹0.00';
    } else {
        let total = 0;
        drawerBody.innerHTML = StudentApp.cart.map(item => {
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
                        <button class="btn btn-sm text-danger ms-2 p-0" onclick="removeCartItem(${item.id})">✕</button>
                    </div>
                </div>
            `;
        }).join('');

        if (drawerTotal) drawerTotal.innerText = `₹${total.toFixed(2)}`;
    }

    // Refresh menu cards so button or stepper (+ / -) updates immediately!
    renderMenuGrid();

    // If detail modal is open, refresh its action stepper too
    if (StudentApp.activeDetailItemId) {
        renderDetailModalAction(StudentApp.activeDetailItemId);
    }
}

function renderSlotPicker() {
    const container = document.getElementById('slot-picker-container');
    if (!container) return;

    if (!StudentApp.slots.length) {
        container.innerHTML = `<p class="text-muted small">No pickup slots available.</p>`;
        return;
    }

    container.innerHTML = StudentApp.slots.map(slot => {
        const isFull = slot.isFull || slot.remainingCapacity <= 0;
        const isSelected = StudentApp.selectedSlotId === slot.id;
        const capClass = isFull ? 'capacity-full' : 'capacity-available';
        const capText = isFull ? 'FULL (0 left)' : `${slot.remainingCapacity}/${slot.maxCapacity} Available`;

        return `
            <div class="slot-card ${isFull ? 'full' : ''} ${isSelected ? 'selected' : ''}" 
                 onclick="${isFull ? '' : `selectPickupSlot(${slot.id})`}">
                <div>
                    <div class="slot-time">⏰ ${escapeHtml(slot.slotName)}</div>
                    <div class="small text-muted">${slot.startTime} - ${slot.endTime}</div>
                </div>
                <span class="slot-capacity ${capClass}">${capText}</span>
            </div>
        `;
    }).join('');
}

function selectPickupSlot(slotId) {
    StudentApp.selectedSlotId = slotId;
    if (slotId) {
        localStorage.setItem('canteen_student_slot', slotId.toString());
    } else {
        localStorage.removeItem('canteen_student_slot');
    }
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

// Checkout & Stripe Mock Payment
function proceedToCheckout() {
    if (!StudentApp.user) {
        showToast('Please log in as a student to checkout', 'warning');
        return;
    }

    if (!StudentApp.cart.length) {
        showToast('Cart is empty. Add food items first.', 'warning');
        return;
    }

    if (!StudentApp.selectedSlotId) {
        showToast('Please select an available pickup time slot', 'warning');
        return;
    }

    const slot = StudentApp.slots.find(s => s.id === StudentApp.selectedSlotId);
    if (!slot || slot.remainingCapacity <= 0) {
        showToast('Selected slot has become full. Please choose another slot.', 'error');
        loadAvailableSlots();
        return;
    }

    closeCartDrawer();
    openPaymentModal();
}

function openPaymentModal() {
    const backdrop = document.getElementById('payment-modal-backdrop');
    const total = StudentApp.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const slot = StudentApp.slots.find(s => s.id === StudentApp.selectedSlotId);

    document.getElementById('pay-modal-amount').innerText = `₹${total.toFixed(2)}`;
    document.getElementById('pay-modal-slot').innerText = slot ? slot.slotName : 'Pickup Slot';
    document.getElementById('pay-btn-label').innerText = `Pay ₹${total.toFixed(2)} via Stripe`;

    backdrop.classList.add('active');
}

function closePaymentModal() {
    const backdrop = document.getElementById('payment-modal-backdrop');
    if (backdrop) backdrop.classList.remove('active');
}

async function submitPayment() {
    const isSuccessSim = document.querySelector('input[name="sim_payment"]:checked').value === 'success';
    const payBtn = document.getElementById('pay-confirm-btn');

    try {
        payBtn.disabled = true;
        payBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Processing with Stripe...';

        // 1. Create Order & Reserve Slot
        const orderItems = StudentApp.cart.map(i => ({ menuItemId: i.id, quantity: i.quantity }));
        const orderRes = await API.placeOrder(StudentApp.selectedSlotId, orderItems, 'STRIPE_TEST_CARD');
        const order = orderRes.data;

        // 2. Generate Payment Intent Reference via Stripe API
        const intentRes = await API.createPaymentIntent(order.id);
        const ref = intentRes.data.paymentReference;

        // 3. Confirm Payment (or simulate decline to test alternate flow UC-05 A-2)
        await API.confirmPayment(order.id, ref, 'STRIPE_TEST_CARD', isSuccessSim);

        if (isSuccessSim) {
            showToast('Payment confirmed via Stripe! Order is placed.', 'success');
            StudentApp.cart = [];
            StudentApp.selectedSlotId = null;
            clearSavedCart();
            updateCartUI();
            closePaymentModal();

            // Open Order Tracker
            openTrackingModal(order.id);
        } else {
            showToast('Payment Declined: Reserved pickup slot released & stock restored.', 'error');
            closePaymentModal();
            loadAvailableSlots();
        }
    } catch (err) {
        showToast(err.message || 'Payment failed', 'error');
        loadAvailableSlots();
    } finally {
        payBtn.disabled = false;
        payBtn.innerHTML = '<span id="pay-btn-label">Pay via Stripe</span>';
    }
}

// Live Order Tracking (UC-06 / PB-09)
async function openTrackingModal(orderId) {
    StudentApp.activeTrackingOrderId = orderId;
    const backdrop = document.getElementById('tracking-modal-backdrop');
    if (backdrop) backdrop.classList.add('active');

    await fetchAndRenderTracking(orderId);

    if (StudentApp.pollTimer) clearInterval(StudentApp.pollTimer);
    StudentApp.pollTimer = setInterval(() => {
        if (StudentApp.activeTrackingOrderId) {
            fetchAndRenderTracking(StudentApp.activeTrackingOrderId);
        }
    }, 4000);
}

function closeTrackingModal() {
    StudentApp.activeTrackingOrderId = null;
    if (StudentApp.pollTimer) clearInterval(StudentApp.pollTimer);
    const backdrop = document.getElementById('tracking-modal-backdrop');
    if (backdrop) backdrop.classList.remove('active');
}

async function fetchAndRenderTracking(orderId) {
    try {
        const res = await API.getOrderDetails(orderId);
        const order = res.data;
        if (!order) return;

        document.getElementById('track-order-number').innerText = order.orderNumber;
        document.getElementById('track-order-slot').innerText = order.pickupSlot.slotName;
        document.getElementById('track-order-total').innerText = `₹${order.totalAmount.toFixed(2)}`;

        const steps = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COLLECTED'];
        const currentIdx = steps.indexOf(order.status);

        const nodes = document.querySelectorAll('.step-node');
        nodes.forEach((node, idx) => {
            node.classList.remove('active', 'completed');
            if (order.status !== 'CANCELLED') {
                if (idx < currentIdx) node.classList.add('completed');
                else if (idx === currentIdx) node.classList.add('active');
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
                alertBox.className = 'p-3 rounded bg-danger-subtle text-danger fw-bold';
                alertBox.innerHTML = `⚠️ Order Cancelled: ${escapeHtml(order.cancelReason || 'Cancelled')}`;
            } else if (order.status === 'READY') {
                alertBox.className = 'p-3 rounded bg-success-subtle text-success fw-bold';
                alertBox.innerHTML = `🎉 Food is Ready! Please collect from your canteen counter.`;
            } else if (order.status === 'COLLECTED') {
                alertBox.className = 'p-3 rounded bg-info-subtle text-info fw-bold';
                alertBox.innerHTML = `✅ Order Collected! Enjoy your meal.`;
            } else {
                alertBox.className = 'p-3 rounded bg-warning-subtle text-warning-emphasis fw-bold';
                alertBox.innerHTML = `⏳ Status: ${order.status}. Updating live in real-time...`;
            }
        }

        const itemsList = document.getElementById('track-order-items');
        if (itemsList && order.items) {
            itemsList.innerHTML = order.items.map(i => `
                <div class="d-flex justify-content-between py-1 border-bottom border-light">
                    <span>${escapeHtml(i.menuItem.name)} × ${i.quantity} (📍 ${escapeHtml(i.menuItem.counter.name)})</span>
                    <b>₹${i.itemTotal.toFixed(2)}</b>
                </div>
            `).join('');
        }
    } catch (err) {
        console.error('Error tracking order:', err);
    }
}

// My Orders History Modal
async function openMyOrdersModal() {
    if (!StudentApp.user) {
        showToast('Please sign in to view your orders', 'warning');
        return;
    }

    const backdrop = document.getElementById('my-orders-backdrop');
    if (backdrop) backdrop.classList.add('active');

    try {
        const res = await API.getMyOrders();
        const orders = res.data || [];
        const container = document.getElementById('my-orders-list');

        if (!orders.length) {
            container.innerHTML = `<p class="text-center text-muted py-4">No order history found.</p>`;
            return;
        }

        container.innerHTML = orders.map(o => `
            <div class="card p-3 mb-2 border">
                <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        <h5 class="mb-1 text-dark">${o.orderNumber}</h5>
                        <div class="small text-muted">Slot: ${escapeHtml(o.pickupSlot.slotName)}</div>
                        <div class="small text-muted">Total: <b>₹${o.totalAmount.toFixed(2)}</b> (${o.items.length} items)</div>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge ${getStatusBadgeClass(o.status)}">${o.status}</span>
                        <button class="btn btn-outline-primary btn-sm" onclick="closeMyOrdersModal(); openTrackingModal(${o.id})">Track</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (err) {
        showToast('Failed to load orders: ' + err.message, 'error');
    }
}

function closeMyOrdersModal() {
    const backdrop = document.getElementById('my-orders-backdrop');
    if (backdrop) backdrop.classList.remove('active');
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'PLACED': return 'bg-warning text-dark';
        case 'ACCEPTED': return 'bg-info text-dark';
        case 'PREPARING': return 'bg-primary';
        case 'READY': return 'bg-success';
        case 'COLLECTED': return 'bg-secondary';
        case 'CANCELLED': return 'bg-danger';
        default: return 'bg-secondary';
    }
}

function setupStudentUI() {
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

function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

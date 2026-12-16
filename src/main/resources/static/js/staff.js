/**
 * Canteen Staff Portal JavaScript - Queue, Stock & Availability, Counter Stats
 */

const StaffApp = {
    user: null,
    currentTab: 'queue',
    queue: [],
    menu: [],
    stats: null
};

document.addEventListener('DOMContentLoaded', () => {
    initStaffAuth();
    setupStaffUI();
});

function initStaffAuth() {
    const user = API.getUser();
    if (user && (user.role === 'STAFF' || user.role === 'ADMIN')) {
        StaffApp.user = user;
    } else {
        StaffApp.user = null;
    }
    renderStaffAuth();
}

function renderStaffAuth() {
    const authBox = document.getElementById('staff-auth-box');
    const portalContent = document.getElementById('staff-portal-content');
    const staffBadge = document.getElementById('staff-user-badge');

    if (StaffApp.user) {
        if (authBox) authBox.style.display = 'none';
        if (portalContent) portalContent.style.display = 'block';
        if (staffBadge) {
            staffBadge.innerHTML = `
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-warning text-dark px-3 py-2 fw-bold">🍳 ${escapeHtml(StaffApp.user.name)}</span>
                    <span class="badge bg-secondary px-2 py-2">📍 ${escapeHtml(StaffApp.user.counterName || 'All Counters')}</span>
                    <button class="btn btn-outline-danger btn-sm" onclick="staffLogout()">Logout</button>
                </div>
            `;
        }
        document.getElementById('staff-counter-heading').innerText = StaffApp.user.counterName ? `Assigned Counter: ${StaffApp.user.counterName}` : 'All Canteen Counters';
        switchStaffTab('queue');
    } else {
        if (authBox) authBox.style.display = 'block';
        if (portalContent) portalContent.style.display = 'none';
        if (staffBadge) staffBadge.innerHTML = '';
    }
}

async function handleStaffLogin(e) {
    if (e) e.preventDefault();
    const email = document.getElementById('staff-login-email').value;
    const password = document.getElementById('staff-login-password').value;

    if (!email || !password) {
        showToast('Please enter staff email and password', 'error');
        return;
    }

    try {
        const res = await API.login(email, password);
        if (res.data.role !== 'STAFF' && res.data.role !== 'ADMIN') {
            API.clearSession();
            showToast('Access Denied: This account is not authorized as Canteen Staff.', 'error');
            return;
        }
        StaffApp.user = res.data;
        renderStaffAuth();
        showToast(`Welcome, ${StaffApp.user.name}!`, 'success');
    } catch (err) {
        showToast(err.message || 'Staff login failed', 'error');
    }
}

function quickFillStaff(email, password) {
    document.getElementById('staff-login-email').value = email;
    document.getElementById('staff-login-password').value = password;
    handleStaffLogin();
}

function staffLogout() {
    API.clearSession();
    StaffApp.user = null;
    renderStaffAuth();
    showToast('Staff logged out', 'info');
}

function switchStaffTab(tab) {
    StaffApp.currentTab = tab;
    document.querySelectorAll('.staff-nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    document.getElementById('staff-section-queue').style.display = tab === 'queue' ? 'block' : 'none';
    document.getElementById('staff-section-stock').style.display = tab === 'stock' ? 'block' : 'none';
    document.getElementById('staff-section-stats').style.display = tab === 'stats' ? 'block' : 'none';

    if (tab === 'queue') loadStaffQueue();
    if (tab === 'stock') loadStaffStock();
    if (tab === 'stats') loadStaffStats();
}

// 1. Live Order Queue (PB-10, PB-11) - Newest / Latest Orders Shown on TOP
async function loadStaffQueue(isSilent = false) {
    try {
        const res = await API.getStaffQueue();
        StaffApp.queue = res.data || [];
        
        // Ensure latest incoming orders always appear at the top
        StaffApp.queue.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const container = document.getElementById('staff-queue-cards');
        if (!container) return;

        if (!StaffApp.queue.length) {
            container.innerHTML = `
                <div class="text-center py-5 bg-white rounded border border-dashed">
                    <p class="text-muted fs-5 mb-0">No active orders in this counter's queue.</p>
                    <small class="text-muted">New incoming orders from students will appear here automatically.</small>
                </div>
            `;
            return;
        }

        container.innerHTML = StaffApp.queue.map((order, index) => {
            const nextAction = getNextStaffAction(order);
            const isNewest = index === 0;
            const timeStr = new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

            return `
                <div class="card shadow-sm border mb-3 ${isNewest ? 'border-primary border-2' : ''}">
                    <div class="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2 py-3">
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                            ${isNewest ? '<span class="badge bg-danger text-white px-2 py-1 fw-bold">🔥 LATEST ORDER</span>' : ''}
                            <span class="fs-5 fw-bold text-dark">${order.orderNumber}</span>
                            <span class="text-muted small ms-1">👤 Student: <b>${escapeHtml(order.student.name)}</b></span>
                            <span class="text-secondary small ms-2">🕒 Received: <b>${timeStr}</b></span>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            <span class="badge bg-warning-subtle text-warning-emphasis border border-warning px-3 py-2 fw-bold">
                                ⏰ Pickup Slot: ${escapeHtml(order.pickupSlot.slotName)}
                            </span>
                            <span class="badge ${getStatusBadge(order.status)} px-3 py-2">${order.status}</span>
                        </div>
                    </div>

                    <div class="card-body">
                        <h6 class="text-muted small text-uppercase fw-bold mb-2">Items to Prepare:</h6>
                        <div class="list-group list-group-flush border-top border-bottom mb-3">
                            ${order.items.map(item => `
                                <div class="list-group-item d-flex justify-content-between align-items-center px-0 py-2">
                                    <span>
                                        <b class="text-primary">${item.quantity}x</b> ${escapeHtml(item.menuItem.name)}
                                        <small class="text-muted ms-2">(📍 ${escapeHtml(item.menuItem.counter.name)})</small>
                                    </span>
                                    <span class="fw-semibold">₹${item.itemTotal.toFixed(2)}</span>
                                </div>
                            `).join('')}
                        </div>

                        <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <span class="fs-6 fw-bold text-secondary">Total: ₹${order.totalAmount.toFixed(2)}</span>
                            <div class="d-flex gap-2">
                                ${nextAction ? `
                                    <button class="btn btn-primary fw-bold" onclick="advanceOrderStatus(${order.id}, '${nextAction.status}')">
                                        ${nextAction.label}
                                    </button>
                                ` : ''}
                                ${order.status !== 'COLLECTED' && order.status !== 'CANCELLED' ? `
                                    <button class="btn btn-outline-danger btn-sm" onclick="promptCancelOrder(${order.id})">
                                        Cancel Order
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        if (!isSilent) showToast('Failed to load queue: ' + err.message, 'error');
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

async function advanceOrderStatus(orderId, status) {
    try {
        await API.updateOrderStatus(orderId, status);
        showToast(`Order updated to ${status}`, 'success');
        loadStaffQueue();
    } catch (err) {
        showToast('Error updating status: ' + err.message, 'error');
    }
}

async function promptCancelOrder(orderId) {
    const reason = prompt('Enter reason for cancellation (notified to student):', 'Kitchen shortage / Item unavailable');
    if (!reason) return;

    try {
        await API.updateOrderStatus(orderId, 'CANCELLED', reason);
        showToast('Order cancelled and reserved stock restored', 'info');
        loadStaffQueue();
    } catch (err) {
        showToast('Error cancelling order: ' + err.message, 'error');
    }
}

// 2. Stock & Item Availability Management (PB-12, PB-13)
async function loadStaffStock() {
    try {
        const res = await API.getStaffMenu();
        StaffApp.menu = res.data || [];
        const tbody = document.getElementById('staff-stock-table-body');

        tbody.innerHTML = StaffApp.menu.map(item => `
            <tr>
                <td>
                    <strong class="text-dark">${escapeHtml(item.name)}</strong>
                    <div class="small text-muted">${escapeHtml(item.category.name)}</div>
                </td>
                <td class="fw-semibold">₹${item.price.toFixed(2)}</td>
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <input type="number" id="stock-input-${item.id}" value="${item.stockQuantity}" min="0" class="form-control form-control-sm" style="width: 80px;">
                        <button class="btn btn-secondary btn-sm" onclick="saveStockQty(${item.id})">Update Stock</button>
                    </div>
                </td>
                <td>
                    <button class="btn btn-sm ${item.available ? 'btn-success' : 'btn-danger'}" onclick="toggleAvailability(${item.id}, ${!item.available})">
                        ${item.available ? '✓ Available' : '✕ Sold Out'}
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load menu stock: ' + err.message, 'error');
    }
}

async function saveStockQty(itemId) {
    const input = document.getElementById(`stock-input-${itemId}`);
    const qty = parseInt(input.value);
    if (isNaN(qty) || qty < 0) {
        showToast('Please enter a valid stock number', 'error');
        return;
    }

    try {
        await API.updateStock(itemId, qty, qty > 0);
        showToast('Stock quantity updated', 'success');
        loadStaffStock();
    } catch (err) {
        showToast('Failed to update stock: ' + err.message, 'error');
    }
}

async function toggleAvailability(itemId, newAvailable) {
    try {
        await API.updateStock(itemId, null, newAvailable);
        showToast(`Item set to ${newAvailable ? 'Available' : 'Sold Out'}`, 'success');
        loadStaffStock();
    } catch (err) {
        showToast('Failed to toggle availability: ' + err.message, 'error');
    }
}

// 3. Counter Statistics (PB-14 / UC-09)
async function loadStaffStats() {
    try {
        const res = await API.getStaffStatistics();
        const s = res.data;
        StaffApp.stats = s;

        // Populate summary metric cards
        if (document.getElementById('stat-counter-name')) {
            document.getElementById('stat-counter-name').innerText = s.counterName || '-';
        }
        if (document.getElementById('stat-total-orders')) {
            document.getElementById('stat-total-orders').innerText = s.totalOrders || 0;
        }
        if (document.getElementById('stat-active-orders')) {
            document.getElementById('stat-active-orders').innerText = s.activeOrders || 0;
        }
        if (document.getElementById('stat-completed-orders')) {
            document.getElementById('stat-completed-orders').innerText = s.completedOrders || 0;
        }
        if (document.getElementById('stat-today-revenue')) {
            document.getElementById('stat-today-revenue').innerText = `₹${(s.todayRevenue || 0).toFixed(2)}`;
        }
        if (document.getElementById('stat-total-revenue')) {
            document.getElementById('stat-total-revenue').innerText = `₹${(s.totalRevenue || 0).toFixed(2)}`;
        }
        if (document.getElementById('stat-total-units-sold')) {
            document.getElementById('stat-total-units-sold').innerText = s.totalUnitsSold || 0;
        }
        if (document.getElementById('stat-unique-dishes-badge')) {
            document.getElementById('stat-unique-dishes-badge').innerText = `${s.uniqueDishesSold || 0} Unique Dishes Sold`;
        }

        // Render Top 5 Overview
        const topContainer = document.getElementById('stat-top-selling-items');
        if (topContainer) {
            const topItems = s.topSellingItems || [];
            if (topItems.length === 0) {
                topContainer.innerHTML = `<p class="text-muted small mb-0">No menu items sold at this counter yet.</p>`;
            } else {
                topContainer.innerHTML = `
                    <div class="row g-2">
                        ${topItems.map((item, idx) => `
                            <div class="col-md-6 col-lg-4">
                                <div class="p-2 border rounded bg-light d-flex justify-content-between align-items-center">
                                    <div>
                                        <div class="fw-bold text-dark">${idx + 1}. ${escapeHtml(item.itemName)}</div>
                                        <small class="text-muted">Revenue: <b class="text-success">₹${(item.revenue || 0).toFixed(2)}</b></small>
                                    </div>
                                    <span class="badge bg-primary px-3 py-2 fs-6">${item.quantity} Sold</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            }
        }

        // Render Detailed Sold Menu Table
        renderSoldMenuTable();

    } catch (err) {
        showToast('Failed to load statistics: ' + err.message, 'error');
    }
}

function filterSoldMenuTable() {
    renderSoldMenuTable();
}

function renderSoldMenuTable() {
    const tbody = document.getElementById('stat-sold-menu-tbody');
    const tfoot = document.getElementById('stat-sold-menu-tfoot');
    if (!tbody || !StaffApp.stats || !StaffApp.stats.soldMenuItems) return;

    const searchTerm = (document.getElementById('stat-menu-search')?.value || '').trim().toLowerCase();
    const filterMode = document.getElementById('stat-menu-filter')?.value || 'sold-only';
    const sortMode = document.getElementById('stat-menu-sort')?.value || 'sold-desc';

    let items = [...StaffApp.stats.soldMenuItems];

    // 1. Filter by mode
    if (filterMode === 'sold-only') {
        items = items.filter(i => (i.totalSold || 0) > 0);
    } else if (filterMode === 'today-only') {
        items = items.filter(i => (i.todaySold || 0) > 0);
    }

    // 2. Filter by search
    if (searchTerm) {
        items = items.filter(i =>
            (i.name && i.name.toLowerCase().includes(searchTerm)) ||
            (i.categoryName && i.categoryName.toLowerCase().includes(searchTerm))
        );
    }

    // 3. Sort
    items.sort((a, b) => {
        if (sortMode === 'sold-desc') {
            return (b.totalSold || 0) - (a.totalSold || 0);
        } else if (sortMode === 'rev-desc') {
            return (b.totalRevenue || 0) - (a.totalRevenue || 0);
        } else if (sortMode === 'name-asc') {
            return (a.name || '').localeCompare(b.name || '');
        } else if (sortMode === 'price-desc') {
            return (b.price || 0) - (a.price || 0);
        }
        return 0;
    });

    if (items.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-4 text-muted">
                    <div class="fs-4 mb-1">🔍</div>
                    <p class="mb-0 fw-semibold">No menu items match the selected filter or search.</p>
                    <small>Try selecting "All Counter Items" or clear your search term.</small>
                </td>
            </tr>
        `;
        if (tfoot) tfoot.innerHTML = '';
        return;
    }

    let sumUnits = 0;
    let sumTodayUnits = 0;
    let sumRevenue = 0;

    tbody.innerHTML = items.map((item, idx) => {
        sumUnits += (item.totalSold || 0);
        sumTodayUnits += (item.todaySold || 0);
        sumRevenue += (item.totalRevenue || 0);

        const imgUrl = item.imageUrl || 'images/menu/masala_dosa.jpg';

        let stockBadge = '';
        if (!item.available || (item.stockQuantity || 0) <= 0) {
            stockBadge = `<span class="badge bg-danger">Sold Out</span>`;
        } else if ((item.stockQuantity || 0) <= 10) {
            stockBadge = `<span class="badge bg-warning text-dark">Low (${item.stockQuantity})</span>`;
        } else {
            stockBadge = `<span class="badge bg-light text-dark border">${item.stockQuantity}</span>`;
        }

        return `
            <tr>
                <td class="ps-3 text-muted fw-bold">${idx + 1}</td>
                <td>
                    <div class="d-flex align-items-center gap-3">
                        <img src="${imgUrl}" alt="${escapeHtml(item.name)}" 
                             style="width: 44px; height: 44px; object-fit: cover; border-radius: 8px; border: 1px solid #dee2e6;"
                             onerror="this.src='images/menu/masala_dosa.jpg'">
                        <div>
                            <div class="fw-bold text-dark">${escapeHtml(item.name)}</div>
                            <small class="text-muted">Item ID: #${item.itemId}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="badge bg-light text-dark border">${escapeHtml(item.categoryName || 'General')}</span>
                </td>
                <td class="fw-bold text-dark">₹${(item.price || 0).toFixed(2)}</td>
                <td class="text-center">
                    <span class="badge bg-primary px-3 py-1 fs-6">${item.totalSold || 0}</span>
                </td>
                <td class="text-center">
                    ${(item.todaySold || 0) > 0 
                        ? `<span class="badge bg-success px-2 py-1">${item.todaySold}</span>` 
                        : `<span class="text-muted small">0</span>`}
                </td>
                <td class="text-end fw-bold text-success fs-6 pe-3">
                    ₹${(item.totalRevenue || 0).toFixed(2)}
                </td>
                <td class="text-center">
                    ${stockBadge}
                </td>
            </tr>
        `;
    }).join('');

    if (tfoot) {
        tfoot.innerHTML = `
            <tr>
                <td colspan="4" class="ps-3 text-uppercase">Total (${items.length} items)</td>
                <td class="text-center text-primary fs-6">${sumUnits}</td>
                <td class="text-center text-success fs-6">${sumTodayUnits}</td>
                <td class="text-end text-success fs-6 pe-3">₹${sumRevenue.toFixed(2)}</td>
                <td></td>
            </tr>
        `;
    }
}

function getStatusBadge(status) {
    switch (status) {
        case 'PLACED': return 'bg-warning text-dark';
        case 'ACCEPTED': return 'bg-info text-dark';
        case 'PREPARING': return 'bg-primary text-white';
        case 'READY': return 'bg-success text-white';
        case 'COLLECTED': return 'bg-secondary text-white';
        case 'CANCELLED': return 'bg-danger text-white';
        default: return 'bg-secondary';
    }
}

function setupStaffUI() {
    // Auto-poll live queue every 4 seconds so latest incoming orders immediately appear at top
    setInterval(() => {
        if (StaffApp.user && StaffApp.currentTab === 'queue') {
            loadStaffQueue(true);
        }
    }, 4000);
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

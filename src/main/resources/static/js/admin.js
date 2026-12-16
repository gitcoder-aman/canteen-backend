/**
 * Admin Console JavaScript - Slots, Menu, Counters/Categories, Sales Reports & Analytics
 */

const AdminApp = {
    user: null,
    currentTab: 'slots',
    slots: [],
    menu: [],
    categories: [],
    counters: [],
    reports: null,
    editingSlotId: null,
    editingMenuId: null,
    editingCounterId: null,
    editingCategoryId: null
};

document.addEventListener('DOMContentLoaded', () => {
    initAdminAuth();
});

function initAdminAuth() {
    const user = API.getUser();
    if (user && user.role === 'ADMIN') {
        AdminApp.user = user;
    } else {
        AdminApp.user = null;
    }
    renderAdminAuth();
}

function renderAdminAuth() {
    const authBox = document.getElementById('admin-auth-box');
    const portalContent = document.getElementById('admin-portal-content');
    const badge = document.getElementById('admin-user-badge');

    if (AdminApp.user) {
        if (authBox) authBox.style.display = 'none';
        if (portalContent) portalContent.style.display = 'block';
        if (badge) {
            badge.innerHTML = `
                <div class="d-flex align-items-center gap-2">
                    <span class="badge bg-danger px-3 py-2 fw-bold">🛡️ Administrator: ${escapeHtml(AdminApp.user.name)}</span>
                    <button class="btn btn-outline-danger btn-sm" onclick="adminLogout()">Sign Out</button>
                </div>
            `;
        }
        loadCountersAndCategories();
        switchAdminTab('slots');
    } else {
        if (authBox) authBox.style.display = 'block';
        if (portalContent) portalContent.style.display = 'none';
        if (badge) badge.innerHTML = '';
    }
}

async function handleAdminLogin(e) {
    if (e) e.preventDefault();
    const email = document.getElementById('admin-login-email').value;
    const password = document.getElementById('admin-login-password').value;

    if (!email || !password) {
        showToast('Please enter administrator email and password', 'error');
        return;
    }

    try {
        const res = await API.login(email, password);
        if (res.data.role !== 'ADMIN') {
            API.clearSession();
            showToast('Access Denied: This account does not possess Administrator privileges.', 'error');
            return;
        }
        AdminApp.user = res.data;
        renderAdminAuth();
        showToast(`Welcome, Administrator ${AdminApp.user.name}!`, 'success');
    } catch (err) {
        showToast(err.message || 'Admin login failed', 'error');
    }
}

function quickFillAdmin(email, password) {
    document.getElementById('admin-login-email').value = email;
    document.getElementById('admin-login-password').value = password;
    handleAdminLogin();
}

function adminLogout() {
    API.clearSession();
    AdminApp.user = null;
    renderAdminAuth();
    showToast('Administrator logged out', 'info');
}

function switchAdminTab(tab) {
    AdminApp.currentTab = tab;
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    document.getElementById('admin-section-slots').style.display = tab === 'slots' ? 'block' : 'none';
    document.getElementById('admin-section-menu').style.display = tab === 'menu' ? 'block' : 'none';
    document.getElementById('admin-section-counters').style.display = tab === 'counters' ? 'block' : 'none';
    document.getElementById('admin-section-reports').style.display = tab === 'reports' ? 'block' : 'none';

    if (tab === 'slots') loadAdminSlots();
    if (tab === 'menu') loadAdminMenu();
    if (tab === 'counters') loadAdminCountersAndCategoriesTables();
    if (tab === 'reports') {
        const counterSel = document.getElementById('report-filter-counter');
        if (counterSel && counterSel.options.length <= 1) {
            loadCountersAndCategories();
        }
        loadAdminReports();
    }
}

// ----------------------------------------------------
// 1. PICKUP SLOT MANAGEMENT (PB-06, PB-17)
// ----------------------------------------------------
async function loadAdminSlots() {
    try {
        const res = await API.getAdminSlots();
        AdminApp.slots = res.data || [];
        const tbody = document.getElementById('admin-slots-table-body');

        if (!AdminApp.slots.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">No pickup slots found. Click "+ Add New Slot" to create one.</td></tr>`;
            return;
        }

        tbody.innerHTML = AdminApp.slots.map(s => `
            <tr>
                <td class="fw-bold">${escapeHtml(s.slotName)}</td>
                <td>
                    <span class="badge bg-light text-dark border">
                        ${s.startTime.substring(0, 5)} - ${s.endTime.substring(0, 5)}
                    </span>
                </td>
                <td>
                    <span class="badge ${s.currentBookings >= s.maxCapacity ? 'bg-danger' : 'bg-primary'}">
                        ${s.currentBookings} / ${s.maxCapacity} Booked
                    </span>
                </td>
                <td>
                    <span class="badge ${s.active ? 'bg-success' : 'bg-secondary'}">
                        ${s.active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="openEditSlotModal(${s.id})">Edit</button>
                        <button class="btn btn-outline-${s.active ? 'danger' : 'success'}" onclick="toggleSlotActive(${s.id})">
                            ${s.active ? 'Deactivate' : 'Activate'}
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load slots: ' + err.message, 'error');
    }
}

function openAddSlotModal() {
    AdminApp.editingSlotId = null;
    document.getElementById('slot-modal-title').innerText = 'Add New Pickup Slot';
    document.getElementById('slot-name').value = '';
    document.getElementById('slot-start-time').value = '12:00';
    document.getElementById('slot-end-time').value = '12:30';
    document.getElementById('slot-capacity').value = '20';
    document.getElementById('slot-active').checked = true;
    new bootstrap.Modal(document.getElementById('slotModal')).show();
}

function openEditSlotModal(slotId) {
    const s = AdminApp.slots.find(x => x.id === slotId);
    if (!s) return;
    AdminApp.editingSlotId = slotId;
    document.getElementById('slot-modal-title').innerText = `Edit Pickup Slot (${s.slotName})`;
    document.getElementById('slot-name').value = s.slotName;
    document.getElementById('slot-start-time').value = s.startTime.substring(0, 5);
    document.getElementById('slot-end-time').value = s.endTime.substring(0, 5);
    document.getElementById('slot-capacity').value = s.maxCapacity;
    document.getElementById('slot-active').checked = s.active;
    new bootstrap.Modal(document.getElementById('slotModal')).show();
}

async function handleSaveSlot(e) {
    if (e) e.preventDefault();
    const data = {
        slotName: document.getElementById('slot-name').value.trim(),
        startTime: document.getElementById('slot-start-time').value + ':00',
        endTime: document.getElementById('slot-end-time').value + ':00',
        maxCapacity: parseInt(document.getElementById('slot-capacity').value),
        active: document.getElementById('slot-active').checked
    };

    if (!data.slotName || !data.startTime || !data.endTime || isNaN(data.maxCapacity) || data.maxCapacity <= 0) {
        showToast('Please provide valid slot details and capacity', 'error');
        return;
    }

    try {
        if (AdminApp.editingSlotId) {
            await API.updateSlot(AdminApp.editingSlotId, data);
            showToast('Pickup slot updated successfully', 'success');
        } else {
            await API.createSlot(data);
            showToast('New pickup slot created successfully', 'success');
        }
        bootstrap.Modal.getInstance(document.getElementById('slotModal')).hide();
        loadAdminSlots();
    } catch (err) {
        showToast(err.message || 'Failed to save slot', 'error');
    }
}

async function toggleSlotActive(slotId) {
    try {
        await API.toggleSlot(slotId);
        showToast('Pickup slot status toggled', 'success');
        loadAdminSlots();
    } catch (err) {
        showToast(err.message || 'Failed to toggle slot status', 'error');
    }
}

// ----------------------------------------------------
// 2. MENU ITEM MANAGEMENT (PB-16)
// ----------------------------------------------------
async function loadAdminMenu() {
    try {
        const res = await API.getAdminMenu();
        AdminApp.menu = res.data || [];
        const tbody = document.getElementById('admin-menu-table-body');

        if (!AdminApp.menu.length) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-muted">No menu items found.</td></tr>`;
            return;
        }

        tbody.innerHTML = AdminApp.menu.map(item => `
            <tr class="${!item.active ? 'table-light opacity-75' : ''}">
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <img src="${item.imageUrl || 'images/menu/masala_dosa.jpg'}" alt="${escapeHtml(item.name)}" 
                             style="width: 40px; height: 40px; object-fit: cover; border-radius: 6px; border: 1px solid #dee2e6;"
                             onerror="this.src='images/menu/masala_dosa.jpg'">
                        <div>
                            <strong class="text-dark">${escapeHtml(item.name)}</strong>
                            <div class="small text-muted text-truncate" style="max-width: 220px;">${escapeHtml(item.description || '')}</div>
                        </div>
                    </div>
                </td>
                <td><span class="badge bg-secondary">${escapeHtml(item.counter.name)}</span></td>
                <td><span class="badge bg-light text-dark border">${escapeHtml(item.category.name)}</span></td>
                <td class="fw-semibold">₹${item.price.toFixed(2)}</td>
                <td>
                    <span class="badge ${item.stockQuantity <= 5 ? 'bg-warning text-dark' : 'bg-info text-dark'}">
                        ${item.stockQuantity} in stock
                    </span>
                </td>
                <td>
                    <span class="badge ${item.active ? 'bg-success' : 'bg-secondary'}">
                        ${item.active ? 'Active' : 'Deactivated'}
                    </span>
                    ${item.active ? `
                        <span class="badge ${item.available ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle'} ms-1">
                            ${item.available ? 'Available' : 'Sold Out'}
                        </span>
                    ` : ''}
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="openEditMenuItemModal(${item.id})">Edit</button>
                        <button class="btn btn-outline-${item.active ? 'danger' : 'success'} fw-bold" onclick="toggleMenuItemActive(${item.id})">
                            ${item.active ? 'Deactivate' : 'Activate'}
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load menu: ' + err.message, 'error');
    }
}

async function loadCountersAndCategories() {
    try {
        const [countersRes, categoriesRes] = await Promise.all([
            API.getAdminCounters(),
            API.getAdminCategories()
        ]);
        AdminApp.counters = countersRes.data || [];
        AdminApp.categories = categoriesRes.data || [];

        // Populate dropdowns in menu item modal
        const counterSelect = document.getElementById('menu-item-counter');
        const categorySelect = document.getElementById('menu-item-category');
        const reportCounterSelect = document.getElementById('report-filter-counter');
        const reportCategorySelect = document.getElementById('report-filter-category');

        if (counterSelect) {
            counterSelect.innerHTML = AdminApp.counters.map(c => `
                <option value="${c.id}">${escapeHtml(c.name)}</option>
            `).join('');
        }
        if (categorySelect) {
            categorySelect.innerHTML = AdminApp.categories.map(c => `
                <option value="${c.id}">${escapeHtml(c.name)}</option>
            `).join('');
        }
        if (reportCounterSelect) {
            reportCounterSelect.innerHTML = `<option value="">All Canteen Counters</option>` +
                AdminApp.counters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
        }
        if (reportCategorySelect) {
            reportCategorySelect.innerHTML = `<option value="">All Categories</option>` +
                AdminApp.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
        }
    } catch (err) {
        console.error('Failed to preload counters and categories:', err);
    }
}

function openAddMenuItemModal() {
    AdminApp.editingMenuId = null;
    document.getElementById('menu-item-modal-title').innerText = 'Add New Menu Item';
    document.getElementById('menu-item-name').value = '';
    document.getElementById('menu-item-desc').value = '';
    document.getElementById('menu-item-price').value = '';
    document.getElementById('menu-item-stock').value = '50';
    document.getElementById('menu-item-image').value = '';
    document.getElementById('menu-item-active').checked = true;
    document.getElementById('menu-item-available').checked = true;
    new bootstrap.Modal(document.getElementById('menuItemModal')).show();
}

function openEditMenuItemModal(id) {
    const item = AdminApp.menu.find(x => x.id === id);
    if (!item) return;
    AdminApp.editingMenuId = id;
    document.getElementById('menu-item-modal-title').innerText = `Edit Menu Item (${item.name})`;
    document.getElementById('menu-item-name').value = item.name;
    document.getElementById('menu-item-desc').value = item.description || '';
    document.getElementById('menu-item-price').value = item.price;
    document.getElementById('menu-item-stock').value = item.stockQuantity;
    document.getElementById('menu-item-image').value = item.imageUrl || '';
    document.getElementById('menu-item-counter').value = item.counter.id;
    document.getElementById('menu-item-category').value = item.category.id;
    document.getElementById('menu-item-active').checked = (item.active !== false);
    document.getElementById('menu-item-available').checked = item.available;
    new bootstrap.Modal(document.getElementById('menuItemModal')).show();
}

async function handleSaveMenuItem(e) {
    if (e) e.preventDefault();
    const data = {
        name: document.getElementById('menu-item-name').value.trim(),
        description: document.getElementById('menu-item-desc').value.trim(),
        price: parseFloat(document.getElementById('menu-item-price').value),
        counterId: parseInt(document.getElementById('menu-item-counter').value),
        categoryId: parseInt(document.getElementById('menu-item-category').value),
        stockQuantity: parseInt(document.getElementById('menu-item-stock').value),
        imageUrl: document.getElementById('menu-item-image').value.trim(),
        active: document.getElementById('menu-item-active').checked,
        available: document.getElementById('menu-item-available').checked
    };

    if (!data.name || isNaN(data.price) || data.price <= 0 || isNaN(data.counterId) || isNaN(data.categoryId)) {
        showToast('Please fill all required menu item fields with valid values', 'error');
        return;
    }

    try {
        if (AdminApp.editingMenuId) {
            await API.updateMenuItem(AdminApp.editingMenuId, data);
            showToast('Menu item updated successfully', 'success');
        } else {
            await API.createMenuItem(data);
            showToast('New menu item created successfully', 'success');
        }
        bootstrap.Modal.getInstance(document.getElementById('menuItemModal')).hide();
        loadAdminMenu();
    } catch (err) {
        showToast(err.message || 'Failed to save menu item', 'error');
    }
}

async function toggleMenuItemActive(id) {
    const item = AdminApp.menu.find(x => x.id === id);
    const actionName = item && item.active ? 'deactivate' : 'activate';

    try {
        const res = await API.toggleMenuItem(id);
        showToast(res.message || `Menu item ${actionName}d successfully`, 'success');
        await loadAdminMenu();
    } catch (err) {
        showToast(err.message || `Failed to ${actionName} menu item`, 'error');
    }
}

async function deleteMenuItem(id, name) {
    if (!confirm(`Are you sure you want to deactivate or remove "${name}"? If past orders reference this item, it will be safely deactivated.`)) {
        return;
    }

    try {
        await API.deleteMenuItem(id);
        showToast('Menu item deactivated / removed successfully', 'success');
        loadAdminMenu();
    } catch (err) {
        showToast(err.message || 'Failed to delete menu item', 'error');
    }
}

// ----------------------------------------------------
// 3. COUNTERS & CATEGORIES (PB-15)
// ----------------------------------------------------
async function loadAdminCountersAndCategoriesTables() {
    try {
        const [countersRes, categoriesRes] = await Promise.all([
            API.getAdminCounters(),
            API.getAdminCategories()
        ]);
        AdminApp.counters = countersRes.data || [];
        AdminApp.categories = categoriesRes.data || [];

        // Counters Table
        const counterTbody = document.getElementById('admin-counters-table-body');
        counterTbody.innerHTML = AdminApp.counters.map(c => `
            <tr>
                <td class="fw-bold">${escapeHtml(c.name)}</td>
                <td class="small text-muted">${escapeHtml(c.description || '-')}</td>
                <td>
                    <span class="badge ${c.active ? 'bg-success' : 'bg-secondary'}">
                        ${c.active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-outline-${c.active ? 'danger' : 'success'} btn-sm" onclick="toggleCounterActive(${c.id})">
                        ${c.active ? 'Deactivate' : 'Activate'}
                    </button>
                </td>
            </tr>
        `).join('');

        // Categories Table
        const catTbody = document.getElementById('admin-categories-table-body');
        catTbody.innerHTML = AdminApp.categories.map(cat => `
            <tr>
                <td class="fw-bold">${escapeHtml(cat.name)}</td>
                <td class="small text-muted">${escapeHtml(cat.description || '-')}</td>
                <td>
                    <span class="badge ${cat.active ? 'bg-success' : 'bg-secondary'}">
                        ${cat.active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-outline-${cat.active ? 'danger' : 'success'} btn-sm" onclick="toggleCategoryActive(${cat.id})">
                        ${cat.active ? 'Deactivate' : 'Activate'}
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        showToast('Failed to load counters/categories: ' + err.message, 'error');
    }
}

function openAddCounterModal() {
    document.getElementById('counter-name').value = '';
    document.getElementById('counter-desc').value = '';
    new bootstrap.Modal(document.getElementById('counterModal')).show();
}

async function handleSaveCounter(e) {
    if (e) e.preventDefault();
    const name = document.getElementById('counter-name').value.trim();
    const desc = document.getElementById('counter-desc').value.trim();

    if (!name) {
        showToast('Counter name is required', 'error');
        return;
    }

    try {
        await API.createCounter(name, desc);
        showToast('New counter created successfully', 'success');
        bootstrap.Modal.getInstance(document.getElementById('counterModal')).hide();
        loadAdminCountersAndCategoriesTables();
        loadCountersAndCategories();
    } catch (err) {
        showToast(err.message || 'Failed to create counter', 'error');
    }
}

async function toggleCounterActive(id) {
    try {
        await API.toggleCounter(id);
        showToast('Counter active status changed', 'success');
        loadAdminCountersAndCategoriesTables();
    } catch (err) {
        showToast(err.message || 'Failed to toggle counter', 'error');
    }
}

function openAddCategoryModal() {
    document.getElementById('category-name').value = '';
    document.getElementById('category-desc').value = '';
    new bootstrap.Modal(document.getElementById('categoryModal')).show();
}

async function handleSaveCategory(e) {
    if (e) e.preventDefault();
    const name = document.getElementById('category-name').value.trim();
    const desc = document.getElementById('category-desc').value.trim();

    if (!name) {
        showToast('Category name is required', 'error');
        return;
    }

    try {
        await API.createCategory(name, desc);
        showToast('New category created successfully', 'success');
        bootstrap.Modal.getInstance(document.getElementById('categoryModal')).hide();
        loadAdminCountersAndCategoriesTables();
        loadCountersAndCategories();
    } catch (err) {
        showToast(err.message || 'Failed to create category', 'error');
    }
}

async function toggleCategoryActive(id) {
    try {
        await API.toggleCategory(id);
        showToast('Category active status changed', 'success');
        loadAdminCountersAndCategoriesTables();
    } catch (err) {
        showToast(err.message || 'Failed to toggle category', 'error');
    }
}

// ----------------------------------------------------
// 4. SALES REPORTS & ANALYTICS (PB-18 / UC-11)
// ----------------------------------------------------
async function loadAdminReports() {
    const startDate = document.getElementById('report-filter-start')?.value || '';
    const endDate = document.getElementById('report-filter-end')?.value || '';
    const counterId = document.getElementById('report-filter-counter')?.value || '';
    const categoryId = document.getElementById('report-filter-category')?.value || '';

    try {
        const res = await API.getAdminReports(startDate, endDate, counterId, categoryId);
        AdminApp.reports = res.data;
        renderReportsView(AdminApp.reports);
    } catch (err) {
        showToast('Failed to load sales report: ' + err.message, 'error');
    }
}

function resetReportFilters() {
    document.getElementById('report-filter-start').value = '';
    document.getElementById('report-filter-end').value = '';
    document.getElementById('report-filter-counter').value = '';
    document.getElementById('report-filter-category').value = '';
    loadAdminReports();
}

function renderReportsView(r) {
    if (!r) return;

    // Auto-populate filter dates if not set yet
    const startInput = document.getElementById('report-filter-start');
    const endInput = document.getElementById('report-filter-end');
    if (startInput && !startInput.value && r.startDate) startInput.value = r.startDate;
    if (endInput && !endInput.value && r.endDate) endInput.value = r.endDate;

    const totalRevenue = Number(r.totalRevenue || 0);
    const totalOrders = Number(r.totalOrders || 0);
    const avgOrderVal = r.averageOrderValue != null 
        ? Number(r.averageOrderValue) 
        : (totalOrders > 0 ? (totalRevenue / totalOrders) : 0);

    const totalRevEl = document.getElementById('report-total-revenue');
    if (totalRevEl) totalRevEl.innerText = `₹${totalRevenue.toFixed(2)}`;

    const totalOrdEl = document.getElementById('report-total-orders');
    if (totalOrdEl) totalOrdEl.innerText = totalOrders;

    const avgValEl = document.getElementById('report-avg-order-value');
    if (avgValEl) avgValEl.innerText = `₹${avgOrderVal.toFixed(2)}`;

    // Counter Breakdown
    const counterBreakdownTbody = document.getElementById('report-counter-breakdown-tbody');
    if (counterBreakdownTbody) {
        const counterMap = r.revenueByCounter || r.counterRevenue || {};
        const entries = Object.entries(counterMap);
        counterBreakdownTbody.innerHTML = entries.map(([counter, amount]) => `
            <tr>
                <td class="fw-semibold">${escapeHtml(counter)}</td>
                <td class="text-end fw-bold text-success">₹${Number(amount || 0).toFixed(2)}</td>
            </tr>
        `).join('') || `<tr><td colspan="2" class="text-muted text-center py-3">No counter revenue recorded.</td></tr>`;
    }

    // Category Breakdown
    const catBreakdownTbody = document.getElementById('report-category-breakdown-tbody');
    if (catBreakdownTbody) {
        const categoryMap = r.revenueByCategory || r.categoryRevenue || {};
        const entries = Object.entries(categoryMap);
        catBreakdownTbody.innerHTML = entries.map(([cat, amount]) => `
            <tr>
                <td class="fw-semibold">${escapeHtml(cat)}</td>
                <td class="text-end fw-bold text-primary">₹${Number(amount || 0).toFixed(2)}</td>
            </tr>
        `).join('') || `<tr><td colspan="2" class="text-muted text-center py-3">No category revenue recorded.</td></tr>`;
    }

    // Top Selling Items
    const topItemsContainer = document.getElementById('report-top-items-container');
    if (topItemsContainer) {
        const items = r.topSellingItems || r.topItems || [];
        topItemsContainer.innerHTML = items.map(i => {
            const qty = i.quantity != null ? i.quantity : (i.quantitySold || 0);
            const rev = i.revenue != null ? `₹${Number(i.revenue).toFixed(2)}` : '';
            return `
            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                <div>
                    <span class="fw-bold text-dark">${escapeHtml(i.itemName)}</span>
                    <small class="text-muted d-block">${escapeHtml(i.counterName || '')}</small>
                </div>
                <div class="text-end">
                    <span class="badge bg-primary px-3 py-1">${qty} Sold</span>
                    ${rev ? `<div class="small fw-semibold text-success">${rev}</div>` : ''}
                </div>
            </div>`;
        }).join('') || `<p class="text-muted small py-2 mb-0">No items sold yet.</p>`;
    }

    // Orders Details Table
    const ordersTbody = document.getElementById('report-orders-table-body');
    if (ordersTbody) {
        const orders = r.orders || [];
        ordersTbody.innerHTML = orders.map(o => {
            const studentName = o.studentName || o.student?.name || 'Unknown Student';
            const slotName = o.pickupSlotName || o.pickupSlot?.slotName || 'Standard Pickup';
            const total = Number(o.totalAmount || 0).toFixed(2);
            const payStatus = o.paymentStatus || (o.status === 'CANCELLED' ? 'REFUNDED' : 'PAID');
            const dateStr = o.createdAt ? new Date(o.createdAt).toLocaleString() : 'N/A';
            const payBadgeClass = payStatus === 'PAID' ? 'bg-success' : payStatus === 'REFUNDED' ? 'bg-secondary' : 'bg-warning text-dark';

            return `
            <tr>
                <td class="fw-bold text-dark">${escapeHtml(o.orderNumber || ('#' + o.id))}</td>
                <td>${escapeHtml(studentName)}</td>
                <td><span class="badge bg-light text-dark border">⏰ ${escapeHtml(slotName)}</span></td>
                <td class="fw-semibold">₹${total}</td>
                <td><span class="badge ${getStatusBadge(o.status)}">${o.status}</span></td>
                <td><span class="badge ${payBadgeClass}">${escapeHtml(payStatus)}</span></td>
                <td class="small text-muted">${dateStr}</td>
            </tr>`;
        }).join('') || `<tr><td colspan="7" class="text-center text-muted py-4">No orders match the selected filters.</td></tr>`;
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

/**
 * Campus Canteen Management System - API Client
 * Centralized REST API service with JWT authentication
 */

const API_BASE = (window.location.port === '8080' || window.location.hostname === 'localhost' && window.location.port === '')
    ? '/api'
    : 'http://localhost:8080/api';

const TOKEN_KEY = 'canteen_jwt_token';
const USER_KEY = 'canteen_user';

const API = {
    getToken() {
        return localStorage.getItem(TOKEN_KEY);
    },

    setSession(token, user) {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
    },

    clearSession() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    },

    getUser() {
        const u = localStorage.getItem(USER_KEY);
        try {
            return u ? JSON.parse(u) : null;
        } catch {
            return null;
        }
    },

    async request(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            ...options,
            headers
        };

        try {
            const res = await fetch(`${API_BASE}${endpoint}`, config);
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                const message = (data && data.message) ? data.message : `Request failed with status ${res.status}`;
                throw new Error(message);
            }

            return data;
        } catch (err) {
            console.error(`API Error on [${options.method || 'GET'}] ${endpoint}:`, err);
            throw err;
        }
    },

    // Auth
    async login(email, password) {
        const res = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        if (res.success && res.data) {
            this.setSession(res.data.token, res.data);
        }
        return res;
    },

    async register(name, email, password) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password })
        });
    },

    async getMe() {
        return this.request('/auth/me');
    },

    // Public Menu & Slots
    async getMenu(counterId, categoryId) {
        let qs = [];
        if (counterId) qs.push(`counterId=${counterId}`);
        if (categoryId) qs.push(`categoryId=${categoryId}`);
        const query = qs.length ? `?${qs.join('&')}` : '';
        return this.request(`/menu/public${query}`);
    },

    async getCategories() {
        return this.request('/menu/public/categories');
    },

    async getCounters() {
        return this.request('/menu/public/counters');
    },

    async getAvailableSlots() {
        return this.request('/slots/available');
    },

    // Student Orders
    async placeOrder(pickupSlotId, items, paymentMethod = 'STRIPE_TEST_CARD') {
        return this.request('/student/orders', {
            method: 'POST',
            body: JSON.stringify({ pickupSlotId, items, paymentMethod })
        });
    },

    async getMyOrders() {
        return this.request('/student/orders');
    },

    async getOrderDetails(orderId) {
        return this.request(`/student/orders/${orderId}`);
    },

    // Payment (Stripe test mode / mock)
    async createPaymentIntent(orderId) {
        return this.request(`/payment/create-intent?orderId=${orderId}`, {
            method: 'POST'
        });
    },

    async confirmPayment(orderId, paymentReference, paymentMethod = 'STRIPE_TEST_CARD', simulateSuccess = true) {
        return this.request('/payment/confirm', {
            method: 'POST',
            body: JSON.stringify({
                orderId,
                paymentReference,
                paymentMethod,
                simulateSuccess
            })
        });
    },

    async getOrderPayment(orderId) {
        return this.request(`/payment/order/${orderId}`);
    },

    // Staff Endpoints
    async getStaffQueue() {
        return this.request('/staff/queue');
    },

    async updateOrderStatus(orderId, status, cancelReason = null) {
        return this.request(`/staff/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, cancelReason })
        });
    },

    async getStaffMenu() {
        return this.request('/staff/menu');
    },

    async updateStock(itemId, stockQuantity, available) {
        return this.request(`/staff/menu/${itemId}/stock`, {
            method: 'PATCH',
            body: JSON.stringify({ stockQuantity, available })
        });
    },

    async getStaffStatistics() {
        return this.request('/staff/statistics');
    },

    // Admin Endpoints
    async getAdminSlots() {
        return this.request('/slots/admin');
    },

    async createSlot(slotData) {
        return this.request('/slots/admin', {
            method: 'POST',
            body: JSON.stringify(slotData)
        });
    },

    async updateSlot(slotId, slotData) {
        return this.request(`/slots/admin/${slotId}`, {
            method: 'PUT',
            body: JSON.stringify(slotData)
        });
    },

    async toggleSlot(slotId) {
        return this.request(`/slots/admin/${slotId}/toggle`, {
            method: 'PATCH'
        });
    },

    async getAdminMenu() {
        return this.request('/admin/menu');
    },

    async createMenuItem(data) {
        return this.request('/admin/menu', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    async updateMenuItem(id, data) {
        return this.request(`/admin/menu/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async deleteMenuItem(id) {
        return this.request(`/admin/menu/${id}`, {
            method: 'DELETE'
        });
    },

    async toggleMenuItem(id) {
        return this.request(`/admin/menu/${id}/toggle`, {
            method: 'PATCH'
        });
    },

    async getAdminCategories() {
        return this.request('/admin/categories');
    },

    async createCategory(name, description) {
        return this.request('/admin/categories', {
            method: 'POST',
            body: JSON.stringify({ name, description })
        });
    },

    async updateCategory(id, name, description) {
        return this.request(`/admin/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ name, description })
        });
    },

    async toggleCategory(id) {
        return this.request(`/admin/categories/${id}/toggle`, {
            method: 'PATCH'
        });
    },

    async getAdminCounters() {
        return this.request('/admin/counters');
    },

    async createCounter(name, description) {
        return this.request('/admin/counters', {
            method: 'POST',
            body: JSON.stringify({ name, description })
        });
    },

    async updateCounter(id, name, description) {
        return this.request(`/admin/counters/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ name, description })
        });
    },

    async toggleCounter(id) {
        return this.request(`/admin/counters/${id}/toggle`, {
            method: 'PATCH'
        });
    },

    async getAdminReports(startDate, endDate, counterId, categoryId) {
        let qs = [];
        if (startDate) qs.push(`startDate=${startDate}`);
        if (endDate) qs.push(`endDate=${endDate}`);
        if (counterId) qs.push(`counterId=${counterId}`);
        if (categoryId) qs.push(`categoryId=${categoryId}`);
        const query = qs.length ? `?${qs.join('&')}` : '';
        return this.request(`/admin/reports${query}`);
    }
};

window.API = API;

const ADMIN_TOKEN_KEY = 'fte_admin_token';
const ADMIN_EMAIL_KEY = 'fte_admin_email';

const API = {
    getAdminToken() {
        return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    },

    getAdminEmail() {
        return sessionStorage.getItem(ADMIN_EMAIL_KEY) || '';
    },

    isAdminLoggedIn() {
        return Boolean(this.getAdminToken());
    },

    logoutAdmin() {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(ADMIN_EMAIL_KEY);
    },

    async loginAdmin(email, password) {
        const response = await fetch(`${CONFIG.API_BASE_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.token) {
            throw new Error(data.error || 'Admin login failed.');
        }
        sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        sessionStorage.setItem(ADMIN_EMAIL_KEY, data.email || email);
        return data;
    },

    async getTrackingDetails(trackingCode) {
        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}/shipments/track/${trackingCode}`, {
                headers: { 'Accept-Language': localStorage.getItem(CONFIG.STORAGE_KEYS.LANGUAGE) || 'en' }
            });
            if (!response.ok) throw new Error('Shipment tracking code not found.');
            return await response.json();
        } catch (error) {
            console.error('[API Error]', error.message);
            alert(`Error: Shipment code "${trackingCode}" was not found on the backend.`);
            return null;
        }
    },

    async getAllShipments() {
        try {
            const token = this.getAdminToken();
            const response = await fetch(`${CONFIG.API_BASE_URL}/shipments/all`, {
                headers: {
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                }
            });
            if (response.status === 401) {
                this.logoutAdmin();
                throw new Error('Admin session expired. Please sign in again.');
            }
            if (!response.ok) throw new Error('Failed to fetch database records.');
            return await response.json();
        } catch (error) {
            console.error('[API Error]', error.message);
            return [];
        }
    },

    async createShipment(shipmentData) {
        const token = this.getAdminToken();
        const response = await fetch(`${CONFIG.API_BASE_URL}/shipments/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(shipmentData)
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            if (response.status === 401) {
                this.logoutAdmin();
            }
            throw new Error(err.error || 'Failed to register shipment.');
        }
        return await response.json();
    },

    getReceiptDownloadUrl(trackingCode) {
        return `${CONFIG.API_BASE_URL}/receipts/download/${trackingCode}`;
    }
};
const API = {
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
            const response = await fetch(`${CONFIG.API_BASE_URL}/shipments/all`);
            if (!response.ok) throw new Error('Failed to fetch database records.');
            return await response.json();
        } catch (error) {
            console.error('[API Error]', error.message);
            return [];
        }
    },

    async createShipment(shipmentData) {
        const response = await fetch(`${CONFIG.API_BASE_URL}/shipments/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(shipmentData)
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to register shipment.');
        }
        return await response.json();
    },

    getReceiptDownloadUrl(trackingCode) {
        return `${CONFIG.API_BASE_URL}/receipts/download/${trackingCode}`;
    }
};
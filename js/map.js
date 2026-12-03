
const ShipmentMap = {
    map: null,
    marker: null,
    initialized: false,

    init() {
        const mapElement = document.getElementById("shipmentMap");

        if (!mapElement) return;

        if (typeof L === "undefined") {
            this.showMessage(
                "Map service could not load. Please refresh the page."
            );
            return;
        }

        if (this.initialized) return;

        this.map = L.map("shipmentMap").setView([6.5244, 3.3792], 5);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
        }).addTo(this.map);

        this.initialized = true;

        this.showMessage(
            "Your shipment's latest reported location will appear here when available."
        );
    },

    update(shipment) {
        if (!shipment) {
            this.showMessage("Shipment location is not available.");
            return;
        }

        const location =
            shipment.currentLocation ||
            shipment.current_location ||
            {};

        const latitude = Number(
            location.latitude ??
            shipment.latitude ??
            shipment.currentLatitude
        );

        const longitude = Number(
            location.longitude ??
            shipment.longitude ??
            shipment.currentLongitude
        );

        const validCoordinates =
            Number.isFinite(latitude) &&
            Number.isFinite(longitude) &&
            latitude >= -90 &&
            latitude <= 90 &&
            longitude >= -180 &&
            longitude <= 180;

        if (!validCoordinates) {
            this.showMessage(
                "Live location is not available yet. The map will update when verified tracking coordinates are received."
            );
            return;
        }

        this.init();

        if (!this.map) return;

        const position = [latitude, longitude];

        if (this.marker) {
            this.marker.setLatLng(position);
        } else {
            this.marker = L.marker(position).addTo(this.map);
        }

        const locationName =
            location.name ||
            shipment.currentLocationName ||
            "Latest reported location";

        this.marker.bindPopup(
            `<strong>${this.escapeHTML(locationName)}</strong><br>Latest reported shipment position`
        );

        this.map.setView(position, 8);
        this.marker.openPopup();

        setTimeout(() => {
            this.map.invalidateSize();
        }, 200);
    },

    showMessage(message) {
        const mapElement = document.getElementById("shipmentMap");

        if (!mapElement) return;

        let messageElement = document.getElementById("mapMessage");

        if (!messageElement) {
            messageElement = document.createElement("div");
            messageElement.id = "mapMessage";
            messageElement.style.cssText = `
                padding: 15px;
                text-align: center;
                color: #64748b;
                background: #f8fafc;
                border-radius: 8px;
                font-size: 14px;
                position: relative;
                z-index: 500;
            `;

            mapElement.appendChild(messageElement);
        }

        messageElement.textContent = message;
    },

    escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    },

    clear() {
        if (this.marker && this.map) {
            this.map.removeLayer(this.marker);
            this.marker = null;
        }

        this.showMessage("No shipment location is currently available.");
    }
};

window.ShipmentMap = ShipmentMap;

document.addEventListener("DOMContentLoaded", () => {
    ShipmentMap.init();
});

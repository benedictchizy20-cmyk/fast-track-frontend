let map = null;
let animatedMarker = null;
let supabaseRealtimeChannel = null;
let movementInterval = null;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const CITY_COORDS = {
    lagos: [6.5244, 3.3792],
    berlin: [52.52, 13.405],
    madrid: [40.4168, -3.7038],
    miami: [25.7617, -80.1918],
    london: [51.5072, -0.1276],
    'new york': [40.7128, -74.006]
};

function hasReachedTwoDays(createdAt) {
    if (!createdAt) return false;
    const createdDate = new Date(createdAt);
    const now = new Date();

    const startOfCreatedDay = Date.UTC(createdDate.getUTCFullYear(), createdDate.getUTCMonth(), createdDate.getUTCDate());
    const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    return Math.floor((startOfToday - startOfCreatedDay) / MS_PER_DAY) >= 2;
}

function isShipmentArrived(shipmentOrStatus, createdAt) {
    if (typeof shipmentOrStatus === 'object' && shipmentOrStatus !== null) {
        const statusText = (shipmentOrStatus.status || '').toLowerCase();
        const created = shipmentOrStatus.createdAt || shipmentOrStatus.created_at;
        return statusText.includes('arrived') || statusText.includes('delivered') || hasReachedTwoDays(created);
    }
    const statusText = String(shipmentOrStatus || '').toLowerCase();
    return statusText.includes('arrived') || statusText.includes('delivered') || hasReachedTwoDays(createdAt);
}

function resolveCoords(placeText, fallback) {
    if (!placeText) return fallback;
    const lower = placeText.toLowerCase();
    const matchKey = Object.keys(CITY_COORDS).find(city => lower.includes(city));
    return matchKey ? CITY_COORDS[matchKey] : fallback;
}

function formatCoordsLabel(lat, lng) {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

function updateMarkerTelemetry(lat, lng, speedText = '680 km/h') {
    if (!animatedMarker || !map) return;
    animatedMarker.setLatLng([lat, lng]);
    map.panTo([lat, lng], { animate: true });

    const coordsEl = document.getElementById('displayCoords');
    const speedEl = document.getElementById('displaySpeed');
    if (coordsEl) coordsEl.innerText = formatCoordsLabel(lat, lng);
    if (speedEl) speedEl.innerText = speedText;
}

function startRouteSimulation(waypoints, statusText = '', createdAt = null) {
    if (movementInterval) clearInterval(movementInterval);

    const arrived = isShipmentArrived(statusText, createdAt);
    const start = waypoints[0];
    const end = waypoints[waypoints.length - 1];

    if (arrived) {
        updateMarkerTelemetry(end[0], end[1], '0 km/h (At Destination)');
        return;
    }

    let step = 0;
    const totalSteps = 100;

    movementInterval = setInterval(() => {
        step = (step + 1) % (totalSteps + 1);
        const t = step / totalSteps;
        const lat = start[0] + (end[0] - start[0]) * t;
        const lng = start[1] + (end[1] - start[1]) * t;
        updateMarkerTelemetry(lat, lng, '740 km/h (Simulated Transit)');
    }, 1500);
}

function initializeTrackerMap(shipment) {
    const mapContainer = document.getElementById('tracking-map');
    if (!mapContainer) return;

    if (map !== null) {
        map.remove();
        map = null;
    }
    if (movementInterval) {
        clearInterval(movementInterval);
        movementInterval = null;
    }
    if (supabaseRealtimeChannel && window.supabaseClient) {
        window.supabaseClient.removeChannel(supabaseRealtimeChannel);
        supabaseRealtimeChannel = null;
    }

    const originCoords = resolveCoords(shipment.origin, [6.5244, 3.3792]);
    const destCoords = resolveCoords(shipment.destination, [52.52, 13.405]);
    const waypoints = Array.isArray(shipment.route) && shipment.route.length >= 2
        ? shipment.route
        : [originCoords, destCoords];

    const createdAt = shipment.createdAt || shipment.created_at;
    const arrived = isShipmentArrived(shipment, createdAt);

    if (arrived) {
        const statusEl = document.getElementById('displayStatusText');
        if (statusEl && !statusEl.innerText.toLowerCase().includes('arrived')) {
            statusEl.innerText = 'Arrived - Waiting to be Cleared';
        }
    }

    map = L.map(mapContainer).setView(waypoints[0], 3);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
    L.polyline(waypoints, { color: '#FF6500', weight: 3, dashArray: '8, 8', opacity: 0.85 }).addTo(map);

    L.marker(waypoints[0]).addTo(map).bindPopup(`<b>Origin:</b> ${shipment.origin || 'Origin'}`);
    L.marker(waypoints[waypoints.length - 1]).addTo(map).bindPopup(`<b>Destination:</b> ${shipment.destination || 'Destination'}`);

    const iconClass = shipment.transportType === 'ship' ? 'fa-ship' : 'fa-plane';
    const vehicleIcon = L.divIcon({
        className: 'vehicle-marker',
        html: `<div class="vehicle-icon-bg"><i class="fa-solid ${iconClass}"></i></div>`,
        iconSize: [38, 38],
        iconAnchor: [19, 19]
    });

    const dest = waypoints[waypoints.length - 1];
    const initialCoords = arrived
        ? dest
        : (shipment.currentCoords || shipment.current_coords || waypoints[0]);

    animatedMarker = L.marker(initialCoords, { icon: vehicleIcon }).addTo(map);
    updateMarkerTelemetry(
        initialCoords[0],
        initialCoords[1],
        arrived ? '0 km/h (At Destination)' : 'In Transit'
    );
    map.fitBounds(waypoints, { padding: [40, 40] });

    startRouteSimulation(waypoints, shipment.status, createdAt);

    // Supabase Realtime listener for live database updates
    if (window.supabaseClient && CONFIG?.SUPABASE_URL && !CONFIG.SUPABASE_URL.includes('your-supabase')) {
        supabaseRealtimeChannel = window.supabaseClient
            .channel(`public:shipments:code=eq.${shipment.code}`)
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'shipments',
                filter: `code=eq.${shipment.code}`
            }, (payload) => {
                const updated = payload.new || {};
                console.log('[Supabase Realtime] Live telemetry update received:', updated);

                const liveCoords = updated.current_coords || updated.currentCoords;
                if (Array.isArray(liveCoords) && liveCoords.length === 2) {
                    if (movementInterval) {
                        clearInterval(movementInterval);
                        movementInterval = null;
                    }
                    updateMarkerTelemetry(Number(liveCoords[0]), Number(liveCoords[1]), 'Live GPS');
                }

                if (updated.status) {
                    const statusEl = document.getElementById('displayStatusText');
                    if (statusEl) statusEl.innerText = updated.status;

                    const lower = updated.status.toLowerCase();
                    if (lower.includes('arrived') || lower.includes('delivered')) {
                        if (movementInterval) {
                            clearInterval(movementInterval);
                            movementInterval = null;
                        }
                        updateMarkerTelemetry(dest[0], dest[1], `Arrived in ${shipment.destination || 'Destination'}`);
                    }
                }
            })
            .subscribe();
    }
}
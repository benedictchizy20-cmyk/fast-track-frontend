function showLandingView() {
    document.getElementById('landingView').style.display = 'block';
    document.getElementById('trackingView').style.display = 'none';
    window.history.pushState({}, '', window.location.pathname);
}

function showTrackingView() {
    document.getElementById('landingView').style.display = 'none';
    document.getElementById('trackingView').style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleTrackingSearch() {
    const code = document.getElementById('landingTrackingInput').value.trim().toUpperCase();
    if (!code) return;
    loadAndTrack(code);
}

async function loadAndTrack(code) {
    const shipment = await API.getTrackingDetails(code);
    if (!shipment) return;

    document.getElementById('displayTrackingCode').innerText = shipment.code;
    document.getElementById('displayOrigin').innerText = shipment.origin;
    document.getElementById('displayDestination').innerText = shipment.destination;
    document.getElementById('displayTransport').innerText = shipment.transportDetails;
    document.getElementById('displayEta').innerText = shipment.eta;
    document.getElementById('displaySpeed').innerText = shipment.speed;
    document.getElementById('displayStatusText').innerText = shipment.status;

    const timelineContainer = document.getElementById('timelineList');
    timelineContainer.innerHTML = '';
    (shipment.timeline || []).forEach(item => {
        const li = document.createElement('li');
        li.className = `timeline-item ${item.completed ? 'completed' : ''} ${item.active ? 'active' : ''}`;
        li.innerHTML = `
            <div class="icon-wrapper"><i class="fa-solid ${item.active ? 'fa-plane-up' : 'fa-check'}"></i></div>
            <div>
                <h6 class="fw-bold mb-0">${item.title}</h6>
                <small class="text-muted">${item.desc}</small>
                <div class="text-muted xsmall" style="font-size: 0.75rem;">${item.time}</div>
            </div>
        `;
        timelineContainer.appendChild(li);
    });

    const receiptBtn = document.getElementById('downloadReceiptBtn');
    if (receiptBtn) {
        receiptBtn.href = API.getReceiptDownloadUrl ? API.getReceiptDownloadUrl(shipment.code) : '#';
        receiptBtn.onclick = (e) => {
            if (typeof openFrontendReceipt === 'function') {
                e.preventDefault();
                const cachedItem = typeof frontendItemCache !== 'undefined' ? frontendItemCache[shipment.code] : null;
                openFrontendReceipt({
                    ...shipment,
                    itemName: shipment.itemName || shipment.item_name || cachedItem || 'General Cargo'
                });
            }
        };
    }

    window.history.pushState({}, '', `?track=${shipment.code}`);
    showTrackingView();
    initializeTrackerMap(shipment);
}

window.addEventListener('DOMContentLoaded', () => {
    const lang = detectUserLanguage();
    document.getElementById('languageSelect').value = lang;
    changeLanguage(lang);

    const urlParams = new URLSearchParams(window.location.search);
    const trackCode = urlParams.get('track');
    if (trackCode) {
        loadAndTrack(trackCode.toUpperCase());
    }
});
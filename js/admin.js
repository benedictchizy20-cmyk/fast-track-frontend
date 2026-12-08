const frontendItemCache = {};
let lastCreatedShipment = null;

function syncAdminPortalView() {
    const isLoggedIn = typeof API !== 'undefined' && API.isAdminLoggedIn();
    const loginBox = document.getElementById('adminLoginBox');
    const portalContent = document.getElementById('adminPortalContent');
    const logoutBtn = document.getElementById('adminLogoutBtn');
    const activeEmailEl = document.getElementById('adminActiveEmail');

    if (loginBox) {
        loginBox.style.display = isLoggedIn ? 'none' : 'block';
    }
    if (portalContent) {
        portalContent.style.display = isLoggedIn ? 'block' : 'none';
    }
    if (logoutBtn) {
        logoutBtn.style.display = isLoggedIn ? 'inline-block' : 'none';
    }
    if (activeEmailEl && isLoggedIn) {
        activeEmailEl.innerText = API.getAdminEmail() || 'Admin';
    }
}

function prepareAdminModal() {
    const errorEl = document.getElementById('adminLoginError');
    if (errorEl) {
        errorEl.style.display = 'none';
        errorEl.innerText = '';
    }

    syncAdminPortalView();

    if (API.isAdminLoggedIn()) {
        renderAdminTable();
    }
}

async function handleAdminLogin(event) {
    event.preventDefault();

    const emailInput = document.getElementById('adminEmailInput');
    const passwordInput = document.getElementById('adminPasswordInput');
    const errorEl = document.getElementById('adminLoginError');
    const submitBtn = document.getElementById('adminLoginSubmitBtn');

    const email = emailInput ? emailInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';

    if (errorEl) {
        errorEl.style.display = 'none';
        errorEl.innerText = '';
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-1"></i> Signing In...`;
    }

    try {
        await API.loginAdmin(email, password);
        if (passwordInput) passwordInput.value = '';
        syncAdminPortalView();
        await renderAdminTable();
    } catch (error) {
        if (errorEl) {
            errorEl.innerText = error.message || 'Invalid admin credentials.';
            errorEl.style.display = 'block';
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<i class="fa-solid fa-key me-1"></i> Sign In as Admin`;
        }
    }
}

function handleAdminLogout() {
    API.logoutAdmin();
    const tableBody = document.getElementById('adminShipmentsTable');
    if (tableBody) tableBody.innerHTML = '';
    syncAdminPortalView();
}

function openFrontendReceipt(shipment) {
    if (!shipment) return;

    const code = shipment.code || '--';
    const itemName = shipment.itemName || shipment.item_name || frontendItemCache[code] || 'General Cargo';
    const transport = (shipment.transportType || shipment.transport_type || 'plane').toUpperCase();
    const address = shipment.receiverAddress || shipment.receiver_address || '';
    const postalCode = shipment.receiverPostalCode || shipment.receiver_postal_code || '';
    const addressParts = [address, postalCode].filter(Boolean).join(', ');
    const rawAmount = shipment.amountPaid ?? shipment.amount_paid ?? 0;

    document.getElementById('rcptCode').innerText = code;
    document.getElementById('rcptStatus').innerText = shipment.status || 'In Transit';
    document.getElementById('rcptItemName').innerText = itemName;
    document.getElementById('rcptTransport').innerText = transport;
    document.getElementById('rcptOrigin').innerText = shipment.origin || '--';
    document.getElementById('rcptDestination').innerText = shipment.destination || '--';
    document.getElementById('rcptSender').innerText = shipment.senderName || shipment.sender_name || '--';
    document.getElementById('rcptReceiver').innerText = shipment.receiverName || shipment.receiver_name || '--';
    document.getElementById('rcptAddress').innerText = addressParts || '--';
    document.getElementById('rcptAmount').innerText = `$${Number(rawAmount || 0).toFixed(2)}`;

    const qrContainer = document.getElementById('rcptQrCode');
    if (qrContainer) {
        qrContainer.innerHTML = '';
        if (typeof QRCode !== 'undefined') {
            new QRCode(qrContainer, {
                text: `FAST-TRACK:${code}|ITEM:${itemName}`,
                width: 84,
                height: 84
            });
        }
    }

    const receiptModalEl = document.getElementById('receiptModal');
    if (receiptModalEl && typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(receiptModalEl).show();
    }
}

async function renderAdminTable() {
    const tableBody = document.getElementById('adminShipmentsTable');
    if (!tableBody) return;

    if (!API.isAdminLoggedIn()) {
        syncAdminPortalView();
        return;
    }

    tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-3">Fetching database records...</td></tr>`;

    try {
        const shipments = await API.getAllShipments();

        if (!API.isAdminLoggedIn()) {
            syncAdminPortalView();
            return;
        }

        tableBody.innerHTML = '';

        if (!shipments || shipments.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-3">No shipments found in Supabase database.</td></tr>`;
            return;
        }

        shipments.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong class="text-primary">${item.code}</strong></td>
                <td><small class="fw-bold d-block">${item.senderName || 'N/A'}</small><small class="text-muted">→ ${item.receiverName || 'N/A'}</small></td>
                <td><span class="badge bg-light text-dark fw-bold">$${parseFloat(item.amountPaid || 0).toFixed(2)}</span></td>
                <td><span class="badge bg-success">${item.status}</span></td>
                <td><button class="btn btn-sm btn-outline-dark" onclick="loadAndTrack('${item.code}')" data-bs-dismiss="modal"><i class="fa-solid fa-eye"></i> Track</button></td>
            `;
            tableBody.appendChild(row);
        });
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-3">Failed to load shipments: ${error.message}</td></tr>`;
    }
}

async function handleCreateShipment(event) {
    event.preventDefault();

    if (!API.isAdminLoggedIn()) {
        syncAdminPortalView();
        alert('Please sign in as an admin first.');
        return;
    }

    const languageEl = document.getElementById('newCustomerLanguage');
    const itemNameEl = document.getElementById('newItemName');
    const itemName = (itemNameEl ? itemNameEl.value : '').trim() || 'General Cargo';

    const shipmentData = {
        code: document.getElementById('newTrackingCode').value.trim().toUpperCase(),
        transportType: document.getElementById('newTransportType').value,
        itemName,
        senderName: document.getElementById('newSenderName').value.trim(),
        receiverName: document.getElementById('newReceiverName').value.trim(),
        receiverAddress: document.getElementById('newReceiverAddress').value.trim(),
        receiverPostalCode: document.getElementById('newReceiverPostalCode').value.trim(),
        amountPaid: parseFloat(document.getElementById('newAmountPaid').value || 0).toFixed(2),
        origin: document.getElementById('newOrigin').value.trim(),
        destination: document.getElementById('newDestination').value.trim(),
        customerPhone: document.getElementById('newCustomerPhone').value.trim(),
        customerEmail: document.getElementById('newCustomerEmail').value.trim(),
        language: languageEl ? languageEl.value : 'en'
    };

    try {
        await API.createShipment(shipmentData);
        frontendItemCache[shipmentData.code] = itemName;
        lastCreatedShipment = { ...shipmentData, status: 'In Transit' };

        alert(`Shipment ${shipmentData.code} successfully registered in Supabase!`);
        renderAdminTable();
        document.getElementById('createShipmentForm').reset();

        const navLangEl = document.getElementById('languageSelect');
        if (languageEl && navLangEl) {
            languageEl.value = navLangEl.value;
        }

        bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-list')).show();
        openFrontendReceipt(lastCreatedShipment);
    } catch (error) {
        if (!API.isAdminLoggedIn()) {
            syncAdminPortalView();
        }
        alert(`Creation failed: ${error.message}`);
    }
}
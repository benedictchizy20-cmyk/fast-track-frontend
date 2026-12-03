const frontendItemCache = {};
let lastCreatedShipment = null;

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
    tableBody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-3">Fetching database records...</td></tr>`;

    try {
        const shipments = await API.getAllShipments();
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
        alert(`Creation failed: ${error.message}`);
    }
}
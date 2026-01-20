// Helper functions for encryption/decryption
async function encryptPayload(obj) {
    const json = JSON.stringify(obj);
    const res = await fetch('/api/secure/encrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json
    });
    if (!res.ok) throw new Error('Encryption failed');
    const data = await res.json();
    return { data: data.ciphertext };
}

async function decryptPayload(encrypted) {
    const res = await fetch('/api/secure/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext: encrypted.data })
    });
    if (!res.ok) throw new Error('Decryption failed');
    return await res.json();
}

async function loadDashboard() {
    try {
        const res = await fetch('/api/superadmin/me', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json().catch(() => ({ data: null }));
            if (encrypted.data) {
                const errorData = await decryptPayload(encrypted);
                alert(errorData.error || 'Authentication failed. Redirecting to login.');
            } else {
                alert('Authentication failed. Redirecting to login.');
            }
            window.location.href = '/superlogin';
            return;
        }
        const encrypted = await res.json();
        const data = await decryptPayload(encrypted);
        document.getElementById('welcomeMsg').textContent = 'Welcome, ' + data.username + '!';
        await loadStats();
        await loadSponsors();
    } catch (e) {
        alert('Network error. Redirecting to login.');
        window.location.href = '/superlogin';
    }
}

async function loadStats() {
    try {
        const res = await fetch('/api/superadmin/users', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            document.getElementById('totalUsers').textContent = 'Error: ' + errorData.error;
            return;
        }
        const encrypted = await res.json();
        const users = await decryptPayload(encrypted);
        document.getElementById('totalUsers').textContent = users.length;
    } catch (e) {
        document.getElementById('totalUsers').textContent = 'Error';
    }
}

async function loadSponsors() {
    try {
        const res = await fetch('/api/superadmin/sponsors', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert(errorData.error);
            return;
        }
        const encrypted = await res.json();
        const sponsors = await decryptPayload(encrypted);
        const list = document.getElementById('sponsorsList');
        list.innerHTML = `
            <button onclick="createSponsor()">Add Sponsor</button>
            <ul>
                ${sponsors.map(s => `
                    <li>
                        ${s.name} (${s.type}) 
                        <button onclick="editSponsor(${s.id})">Edit</button>
                        <button onclick="deleteSponsor(${s.id})">Delete</button>
                    </li>
                `).join('')}
            </ul>
        `;
    } catch (e) {
        alert('Error loading sponsors');
    }
}

async function logout() {
    await fetch('/api/superadmin/logout', { method: 'POST', credentials: 'include' });
    window.location.href = '/superlogin';
}

document.getElementById('logoutBtn').addEventListener('click', logout);
loadDashboard();

// Modal management functions
function createModal(id, title, content, buttons = []) {
    const modal = document.createElement('div');
    modal.id = id;
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <span class="close" onclick="closeModal('${id}')">&times;</span>
            </div>
            <div class="modal-body">${content}</div>
            <div class="modal-footer">
                ${buttons.map(btn => `<button class="${btn.class}" onclick="${btn.onclick}">${btn.text}</button>`).join('')}
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    return modal;
}

function showModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'block';
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

// Close modal when clicking outside
window.onclick = function (event) {
    if (event.target.className === 'modal') {
        event.target.style.display = 'none';
    }
};

async function createSponsor() {
    const content = `
        <form id="sponsorForm">
            <label>Name: <input type="text" id="sponsorName" required></label><br>
            <label>Type: <select id="sponsorType" required>
                <option value="gold">Gold</option>
                <option value="silver">Silver</option>
                <option value="bronze">Bronze</option>
            </select></label><br>
            <label>Logo: <input type="file" id="sponsorLogo" accept="image/*"></label><br>
            <label>Description: <textarea id="sponsorDescription"></textarea></label><br>
            <label>Website: <input type="url" id="sponsorWebsite"></label><br>
        </form>
    `;
    const buttons = [
        { text: 'Cancel', class: 'btn-secondary', onclick: "closeModal('addSponsorModal')" },
        { text: 'Add', class: 'btn-primary', onclick: "submitAddSponsor()" }
    ];
    createModal('addSponsorModal', 'Add Sponsor', content, buttons);
    showModal('addSponsorModal');
}

async function submitAddSponsor() {
    const name = document.getElementById('sponsorName').value.trim();
    const type = document.getElementById('sponsorType').value;
    const logoFile = document.getElementById('sponsorLogo').files[0];
    const description = document.getElementById('sponsorDescription').value.trim();
    const website = document.getElementById('sponsorWebsite').value.trim();
    if (!name || !type) {
        alert('Name and Type are required');
        return;
    }
    const sponsor = { name, type, logo: '', description, website };
    const encrypted = await encryptPayload(sponsor);
    const formData = new FormData();
    // Create a Blob with explicit JSON content type for the payload part
    const payloadBlob = new Blob([JSON.stringify(encrypted)], { type: 'application/json' });
    formData.append('payload', payloadBlob);
    if (logoFile) {
        formData.append('logo', logoFile);
    }
    const res = await fetch('/api/superadmin/sponsors', {
        method: 'POST',
        credentials: 'include',
        body: formData
        // Do NOT set 'Content-Type' header manually; let the browser set it to 'multipart/form-data'
    });
    if (res.ok) {
        closeModal('addSponsorModal');
        loadSponsors();
    } else {
        const errorData = await res.json();
        alert('Failed to add sponsor: ' + (errorData.error || 'Unknown error'));
    }
}

async function editSponsor(id) {
    // Remove any existing edit modal
    const existingModal = document.getElementById('editSponsorModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Fetch existing sponsor
    const res = await fetch(`/api/superadmin/sponsors/${id}`, { credentials: 'include' });
    if (!res.ok) return;
    const encrypted = await res.json();
    const sponsor = await decryptPayload(encrypted);

    const content = `
        <form id="editSponsorForm">
            <label>Name: <input type="text" id="editSponsorName" value="${sponsor.name}" required></label><br>
            <label>Type: <select id="editSponsorType" required>
                <option value="gold" ${sponsor.type === 'gold' ? 'selected' : ''}>Gold</option>
                <option value="silver" ${sponsor.type === 'silver' ? 'selected' : ''}>Silver</option>
                <option value="bronze" ${sponsor.type === 'bronze' ? 'selected' : ''}>Bronze</option>
            </select></label><br>
            <label>Logo: <input type="file" id="editSponsorLogo" accept="image/*"></label><br>
            <label>Description: <textarea id="editSponsorDescription">${sponsor.description || ''}</textarea></label><br>
            <label>Website: <input type="url" id="editSponsorWebsite" value="${sponsor.website || ''}"></label><br>
        </form>
    `;
    const buttons = [
        { text: 'Cancel', class: 'btn-secondary', onclick: "closeModal('editSponsorModal')" },
        { text: 'Update', class: 'btn-primary', onclick: `submitEditSponsor(${id})` }
    ];
    createModal('editSponsorModal', 'Edit Sponsor', content, buttons);
    showModal('editSponsorModal');
}

async function submitEditSponsor(id) {
    const name = document.getElementById('editSponsorName').value.trim();
    const type = document.getElementById('editSponsorType').value;
    const logoFile = document.getElementById('editSponsorLogo').files[0];
    const description = document.getElementById('editSponsorDescription').value.trim();
    const website = document.getElementById('editSponsorWebsite').value.trim();
    if (!name || !type) {
        alert('Name and Type are required.');
        return;
    }
    const sponsor = { name, type, logo: '', description, website };
    const encrypted = await encryptPayload(sponsor);
    const formData = new FormData();
    const payloadBlob = new Blob([JSON.stringify(encrypted)], { type: 'application/json' });
    formData.append('payload', payloadBlob);
    if (logoFile) {
        formData.append('logo', logoFile);
    }
    const putRes = await fetch(`/api/superadmin/sponsors/${id}`, {
        method: 'PUT',
        credentials: 'include',
        body: formData
    });
    if (putRes.ok) {
        closeModal('editSponsorModal');
        loadSponsors();
    } else {
        const errorData = await putRes.json();
        alert('Error updating sponsor: ' + (errorData.error || 'Unknown error'));
    }
}

async function deleteSponsor(id) {
    const content = '<p>Are you sure you want to delete this sponsor?</p>';
    const buttons = [
        { text: 'Cancel', class: 'btn-secondary', onclick: "closeModal('deleteSponsorModal')" },
        { text: 'Delete', class: 'btn-danger', onclick: `confirmDeleteSponsor(${id})` }
    ];
    createModal('deleteSponsorModal', 'Delete Sponsor', content, buttons);
    showModal('deleteSponsorModal');
}

async function confirmDeleteSponsor(id) {
    const res = await fetch(`/api/superadmin/sponsors/${id}`, {
        method: 'DELETE',
        credentials: 'include'
    });
    if (res.ok) {
        closeModal('deleteSponsorModal');
        loadSponsors();
    } else {
        alert('Error deleting sponsor');
    }
}
let users = [];
let currentFilter = 'all';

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

async function loadUsers() {
    try {
        const res = await fetch('/api/superadmin/users', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to load users: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        users = await decryptPayload(encrypted);
        renderUsers(users);
    } catch (e) {
        alert('Error loading users: ' + e.message);
    }
}

async function loadBuyers() {
    try {
        const res = await fetch('/api/superadmin/users/buyers', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to load buyers: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        users = await decryptPayload(encrypted);
        renderUsers(users);
    } catch (e) {
        alert('Error loading buyers: ' + e.message);
    }
}

async function loadSellers() {
    try {
        const res = await fetch('/api/superadmin/users/sellers', { credentials: 'include' });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to load sellers: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        users = await decryptPayload(encrypted);
        renderUsers(users);
    } catch (e) {
        alert('Error loading sellers: ' + e.message);
    }
}

function renderUsers(userList) {
    const body = document.getElementById("userBody");
    body.innerHTML = "";
    userList.forEach((u) => {
        const status = u.status;  // Use new status field
        const buttonText = "Delete";
        const buttonAction = `deleteUser(${u.id})`;
        const buttonClass = "ban";
        body.innerHTML += `
            <tr>
                <td>${u.id}</td>
                <td>${u.fullName}</td>
                <td>${u.email}</td>
                <td>${u.phone || ''}</td>
                <td><span class="badge ${u.role.toLowerCase()}">${u.role}</span></td>
                <td>${status}</td>  <!-- Display status -->
                <td>
                    <button class="${buttonClass}" onclick="${buttonAction}">${buttonText}</button>
                    <!-- Add dropdown for full status change -->
                    <select onchange="changeStatus(${u.id}, this.value)">
                        <option value="active" ${u.status === 'active' ? 'selected' : ''}>Active</option>
                        <option value="inactive" ${u.status === 'inactive' ? 'selected' : ''}>Inactive</option>
                        <option value="suspended" ${u.status === 'suspended' ? 'selected' : ''}>Suspended</option>
                        <option value="pending" ${u.status === 'pending' ? 'selected' : ''}>Pending</option>
                    </select>
                </td>
            </tr>
        `;
    });
}

// Add function for status change
async function changeStatus(id, newStatus) {
    // Add confirmation popup for status change
    if (!confirm(`Are you sure you want to change the user's status to "${newStatus}"?`)) {
        // Reset the select to the original value if canceled
        const select = event.target;
        const user = users.find(u => u.id === id);
        if (user) {
            select.value = user.status;
        }
        return;
    }
    try {
        const encryptedBody = await encryptPayload({ status: newStatus });
        const res = await fetch(`/api/superadmin/users/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(encryptedBody)
        });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to update status: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        const data = await decryptPayload(encrypted);
        alert(data.message);
        // Reload list
        if (currentFilter === 'buyer') loadBuyers();
        else if (currentFilter === 'seller') loadSellers();
        else loadUsers();
    } catch (e) {
        alert('Error updating status: ' + e.message);
    }
}

async function updateStatus(id, status) {
    try {
        const encryptedBody = await encryptPayload({ status });
        const res = await fetch(`/api/superadmin/users/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(encryptedBody)
        });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to update status: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        const data = await decryptPayload(encrypted);
        alert(data.message);
        // Reload current list
        if (currentFilter === 'buyer') {
            loadBuyers();
        } else if (currentFilter === 'seller') {
            loadSellers();
        } else {
            loadUsers();
        }
    } catch (e) {
        alert('Error updating status: ' + e.message);
    }
}

async function toggleVerified(id) {
    const user = users.find(u => u.id === id);
    if (!user) return;
    const newVerified = !user.verified;  // Toggle the verified status
    try {
        const encryptedBody = await encryptPayload({ verified: newVerified });
        const res = await fetch(`/api/superadmin/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(encryptedBody)
        });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to update verified status: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        const data = await decryptPayload(encrypted);
        alert(data.message);
        // Reload the current filtered list
        if (currentFilter === 'buyer') {
            loadBuyers();
        } else if (currentFilter === 'seller') {
            loadSellers();
        } else {
            loadUsers();
        }
    } catch (e) {
        alert('Error updating verified status: ' + e.message);
    }
}

function searchUsers() {
    const query = document.getElementById("searchInput").value.toLowerCase();
    const filtered = users.filter(u =>
        u.fullName.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        u.role.toLowerCase().includes(query)
    );
    renderUsers(filtered);
}

function filterRole(role) {
    currentFilter = role;
    if (role === 'all') {
        loadUsers();
    } else if (role === 'buyer') {
        loadBuyers();
    } else if (role === 'seller') {
        loadSellers();
    }
}

async function deleteUser(id) {
    // Add confirmation popup for delete
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    try {
        const res = await fetch(`/api/superadmin/users/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        if (!res.ok) {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Failed to delete user: ' + errorData.error);
            return;
        }
        const encrypted = await res.json();
        const data = await decryptPayload(encrypted);
        alert(data.message);
        // Reload current list
        if (currentFilter === 'buyer') {
            loadBuyers();
        } else if (currentFilter === 'seller') {
            loadSellers();
        } else {
            loadUsers();
        }
    } catch (e) {
        alert('Error deleting user: ' + e.message);
    }
}

// Add these functions
function openAddUserModal() {
    document.getElementById('addUserModal').style.display = 'block';
}

function closeAddUserModal() {
    document.getElementById('addUserModal').style.display = 'none';
    document.getElementById('addUserForm').reset();
}

document.getElementById('addUserForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const dto = {
        fullName: document.getElementById('addName').value,
        email: document.getElementById('addEmail').value,
        phone: document.getElementById('addPhone').value,
        address: document.getElementById('addAddress').value,
        role: document.getElementById('addRole').value
    };
    try {
        // Encrypt the payload
        const json = JSON.stringify(dto);
        const encryptRes = await fetch('/api/secure/encrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: json
        });
        if (!encryptRes.ok) {
            throw new Error('Encryption failed');
        }
        const encryptData = await encryptRes.json();
        const encryptedPayload = { data: encryptData.ciphertext };

        // Send encrypted payload
        const res = await fetch('/api/superadmin/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(encryptedPayload)
        });
        if (res.ok) {
            const encrypted = await res.json();
            const data = await decryptPayload(encrypted);
            alert('User added successfully! Email sent to set password.');
            closeAddUserModal();
            loadUsers();
        } else {
            const encrypted = await res.json();
            const errorData = await decryptPayload(encrypted);
            alert('Error: ' + errorData.error);
        }
    } catch (e) {
        alert('Error adding user: ' + e.message);
    }
});

window.onload = loadUsers;
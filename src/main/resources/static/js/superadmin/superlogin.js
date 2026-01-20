const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');

async function login() {
    const identifier = document.getElementById('identifier').value;
    const password = document.getElementById('password').value;
    const err = document.getElementById('loginError');
    err.style.display = 'none';
    if (!identifier || !password) {
        err.textContent = 'Enter both fields';
        err.style.display = '';
        return;
    }

    try {
        const res = await fetch('/api/superadmin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ identifier, password })
        });
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: 'Login failed' }));
            throw new Error(errorData.error || 'Login failed');
        }
        const data = await res.json();
        window.location.href = '/superdashboard';
    } catch (e) {
        alert(e.message);
    }
}

async function logout() {
    await fetch('/api/superadmin/logout', { method: 'POST', credentials: 'include' });
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('loginView').style.display = 'block';
}

loginBtn.addEventListener('click', login);
logoutBtn.addEventListener('click', logout);
function isPasswordStrong(password) {
    // Check for at least 8 characters, one uppercase, one lowercase, one digit, one special character
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return strongPasswordRegex.test(password);
}

// Toggle password visibility
document.getElementById('togglePassword').addEventListener('click', function () {
    const input = document.getElementById('password');
    if (input.type === 'password') {
        input.type = 'text';
        this.textContent = '🙈';
    } else {
        input.type = 'password';
        this.textContent = '👁️';
    }
});

document.getElementById('toggleConfirmPassword').addEventListener('click', function () {
    const input = document.getElementById('confirmPassword');
    if (input.type === 'password') {
        input.type = 'text';
        this.textContent = '🙈';
    } else {
        input.type = 'password';
        this.textContent = '👁️';
    }
});

document.getElementById('setPasswordForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    const token = document.getElementById('token').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!password || password.trim() === '') {
        alert('Password is required');
        return;
    }

    if (!isPasswordStrong(password)) {
        alert('Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one digit, and one special character.');
        return;
    }

    if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
    }

    try {
        const data = { token, password };

        // Encrypt the data
        const encResp = await fetch('/api/secure/encrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            credentials: 'include'
        });
        if (!encResp.ok) throw new Error('Encryption failed');
        const encJson = await encResp.json();

        // Send encrypted payload
        const response = await fetch('/api/users/set-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: encJson.ciphertext }),
            credentials: 'include'
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({ error: 'Failed to set password' }));
            // Decrypt error response
            const decryptResp = await fetch('/api/secure/decrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ciphertext: err.data || err.error }),
                credentials: 'include'
            });
            const errorJson = await decryptResp.json();
            alert(errorJson.error || 'Failed to set password');
        } else {
            const result = await response.json();
            // Decrypt success response
            const decryptResp = await fetch('/api/secure/decrypt', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ciphertext: result.data }),
                credentials: 'include'
            });
            const successJson = await decryptResp.json();
            alert(successJson.message);
            // Redirect to login page after success
            setTimeout(() => window.location.href = '/login', 2000);
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
});
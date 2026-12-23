document.getElementById('loginBtn').addEventListener('click', async () => {
  const u = document.getElementById('username').value.trim();
  const p = document.getElementById('password').value;
  const msg = document.getElementById('msg');
  msg.textContent = '';

  if (!u || !p) {
    msg.textContent = 'Please enter username and password';
    msg.style.color = 'var(--danger)';
    return;
  }

  try {
    const data = await window.CampusAPI.login(u, p);
    if (data && data.success) {
      msg.textContent = 'Login successful! Redirecting...';
      msg.style.color = 'var(--success)';
      setTimeout(() => { window.location.href = '/'; }, 800);
    } else {
      msg.textContent = (data && data.message) || 'Login failed. Please check your credentials.';
      msg.style.color = 'var(--danger)';
    }
  } catch (e) {
    console.error('Login error:', e);
    msg.textContent = 'Unable to sign in. Please try again.';
    msg.style.color = 'var(--danger)';
  }
});

const googleLoginBtn = document.getElementById('social-google-login');
if (googleLoginBtn) {
  googleLoginBtn.addEventListener('click', () => {
    const msg = document.getElementById('msg');
    msg.textContent = 'Google OAuth is not configured in this demo. Please use username & password.';
    msg.style.color = 'var(--text-light)';
  });
}

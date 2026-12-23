document.getElementById('signupBtn').addEventListener('click', async () => {
  const u = document.getElementById('username').value.trim();
  const fn = (document.getElementById('fullname') && document.getElementById('fullname').value.trim()) || '';
  const e = (document.getElementById('email') && document.getElementById('email').value.trim()) || '';
  const p = document.getElementById('password').value;
  const msg = document.getElementById('msg');
  msg.textContent = '';

  if (!u || !p) {
    msg.textContent = 'Username and password are required';
    msg.style.color = 'var(--danger)';
    return;
  }

  if (p.length < 6) {
    msg.textContent = 'Password must be at least 6 characters';
    msg.style.color = 'var(--danger)';
    return;
  }

  try {
    const payload = { username: u, password: p };
    if (fn) payload.fullname = fn;
    if (e) payload.email = e;

    const data = await window.CampusAPI.signup(payload);
    if (data && data.success) {
      msg.textContent = data.message || 'Account created successfully! Redirecting to login...';
      msg.style.color = 'var(--success)';
      setTimeout(() => { window.location.href = '/login'; }, 1200);
    } else {
      msg.textContent = (data && data.message) || 'Signup failed. Please try again.';
      msg.style.color = 'var(--danger)';
    }
  } catch (err) {
    console.error('Signup error:', err);
    msg.textContent = 'Unable to create account. Please try again.';
    msg.style.color = 'var(--danger)';
  }
});

const googleSignupBtn = document.getElementById('social-google');
if (googleSignupBtn) {
  googleSignupBtn.addEventListener('click', () => {
    const msg = document.getElementById('msg');
    msg.textContent = 'Google OAuth is not configured in this demo. Please create an account with username & password.';
    msg.style.color = 'var(--text-light)';
  });
}

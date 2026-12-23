function qs(name) {
  return new URLSearchParams(window.location.search).get(name);
}

const token = qs('token');
const msg = document.getElementById('msg');
if (!token) msg.textContent = 'Missing reset token in URL.';

document.getElementById('resetBtn').addEventListener('click', async () => {
  const p1 = document.getElementById('newpass').value;
  const p2 = document.getElementById('newpass2').value;
  if (!token) { msg.textContent = 'Missing reset token in URL.'; return; }
  if (!p1 || !p2) { msg.textContent = 'Enter and confirm your new password'; return; }
  if (p1.length < 6) { msg.textContent = 'Password must be at least 6 characters'; return; }
  if (p1 !== p2) { msg.textContent = 'Passwords do not match'; return; }
  msg.textContent = 'Resetting...';
  try {
    const j = await window.CampusAPI.resetPassword(token, p1);
    if (j && j.success) {
      msg.textContent = 'Password updated — redirecting to login...';
      setTimeout(() => { window.location.href = '/login'; }, 1200);
    } else {
      msg.textContent = (j && j.message) || 'Error resetting password';
    }
  } catch (e) {
    msg.textContent = 'Unable to reset password right now.';
  }
});

document.getElementById('sendBtn').addEventListener('click', async () => {
  const ident = document.getElementById('identify').value.trim();
  const msg = document.getElementById('msg');
  if (!ident) {
    msg.textContent = 'Enter username or email';
    return;
  }
  msg.textContent = 'Generating reset link...';
  try {
    const body = ident.includes('@') ? { email: ident } : { username: ident };
    const j = await window.CampusAPI.forgotPassword(body);
    if (j && j.success) {
      if (j.resetUrl) {
        msg.innerHTML = `${j.message} <a href="${j.resetUrl}">Open reset page</a>`;
      } else {
        msg.textContent = j.message || 'If an account exists, a reset link was sent.';
      }
    } else {
      msg.textContent = (j && j.message) || 'Error sending reset link';
    }
  } catch (e) {
    msg.textContent = 'Unable to process request right now.';
  }
});

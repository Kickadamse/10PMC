// ═══════════════════════════════════════════════════════════════════════════
//  auth.js  –  Discord OAuth2-hjälpfunktioner
// ═══════════════════════════════════════════════════════════════════════════

const CLIENT_ID    = '1583135319522541610';
const REDIRECT_URI = window.location.origin + '/callback.html';
const SCOPE        = 'identify';

// ─── Starta OAuth2-flöde (Implicit Grant – ingen backend krävs) ───────────
function loginWithDiscord() {
  const params = new URLSearchParams({
    client_id:     CLIENT_ID,
    redirect_uri:  REDIRECT_URI,
    response_type: 'token',
    scope:         SCOPE,
    prompt:        'consent'
  });

  window.location.href = `https://discord.com/oauth2/authorize?${params}`;
}

// ─── Hämta inloggad användare från localStorage ───────────────────────────
function getUser() {
  try {
    const raw = localStorage.getItem('discord_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ─── Bygg avatar-URL ──────────────────────────────────────────────────────
function getAvatarUrl(user) {
  return user.avatar
    ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`
    : `https://cdn.discordapp.com/embed/avatars/${Number(user.id) % 5}.png`;
}

// ─── Logga ut ─────────────────────────────────────────────────────────────
function logout() {
  localStorage.removeItem('discord_user');
  window.location.href = 'index.html';
}

// ─── Uppdatera navbar beroende på inloggningsstatus ───────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();

  const loginBtn   = document.getElementById('loginBtn');
  const logoutBtn  = document.getElementById('logoutBtn');
  const userChip   = document.getElementById('userChip');
  const heroButtons  = document.getElementById('heroButtons');
  const heroLoggedIn = document.getElementById('heroLoggedIn');

  if (user) {
    const avatarUrl = getAvatarUrl(user);

    // --- Navbar chip ---
    if (loginBtn)  loginBtn.style.display  = 'none';
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';

    if (userChip) {
      userChip.style.display = 'flex';

      const chipAvatar = document.getElementById('chipAvatar');
      const chipName   = document.getElementById('chipName');
      const chipRole   = document.getElementById('chipRole');

      if (chipAvatar) chipAvatar.src = avatarUrl;
      if (chipName)   chipName.textContent = user.username;
      if (chipRole && user.topRole) {
        chipRole.textContent = user.topRole.name;
        chipRole.style.color = user.topRole.color || 'var(--muted)';
      }
    }

    // --- Hero ---
    if (heroButtons)  heroButtons.style.display  = 'none';
    if (heroLoggedIn) {
      heroLoggedIn.style.display = 'flex';
      const el = document.getElementById('usernameDisplay');
      if (el) el.textContent = user.username;
    }

  } else {
    if (loginBtn)  loginBtn.style.display  = 'flex';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (userChip)  userChip.style.display  = 'none';
  }
});

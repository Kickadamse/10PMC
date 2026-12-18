// ═══════════════════════════════════════════════════════════════════════════
//  discord-callback.js  –  Serverless function (Netlify / Vercel)
//
//  Miljövariabler som måste sättas i din hosting:
//    DISCORD_CLIENT_ID
//    DISCORD_CLIENT_SECRET
//    DISCORD_REDIRECT_URI
//    DISCORD_GUILD_ID      ← Discord-serverns ID (för att hämta roller)
// ═══════════════════════════════════════════════════════════════════════════

const fetch = require('node-fetch');

// Rollers position avgör vilken som är "högst" – högre position = viktigare roll.
// @everyone-rollen har alltid position 0 och filtreras bort.
function pickTopRole(memberRoles, guildRoles) {
  if (!memberRoles || !memberRoles.length || !guildRoles || !guildRoles.length) return null;

  const roleMap = {};
  for (const r of guildRoles) roleMap[r.id] = r;

  let top = null;
  for (const rid of memberRoles) {
    const r = roleMap[rid];
    if (!r || r.position === 0) continue; // hoppa över @everyone
    if (!top || r.position > top.position) top = r;
  }
  if (!top) return null;

  // Konvertera Discord-färg (integer) till hex-sträng
  const hex = top.color ? `#${top.color.toString(16).padStart(6, '0')}` : null;
  return { name: top.name, color: hex };
}

exports.handler = async (event) => {
  try {
    const { code } = JSON.parse(event.body);

    // 1. Byt kod mot access token
    const tokenParams = new URLSearchParams({
      client_id:     process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type:    'authorization_code',
      code,
      redirect_uri:  process.env.DISCORD_REDIRECT_URI,
    });

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method:  'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body:    tokenParams,
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) throw new Error('Kunde inte hämta access token');

    // 2. Hämta grundläggande användarinfo
    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const user = await userRes.json();

    // 3. Hämta användarens guild-membership (kräver scope guilds.members.read)
    const guildId = process.env.DISCORD_GUILD_ID;
    let topRole = null;

    if (guildId) {
      const [memberRes, guildRolesRes] = await Promise.all([
        fetch(`https://discord.com/api/users/@me/guilds/${guildId}/member`, {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        }),
        // Bot-token krävs för att hämta guild-roller – använd din bot token här
        fetch(`https://discord.com/api/guilds/${guildId}/roles`, {
          headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
        }),
      ]);

      if (memberRes.ok && guildRolesRes.ok) {
        const memberData   = await memberRes.json();
        const guildRoles   = await guildRolesRes.json();
        topRole = pickTopRole(memberData.roles, guildRoles);
      }
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        id:            user.id,
        username:      user.username,
        avatar:        user.avatar,
        discriminator: user.discriminator,
        topRole,          // { name: "Owner", color: "#fee75c" } eller null
      }),
    };

  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};

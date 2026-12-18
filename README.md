# Svea SMP – Hemsida

## Filer
| Fil | Syfte |
|---|---|
| `index.html` | Startsida med hero, om oss, regler, staff |
| `dashboard.html` | Privat sida som kräver inloggning |
| `callback.html` | OAuth2-redirect från Discord |
| `auth.js` | Login/logout-logik + navbar-uppdatering |
| `style.css` | Hela designen |

---

## Steg 1 – Skapa en Discord-app

1. Gå till [https://discord.com/developers/applications](https://discord.com/developers/applications)
2. Klicka **New Application** → ge den ett namn (t.ex. "Svea SMP")
3. Gå till **OAuth2 → General**
4. Kopiera ditt **Client ID**
5. Under **Redirects**, lägg till din callback-URL, t.ex.:
   - Lokalt: `http://localhost:5500/callback.html`
   - Produktion: `https://dindoman.se/callback.html`

---

## Steg 2 – Fyll i Client ID

Öppna **`auth.js`** och **`callback.html`** och byt ut:

```
const CLIENT_ID = 'DIN_CLIENT_ID';
```

mot ditt riktiga Client ID.

Uppdatera även `REDIRECT_URI` om du hostar på en subpath.

---

## Steg 3 – Backend för token-utbyte

Discord OAuth2 kräver att `code` byts mot en `access_token` på en **backend** (eftersom Client Secret aldrig får ligga i frontend).

### Alternativ A – Netlify Functions (gratis, enklast)

1. Skapa filen `netlify/functions/discord-callback.js`:

```js
const fetch = require('node-fetch');

exports.handler = async (event) => {
  const { code } = JSON.parse(event.body);

  const params = new URLSearchParams({
    client_id:     process.env.DISCORD_CLIENT_ID,
    client_secret: process.env.DISCORD_CLIENT_SECRET,
    grant_type:    'authorization_code',
    code,
    redirect_uri:  process.env.DISCORD_REDIRECT_URI,
  });

  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });
  const tokenData = await tokenRes.json();

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const user = await userRes.json();

  return {
    statusCode: 200,
    body: JSON.stringify({
      id:            user.id,
      username:      user.username,
      avatar:        user.avatar,
      discriminator: user.discriminator,
    }),
  };
};
```

2. Sätt miljövariabler i Netlify Dashboard:
   - `DISCORD_CLIENT_ID`
   - `DISCORD_CLIENT_SECRET`
   - `DISCORD_REDIRECT_URI`

3. I `callback.html`, ändra fetch-URL till `/.netlify/functions/discord-callback`

### Alternativ B – Node.js/Express

Kör en enkel Express-server och exponera `POST /api/discord/callback` som gör samma token-utbyte som ovan.

---

## Hosta lokalt (för test)

Installera Live Server i VS Code och öppna `index.html`, eller kör:

```bash
npx serve .
```

Se till att din Redirect URI i Discord matchar exakt (t.ex. `http://localhost:3000/callback.html`).

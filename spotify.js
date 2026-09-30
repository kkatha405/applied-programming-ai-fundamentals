/* ============================================================
   2. Spotify – steuert die Spotify-App auf dem Computer
   (nutzt load/save aus script.js)
   ============================================================ */

const SPOTIFY_SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "playlist-read-private",
  "playlist-read-collaborative",
].join(" ");

const SPOTIFY_POLL_SECONDS = 5;

const spotifySetup = document.getElementById("spotify-setup");
const spotifyPlayer = document.getElementById("spotify-player");
const spotifyStatus = document.getElementById("spotify-status");
const spotifyRedirect = document.getElementById("spotify-redirect");
const spotifyClientId = document.getElementById("spotify-client-id");
const spotifyConnect = document.getElementById("spotify-connect");
const spotifyCover = document.getElementById("spotify-cover");
const spotifyTitle = document.getElementById("spotify-title");
const spotifyArtist = document.getElementById("spotify-artist");
const spotifyPlaylists = document.getElementById("spotify-playlists");
const spotifyPrev = document.getElementById("spotify-prev");
const spotifyToggle = document.getElementById("spotify-toggle");
const spotifyNext = document.getElementById("spotify-next");
const spotifyVolume = document.getElementById("spotify-volume");
const spotifyLogout = document.getElementById("spotify-logout");

// chrome.identity gibt es nur, wenn die Seite als Erweiterung geladen ist
const spotifyAvailable = typeof chrome !== "undefined" && Boolean(chrome.identity);
const redirectUri = spotifyAvailable ? chrome.identity.getRedirectURL() : "";

let spotifyTokens = load("spotifyTokens", null);
let playback = null;
let playlistsLoaded = false;

function setSpotifyStatus(message) {
  spotifyStatus.textContent = message || "";
  spotifyStatus.hidden = !message;
}

function spotifyError(status, reason, message) {
  const error = new Error(message || `Spotify-Fehler (${status})`);
  error.status = status;
  error.reason = reason;
  return error;
}

/* ---------- Anmeldung (OAuth mit PKCE, ohne Client-Secret) ---------- */

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function requestSpotifyToken(params) {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: load("spotifyClientId", ""), ...params }),
  });
  if (!response.ok) {
    throw spotifyError(response.status, "TOKEN", "Anmeldung bei Spotify fehlgeschlagen.");
  }
  const data = await response.json();
  spotifyTokens = {
    accessToken: data.access_token,
    // Beim Erneuern schickt Spotify nicht immer ein neues Refresh-Token mit
    refreshToken: data.refresh_token || (spotifyTokens && spotifyTokens.refreshToken),
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  save("spotifyTokens", spotifyTokens);
}

async function connectSpotify() {
  const clientId = spotifyClientId.value.trim();
  if (!clientId) {
    setSpotifyStatus("Bitte zuerst die Client-ID eintragen.");
    return;
  }
  save("spotifyClientId", clientId);

  const verifier = base64url(crypto.getRandomValues(new Uint8Array(64)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: base64url(new Uint8Array(digest)),
    scope: SPOTIFY_SCOPES,
  });

  const result = await chrome.identity.launchWebAuthFlow({
    url: `https://accounts.spotify.com/authorize?${params}`,
    interactive: true,
  });
  const code = new URL(result).searchParams.get("code");
  if (!code) {
    throw spotifyError(0, "DENIED", "Spotify hat den Zugriff nicht erlaubt.");
  }
  await requestSpotifyToken({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });

  setSpotifyStatus("");
  renderSpotify();
  await loadPlaylists();
  await refreshPlayback();
}

function disconnectSpotify() {
  spotifyTokens = null;
  playback = null;
  playlistsLoaded = false;
  localStorage.removeItem("spotifyTokens");
  renderSpotify();
}

/* ---------- Web API ---------- */

async function spotifyApi(method, path, body) {
  // Ein anderer Tab hat das Token vielleicht schon erneuert
  spotifyTokens = load("spotifyTokens", spotifyTokens);
  if (!spotifyTokens) {
    throw spotifyError(401, "NOT_CONNECTED", "Nicht mit Spotify verbunden.");
  }
  if (Date.now() > spotifyTokens.expiresAt - 60000) {
    try {
      await requestSpotifyToken({ grant_type: "refresh_token", refresh_token: spotifyTokens.refreshToken });
    } catch (error) {
      disconnectSpotify();
      throw spotifyError(401, "EXPIRED", "Sitzung abgelaufen – bitte neu verbinden.");
    }
  }

  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${spotifyTokens.accessToken}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Manche Player-Endpunkte antworten ohne JSON
  }

  if (response.status === 401) {
    disconnectSpotify();
    throw spotifyError(401, "EXPIRED", "Sitzung abgelaufen – bitte neu verbinden.");
  }
  if (!response.ok) {
    const details = (data && data.error) || {};
    throw spotifyError(response.status, details.reason, details.message);
  }
  return data;
}

async function findDevice() {
  const data = await spotifyApi("GET", "/me/player/devices");
  const devices = (data && data.devices) || [];
  return devices.find((device) => device.type === "Computer") || devices[0] || null;
}

// Schickt einen Befehl an den Player. Ist gerade kein Gerät aktiv,
// wird die Spotify-App auf dem Computer gezielt angesprochen.
async function playerCommand(method, path, body) {
  try {
    await spotifyApi(method, path, body);
  } catch (error) {
    if (error.status !== 404) throw error;
    const device = await findDevice();
    if (!device) {
      throw spotifyError(404, "NO_DEVICE", "Öffne die Spotify-App auf deinem Computer.");
    }
    const separator = path.includes("?") ? "&" : "?";
    await spotifyApi(method, `${path}${separator}device_id=${encodeURIComponent(device.id)}`, body);
  }
  setSpotifyStatus("");
  // Spotify braucht einen Moment, bis der neue Zustand abrufbar ist
  setTimeout(() => runSpotify(refreshPlayback), 500);
}

async function loadPlaylists() {
  const data = await spotifyApi("GET", "/me/playlists?limit=50");
  const selected = spotifyPlaylists.value;
  spotifyPlaylists.length = 1;
  for (const playlist of (data && data.items) || []) {
    if (playlist) {
      spotifyPlaylists.append(new Option(playlist.name, playlist.uri));
    }
  }
  spotifyPlaylists.value = selected;
  playlistsLoaded = true;
}

async function refreshPlayback() {
  if (!spotifyTokens) return;
  playback = await spotifyApi("GET", "/me/player");
  renderPlayback();
}

/* ---------- Anzeige ---------- */

function renderPlayback() {
  const item = playback && playback.item;
  spotifyToggle.textContent = playback && playback.is_playing ? "⏸" : "▶";

  if (!item) {
    spotifyTitle.textContent = "Nichts wird abgespielt";
    spotifyArtist.textContent = "";
    spotifyCover.hidden = true;
    return;
  }

  spotifyTitle.textContent = item.name;
  spotifyArtist.textContent = (item.artists || []).map((artist) => artist.name).join(", ");

  const images = (item.album && item.album.images) || [];
  const cover = images[images.length - 1];
  spotifyCover.hidden = !cover;
  if (cover && spotifyCover.src !== cover.url) {
    spotifyCover.src = cover.url;
  }

  const device = playback.device;
  if (device && typeof device.volume_percent === "number" && document.activeElement !== spotifyVolume) {
    spotifyVolume.value = device.volume_percent;
  }

  // Aktuell laufende Playlist im Auswahlfeld anzeigen
  const contextUri = playback.context && playback.context.uri;
  if (contextUri && [...spotifyPlaylists.options].some((option) => option.value === contextUri)) {
    spotifyPlaylists.value = contextUri;
  }
}

function renderSpotify() {
  if (!spotifyAvailable) {
    spotifySetup.hidden = true;
    spotifyPlayer.hidden = true;
    setSpotifyStatus("Spotify funktioniert nur, wenn die Seite als Chrome-Erweiterung geladen ist.");
    return;
  }
  spotifySetup.hidden = Boolean(spotifyTokens);
  spotifyPlayer.hidden = !spotifyTokens;
  spotifyRedirect.textContent = redirectUri;
  spotifyClientId.value = load("spotifyClientId", "");
  renderPlayback();
}

// Führt eine Spotify-Aktion aus und zeigt Fehler verständlich an
async function runSpotify(action) {
  try {
    await action();
  } catch (error) {
    if (error.reason === "PREMIUM_REQUIRED") {
      setSpotifyStatus("Zum Steuern der Wiedergabe wird Spotify Premium benötigt.");
    } else {
      setSpotifyStatus(error.message || "Spotify ist gerade nicht erreichbar.");
    }
  }
}

/* ---------- Bedienung ---------- */

spotifyConnect.addEventListener("click", () => runSpotify(connectSpotify));

spotifyLogout.addEventListener("click", () => {
  disconnectSpotify();
  setSpotifyStatus("");
});

spotifyRedirect.addEventListener("click", () => {
  navigator.clipboard.writeText(redirectUri).then(() => setSpotifyStatus("Redirect-URI kopiert."));
});

spotifyToggle.addEventListener("click", () =>
  runSpotify(async () => {
    if (playback && playback.is_playing) {
      await playerCommand("PUT", "/me/player/pause");
    } else if ((!playback || !playback.item) && spotifyPlaylists.value) {
      // Nichts zum Fortsetzen da: gewählte Playlist starten
      await playerCommand("PUT", "/me/player/play", { context_uri: spotifyPlaylists.value });
    } else {
      await playerCommand("PUT", "/me/player/play");
    }
  })
);

spotifyNext.addEventListener("click", () => runSpotify(() => playerCommand("POST", "/me/player/next")));

spotifyPrev.addEventListener("click", () => runSpotify(() => playerCommand("POST", "/me/player/previous")));

spotifyPlaylists.addEventListener("change", () => {
  if (!spotifyPlaylists.value) return;
  runSpotify(() => playerCommand("PUT", "/me/player/play", { context_uri: spotifyPlaylists.value }));
});

spotifyVolume.addEventListener("change", () =>
  runSpotify(() => playerCommand("PUT", `/me/player/volume?volume_percent=${spotifyVolume.value}`))
);

/* ---------- Start ---------- */

renderSpotify();

if (spotifyAvailable && spotifyTokens) {
  runSpotify(async () => {
    await loadPlaylists();
    await refreshPlayback();
  });
}

// Laufenden Titel regelmäßig aktualisieren, solange der Tab sichtbar ist
setInterval(() => {
  if (spotifyAvailable && spotifyTokens && !document.hidden) {
    runSpotify(refreshPlayback);
  }
}, SPOTIFY_POLL_SECONDS * 1000);

// In einem anderen Tab verbunden oder getrennt
window.addEventListener("storage", (event) => {
  if (event.key !== "spotifyTokens") return;
  spotifyTokens = load("spotifyTokens", null);
  renderSpotify();
  if (spotifyAvailable && spotifyTokens && !playlistsLoaded) {
    runSpotify(loadPlaylists);
  }
});

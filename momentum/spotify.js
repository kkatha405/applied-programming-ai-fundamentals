/* ============================================================
   2. Spotify – controls the Spotify desktop app
   (uses load/save from script.js)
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

// chrome.identity only exists when the page is loaded as an extension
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
  const error = new Error(message || `Spotify error (${status})`);
  error.status = status;
  error.reason = reason;
  return error;
}

/* ---------- Sign-in (OAuth with PKCE, no client secret) ---------- */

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
    throw spotifyError(response.status, "TOKEN", "Signing in to Spotify failed.");
  }
  const data = await response.json();
  spotifyTokens = {
    accessToken: data.access_token,
    // When refreshing, Spotify does not always send a new refresh token
    refreshToken: data.refresh_token || (spotifyTokens && spotifyTokens.refreshToken),
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  save("spotifyTokens", spotifyTokens);
}

async function connectSpotify() {
  const clientId = spotifyClientId.value.trim();
  if (!clientId) {
    setSpotifyStatus("Please enter the Client ID first.");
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
    throw spotifyError(0, "DENIED", "Spotify did not grant access.");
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
  // Another tab may already have refreshed the token
  spotifyTokens = load("spotifyTokens", spotifyTokens);
  if (!spotifyTokens) {
    throw spotifyError(401, "NOT_CONNECTED", "Not connected to Spotify.");
  }
  if (Date.now() > spotifyTokens.expiresAt - 60000) {
    try {
      await requestSpotifyToken({ grant_type: "refresh_token", refresh_token: spotifyTokens.refreshToken });
    } catch (error) {
      disconnectSpotify();
      throw spotifyError(401, "EXPIRED", "Session expired – please reconnect.");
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
    // Some player endpoints reply without JSON
  }

  if (response.status === 401) {
    disconnectSpotify();
    throw spotifyError(401, "EXPIRED", "Session expired – please reconnect.");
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

// Sends a command to the player. If no device is active,
// the Spotify desktop app is targeted directly.
async function playerCommand(method, path, body) {
  try {
    await spotifyApi(method, path, body);
  } catch (error) {
    if (error.status !== 404) throw error;
    const device = await findDevice();
    if (!device) {
      throw spotifyError(404, "NO_DEVICE", "Open the Spotify app on your computer.");
    }
    const separator = path.includes("?") ? "&" : "?";
    await spotifyApi(method, `${path}${separator}device_id=${encodeURIComponent(device.id)}`, body);
  }
  setSpotifyStatus("");
  // Spotify needs a moment before the new state can be read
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

/* ---------- Display ---------- */

function renderPlayback() {
  const item = playback && playback.item;
  spotifyToggle.textContent = playback && playback.is_playing ? "⏸" : "▶";

  if (!item) {
    spotifyTitle.textContent = "Nothing playing";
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

  // Show the currently playing playlist in the dropdown
  const contextUri = playback.context && playback.context.uri;
  if (contextUri && [...spotifyPlaylists.options].some((option) => option.value === contextUri)) {
    spotifyPlaylists.value = contextUri;
  }
}

function renderSpotify() {
  if (!spotifyAvailable) {
    spotifySetup.hidden = true;
    spotifyPlayer.hidden = true;
    setSpotifyStatus("Spotify only works when the page is loaded as a Chrome extension.");
    return;
  }
  spotifySetup.hidden = Boolean(spotifyTokens);
  spotifyPlayer.hidden = !spotifyTokens;
  spotifyRedirect.textContent = redirectUri;
  spotifyClientId.value = load("spotifyClientId", "");
  renderPlayback();
}

// Runs a Spotify action and shows errors in plain language
async function runSpotify(action) {
  try {
    await action();
  } catch (error) {
    if (error.reason === "PREMIUM_REQUIRED") {
      setSpotifyStatus("Controlling playback requires Spotify Premium.");
    } else {
      setSpotifyStatus(error.message || "Spotify is not reachable right now.");
    }
  }
}

/* ---------- Controls ---------- */

spotifyConnect.addEventListener("click", () => runSpotify(connectSpotify));

spotifyLogout.addEventListener("click", () => {
  disconnectSpotify();
  setSpotifyStatus("");
});

spotifyRedirect.addEventListener("click", () => {
  navigator.clipboard.writeText(redirectUri).then(() => setSpotifyStatus("Redirect URI copied."));
});

spotifyToggle.addEventListener("click", () =>
  runSpotify(async () => {
    if (playback && playback.is_playing) {
      await playerCommand("PUT", "/me/player/pause");
    } else if ((!playback || !playback.item) && spotifyPlaylists.value) {
      // Nothing to resume: start the selected playlist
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

// Refresh the current track regularly while the tab is visible
setInterval(() => {
  if (spotifyAvailable && spotifyTokens && !document.hidden) {
    runSpotify(refreshPlayback);
  }
}, SPOTIFY_POLL_SECONDS * 1000);

// Connected or disconnected in another tab
window.addEventListener("storage", (event) => {
  if (event.key !== "spotifyTokens") return;
  spotifyTokens = load("spotifyTokens", null);
  renderSpotify();
  if (spotifyAvailable && spotifyTokens && !playlistsLoaded) {
    runSpotify(loadPlaylists);
  }
});

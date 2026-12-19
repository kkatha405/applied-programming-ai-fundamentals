# Momentum Dash replica

A Chrome extension that replaces the browser's new-tab page with a calm personal dashboard, inspired by [Momentum Dash](https://momentumdash.com).

![Momentum new-tab page](docs/screenshot.png)

## Purpose

Every new tab shows the time, a greeting and a full-screen nature photo, plus a few small productivity tools:

1. **Nature images**: change automatically every 30 seconds with a cross-fade, or on demand with "Change image".
2. **Google search**: a search box under the clock; Enter searches Google.
3. **Timer**: presets for 15 min, 30 min and 1 hr, or any number of minutes; start, pause and reset. It keeps running when the tab is closed.
4. **Spotify**: controls the Spotify desktop app (choose a playlist, play/pause, previous/next, volume) and shows the current track.
5. **To-do list**: every task can get a due date and time. Overdue tasks and tasks due today are highlighted.
6. **Notes**: capture quick thoughts; Enter saves.

## Data collection

- **Background images** are loaded from Unsplash (`images.unsplash.com`). The photo IDs are listed in `script.js`.
- **Spotify data** (playlists, current track, playback state) comes from the [Spotify Web API](https://developer.spotify.com/documentation/web-api). The extension signs in with OAuth 2.0 *Authorization Code with PKCE* through `chrome.identity.launchWebAuthFlow`. PKCE needs no client secret, so none exists in the code.
- **Tasks, notes and timer settings** are typed in by the user.
- The extension collects no analytics and sends no user data anywhere except to Spotify, and only to control playback.

## Data persistence

| What | Where | Why |
|------|-------|-----|
| Tasks, notes, timer state | Browser `localStorage` (keys `todos`, `notes`, `timer`) | Survive closing the browser; every new tab reads the same data. Tabs stay in sync through the `storage` event. |
| Spotify Client ID and tokens | Browser `localStorage` (keys `spotifyClientId`, `spotifyTokens`) | The user does not have to sign in again in every tab; the access token is refreshed automatically. |

Nothing is stored on a server or in the repository. Removing the extension deletes its data.

## User interaction

Open a new tab after installing the extension:

- Type in the search box and press Enter to search Google.
- Click a timer preset or type a number of minutes, then press **Start**. The panel flashes when time is up.
- Add a task in the to-do panel and optionally pick a due date and time. Tick a task to complete it, and use **Clear completed** to remove done tasks.
- Type a note and press Enter (Shift+Enter adds a new line).
- Click **↻ Change image** for the next photo.
- Spotify: follow the one-time setup below, then use the player panel at the bottom left.

## Setup

**Requirements:** Google Chrome or Microsoft Edge (any Chromium browser). There are no dependencies and no build step. Spotify control is optional and needs a Spotify Premium account.

1. Clone the repository and find the `momentum/` folder.
2. Open `chrome://extensions` in Chrome (in Edge: `edge://extensions`).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `momentum/` folder.
5. Open a new tab.

After changing the code, click the reload icon of the extension on `chrome://extensions`.

**Optional Spotify setup (one time):**

1. In a new tab, click the **redirect URI** shown in the Spotify panel to copy it.
2. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and choose **Create app**. Paste the redirect URI, tick **Web API** and save.
3. Copy the app's **Client ID**, paste it into the Spotify panel and click **Connect to Spotify**.
4. Keep the Spotify desktop app open so there is a device to control.

The redirect URI depends on the extension ID, which changes if the folder is loaded from a different location. In that case, add the new URI in the Spotify dashboard.

**Configuration:** images and the change interval are set in `IMAGES` and `IMAGE_INTERVAL_SECONDS` in `script.js`.

| File | Role |
|------|------|
| `manifest.json` | Manifest V3: replaces the new-tab page, requests the `identity` permission and access to the two Spotify hosts |
| `newtab.html` | Page layout |
| `style.css` | Design: frosted-glass panels, responsive layout |
| `script.js` | Storage helpers, background images, timer, clock and greeting |
| `planner.js` | To-do list with deadlines and notes |
| `spotify.js` | Spotify sign-in (PKCE) and player controls |

## Learning

- **What a browser extension is, and why it is useful.** Before this project I did not know what a Chrome extension really is. Building one showed me how useful it can be to adapt my own tools: the new tab now helps me structure my day, remember tasks and deadlines, and get less distracted, because I decide what I see first when I open the browser.
- **Challenge: signing in to Spotify without exposing a secret.** A normal OAuth sign-in needs a client secret, but a secret must never sit in browser code, where anyone can read it. The solution was the *PKCE* flow: the extension creates a random verifier, sends only its SHA-256 hash to Spotify, and later proves that it owns the verifier. This way no secret is needed at all.
- **Challenge: a timer that keeps running when the tab is closed.** My first idea, counting down every second inside the page, stops as soon as the tab closes. Instead, the timer stores the moment it *ends* (`endAt`) and calculates the remaining time from the clock. As a bonus, every open tab shows the same timer.

## Limitations and assistance

- **Limitations:** Spotify control requires Spotify Premium and an open Spotify desktop app. Spotify tokens are kept in `localStorage`, which is acceptable for a personal, unpacked extension but would need more protection in a published one. Background images need an internet connection. There is no settings page, so images and intervals are changed in the code. There are no automated tests.
- **External sources:** photos from [Unsplash](https://unsplash.com) (Unsplash License), the [Spotify Web API](https://developer.spotify.com/documentation/web-api), and the design idea from Momentum Dash. No third-party code libraries are used.
- **AI assistance:** Claude (Anthropic) was used as a coding assistant while building the features, and later to translate the user interface and comments from German to English, restructure the repository, write this README and run the publication audit (see [AUDIT.md](AUDIT.md)).

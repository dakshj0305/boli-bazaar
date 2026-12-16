# Boli Bazaar — Android multiplayer auction game

Boli Bazaar is an Expo / React Native game with a separate Socket.IO server. The app supports private 5-character rooms for 2–6 players. The server is authoritative for turns, bids, budgets and scoring.

## Important: worldwide multiplayer

A phone cannot reach a laptop's private address (such as `10.x.x.x` or `192.168.x.x`) over the public internet. To play with friends on different networks, deploy the `server/` workspace to a public Node host and build the Android app with that host's **HTTPS** URL.

This repository includes `render.yaml` for a Render deployment. The server supports both Socket.IO polling and WebSocket upgrade. The app starts with polling and upgrades to WebSocket when available.

### 1. Deploy the multiplayer server

1. Put this project in a GitHub repository (do not upload `node_modules`, `.env`, or APK files).
2. In Render, choose **New → Blueprint**, connect the repository and deploy the `render.yaml` blueprint.
3. Wait for the service to become **Live**.
4. Open `https://YOUR-SERVICE.onrender.com/health`. It should return JSON with `"ok": true`.
5. Copy the service's HTTPS origin, for example `https://boli-bazaar-server.onrender.com` (do not add `/health`).

The included Render free plan is suitable for a prototype, but free services can sleep when idle. The first connection after sleep may take time. Active room state is currently held in memory and is lost if the service restarts or is redeployed. For dependable ongoing competition, use an always-on paid instance and add persistent storage before public launch.

### 2. Set the public server URL for the Android build

Edit `eas.json`. Replace:

`https://REPLACE-WITH-YOUR-RENDER-SERVICE.onrender.com`

with the exact HTTPS origin from your Render service in the `preview.env.EXPO_PUBLIC_SERVER_URL` value.

For local Expo development, create a `.env` file from `.env.example` and put the same public HTTPS origin in it. Do not use your laptop's private IP for the worldwide build.

### 3. Build the Android APK

Install Node.js 20 or newer and run these commands in the project folder:

```powershell
npm install
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

When EAS finishes, open the build page, download the APK and install it on your Android phone. Share that same APK with friends. All players must use an app build configured with the same public server URL.

### 4. Run locally (same Wi-Fi only)

For local development, set `.env` to your laptop's current LAN IP, then run:

Terminal 1:

```powershell
npm run server
```

Terminal 2:

```powershell
npx expo start
```

A local-LAN build uses HTTP and has Android cleartext traffic enabled for development. For worldwide play, use HTTPS as described above.

## Game rules

- 2–6 players, private room code, ₹300 starting budget each.
- Ten randomly selected lots per match.
- Turn-based bidding. Minimum raise is ₹5 below ₹100 and ₹10 from ₹100 onward.
- The server owns the hidden values and only reveals the final scores when the match ends.
- The game is skill-based: manage your budget and decide which lots are worth winning.

## Project checks

```powershell
npm install
npm run test:server
npm run build --workspace server
```

## Known prototype limitations

- Rooms and match state are stored in server memory; a restart clears them.
- No player accounts, ranked matchmaking, chat, anti-cheat rating history, moderation tools, push notifications, or persistent leaderboard yet.
- The Render free tier can sleep when idle.
- The bundle identifier is still `com.example.bolibazaar`; replace it with an identifier you own before a store release.

Do not treat this prototype as production-ready until persistence, authentication, rate limiting, abuse reporting, monitoring and recovery are added.

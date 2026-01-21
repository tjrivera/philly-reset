# Reset

Philadelphia-first civic engagement mobile app built with Expo + React Native.

## Basics

- Voice-first onboarding using the OpenAI Realtime API (WebRTC on native devices).
- Structured profile draft, issue selection, and organization matching.
- Personalized feed of actions and updates from local orgs.
- Cloudflare Worker mints ephemeral Realtime tokens (no API keys on device).

## Tech stack

- Expo + React Native + TypeScript
- expo-router for navigation
- react-native-webrtc for Realtime voice
- Cloudflare Workers for token minting

## Project structure

```
app/
  (tabs)/            # User-facing screens
  api/               # Edge-safe routes
components/
hooks/
lib/
  realtime/          # Realtime voice + tools
  audio/             # Audio session handling
constants/
workers/
  api/               # Cloudflare Worker for API endpoints
```

## Local setup

```sh
pnpm install
pnpm start
```

Voice onboarding uses native WebRTC, so Expo Go will not work. Create a dev client:

```sh
npx expo prebuild
npx expo run:ios
# or
npx expo run:android
```

Set the API base URL for token minting:

```
EXPO_PUBLIC_API_BASE_URL=https://your-worker-url.workers.dev
```

## Cloudflare Worker (API)

The worker lives in `workers/api` and exposes:

```
POST /api/realtime/client-secret
POST /api/profile/extract
GET|POST|PATCH /api/profile
GET|POST /api/matches
GET|POST /api/follows
DELETE /api/follows/:orgId
GET /api/feed
```

`/api/feed` accepts optional query params: `issueTags`, `orgIds`, `types` (comma-delimited).
`/api/profile` expects a `userId` query param for GET and JSON body for POST/PATCH.

### Deploy with Wrangler

```sh
cd workers/api
wrangler login
wrangler secret put OPENAI_API_KEY
wrangler deploy
```

Optional env vars in `wrangler.toml`:

- `REALTIME_MODEL` (default: `gpt-realtime`)
- `REALTIME_EXPIRES_IN` (seconds, default: `600`)
- `PROFILE_MODEL` (default: `gpt-4o-mini`)
- `ALLOWED_ORIGINS` (comma-delimited for CORS)

After deploy, set `EXPO_PUBLIC_API_BASE_URL` in the mobile app to the worker URL.

## ETL worker (org discovery stub)

The ETL worker lives in `workers/etl` and runs on a cron schedule to seed org data
into D1. It currently uses mocked extract/transform/load functions.

```sh
cd workers/etl
wrangler deploy
```

ETL env vars in `workers/etl/wrangler.toml`:

- `ETL_ENABLED` (`true` or `false`)
- `ETL_DRY_RUN` (`true` to skip writes)

### D1 setup (follows persistence)

Create a D1 database and apply migrations:

```sh
cd workers/api
wrangler d1 create reset-app
pnpm drizzle-kit generate --config ./drizzle.config.ts
wrangler d1 migrations apply reset-app --remote
```

Update `workers/api/wrangler.toml` with the generated `database_id`.

## Notes

- Voice onboarding is native-only. Web fallback is not supported.
- Do not store raw audio; only store transcript summaries if needed.

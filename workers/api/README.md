# API worker

Cloudflare Worker that mints OpenAI Realtime client secrets, extracts profiles, and serves matching + feed data.

## Environment bindings

- `OPENAI_API_KEY` (secret): OpenAI API key with access to Realtime.
- `REALTIME_MODEL` (optional): Model to lock sessions to. Defaults to `gpt-realtime`.
- `REALTIME_EXPIRES_IN` (optional): Token expiry in seconds (10-7200). Defaults to `600`.
- `PROFILE_MODEL` (optional): Model for profile extraction (default: `gpt-4o-mini`).
- `ALLOWED_ORIGINS` (optional): Comma-delimited list of allowed browser origins for CORS.
- `DB` (D1 binding): Stores follows, selected actions, saved profiles, and org data.

## D1 setup

```sh
wrangler d1 create reset-app
pnpm drizzle-kit generate --config ./drizzle.config.ts
wrangler d1 migrations apply reset-app --remote
```

Update `workers/api/wrangler.toml` with the generated `database_id`.

## Local dev

```sh
wrangler dev --env local
```

## Deploy

```sh
wrangler deploy
```

Endpoints:

- `POST /api/realtime/client-secret`
- `POST /api/profile/extract`
- `GET|POST|PATCH /api/profile`
- `GET|POST /api/matches`
- `GET|POST /api/follows`
- `DELETE /api/follows/:orgId?userId=...`
- `GET /api/feed`

`/api/follows` expects a `userId` (query param for GET, JSON body for POST).
`/api/profile` expects a `userId` (query param for GET, JSON body for POST/PATCH).
`/api/feed` supports optional query params: `issueTags`, `orgIds`, `types` (comma-delimited).

Org data is populated by the ETL worker in `workers/etl`.


Point the app to the deployed URL via `EXPO_PUBLIC_API_BASE_URL`.

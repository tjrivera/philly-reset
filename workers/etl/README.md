# ETL worker (stub)

Scheduled Cloudflare Worker that seeds organization data into D1.
This is a stub implementation with mocked extract/transform/load steps.

## Environment bindings

- `ETL_ENABLED` (optional): Toggle scheduled ETL runs (`true`/`false`).
- `ETL_DRY_RUN` (optional): Skip ETL writes when `true`.
- `DB` (D1 binding): Stores org data in the shared database.

## Schedule

Configured in `wrangler.toml` to run every 6 hours:

```
0 */6 * * *
```

## Local dev

```sh
wrangler dev --env local --test-scheduled
```

## Deploy

```sh
wrangler deploy
```

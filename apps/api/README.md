# Charge.pk API

TypeScript (Node 22) API server: Fastify, PostgreSQL + PostGIS (Drizzle ORM), Valkey.
The full design is in the **Charge.pk Backend Architecture & Security Plan** document.

## Run it locally

From the repository root:

```bash
npm install                      # installs every workspace
npm run db:up                    # Postgres + PostGIS and Valkey in Docker, bound to 127.0.0.1
cp apps/api/.env.example apps/api/.env
npm run keys:generate -w @charge-pk/api   # paste the 3 lines it prints into apps/api/.env
npm run db:migrate               # creates tables as the schema owner role
npm run api                      # http://127.0.0.1:4000, reloads on save
```

In development, OTP codes are **not sent by SMS**. They appear in the API log as `[DEV SMS, not sent]`.

## Commands (run with `-w @charge-pk/api` from the root, or inside `apps/api`)

| Command | What it does |
| --- | --- |
| `npm run dev` | Start with reload on save |
| `npm test` | Integration tests against the real local database and Valkey |
| `npm run typecheck` | TypeScript check |
| `npm run build` / `npm start` | Production bundle in `dist/`, then run it |
| `npm run db:generate` | Create a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (uses `DATABASE_MIGRATION_URL`) |
| `npm run keys:generate` | Print a new JWT signing key and OTP secret |

## Endpoints so far

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health/live`, `/health/ready` | none | Liveness and readiness (database and Valkey) |
| POST | `/v1/auth/otp/request` | none | Send a 6-digit login code to a +92 mobile number |
| POST | `/v1/auth/otp/verify` | none | Check the code; returns access token, refresh token and profile |
| POST | `/v1/auth/refresh` | none | Swap a refresh token for a new pair (single use) |
| POST | `/v1/auth/logout` | Bearer | Sign this device out immediately |
| GET / PATCH | `/v1/me` | Bearer | Read or update your own profile (name, email, city, language only) |
| PUT | `/v1/me/roles` | Bearer | Choose driver, host or both |
| GET | `/v1/me/sessions` | Bearer | Your signed-in devices |
| DELETE | `/v1/me/sessions/:sessionId` | Bearer | Sign one of your devices out |

Request and response shapes are Zod schemas in `packages/shared`, used by both the API and the app.

## Security rules for anyone changing this code

1. **Identity comes only from the access token.** Never accept a user id, host id or driver id from the body or URL to decide who is acting.
2. **Every query on a user-owned record filters by the owner** in the SQL itself (see `DELETE /v1/me/sessions/:id`). A record that belongs to someone else is answered as 404.
3. **Request schemas are strict.** Unknown fields are rejected. Add a field to a schema only if the user is allowed to set it.
4. **Never log secrets or personal data.** Mask phone numbers with `maskPhone`; never log codes, tokens, CNIC numbers or document contents.
5. **Write an audit entry** (`writeAudit`) for logins, account changes, admin actions and anything involving money or identity documents. Record field names, not values.
6. **Money is integer paisa** (`packages/shared/src/money.ts`). No floating-point PKR anywhere.
7. **The API connects as `charge_app`**, which cannot change the schema or edit the audit log. Migrations run separately as the owner role.
8. **Add a test** for each new endpoint that tries to read or change another user's data.

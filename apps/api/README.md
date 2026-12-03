# Charge.pk API

TypeScript (Node 22) API server: Fastify, PostgreSQL + PostGIS (Drizzle ORM), Valkey.
The full design is in the **Charge.pk Backend Architecture & Security Plan** document.

## Run it locally

From the repository root:

```bash
npm install                      # installs every workspace
npm run db:up                    # Postgres + PostGIS and Valkey in Docker, bound to 127.0.0.1
cp apps/api/.env.example apps/api/.env
npm run keys:generate -w @charge-pk/api   # paste the 4 lines it prints into apps/api/.env (signing key, key id, OTP secret, data encryption key)
npm run db:migrate               # creates tables as the schema owner role
npm run db:seed -w @charge-pk/api        # optional: the first seven listings and their hosts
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
| `npm run db:seed` | Development only: add demo hosts and 7 live demo chargers |
| `npm run staff:grant -- <phone> <reviewer\|admin\|none>` | Give or remove Charge.pk staff permission. Reviewers handle listings, disputes, reports and support; admins also payouts and accounts. Not possible through the API |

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
| GET | `/v1/chargers` | Bearer | Search live chargers: near a point (nearest first) and by city, connector, power, price, solar, availability, instant book or text |
| GET | `/v1/chargers/:id` | Bearer | A live charger's page (approximate location only) |
| GET / POST | `/v1/host/chargers` | Bearer, host | Your listings; submit a new one (it goes to review) |
| GET / PATCH / DELETE | `/v1/host/chargers/:id` | Bearer, host | Read, edit or archive your listing |
| POST | `/v1/host/chargers/:id/submit` | Bearer, host | Resubmit after a reviewer asked for changes |
| PUT / DELETE | `/v1/host/chargers/:id/blocked-dates/:day` | Bearer, host | Close or reopen a date |
| GET | `/v1/admin/chargers`, `/v1/admin/chargers/:id` | Bearer, staff | Review queue (oldest first) and full listing with the host's contact |
| POST | `/v1/admin/chargers/:id/review` | Bearer, staff | Approve, request changes (with notes per field) or reject |
| POST | `/v1/admin/chargers/:id/suspend`, `.../reinstate` | Bearer, staff | Take a live listing down, or put it back |
| POST | `/v1/chargers/:id/report` | Bearer | Report a listing (one open report per person) |
| GET | `/v1/chargers/:id/availability` | Bearer | Opening hours, closed dates and taken times (no booking details) |
| POST / GET | `/v1/files`, `/v1/files/:id` | Bearer | Upload an image (body is the JPEG/PNG/WebP itself, `?purpose=`); listing photos and avatars are served by id, documents only to their owner and staff |
| GET / POST / PATCH / DELETE | `/v1/vehicles`, `/v1/vehicles/:id`, `.../default` | Bearer | Your cars (one default) |
| POST | `/v1/bookings/quote` | Bearer | Price of a slot, checked against hours, closed dates and other bookings |
| POST / GET | `/v1/bookings`, `/v1/bookings/:id` | Bearer | Book (instant or request); your bookings as `?role=driver` or `host`. The driver gets the exact address 2 hours before an accepted booking starts (`accessFrom` says when). Drivers with 3 late cancellations or no-shows in 30 days can only send requests |
| POST | `/v1/bookings/:id/approve`, `/reject`, `/cancel` | Bearer | Host decides; either side cancels (driver refund rule: 100% until 2 h before, then 50%) |
| POST | `/v1/bookings/:id/start`, `/finish` | Bearer | Charging session: start and end meter readings (kWh); `finish` produces the final bill |
| POST | `/v1/bookings/:id/confirm-readings` | Bearer | The side that did not enter the end reading confirms the readings. Without a report they stand after 24 hours, except readings above what the charger can deliver in that time, which need a confirmation |
| GET | `/v1/sessions/active` | Bearer | The driver's session in progress |
| POST | `/v1/bookings/:id/review`, `/v1/reviews/:id/reply` | Bearer | Driver rates a completed booking; the host replies once |
| GET / POST | `/v1/bookings/:id/messages`, `.../messages/read` | Bearer | Chat between the booking's driver and host |
| GET / POST | `/v1/disputes` | Bearer | Report a problem with a booking |
| POST | `/v1/support/requests` | Bearer | Message support (including account deletion) |
| GET / POST | `/v1/notifications`, `/v1/notifications/read` | Bearer | In-app notifications |
| GET | `/v1/host/earnings` | Bearer, host | Earnings from completed sessions, payout account (masked) and payouts. Only settled sessions (readings confirmed, no open report) can be withdrawn; the rest is `awaitingConfirmationPaisa` |
| PUT / POST | `/v1/host/payout-account`, `/v1/host/payouts` | Bearer, host | Set where payouts go (encrypted at rest); request a payout |
| GET | `/v1/admin/summary` | Bearer, staff | Who you are and how many items wait in each queue |
| GET / POST | `/v1/admin/disputes`, `/v1/admin/disputes/:id` | Bearer, staff | Dispute queue (`?status=open`), with the booking and both people; look into, resolve or reject (a note goes to whoever opened it) |
| POST | `/v1/admin/bookings/:id/readings` | Bearer, admin | Confirm or correct a finished session's meter readings (with a note to both sides); the bill is worked out again. Not for bookings you are part of |
| GET / POST | `/v1/admin/listing-reports`, `.../:id` | Bearer, staff | Listing reports; close with a note to the reporter |
| GET / POST | `/v1/admin/support-requests`, `.../:id` | Bearer, staff | Support requests; the reply reaches the user as a notification |
| GET | `/v1/admin/users?q=`, `/v1/admin/users/:id` | Bearer, staff | Find accounts by phone (any format) or name; one account with activity counts |
| GET / POST | `/v1/admin/payouts`, `/v1/admin/payouts/:id` | Bearer, admin | Payout queue; mark sending, paid (with the transaction reference) or rejected (back to the host's balance) |
| GET | `/v1/admin/payouts/:id/destination` | Bearer, admin | The full account number to send money to. Every view is audited |
| POST | `/v1/admin/users/:id/status` | Bearer, admin | Suspend (signs out everywhere, hides listings) or reactivate. Not for staff accounts |
| POST | `/v1/admin/users/:id/delete` | Bearer, admin | Delete an account on request (type the phone number to confirm). Removes personal data, cancels upcoming bookings, keeps past bookings without the name; the number can sign up again |

Try them by hand with [requests.http](requests.http) (VS Code REST Client).

### Booking and money rules

- **The server prices everything** (`src/modules/bookings/pricing.ts`), in integer paisa. Prices are copied into the booking when it is made.
- **Bill** = bay (booked hours x bay rate) + energy (end meter - start meter, x energy rate) + overstay (each started half hour after a 15-minute grace period, at half the hourly overstay rate). The driver pays the bill; Charge.pk keeps 12% (`COMMISSION_BPS`) and the host gets the rest.
- **No double booking:** a database exclusion constraint stops two live bookings overlapping on a charger (including the host's buffer) or for one driver.
- **Online payments are not live:** the chosen method is recorded and `paymentStatus` is `not_charged`; refunds are recorded, not paid.
- **Bookings expire** if the host does not answer before the start, and become `no_show` if no session starts before the end.

### Charger listing rules

- **Review first.** A new listing is `submitted`; drivers see it only once staff approve it. Staff can ask for changes (the host edits and resubmits) or reject. They cannot review their own listings.
- **Privacy.** Drivers only ever get `approxLocation`: a point 150 to 350 m from the charger, chosen once and stored (a database trigger keeps it 100 to 500 m away). Street, house number, exact location and access instructions are only in the owner's and reviewers' views.
- **No bait-and-switch.** On a live listing, prices, hours, description and pausing can change at any time; location and hardware cannot (`409 listing_locked`).
- **Limits.** 20 listings per host, 5 new ones per day. Specs that cannot exist (such as 50 kW over AC) are refused before review.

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

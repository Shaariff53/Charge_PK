# Charge.pk staff console

A small web app for the Charge.pk team. It runs on the same API as the mobile app (`/v1/admin/...`).

| Page | Who | What you do there |
| --- | --- | --- |
| Overview | all staff | How many items wait in each queue |
| Listings | all staff | Review new listings: documents, photos, the exact address. Approve, ask for changes (with a note per field), reject; suspend or reinstate a live listing |
| Disputes | all staff | Problems with a booking, with the meter readings (who entered them, what the charger could deliver) and both people's contacts. Look into it, then resolve or close with a note to whoever reported it. Admins confirm or correct the readings, which works out the bill again |
| Listing reports | all staff | Reports about a listing. Close with a note to the reporter |
| Support | all staff | Reply to support requests. Admins delete accounts from deletion requests |
| Payouts | admins | See the full account number (audited), send the money by hand, then record the transaction reference, or reject |
| Accounts | all staff (actions: admins) | Find people by phone or name; suspend, reactivate or delete an account |

Every decision is written to the API's audit log with the staff member's id.

## Run it locally

1. Start the API (see [apps/api/README.md](../api/README.md)). Its `CORS_ORIGINS` must include `http://localhost:5173` (it does in `.env.example`).
2. Sign in to the mobile app once with the number you will use, then give it staff permission:

   ```bash
   npm run staff:grant -w apps/api -- 0300 1234567 admin     # or reviewer
   ```

3. Start the console:

   ```bash
   cp apps/admin/.env.example apps/admin/.env
   npm run admin                    # from the repository root: http://localhost:5173
   ```

Sign in with the same number and the SMS code (in development the code appears in the API's terminal).

## Security

- **Only staff get in.** A number without staff permission is refused and its new session is revoked. The API answers 404 to non-staff for every admin route.
- **Tokens:** the access token is kept in memory only; the refresh token in `sessionStorage`, so closing the tab signs you out. You are also signed out after 30 minutes without activity.
- **Private images** (identity documents, dispute photos) are fetched with your token and shown from `blob:` URLs that are freed when you leave the page. Nothing is cached: the API sends `Cache-Control: no-store`.
- **Production builds** get a strict Content Security Policy in `index.html` (scripts and styles from this site only; network and images only from this site and the API). `public/_headers` adds `frame-ancestors 'none'`, HSTS and other headers on Cloudflare Pages or Netlify. `VITE_API_URL` must be `https` in a production build.
- Host it on a separate subdomain (for example `staff.charge.pk`) and add that origin to the API's `CORS_ORIGINS`. Consider putting it behind Cloudflare Access as a second gate.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 5173 |
| `npm run build` | Typecheck, then build to `dist/` |
| `npm run preview` | Serve the built `dist/` on port 5173 |
| `npm run typecheck` | TypeScript check |

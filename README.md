# FINEDUCATION FINANCE APP

Static PWA frontend with existing Firebase Authentication / Firestore admin features, plus Firebase Cloud Functions for cached dashboard data.

## What was added

- Five Home tabs: Calculators, Market Rates, Mandi Rates, Weather and Trains.
- Browser-side Income Tax, SIP, EMI / Loan and FD calculators with live results, charts and year-wise tables.
- NIFTY 50 / SENSEX ticker delayed by approximately 15 minutes.
- Daily approximate gold and silver INR rates using USD spot prices and Frankfurter USD/INR conversion.
- Admin-entered city-wise petrol and diesel prices.
- Agmarknet mandi rates from data.gov.in with dependent filters and per-quintal / per-kg values.
- Open-Meteo city weather lookup with 30-minute cache.
- Official NTES and IRCTC links only; no PNR, live train-status or seat-availability API.
- Privacy policy page.

Existing Products, About / Professional Profile, Admin Login, referral tracking, leads, commissions, WhatsApp enquiry and PWA navigation are retained.

## Repository structure

- `index.html`, `app-ui.css`, `service-worker.js`, `manifest.json`: existing PWA and updated Home experience.
- `home-dashboard.js`: dashboard interactions and browser calculator rendering.
- `functions/calculators.js`: shared formulas and centralized FY 2026-27 tax settings.
- `functions/index.js`: Firebase HTTPS API and scheduled jobs.
- `functions/package.json`: Node 22 Cloud Functions dependencies.
- `tests/calculators.test.js`: calculator unit tests.
- `firebase.json`, `.firebaserc`, `firestore.indexes.json`: Firebase deployment configuration.

## Environment variables and secrets

Firebase project: `fineducation-finance-app-86376`. Functions region: `asia-south1`.

Required server secret:
- `DATA_GOV_IN_API_KEY`: free API key from data.gov.in, used only by the Agmarknet scheduled job.

The server checks the Admin UID before privileged operations. Configure `ADMIN_UID` in the Functions environment as described below; no fallback UID is embedded in server source.

No provider key is needed for Yahoo Finance's public chart endpoint, Gold API, Frankfurter or Open-Meteo. Do not put provider credentials in frontend JavaScript.

Set the secret:

```bash
firebase login
firebase use fineducation-finance-app-86376
firebase functions:secrets:set DATA_GOV_IN_API_KEY
```

## Scheduled jobs

All schedules use `Asia/Kolkata`.

| Job | Schedule | Behaviour |
|---|---|---|
| `marketTickerJob` | Every minute | Runs only Monday–Friday, 09:15–15:30 IST. Selects a quote approximately 15 minutes behind; outside market hours the last saved close remains. |
| `dailyMetalsJob` | Daily, 07:15 | Gets XAU/XAG USD spot prices and converts to INR per 10 grams using Frankfurter. |
| `dailyMandiJob` | Daily, 07:45 | Reads data.gov.in Agmarknet records and saves rate rows plus filter lookups. |
| Weather | On city search | Fetches Open-Meteo and caches the result for 30 minutes. |
| Fuel prices | Admin entry | Admin enters city-wise petrol and diesel rates once per day. |

Firebase creates Cloud Scheduler jobs when scheduled functions are deployed. Scheduled functions require the project to be on the Blaze billing plan and Cloud Scheduler API enabled. Google documents a no-charge allowance for up to three scheduler jobs per Google account; function, Firestore and network usage remain subject to Google Cloud quotas and pricing.

## Run tests

Use Node.js 22:

```bash
node --test tests/calculators.test.js
node --check home-dashboard.js
node --check functions/index.js
```

Or from `functions/`:

```bash
npm install
npm test
```

## Deploy

The repository has a `CNAME` for `fineducationinstitute.online`, indicating that the existing static PWA uses the custom-domain GitHub Pages setup. Frontend commits to `main` should flow through the repository's existing Pages publishing configuration; this change does not replace the website host.

Deploy the backend separately from the repository root:

```bash
npm --prefix functions install
firebase deploy --only firestore:indexes
firebase deploy --only functions
```

The frontend calls:

```
https://asia-south1-fineducation-finance-app-86376.cloudfunctions.net/api
```

Health check:

```bash
curl https://asia-south1-fineducation-finance-app-86376.cloudfunctions.net/api/health
```

After the Functions deployment and secret setup, sign in through the existing Admin tab and use **Daily City Fuel Prices**. Customers can search the city in Market Rates.

## Sources and data providers

- [Yahoo Finance chart endpoint](https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI) — public chart endpoint; unofficial and may rate-limit or change.
- [Gold API documentation](https://gold-api.com/docs) — free XAU/XAG spot prices.
- [Frankfurter API](https://frankfurter.dev/) — USD/INR conversion.
- [data.gov.in Agmarknet daily price resource](https://www.data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi) — requires a free API key.
- [Open-Meteo forecast API](https://open-meteo.com/en/docs) — free non-commercial API; attribution is required.
- [Firebase scheduled functions](https://firebase.google.com/docs/functions/schedule-functions).
- [Income Tax Department](https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1) and [Union Budget 2026–27](https://www.indiabudget.gov.in/) — tax rules should be checked against the applicable current law.

## Assumptions and limitations

- Existing Firebase Authentication and Firestore collections are retained. This change does not replace Firestore security rules.
- Firebase Authentication is the password-protected admin gate; only the configured admin UID can save fuel prices.
- Yahoo Finance's chart endpoint is unofficial. Last saved quotes are retained if refreshes fail.
- Gold and silver are global spot-price estimates converted from USD per troy ounce to INR per 10 grams, not local jeweller retail prices.
- Petrol and diesel prices are manually entered and are not independently verified.
- Mandi records may lag 2–3 days. The daily import is bounded to the first 20,000 records returned by the dataset API.
- Weather is requested by city and cached for 30 minutes. A last saved response is returned if a refresh fails.
- The FY 2026–27 tax calculator is a simplified salaried-individual estimate. Surcharge marginal relief, special-rate income, age-specific rules, exemptions and eligibility conditions can change final liability. Verify with official sources before filing or making a tax decision.
- No third-party website is scraped. No train PNR, live-running-status or seat-availability APIs are used.



## Admin identity configuration (required before enabling Admin APIs)

The Admin UID is no longer embedded as a fallback in server source. Admin-only Firebase Function routes fail closed with HTTP 503 until the deployment environment contains an explicit `ADMIN_UID`; a verified Firebase ID token whose UID differs from that value receives HTTP 403. Set `ADMIN_UID` to the intended Firebase Auth user UID in the Functions environment for project `fineducation-finance-app-86376` using the supported Firebase Functions environment configuration for the deployment. Do not commit the UID or credentials into source control. After setting it, deploy Functions and verify both the intended Admin account and a non-admin account. This single-Admin gate is an interim control, not the requested Admin/Staff/RM RBAC or MFA implementation.


## Customer phone OTP sign-in

The Customer Login uses a separate named Firebase Authentication app instance so customer sign-in does not trigger or alter the existing Admin email/password listener. It uses Firebase Phone Authentication with reCAPTCHA, validates Indian 10-digit mobile numbers, supports OTP verification/resend cooldown, and stores the optional display name in the Firebase Auth profile. Customer ID tokens are exposed separately as `window.getCustomerIdToken()`; the existing Admin token helper remains unchanged.

Before enabling production use in Firebase Console:
1. Enable **Phone** under Authentication > Sign-in method.
2. Add `fineducationinstitute.online` and any actual app host to Authentication > Settings > Authorized domains.
3. Configure SMS region policy for India and review Firebase SMS quotas/billing.
4. Test with Firebase fictional phone numbers before sending real SMS.
5. Configure `ADMIN_UID` in the deployed Functions environment before using Staff/RM role assignment. Role changes are server-checked against this configured Admin UID and recorded in `securityEvents`; users must sign in again to refresh custom claims.

The Customer profile screen currently saves the display name to Firebase Authentication only. A separate Firestore customer-profile collection is intentionally not exposed because the current Firestore rules deny all private client access. The API URL in `api-config.js` points to the Functions origin documented above; a source change does not deploy Functions or prove the live endpoint is healthy.


## F&O Market Watch (implementation in progress)

- The PWA includes a dedicated F&O Market Watch screen with All F&O, Gainers, Losers, F&O Gainers, F&O Losers, sector filter and search controls.
- The Firebase API includes `GET /market/fno`, which serves the last successfully synced NSE F&O equity-underlying universe from `publicData/fnoUniverse`.
- An authenticated Admin can trigger the first/early universe sync with `POST /market/fno/sync` under the API base URL (full path: `/admin/market/fno/sync`). Send the existing Admin Firebase ID token as `Authorization: Bearer <ID_TOKEN>`. The endpoint rejects non-Admin users and does not enable or fetch market quotes.
- After deployment, verify `GET /market/fno` returns `200` and a non-empty `stocks` array. Before the first successful sync it intentionally returns `503`; this is an uninitialized-data state, not a frontend quote error. The scheduled job then refreshes the universe on weekdays at 08:30 IST.
- `dailyFnoUniverseJob` is scheduled for 08:30 Asia/Kolkata on weekdays and downloads NSE's permitted-lot CSV at `https://nsearchives.nseindia.com/content/fo/fo_mktlots.csv`. It excludes index underlyings and keeps equity F&O stocks.
- Sector labels are initially assigned from a maintained symbol map; unclassified symbols are explicitly labelled `Other / Sector review`, not guessed.
- F&O quote polling is disabled by default and will run only when `FNO_QUOTES_ENABLED=true` is explicitly configured. The current Yahoo Finance chart adapter is unofficial and must not be enabled for public redistribution without confirming provider terms and obtaining appropriate market-data rights. A licensed feed adapter and market-wide (non-F&O) gainers/losers are still pending.
- F&O Gainers/Losers ranking code is present but cannot populate until an approved quote feed is configured and deployed. Sector performance, provider licensing, and end-to-end QA remain incomplete. The screen must not be treated as live market data.
- NSE's official Equity Derivatives Contract Information page publishes the permitted lot-size CSV: https://www.nseindia.com/static/products-services/equity-derivatives-contract-information.

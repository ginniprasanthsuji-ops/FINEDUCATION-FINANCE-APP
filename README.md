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

The existing Admin UID is checked by the server before fuel prices can be written. The default configured UID is the same existing admin account. If it changes, update `ADMIN_UID` in `functions/index.js`.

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

## Money Wrapped — Phase 1

The Money Wrapped tab is an isolated vanilla-JavaScript module under `money-wrapped/`. Phase 1 supports Telugu, Hindi and English UI, manual transaction entry, CSV import, paise-based normalization, merchant-rule categorization, duplicate checks, deterministic period insights and template story captions. Records are stored in a browser-local `localStorage` key; there is no bank feed or server sync in this phase.

Phase 1 intentionally does not request SMS permissions, connect Gmail, read Firebase admin data, or invoke an LLM. SMS parsing, Gmail OAuth, AI captions, notifications and scheduled wraps are deferred to their requested later phases. For public launch, SMS permissions require Google Play approval for the declared SMS-based money-management use case; Gmail restricted scopes require Google verification and security assessment. CSV import currently expects headers `date,amount,merchant` and optionally `direction,instrument,category,last4,reference`.

Tests: `node --test tests/money-wrapped-phase1.test.js`.


## Money Wrapped — Phase 2 status

Phase 2 adds a strict sender allow-list parser for bank/card/UPI/wallet/broker SMS formats and a transactional-email parser. Parsing returns structured transaction data and fee / investment / credit-card signals; OTP, failed-payment and unknown-sender messages are ignored. Raw SMS/email text is not placed in the normalized transaction object. De-duplication continues through the shared transaction engine.

**Platform integration is not yet live:** this repository is a browser-based static PWA, not an Android native application. The UI exposes explicit per-source consent and calls an optional `window.FinMoneyWrappedNative` bridge (`readTransactions` / `readTransactionalEmails`) only when a host app supplies it. No Android SMS permission is requested by this website, no Gmail OAuth token flow is configured, and no email/SMS source can be connected until those native/OAuth integrations are supplied. Do not treat the bridge as an implementation of Android permissions or Gmail OAuth. SMS permission is subject to Google Play policy approval; Gmail restricted scopes require Google verification and security assessment before public launch.

Tests: `node --test tests/money-wrapped-phase1.test.js tests/money-wrapped-phase2.test.js`.


## Money Wrapped — Phase 3

Phase 3 adds deterministic, offline mood captions in Telugu, Hindi and English; a numeric-output guard; neutral handling for sensitive categories; minimum-data readiness calculations; IST schedule-window and quiet-hour helpers; max-two-per-week nudge gating; and 1080x1920 / 1080x1080 PNG story-card export with amounts hidden by default. The UI exposes weekly, monthly, yearly and nudge preference toggles.

**Important deployment boundary:** this static PWA has no server scheduler, push-notification backend, registered service-worker push subscription, or background job. The reminder controls currently save preferences only; they do not send scheduled notifications. Captions are template-generated; no LLM API is called. Browser-only story image export is available when the story is open. The current app still stores transaction records in browser localStorage.

Phase 3 tests: `node --test tests/money-wrapped-phase1.test.js tests/money-wrapped-phase2.test.js tests/money-wrapped-phase3.test.js`.

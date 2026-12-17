# FINEDUCATION FINANCE — Phase 0 Repository Audit

**Date:** 2026-12-17  
**Repository:** https://github.com/ginniprasanthsuji-ops/FINEDUCATION-FINANCE-APP  
**Branch:** `main`  
**Audit mode:** Read-only source inspection; no deployment, database mutation, or credential changes.

## Executive summary

The screenshots in the product brief match this repository, `FINEDUCATION-FINANCE-APP`, not the separate static marketing-site repository `FINEDUCATION-INSTITUTE-`. This is the correct implementation target for the in-app Customer experience and CRM.

The app is an existing static, installable PWA. Its current stack is HTML/CSS/JavaScript + Firebase Authentication/Firestore + Firebase Cloud Functions (Node 22) + Cloudflare Worker/D1 for cached public market data. It is not a Next.js/Supabase application. The brief says to preserve the existing stack; therefore a wholesale framework/backend migration would be unsafe and is not proposed.

## Repository and stack verified

- Default branch: `main`; current inspected commit: `fda34bded987db961587f0ad07061ac280070d2c`.
- Frontend: `index.html`, `app-ui.css`, `home-dashboard.js`, `language.js`, `manifest.json`, `service-worker.js`.
- Firebase: `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `functions/`; configured project documented as `fineducation-finance-app-86376`.
- Cloudflare: `worker/src/index.ts`, D1 migrations `0001_initial.sql` and `0002_admin_data.sql`.
- Tests: `tests/calculators.test.js`, `functions/test/firestore.rules.test.js`; Worker package defines typecheck and Vitest commands.
- Languages: English and Telugu dictionaries exist in `language.js`; Hindi coverage must be audited/added.
- PWA manifest and service worker are present. Preserve their install/offline behaviour.

## Existing product surfaces found

- Customer Home launcher with Home tabs and language switch.
- Financial Calculators and Monthly Budget Planner.
- Market indices, metals, city fuel prices, mandi rates, weather and train links.
- Financial Products: Mutual Funds, Loans, Insurance, Credit Cards and Bonds placeholder.
- Professional Profile / About.
- Existing Admin Login and Admin Dashboard in `index.html`.
- Existing Admin dashboard includes referral click totals, lead/application counts, commission due/received, lead entry and legacy fuel-price tools.
- Existing Firebase Functions include authenticated customer request create/list and Admin customer-request listing routes.
- Existing WhatsApp enquiry entry point.
- Customer app screenshots and this repository's layout correspond to the requested Finance App. The other repository is a separate public marketing site and is not the correct CRM implementation target.

## Initial security and architecture observations

1. `functions/index.js` contains an `ADMIN_UID` fallback literal. Remove fallback identity and require an explicit server-side configuration; do not copy this value into new code or expose it.
2. Cloudflare Worker uses a bearer `ADMIN_TOKEN` for its Admin fuel and legacy admin endpoints. This is a shared-token pattern, not the required per-user RBAC/MFA model. Do not expand it for the CRM.
3. Existing Firebase Auth + Firestore private-data rules are restrictive (private collections default-deny), which is a good baseline. New collections require explicit server-side authorization and tests before use.
4. The current D1 Admin tables are limited to leads, commissions and referral clicks; they are not a complete CRM schema.
5. Existing Firebase customer-request endpoints are not proof of a complete ticketing/document/KYC workflow. Inspect exact route handlers and current rules before extending them.
6. The repository does not contain Supabase client configuration or Supabase application integration. A separately connected Supabase project is not proven to be the production backend for this Finance App. Do not migrate this app to that project without an explicit architecture decision.
7. Existing frontend contains a public Admin Login navigation entry. Keep it until a replacement authenticated CRM has passed cutover tests; then remove only the public entry point, retaining protected Admin access.
8. Current product UI includes Credit Cards and Bonds placeholders. The new scope explicitly limits supported products to Mutual Funds, Stocks & Financial Education, Insurance and Loans; review all referral, data, analytics and partner dependencies before removing or relabelling these options.
9. The separate `FINEDUCATION-INSTITUTE-` repository contains GST/Accounts & MIS-related public content. Do not assume it is part of this Finance App's deployment or delete its content while changing this repository.

## Compliance and data-scope decisions

- Product scope for this Finance App: Mutual Funds, Stocks & Financial Education, Insurance and Loans.
- No SEBI Research Analyst registration is held. Stock content must remain educational; block buy/sell calls, targets, stop-losses and personalised recommendations.
- Preserve ARN 277739 and required mutual-fund risk disclosure.
- No invented customer counts, financial performance, alert delivery metrics, payment status or integrations.
- WhatsApp number 7794097864 is contact information only; approved WhatsApp Business API connectivity is not verified.
- Do not enable KYC upload until private storage, consent, access controls, file validation and audit logging are implemented.

## Phase plan and gates

### Phase 1 — foundations
- Map every existing page, state transition, Auth flow, Firestore collection, D1 table, Worker route and Function.
- Decide system-of-record boundaries between Firebase/Firestore and Cloudflare D1; avoid duplicating customer records across both.
- Implement backend-enforced Admin/Staff/RM/Customer authorization, customer consent, and translation coverage.
- Draft reversible migrations and security rules; test in disposable environments before production.
- Do not connect the unrelated Supabase project unless the owner explicitly chooses it and verifies backup/restore.

### Phase 2 — customer core
- Customer registration/OTP, profile, requests, complaints, call-back scheduling, document intake, Ticket ID and availability auto-reply.

### Phase 3 — Admin CRM
- Secure desktop CRM, dashboard, customers, leads, tickets, document review, assignments, follow-ups and availability.

### Phase 4 — alerts and messaging
- Compliance guard, maker-checker, consent-aware campaigns, multilingual templates, provider abstraction and delivery logs.

### Phase 5 — payments and hardening
- UPI/payment requests, verification and receipts, reports, audit logs, exports, full security and end-to-end tests.

## Not performed in this audit

- No Firebase, Firestore, D1, Supabase, Auth, Storage or production setting was changed.
- No SQL migration or Firestore rules deployment was performed.
- No Functions or Worker deployment was performed.
- No WhatsApp Business API, SMS, OTP, email, push or payment provider integration was tested.
- No claim is made that the complete CRM exists or that production tests passed.

## Next implementation work

Proceed with a route/data-flow inventory and a focused threat review of the existing Admin login, Firebase Admin APIs and Worker shared-token endpoints. Then design the CRM around the existing stack and create an isolated test harness before changing production data or removing legacy Admin entry points.


## Phase 1 progress — Admin identity fail-closed guard

**Implemented on 2026-12-17 (source only):**
- Removed the hardcoded fallback Admin UID from `functions/index.js`.
- Added `functions/admin-auth.js` as the shared Admin identity helper.
- Admin customer-request list/update and Admin fuel-write routes now return HTTP 503 when `ADMIN_UID` is not configured, and HTTP 403 when the verified Firebase UID does not match the configured Admin UID.
- Added `functions/test/admin-auth.test.js`; the three focused unit tests passed under Node's test runner.
- Updated README deployment notes: configure `ADMIN_UID` in the Firebase Functions environment before enabling privileged routes.

**Not yet implemented or verified:**
- This remains a single-Admin UID allow-list, not Admin/Staff/RM role-based access control.
- No MFA, OTP, device recognition, session timeout, audit log, or staff assignment permissions have been added.
- The browser still contains a UI-side Admin UID check; server authorization remains authoritative for the protected Functions routes.
- Cloudflare Worker legacy Admin routes still use the existing shared `ADMIN_TOKEN`; they have not been expanded or migrated.
- No Firebase environment variable was changed, no Functions were deployed, and no production login was tested. Until `ADMIN_UID` is configured in the deployed Functions environment, these Admin Functions intentionally fail closed.
- The full Functions test suite, Firestore emulator security tests, lint and deployment have not been run in this step.

**Next safe Phase 1 work:** inventory and test the existing Firebase Auth flows and Firestore ownership rules, then design Admin/Staff/RM membership and customer assignment without changing live data.


## Phase 1 progress — assigned-record Staff/RM authorization

**Implemented on 2026-12-17 in `main`:**
- Added server-side role resolution using verified Firebase ID-token custom claims (`admin`, `staff`, `rm`); the configured Admin UID remains a fail-closed Admin path.
- Added an assigned-record access predicate. Staff/RM can access a request only when its `assignedTo` field equals their verified UID.
- Updated the Admin customer-request list endpoint: Admin can list all requests; Staff/RM receive only requests assigned to their UID.
- Updated request mutation authorization: Staff/RM can update only assigned requests; only Admin can change assignment. Customer tokens are denied.
- Added focused role/access unit tests in `functions/test/role-access.test.js`.

**Verification performed:**
- Executed the five focused Node.js role-helper tests in an isolated local harness: 5 passed, 0 failed.
- Source-level inspection confirms list scoping and mutation checks are wired into the existing request routes.
- Full Functions test suite, Firebase Emulator integration, Firestore rules tests, lint/build, and deployed Functions behavior have NOT yet been run/verified.
- No Firebase custom claims were issued, no production settings were changed, and no deployment or database migration was performed.

**Remaining Phase 1 security work:**
- Add a trusted Admin-only custom-claim provisioning workflow and audit trail before enabling Staff/RM accounts.
- Apply assigned-record checks to request activity and all future CRM endpoints; do not assume this one route completes RBAC globally.
- Add staff/customer profile and assignment validation, Firestore/Storage isolation tests, session/MFA/device controls, and full role matrix tests.

Money Wrapped Phase 1 implementation plan (existing static PWA)
1. Keep the current vanilla HTML/CSS/JS architecture and existing navigation; add exactly one Home launcher and one bottom-nav entry.
2. Add an isolated money-wrapped/ module: three-language dictionary (te/hi/en), normalized paise transaction engine, CSV/manual import, deterministic merchant categorization and period insights, rule-based captions and story player.
3. Persist only user-entered/imported structured records in a module-scoped browser localStorage key. No existing transaction feed or end-user auth/data API is available in the inspected app; do not read admin collections or claim automatic bank sync.
4. Add isolated styles and Node built-in tests; update the service-worker cache version/assets and add a small README section.
5. Keep SMS, Gmail, AI captions, notifications and scheduled jobs out of Phase 1.
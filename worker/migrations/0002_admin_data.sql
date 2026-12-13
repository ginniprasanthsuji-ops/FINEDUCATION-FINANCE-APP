CREATE TABLE IF NOT EXISTS admin_leads(
  id TEXT PRIMARY KEY,
  product TEXT NOT NULL CHECK(product IN ('mutual_funds','loans','insurance','credit_cards')),
  reference TEXT NOT NULL CHECK(length(reference) BETWEEN 1 AND 80),
  status TEXT NOT NULL CHECK(status IN ('New','Submitted','Approved','Rejected','Completed')),
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'admin'
);
CREATE INDEX IF NOT EXISTS idx_admin_leads_reference ON admin_leads(reference);
CREATE TABLE IF NOT EXISTS admin_commissions(
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL CHECK(length(reference) BETWEEN 1 AND 80),
  due REAL NOT NULL CHECK(due >= 0),
  received REAL NOT NULL CHECK(received >= 0),
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT 'admin'
);
CREATE INDEX IF NOT EXISTS idx_admin_commissions_reference ON admin_commissions(reference);
CREATE TABLE IF NOT EXISTS referral_clicks(
  id TEXT PRIMARY KEY,
  product TEXT NOT NULL CHECK(product IN ('mutual_funds','loans','insurance','credit_cards')),
  created_at TEXT NOT NULL
);

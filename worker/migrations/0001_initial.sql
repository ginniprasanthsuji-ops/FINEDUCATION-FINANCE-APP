CREATE TABLE IF NOT EXISTS indices(symbol TEXT PRIMARY KEY,price REAL NOT NULL,change_value REAL NOT NULL,change_percent REAL NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS metals(metal TEXT PRIMARY KEY,usd REAL NOT NULL,inr REAL NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS fuel_prices(city TEXT NOT NULL,state TEXT NOT NULL,petrol REAL NOT NULL,diesel REAL NOT NULL,date TEXT NOT NULL,is_sample INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(city,state));
CREATE TABLE IF NOT EXISTS mandi_prices(state TEXT NOT NULL,district TEXT NOT NULL,market TEXT NOT NULL,commodity TEXT NOT NULL,variety TEXT NOT NULL DEFAULT '',min_price REAL NOT NULL,max_price REAL NOT NULL,modal_price REAL NOT NULL,arrival_date TEXT NOT NULL,PRIMARY KEY(state,district,market,commodity,variety,arrival_date));
CREATE INDEX IF NOT EXISTS idx_mandi_filters ON mandi_prices(state,district,market,commodity);
CREATE TABLE IF NOT EXISTS mandi_meta(kind TEXT NOT NULL,value TEXT NOT NULL,PRIMARY KEY(kind,value));
CREATE TABLE IF NOT EXISTS weather_cache(city_key TEXT PRIMARY KEY,payload TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS job_runs(id INTEGER PRIMARY KEY AUTOINCREMENT,job_name TEXT NOT NULL,status TEXT NOT NULL,error TEXT,time TEXT NOT NULL);

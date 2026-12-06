CREATE TABLE orders (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  city TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal_rub INTEGER NOT NULL,
  telegram_status TEXT NOT NULL DEFAULT 'pending'
);

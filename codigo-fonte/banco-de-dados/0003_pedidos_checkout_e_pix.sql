ALTER TABLE settings ADD COLUMN pix_key TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN pix_receiver TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN delivery_fee_cents INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN pix_city TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfillment TEXT NOT NULL,
  address_street TEXT NOT NULL,
  address_number TEXT NOT NULL,
  address_complement TEXT NOT NULL,
  address_neighborhood TEXT NOT NULL,
  address_reference TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  change_for_cents INTEGER,
  notes TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  delivery_fee_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  has_unpriced INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

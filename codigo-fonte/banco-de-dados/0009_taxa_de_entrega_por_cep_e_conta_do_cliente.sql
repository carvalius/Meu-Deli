ALTER TABLE settings ADD COLUMN store_cep text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN delivery_per_km_cents integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN delivery_max_km_tenths integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN free_delivery_above_cents integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN address_cep text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN delivery_distance_km_tenths integer;
--> statement-breakpoint
ALTER TABLE orders ADD COLUMN delivery_fee_note text NOT NULL DEFAULT '';

ALTER TABLE settings ADD COLUMN promo_banner_enabled integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN promo_banner_title text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN promo_banner_text text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN promo_banner_image_url text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_enabled integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_name text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_text text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_image_url text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_link_kind text NOT NULL DEFAULT 'whatsapp';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_link text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_clicks integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_last_click_at integer;

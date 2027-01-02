ALTER TABLE settings ADD COLUMN sponsor_is_demo integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN sponsor_demo_backup text NOT NULL DEFAULT '';

ALTER TABLE settings ADD COLUMN banner_enabled integer NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN banner_title text NOT NULL DEFAULT 'Rodízio presencial';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN banner_text text NOT NULL DEFAULT 'Pizzas salgadas e doces à vontade, com refrigerante e água inclusos. Crianças até 8 anos não pagam; de 9 a 11 anos pagam meia. O rodízio é só no local — não entra no pedido online. Reserve sua mesa pelo WhatsApp!';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN banner_price_cents integer NOT NULL DEFAULT 6490;
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN banner_whatsapp text NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE settings ADD COLUMN banner_image_url text NOT NULL DEFAULT '';
--> statement-breakpoint
DELETE FROM items WHERE category = 'Rodízio' AND name = 'Rodízio completo';

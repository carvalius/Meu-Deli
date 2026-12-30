ALTER TABLE orders ADD COLUMN tracking_token TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE items SET description = 'Pizza da promoção do dia nos sabores participantes. Informe o sabor escolhido nas observações do pedido.' WHERE name = 'Promoção do dia — 1 pizza';

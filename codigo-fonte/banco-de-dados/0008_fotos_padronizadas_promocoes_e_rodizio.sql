-- Padronizacao das fotos pedida pelo dono em 30/12/2026: todas as imagens no
-- mesmo padrao (fundo branco, vista de cima, mesmo enquadramento/luz). As
-- promocoes e o rodizio ganham foto propria no padrao, em vez de reusar a
-- foto de outro item. So toca linhas ainda com a chave antiga do seed e sem
-- foto propria do lojista; edicoes do lojista sao preservadas.
UPDATE items SET image_key = 'promo-dia'
WHERE name = 'Promoção do dia — 1 pizza' AND image_key = 'calabresa' AND image_url = '';
--> statement-breakpoint
UPDATE items SET image_key = 'promo-2-pizzas-calzone'
WHERE name = '2 pizzas + calzone grátis' AND image_key = 'calzone' AND image_url = '';
--> statement-breakpoint
UPDATE items SET image_key = 'promo-2-pizzas-coca'
WHERE name = '2 pizzas + Coca-Cola 1L grátis' AND image_key = 'portuguesa' AND image_url = '';
--> statement-breakpoint
UPDATE items SET image_key = 'rodizio'
WHERE name = 'Rodízio completo' AND image_key = 'salao' AND image_url = '';

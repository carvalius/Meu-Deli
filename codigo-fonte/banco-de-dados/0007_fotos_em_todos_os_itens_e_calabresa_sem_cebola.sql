-- Melhorias aprovadas pelo dono em 30/12/2026: foto em todos os itens do
-- cardápio, "Calabresa 2" vira "Calabresa sem cebola" e o "8 fatias" repetido
-- sai das descrições/selos (fica no subtítulo da seção). Só toca linhas que
-- ainda estão no estado original do seed; edições do lojista são preservadas.
UPDATE items SET name = 'Calabresa sem cebola' WHERE name = 'Calabresa 2';
--> statement-breakpoint
UPDATE items SET description = replace(replace(description, '. Pizza doce de 8 fatias.', '.'), '. Pizza de 8 fatias.', '.')
WHERE description LIKE '%Pizza de 8 fatias.%' OR description LIKE '%Pizza doce de 8 fatias.%';
--> statement-breakpoint
UPDATE items SET badge = '' WHERE badge = '8 fatias';
--> statement-breakpoint
UPDATE items SET image_key = CASE name
  WHEN 'Alho e Óleo' THEN 'alho-e-oleo'
  WHEN 'Napolitana' THEN 'napolitana'
  WHEN 'Paulista' THEN 'paulista'
  WHEN 'Bacon' THEN 'bacon'
  WHEN 'Balacatu' THEN 'balacatu'
  WHEN 'Toscana' THEN 'toscana'
  WHEN 'Baiana' THEN 'baiana'
  WHEN 'Calabresa sem cebola' THEN 'calabresa-sem-cebola'
  WHEN 'Batata Frita' THEN 'batata-frita'
  WHEN 'Bauru' THEN 'bauru'
  WHEN 'Berinjela' THEN 'berinjela'
  WHEN 'Brasileira' THEN 'brasileira'
  WHEN 'Brócolis' THEN 'brocolis'
  WHEN 'Catupiry' THEN 'catupiry'
  WHEN 'Escarola' THEN 'escarola'
  WHEN 'Milho Verde' THEN 'milho-verde'
  WHEN 'Mussarela' THEN 'mussarela'
  WHEN 'Abobrinha' THEN 'abobrinha'
  WHEN 'Beijinho' THEN 'beijinho'
  WHEN 'Calzone de Frango' THEN 'calzone-frango'
  WHEN 'Calzone de Mussarela' THEN 'calzone-mussarela'
  WHEN 'Coca-Cola 1L' THEN 'coca-cola-1l'
  WHEN 'Guaraná 1L' THEN 'guarana-1l'
  WHEN 'Água mineral' THEN 'agua-mineral'
  ELSE image_key
END
WHERE image_key = '' AND image_url = '';

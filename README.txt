MEU DELI — ARQUIVOS DO SITE V4 (protótipo Espaço Di Roma)
=========================================================================

Versão atual com as fotos dos 33 itens do cardápio padronizadas (mesmo
fundo claro, vista de cima, enquadramento e luz — incluindo promoções,
rodízio, pizzas, doces, calzones e bebidas), a auditoria de
layout/interface aplicada (cardápio, checkout, confirmação, Admin e
Cozinha) e a correção do espaçamento dos campos de busca (a lupa não
cobre mais o texto "Buscar no cardápio…"). A chave de dados locais foi
atualizada (meu-deli-local-v3) para visitantes antigos receberem as
fotos novas automaticamente.

O QUE TEM NESTE ZIP
-------------------
index.html          Página principal do site (abra esta)
css/style.css       Estilos compilados (identidade meu deli: branco flat +
                    rosa-framboesa; fonte Nunito embutida no CSS)
js/app.js           JavaScript do sistema já compilado
js/local-backend.js Backend local da versão pública: faz o cardápio abrir
                    já carregado, guardando os dados no navegador de cada
                    visitante (ver "O QUE PRECISA DE BACKEND" abaixo)
img/                Fotos de todos os itens do cardápio, foto do salão,
                    ícone do app e as 4 logos oficiais em PNG transparente
                    (meu deli e deli, branca e framboesa)
fontes/             Fonte Nunito usada na interface (também embutida no CSS)
codigo-fonte/       Código original editável (React/TypeScript), o servidor de
                    ações e os arquivos SQL da estrutura do banco de dados
.nojekyll           Arquivo vazio para o GitHub Pages servir a pasta como está

COMO ABRIR / HOSPEDAR A PARTE VISUAL
------------------------------------
Suba o conteúdo desta pasta (index.html, css/, js/, img/, fontes/) para a
hospedagem — por exemplo, a raiz do repositório no GitHub (que republica o
site no Render) ou uma pasta/subdomínio na sua Hostinger — e acesse o
endereço. O cardápio abre direto, já carregado. Para testar no computador,
sirva a pasta com um servidor local simples (abrir o index.html direto do
disco pode bloquear o JavaScript).

O QUE FUNCIONA SÓ COM ESTES ARQUIVOS
------------------------------------
- O visual completo do sistema: cardápio com foto em todos os itens,
  checkout, confirmação, tela de acesso, Admin e Cozinha, com a identidade
  meu deli e as logos oficiais.
- Navegação entre as telas e montagem do pedido no navegador.
- Pedidos, edições do Admin e status da Cozinha funcionando dentro do
  navegador de cada visitante (backend local, js/local-backend.js).

O QUE PRECISA DE BACKEND (NÃO RODA SÓ COM O ZIP)
------------------------------------------------
Este zip sozinho NÃO roda o sistema completo. As funções abaixo dependem de
um servidor com banco de dados central, que hoje roda no ambiente onde o
protótipo foi criado e precisa ser implementado na Hostinger para valer:
- Sincronização real entre aparelhos: o pedido do cliente aparecer na
  Cozinha/Admin de outro aparelho, e as alterações do Admin valerem para
  todos os visitantes (hoje cada navegador guarda os próprios dados).
- Dashboard de vendas com dados reais e acompanhamento do pedido pelo cliente.
- Login real do dono/equipe. Os acessos atuais são só de demonstração —
  troque-os na versão real.
- Confirmação do pedido pelo WhatsApp da loja para o cliente.

Na pasta codigo-fonte/ estão as ações do servidor (server/src/actions.ts), o
modelo de dados (server/src/schema.ts) e o SQL da estrutura do banco
(banco-de-dados/) como referência para essa implementação na Hostinger
(um sistema único, um subdomínio por loja).

OBSERVAÇÕES
-----------
- Os dados da loja (Espaço Di Roma, produtos e preços) são do protótipo de
  demonstração. Calzones e bebidas estão sem preço público ("preço a
  confirmar") até o lojista cadastrar os valores. Não há senhas reais,
  chaves ou dados pessoais neste zip.
- Rodapé do sistema: Copyright 2027© Agência Polari.

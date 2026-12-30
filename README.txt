MEU DELI — ARQUIVOS DO SITE (protótipo Espaço Di Roma)
========================================================

O QUE TEM NESTE ZIP
-------------------
index.html          Página principal do site (abra esta)
css/style.css       Estilos (identidade meu deli: branco flat + rosa-framboesa)
js/app.js           JavaScript do sistema já compilado
img/                Imagens dos produtos, foto do salão, ícone e as 4 logos
                    oficiais em PNG transparente (meu deli e deli, branca e
                    framboesa)
fontes/             Fonte Nunito usada na interface (também embutida no CSS)
codigo-fonte/       Código original editável (React/TypeScript), o servidor de
                    ações e os arquivos SQL da estrutura do banco de dados

COMO ABRIR / HOSPEDAR A PARTE VISUAL
------------------------------------
Suba o conteúdo desta pasta (index.html, css/, js/, img/, fontes/) para a
hospedagem — por exemplo, uma pasta ou subdomínio na sua Hostinger — e acesse
o endereço. Para testar no computador, sirva a pasta com um servidor local
simples (abrir o index.html direto do disco pode bloquear o JavaScript).

O QUE FUNCIONA SÓ COM ESTES ARQUIVOS
------------------------------------
- O visual completo do sistema: cardápio, checkout, confirmação, tela de
  acesso, Admin e Cozinha, com a identidade meu deli e as logos oficiais.
- Navegação entre as telas e montagem do pedido no navegador.

O QUE PRECISA DE BACKEND (NÃO RODA SÓ COM O ZIP)
------------------------------------------------
Este zip sozinho NÃO roda o sistema completo. As funções abaixo dependem de
um servidor com banco de dados, que hoje roda no ambiente onde o protótipo foi
criado e precisa ser implementado na Hostinger para valer:
- Carregar produtos/preços reais do banco e salvar alterações do Admin
  (cardápio, logo e redes sociais da loja, chave Pix).
- Registrar pedidos de verdade e fazê-los aparecer na Cozinha/Admin de outro
  aparelho (sincronização entre cliente, cozinha e dono).
- Dashboard de vendas com dados reais e acompanhamento do pedido pelo cliente.
- Login real do dono/equipe. Os acessos atuais (dono/admin e equipe/cozinha)
  são só de demonstração, exibidos na própria tela — troque-os na versão real.
- Confirmação do pedido pelo WhatsApp da loja para o cliente.

Na pasta codigo-fonte/ estão as ações do servidor (server/src/actions.ts), o
modelo de dados (server/src/schema.ts) e o SQL da estrutura do banco
(banco-de-dados/) como referência para essa implementação na Hostinger
(um sistema único, um subdomínio por loja).

OBSERVAÇÕES
-----------
- Os dados da loja (Espaço Di Roma, produtos e preços) são do protótipo de
  demonstração. Não há senhas reais, chaves ou dados pessoais neste zip.
- Rodapé do sistema: Copyright 2027© Agência Polari.

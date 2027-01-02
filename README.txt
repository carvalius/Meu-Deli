MEU DELI — ARQUIVOS DO SITE V19 (protótipo Espaço Di Roma)
=========================================================================

Carrossel girando sozinho (v19): os banners do topo (rodízio,
promoção do dia e patrocinador) avançam automaticamente a cada 4,5
segundos, em loop, com os pontinhos acompanhando — o patrocinador
aparece sem precisar deslizar. Ao tocar, arrastar, passar o mouse ou
focar no carrossel, o giro pausa e retoma sozinho depois de alguns
segundos. Quem prefere menos movimento no aparelho
(prefers-reduced-motion) não recebe o giro automático. Clique na
arte do patrocinador, setas e pontinhos continuam como antes;
patrocinador desligado no Admin sai do giro e os demais banners
continuam girando.

Patrocinador M&M ativo nos dados padrão (v18): o banner da M&M Frios e
Laticínios (arte 1600×800 embutida no js/local-backend.js em WebP,
exibida completa e sem recorte) já nasce ligado no carrossel para
qualquer visitante, sem depender de cadastro manual no navegador.
O clique abre http://www.mmfrios.com.br/index.asp (o https desse site
não responde; o endereço http foi conferido no ar) e conta o clique.
Novo destino "Site do patrocinador" no Admin, além de WhatsApp e
Instagram; o lojista continua podendo editar nome/link/imagem e
desligar. Navegadores antigos sem patrocinador recebem o banner por
migração única (sponsorSeedV18): cadastro manual existente é
preservado e, depois de desligado no Admin, não religa sozinho.
Causa do banner não aparecer antes: os dados padrão vinham vazios/
desligados e o carrossel só mostra patrocinador com nome + link +
ligado, salvos no navegador de quem cadastrou; além disso, salvar
imagem grande podia falhar calado por falta de espaço no navegador
(save() engolia o erro) — agora o erro aparece na tela.

Correção do banner do patrocinador no carrossel (v17): com imagem
cadastrada, o banner é só a arte do patrocinador (padrão 1600×800,
proporção 2:1), exibida completa, sem recorte e sem campo branco,
nome, texto ou botão por cima — a arte já traz tudo e o clique em
qualquer ponto da imagem abre o link do patrocinador e conta o
clique, como antes. Só o selo discreto "Publicidade" fica num canto,
pequeno e translúcido. A altura do carrossel acompanha o banner
ativo, para não sobrar faixa branca em volta da arte no celular nem
no desktop (no desktop a arte tem largura máxima de 880px, centrada).
Rodízio presencial e promoção do dia mantêm o layout. Sem imagem, o
patrocinador continua com o cartão de inicial, nome e texto. No
Admin, a prévia da imagem não corta mais a arte e o texto de ajuda
indica o tamanho recomendado (1600×800) e que a imagem aparece
completa, sem texto por cima. Nenhum patrocinador de teste vai nos
dados padrão: o carrossel só mostra patrocinador real cadastrado e
ligado pelo lojista.

Correção dos períodos dos Relatórios (v16): os períodos são janelas
móveis incluindo hoje — Dia = hoje, Semana = últimos 7 dias, Mês =
últimos 30 dias (rótulos claros nos botões e na linha do período com
datas). Antes, "Mês" era o mês corrente e no dia 1º mostrava só as
vendas do dia, sem somar os pedidos de demonstração dos últimos 30
dias. A meta proporcional acompanha a janela: Semana = meta diária
x 7, Mês = meta diária x 30, com a conta escrita na tela. Todos os
números recalculam ao trocar de período (KPIs, meta, pizza de
pagamentos, entrega x retirada, sabores, rankings e filtros); Ontem
e Personalizado continuam. O total no centro das pizzas ficou em
linha única, com fonte ajustada ao donut, sem quebrar o valor.
Sem patrocinador fictício: o modo demonstração gera só pedidos
fictícios (e meta de exemplo); o carrossel só mostra patrocinador
real cadastrado e ligado pelo lojista.

Correção da meta proporcional nos Relatórios (v15): a meta do período é
sempre meta diária × dias do período — Dia/Ontem ×1, Semana ×7,
Personalizado × dias selecionados e Mês × todos os dias do mês corrente
(ex.: meta diária de R$ 1.000,00 em janeiro = Meta do mês de
R$ 31.000,00, mesmo no dia 1º; antes, no início do mês, a meta do mês
saía igual à do dia porque contava só os dias decorridos). O título
mostra "Meta do dia/semana/mês/período" com o valor total e a explicação
"Meta proporcional: R$ X/dia × N dias"; barra de progresso, percentual e
verde/vermelho recalculam sobre essa meta proporcional. O vendido
comparado continua sendo o do período selecionado (no Mês, do dia 1º até
hoje). Mantém o Modo demonstração no topo da aba Relatórios do
Admin (só do dono; a Cozinha não tem os botões): "Gerar pedidos de
demonstração" cria cerca de 180 pedidos fictícios dos últimos 30 dias
(mais no fim de semana e à noite, itens reais e precificados do
cardápio, bairros da região, pagamentos variados e alguns pedidos
recentes em andamento para a Cozinha ao vivo), sempre com o selo
"Demonstração" no Admin, nos Relatórios e na Cozinha — nunca como
venda real. Se ainda não houver meta diária, a demonstração define
R$ 1.000,00/dia como meta de exemplo rotulada (editável/removível;
meta existente do dono nunca é sobrescrita). "Limpar demonstração"
apaga só os pedidos fictícios e preserva pedidos reais, cardápio,
chave Pix, conta do cliente e meta; gerar de novo substitui a
demonstração anterior. Nenhum pedido fictício vem nos dados: eles só
nascem ao tocar em gerar, no navegador de quem está apresentando
(backend local, mesma lógica do servidor); na Hostinger, no banco
central (migração 0013_modo_demonstracao_pedidos_ficticios.sql).
Mantém a aba Relatórios financeiros no Admin (só do dono; a cozinha
não vê financeiro): seletor de período Dia/Semana/Mês (e
personalizado), meta diária de vendas editável com barra de progresso
(em períodos maiores a meta é proporcional: meta diária x dias),
gráfico de pizza das formas de pagamento com crédito e débito na
maquininha separados, Entrega x retirada, Sabores mais vendidos
(participação) e vendas por bairro. Sem PDV nesta versão (não há
/pdv). Na versão pública a meta fica salva no navegador do lojista
(backend local); na Hostinger, no banco central (migração
0012_meta_diaria_de_vendas.sql). Mantém a grafia "Meu Deli" com maiúsculas em todo texto visível/title/alt (minúsculas só na logo oficial PNG, intacta), sobre a logo oficial do Espaço Di Roma como avatar padrão no topo do cardápio (substituindo as iniciais ER; o lojista pode trocar/remover no Admin e, ao remover, volta à logo oficial), sobre o carrossel de banners no topo do catálogo (rodízio presencial com botão "Reservar pelo WhatsApp" sem número exibido, promoção do dia com botão de pedir e espaço de patrocinador local identificado como Publicidade — editável/ligável no Admin, com contagem de cliques, invisível ao cliente enquanto vazio/desligado), sobre o banner do rodízio presencial: o rodízio saiu dos itens compráveis (cardápio com 32 itens) e virou banner chamativo no catálogo, somente no local, clicável para reserva no WhatsApp da loja, editável no Admin (ligar/desligar, título, texto, preço, WhatsApp e imagem). Mantém a remoção do risco/contorno retangular de foco ao redor dos blocos de campo em todos os formulários (checkout, conta/login, Admin, Cozinha), sobre a V7 com as correções da auditoria completa de 30/12/2026: total parcial rotulado quando há item com preço a confirmar, lista do Admin legível no celular, validações que limpam ao corrigir, CEP fora da área sem taxa/total absurdos, filtro rolando até os itens, folhas sem corte, barra de sons sem cobrir cartões, Cozinha sem dados pessoais e sessões separadas, Google em 1 toque, timeline de retirada própria, status unificados, CEP autopreenchendo rua/bairro. Mantém os ajustes da V6:
- ACESSO DA LOJA VISÍVEL NO TOPO: botão "Acesso da loja" no topo do
  cardápio, ao lado do botão Entrar do cliente (também continua no
  rodapé), abrindo a escolha Admin / Cozinha.
- ENDEREÇOS DIRETOS POR HASH: abrir o site com #admin ou #cozinha no
  fim do endereço (ex.: .../#admin) vai direto para o login daquele
  perfil; o endereço acompanha a navegação. Na versão final na
  Hostinger, cada perfil entra pelo seu link (/admin e /cozinha).
- BOTÃO "ENTRAR" SIMPLES: no topo e no checkout aparece só "Entrar";
  a opção "Entrar com Google" aparece dentro da tela de login, ao
  clicar em Entrar.

Mantém as novidades da V5:
- TAXA DE ENTREGA CALCULADA PELO CEP: no checkout o cliente informa o CEP
  e o sistema calcula a taxa na hora (taxa base + valor por km, com a
  distância estimada entre o CEP da loja e o do cliente), somando no total
  do pedido — inclusive no Pix — e aparecendo na confirmação, na Cozinha
  e no Admin. O lojista configura no Admin: CEP da loja, taxa base, valor
  por km, distância máxima de entrega e frete grátis acima de um valor
  (com simulador de CEP). Fora da área máxima, o sistema avisa e oferece
  retirada na loja (retirada nunca tem taxa). Enquanto o lojista não
  cadastra o CEP da loja, valem VALORES DE EXEMPLO desta demonstração
  (CEP 09400-000, base R$ 5,00 + R$ 1,00/km, até 12 km, frete grátis a
  partir de R$ 120,00), rotulados como exemplo na interface — não são
  preços reais da loja.
- CONTA DO CLIENTE FINAL: botão "Entrar" no cardápio e no checkout;
  ao clicar, a tela de login oferece "Entrar com Google"; nome, e-mail, telefone, endereços salvos (com CEP, já com a
  taxa estimada de cada um) e histórico de pedidos ficam registrados,
  o checkout abre pré-preenchido e dá para repetir um pedido. Nesta
  versão pública a conta fica salva no navegador/aparelho da pessoa
  (nunca pedimos a senha do Gmail); o login Google de verdade (OAuth),
  sincronizando entre aparelhos, entra na versão final na Hostinger.

Também mantém as fotos dos 32 itens padronizadas, a auditoria de layout e
a correção dos campos de busca. A chave de dados locais continua
meu-deli-local-v4 (mesma da V5), então pedidos e a conta do cliente já
salvos no navegador do visitante são preservados nesta atualização.

O QUE TEM NESTE ZIP
-------------------
index.html          Página principal do site (abra esta)
css/style.css       Estilos compilados (identidade Meu Deli: branco flat +
                    rosa-framboesa; fonte Nunito embutida no CSS)
js/app.js           JavaScript do sistema já compilado
js/local-backend.js Backend local da versão pública: cardápio já carregado,
                    taxa de entrega por CEP e conta do cliente funcionando
                    100% no navegador (ver "O QUE PRECISA DE BACKEND")
img/                Fotos de todos os itens do cardápio, foto do salão,
                    ícone do app, a logo oficial do Espaço Di Roma (avatar padrão) e as 4 logos oficiais em PNG transparente
                    (Meu Deli e deli, branca e framboesa)
fontes/             Fonte Nunito usada na interface (também embutida no CSS)
codigo-fonte/       Código original editável (React/TypeScript), o servidor de
                    ações e os arquivos SQL da estrutura do banco de dados
.nojekyll           Arquivo vazio para o GitHub Pages servir a pasta como está

COMO ABRIR / HOSPEDAR A PARTE VISUAL
------------------------------------
Suba o conteúdo desta pasta (index.html, css/, js/, img/, fontes/) para a
hospedagem — por exemplo, a raiz do repositório no GitHub (que republica o
site no Render; NÃO apague a pasta landing/ já publicada) ou uma
pasta/subdomínio na sua Hostinger — e acesse o endereço. O cardápio abre
direto, já carregado. Para testar no computador, sirva a pasta com um
servidor local simples (abrir o index.html direto do disco pode bloquear
o JavaScript).

O QUE FUNCIONA SÓ COM ESTES ARQUIVOS
------------------------------------
- O visual completo: cardápio com foto em todos os itens, checkout com
  taxa de entrega calculada pelo CEP, confirmação, conta do cliente
  (botão Entrar, com Google dentro da tela de login), acesso da loja
  no topo e por #admin/#cozinha, Admin (incl. configuração da taxa de
  entrega) e Cozinha, na identidade Meu Deli com as logos oficiais.
- Navegação entre as telas e montagem do pedido no navegador.
- Pedidos, edições do Admin, status da Cozinha e dados da conta do
  cliente funcionando dentro do navegador de cada visitante
  (backend local, js/local-backend.js).

O QUE PRECISA DE BACKEND (NÃO RODA SÓ COM O ZIP)
------------------------------------------------
Este zip sozinho NÃO roda o sistema completo. As funções abaixo dependem
de um servidor com banco de dados central, que hoje roda no ambiente onde
o protótipo foi criado e precisa ser implementado na Hostinger para valer:
- Sincronização real entre aparelhos: o pedido do cliente aparecer na
  Cozinha/Admin de outro aparelho, e as alterações do Admin valerem para
  todos os visitantes (hoje cada navegador guarda os próprios dados).
- Login Google real (OAuth) e conta do cliente sincronizada entre
  aparelhos (hoje a conta fica neste aparelho).
- Consulta real de CEP/distância para a taxa de entrega (hoje a distância
  é estimada a partir dos CEPs, de forma determinística).
- Dashboard de vendas com dados reais e acompanhamento do pedido.
- Login real do dono/equipe. Os acessos atuais são só de demonstração —
  troque-os na versão real.
- Confirmação do pedido pelo WhatsApp da loja para o cliente.

Na pasta codigo-fonte/ estão as ações do servidor (server/src/actions.ts),
o modelo de dados (server/src/schema.ts) e o SQL da estrutura do banco
(banco-de-dados/) como referência para essa implementação na Hostinger
(um sistema único, um subdomínio por loja).

OBSERVAÇÕES
-----------
- Os dados da loja (Espaço Di Roma, produtos e preços) são do protótipo de
  demonstração. Calzones e bebidas estão sem preço público ("preço a
  confirmar") até o lojista cadastrar os valores. A configuração de taxa
  de entrega que abre no site é de EXEMPLO, rotulada na interface, até o
  lojista cadastrar o CEP e os valores reais no Admin. Não há senhas
  reais, chaves ou dados pessoais neste zip.
- Rodapé do sistema: Copyright 2027© Agência Polari.

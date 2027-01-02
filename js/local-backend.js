// Backend local da versão pública (GitHub/Render): cardápio já carregado,
// dados guardados no navegador de cada visitante. A versão final na
// Hostinger usa banco central compartilhado e login Google real (OAuth).
// Inclui: taxa de entrega calculada pelo CEP (mesma conta do servidor) e
// conta do cliente final (perfil, endereços e histórico neste aparelho).
// Avatar padrão: logo oficial do Espaço Di Roma (no app); logoUrl vazio
// usa a oficial, lojista pode trocar/remover no Admin voltando à oficial.
// Migração p/ visitante antigo preserva pedidos/conta e garante logoUrl.
// V13: Relatórios financeiros no Admin (só dono) com meta diária salva
// neste navegador (saveDailyGoal/dailyGoalCents); sem PDV.
// V14: Modo demonstração (só Admin do dono, aba Relatórios): gera ~180
// pedidos fictícios de 30 dias com isDemo=true e selo "Demonstração",
// meta de exemplo R$ 1.000/dia se ainda não houver meta; limpar apaga
// só os fictícios e preserva pedidos reais, cardápio, Pix, conta e meta.
// Migração da chave meu-deli-local-v4 preserva pedidos/conta existentes:
// pedido antigo sem isDemo vira real (false) e a meta antiga continua.
(function(){
const KEY='meu-deli-local-v4';
const ACCOUNT_KEY='meu-deli-conta-cliente';
const seedSettings={"name": "Espaço Di Roma Pizzaria", "tagline": "Mais sabor para os seus momentos!", "announcement": "Pizzas promocionais de 8 fatias por R$ 49,90 · Rodízio completo R$ 64,90 com refrigerante e água", "address": "Av. Francisco Monteiro, 924 — Centro, Ribeirão Pires/SP", "whatsapp": "5511957805064", "instagram": "@espacodiroma_pizzaria", "hours": "Seg a qui e dom, 18h às 23h · Sex, 18h às 23h30 · Sáb, 18h à 0h", "about": "Rodízio de segunda a segunda, pizzas salgadas e doces, calzones e noites com música ao vivo flashback anos 80. Boa música, boa pizza e bons momentos!", "pixKey": "", "pixReceiver": "", "pixCity": "Ribeirão Pires", "deliveryFeeCents": 0, "notificationWhatsapp": "", "logoUrl": "", "facebook": "", "tiktok": "", "storeCep": "", "deliveryPerKmCents": 0, "freeDeliveryAboveCents": 0, "bannerEnabled": true, "bannerTitle": "Rodízio presencial", "bannerText": "Pizzas salgadas e doces à vontade, com refrigerante e água inclusos. Crianças até 8 anos não pagam; de 9 a 11 anos pagam meia. O rodízio é só no local — não entra no pedido online. Reserve sua mesa pelo WhatsApp!", "bannerPriceCents": 6490, "bannerWhatsapp": "", "bannerImageUrl": "", "promoBannerEnabled": true, "promoBannerTitle": "", "promoBannerText": "", "promoBannerImageUrl": "", "sponsorEnabled": false, "sponsorName": "", "sponsorText": "", "sponsorImageUrl": "", "sponsorLink": "", "sponsorLinkKind": "whatsapp", "sponsorClicks": 0, "deliveryMaxKm": 0.0, "dailyGoalCents": 0, "dailyGoalIsExample": false};
const seedItems=[{"id": 1, "name": "Promoção do dia — 1 pizza", "description": "Pizza da promoção do dia nos sabores participantes. Informe o sabor escolhido nas observações do pedido.", "category": "Promoções", "priceCents": 4490, "promoPriceCents": null, "badge": "Promoção do dia", "imageKey": "promo-dia", "imageUrl": "", "available": true, "featured": true, "sortOrder": 1}, {"id": 2, "name": "2 pizzas + calzone grátis", "description": "Na compra de 2 pizzas da promoção, você ganha 1 calzone (calabresa, frango ou mussarela).", "category": "Promoções", "priceCents": 8990, "promoPriceCents": null, "badge": "Calzone grátis", "imageKey": "promo-2-pizzas-calzone", "imageUrl": "", "available": true, "featured": true, "sortOrder": 2}, {"id": 3, "name": "2 pizzas + Coca-Cola 1L grátis", "description": "Duas pizzas promocionais acompanhadas de Coca-Cola 1 litro por conta da casa.", "category": "Promoções", "priceCents": 8980, "promoPriceCents": null, "badge": "Refrigerante grátis", "imageKey": "promo-2-pizzas-coca", "imageUrl": "", "available": true, "featured": true, "sortOrder": 3}, {"id": 4, "name": "Calabresa", "description": "Molho de tomate, mussarela, calabresa fatiada, cebola e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "calabresa", "imageUrl": "", "available": true, "featured": true, "sortOrder": 4}, {"id": 5, "name": "Marguerita", "description": "Molho de tomate, mussarela, tomate em rodelas, manjericão fresco e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "marguerita", "imageUrl": "", "available": true, "featured": true, "sortOrder": 5}, {"id": 6, "name": "Portuguesa", "description": "Molho de tomate, mussarela, presunto, ovo, ervilha, cebola e azeitonas.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "portuguesa", "imageUrl": "", "available": true, "featured": true, "sortOrder": 6}, {"id": 7, "name": "Alho e Óleo", "description": "Molho de tomate, mussarela, alho dourado no azeite e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "alho-e-oleo", "imageUrl": "", "available": true, "featured": false, "sortOrder": 7}, {"id": 8, "name": "Napolitana", "description": "Molho de tomate, mussarela, tomate em rodelas, parmesão e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "napolitana", "imageUrl": "", "available": true, "featured": false, "sortOrder": 8}, {"id": 9, "name": "Paulista", "description": "Molho de tomate, mussarela, presunto, palmito, ervilha e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "paulista", "imageUrl": "", "available": true, "featured": false, "sortOrder": 9}, {"id": 10, "name": "Bacon", "description": "Molho de tomate, mussarela, bacon crocante e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "bacon", "imageUrl": "", "available": true, "featured": false, "sortOrder": 10}, {"id": 11, "name": "Balacatu", "description": "Molho de tomate, calabresa, catupiry e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "balacatu", "imageUrl": "", "available": true, "featured": false, "sortOrder": 11}, {"id": 12, "name": "Toscana", "description": "Molho de tomate, mussarela, calabresa moída, cebola e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "toscana", "imageUrl": "", "available": true, "featured": false, "sortOrder": 12}, {"id": 13, "name": "Baiana", "description": "Molho de tomate, mussarela, calabresa, pimenta, cebola e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "baiana", "imageUrl": "", "available": true, "featured": false, "sortOrder": 13}, {"id": 14, "name": "Calabresa sem cebola", "description": "Molho de tomate, mussarela, calabresa fatiada e orégano, sem cebola.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "calabresa-sem-cebola", "imageUrl": "", "available": true, "featured": false, "sortOrder": 14}, {"id": 15, "name": "Batata Frita", "description": "Molho de tomate, mussarela, batata frita crocante e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "batata-frita", "imageUrl": "", "available": true, "featured": false, "sortOrder": 15}, {"id": 16, "name": "Bauru", "description": "Molho de tomate, mussarela, presunto, tomate e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "bauru", "imageUrl": "", "available": true, "featured": false, "sortOrder": 16}, {"id": 17, "name": "Berinjela", "description": "Molho de tomate, mussarela, berinjela temperada e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "berinjela", "imageUrl": "", "available": true, "featured": false, "sortOrder": 17}, {"id": 18, "name": "Brasileira", "description": "Molho de tomate, mussarela, presunto, milho, ervilha, ovo e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "brasileira", "imageUrl": "", "available": true, "featured": false, "sortOrder": 18}, {"id": 19, "name": "Brócolis", "description": "Molho de tomate, mussarela, brócolis, alho dourado e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "brocolis", "imageUrl": "", "available": true, "featured": false, "sortOrder": 19}, {"id": 20, "name": "Catupiry", "description": "Molho de tomate, mussarela, catupiry cremoso e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "catupiry", "imageUrl": "", "available": true, "featured": false, "sortOrder": 20}, {"id": 21, "name": "Escarola", "description": "Molho de tomate, mussarela, escarola refogada no alho e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "escarola", "imageUrl": "", "available": true, "featured": false, "sortOrder": 21}, {"id": 22, "name": "Milho Verde", "description": "Molho de tomate, mussarela, milho verde e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "milho-verde", "imageUrl": "", "available": true, "featured": false, "sortOrder": 22}, {"id": 23, "name": "Mussarela", "description": "Molho de tomate, mussarela, tomate em rodelas e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "mussarela", "imageUrl": "", "available": true, "featured": false, "sortOrder": 23}, {"id": 24, "name": "Abobrinha", "description": "Molho de tomate, mussarela, abobrinha temperada, parmesão e orégano.", "category": "Pizzas promocionais", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "abobrinha", "imageUrl": "", "available": true, "featured": false, "sortOrder": 24}, {"id": 25, "name": "Brigadeiro", "description": "Chocolate cremoso com granulado de chocolate.", "category": "Pizzas doces", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "brigadeiro", "imageUrl": "", "available": true, "featured": true, "sortOrder": 25}, {"id": 26, "name": "Beijinho", "description": "Leite condensado com coco ralado.", "category": "Pizzas doces", "priceCents": 4990, "promoPriceCents": null, "badge": "", "imageKey": "beijinho", "imageUrl": "", "available": true, "featured": false, "sortOrder": 26}, {"id": 27, "name": "Calzone de Calabresa", "description": "Massa fechada assada no forno, recheada com calabresa, mussarela e molho de tomate.", "category": "Calzones", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "calzone", "imageUrl": "", "available": true, "featured": false, "sortOrder": 27}, {"id": 28, "name": "Calzone de Frango", "description": "Massa fechada assada no forno, recheada com frango desfiado, mussarela e molho de tomate.", "category": "Calzones", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "calzone-frango", "imageUrl": "", "available": true, "featured": false, "sortOrder": 28}, {"id": 29, "name": "Calzone de Mussarela", "description": "Massa fechada assada no forno, recheada com mussarela e molho de tomate.", "category": "Calzones", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "calzone-mussarela", "imageUrl": "", "available": true, "featured": false, "sortOrder": 29}, {"id": 30, "name": "Coca-Cola 1L", "description": "Refrigerante Coca-Cola garrafa de 1 litro, gelado.", "category": "Bebidas", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "coca-cola-1l", "imageUrl": "", "available": true, "featured": false, "sortOrder": 30}, {"id": 31, "name": "Guaraná 1L", "description": "Refrigerante de guaraná garrafa de 1 litro, gelado.", "category": "Bebidas", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "guarana-1l", "imageUrl": "", "available": true, "featured": false, "sortOrder": 31}, {"id": 32, "name": "Água mineral", "description": "Água mineral com ou sem gás.", "category": "Bebidas", "priceCents": 0, "promoPriceCents": null, "badge": "", "imageKey": "agua-mineral", "imageUrl": "", "available": true, "featured": false, "sortOrder": 32}];
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.items&&s.items.length){s.orders=s.orders||[];for(const o of s.orders)if(!('isDemo' in o))o.isDemo=false;s.nextOrder=Math.max(s.nextOrder||1,...s.orders.map(o=>(o.id||0)+1));if(!('customerAccount' in s))s.customerAccount=null;s.items=s.items.filter(x=>!/rod[i\u00ed]zio/i.test((x.category||'')+' '+(x.name||'')));s.settings=s.settings||{};for(const k of['logoUrl','bannerEnabled','bannerTitle','bannerText','bannerPriceCents','bannerWhatsapp','bannerImageUrl','promoBannerEnabled','promoBannerTitle','promoBannerText','promoBannerImageUrl','sponsorEnabled','sponsorName','sponsorText','sponsorImageUrl','sponsorLinkKind','sponsorLink','sponsorClicks','sponsorLastClickAt','dailyGoalCents','dailyGoalIsExample'])if(!(k in s.settings))s.settings[k]=seedSettings[k];save(s);return s;}}catch(e){}const s={settings:{...seedSettings},items:JSON.parse(JSON.stringify(seedItems)),orders:[],nextOrder:1,customerAccount:null};save(s);return s;}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}

/* ---- Taxa de entrega pelo CEP (idêntica ao servidor) ---- */
const cepDigits=(raw)=>String(raw||'').replace(/\D/g,'').slice(0,8);
const formatCep=(raw)=>{const d=cepDigits(raw);return d.length===8?d.slice(0,5)+'-'+d.slice(5):String(raw||'').trim();};
function estimateKmByCep(storeCep,customerCep){const a=cepDigits(storeCep),b=cepDigits(customerCep);if(a.length!==8||b.length!==8)return null;const p=Math.abs(Number(a.slice(0,5))-Number(b.slice(0,5))),suf=Math.abs(Number(a.slice(5))-Number(b.slice(5)));const km=p===0?0.7+suf/2000:0.9+Math.sqrt(p)*0.85+suf/4000;return Math.round(km*10)/10;}
/* Enquanto o lojista não cadastra o CEP da loja no Admin, valem valores de
   EXEMPLO para demonstração (rotulados na interface via
   deliveryConfigIsExample) — não são preços reais da loja. */
function deliveryConfig(st){
  if(!cepDigits(st.storeCep))return{storeCep:'09400-000',baseFeeCents:st.deliveryFeeCents>0?st.deliveryFeeCents:500,perKmCents:100,maxKm:12,freeAboveCents:12000,isExample:true};
  return{storeCep:formatCep(st.storeCep),baseFeeCents:st.deliveryFeeCents||0,perKmCents:st.deliveryPerKmCents||0,maxKm:st.deliveryMaxKm||0,freeAboveCents:st.freeDeliveryAboveCents||0,isExample:false};
}
const brlText=(c)=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const kmText=(km)=>km.toFixed(1).replace('.',',')+' km';
function quoteDelivery(cfg,customerCep,subtotalCents){
  const km=estimateKmByCep(cfg.storeCep,customerCep);
  if(km===null)return{kind:'fallback',feeCents:cfg.baseFeeCents,distanceKm:null,note:'Não foi possível estimar a distância pelo CEP — aplicada só a taxa base de '+brlText(cfg.baseFeeCents)+'.'};
  const feeCents=Math.round((cfg.baseFeeCents+cfg.perKmCents*km)/10)*10;
  if(cfg.maxKm>0&&km>cfg.maxKm)return{kind:'out_of_area',feeCents,distanceKm:km,note:'Fora da área de entrega: distância estimada de '+kmText(km)+' pelo CEP (máximo de '+kmText(cfg.maxKm)+').'};
  if(cfg.freeAboveCents>0&&subtotalCents>=cfg.freeAboveCents)return{kind:'free',feeCents:0,distanceKm:km,note:'Frete grátis em pedidos a partir de '+brlText(cfg.freeAboveCents)+' · distância estimada de '+kmText(km)+' pelo CEP'+(cfg.isExample?' — valores de exemplo desta demonstração':'')+'.'};
  return{kind:'ok',feeCents,distanceKm:km,note:'Taxa base '+brlText(cfg.baseFeeCents)+' + '+brlText(cfg.perKmCents)+'/km × '+kmText(km)+' (distância estimada pelo CEP)'+(cfg.isExample?' — valores de exemplo desta demonstração':'')+'.'};
}
function settingsOut(s){const cfg=deliveryConfig(s.settings);return{...s.settings,hasPix:!!(s.settings.pixKey||'').trim(),deliveryFeeCents:cfg.baseFeeCents,storeCep:cfg.storeCep,deliveryPerKmCents:cfg.perKmCents,deliveryMaxKm:cfg.maxKm,freeDeliveryAboveCents:cfg.freeAboveCents,deliveryConfigIsExample:cfg.isExample,bannerEnabled:!!s.settings.bannerEnabled,promoBannerEnabled:s.settings.promoBannerEnabled!==0&&s.settings.promoBannerEnabled!==false,sponsorEnabled:!!s.settings.sponsorEnabled,sponsorClicks:s.settings.sponsorClicks||0,sponsorLastClickAt:s.settings.sponsorLastClickAt||null,dailyGoalCents:s.settings.dailyGoalCents||0,dailyGoalIsExample:!!s.settings.dailyGoalIsExample,demoOrderCount:(s.orders||[]).filter(o=>o.isDemo).length,sponsorLinkKind:s.settings.sponsorLinkKind||'whatsapp'};}

/* ---- Conta do cliente final (Entrar com Google, neste aparelho) ---- */
function readAccountKey(){try{const a=JSON.parse(localStorage.getItem(ACCOUNT_KEY));return a&&a.email?a:null;}catch(e){return null;}}
function writeAccountKey(a){try{if(a)localStorage.setItem(ACCOUNT_KEY,JSON.stringify(a));else localStorage.removeItem(ACCOUNT_KEY);}catch(e){}}
function normAccount(a){if(!a||!a.email)return null;return{name:a.name||'',email:a.email,phone:a.phone||'',addresses:Array.isArray(a.addresses)?a.addresses:[],orders:Array.isArray(a.orders)?a.orders:[],loggedIn:a.loggedIn===true};}
function currentAccount(s){return normAccount(s.customerAccount)||normAccount(readAccountKey());}
function storeAccount(s,a){s.customerAccount=normAccount(a);writeAccountKey(s.customerAccount);save(s);return s.customerAccount;}

function pixField(id,v){return id+String(v.length).padStart(2,'0')+v;}
function pixNorm(v,max){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 ]/g,'').trim().toUpperCase().slice(0,max);}
function crc16(p){let c=0xffff;for(let i=0;i<p.length;i++){c^=p.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;}return c.toString(16).toUpperCase().padStart(4,'0');}
function pixPayload(key,receiver,city,cents,txid){const merchant=pixField('00','br.gov.bcb.pix')+pixField('01',key.trim());const body=pixField('00','01')+pixField('26',merchant)+pixField('52','0000')+pixField('53','986')+(cents>0?pixField('54',(cents/100).toFixed(2)):'')+pixField('58','BR')+pixField('59',pixNorm(receiver,25)||'LOJA')+pixField('60',pixNorm(city,15)||'RIBEIRAO PIRES')+pixField('62',pixField('05',txid.replace(/[^a-zA-Z0-9]/g,'').slice(0,25)||'***'));const w=body+'6304';return w+crc16(w);}

/* ---- Modo demonstração: pedidos fictícios para apresentar o sistema ----
   Mesma lógica do servidor (server/src/actions.ts): ~180 pedidos dos
   últimos 30 dias (mais no fim de semana e à noite), itens reais e
   precificados do cardápio, bairros de Ribeirão Pires/ABC, pagamentos
   em proporção realista e alguns pedidos recentes em andamento para a
   Cozinha ao vivo. Tudo nasce com isDemo=true e selo "Demonstração";
   limpar apaga só esses. Nomes/telefones genéricos/fictícios
   (telefone 90000-xxxx, sem dono). */
const DEMO_FIRST_NAMES=["Ana","Bruno","Carla","Diego","Fernanda","Gabriel","Juliana","Lucas","Mariana","Paulo","Renata","Thiago","Vanessa","Rodrigo","Camila","Felipe","Aline","Marcos","Beatriz","Rafael","Larissa","André","Patrícia","Vinícius"];
const DEMO_LAST_NAMES=["Silva","Santos","Oliveira","Souza","Costa","Pereira","Almeida","Ferreira","Rodrigues","Gomes","Martins","Araújo","Barbosa","Cardoso","Teixeira","Moreira"];
const DEMO_NEIGHBORHOODS=[["Centro",22],["Jardim Ribeirão Pires",14],["Vila Aurora",12],["Santa Luzia",11],["Ouro Fino Paulista",10],["Jardim Valentina",9],["Vila Suíssa",8],["Jardim Pastoril",7],["Quarta Divisão",7]];
const DEMO_STREETS=["Rua das Flores","Avenida Brasil","Rua São Paulo","Rua dos Ipês","Avenida Francisco Monteiro","Rua Tiradentes","Rua das Palmeiras","Avenida Capitão José Gallo","Rua Santa Cruz","Rua do Comércio"];
const DEMO_NOTES=["","","","","","","","Sem cebola, por favor.","Caprichar no queijo, por favor.","Ponto da massa bem assado.","Entregar na portaria, por favor.","Trocar a azeitona por milho, se possível."];
const demoRand=(min,max)=>min+Math.random()*(max-min);
const demoRandInt=(min,max)=>Math.floor(demoRand(min,max+1));
const demoPick=(options)=>options[Math.floor(Math.random()*options.length)]??options[0];
function demoWeighted(options){const total=options.reduce((a,[,w])=>a+w,0);let roll=Math.random()*total;for(const [value,weight] of options){roll-=weight;if(roll<=0)return value;}return options[options.length-1][0];}
function demoItemWeight(item){const cat=(item.category||'').toLowerCase();if(cat.includes('promoç')&&!cat.includes('promocionais'))return 2.2;if(cat.includes('doce'))return 1.4;if(cat.includes('bebida'))return 1.6;if(cat.includes('calzone'))return 1.2;const favorites=["calabresa","marguerita","portuguesa","mussarela","frango","bacon","catupiry"];return favorites.some(f=>item.name.toLowerCase().includes(f))?4:2.6;}
function generateDemoOrders(s){
  const menu=s.items
    .filter(r=>r.available&&!/rod[ií]zio/i.test((r.category||'')+' '+(r.name||'')))
    .map(r=>({id:r.id,name:r.name,category:r.category,priceCents:r.promoPriceCents??r.priceCents}))
    .filter(r=>r.priceCents>0);
  if(menu.length===0)throw new Error('Cadastre ao menos um item com preço no cardápio para gerar a demonstração.');
  const weightedMenu=menu.map(item=>[item,demoItemWeight(item)]);
  const cfg=deliveryConfig(s.settings);
  /* Horários no fuso da loja (America/Sao_Paulo, UTC-3 fixo), igual ao servidor. */
  const SP_OFFSET_MS=3*60*60*1000;
  const now=new Date();
  const spNow=new Date(now.getTime()-SP_OFFSET_MS);
  const spToday={y:spNow.getUTCFullYear(),m:spNow.getUTCMonth(),d:spNow.getUTCDate()};
  const spMidnightTs=Date.UTC(spToday.y,spToday.m,spToday.d)+SP_OFFSET_MS;
  const dayCounts=[];
  for(let offset=29;offset>=0;offset--){
    const wall=new Date(Date.UTC(spToday.y,spToday.m,spToday.d-offset));
    const dow=wall.getUTCDay();
    const base=dow===5||dow===6?demoRandInt(8,9):dow===0?demoRandInt(6,7):dow===4?demoRandInt(5,6):demoRandInt(4,5);
    dayCounts.push({y:wall.getUTCFullYear(),m:wall.getUTCMonth(),d:wall.getUTCDate(),count:offset===0?Math.max(base,demoRandInt(10,12)):base});
  }
  const rows=[];
  let sequence=0;
  for(const {y,m,d,count} of dayCounts){
    const isToday=y===spToday.y&&m===spToday.m&&d===spToday.d;
    for(let i=0;i<count;i++){
      sequence+=1;
      let createdAt;
      if(isToday){
        const minutesSinceMidnight=Math.max(30,(now.getTime()-spMidnightTs)/60000);
        const minutesAgo=Math.round(demoRand(4,Math.min(330,minutesSinceMidnight)));
        createdAt=Math.max(spMidnightTs+demoRandInt(3,40)*60000,now.getTime()-minutesAgo*60000);
        if(createdAt>now.getTime())createdAt=now.getTime()-demoRandInt(3,20)*60000;
      }else{
        const evening=Math.random()<0.86;
        const hour=evening?demoWeighted([[18,3],[19,5],[20,6],[21,5],[22,3],[23,1]]):demoRandInt(11,14);
        createdAt=Date.UTC(y,m,d,hour,demoRandInt(0,59),demoRandInt(0,59))+SP_OFFSET_MS;
      }
      const lineCount=demoWeighted([[1,45],[2,40],[3,15]]);
      const chosen=new Map();
      for(let l=0;l<lineCount;l++){
        const item=demoWeighted(weightedMenu);
        const qty=demoWeighted([[1,82],[2,15],[3,3]]);
        const current=chosen.get(item.id);
        chosen.set(item.id,{item,qty:(current?current.qty:0)+qty});
      }
      const lines=Array.from(chosen.values()).map(({item,qty})=>({itemId:item.id,name:item.name,qty,unitPriceCents:item.priceCents}));
      const subtotalCents=lines.reduce((a,l)=>a+l.qty*l.unitPriceCents,0);
      const fulfillment=Math.random()<0.72?'entrega':'retirada';
      const neighborhood=demoWeighted(DEMO_NEIGHBORHOODS);
      const addressCep=fulfillment==='entrega'?'094'+demoRandInt(0,9)+demoRandInt(0,9)+'-'+String(demoRandInt(0,999)).padStart(3,'0'):'';
      const quote=fulfillment==='entrega'?quoteDelivery(cfg,addressCep,subtotalCents):null;
      const deliveryFeeCents=quote?quote.feeCents:0;
      const totalCents=subtotalCents+deliveryFeeCents;
      const paymentMethod=demoWeighted([['pix',42],['credito_maquininha',27],['debito_maquininha',16],['dinheiro',15]]);
      const changeForCents=paymentMethod==='dinheiro'&&Math.random()<0.45?Math.ceil((totalCents+1)/5000)*5000:null;
      rows.push({
        trackingToken:Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join(''),
        customerName:demoPick(DEMO_FIRST_NAMES)+' '+demoPick(DEMO_LAST_NAMES),
        customerPhone:'(11) 90000-'+String(1000+sequence).slice(-4),
        fulfillment,
        addressStreet:fulfillment==='entrega'?demoPick(DEMO_STREETS):'',
        addressNumber:fulfillment==='entrega'?String(demoRandInt(18,1890)):'',
        addressComplement:fulfillment==='entrega'&&Math.random()<0.18?'Apto '+demoRandInt(11,184):'',
        addressNeighborhood:fulfillment==='entrega'?neighborhood:'',
        addressReference:'',
        paymentMethod,changeForCents,notes:demoPick(DEMO_NOTES),lines,
        subtotalCents,deliveryFeeCents,totalCents,hasUnpriced:false,
        addressCep,deliveryDistanceKm:quote?quote.distanceKm:null,
        deliveryFeeNote:quote?quote.note:'',status:'concluido',createdAt,
        updatedAt:createdAt+demoRandInt(35,80)*60000,isDemo:true});
    }
  }
  /* Alguns pedidos recentes de hoje em andamento, para a Cozinha ao vivo. */
  const todayRows=rows.filter(r=>r.createdAt>=spMidnightTs).sort((a,b)=>b.createdAt-a.createdAt);
  const liveStatuses=['recebido','recebido','em_preparo','em_preparo','pronto','saiu_entrega'];
  const liveRows=todayRows.slice(0,5);
  const deliveryRow=todayRows.find(r=>r.fulfillment==='entrega'&&!liveRows.includes(r))??todayRows[5];
  if(deliveryRow)liveRows.push(deliveryRow);
  liveStatuses.forEach((status,i)=>{
    const row=liveRows[i];if(!row)return;
    row.status=status==='saiu_entrega'&&row.fulfillment==='retirada'?'pronto':status;
    row.createdAt=Math.max(spMidnightTs+(2+i)*60000,now.getTime()-(4+i*9+demoRandInt(0,5))*60000);
    row.updatedAt=Math.min(now.getTime(),row.createdAt+demoRandInt(2,12)*60000);
  });
  rows.sort((a,b)=>a.createdAt-b.createdAt);
  /* Substitui a demonstração anterior (nunca acumula); pedidos reais,
     cardápio, Pix, conta e configurações não são tocados. Os ids saem
     do mesmo contador dos pedidos reais, sem colidir nem reutilizar. */
  const replaced=s.orders.filter(o=>o.isDemo).length;
  s.orders=s.orders.filter(o=>!o.isDemo);
  for(const row of rows){row.id=s.nextOrder++;s.orders.push(row);}
  s.orders.sort((a,b)=>b.id-a.id);
  /* Sem meta definida, sugere R$ 1.000/dia rotulada como exemplo.
     Meta existente do dono nunca é sobrescrita. */
  let goalExampleSet=false;
  let dailyGoalCents=s.settings.dailyGoalCents||0;
  if(dailyGoalCents<=0){
    dailyGoalCents=100000;goalExampleSet=true;
    s.settings.dailyGoalCents=dailyGoalCents;
    s.settings.dailyGoalIsExample=true;
  }
  save(s);
  return {created:rows.length,replaced,goalExampleSet,dailyGoalCents};
}
function clearDemoOrders(s){
  const removed=s.orders.filter(o=>o.isDemo).length;
  s.orders=s.orders.filter(o=>!o.isDemo);
  save(s);
  return {removed};
}

function handle(action,args){
 const s=load();
 switch(action){
  case 'getCatalog': return {settings:settingsOut(s),items:s.items.filter(x=>!/rod[i\u00ed]zio/i.test((x.category||'')+' '+(x.name||''))),isOwner:true};
  case 'seedCatalog': return {seeded:false,count:s.items.length};
  case 'saveItem': {let id=args.id;const vals={name:args.name,description:args.description,category:args.category,priceCents:args.priceCents,promoPriceCents:args.promoPriceCents,badge:args.badge,imageKey:args.imageKey,imageUrl:args.imageUrl,available:args.available,featured:args.featured,sortOrder:args.sortOrder};if(id){const i=s.items.findIndex(x=>x.id===id);if(i>=0)s.items[i]={id,...vals};}else{id=Math.max(0,...s.items.map(x=>x.id))+1;s.items.push({id,...vals});}save(s);return{id};}
  case 'deleteItem': s.items=s.items.filter(x=>x.id!==args.id);save(s);return{ok:true};
  case 'saveSettings': {const {hasPix,deliveryConfigIsExample,sponsorClicks,sponsorLastClickAt,dailyGoalCents,dailyGoalIsExample,demoOrderCount,...rest}=args;rest.storeCep=formatCep(rest.storeCep||'');s.settings={...s.settings,...rest};save(s);return{ok:true};}
  case 'saveLogo': s.settings.logoUrl=args.logoUrl;save(s);return{ok:true};
  case 'uploadImage': return {url:'data:'+args.mimeType+';base64,'+args.dataBase64};
  /* Conta do cliente: o app guarda o perfil neste aparelho
     (localStorage meu-deli-conta-cliente); estas ações espelham o mesmo
     registro para qualquer chamada via /actions. */
  case 'getCustomerAccount': return {account:currentAccount(s)};
  case 'saveCustomerAccount':
  case 'updateCustomerAccount': return {ok:true,account:storeAccount(s,args.account||args)};
  case 'deleteCustomerAccount': storeAccount(s,null);return{ok:true};
  case 'logoutCustomerAccount': {const a=currentAccount(s);if(a){a.loggedIn=false;storeAccount(s,a);}return{ok:true};}
  case 'saveCustomerAddress': {const a=currentAccount(s);if(!a)throw new Error('Entre na sua conta para salvar endereços.');const addr={...(args.address||args)};if(!addr.id)addr.id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);addr.cep=formatCep(addr.cep||'');const i=a.addresses.findIndex(x=>x.id===addr.id);if(i>=0)a.addresses[i]=addr;else a.addresses.push(addr);storeAccount(s,a);return{ok:true,address:addr,account:a};}
  case 'deleteCustomerAddress': {const a=currentAccount(s);if(a){a.addresses=a.addresses.filter(x=>x.id!==args.id&&x.id!==args.addressId);storeAccount(s,a);}return{ok:true,account:a};}
  case 'listCustomerOrders':
  case 'getCustomerOrders': {const a=currentAccount(s);return{orders:a?a.orders:[]};}
  case 'placeOrder': {
    if(args.customerPhone.replace(/\D/g,'').length<10)throw new Error('Informe um telefone válido com DDD.');
    if(args.fulfillment==='entrega'&&(!args.addressStreet||!args.addressNumber||!args.addressNeighborhood))throw new Error('Para entrega, informe rua, número e bairro.');
    if(args.paymentMethod==='pix'&&!(s.settings.pixKey||'').trim())throw new Error('A loja ainda não cadastrou a chave Pix. Escolha outra forma de pagamento.');
    const lines=args.lines.map(l=>{const it=s.items.find(x=>x.id===l.itemId);if(!it)throw new Error('Um dos itens do pedido não existe mais no cardápio.');if(!it.available)throw new Error('"'+it.name+'" está esgotado hoje. Remova do pedido para continuar.');return{itemId:it.id,name:it.name,qty:l.qty,unitPriceCents:it.promoPriceCents??it.priceCents};});
    const subtotalCents=lines.reduce((a,l)=>a+l.unitPriceCents*l.qty,0);
    const hasUnpriced=lines.some(l=>l.unitPriceCents===0);
    /* Taxa calculada pelo CEP do cliente (base + valor por km), com frete
       grátis acima do valor configurado; fora da área, recusa a entrega. */
    const quote=args.fulfillment==='entrega'?quoteDelivery(deliveryConfig(s.settings),args.addressCep||'',subtotalCents):null;
    if(quote&&quote.kind==='out_of_area')throw new Error(quote.note+' Escolha retirar na loja ou fale com a gente pelo WhatsApp.');
    const deliveryFeeCents=quote?quote.feeCents:0;
    const totalCents=subtotalCents+deliveryFeeCents;
    if(args.paymentMethod==='dinheiro'&&args.changeForCents!=null&&args.changeForCents>0&&args.changeForCents<totalCents)throw new Error('O valor para troco é menor que o total do pedido.');
    const id=s.nextOrder++;const now=Date.now();
    const trackingToken=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
    const order={id,trackingToken,customerName:args.customerName,customerPhone:args.customerPhone,fulfillment:args.fulfillment,addressStreet:args.fulfillment==='entrega'?args.addressStreet:'',addressNumber:args.fulfillment==='entrega'?args.addressNumber:'',addressComplement:args.fulfillment==='entrega'?args.addressComplement:'',addressNeighborhood:args.fulfillment==='entrega'?args.addressNeighborhood:'',addressReference:args.fulfillment==='entrega'?args.addressReference:'',paymentMethod:args.paymentMethod,changeForCents:args.paymentMethod==='dinheiro'?args.changeForCents:null,notes:args.notes,lines,subtotalCents,deliveryFeeCents,totalCents,hasUnpriced,status:'recebido',createdAt:now,isDemo:false,addressCep:args.fulfillment==='entrega'?formatCep(args.addressCep||''):'',deliveryDistanceKm:quote?quote.distanceKm:null,deliveryFeeNote:quote?quote.note:''};
    s.orders.unshift(order);save(s);
    return{orderId:id,trackingToken,subtotalCents,deliveryFeeCents,totalCents,hasUnpriced,paymentMethod:args.paymentMethod,pixPayload:args.paymentMethod==='pix'?pixPayload(s.settings.pixKey,s.settings.pixReceiver||s.settings.name,s.settings.pixCity,totalCents,'PEDIDO'+id):null,pixKey:args.paymentMethod==='pix'?s.settings.pixKey:'',status:'recebido',customerName:args.customerName,customerPhone:args.customerPhone,fulfillment:args.fulfillment,addressStreet:order.addressStreet,addressNumber:order.addressNumber,addressComplement:order.addressComplement,addressNeighborhood:order.addressNeighborhood,addressReference:order.addressReference,addressCep:order.addressCep,deliveryDistanceKm:order.deliveryDistanceKm,deliveryFeeNote:order.deliveryFeeNote,notes:args.notes,lines,createdAt:now};
  }
  case 'getOrderStatus': {const o=s.orders.find(x=>x.id===args.orderId&&x.trackingToken===args.trackingToken);return o?{found:true,status:o.status,totalCents:o.totalCents,paymentMethod:o.paymentMethod}:{found:false,status:null,totalCents:0,paymentMethod:null};}
  case 'listOrders': return {orders:[...s.orders].sort((a,b)=>b.id-a.id).slice(0,500).map(({trackingToken,...o})=>({addressCep:'',deliveryDistanceKm:null,deliveryFeeNote:'',...o,isDemo:!!o.isDemo}))};
  case 'updateOrderStatus': {const o=s.orders.find(x=>x.id===args.orderId);if(o)o.status=args.status;save(s);return{ok:true};}
  case 'trackSponsorClick': {const st=s.settings;if(st.sponsorEnabled&&(st.sponsorName||'').trim()&&(st.sponsorLink||'').trim()){st.sponsorClicks=(st.sponsorClicks||0)+1;st.sponsorLastClickAt=Date.now();save(s);}return{ok:true,clicks:st.sponsorClicks||0};}
  case 'resetSponsorClicks': s.settings.sponsorClicks=0;s.settings.sponsorLastClickAt=null;save(s);return{ok:true};
  case 'saveDailyGoal': {const v=Math.max(0,Math.min(100000000,Math.round(args.dailyGoalCents||0)));s.settings.dailyGoalCents=v;s.settings.dailyGoalIsExample=false;save(s);return{ok:true,dailyGoalCents:v};}
  case 'generateDemoOrders': return generateDemoOrders(s);
  case 'clearDemoOrders': return clearDemoOrders(s);
  default: throw new Error('Ação não disponível nesta versão.');
 }
}
const origFetch=window.fetch.bind(window);
window.fetch=async function(input,init){
 const url=typeof input==='string'?input:(input&&input.url)||'';
 if(/\/actions(\?|$)/.test(url)||url.endsWith('./actions')||url==='actions'){
   try{
     let body=(init&&init.body)||'{}';
     if(typeof body!=='string')body=await new Response(body).text();
     const req=JSON.parse(body||'{}');
     const result=handle(req.action,req.args||{});
     return new Response(JSON.stringify({data:result}),{status:200,headers:{'content-type':'application/json'}});
   }catch(e){
     return new Response(JSON.stringify({error:e.message||'Erro'}),{status:400,headers:{'content-type':'application/json'}});
   }
 }
 return origFetch(input,init);
};
})();

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import * as schema from "./schema";

const itemShape = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  priceCents: z.number(),
  promoPriceCents: z.number().nullable(),
  badge: z.string(),
  imageKey: z.string(),
  imageUrl: z.string(),
  available: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.number(),
});

const settingsShape = z.object({
  name: z.string(),
  tagline: z.string(),
  announcement: z.string(),
  address: z.string(),
  whatsapp: z.string(),
  instagram: z.string(),
  hours: z.string(),
  about: z.string(),
  pixKey: z.string(),
  pixReceiver: z.string(),
  pixCity: z.string(),
  deliveryFeeCents: z.number(),
  notificationWhatsapp: z.string(),
  logoUrl: z.string(),
  facebook: z.string(),
  tiktok: z.string(),
  hasPix: z.boolean(),
  storeCep: z.string(),
  deliveryPerKmCents: z.number(),
  deliveryMaxKm: z.number(),
  freeDeliveryAboveCents: z.number(),
  deliveryConfigIsExample: z.boolean(),
  bannerEnabled: z.boolean(),
  bannerTitle: z.string(),
  bannerText: z.string(),
  bannerPriceCents: z.number(),
  bannerWhatsapp: z.string(),
  bannerImageUrl: z.string(),
  promoBannerEnabled: z.boolean(),
  promoBannerTitle: z.string(),
  promoBannerText: z.string(),
  promoBannerImageUrl: z.string(),
  sponsorEnabled: z.boolean(),
  sponsorName: z.string(),
  sponsorText: z.string(),
  sponsorImageUrl: z.string(),
  sponsorLinkKind: z.enum(["whatsapp", "instagram", "site"]),
  sponsorLink: z.string(),
  sponsorClicks: z.number(),
  sponsorLastClickAt: z.number().nullable(),
  dailyGoalCents: z.number(),
  dailyGoalIsExample: z.boolean(),
  demoOrderCount: z.number(),
});

const paymentMethodShape = z.enum(["pix", "credito_maquininha", "debito_maquininha", "dinheiro"]);
const orderStatusShape = z.enum(["recebido", "em_preparo", "pronto", "saiu_entrega", "concluido", "cancelado"]);
const orderLineShape = z.object({
  itemId: z.number(),
  name: z.string(),
  qty: z.number(),
  unitPriceCents: z.number(),
});
const orderShape = z.object({
  id: z.number(),
  customerName: z.string(),
  customerPhone: z.string(),
  fulfillment: z.enum(["entrega", "retirada"]),
  addressStreet: z.string(),
  addressNumber: z.string(),
  addressComplement: z.string(),
  addressNeighborhood: z.string(),
  addressReference: z.string(),
  paymentMethod: paymentMethodShape,
  changeForCents: z.number().nullable(),
  notes: z.string(),
  lines: z.array(orderLineShape),
  subtotalCents: z.number(),
  deliveryFeeCents: z.number(),
  totalCents: z.number(),
  hasUnpriced: z.boolean(),
  status: orderStatusShape,
  createdAt: z.number(),
  addressCep: z.string(),
  deliveryDistanceKm: z.number().nullable(),
  deliveryFeeNote: z.string(),
  isDemo: z.boolean(),
});

/* Código Pix copia e cola (BR Code / EMV) com valor exato do pedido. */
function pixField(id: string, value: string) {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}
function pixNormalize(value: string, max: number) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, max);
}
function crc16(payload: string) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
function buildPixPayload(key: string, receiver: string, city: string, amountCents: number, txid: string) {
  const merchant = pixField("00", "br.gov.bcb.pix") + pixField("01", key.trim());
  const amount = (amountCents / 100).toFixed(2);
  const body =
    pixField("00", "01") +
    pixField("26", merchant) +
    pixField("52", "0000") +
    pixField("53", "986") +
    (amountCents > 0 ? pixField("54", amount) : "") +
    pixField("58", "BR") +
    pixField("59", pixNormalize(receiver, 25) || "LOJA") +
    pixField("60", pixNormalize(city, 15) || "RIBEIRAO PIRES") +
    pixField("62", pixField("05", txid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25) || "***"));
  const withCrcLabel = `${body}6304`;
  return withCrcLabel + crc16(withCrcLabel);
}

const itemInput = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, "Informe o nome do item.").max(90),
  description: z.string().trim().max(320),
  category: z.string().trim().min(1, "Informe a categoria.").max(50),
  priceCents: z.number().int().min(0).max(1000000),
  promoPriceCents: z.number().int().min(0).max(1000000).nullable(),
  badge: z.string().trim().max(40),
  imageKey: z.string().trim().max(40),
  imageUrl: z.string().trim().max(600),
  available: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
});

/* ---- Taxa de entrega calculada pelo CEP ----
   Protótipo sem geocodificação: a distância é ESTIMADA a partir dos CEPs
   (prefixo de 5 dígitos + sufixo), de forma determinística — a mesma conta
   roda no cliente (prévia em tempo real) e aqui (valor que vale no pedido).
   Na versão final (Hostinger) entra a consulta real de CEP/distância. */
const cepDigits = (raw: string) => raw.replace(/\D/g, "").slice(0, 8);
const formatCep = (raw: string) => {
  const d = cepDigits(raw);
  return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : raw.trim();
};

/** Distância estimada em km entre dois CEPs; null se algum CEP for inválido. */
function estimateKmByCep(storeCep: string, customerCep: string): number | null {
  const a = cepDigits(storeCep);
  const b = cepDigits(customerCep);
  if (a.length !== 8 || b.length !== 8) return null;
  const prefixDiff = Math.abs(Number(a.slice(0, 5)) - Number(b.slice(0, 5)));
  const suffixDiff = Math.abs(Number(a.slice(5)) - Number(b.slice(5)));
  const km = prefixDiff === 0
    ? 0.7 + suffixDiff / 2000
    : 0.9 + Math.sqrt(prefixDiff) * 0.85 + suffixDiff / 4000;
  return Math.round(km * 10) / 10;
}

type DeliveryConfig = {
  storeCep: string;
  baseFeeCents: number;
  perKmCents: number;
  maxKm: number; // 0 = sem limite
  freeAboveCents: number; // 0 = sem frete grátis
  isExample: boolean;
};

/** Configuração vigente da entrega. Enquanto o lojista não cadastra o CEP da
    loja no Admin, valem valores de EXEMPLO para demonstração (rotulados na
    interface) — não são preços reais da loja. */
function deliveryConfig(s: typeof schema.settings.$inferSelect): DeliveryConfig {
  if (!cepDigits(s.storeCep)) {
    return {
      storeCep: "09400-000",
      baseFeeCents: s.deliveryFeeCents > 0 ? s.deliveryFeeCents : 500,
      perKmCents: 100,
      maxKm: 12,
      freeAboveCents: 12000,
      isExample: true,
    };
  }
  return {
    storeCep: formatCep(s.storeCep),
    baseFeeCents: s.deliveryFeeCents,
    perKmCents: s.deliveryPerKmCents,
    maxKm: s.deliveryMaxKmTenths / 10,
    freeAboveCents: s.freeDeliveryAboveCents,
    isExample: false,
  };
}

const brlText = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const kmText = (km: number) => `${km.toFixed(1).replace(".", ",")} km`;

type DeliveryQuote =
  | { kind: "ok"; feeCents: number; distanceKm: number; note: string }
  | { kind: "free"; feeCents: 0; distanceKm: number; note: string }
  | { kind: "out_of_area"; feeCents: number; distanceKm: number; note: string }
  | { kind: "fallback"; feeCents: number; distanceKm: null; note: string };

/** Calcula a taxa de entrega para o CEP do cliente. Nunca trava o pedido:
    se não der para estimar, cobra só a taxa base e avisa na nota. */
function quoteDelivery(cfg: DeliveryConfig, customerCep: string, subtotalCents: number): DeliveryQuote {
  const km = estimateKmByCep(cfg.storeCep, customerCep);
  if (km === null) {
    return {
      kind: "fallback",
      feeCents: cfg.baseFeeCents,
      distanceKm: null,
      note: `Não foi possível estimar a distância pelo CEP — aplicada só a taxa base de ${brlText(cfg.baseFeeCents)}.`,
    };
  }
  const feeCents = Math.round((cfg.baseFeeCents + cfg.perKmCents * km) / 10) * 10;
  if (cfg.maxKm > 0 && km > cfg.maxKm) {
    return {
      kind: "out_of_area",
      feeCents,
      distanceKm: km,
      note: `Fora da área de entrega: distância estimada de ${kmText(km)} pelo CEP (máximo de ${kmText(cfg.maxKm)}).`,
    };
  }
  if (cfg.freeAboveCents > 0 && subtotalCents >= cfg.freeAboveCents) {
    return {
      kind: "free",
      feeCents: 0,
      distanceKm: km,
      note: `Frete grátis em pedidos a partir de ${brlText(cfg.freeAboveCents)} · distância estimada de ${kmText(km)} pelo CEP${cfg.isExample ? " — valores de exemplo desta demonstração" : ""}.`,
    };
  }
  return {
    kind: "ok",
    feeCents,
    distanceKm: km,
    note: `Taxa base ${brlText(cfg.baseFeeCents)} + ${brlText(cfg.perKmCents)}/km × ${kmText(km)} (distância estimada pelo CEP)${cfg.isExample ? " — valores de exemplo desta demonstração" : ""}.`,
  };
}

function requireOwner(ctx: Ctx) {
  if (!ctx.viewer || !ctx.viewer.isOwner) {
    throw new Error("A área do lojista é exclusiva do dono do catálogo.");
  }
}

type SeedItem = [string, string, string, number, number | null, string, string, boolean, boolean];
// [nome, descrição, categoria, preço centavos, promo, selo, imageKey, disponível, destaque]
const P = "Pizzas promocionais";
const seedItems: SeedItem[] = [
  ["Promoção do dia — 1 pizza", "Pizza da promoção do dia nos sabores participantes. Informe o sabor escolhido nas observações do pedido.", "Promoções", 4490, null, "Promoção do dia", "promo-dia", true, true],
  ["2 pizzas + calzone grátis", "Na compra de 2 pizzas da promoção, você ganha 1 calzone (calabresa, frango ou mussarela).", "Promoções", 8990, null, "Calzone grátis", "promo-2-pizzas-calzone", true, true],
  ["2 pizzas + Coca-Cola 1L grátis", "Duas pizzas promocionais acompanhadas de Coca-Cola 1 litro por conta da casa.", "Promoções", 8980, null, "Refrigerante grátis", "promo-2-pizzas-coca", true, true],
  ["Calabresa", "Molho de tomate, mussarela, calabresa fatiada, cebola e orégano.", P, 4990, null, "", "calabresa", true, true],
  ["Marguerita", "Molho de tomate, mussarela, tomate em rodelas, manjericão fresco e orégano.", P, 4990, null, "", "marguerita", true, true],
  ["Portuguesa", "Molho de tomate, mussarela, presunto, ovo, ervilha, cebola e azeitonas.", P, 4990, null, "", "portuguesa", true, true],
  ["Alho e Óleo", "Molho de tomate, mussarela, alho dourado no azeite e orégano.", P, 4990, null, "", "alho-e-oleo", true, false],
  ["Napolitana", "Molho de tomate, mussarela, tomate em rodelas, parmesão e orégano.", P, 4990, null, "", "napolitana", true, false],
  ["Paulista", "Molho de tomate, mussarela, presunto, palmito, ervilha e orégano.", P, 4990, null, "", "paulista", true, false],
  ["Bacon", "Molho de tomate, mussarela, bacon crocante e orégano.", P, 4990, null, "", "bacon", true, false],
  ["Balacatu", "Molho de tomate, calabresa, catupiry e orégano.", P, 4990, null, "", "balacatu", true, false],
  ["Toscana", "Molho de tomate, mussarela, calabresa moída, cebola e orégano.", P, 4990, null, "", "toscana", true, false],
  ["Baiana", "Molho de tomate, mussarela, calabresa, pimenta, cebola e orégano.", P, 4990, null, "", "baiana", true, false],
  ["Calabresa sem cebola", "Molho de tomate, mussarela, calabresa fatiada e orégano, sem cebola.", P, 4990, null, "", "calabresa-sem-cebola", true, false],
  ["Batata Frita", "Molho de tomate, mussarela, batata frita crocante e orégano.", P, 4990, null, "", "batata-frita", true, false],
  ["Bauru", "Molho de tomate, mussarela, presunto, tomate e orégano.", P, 4990, null, "", "bauru", true, false],
  ["Berinjela", "Molho de tomate, mussarela, berinjela temperada e orégano.", P, 4990, null, "", "berinjela", true, false],
  ["Brasileira", "Molho de tomate, mussarela, presunto, milho, ervilha, ovo e orégano.", P, 4990, null, "", "brasileira", true, false],
  ["Brócolis", "Molho de tomate, mussarela, brócolis, alho dourado e orégano.", P, 4990, null, "", "brocolis", true, false],
  ["Catupiry", "Molho de tomate, mussarela, catupiry cremoso e orégano.", P, 4990, null, "", "catupiry", true, false],
  ["Escarola", "Molho de tomate, mussarela, escarola refogada no alho e orégano.", P, 4990, null, "", "escarola", true, false],
  ["Milho Verde", "Molho de tomate, mussarela, milho verde e orégano.", P, 4990, null, "", "milho-verde", true, false],
  ["Mussarela", "Molho de tomate, mussarela, tomate em rodelas e orégano.", P, 4990, null, "", "mussarela", true, false],
  ["Abobrinha", "Molho de tomate, mussarela, abobrinha temperada, parmesão e orégano.", P, 4990, null, "", "abobrinha", true, false],
  ["Brigadeiro", "Chocolate cremoso com granulado de chocolate.", "Pizzas doces", 4990, null, "", "brigadeiro", true, true],
  ["Beijinho", "Leite condensado com coco ralado.", "Pizzas doces", 4990, null, "", "beijinho", true, false],
  ["Calzone de Calabresa", "Massa fechada assada no forno, recheada com calabresa, mussarela e molho de tomate.", "Calzones", 0, null, "", "calzone", true, false],
  ["Calzone de Frango", "Massa fechada assada no forno, recheada com frango desfiado, mussarela e molho de tomate.", "Calzones", 0, null, "", "calzone-frango", true, false],
  ["Calzone de Mussarela", "Massa fechada assada no forno, recheada com mussarela e molho de tomate.", "Calzones", 0, null, "", "calzone-mussarela", true, false],
  ["Coca-Cola 1L", "Refrigerante Coca-Cola garrafa de 1 litro, gelado.", "Bebidas", 0, null, "", "coca-cola-1l", true, false],
  ["Guaraná 1L", "Refrigerante de guaraná garrafa de 1 litro, gelado.", "Bebidas", 0, null, "", "guarana-1l", true, false],
  ["Água mineral", "Água mineral com ou sem gás.", "Bebidas", 0, null, "", "agua-mineral", true, false],
];

const seedSettings = {
  id: 1,
  name: "Espaço Di Roma Pizzaria",
  tagline: "Mais sabor para os seus momentos!",
  announcement: "Pizzas promocionais de 8 fatias por R$ 49,90 · Rodízio completo R$ 64,90 com refrigerante e água",
  address: "Av. Francisco Monteiro, 924 — Centro, Ribeirão Pires/SP",
  whatsapp: "5511957805064",
  instagram: "@espacodiroma_pizzaria",
  hours: "Seg a qui e dom, 18h às 23h · Sex, 18h às 23h30 · Sáb, 18h à 0h",
  about: "Rodízio de segunda a segunda, pizzas salgadas e doces, calzones e noites com música ao vivo flashback anos 80. Boa música, boa pizza e bons momentos!",
  pixKey: "",
  pixReceiver: "",
  pixCity: "Ribeirão Pires",
  deliveryFeeCents: 0,
  notificationWhatsapp: "",
  logoUrl: "",
  facebook: "",
  tiktok: "",
  storeCep: "",
  deliveryPerKmCents: 0,
  deliveryMaxKmTenths: 0,
  freeDeliveryAboveCents: 0,
  bannerEnabled: 1,
  bannerTitle: "Rodízio presencial",
  bannerText: "Pizzas salgadas e doces à vontade, com refrigerante e água inclusos. Crianças até 8 anos não pagam; de 9 a 11 anos pagam meia. O rodízio é só no local — não entra no pedido online. Reserve sua mesa pelo WhatsApp!",
  bannerPriceCents: 6490,
  bannerWhatsapp: "",
  bannerImageUrl: "",
  promoBannerEnabled: 1,
  promoBannerTitle: "",
  promoBannerText: "",
  promoBannerImageUrl: "",
  sponsorEnabled: 1,
  sponsorName: "M&M Frios e Laticínios",
  sponsorText: "",
  sponsorImageUrl: "",
  sponsorLinkKind: "site" as const,
  sponsorLink: "http://www.mmfrios.com.br/index.asp",
  sponsorClicks: 0,
  sponsorLastClickAt: null,
  dailyGoalCents: 0,
  dailyGoalIsExample: 0,
};

/* ---- Modo demonstração: pedidos fictícios para apresentar o sistema ----
   Gera ~180 pedidos dos últimos 30 dias (mais no fim de semana e à noite)
   com itens reais e precificados do cardápio, bairros de Ribeirão
   Pires/ABC, pagamentos em proporção realista e alguns pedidos recentes
   em andamento para a Cozinha ao vivo. Tudo nasce com is_demo = 1 e selo
   "Demonstração" na interface; limpar apaga só essas linhas. Nomes e
   telefones são genéricos/fictícios (telefone 90000-xxxx, sem dono). */
const DEMO_FIRST_NAMES = [
  "Ana", "Bruno", "Carla", "Diego", "Fernanda", "Gabriel", "Juliana", "Lucas",
  "Mariana", "Paulo", "Renata", "Thiago", "Vanessa", "Rodrigo", "Camila",
  "Felipe", "Aline", "Marcos", "Beatriz", "Rafael", "Larissa", "André",
  "Patrícia", "Vinícius",
];
const DEMO_LAST_NAMES = [
  "Silva", "Santos", "Oliveira", "Souza", "Costa", "Pereira", "Almeida",
  "Ferreira", "Rodrigues", "Gomes", "Martins", "Araújo", "Barbosa", "Cardoso",
  "Teixeira", "Moreira",
];
/* Bairros plausíveis de Ribeirão Pires/ABC, com peso (Centro pede mais). */
const DEMO_NEIGHBORHOODS: [string, number][] = [
  ["Centro", 22], ["Jardim Ribeirão Pires", 14], ["Vila Aurora", 12],
  ["Santa Luzia", 11], ["Ouro Fino Paulista", 10], ["Jardim Valentina", 9],
  ["Vila Suíssa", 8], ["Jardim Pastoril", 7], ["Quarta Divisão", 7],
];
const DEMO_STREETS = [
  "Rua das Flores", "Avenida Brasil", "Rua São Paulo", "Rua dos Ipês",
  "Avenida Francisco Monteiro", "Rua Tiradentes", "Rua das Palmeiras",
  "Avenida Capitão José Gallo", "Rua Santa Cruz", "Rua do Comércio",
];
const DEMO_NOTES = [
  "", "", "", "", "", "", "",
  "Sem cebola, por favor.",
  "Caprichar no queijo, por favor.",
  "Ponto da massa bem assado.",
  "Entregar na portaria, por favor.",
  "Trocar a azeitona por milho, se possível.",
];

const demoRand = (min: number, max: number) => min + Math.random() * (max - min);
const demoRandInt = (min: number, max: number) => Math.floor(demoRand(min, max + 1));
function demoPick<T>(options: readonly T[]): T {
  return options[Math.floor(Math.random() * options.length)] ?? options[0] as T;
}
function demoWeighted<T>(options: readonly (readonly [T, number])[]): T {
  const total = options.reduce((a, [, w]) => a + w, 0);
  let roll = Math.random() * total;
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return (options[options.length - 1] as readonly [T, number])[0];
}

type DemoItem = { id: number; name: string; category: string; priceCents: number };

/** Peso de cada item no sorteio: pizza promocional é o carro-chefe;
    promoção/combo e doce entram menos; bebida/calzone precificados, idem. */
function demoItemWeight(item: DemoItem): number {
  const cat = item.category.toLowerCase();
  if (cat.includes("promoç") && !cat.includes("promocionais")) return 2.2;
  if (cat.includes("doce")) return 1.4;
  if (cat.includes("bebida")) return 1.6;
  if (cat.includes("calzone")) return 1.2;
  const favorites = ["calabresa", "marguerita", "portuguesa", "mussarela", "frango", "bacon", "catupiry"];
  return favorites.some((f) => item.name.toLowerCase().includes(f)) ? 4 : 2.6;
}

export const Actions = {
  getCatalog: defineAction({
    description: "Retorna configurações da loja e todos os itens do catálogo.",
    request: z.object({}),
    response: z.object({
      settings: settingsShape.nullable(),
      items: z.array(itemShape),
      isOwner: z.boolean(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [s] = await db.select().from(schema.settings).limit(1);
      const rows = await db.select().from(schema.items).orderBy(asc(schema.items.sortOrder), asc(schema.items.id));
      const isOwner = ctx.viewer ? ctx.viewer.isOwner : false;
      const cfg = s ? deliveryConfig(s) : null;
      // Contagem dos pedidos fictícios do Modo demonstração (só o dono vê;
      // visitante não precisa saber que existe demonstração ativa).
      const [demoRow] = isOwner
        ? await db.select({ count: sql<number>`count(*)` }).from(schema.orders)
            .where(eq(schema.orders.isDemo, 1))
        : [undefined];
      return {
        settings: s && cfg
          ? {
              name: s.name, tagline: s.tagline, announcement: s.announcement, address: s.address,
              whatsapp: s.whatsapp, instagram: s.instagram, hours: s.hours, about: s.about,
              // Chave Pix e número de notificações só para o dono; visitante só sabe se há Pix.
              pixKey: isOwner ? s.pixKey : "", pixReceiver: s.pixReceiver, pixCity: s.pixCity,
              // Taxa base vigente (a de exemplo enquanto o CEP da loja não é cadastrado).
              deliveryFeeCents: cfg.baseFeeCents,
              notificationWhatsapp: isOwner ? s.notificationWhatsapp : "",
              logoUrl: s.logoUrl, facebook: s.facebook, tiktok: s.tiktok,
              hasPix: s.pixKey.trim().length > 0,
              storeCep: cfg.storeCep,
              deliveryPerKmCents: cfg.perKmCents,
              deliveryMaxKm: cfg.maxKm,
              freeDeliveryAboveCents: cfg.freeAboveCents,
              deliveryConfigIsExample: cfg.isExample,
              bannerEnabled: s.bannerEnabled === 1,
              bannerTitle: s.bannerTitle,
              bannerText: s.bannerText,
              bannerPriceCents: s.bannerPriceCents,
              bannerWhatsapp: s.bannerWhatsapp,
              bannerImageUrl: s.bannerImageUrl,
              promoBannerEnabled: s.promoBannerEnabled === 1,
              promoBannerTitle: s.promoBannerTitle,
              promoBannerText: s.promoBannerText,
              promoBannerImageUrl: s.promoBannerImageUrl,
              sponsorEnabled: s.sponsorEnabled === 1,
              sponsorName: s.sponsorName,
              sponsorText: s.sponsorText,
              sponsorImageUrl: s.sponsorImageUrl,
              sponsorLinkKind: s.sponsorLinkKind,
              sponsorLink: s.sponsorLink,
              // Cliques do patrocinador são dado comercial da loja: só o dono vê.
              sponsorClicks: isOwner ? s.sponsorClicks : 0,
              sponsorLastClickAt: isOwner ? s.sponsorLastClickAt : null,
              // Meta de vendas é financeiro da loja: só o dono vê.
              dailyGoalCents: isOwner ? s.dailyGoalCents : 0,
              dailyGoalIsExample: isOwner ? s.dailyGoalIsExample === 1 : false,
              demoOrderCount: isOwner ? (demoRow?.count ?? 0) : 0,
            }
          : null,
        // Rodízio é só presencial (banner de reserva): nunca volta como
        // item comprável do cardápio, mesmo se existir linha antiga.
        items: rows
          .filter((r) => !/rod[ií]zio/i.test(`${r.category} ${r.name}`))
          .map((r) => ({
          id: r.id, name: r.name, description: r.description, category: r.category,
          priceCents: r.priceCents, promoPriceCents: r.promoPriceCents, badge: r.badge,
          imageKey: r.imageKey, imageUrl: r.imageUrl,
            available: r.available === 1, featured: r.featured === 1, sortOrder: r.sortOrder,
          })),
        isOwner: ctx.viewer ? ctx.viewer.isOwner : false,
      };
    },
  }),

  seedCatalog: defineAction({
    description: "Popula o catálogo uma única vez com os dados públicos do Espaço Di Roma (só roda se estiver vazio).",
    request: z.object({}),
    response: z.object({ seeded: z.boolean(), count: z.number() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.items).limit(1);
      if (existing.length > 0) return { seeded: false, count: 0 };
      await db.insert(schema.settings).values(seedSettings);
      await db.insert(schema.items).values(
        seedItems.map(([name, description, category, priceCents, promoPriceCents, badge, imageKey, available, featured], i) => ({
          name, description, category, priceCents, promoPriceCents, badge, imageKey,
          imageUrl: "", available: available ? 1 : 0, featured: featured ? 1 : 0, sortOrder: i + 1,
        })),
      );
      ctx.invalidateQueries();
      return { seeded: true, count: seedItems.length };
    },
  }),

  saveItem: defineAction({
    description: "Cria ou atualiza um item do catálogo (área do lojista).",
    request: itemInput,
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const values = {
        name: args.name, description: args.description, category: args.category,
        priceCents: args.priceCents, promoPriceCents: args.promoPriceCents,
        badge: args.badge, imageKey: args.imageKey, imageUrl: args.imageUrl,
        available: args.available ? 1 : 0, featured: args.featured ? 1 : 0, sortOrder: args.sortOrder,
      };
      if (args.id) {
        await db.update(schema.items).set(values).where(eq(schema.items.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [row] = await db.insert(schema.items).values(values).returning();
      if (!row) throw new Error("Não foi possível salvar o item.");
      ctx.invalidateQueries();
      return { id: row.id };
    },
  }),

  deleteItem: defineAction({
    description: "Exclui um item do catálogo (área do lojista).",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.items).where(eq(schema.items.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSettings: defineAction({
    description: "Atualiza os textos e contatos da loja (área do lojista).",
    // Meta diária fora daqui de propósito: ela só muda em saveDailyGoal ou
    // no Modo demonstração, nunca por um formulário de loja desatualizado.
    request: settingsShape.omit({ hasPix: true, deliveryConfigIsExample: true, sponsorClicks: true, sponsorLastClickAt: true, dailyGoalCents: true, dailyGoalIsExample: true, demoOrderCount: true }).extend({
      name: z.string().trim().min(1).max(80),
      tagline: z.string().trim().max(120),
      announcement: z.string().trim().max(200),
      address: z.string().trim().max(160),
      whatsapp: z.string().trim().max(20),
      instagram: z.string().trim().max(60),
      hours: z.string().trim().max(200),
      about: z.string().trim().max(500),
      pixKey: z.string().trim().max(120),
      pixReceiver: z.string().trim().max(80),
      pixCity: z.string().trim().max(60),
      deliveryFeeCents: z.number().int().min(0).max(100000),
      notificationWhatsapp: z.string().trim().max(20),
      logoUrl: z.string().trim().max(600),
      facebook: z.string().trim().max(200),
      tiktok: z.string().trim().max(200),
      storeCep: z.string().trim().max(9),
      deliveryPerKmCents: z.number().int().min(0).max(100000),
      deliveryMaxKm: z.number().min(0).max(200),
      freeDeliveryAboveCents: z.number().int().min(0).max(1000000),
      bannerEnabled: z.boolean(),
      bannerTitle: z.string().trim().max(80),
      bannerText: z.string().trim().max(400),
      bannerPriceCents: z.number().int().min(0).max(1000000),
      bannerWhatsapp: z.string().trim().max(20),
      bannerImageUrl: z.string().trim().max(600),
      promoBannerEnabled: z.boolean(),
      promoBannerTitle: z.string().trim().max(80),
      promoBannerText: z.string().trim().max(400),
      promoBannerImageUrl: z.string().trim().max(600),
      sponsorEnabled: z.boolean(),
      sponsorName: z.string().trim().max(80),
      sponsorText: z.string().trim().max(300),
      sponsorImageUrl: z.string().trim().max(600),
      sponsorLinkKind: z.enum(["whatsapp", "instagram", "site"]),
      sponsorLink: z.string().trim().max(200),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const { deliveryMaxKm, bannerEnabled, promoBannerEnabled, sponsorEnabled, ...rest } = args;
      const values = {
        ...rest,
        bannerEnabled: bannerEnabled ? 1 : 0,
        promoBannerEnabled: promoBannerEnabled ? 1 : 0,
        sponsorEnabled: sponsorEnabled ? 1 : 0,
        bannerWhatsapp: args.bannerWhatsapp.replace(/\D/g, ""),
        whatsapp: args.whatsapp.replace(/\D/g, ""),
        notificationWhatsapp: args.notificationWhatsapp.replace(/\D/g, ""),
        storeCep: formatCep(args.storeCep),
        deliveryMaxKmTenths: Math.round(deliveryMaxKm * 10),
      };
      const [existing] = await db.select().from(schema.settings).limit(1);
      if (existing) await db.update(schema.settings).set(values).where(eq(schema.settings.id, 1));
      else await db.insert(schema.settings).values({ id: 1, ...values });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveLogo: defineAction({
    description: "Define ou remove a logo/avatar da loja exibida no topo do cardápio (área do lojista).",
    request: z.object({ logoUrl: z.string().trim().max(600) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select().from(schema.settings).limit(1);
      if (!existing) throw new Error("A loja ainda não foi configurada.");
      await db.update(schema.settings).set({ logoUrl: args.logoUrl }).where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  uploadImage: defineAction({
    description: "Envia uma foto de produto e retorna a URL para usar no item.",
    request: z.object({
      dataBase64: z.string().min(1).max(8000000),
      mimeType: z.string().max(60),
    }),
    response: z.object({ url: z.string() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      if (!["image/jpeg", "image/png", "image/webp"].includes(args.mimeType)) {
        throw new Error("Envie uma imagem JPG, PNG ou WEBP.");
      }
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const key = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType, public: true });
      const url = await ctx.blobs.getUrl(key, { public: true });
      return { url };
    },
  }),

  placeOrder: defineAction({
    description: "Registra um pedido feito dentro do catálogo (checkout) e retorna a confirmação com número do pedido e código Pix quando aplicável.",
    request: z.object({
      customerName: z.string().trim().min(2, "Informe seu nome.").max(80),
      customerPhone: z.string().trim().min(8, "Informe seu telefone com DDD.").max(20),
      fulfillment: z.enum(["entrega", "retirada"]),
      addressStreet: z.string().trim().max(120),
      addressNumber: z.string().trim().max(20),
      addressComplement: z.string().trim().max(80),
      addressNeighborhood: z.string().trim().max(80),
      addressReference: z.string().trim().max(120),
      addressCep: z.string().trim().max(9),
      paymentMethod: paymentMethodShape,
      changeForCents: z.number().int().min(0).max(1000000).nullable(),
      notes: z.string().trim().max(300),
      lines: z.array(z.object({
        itemId: z.number().int().positive(),
        qty: z.number().int().min(1).max(50),
      })).min(1, "Seu pedido está vazio.").max(50),
    }),
    response: z.object({
      orderId: z.number(),
      trackingToken: z.string(),
      subtotalCents: z.number(),
      deliveryFeeCents: z.number(),
      totalCents: z.number(),
      hasUnpriced: z.boolean(),
      paymentMethod: paymentMethodShape,
      pixPayload: z.string().nullable(),
      pixKey: z.string(),
      status: orderStatusShape,
      customerName: z.string(),
      customerPhone: z.string(),
      fulfillment: z.enum(["entrega", "retirada"]),
      addressStreet: z.string(),
      addressNumber: z.string(),
      addressComplement: z.string(),
      addressNeighborhood: z.string(),
      addressReference: z.string(),
      addressCep: z.string(),
      deliveryDistanceKm: z.number().nullable(),
      deliveryFeeNote: z.string(),
      notes: z.string(),
      lines: z.array(orderLineShape),
      createdAt: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [s] = await db.select().from(schema.settings).limit(1);
      if (!s) throw new Error("A loja ainda não foi configurada.");
      if (args.customerPhone.replace(/\D/g, "").length < 10) {
        throw new Error("Informe um telefone válido com DDD.");
      }
      if (args.fulfillment === "entrega") {
        if (cepDigits(args.addressCep).length !== 8) {
          throw new Error("Informe o CEP de entrega (00000-000) para calcularmos a taxa.");
        }
        if (!args.addressStreet || !args.addressNumber || !args.addressNeighborhood) {
          throw new Error("Para entrega, informe rua, número e bairro.");
        }
      }
      if (args.paymentMethod === "pix" && !s.pixKey.trim()) {
        throw new Error("A loja ainda não cadastrou a chave Pix. Escolha outra forma de pagamento.");
      }
      const ids = Array.from(new Set(args.lines.map((l) => l.itemId)));
      const rows = await db.select().from(schema.items).where(inArray(schema.items.id, ids));
      const byId = new Map(rows.map((r) => [r.id, r]));
      const lines = args.lines.map((l) => {
        const item = byId.get(l.itemId);
        if (!item) throw new Error("Um dos itens do pedido não existe mais no cardápio.");
        if (/rod[ií]zio/i.test(`${item.category} ${item.name}`)) {
          throw new Error("O rodízio é somente presencial e não entra no pedido online. Reserve pelo WhatsApp da loja no banner do cardápio.");
        }
        if (item.available !== 1) throw new Error(`"${item.name}" está esgotado hoje. Remova do pedido para continuar.`);
        return {
          itemId: item.id,
          name: item.name,
          qty: l.qty,
          unitPriceCents: item.promoPriceCents ?? item.priceCents,
        };
      });
      const subtotalCents = lines.reduce((a, l) => a + l.unitPriceCents * l.qty, 0);
      const hasUnpriced = lines.some((l) => l.unitPriceCents === 0);
      // Taxa calculada pelo CEP do cliente (base + valor por km), com frete
      // grátis acima do valor configurado. Fora da área máxima, o pedido de
      // entrega é recusado com orientação para retirada.
      const quote = args.fulfillment === "entrega"
        ? quoteDelivery(deliveryConfig(s), args.addressCep, subtotalCents)
        : null;
      if (quote && quote.kind === "out_of_area") {
        throw new Error(`${quote.note} Escolha retirar na loja ou fale com a gente pelo WhatsApp.`);
      }
      const deliveryFeeCents = quote ? quote.feeCents : 0;
      const totalCents = subtotalCents + deliveryFeeCents;
      // Com item de preço a confirmar o total é parcial: o troco só fecha
      // depois que a loja confirmar o valor final.
      if (!hasUnpriced && args.paymentMethod === "dinheiro" && args.changeForCents != null && args.changeForCents > 0 && args.changeForCents < totalCents) {
        throw new Error("O valor para troco é menor que o total do pedido.");
      }
      const now = Date.now();
      const trackingToken = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
        b.toString(16).padStart(2, "0")).join("");
      const [order] = await db.insert(schema.orders).values({
        trackingToken,
        customerName: args.customerName,
        customerPhone: args.customerPhone,
        fulfillment: args.fulfillment,
        addressStreet: args.fulfillment === "entrega" ? args.addressStreet : "",
        addressNumber: args.fulfillment === "entrega" ? args.addressNumber : "",
        addressComplement: args.fulfillment === "entrega" ? args.addressComplement : "",
        addressNeighborhood: args.fulfillment === "entrega" ? args.addressNeighborhood : "",
        addressReference: args.fulfillment === "entrega" ? args.addressReference : "",
        paymentMethod: args.paymentMethod,
        changeForCents: args.paymentMethod === "dinheiro" ? args.changeForCents : null,
        notes: args.notes,
        itemsJson: JSON.stringify(lines),
        subtotalCents,
        deliveryFeeCents,
        totalCents,
        hasUnpriced: hasUnpriced ? 1 : 0,
        addressCep: args.fulfillment === "entrega" ? formatCep(args.addressCep) : "",
        deliveryDistanceKmTenths: quote && quote.distanceKm != null ? Math.round(quote.distanceKm * 10) : null,
        deliveryFeeNote: quote ? quote.note : "",
        status: "recebido",
        createdAt: now,
        updatedAt: now,
      }).returning();
      if (!order) throw new Error("Não foi possível registrar o pedido. Tente novamente.");
      ctx.invalidateQueries();
      return {
        orderId: order.id,
        trackingToken,
        subtotalCents,
        deliveryFeeCents,
        totalCents,
        hasUnpriced,
        paymentMethod: args.paymentMethod,
        // Total parcial (item a confirmar) nunca vira código Pix: a loja
        // fecha o valor final primeiro e só então o cliente paga.
        pixPayload: args.paymentMethod === "pix" && !hasUnpriced
          ? buildPixPayload(s.pixKey, s.pixReceiver || s.name, s.pixCity, totalCents, `PEDIDO${order.id}`)
          : null,
        pixKey: args.paymentMethod === "pix" ? s.pixKey : "",
        status: "recebido" as const,
        customerName: args.customerName,
        customerPhone: args.customerPhone,
        fulfillment: args.fulfillment,
        addressStreet: order.addressStreet,
        addressNumber: order.addressNumber,
        addressComplement: order.addressComplement,
        addressNeighborhood: order.addressNeighborhood,
        addressReference: order.addressReference,
        addressCep: order.addressCep,
        deliveryDistanceKm: quote ? quote.distanceKm : null,
        deliveryFeeNote: quote ? quote.note : "",
        notes: args.notes,
        lines,
        createdAt: now,
      };
    },
  }),

  getOrderStatus: defineAction({
    description: "Retorna o status atual de um pedido para o cliente acompanhar, exigindo o token de acompanhamento entregue na confirmação.",
    request: z.object({
      orderId: z.number().int().positive(),
      trackingToken: z.string().min(16).max(128),
    }),
    response: z.object({
      found: z.boolean(),
      status: orderStatusShape.nullable(),
      totalCents: z.number(),
      paymentMethod: paymentMethodShape.nullable(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, args.orderId)).limit(1);
      if (!o || !o.trackingToken || o.trackingToken !== args.trackingToken) {
        return { found: false, status: null, totalCents: 0, paymentMethod: null };
      }
      return { found: true, status: o.status, totalCents: o.totalCents, paymentMethod: o.paymentMethod };
    },
  }),

  listOrders: defineAction({
    description: "Lista os pedidos recebidos pelo catálogo, do mais recente ao mais antigo (área do lojista).",
    request: z.object({}),
    response: z.object({ orders: z.array(orderShape) }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      // 500: comporta os ~180 pedidos do Modo demonstração sem empurrar
      // pedidos reais recentes para fora do painel/relatórios.
      const rows = await db.select().from(schema.orders).orderBy(desc(schema.orders.id)).limit(500);
      return {
        orders: rows.map((o) => ({
          id: o.id,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          fulfillment: o.fulfillment,
          addressStreet: o.addressStreet,
          addressNumber: o.addressNumber,
          addressComplement: o.addressComplement,
          addressNeighborhood: o.addressNeighborhood,
          addressReference: o.addressReference,
          paymentMethod: o.paymentMethod,
          changeForCents: o.changeForCents,
          notes: o.notes,
          lines: JSON.parse(o.itemsJson) as { itemId: number; name: string; qty: number; unitPriceCents: number }[],
          subtotalCents: o.subtotalCents,
          deliveryFeeCents: o.deliveryFeeCents,
          totalCents: o.totalCents,
          hasUnpriced: o.hasUnpriced === 1,
          status: o.status,
          createdAt: o.createdAt,
          addressCep: o.addressCep,
          deliveryDistanceKm: o.deliveryDistanceKmTenths != null ? o.deliveryDistanceKmTenths / 10 : null,
          deliveryFeeNote: o.deliveryFeeNote,
          isDemo: o.isDemo === 1,
        })),
      };
    },
  }),

  updateOrderStatus: defineAction({
    description: "Atualiza o status de um pedido (recebido, em preparo, saiu para entrega, concluído ou cancelado) na área do lojista.",
    request: z.object({
      orderId: z.number().int().positive(),
      status: orderStatusShape,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.update(schema.orders)
        .set({ status: args.status, updatedAt: Date.now() })
        .where(eq(schema.orders.id, args.orderId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  trackSponsorClick: defineAction({
    description: "Conta um clique no banner do patrocinador local do catálogo (o total aparece só no Admin).",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [s] = await db.select().from(schema.settings).limit(1);
      // Só conta se há patrocinador real ativo e cadastrado (nome + link)
      // — clique em banner desligado ou vazio não infla a contagem.
      if (!s || s.sponsorEnabled !== 1 || !s.sponsorName.trim() || !s.sponsorLink.trim()) {
        return { ok: false };
      }
      await db.update(schema.settings)
        .set({
          sponsorClicks: sql`${schema.settings.sponsorClicks} + 1`,
          sponsorLastClickAt: Date.now(),
        })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  resetSponsorClicks: defineAction({
    description: "Zera a contagem de cliques do banner do patrocinador (área do lojista).",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      await db.update(schema.settings)
        .set({ sponsorClicks: 0, sponsorLastClickAt: null })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveDailyGoal: defineAction({
    description: "Define ou remove a meta diária de vendas do lojista (0 remove; área do lojista).",
    request: z.object({
      dailyGoalCents: z.number().int().min(0).max(100000000),
    }),
    response: z.object({ ok: z.boolean(), dailyGoalCents: z.number() }),
    async handler(ctx, args) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select().from(schema.settings).limit(1);
      if (!existing) throw new Error("A loja ainda não foi configurada.");
      // Meta salva manualmente deixa de ser "de exemplo" da demonstração.
      await db.update(schema.settings)
        .set({ dailyGoalCents: args.dailyGoalCents, dailyGoalIsExample: 0 })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true, dailyGoalCents: args.dailyGoalCents };
    },
  }),

  generateDemoOrders: defineAction({
    description: "Modo demonstração: gera cerca de 180 pedidos fictícios dos últimos 30 dias para apresentar relatórios e gráficos ao cliente (só o dono; substitui a demonstração anterior e nunca toca em pedidos reais nem no patrocinador cadastrado pelo lojista).",
    request: z.object({}),
    response: z.object({
      created: z.number(),
      replaced: z.number(),
      goalExampleSet: z.boolean(),
      dailyGoalCents: z.number(),
    }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [s] = await db.select().from(schema.settings).limit(1);
      if (!s) throw new Error("A loja ainda não foi configurada.");
      const menuRows = await db.select().from(schema.items).orderBy(asc(schema.items.sortOrder), asc(schema.items.id));
      // Só itens reais, disponíveis e com preço: pedido fictício nunca
      // nasce com total parcial nem com rodízio (presencial).
      const menu: DemoItem[] = menuRows
        .filter((r) => r.available === 1 && !/rod[ií]zio/i.test(`${r.category} ${r.name}`))
        .map((r) => ({
          id: r.id, name: r.name, category: r.category,
          priceCents: r.promoPriceCents ?? r.priceCents,
        }))
        .filter((r) => r.priceCents > 0);
      if (menu.length === 0) {
        throw new Error("Cadastre ao menos um item com preço no cardápio para gerar a demonstração.");
      }
      const weightedMenu = menu.map((item) => [item, demoItemWeight(item)] as const);
      const cfg = deliveryConfig(s);

      /* Quantidade por dia (~180 no total): fim de semana e sexta puxam
         mais pedidos; hoje já nasce movimentado para o recorte "Dia" e a
         meta de exemplo mostrarem algo na apresentação.
         Horários no fuso da loja (America/Sao_Paulo, UTC-3 fixo sem
         horário de verão), não no fuso do servidor: "noite" e "hoje"
         batem com o relógio de quem está apresentando. */
      const SP_OFFSET_MS = 3 * 60 * 60 * 1000;
      const now = new Date();
      const spNow = new Date(now.getTime() - SP_OFFSET_MS);
      const spToday = { y: spNow.getUTCFullYear(), m: spNow.getUTCMonth(), d: spNow.getUTCDate() };
      const spMidnightTs = Date.UTC(spToday.y, spToday.m, spToday.d) + SP_OFFSET_MS;
      const dayCounts: { y: number; m: number; d: number; count: number }[] = [];
      for (let offset = 29; offset >= 0; offset--) {
        const wall = new Date(Date.UTC(spToday.y, spToday.m, spToday.d - offset));
        const dow = wall.getUTCDay();
        const base = dow === 5 || dow === 6 ? demoRandInt(8, 9)
          : dow === 0 ? demoRandInt(6, 7)
          : dow === 4 ? demoRandInt(5, 6)
          : demoRandInt(4, 5);
        dayCounts.push({
          y: wall.getUTCFullYear(), m: wall.getUTCMonth(), d: wall.getUTCDate(),
          count: offset === 0 ? Math.max(base, demoRandInt(10, 12)) : base,
        });
      }

      type DemoOrderRow = typeof schema.orders.$inferInsert;
      const rows: DemoOrderRow[] = [];
      let sequence = 0;
      for (const { y, m, d, count } of dayCounts) {
        const isToday = y === spToday.y && m === spToday.m && d === spToday.d;
        for (let i = 0; i < count; i++) {
          sequence += 1;
          /* Horário (relógio da loja): dias passados concentrados à noite
             (18h–23h); hoje, espalhados nas últimas horas até agora, para
             a fila da Cozinha e o recorte "Dia" funcionarem na apresentação. */
          let createdAt: number;
          if (isToday) {
            const minutesSinceMidnight = Math.max(30, (now.getTime() - spMidnightTs) / 60000);
            const minutesAgo = Math.round(demoRand(4, Math.min(330, minutesSinceMidnight)));
            createdAt = Math.max(spMidnightTs + demoRandInt(3, 40) * 60000, now.getTime() - minutesAgo * 60000);
            if (createdAt > now.getTime()) createdAt = now.getTime() - demoRandInt(3, 20) * 60000;
          } else {
            const evening = Math.random() < 0.86;
            const hour = evening ? demoWeighted([[18, 3], [19, 5], [20, 6], [21, 5], [22, 3], [23, 1]] as const)
              : demoRandInt(11, 14);
            createdAt = Date.UTC(y, m, d, hour, demoRandInt(0, 59), demoRandInt(0, 59)) + SP_OFFSET_MS;
          }

          /* Itens: 1 a 3 linhas do cardápio real, quantidades variadas. */
          const lineCount = demoWeighted([[1, 45], [2, 40], [3, 15]] as const);
          const chosen = new Map<number, { item: DemoItem; qty: number }>();
          for (let l = 0; l < lineCount; l++) {
            const item = demoWeighted(weightedMenu);
            const qty = demoWeighted([[1, 82], [2, 15], [3, 3]] as const);
            const current = chosen.get(item.id);
            chosen.set(item.id, { item, qty: (current?.qty ?? 0) + qty });
          }
          const lines = Array.from(chosen.values()).map(({ item, qty }) => ({
            itemId: item.id, name: item.name, qty, unitPriceCents: item.priceCents,
          }));
          const subtotalCents = lines.reduce((a, l) => a + l.qty * l.unitPriceCents, 0);

          const fulfillment = Math.random() < 0.72 ? "entrega" as const : "retirada" as const;
          const neighborhood = demoWeighted(DEMO_NEIGHBORHOODS);
          const addressCep = fulfillment === "entrega"
            ? `094${demoRandInt(0, 9)}${demoRandInt(0, 9)}-${String(demoRandInt(0, 999)).padStart(3, "0")}`
            : "";
          const quote = fulfillment === "entrega" ? quoteDelivery(cfg, addressCep, subtotalCents) : null;
          const deliveryFeeCents = quote ? quote.feeCents : 0;
          const totalCents = subtotalCents + deliveryFeeCents;
          const paymentMethod = demoWeighted([
            ["pix", 42], ["credito_maquininha", 27],
            ["debito_maquininha", 16], ["dinheiro", 15],
          ] as const);
          const changeForCents = paymentMethod === "dinheiro" && Math.random() < 0.45
            ? Math.ceil((totalCents + 1) / 5000) * 5000
            : null;

          rows.push({
            trackingToken: Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
              b.toString(16).padStart(2, "0")).join(""),
            customerName: `${demoPick(DEMO_FIRST_NAMES)} ${demoPick(DEMO_LAST_NAMES)}`,
            // Telefone fictício sem dono (90000-xxxx): nunca liga para ninguém.
            customerPhone: `(11) 90000-${String(1000 + sequence).slice(-4)}`,
            fulfillment,
            addressStreet: fulfillment === "entrega" ? demoPick(DEMO_STREETS) : "",
            addressNumber: fulfillment === "entrega" ? String(demoRandInt(18, 1890)) : "",
            addressComplement: fulfillment === "entrega" && Math.random() < 0.18
              ? `Apto ${demoRandInt(11, 184)}` : "",
            addressNeighborhood: fulfillment === "entrega" ? neighborhood : "",
            addressReference: "",
            paymentMethod,
            changeForCents,
            notes: demoPick(DEMO_NOTES),
            itemsJson: JSON.stringify(lines),
            subtotalCents,
            deliveryFeeCents,
            totalCents,
            hasUnpriced: 0,
            addressCep,
            deliveryDistanceKmTenths: quote && quote.distanceKm != null
              ? Math.round(quote.distanceKm * 10) : null,
            deliveryFeeNote: quote ? quote.note : "",
            status: "concluido",
            createdAt,
            updatedAt: createdAt + demoRandInt(35, 80) * 60000,
            isDemo: 1,
          });
        }
      }

      /* Alguns pedidos recentes de hoje em andamento, para a Cozinha ao
         vivo na apresentação (aceito, em preparação, pronto, saiu). */
      const todayRows = rows
        .filter((r) => r.createdAt >= spMidnightTs)
        .sort((a, b) => b.createdAt - a.createdAt);
      const liveStatuses = ["recebido", "recebido", "em_preparo", "em_preparo", "pronto", "saiu_entrega"] as const;
      // O "saiu para entrega" precisa ser um pedido de entrega de verdade.
      const liveRows = todayRows.slice(0, 5);
      const deliveryRow = todayRows.find((r) => r.fulfillment === "entrega" && !liveRows.includes(r))
        ?? todayRows[5];
      if (deliveryRow) liveRows.push(deliveryRow);
      liveStatuses.forEach((status, i) => {
        const row = liveRows[i];
        if (!row) return;
        row.status = status === "saiu_entrega" && row.fulfillment === "retirada" ? "pronto" : status;
        // Recentes de verdade: minutos atrás, na ordem da fila (sem
        // atravessar a meia-noite da loja para o dia anterior).
        row.createdAt = Math.max(
          spMidnightTs + (2 + i) * 60000,
          now.getTime() - (4 + i * 9 + demoRandInt(0, 5)) * 60000,
        );
        row.updatedAt = Math.min(now.getTime(), row.createdAt + demoRandInt(2, 12) * 60000);
      });
      rows.sort((a, b) => a.createdAt - b.createdAt);

      /* Substitui a demonstração anterior (nunca acumula) e insere a nova.
         Pedidos reais não são tocados em nenhuma hipótese. */
      const [previous] = await db.select({ count: sql<number>`count(*)` })
        .from(schema.orders).where(eq(schema.orders.isDemo, 1));
      await db.delete(schema.orders).where(eq(schema.orders.isDemo, 1));
      for (let i = 0; i < rows.length; i += 40) {
        await db.insert(schema.orders).values(rows.slice(i, i + 40));
      }

      /* Sem meta definida, a demonstração sugere R$ 1.000/dia rotulada
         como exemplo (editável/removível nos Relatórios). Meta existente
         do dono nunca é sobrescrita. */
      let goalExampleSet = false;
      let dailyGoalCents = s.dailyGoalCents;
      if (s.dailyGoalCents <= 0) {
        dailyGoalCents = 100000;
        goalExampleSet = true;
        await db.update(schema.settings)
          .set({ dailyGoalCents, dailyGoalIsExample: 1 })
          .where(eq(schema.settings.id, 1));
      }

      ctx.invalidateQueries();
      return {
        created: rows.length,
        replaced: previous?.count ?? 0,
        goalExampleSet,
        dailyGoalCents,
      };
    },
  }),

  clearDemoOrders: defineAction({
    description: "Limpa o Modo demonstração: apaga somente os pedidos fictícios gerados, preservando pedidos reais, cardápio, Pix, meta e o patrocinador cadastrado pelo lojista (só o dono).",
    request: z.object({}),
    response: z.object({ removed: z.number() }),
    async handler(ctx) {
      requireOwner(ctx);
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select({ count: sql<number>`count(*)` })
        .from(schema.orders).where(eq(schema.orders.isDemo, 1));
      await db.delete(schema.orders).where(eq(schema.orders.isDemo, 1));
      ctx.invalidateQueries();
      return { removed: existing?.count ?? 0 };
    },
  }),
} satisfies ActionsModule;

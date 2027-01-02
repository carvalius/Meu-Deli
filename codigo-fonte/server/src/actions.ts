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
  sponsorLinkKind: z.enum(["whatsapp", "instagram"]),
  sponsorLink: z.string(),
  sponsorClicks: z.number(),
  sponsorLastClickAt: z.number().nullable(),
  dailyGoalCents: z.number(),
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
  sponsorEnabled: 0,
  sponsorName: "",
  sponsorText: "",
  sponsorImageUrl: "",
  sponsorLinkKind: "whatsapp" as const,
  sponsorLink: "",
  sponsorClicks: 0,
  sponsorLastClickAt: null,
  dailyGoalCents: 0,
};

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
    request: settingsShape.omit({ hasPix: true, deliveryConfigIsExample: true, sponsorClicks: true, sponsorLastClickAt: true }).extend({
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
      sponsorLinkKind: z.enum(["whatsapp", "instagram"]),
      sponsorLink: z.string().trim().max(200),
      dailyGoalCents: z.number().int().min(0).max(100000000),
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
      const rows = await db.select().from(schema.orders).orderBy(desc(schema.orders.id)).limit(300);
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
      // Só conta se há patrocinador ativo e cadastrado — clique em banner
      // desligado ou sem patrocinador não infla a contagem.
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
      await db.update(schema.settings)
        .set({ dailyGoalCents: args.dailyGoalCents })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true, dailyGoalCents: args.dailyGoalCents };
    },
  }),
} satisfies ActionsModule;

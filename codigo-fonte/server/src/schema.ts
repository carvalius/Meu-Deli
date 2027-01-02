import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  announcement: text("announcement").notNull(),
  address: text("address").notNull(),
  whatsapp: text("whatsapp").notNull(),
  instagram: text("instagram").notNull(),
  hours: text("hours").notNull(),
  about: text("about").notNull(),
  pixKey: text("pix_key").notNull().default(""),
  pixReceiver: text("pix_receiver").notNull().default(""),
  deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
  pixCity: text("pix_city").notNull().default(""),
  notificationWhatsapp: text("notification_whatsapp").notNull().default(""),
  logoUrl: text("logo_url").notNull().default(""),
  facebook: text("facebook").notNull().default(""),
  tiktok: text("tiktok").notNull().default(""),
  /* Taxa de entrega por CEP: CEP da loja, valor por km, distância máxima
     (em décimos de km; 0 = sem limite) e frete grátis acima de um valor
     (0 = sem frete grátis). A taxa base é deliveryFeeCents. */
  storeCep: text("store_cep").notNull().default(""),
  deliveryPerKmCents: integer("delivery_per_km_cents").notNull().default(0),
  deliveryMaxKmTenths: integer("delivery_max_km_tenths").notNull().default(0),
  freeDeliveryAboveCents: integer("free_delivery_above_cents").notNull().default(0),
  /* Banner do rodízio presencial: informativo e clicável para reserva no
     WhatsApp da loja — NUNCA é item comprável do cardápio/carrinho.
     banner_whatsapp vazio = usa o WhatsApp principal da loja;
     banner_image_url vazio = imagem padrão do sistema. */
  bannerEnabled: integer("banner_enabled").notNull().default(1),
  bannerTitle: text("banner_title").notNull().default("Rodízio presencial"),
  bannerText: text("banner_text").notNull().default(""),
  bannerPriceCents: integer("banner_price_cents").notNull().default(0),
  bannerWhatsapp: text("banner_whatsapp").notNull().default(""),
  bannerImageUrl: text("banner_image_url").notNull().default(""),
  /* Carrossel de banners no topo do catálogo: (1) rodízio (banner_* acima),
     (2) promoção do dia da loja e (3) UM espaço de patrocinador local.
     Promoção: título/texto/imagem vazios = usa o item "Promoção do dia"
     do cardápio (nome, descrição, preço e foto dele).
     Patrocinador: só aparece no catálogo público se estiver ligado E com
     nome e link cadastrados (sem placeholder "anuncie aqui"); link é
     WhatsApp ou Instagram do patrocinador. sponsor_clicks conta os cliques
     no banner (visível só no Admin, para provar o valor do espaço). */
  promoBannerEnabled: integer("promo_banner_enabled").notNull().default(1),
  promoBannerTitle: text("promo_banner_title").notNull().default(""),
  promoBannerText: text("promo_banner_text").notNull().default(""),
  promoBannerImageUrl: text("promo_banner_image_url").notNull().default(""),
  sponsorEnabled: integer("sponsor_enabled").notNull().default(0),
  sponsorName: text("sponsor_name").notNull().default(""),
  sponsorText: text("sponsor_text").notNull().default(""),
  sponsorImageUrl: text("sponsor_image_url").notNull().default(""),
  sponsorLinkKind: text("sponsor_link_kind", { enum: ["whatsapp", "instagram", "site"] }).notNull().default("whatsapp"),
  sponsorLink: text("sponsor_link").notNull().default(""),
  sponsorClicks: integer("sponsor_clicks").notNull().default(0),
  sponsorLastClickAt: integer("sponsor_last_click_at"),
  /* Meta diária de vendas do lojista (centavos; 0 = sem meta definida).
     Só aparece no Admin (Relatórios e KPI de vendido hoje) — a Cozinha
     não vê financeiro. Em períodos maiores, a meta é proporcional:
     meta diária × dias do período. */
  dailyGoalCents: integer("daily_goal_cents").notNull().default(0),
  /* 1 = a meta atual foi definida pelo Modo demonstração como valor de
     exemplo (R$ 1.000/dia) porque ainda não havia meta; a interface rotula
     "meta de exemplo" e o dono pode editar/remover quando quiser. Salvar
     uma meta manualmente volta para 0. */
  dailyGoalIsExample: integer("daily_goal_is_example").notNull().default(0),
});

export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  priceCents: integer("price_cents").notNull(),
  promoPriceCents: integer("promo_price_cents"),
  badge: text("badge").notNull(),
  imageKey: text("image_key").notNull(),
  imageUrl: text("image_url").notNull(),
  available: integer("available").notNull(),
  featured: integer("featured").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  fulfillment: text("fulfillment", { enum: ["entrega", "retirada"] }).notNull(),
  addressStreet: text("address_street").notNull(),
  addressNumber: text("address_number").notNull(),
  addressComplement: text("address_complement").notNull(),
  addressNeighborhood: text("address_neighborhood").notNull(),
  addressReference: text("address_reference").notNull(),
  paymentMethod: text("payment_method", {
    enum: ["pix", "credito_maquininha", "debito_maquininha", "dinheiro"],
  }).notNull(),
  changeForCents: integer("change_for_cents"),
  notes: text("notes").notNull(),
  itemsJson: text("items_json").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  deliveryFeeCents: integer("delivery_fee_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  hasUnpriced: integer("has_unpriced").notNull(),
  status: text("status", {
    enum: ["recebido", "em_preparo", "pronto", "saiu_entrega", "concluido", "cancelado"],
  }).notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  trackingToken: text("tracking_token").notNull().default(""),
  /* CEP de entrega, distância estimada pelo CEP (décimos de km) e a regra
     aplicada na taxa — visíveis na confirmação, na Cozinha e no dashboard. */
  addressCep: text("address_cep").notNull().default(""),
  deliveryDistanceKmTenths: integer("delivery_distance_km_tenths"),
  deliveryFeeNote: text("delivery_fee_note").notNull().default(""),
  /* Modo demonstração: 1 = pedido fictício gerado para apresentação ao
     cliente (gráficos populados), sempre com selo "Demonstração" na
     interface. "Limpar demonstração" apaga só estas linhas; pedidos
     reais (0) e configurações nunca são tocados. */
  isDemo: integer("is_demo").notNull().default(0),
});

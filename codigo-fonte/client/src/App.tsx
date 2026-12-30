import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, fileToBase64 } from "@hatch/space-sdk/client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import calabresaImg from "./assets/calabresa.jpg";
import margueritaImg from "./assets/marguerita.jpg";
import portuguesaImg from "./assets/portuguesa.jpg";
import brigadeiroImg from "./assets/brigadeiro.jpg";
import calzoneImg from "./assets/calzone.jpg";
import salaoImg from "./assets/salao.jpg";
/* Logo oficial "meu deli" (PNG transparente entregue ao Raffael em 30/12/2026).
   Usar sempre estes arquivos — nunca redesenhar a logo com fonte. */
import logoMeuDeliBranca from "./assets/logo-meu-deli-branca-transparente.png";
import logoMeuDeliFramboesa from "./assets/logo-meu-deli-framboesa-transparente.png";
import logoDeliBranca from "./assets/logo-deli-branca-transparente.png";
import logoDeliFramboesa from "./assets/logo-deli-framboesa-transparente.png";

type Catalog = ApiResponse<typeof api, "getCatalog">;
type Item = Catalog["items"][number];
type Settings = NonNullable<Catalog["settings"]>;
type Order = ApiResponse<typeof api, "listOrders">["orders"][number];
type PlacedOrder = ApiResponse<typeof api, "placeOrder">;
type PaymentMethod = Order["paymentMethod"];
type OrderStatus = Order["status"];

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  credito_maquininha: "Cartão de crédito na maquininha",
  debito_maquininha: "Cartão de débito na maquininha",
  dinheiro: "Dinheiro",
};
const STATUS_LABELS: Record<OrderStatus, string> = {
  recebido: "Aceito",
  em_preparo: "Em preparação",
  pronto: "Finalizado (pronto)",
  saiu_entrega: "Saiu para entrega",
  concluido: "Entregue / concluído",
  cancelado: "Cancelado",
};
const STATUS_SHORT: Record<OrderStatus, string> = {
  recebido: "Aceito",
  em_preparo: "Preparação",
  pronto: "Finalizado",
  saiu_entrega: "Saiu",
  concluido: "Entregue",
  cancelado: "Cancelado",
};
const STATUS_FLOW: OrderStatus[] = ["recebido", "em_preparo", "pronto", "saiu_entrega", "concluido"];

/* Cores oficiais do processo do pedido:
   amarelo = aceito · laranja = em preparação · verde = finalizado/pronto
   azul celeste = saiu para entrega · azul royal = entregue/concluído · vermelho = cancelado */
const STATUS_COLORS: Record<OrderStatus, { solid: string; soft: string; text: string }> = {
  recebido: { solid: "#eab308", soft: "#fef9c3", text: "#713f12" },
  em_preparo: { solid: "#f97316", soft: "#ffedd5", text: "#7c2d12" },
  pronto: { solid: "#16a34a", soft: "#dcfce7", text: "#14532d" },
  saiu_entrega: { solid: "#0ea5e9", soft: "#e0f2fe", text: "#075985" },
  concluido: { solid: "#1d4ed8", soft: "#dbeafe", text: "#1e3a8a" },
  cancelado: { solid: "#dc2626", soft: "#fee2e2", text: "#7f1d1d" },
};

/* ---- Ícones flat do sistema ----
   Traço limpo e uniforme (2px, pontas arredondadas), sem 3D, sem sombra e
   sem emoji como ícone de interface — o mesmo desenho flat do mockup. */
type IconName =
  | "check" | "x" | "plus" | "minus" | "arrowRight" | "star" | "search"
  | "mapPin" | "clock" | "bag" | "bike" | "store" | "card" | "banknote" | "pix"
  | "volume" | "bell" | "chefHat" | "receiptCheck" | "package" | "home"
  | "dashboard" | "utensils" | "sliders" | "shield" | "refresh" | "wallet"
  | "chart" | "ticket" | "clipboard";

const ICON_PATHS: Record<IconName, ReactNode> = {
  check: <path d="M4 12.5l5 5L20 6.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  arrowRight: <path d="M4 12h15M13.5 6l6 6-6 6" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" fill="currentColor" stroke="none" />,
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20.5 20.5L16.7 16.7" /></>),
  mapPin: (<><path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11z" /><circle cx="12" cy="10" r="2.6" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>),
  bag: (<><path d="M5 8h14l-1.1 12.2a1.8 1.8 0 0 1-1.8 1.8H7.9a1.8 1.8 0 0 1-1.8-1.8L5 8z" /><path d="M8.5 10.5V6.8a3.5 3.5 0 0 1 7 0v3.7" /></>),
  bike: (<><circle cx="5.5" cy="17.5" r="2.8" /><circle cx="18.5" cy="17.5" r="2.8" /><path d="M5.5 17.5L9 10h4l2.6 7.5M13 10l1.9-4.2H17.5M7.5 6h3.2" /></>),
  store: (<><path d="M3.5 9.5L4.8 5h14.4l1.3 4.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-5 0z" /><path d="M5 12.5V20h14v-7.5M9.5 20v-5.5h5V20" /></>),
  card: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></>),
  banknote: (<><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9.5h.01M18 14.5h.01" /></>),
  pix: (<><path d="M12 3l9 9-9 9-9-9 9-9z" /><path d="M12 8.6L15.4 12 12 15.4 8.6 12 12 8.6z" /></>),
  volume: (<><path d="M4 10v4h3.5L13 18.5v-13L7.5 10H4z" /><path d="M16 9.2a4 4 0 0 1 0 5.6M18.4 6.6a7.6 7.6 0 0 1 0 10.8" /></>),
  bell: (<><path d="M6 16v-5a6 6 0 1 1 12 0v5l1.6 3.2H4.4L6 16z" /><path d="M10 21a2.2 2.2 0 0 0 4 0" /></>),
  chefHat: (<><path d="M7 13.8A4.2 4.2 0 1 1 8.6 5.6a5.2 5.2 0 0 1 6.8 0A4.2 4.2 0 1 1 17 13.8V18H7v-4.2z" /><path d="M7 21h10" /></>),
  receiptCheck: (<><path d="M7 3h10v18l-2.5-1.8L12 21l-2.5-1.8L7 21V3z" /><path d="M9.6 12.2l1.9 1.9 3.4-3.8" /></>),
  package: (<><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" /><path d="M4 7.5l8 4.5 8-4.5M12 12v9" /></>),
  home: (<><path d="M4 11l8-7 8 7" /><path d="M6.2 9.4V20h11.6V9.4M10 20v-5h4v5" /></>),
  dashboard: (<><path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" /></>),
  utensils: (<><path d="M7 2.5V21M4 2.5v5a3 3 0 0 0 6 0v-5M17.5 2.5c1.8 2.8 1.8 7 0 10V21M17.5 2.5V21" /></>),
  sliders: (<><path d="M4 7h16M4 12h16M4 17h16" /><circle cx="9" cy="7" r="2.2" fill="var(--surface)" /><circle cx="15" cy="12" r="2.2" fill="var(--surface)" /><circle cx="8" cy="17" r="2.2" fill="var(--surface)" /></>),
  shield: (<><path d="M12 3l7 2.8V12c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V5.8L12 3z" /><path d="M9 11.8l2.2 2.2 3.8-4.2" /></>),
  refresh: (<><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20.5 3.5v5h-5" /></>),
  wallet: (<><path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h12.5v3H6a2.5 2.5 0 0 0 0 5h14.5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H6A2.5 2.5 0 0 1 3.5 17V7z" /><path d="M16.5 15.5h.01" /></>),
  chart: (<><path d="M3.5 20.5h17" /><path d="M6.5 20.5v-6M12 20.5v-11M17.5 20.5v-8" /></>),
  ticket: (<><path d="M3.5 9V7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2a2.8 2.8 0 0 0 0 6v2a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-2a2.8 2.8 0 0 0 0-6z" /><path d="M13.5 5v2M13.5 11v2M13.5 17v2" /></>),
  clipboard: (<><rect x="6" y="4.5" width="12" height="17" rx="2" /><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0M9.5 11h5M9.5 15h5" /></>),
};

function FlatIcon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
      {ICON_PATHS[name]}
    </svg>
  );
}

/** Ícone flat de cada etapa do pedido, na mesma cor oficial do status. */
const STATUS_ICONS: Record<OrderStatus, IconName> = {
  recebido: "receiptCheck",
  em_preparo: "chefHat",
  pronto: "package",
  saiu_entrega: "bike",
  concluido: "home",
  cancelado: "x",
};

/** Próximo status do fluxo (na retirada, o pedido finalizado vai direto para entregue). */
function nextStatusOf(o: { status: OrderStatus; fulfillment: "entrega" | "retirada" }): OrderStatus | undefined {
  if (o.status === "cancelado" || o.status === "concluido") return undefined;
  if (o.status === "pronto" && o.fulfillment === "retirada") return "concluido";
  const i = STATUS_FLOW.indexOf(o.status);
  return i >= 0 && i + 1 < STATUS_FLOW.length ? STATUS_FLOW[i + 1] : undefined;
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const c = STATUS_COLORS[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full py-1 pl-2 pr-3 text-xs font-extrabold"
      style={{ backgroundColor: c.soft, color: c.text }}>
      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full text-white"
        style={{ backgroundColor: c.solid }}>
        <FlatIcon name={STATUS_ICONS[status]} className="h-3 w-3" />
      </span>
      {STATUS_LABELS[status]}
    </span>
  );
}

/**
 * Timeline flat do pedido, no desenho do mockup: trilho segmentado fino,
 * um ícone flat por etapa e a cor oficial de cada status.
 * Etapa concluída = círculo cheio na cor, ícone branco.
 * Etapa atual = fundo claro da cor, anel na cor e ícone colorido (é onde o
 * pedido está agora). Etapa futura = branco, borda leve e ícone apagado.
 * O segmento do trilho acende na cor da etapa que ele alcança.
 */
function OrderTimeline({ status, fulfillment }: { status: OrderStatus; fulfillment: "entrega" | "retirada" }) {
  if (status === "cancelado") {
    const c = STATUS_COLORS.cancelado;
    return (
      <div aria-label="Status do pedido: cancelado" className="flex items-center gap-3">
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white"
          style={{ backgroundColor: c.solid, boxShadow: `0 0 0 5px ${c.soft}` }}>
          <FlatIcon name="x" className="h-[18px] w-[18px]" />
        </span>
        <span aria-hidden className="h-1 flex-1 rounded-full" style={{ backgroundColor: c.solid }} />
        <span className="text-xs font-extrabold" style={{ color: c.solid }}>Cancelado</span>
      </div>
    );
  }
  const steps = fulfillment === "retirada"
    ? STATUS_FLOW.filter((s) => s !== "saiu_entrega")
    : STATUS_FLOW;
  const current = steps.indexOf(status);
  return (
    <ol className="flex items-start" aria-label={`Status do pedido: ${STATUS_LABELS[status]}`}>
      {steps.map((s, i) => {
        const c = STATUS_COLORS[s];
        const done = i < current;
        const isCurrent = i === current;
        return (
          <li key={s} aria-current={isCurrent ? "step" : undefined}
            className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span aria-hidden className="absolute right-1/2 top-[18px] h-1 w-full -translate-y-1/2 rounded-full"
                style={{ backgroundColor: i <= current ? c.solid : "var(--border)" }} />
            )}
            <span aria-hidden
              className="relative z-10 grid h-9 w-9 place-items-center rounded-full border-2"
              style={{
                backgroundColor: done ? c.solid : isCurrent ? c.soft : "var(--surface)",
                borderColor: done || isCurrent ? c.solid : "var(--border)",
                color: done ? "#ffffff" : isCurrent ? c.solid : "var(--dim)",
                boxShadow: isCurrent ? `0 0 0 5px ${c.soft}` : undefined,
              }}>
              <FlatIcon name={done ? "check" : STATUS_ICONS[s]} className="h-[18px] w-[18px]" />
            </span>
            <span className={`mt-2 px-0.5 text-[10px] leading-tight sm:text-[11px] ${isCurrent ? "font-extrabold" : "font-bold"}`}
              style={{ color: done || isCurrent ? c.solid : "var(--dim)" }}>
              {STATUS_SHORT[s]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StatusLegend() {
  const legend: [OrderStatus, string][] = [
    ["recebido", "Amarelo: aceito"],
    ["em_preparo", "Laranja: em preparação"],
    ["pronto", "Verde: finalizado"],
    ["saiu_entrega", "Azul celeste: saiu p/ entrega"],
    ["concluido", "Azul royal: entregue"],
    ["cancelado", "Vermelho: cancelado"],
  ];
  return (
    <ul aria-label="Legenda de cores dos status" className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[var(--dim)]">
      {legend.map(([s, label]) => (
        <li key={s} className="flex items-center gap-1.5">
          <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full text-white"
            style={{ backgroundColor: STATUS_COLORS[s].solid }}>
            <FlatIcon name={STATUS_ICONS[s]} className="h-3 w-3" />
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}

/* ---- Efeitos sonoros dos pedidos (WebAudio, sem arquivo externo) ---- */
let sharedAudioCtx: AudioContext | null = null;
function ensureAudio(): AudioContext | null {
  try {
    if (!sharedAudioCtx) {
      const AC = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx.state === "suspended") void sharedAudioCtx.resume();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}
function playTone(ctx: AudioContext, freq: number, delay: number, duration: number, type: OscillatorType, peak: number) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}
/** Alerta de pedido novo: campainha insistente, difícil de ignorar na cozinha. */
function playNewOrderSound() {
  const ctx = ensureAudio();
  if (!ctx) return;
  for (const base of [0, 0.55]) {
    playTone(ctx, 1046, base, 0.22, "triangle", 0.35);
    playTone(ctx, 784, base + 0.22, 0.3, "triangle", 0.35);
  }
  playTone(ctx, 1318, 1.1, 0.4, "triangle", 0.3);
}
/** Pedido finalizado: arpejo alegre de conclusão. */
function playFinishedSound() {
  const ctx = ensureAudio();
  if (!ctx) return;
  [523, 659, 784, 1046].forEach((f, i) => playTone(ctx, f, i * 0.13, 0.45, "sine", 0.3));
}

/**
 * Vigia a lista de pedidos: toca o alerta quando um pedido novo aparece e o
 * som de conclusão quando um pedido é finalizado. Retorna o último pedido novo.
 */
function useOrderAlertSounds(orders: Order[] | undefined, soundOn: boolean) {
  const known = useRef<Map<number, OrderStatus> | null>(null);
  const [lastNewOrder, setLastNewOrder] = useState<Order | null>(null);
  useEffect(() => {
    if (!orders) return;
    if (known.current === null) {
      known.current = new Map(orders.map((o) => [o.id, o.status]));
      return;
    }
    const previous = known.current;
    const fresh = orders.filter((o) => !previous.has(o.id));
    const justFinished = orders.some((o) => {
      const before = previous.get(o.id);
      return before !== undefined
        && before !== "pronto" && before !== "saiu_entrega" && before !== "concluido"
        && (o.status === "pronto" || o.status === "concluido");
    });
    known.current = new Map(orders.map((o) => [o.id, o.status]));
    if (fresh.length > 0) {
      const newest = fresh.reduce((a, b) => (b.id > a.id ? b : a));
      setLastNewOrder(newest);
      if (soundOn) playNewOrderSound();
    } else if (justFinished && soundOn) {
      playFinishedSound();
    }
  }, [orders, soundOn]);
  return { lastNewOrder, clearLastNewOrder: () => setLastNewOrder(null) };
}

function SoundControls({ soundOn, onToggle }: { soundOn: boolean; onToggle: (on: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={soundOn}
        onClick={() => { if (!soundOn) ensureAudio(); onToggle(!soundOn); }}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold ${soundOn ? "bg-[var(--green)] text-white" : "border-2 border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"}`}>
        <FlatIcon name="volume" className="h-[18px] w-[18px]" />
        {soundOn ? "Som dos pedidos ativado" : "Ativar som dos pedidos"}
      </button>
      <button type="button" onClick={() => { ensureAudio(); playNewOrderSound(); }}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">
        <FlatIcon name="bell" className="h-[18px] w-[18px]" /> Testar som de pedido novo
      </button>
      <button type="button" onClick={() => { ensureAudio(); playFinishedSound(); }}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">
        <FlatIcon name="check" className="h-[18px] w-[18px]" /> Testar som de finalizado
      </button>
      {!soundOn && (
        <span className="text-xs font-semibold opacity-80">
          O navegador só libera o áudio depois de um toque — ative uma vez e deixe a tela aberta.
        </span>
      )}
    </div>
  );
}

const IMAGES: Record<string, string> = {
  calabresa: calabresaImg, marguerita: margueritaImg,
  portuguesa: portuguesaImg, brigadeiro: brigadeiroImg, calzone: calzoneImg, salao: salaoImg,
};
const IMAGE_LABELS: Record<string, string> = {
  "": "Sem foto", calabresa: "Pizza calabresa", marguerita: "Pizza marguerita",
  portuguesa: "Pizza portuguesa", brigadeiro: "Pizza de brigadeiro",
  calzone: "Calzone", salao: "Salão / rodízio",
};

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const priceOf = (i: Item) => i.promoPriceCents ?? i.priceCents;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* ---- Mensagens de WhatsApp do pedido ---- */
type OrderLike = {
  id: number;
  customerName: string;
  customerPhone: string;
  fulfillment: "entrega" | "retirada";
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressNeighborhood: string;
  addressReference: string;
  paymentMethod: PaymentMethod;
  changeForCents: number | null;
  notes: string;
  lines: { name: string; qty: number; unitPriceCents: number }[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  hasUnpriced: boolean;
  status: OrderStatus;
  createdAt: number;
};

const waPhone = (raw: string) => {
  const d = raw.replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
};
const waLink = (phone: string, message: string) =>
  `https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(message)}`;

const orderAddress = (o: OrderLike, settings: Settings) =>
  o.fulfillment === "entrega"
    ? `${o.addressStreet}, ${o.addressNumber}${o.addressComplement ? ` — ${o.addressComplement}` : ""}, ${o.addressNeighborhood}${o.addressReference ? ` (${o.addressReference})` : ""}`
    : `Retirada na loja — ${settings.address}`;

const orderPayment = (o: OrderLike) => {
  if (o.paymentMethod === "pix") return "Pix (código copia e cola enviado na confirmação do catálogo)";
  if (o.paymentMethod === "dinheiro")
    return o.changeForCents
      ? `Dinheiro — troco para ${brl(o.changeForCents)} (troco de ${brl(o.changeForCents - o.totalCents)})`
      : "Dinheiro (sem troco)";
  return PAYMENT_LABELS[o.paymentMethod];
};

const orderItemsText = (o: OrderLike) =>
  o.lines
    .map((l) => `• ${l.qty}x ${l.name} — ${l.unitPriceCents > 0 ? brl(l.unitPriceCents * l.qty) : "valor a confirmar"}`)
    .join("\n");

const orderTotalsText = (o: OrderLike) =>
  [
    `Subtotal: ${brl(o.subtotalCents)}`,
    o.fulfillment === "entrega"
      ? `Taxa de entrega: ${o.deliveryFeeCents > 0 ? brl(o.deliveryFeeCents) : "grátis"}`
      : "Retirada na loja: sem taxa",
    `*Total${o.hasUnpriced ? " parcial" : ""}: ${brl(o.totalCents)}*`,
    o.hasUnpriced ? "_(itens “Consulte” têm o valor confirmado pela loja antes do preparo)_" : "",
  ].filter(Boolean).join("\n");

const customerStatusText = (o: OrderLike) => {
  switch (o.status) {
    case "em_preparo": return "Em preparação — sua pizza já está sendo feita. 🍕";
    case "pronto": return o.fulfillment === "entrega"
      ? "Finalizado — sua pizza saiu do forno e já vai para a entrega. 🍕"
      : "Finalizado — pronto para retirada na loja. 🍕";
    case "saiu_entrega": return "Saiu para entrega — já está a caminho do seu endereço. 🛵";
    case "concluido": return "Entregue. Bom apetite! 😋";
    case "cancelado": return "Cancelado pela loja. Qualquer dúvida, fale com a gente por aqui.";
    default: return o.fulfillment === "entrega"
      ? "Recebido — seu pedido já entrou na fila da cozinha. Avisamos por aqui quando sair para entrega."
      : "Recebido — seu pedido já entrou na fila da cozinha. Avisamos por aqui quando estiver pronto para retirada.";
  }
};

/** Confirmação que o cliente recebe no WhatsApp. */
function customerWhatsAppMessage(o: OrderLike, settings: Settings) {
  const firstName = o.customerName.trim().split(/\s+/)[0] ?? o.customerName;
  return [
    "🍕 *Pedido realizado com sucesso!*",
    "",
    `Olá, ${firstName}! Seu pedido *nº ${o.id}* na *${settings.name}* foi recebido. ✅`,
    "",
    "*Seu pedido:*",
    orderItemsText(o),
    "",
    orderTotalsText(o),
    "",
    `*Pagamento:* ${orderPayment(o)}`,
    `*${o.fulfillment === "entrega" ? "Entrega" : "Retirada"}:* ${orderAddress(o, settings)}`,
    o.notes ? `*Observações:* ${o.notes}` : "",
    "",
    `*Status:* ${customerStatusText(o)}`,
    "",
    `Obrigado pela preferência! ${settings.tagline}`,
  ].filter((l) => l !== "").join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Prévia da mensagem como ela aparece no WhatsApp (negrito entre asteriscos). */
function WhatsAppPreview({ message, label }: { message: string; label: string }) {
  return (
    <div aria-label={label} className="max-h-[26rem] overflow-y-auto rounded-2xl rounded-tl-md border border-[#b9e4c5] bg-[#dcf8c6] p-4 text-sm leading-relaxed text-[#17251b]">
      {message.split("\n").map((line, i) => (
        <p key={i} className={line ? "" : "h-2"}>
          {line.split(/(\*[^*]+\*)/g).map((part, j) =>
            part.startsWith("*") && part.endsWith("*") && part.length > 2
              ? <strong key={j}>{part.slice(1, -1)}</strong>
              : <span key={j}>{part.replace(/_/g, "")}</span>,
          )}
        </p>
      ))}
    </div>
  );
}

/* ---- Logo/avatar e redes sociais da loja ---- */
function storeInitials(name: string) {
  const ignored = new Set(["de", "di", "da", "do", "das", "dos", "e", "pizzaria", "restaurante", "lanchonete", "esfiharia"]);
  const words = name.split(/\s+/).filter((w) => w && !ignored.has(norm(w)));
  const picked = (words.length ? words : name.split(/\s+/)).slice(0, 2);
  return picked.map((w) => w.charAt(0).toUpperCase()).join("") || "L";
}


/** Logo oficial do sistema (arquivos PNG transparentes, padrão único em
 *  todas as telas — nunca redesenhada com fonte):
 *  - variant "plain": versão branca, para fundos rosa-framboesa/escuros;
 *  - variant "accent": versão framboesa, para fundos brancos/claros;
 *  - short: versão curta "deli", para espaços pequenos (ícone/avatar). */
function DeliLogo({ variant = "accent", short = false, className = "h-14" }: {
  variant?: "plain" | "accent";
  short?: boolean;
  className?: string;
}) {
  const src = short
    ? (variant === "plain" ? logoDeliBranca : logoDeliFramboesa)
    : (variant === "plain" ? logoMeuDeliBranca : logoMeuDeliFramboesa);
  return (
    <img src={src} alt="meu deli" draggable={false}
      className={`w-auto shrink-0 select-none object-contain ${className}`} />
  );
}

function StoreAvatar({ settings, className = "h-20 w-20 text-3xl" }: { settings: Settings; className?: string }) {
  if (settings.logoUrl) {
    return (
      <img src={settings.logoUrl} alt={`Logo de ${settings.name}`}
        className={`rounded-full bg-white object-cover ring-2 ring-[#f3c9d8] ${className}`} />
    );
  }
  return (
    <span aria-label={`Avatar de ${settings.name}`} role="img"
      className={`grid shrink-0 place-items-center rounded-full bg-white font-[family-name:var(--font-display)] font-black text-[var(--accent)] ring-2 ring-[#f3c9d8] ${className}`}>
      {storeInitials(settings.name)}
    </span>
  );
}

const socialHref = (value: string, base: string) => {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?[\w-]+\.(com|com\.br)\//i.test(v)) return `https://${v}`;
  return `${base}${v.replace(/^@/, "")}`;
};

function SocialIcon({ network }: { network: "instagram" | "facebook" | "tiktok" | "whatsapp" }) {
  const common = "h-5 w-5";
  if (network === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={common} aria-hidden>
        <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
      </svg>
    );
  }
  if (network === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={common} aria-hidden>
        <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.7c0-.9.3-1.6 1.7-1.6h1.5V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.7H7.8V14h2.7v8h3Z" />
      </svg>
    );
  }
  if (network === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={common} aria-hidden>
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3-.05.6 0 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={common} aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
    </svg>
  );
}

function SocialLinks({ settings, variant }: { settings: Settings; variant: "dark" | "light" }) {
  const all: { network: "instagram" | "facebook" | "tiktok" | "whatsapp"; label: string; href: string }[] = [
    { network: "instagram", label: `Instagram de ${settings.name}`, href: socialHref(settings.instagram, "https://www.instagram.com/") },
    { network: "facebook", label: `Facebook de ${settings.name}`, href: socialHref(settings.facebook, "https://www.facebook.com/") },
    { network: "tiktok", label: `TikTok de ${settings.name}`, href: socialHref(settings.tiktok, "https://www.tiktok.com/@") },
    { network: "whatsapp", label: `WhatsApp de ${settings.name}`, href: settings.whatsapp ? `https://wa.me/${waPhone(settings.whatsapp)}` : "" },
  ];
  const links = all.filter((l) => l.href);
  if (links.length === 0) return null;
  return (
    <nav aria-label="Redes sociais da loja" className="flex items-center gap-2">
      {links.map((l) => (
        <a key={l.network} href={l.href} target="_blank" rel="noreferrer" aria-label={l.label} title={l.label}
          className={variant === "dark"
            ? "grid h-10 w-10 place-items-center rounded-full border border-white/35 bg-white/15 text-white transition hover:bg-white hover:text-[var(--accent)]"
            : "grid h-10 w-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"}>
          <SocialIcon network={l.network} />
        </a>
      ))}
    </nav>
  );
}

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add("in"); obs.disconnect(); } }),
      { threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}

export function App() {
  const queryClient = useQueryClient();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.getCatalog({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });
  const seed = useMutation({ mutationFn: () => api.seedCatalog({}), onSettled: invalidate });

  const [view, setView] = useState<"loja" | "acesso" | "admin" | "cozinha">("loja");
  const [authRole, setAuthRole] = useState<"admin" | "cozinha" | null>(() => {
    try {
      const saved = window.localStorage.getItem("diroma-access-role");
      return saved === "admin" || saved === "cozinha" ? saved : null;
    } catch { return null; }
  });
  const [accessRole, setAccessRole] = useState<"admin" | "cozinha">("admin");
  const openAccess = (role?: "admin" | "cozinha") => {
    if (role) setAccessRole(role);
    // Já logado naquela área: entra direto. Senão, abre o acesso já na porta pedida.
    setView(authRole && (!role || authRole === role) ? authRole : "acesso");
  };
  const enter = (role: "admin" | "cozinha") => {
    setAuthRole(role);
    try { window.localStorage.setItem("diroma-access-role", role); } catch { /* sem persistência */ }
    setView(role);
  };
  const logout = () => {
    setAuthRole(null);
    try { window.localStorage.removeItem("diroma-access-role"); } catch { /* sem persistência */ }
    setView("acesso");
  };
  // Trocar de tela sempre volta ao topo (o botão do rodapé abria o acesso fora da vista).
  useEffect(() => { window.scrollTo({ top: 0 }); }, [view]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const data = catalog.data;
  const settings = data?.settings ?? null;
  const items = useMemo(() => data?.items ?? [], [data]);
  const categories = useMemo(() => ["Todas", ...Array.from(new Set(items.map((i) => i.category)))], [items]);

  const filtered = items.filter((i) => {
    if (category !== "Todas" && i.category !== category) return false;
    if (onlyPromo && !(i.promoPriceCents != null || i.category === "Promoções")) return false;
    if (search && !norm(`${i.name} ${i.description} ${i.category}`).includes(norm(search))) return false;
    return true;
  });
  const grouped = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const i of filtered) map.set(i.category, [...(map.get(i.category) ?? []), i]);
    return Array.from(map.entries());
  }, [filtered]);

  const cartEntries = Object.entries(cart)
    .map(([id, qty]) => ({ item: items.find((i) => i.id === Number(id)), qty }))
    .filter((e): e is { item: Item; qty: number } => !!e.item && e.qty > 0);
  const cartCount = cartEntries.reduce((a, e) => a + e.qty, 0);
  const cartTotal = cartEntries.reduce((a, e) => a + priceOf(e.item) * e.qty, 0);
  const setQty = (id: number, qty: number) =>
    setCart((c) => { const n = { ...c }; if (qty <= 0) delete n[id]; else n[id] = qty; return n; });

  if (catalog.isPending) {
    return <div className="min-h-screen bg-[var(--bg)] px-4 py-16 text-center text-[var(--dim)]">Acendendo o forno…</div>;
  }
  if (catalog.error || !settings) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-4 py-16 text-center">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <DeliLogo className="mx-auto block h-24" />
        <p className="mt-5 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">Espaço Di Roma Pizzaria</p>
        <p className="mt-2 text-sm text-[var(--dim)]">O cardápio ainda não foi carregado neste protótipo.</p>
        <button type="button" onClick={() => seed.mutate()} disabled={seed.isPending}
          className="mt-5 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--on-accent)]">
          {seed.isPending ? "Carregando…" : "Carregar cardápio"}
        </button>
        {seed.error && <p role="alert" className="mt-3 text-sm text-[var(--accent)]">{seed.error.message}</p>}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--accent)" />
      {view === "loja" ? (
        <>
          <Hero settings={settings} onAdmin={openAccess} search={search} onSearch={setSearch} />
          <main className="mx-auto w-full max-w-6xl px-4 pb-32 sm:px-6">
            <InfoStrip settings={settings} />
            <section aria-label="Filtrar cardápio" className="sticky top-0 z-30 -mx-4 border-b border-[var(--border)] bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Categorias">
                <button type="button" aria-pressed={onlyPromo} onClick={() => setOnlyPromo((v) => !v)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${onlyPromo ? "bg-[var(--accent)] text-[var(--on-accent)]" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
                  Só promoções
                </button>
                {categories.map((c) => (
                  <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${category === c ? "bg-[var(--accent)] text-white" : "bg-[var(--surface)] text-[var(--dim)] border border-[var(--border)]"}`}>
                    {c}
                  </button>
                ))}
              </div>
            </section>

            {grouped.length === 0 && (
              <p className="py-14 text-center text-[var(--dim)]">
                Nenhum sabor encontrado. <button type="button" className="font-bold text-[var(--accent)] underline"
                  onClick={() => { setSearch(""); setCategory("Todas"); setOnlyPromo(false); }}>Limpar filtros</button>
              </p>
            )}

            {grouped.map(([cat, list]) => (
              <section key={cat} aria-label={cat} className="mt-7">
                <Reveal>
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="font-[family-name:var(--font-display)] text-[22px] font-extrabold tracking-tight">{cat}</h2>
                    <span className="text-sm font-semibold text-[var(--dim)]">{list.length} {list.length === 1 ? "item" : "itens"}</span>
                  </div>
                  {cat === "Pizzas promocionais" && (
                    <p className="mt-1 text-sm text-[var(--dim)]">Todos os sabores promocionais, pizza de 8 fatias por {brl(4990)}.</p>
                  )}
                </Reveal>
                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  {list.map((item) => (
                    <Reveal key={item.id}>
                      <ItemCard item={item} qty={cart[item.id] ?? 0} onQty={(q) => setQty(item.id, q)} />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}

            <Reveal className="mt-12">
              <section aria-label="Sobre a casa" className="rounded-3xl bg-[var(--accent-soft)] p-6 sm:p-8">
                <DeliLogo variant="accent" className="h-16" />
                <h2 className="mt-3 font-[family-name:var(--font-display)] text-[26px] font-extrabold tracking-tight">Rodízio de segunda a segunda</h2>
                <p className="mt-2 max-w-2xl leading-relaxed text-[var(--dim)]">{settings.about}</p>
                <ul className="mt-4 space-y-1.5 text-sm text-[var(--dim)]">
                  <li>Rodízio completo: <strong className="text-[var(--accent)]">{brl(6490)}</strong> com refrigerante e água</li>
                  <li>Crianças até 8 anos não pagam · 9 a 11 anos pagam meia</li>
                  <li>À la carte a partir de {brl(4900)}</li>
                </ul>
                <a href="#cardapio"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-extrabold text-white">
                  <FlatIcon name="bag" className="h-[18px] w-[18px]" /> Pedir pelo catálogo
                </a>
              </section>
            </Reveal>

            <footer className="mt-12 border-t border-[var(--border)] pt-6 text-sm leading-relaxed text-[var(--dim)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <StoreAvatar settings={settings} className="h-12 w-12 shrink-0 text-lg" />
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text)]">{settings.name}</p>
                    <p>{settings.address} · {settings.hours}</p>
                  </div>
                </div>
                <SocialLinks settings={settings} variant="light" />
              </div>
              <p className="mt-4 text-xs">
                Protótipo demonstrativo de catálogo digital com pedidos e pagamentos dentro da própria página, montado com
                sabores e valores públicos divulgados pela casa (Instagram e Facebook, 2026). Não é o canal oficial de
                pedidos da loja; preços e promoções podem mudar. Itens marcados “Consulte” não tinham preço público e são
                editáveis na área do lojista.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => openAccess("admin")} className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-semibold text-[var(--text)]">
                  <FlatIcon name="shield" className="h-[18px] w-[18px]" /> Acesso Admin — dono (demonstração)
                </button>
                <button type="button" onClick={() => openAccess("cozinha")} className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-extrabold text-white">
                  <FlatIcon name="chefHat" className="h-[18px] w-[18px]" /> Acesso Cozinha e atendente (demonstração)
                </button>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <DeliLogo className="h-12" />
                <p className="text-xs font-semibold">Copyright 2027 © Agência Polari</p>
              </div>
            </footer>
          </main>

          {cartCount > 0 && !cartOpen && (
            <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-safe">
              <button type="button" onClick={() => setCartOpen(true)}
                className="mx-auto mb-3 flex w-full max-w-xl items-center justify-between rounded-2xl bg-[var(--accent)] px-6 py-4 font-extrabold text-[var(--on-accent)]">
                <span className="inline-flex items-center gap-2.5">
                  <FlatIcon name="bag" className="h-5 w-5" />
                  Ver pedido · {cartCount} {cartCount === 1 ? "item" : "itens"}
                </span>
                <span className="inline-flex items-center gap-2">
                  {cartTotal > 0 ? brl(cartTotal) : "Consulte"}
                  <FlatIcon name="arrowRight" className="h-5 w-5" />
                </span>
              </button>
            </div>
          )}
          {cartOpen && (
            <CheckoutSheet settings={settings} entries={cartEntries} subtotal={cartTotal}
              onQty={setQty} onClose={() => setCartOpen(false)}
              onPlaced={() => setCart({})}
              onOpenKitchen={() => { setCartOpen(false); enter("cozinha"); }} />
          )}
        </>
      ) : view === "acesso" ? (
        <AccessScreen settings={settings} initialRole={accessRole} onBack={() => setView("loja")}
          onEnter={enter} />
      ) : view === "cozinha" ? (
        <Kitchen settings={settings} isOwner={data?.isOwner ?? false}
          onBack={() => setView("loja")} onLogout={logout} />
      ) : (
        <Admin settings={settings} items={items} isOwner={data?.isOwner ?? false}
          onBack={() => setView("loja")} onLogout={logout} />
      )}
    </div>
  );
}

function Hero({ settings, onAdmin, search, onSearch }: {
  settings: Settings;
  onAdmin: (role: "admin" | "cozinha") => void;
  search: string;
  onSearch: (value: string) => void;
}) {
  return (
    <header className="bg-[var(--accent)] text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pb-6 pt-5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <DeliLogo variant="plain" className="h-12 sm:h-14" />
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => onAdmin("admin")} aria-label="Acesso Admin da loja"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/40 px-4 py-2 text-sm font-semibold text-white">
              <FlatIcon name="shield" className="h-4 w-4" /> Admin
            </button>
            <button type="button" onClick={() => onAdmin("cozinha")} aria-label="Acesso Cozinha e atendente"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[var(--accent-deep)]">
              <FlatIcon name="chefHat" className="h-4 w-4" /> Cozinha
            </button>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-4">
          <StoreAvatar settings={settings} className="h-16 w-16 shrink-0 text-2xl sm:h-20 sm:w-20 sm:text-3xl" />
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-[28px] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {settings.name}
            </h1>
            <p className="mt-0.5 font-semibold text-white/85">{settings.tagline}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85"><FlatIcon name="star" className="h-4 w-4" /> 4,3 · Ribeirão Pires · Centro</p>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/90">{settings.announcement}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold">
          <span className="rounded-full bg-white/15 px-3 py-1.5">Pizza 8 fatias · {brl(4990)}</span>
          <span className="rounded-full bg-white/15 px-3 py-1.5">Rodízio completo · {brl(6490)}</span>
          <span className="rounded-full bg-white/15 px-3 py-1.5">Peça e pague aqui mesmo</span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-white/85">Siga a casa</span>
          <SocialLinks settings={settings} variant="dark" />
        </div>
        <div className="relative mt-5">
          <span aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[var(--dim)]">
            <FlatIcon name="search" className="h-5 w-5" />
          </span>
          <input aria-label="Buscar sabor" value={search} onChange={(e) => onSearch(e.target.value)}
            placeholder="Buscar no cardápio…"
            className="w-full rounded-full bg-white py-3.5 pl-12 pr-5 text-base text-[var(--text)] outline-none placeholder:text-[var(--dim)]" />
        </div>
      </div>
      <span id="cardapio" />
    </header>
  );
}

function InfoStrip({ settings }: { settings: Settings }) {
  const cards: [IconName, string, string][] = [
    ["mapPin", "Endereço", settings.address],
    ["clock", "Horário", settings.hours],
    ["bag", "Pedidos", `Direto pelo catálogo: escolha, informe o endereço e pague no Pix, na maquininha ou em dinheiro${settings.deliveryFeeCents > 0 ? ` · Taxa de entrega ${brl(settings.deliveryFeeCents)}` : " · Entrega sem taxa"}`],
  ];
  return (
    <section aria-label="Informações da loja" className="grid gap-3 py-5 text-sm sm:grid-cols-3">
      {cards.map(([icon, label, value]) => (
        <div key={label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 leading-relaxed">
          <p className="mb-1.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[var(--accent)]">
            <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent-soft)]">
              <FlatIcon name={icon} className="h-4 w-4" />
            </span>
            {label}
          </p>
          {value}
        </div>
      ))}
    </section>
  );
}

function ItemCard({ item, qty, onQty }: { item: Item; qty: number; onQty: (q: number) => void }) {
  const img = item.imageUrl || IMAGES[item.imageKey];
  const promo = item.promoPriceCents != null && item.promoPriceCents < item.priceCents;
  return (
    <article className={`flex h-full gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5 ${item.available ? "" : "opacity-70"}`}>
      <div className="relative shrink-0">
        {img ? (
          <img src={img} alt={`Foto de ${item.name}`} className="h-28 w-28 rounded-2xl object-cover sm:h-32 sm:w-32" loading="lazy" />
        ) : (
          <span aria-hidden className="grid h-28 w-28 place-items-center rounded-2xl bg-[var(--accent-soft)] font-[family-name:var(--font-display)] text-5xl font-black text-[var(--accent)] sm:h-32 sm:w-32">
            {item.name.charAt(0)}
          </span>
        )}
        {!item.available && (
          <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/50 px-2 text-center text-sm font-extrabold text-white">
            Esgotado hoje
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        {item.badge && (
          <span className="mb-1 w-fit rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--accent)]">
            {item.badge}
          </span>
        )}
        <h3 className="font-[family-name:var(--font-display)] text-[17px] font-extrabold leading-snug">{item.name}</h3>
        <p className="mt-1 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--dim)]">{item.description}</p>
        <div className="mt-2.5 flex items-end justify-between gap-3">
          <p>
            {promo && <span className="block text-sm text-[var(--dim)] line-through">{brl(item.priceCents)}</span>}
            <span className="text-lg font-extrabold text-[var(--accent)]">
              {priceOf(item) > 0 ? brl(priceOf(item)) : "Consulte"}
            </span>
          </p>
          {item.available && (qty === 0 ? (
            <button type="button" onClick={() => onQty(1)} aria-label={`Adicionar ${item.name} ao pedido`}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"><FlatIcon name="plus" className="h-5 w-5" /></button>
          ) : (
            <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`Quantidade de ${item.name}`}>
              <button type="button" aria-label={`Diminuir ${item.name}`} onClick={() => onQty(qty - 1)}
                className="grid h-10 w-10 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="minus" className="h-5 w-5" /></button>
              <span className="w-7 text-center font-extrabold" aria-live="polite">{qty}</span>
              <button type="button" aria-label={`Aumentar ${item.name}`} onClick={() => onQty(qty + 1)}
                className="grid h-10 w-10 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"><FlatIcon name="plus" className="h-5 w-5" /></button>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

function CheckoutSheet({ settings, entries, subtotal, onQty, onClose, onPlaced, onOpenKitchen }: {
  settings: Settings;
  entries: { item: Item; qty: number }[];
  subtotal: number;
  onQty: (id: number, q: number) => void;
  onClose: () => void;
  onPlaced: () => void;
  onOpenKitchen: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillment, setFulfillment] = useState<"entrega" | "retirada">("entrega");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [reference, setReference] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>(settings.hasPix ? "pix" : "dinheiro");
  const [changeFor, setChangeFor] = useState("");
  const [obs, setObs] = useState("");
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const hasUnpriced = entries.some((e) => priceOf(e.item) === 0);
  const deliveryFee = fulfillment === "entrega" ? settings.deliveryFeeCents : 0;
  const total = subtotal + deliveryFee;

  const place = useMutation({
    mutationFn: () => api.placeOrder({
      customerName: name.trim(),
      customerPhone: phone.trim(),
      fulfillment,
      addressStreet: street.trim(),
      addressNumber: number.trim(),
      addressComplement: complement.trim(),
      addressNeighborhood: neighborhood.trim(),
      addressReference: reference.trim(),
      paymentMethod: payment,
      changeForCents: payment === "dinheiro" && changeFor.trim() ? toCents(changeFor) : null,
      notes: obs.trim(),
      lines: entries.map((e) => ({ itemId: e.item.id, qty: e.qty })),
    }),
    onSuccess: (result) => {
      setPlaced(result);
      onPlaced();
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (e) => setError(e.message),
  });

  const submit = () => {
    setError("");
    if (entries.length === 0) { setError("Seu pedido está vazio. Adicione um item do cardápio."); return; }
    if (name.trim().length < 2) { setError("Informe seu nome para identificarmos o pedido."); return; }
    if (phone.replace(/\D/g, "").length < 10) { setError("Informe seu telefone com DDD."); return; }
    if (fulfillment === "entrega" && (!street.trim() || !number.trim() || !neighborhood.trim())) {
      setError("Para entrega, informe rua, número e bairro."); return;
    }
    if (payment === "dinheiro" && changeFor.trim() && toCents(changeFor) < total) {
      setError("O valor para troco é menor que o total do pedido."); return;
    }
    place.mutate();
  };

  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-normal outline-none focus:border-[var(--accent)]";
  const paymentOptions: { value: PaymentMethod; icon: IconName; title: string; detail: string; disabled?: boolean }[] = [
    {
      value: "pix",
      icon: "pix",
      title: "Pix",
      detail: settings.hasPix
        ? "Ao finalizar, geramos o código Pix copia e cola com o valor exato do pedido."
        : "A loja ainda não cadastrou a chave Pix.",
      disabled: !settings.hasPix,
    },
    { value: "credito_maquininha", icon: "card", title: "Cartão de crédito", detail: "Somente na maquininha, na entrega ou retirada." },
    { value: "debito_maquininha", icon: "card", title: "Cartão de débito", detail: "Somente na maquininha, na entrega ou retirada." },
    { value: "dinheiro", icon: "banknote", title: "Dinheiro", detail: "Pague na entrega ou retirada. Informe se precisa de troco." },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/45 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-label="Finalizar pedido">
      <div className="max-h-[94dvh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-safe sm:max-w-xl sm:rounded-[28px] sm:p-6">
        {placed ? (
          <OrderConfirmation settings={settings} placed={placed} fulfillment={fulfillment}
            changeForCents={payment === "dinheiro" && changeFor.trim() ? toCents(changeFor) : null}
            onClose={onClose} onOpenKitchen={onOpenKitchen} />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <DeliLogo short className="h-9" />
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">Finalizar pedido</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Fechar pedido" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="x" className="h-5 w-5" /></button>
            </div>
            {entries.length === 0 ? (
              <p className="py-8 text-center text-[var(--dim)]">Seu pedido está vazio. Adicione uma pizza do cardápio.</p>
            ) : (
              <>
                <ul className="mt-4 divide-y divide-[var(--border)]">
                  {entries.map(({ item, qty }) => (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{item.name}</p>
                        <p className="text-sm text-[var(--dim)]">{priceOf(item) > 0 ? brl(priceOf(item) * qty) : "Valor a confirmar com a loja"}</p>
                      </div>
                      <div className="flex items-center gap-1" role="group" aria-label={`Quantidade de ${item.name} no pedido`}>
                        <button type="button" aria-label={`Diminuir ${item.name} no pedido`} onClick={() => onQty(item.id, qty - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="minus" className="h-[18px] w-[18px]" /></button>
                        <span className="w-7 text-center font-extrabold">{qty}</span>
                        <button type="button" aria-label={`Aumentar ${item.name} no pedido`} onClick={() => onQty(item.id, qty + 1)} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"><FlatIcon name="plus" className="h-[18px] w-[18px]" /></button>
                      </div>
                    </li>
                  ))}
                </ul>

                <h3 className="mt-6 font-[family-name:var(--font-display)] text-xl font-bold">Seus dados</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Nome
                    <input aria-label="Seu nome" {...FIELDS.placeOrder.customerName} value={name} onChange={(e) => setName(e.target.value)} placeholder="Como te chamamos?" className={field} />
                  </label>
                  <label className="text-sm font-semibold">Telefone (com DDD)
                    <input aria-label="Seu telefone" {...FIELDS.placeOrder.customerPhone} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="(11) 99999-9999" className={field} />
                  </label>
                </div>

                <h3 className="mt-6 font-[family-name:var(--font-display)] text-xl font-bold">Entrega ou retirada?</h3>
                <div className="mt-3 flex gap-1.5" role="group" aria-label="Entrega ou retirada">
                  {([["entrega", "bike", "Entrega no endereço"], ["retirada", "store", "Retirar na loja"]] as const).map(([v, icon, label]) => (
                    <button key={v} type="button" aria-pressed={fulfillment === v} onClick={() => setFulfillment(v)}
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold ${fulfillment === v ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}>
                      <FlatIcon name={icon} className="h-[18px] w-[18px]" /> {label}
                    </button>
                  ))}
                </div>
                {fulfillment === "entrega" ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-sm font-semibold sm:col-span-2">Rua / Avenida
                      <input aria-label="Rua da entrega" {...FIELDS.placeOrder.addressStreet} value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Ex.: Av. Francisco Monteiro" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Número
                      <input aria-label="Número da entrega" {...FIELDS.placeOrder.addressNumber} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="924" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Bairro
                      <input aria-label="Bairro da entrega" {...FIELDS.placeOrder.addressNeighborhood} value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Centro" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Complemento
                      <input aria-label="Complemento do endereço" {...FIELDS.placeOrder.addressComplement} value={complement} onChange={(e) => setComplement(e.target.value)} placeholder="Apto, bloco…" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Ponto de referência
                      <input aria-label="Ponto de referência" {...FIELDS.placeOrder.addressReference} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Perto de…" className={field} />
                    </label>
                  </div>
                ) : (
                  <p className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
                    Retire em <strong>{settings.address}</strong>. Avisamos quando estiver pronto pelo telefone informado.
                  </p>
                )}

                <h3 className="mt-6 font-[family-name:var(--font-display)] text-xl font-bold">Forma de pagamento</h3>
                <div className="mt-3 grid gap-2" role="radiogroup" aria-label="Forma de pagamento">
                  {paymentOptions.map((opt) => (
                    <button key={opt.value} type="button" role="radio" aria-checked={payment === opt.value}
                      disabled={opt.disabled} onClick={() => setPayment(opt.value)}
                      className={`rounded-2xl border-2 p-4 text-left ${payment === opt.value ? "border-[var(--accent)] bg-[var(--accent)]/5" : "border-[var(--border)]"} ${opt.disabled ? "opacity-50" : ""}`}>
                      <span className="flex items-center gap-3">
                        <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${payment === opt.value ? "bg-[var(--accent)] text-white" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>
                          <FlatIcon name={opt.icon} className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold">{opt.title}</span>
                          <span className="mt-0.5 block text-sm text-[var(--dim)]">{opt.detail}</span>
                        </span>
                        <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${payment === opt.value ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] text-transparent"}`}>
                          <FlatIcon name="check" className="h-3.5 w-3.5" />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                {payment === "dinheiro" && (
                  <label className="mt-3 block text-sm font-semibold">Troco para quanto? (deixe vazio se não precisar)
                    <input aria-label="Troco para quanto" value={changeFor} onChange={(e) => setChangeFor(e.target.value)} inputMode="decimal" placeholder="Ex.: 100,00" className={field} />
                  </label>
                )}

                <label className="mt-4 block text-sm font-semibold">Observações
                  <textarea aria-label="Observações do pedido" {...FIELDS.placeOrder.notes} value={obs} onChange={(e) => setObs(e.target.value)} rows={2}
                    placeholder="Ex.: metade calabresa, metade mussarela; sem cebola…" className={field} />
                </label>

                <dl className="mt-5 space-y-1.5 border-t border-[var(--border)] pt-4 text-sm">
                  <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{brl(subtotal)}</dd></div>
                  <div className="flex justify-between">
                    <dt>{fulfillment === "entrega" ? "Taxa de entrega" : "Retirada na loja"}</dt>
                    <dd className="font-semibold">{deliveryFee > 0 ? brl(deliveryFee) : "Grátis"}</dd>
                  </div>
                  <div className="flex justify-between text-lg font-extrabold"><dt>Total{hasUnpriced ? " parcial" : ""}</dt><dd className="text-[var(--accent)]">{brl(total)}</dd></div>
                  {hasUnpriced && <p className="text-xs text-[var(--dim)]">Itens “Consulte” têm o valor confirmado pela loja antes do preparo.</p>}
                </dl>

                {error && <p role="alert" className="mt-4 rounded-2xl bg-[var(--accent)]/10 p-4 text-sm font-semibold text-[var(--accent)]">{error}</p>}
                <button type="button" onClick={submit} disabled={place.isPending}
                  className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-extrabold text-[var(--on-accent)] disabled:opacity-60">
                  <FlatIcon name="check" className="h-5 w-5" />
                  {place.isPending ? "Enviando pedido…" : `Confirmar pedido · ${brl(total)}`}
                </button>
                <p className="mt-2 text-center text-xs text-[var(--dim)]">
                  O pedido cai direto no painel da loja, que te manda a confirmação no WhatsApp. Você não precisa enviar mensagem nenhuma.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function OrderConfirmation({ settings, placed, fulfillment, changeForCents, onClose, onOpenKitchen }: {
  settings: Settings;
  placed: PlacedOrder;
  fulfillment: "entrega" | "retirada";
  changeForCents: number | null;
  onClose: () => void;
  onOpenKitchen: () => void;
}) {
  const [copied, setCopied] = useState("");
  const status = useQuery({
    queryKey: ["order-status", placed.orderId],
    queryFn: () => api.getOrderStatus({ orderId: placed.orderId, trackingToken: placed.trackingToken }),
    refetchInterval: 20000,
  });
  const currentStatus = status.data?.status ?? placed.status;
  const orderLike: OrderLike = {
    id: placed.orderId,
    customerName: placed.customerName,
    customerPhone: placed.customerPhone,
    fulfillment: placed.fulfillment,
    addressStreet: placed.addressStreet,
    addressNumber: placed.addressNumber,
    addressComplement: placed.addressComplement,
    addressNeighborhood: placed.addressNeighborhood,
    addressReference: placed.addressReference,
    paymentMethod: placed.paymentMethod,
    changeForCents,
    notes: placed.notes,
    lines: placed.lines,
    subtotalCents: placed.subtotalCents,
    deliveryFeeCents: placed.deliveryFeeCents,
    totalCents: placed.totalCents,
    hasUnpriced: placed.hasUnpriced,
    status: currentStatus,
    createdAt: placed.createdAt,
  };
  const customerMessage = customerWhatsAppMessage(orderLike, settings);
  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied("");
    }
  };

  return (
    <div>
      <div className="text-center">
        <DeliLogo className="mx-auto block h-20" />
        <span aria-hidden className="mx-auto mt-5 grid h-16 w-16 place-items-center rounded-full bg-[var(--green)] text-white">
          <FlatIcon name="check" className="h-8 w-8" />
        </span>
        <h2 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold">Pedido realizado com sucesso!</h2>
        <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--accent)]">Pedido nº {placed.orderId}</p>
        <p className="mt-2 text-[var(--dim)]">
          {settings.name} já recebeu seu pedido no painel da loja.
          {fulfillment === "entrega" ? " Preparamos e levamos até o seu endereço." : " Avisamos quando estiver pronto para retirada."}
        </p>
      </div>

      <div className="mt-6">
        <OrderTimeline status={currentStatus} fulfillment={fulfillment} />
        <p className="mt-2 text-center">
          <StatusBadge status={currentStatus} />
        </p>
      </div>
      {currentStatus === "cancelado" && (
        <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3 text-center text-sm font-semibold text-[var(--accent)]">
          Este pedido foi cancelado pela loja.
        </p>
      )}
      <button type="button" onClick={() => status.refetch()} className="mx-auto mt-3 flex items-center gap-1.5 text-sm font-bold text-[var(--accent)] underline">
        <FlatIcon name="refresh" className="h-4 w-4" /> Atualizar status
      </button>

      <dl className="mt-5 space-y-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{brl(placed.subtotalCents)}</dd></div>
        <div className="flex justify-between"><dt>Taxa de entrega</dt><dd className="font-semibold">{placed.deliveryFeeCents > 0 ? brl(placed.deliveryFeeCents) : "Grátis"}</dd></div>
        <div className="flex justify-between text-base font-extrabold"><dt>Total{placed.hasUnpriced ? " parcial" : ""}</dt><dd className="text-[var(--accent)]">{brl(placed.totalCents)}</dd></div>
        <div className="flex justify-between"><dt>Pagamento</dt><dd className="font-semibold">{PAYMENT_LABELS[placed.paymentMethod]}</dd></div>
      </dl>

      <section aria-label="Confirmação no WhatsApp" className="mt-5 rounded-2xl border-2 border-[#1fa855] bg-[var(--bg)] p-4">
        <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold">
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[#128c4b] text-white">
            <SocialIcon network="whatsapp" />
          </span>
          A loja confirma no seu WhatsApp
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Pronto — você não precisa enviar nada. Seu pedido já foi registrado e a loja já foi avisada
          internamente pelo painel. A confirmação abaixo é a que a loja envia para o seu WhatsApp{" "}
          <strong className="text-[var(--text)]">{placed.customerPhone}</strong>, com itens, total, pagamento e{" "}
          {fulfillment === "entrega" ? "endereço de entrega" : "retirada"}:
        </p>
        <div className="mt-3">
          <WhatsAppPreview message={customerMessage} label="Prévia da confirmação que a loja envia para o WhatsApp do cliente" />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
          Neste protótipo, a loja envia essa confirmação com um toque pelo painel do lojista. Na versão final,
          com a API oficial do WhatsApp Business, ela chega automaticamente no seu WhatsApp assim que o pedido
          é feito — e a loja recebe o aviso do novo pedido no WhatsApp dela, sem você precisar fazer nada.
        </p>
      </section>

      {placed.paymentMethod === "pix" && placed.pixPayload && (
        <section aria-label="Pagar com Pix" className="mt-5 rounded-2xl border-2 border-[var(--accent)]/40 bg-[var(--bg)] p-4">
          <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <FlatIcon name="pix" className="h-5 w-5" />
            </span>
            Pague agora com Pix
          </h3>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Copie o código abaixo e cole no aplicativo do seu banco (Pix copia e cola). O valor de {brl(placed.totalCents)} já vem preenchido.
          </p>
          <textarea aria-label="Código Pix copia e cola" readOnly value={placed.pixPayload} rows={3}
            onFocus={(e) => e.target.select()}
            className="mt-3 w-full break-all rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs" />
          <button type="button" onClick={() => copy(placed.pixPayload ?? "", "codigo")}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 font-extrabold text-[var(--on-accent)]">
            {copied === "codigo" && <FlatIcon name="check" className="h-[18px] w-[18px]" />}
            {copied === "codigo" ? "Código copiado" : "Copiar código Pix"}
          </button>
          <p className="mt-3 text-sm">
            Chave Pix da loja: <strong className="break-all">{placed.pixKey}</strong>{" "}
            <button type="button" onClick={() => copy(placed.pixKey, "chave")} className="inline-flex items-center gap-1 font-bold text-[var(--accent)] underline">
              {copied === "chave" && <FlatIcon name="check" className="h-4 w-4" />}
              {copied === "chave" ? "copiada" : "copiar chave"}
            </button>
          </p>
          <p className="mt-2 text-sm text-[var(--dim)]">
            Guarde o comprovante no seu banco. A loja identifica o pagamento pelo pedido nº {placed.orderId} e
            confirma para você — não é preciso enviar nada.
          </p>
        </section>
      )}
      {(placed.paymentMethod === "credito_maquininha" || placed.paymentMethod === "debito_maquininha") && (
        <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
          <strong>Pagamento na maquininha:</strong> {fulfillment === "entrega" ? "o entregador leva a maquininha" : "pague no balcão"} —
          cartão de {placed.paymentMethod === "credito_maquininha" ? "crédito" : "débito"} no valor de {brl(placed.totalCents)}.
        </p>
      )}
      {placed.paymentMethod === "dinheiro" && (
        <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
          <strong>Pagamento em dinheiro:</strong> {brl(placed.totalCents)} na {fulfillment === "entrega" ? "entrega" : "retirada"}
          {changeForCents ? `, com troco para ${brl(changeForCents)} (troco de ${brl(changeForCents - placed.totalCents)}).` : "."}
        </p>
      )}

      <button type="button" onClick={onOpenKitchen}
        className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] px-6 py-4 font-extrabold text-white">
        <FlatIcon name="chefHat" className="h-5 w-5" />
        Ver este pedido na Cozinha (área da loja, demonstração)
        <FlatIcon name="arrowRight" className="h-5 w-5" />
      </button>
      <button type="button" onClick={onClose}
        className="mt-3 w-full rounded-2xl border-2 border-[var(--accent)] bg-white px-6 py-4 font-extrabold text-[var(--accent)]">
        Voltar ao cardápio
      </button>
    </div>
  );
}


/* ---------------- Acessos internos: Admin (dono) x Cozinha/Atendente ---------------- */

type AccessRole = "admin" | "cozinha";
const DEMO_LOGINS: Record<AccessRole, { user: string; password: string }> = {
  admin: { user: "dono", password: "admin" },
  cozinha: { user: "equipe", password: "cozinha" },
};

function AccessScreen({ settings, initialRole, onBack, onEnter }: {
  settings: Settings;
  initialRole: AccessRole;
  onBack: () => void;
  onEnter: (role: AccessRole) => void;
}) {
  const [role, setRole] = useState<AccessRole>(initialRole);
  // Login de demonstração já preenchido: é só tocar em Entrar.
  const [user, setUser] = useState(DEMO_LOGINS[initialRole].user);
  const [password, setPassword] = useState(DEMO_LOGINS[initialRole].password);
  const [error, setError] = useState("");
  const demo = DEMO_LOGINS[role];
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-normal outline-none focus:border-[var(--accent)]";

  const pickRole = (r: AccessRole) => {
    setRole(r);
    setUser(DEMO_LOGINS[r].user);
    setPassword(DEMO_LOGINS[r].password);
    setError("");
  };

  const submit = () => {
    // Aceita qualquer um dos dois logins de demonstração e entra na área dele,
    // mesmo que a outra porta esteja selecionada.
    const u = user.trim().toLowerCase();
    const p = password.trim().toLowerCase();
    const match = (Object.keys(DEMO_LOGINS) as AccessRole[])
      .find((r) => DEMO_LOGINS[r].user === u && DEMO_LOGINS[r].password === p);
    if (match) {
      setError("");
      onEnter(match);
    } else {
      setError(`Usuário ou senha incorretos. Na demonstração: Admin é usuário “${DEMO_LOGINS.admin.user}” e senha “${DEMO_LOGINS.admin.password}”; Cozinha é usuário “${DEMO_LOGINS.cozinha.user}” e senha “${DEMO_LOGINS.cozinha.password}”. Ou toque em “Entrar direto” numa das portas acima.`);
    }
  };

  const doors: { role: AccessRole; title: string; who: string; can: string; cannot: string; link: string }[] = [
    {
      role: "admin",
      title: "Admin — dono da loja",
      who: "Somente o dono, com login de administrador.",
      can: "Editar preços e cardápio, configurações da loja, chave Pix e dashboard de vendas do dia e do mês.",
      cannot: "A equipe não tem acesso a esta área.",
      link: "/admin",
    },
    {
      role: "cozinha",
      title: "Cozinha e atendente",
      who: "Equipe da cozinha e do balcão, com login operacional.",
      can: "Ver a fila de pedidos, ouvir o alerta de pedido novo e avançar o status na timeline colorida.",
      cannot: "Sem preços do cardápio, sem dashboard de vendas e sem chave Pix.",
      link: "/cozinha",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="mt-4 rounded-3xl bg-[var(--accent)] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DeliLogo variant="plain" className="h-16" />
          <button type="button" onClick={onBack} className="rounded-full bg-white px-5 py-2.5 font-extrabold text-[var(--accent-deep)]">Ver cardápio do cliente</button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <StoreAvatar settings={settings} className="h-14 w-14 shrink-0 text-xl" />
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">Acesso da loja</h1>
            <p className="text-sm text-white/85">{settings.name} · sistema interno, separado do cardápio do cliente</p>
          </div>
        </div>
      </header>

      <section aria-label="Como os acessos se separam" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Um sistema, três portas de entrada</h2>
        <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <li className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
            <p className="flex items-center gap-2 font-extrabold">
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <FlatIcon name="bag" className="h-[18px] w-[18px]" />
              </span>
              Cliente final
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--dim)]">link do cardápio</p>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">Só vê o cardápio, faz o pedido e paga. Não conhece os links internos.</p>
          </li>
          <li>
            <button type="button" onClick={() => onEnter("admin")} aria-label="Entrar no Admin do dono (demonstração)"
              className="block h-full w-full rounded-2xl border-2 border-[var(--accent-deep)] bg-[var(--accent-soft)] p-4 text-left">
              <span className="flex items-center gap-2 font-extrabold text-[var(--accent-deep)]">
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-white">
                  <FlatIcon name="shield" className="h-[18px] w-[18px]" />
                </span>
                Dono · Admin
              </span>
              <span className="mt-1 block font-mono text-xs text-[var(--accent-deep)]">…/admin</span>
              <span className="mt-2 block leading-relaxed text-[var(--accent-deep)]">Preços, cardápio, configurações e dashboard de vendas.</span>
              <span className="mt-2 flex items-center gap-1.5 font-extrabold text-[var(--accent)] underline">Toque para entrar <FlatIcon name="arrowRight" className="h-4 w-4" /></span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onEnter("cozinha")} aria-label="Entrar na Cozinha e atendente (demonstração)"
              className="block h-full w-full rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 text-left">
              <span className="flex items-center gap-2 font-extrabold text-[var(--accent)]">
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <FlatIcon name="chefHat" className="h-[18px] w-[18px]" />
                </span>
                Cozinha e atendente
              </span>
              <span className="mt-1 block font-mono text-xs text-[var(--accent)]">…/cozinha</span>
              <span className="mt-2 block leading-relaxed text-[var(--dim)]">Fila de pedidos e avanço de status, com som de alerta.</span>
              <span className="mt-2 flex items-center gap-1.5 font-extrabold text-[var(--accent)] underline">Toque para entrar <FlatIcon name="arrowRight" className="h-4 w-4" /></span>
            </button>
          </li>
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-[var(--dim)]">
          Na versão final, hospedada na Hostinger, cada porta é um link separado no navegador — nada para instalar
          na loja. O dono entra por <strong className="text-[var(--text)]">/admin</strong> e a equipe por{" "}
          <strong className="text-[var(--text)]">/cozinha</strong>, com login real verificado no servidor.
          Neste protótipo os dois acessos são simulados nesta tela, com as senhas de demonstração abaixo.
        </p>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2" role="group" aria-label="Escolher tipo de acesso">
        {doors.map((d) => (
          <div key={d.role}
            className={`rounded-3xl border-2 bg-[var(--surface)] p-5 ${role === d.role ? "border-[var(--accent)]" : "border-[var(--border)]"}`}>
            <button type="button"
              aria-label={`Entrar ${d.role === "admin" ? "no Admin" : "na Cozinha"} (demonstração)`}
              onClick={() => onEnter(d.role)}
              className="block w-full text-left">
              <span className="flex items-center justify-between gap-2">
                <span className="font-[family-name:var(--font-display)] text-xl font-bold">{d.title}</span>
                <span className="rounded-full bg-[var(--accent)] px-2.5 py-1 font-mono text-xs font-bold text-white">{d.link}</span>
              </span>
              <span className="mt-1 block text-sm font-semibold">{d.who}</span>
              <span className="mt-2 block text-sm leading-relaxed text-[var(--dim)]">{d.can}</span>
              <span className="mt-1 block text-sm font-semibold text-[var(--accent)]">{d.cannot}</span>
            </button>
            <button type="button" onClick={() => onEnter(d.role)}
              aria-label={`Entrar direto ${d.role === "admin" ? "no Admin" : "na Cozinha"} (demonstração)`}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 font-extrabold text-white">
              <FlatIcon name={d.role === "admin" ? "shield" : "chefHat"} className="h-[18px] w-[18px]" />
              Entrar direto {d.role === "admin" ? "no Admin" : "na Cozinha"}
              <FlatIcon name="arrowRight" className="h-[18px] w-[18px]" />
            </button>
          </div>
        ))}
      </div>

      <form className="mx-auto mt-4 max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Entrar como {role === "admin" ? "Admin (dono)" : "Cozinha / atendente"}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Escolher área do login">
          <button type="button" aria-pressed={role === "admin"} onClick={() => pickRole("admin")}
            className={`rounded-full px-4 py-2.5 text-sm font-extrabold ${role === "admin" ? "bg-[var(--accent)] text-white" : "border-2 border-[var(--accent)] text-[var(--accent)]"}`}>
            Admin (dono)
          </button>
          <button type="button" aria-pressed={role === "cozinha"} onClick={() => pickRole("cozinha")}
            className={`rounded-full px-4 py-2.5 text-sm font-extrabold ${role === "cozinha" ? "bg-[var(--accent)] text-white" : "border-2 border-[var(--accent)] text-[var(--accent)]"}`}>
            Cozinha / atendente
          </button>
        </div>
        <div className="mt-3 rounded-2xl border border-dashed border-[var(--accent)]/40 bg-[var(--bg)] p-3.5 text-sm">
          <p className="font-extrabold">Login de demonstração (para apresentação)</p>
          <p className="mt-1">Usuário: <strong className="font-mono">{demo.user}</strong> · Senha: <strong className="font-mono">{demo.password}</strong></p>
          <button type="button" className="mt-2 font-bold text-[var(--accent)] underline"
            onClick={() => { setUser(demo.user); setPassword(demo.password); setError(""); }}>
            Preencher com o login de demonstração
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold">Usuário
          <input aria-label="Usuário de acesso" value={user} onChange={(e) => setUser(e.target.value)}
            autoComplete="username" placeholder={demo.user} className={field} />
        </label>
        <label className="mt-3 block text-sm font-semibold">Senha
          <input aria-label="Senha de acesso" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" placeholder="••••••" className={field} />
        </label>
        {error && <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">{error}</p>}
        <button type="submit" className="mt-4 w-full rounded-full bg-[var(--accent)] px-6 py-3.5 font-extrabold text-[var(--on-accent)]">
          Entrar {role === "admin" ? "no Admin" : "na Cozinha"}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
          Protótipo: esta senha só simula a separação de acessos para apresentação. Na versão Hostinger, o login
          é real, verificado no servidor, e cada loja cadastra o dono e a equipe dela.
        </p>
      </form>
    </div>
  );
}

/* ---------------- Cozinha e atendente (fila de pedidos) ---------------- */

function Kitchen({ settings, isOwner, onBack, onLogout }: {
  settings: Settings;
  isOwner: boolean;
  onBack: () => void;
  onLogout: () => void;
}) {
  const queryClient = useQueryClient();
  const [soundOn, setSoundOn] = useState(false);
  const [filter, setFilter] = useState<"ativos" | "todos" | OrderStatus>("ativos");
  const [confirmCancel, setConfirmCancel] = useState<number | null>(null);
  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.listOrders({}),
    enabled: isOwner,
    refetchInterval: 10000,
  });
  const { lastNewOrder, clearLastNewOrder } = useOrderAlertSounds(ordersQuery.data?.orders, soundOn);
  const updateStatus = useMutation({
    mutationFn: (args: { orderId: number; status: OrderStatus }) => api.updateOrderStatus(args),
    onSuccess: () => setConfirmCancel(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  const orders = ordersQuery.data?.orders ?? [];
  const active = orders.filter((o) => o.status !== "concluido" && o.status !== "cancelado");
  const visible = filter === "ativos" ? active
    : filter === "todos" ? orders
    : orders.filter((o) => o.status === filter);
  const elapsed = (t: number) => {
    const min = Math.max(0, Math.floor((Date.now() - t) / 60000));
    return min < 1 ? "agora mesmo" : `há ${min} min`;
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--accent)" />
      <header className="mt-4 rounded-3xl bg-[var(--accent)] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <DeliLogo variant="plain" className="h-16" />
            <p className="mt-2 font-mono text-xs font-bold uppercase tracking-wide text-white/85">Acesso operacional · /cozinha</p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">Cozinha e atendente</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/85">
              Fila de pedidos de {settings.name}: acompanhe cada pedido na timeline colorida e avance o status.
              Esta tela não mostra preços do cardápio, dashboard de vendas nem chave Pix — isso fica só no Admin do dono.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onBack} className="rounded-full border border-white/40 px-4 py-2.5 text-sm font-bold text-white">Ver cardápio</button>
            <button type="button" onClick={onLogout} className="rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-[var(--accent-deep)]">Sair</button>
          </div>
        </div>
        <div className="mt-4 rounded-2xl bg-white p-4 text-[var(--text)]">
          <SoundControls soundOn={soundOn} onToggle={setSoundOn} />
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
            Com o som ativado, um alerta toca quando um pedido novo chega nesta tela e um som diferente,
            de conclusão, quando o pedido é finalizado (verde).
          </p>
        </div>
      </header>

      {lastNewOrder && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 p-4"
          style={{ borderColor: STATUS_COLORS.recebido.solid, backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
          <p className="font-extrabold">
            Pedido novo nº {lastNewOrder.id} — {lastNewOrder.customerName} · {lastNewOrder.lines.reduce((a, l) => a + l.qty, 0)} itens ·{" "}
            {lastNewOrder.fulfillment === "entrega" ? "entrega" : "retirada"}
          </p>
          <button type="button" onClick={clearLastNewOrder}
            className="rounded-full px-4 py-2 text-sm font-extrabold text-white"
            style={{ backgroundColor: STATUS_COLORS.recebido.solid }}>
            Entendido
          </button>
        </div>
      )}

      <section aria-label="Fila de pedidos" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            Fila de pedidos <span className="text-base font-semibold text-[var(--dim)]">({active.length} em andamento)</span>
          </h2>
          <button type="button" onClick={() => ordersQuery.refetch()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold">
            <FlatIcon name="refresh" className="h-4 w-4" /> Atualizar
          </button>
        </div>
        <div className="mt-3"><StatusLegend /></div>
        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar fila por status">
          <button type="button" aria-pressed={filter === "ativos"} onClick={() => setFilter("ativos")}
            className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${filter === "ativos" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
            Em andamento · {active.length}
          </button>
          {[...STATUS_FLOW, "cancelado" as const].map((s) => {
            const c = STATUS_COLORS[s];
            const count = orders.filter((o) => o.status === s).length;
            return (
              <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)}
                className="flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold"
                style={filter === s
                  ? { backgroundColor: c.solid, borderColor: c.solid, color: "#ffffff" }
                  : { backgroundColor: c.soft, borderColor: c.solid, color: c.text }}>
                <FlatIcon name={STATUS_ICONS[s]} className="h-4 w-4" />
                {STATUS_LABELS[s]} · {count}
              </button>
            );
          })}
          <button type="button" aria-pressed={filter === "todos"} onClick={() => setFilter("todos")}
            className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${filter === "todos" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
            Todos · {orders.length}
          </button>
        </div>

        {!isOwner ? (
          <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 leading-relaxed text-[var(--dim)]">
            Você entrou com o login operacional de demonstração. A fila real de pedidos, com nome, telefone e
            endereço dos clientes, só é liberada para o dono do catálogo neste protótipo — na versão final da
            Hostinger, o login da equipe é verificado no servidor e abre esta mesma fila no link /cozinha.
          </p>
        ) : ordersQuery.isPending ? (
          <p className="py-10 text-center text-[var(--dim)]">Carregando a fila…</p>
        ) : ordersQuery.error ? (
          <p role="alert" className="mt-5 rounded-2xl bg-[var(--accent)]/10 p-4 text-sm font-semibold text-[var(--accent)]">
            Não foi possível carregar os pedidos. {ordersQuery.error.message}
          </p>
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-[var(--dim)]">
            {orders.length === 0
              ? "Nenhum pedido ainda. Faça um pedido de teste pelo cardápio: ele aparece aqui, em amarelo, com o alerta sonoro."
              : "Nenhum pedido neste filtro. A cozinha está em dia."}
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 lg:grid-cols-2">
            {visible.map((o) => {
              const c = STATUS_COLORS[o.status];
              const next = nextStatusOf(o);
              const isNew = lastNewOrder?.id === o.id;
              return (
                <li key={o.id} className="overflow-hidden rounded-3xl border-2 bg-[var(--bg)]"
                  style={{ borderColor: c.solid, boxShadow: isNew ? `0 0 0 4px ${c.soft}` : undefined }}>
                  <div className="h-2" style={{ backgroundColor: c.solid }} aria-hidden />
                  <div className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-[family-name:var(--font-display)] text-xl font-bold">
                        Pedido nº {o.id}
                        <span className="ml-2 text-sm font-semibold text-[var(--dim)]">
                          {new Date(o.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · {elapsed(o.createdAt)}
                        </span>
                      </p>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-3">
                      <OrderTimeline status={o.status} fulfillment={o.fulfillment} />
                    </div>
                    <p className="mt-3 text-sm">
                      <strong>{o.customerName}</strong> ·{" "}
                      <a href={`tel:${o.customerPhone.replace(/\D/g, "")}`} className="font-semibold text-[var(--accent)] underline">{o.customerPhone}</a>
                    </p>
                    <p className="text-sm font-semibold" style={{ color: c.solid }}>
                      {o.fulfillment === "entrega"
                        ? `Entrega: ${o.addressStreet}, ${o.addressNumber}${o.addressComplement ? ` — ${o.addressComplement}` : ""}, ${o.addressNeighborhood}${o.addressReference ? ` (${o.addressReference})` : ""}`
                        : "Retirada na loja (balcão)"}
                    </p>
                    <ul className="mt-3 space-y-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[15px]">
                      {o.lines.map((l, i) => (
                        <li key={i} className="font-semibold">{l.qty}x {l.name}</li>
                      ))}
                    </ul>
                    {o.notes && (
                      <p className="mt-2 rounded-2xl p-3 text-sm font-bold"
                        style={{ backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
                        Observação: {o.notes}
                      </p>
                    )}
                    <p className="mt-2.5 text-sm text-[var(--dim)]">
                      Pagamento: <strong className="text-[var(--text)]">{PAYMENT_LABELS[o.paymentMethod]}</strong>
                      {o.paymentMethod === "dinheiro" && o.changeForCents
                        ? ` · troco para ${brl(o.changeForCents)}`
                        : ""}
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      {next && (
                        <button type="button" disabled={updateStatus.isPending}
                          onClick={() => updateStatus.mutate({ orderId: o.id, status: next })}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                          style={{ backgroundColor: STATUS_COLORS[next].solid }}>
                          <FlatIcon name={STATUS_ICONS[next]} className="h-[18px] w-[18px]" />
                          Avançar: {STATUS_LABELS[next]}
                        </button>
                      )}
                      <a href={waLink(o.customerPhone, customerWhatsAppMessage(o, settings))}
                        target="_blank" rel="noreferrer"
                        aria-label={`Enviar confirmação do pedido ${o.id} no WhatsApp de ${o.customerName}`}
                        className="inline-flex items-center gap-2 rounded-full bg-[#128c4b] px-4 py-3 text-sm font-bold text-white">
                        <SocialIcon network="whatsapp" /> WhatsApp do cliente
                      </a>
                      {o.status !== "cancelado" && o.status !== "concluido" && (
                        confirmCancel === o.id ? (
                          <>
                            <button type="button" disabled={updateStatus.isPending}
                              onClick={() => updateStatus.mutate({ orderId: o.id, status: "cancelado" })}
                              className="rounded-full px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                              style={{ backgroundColor: STATUS_COLORS.cancelado.solid }}>
                              Confirmar cancelamento
                            </button>
                            <button type="button" onClick={() => setConfirmCancel(null)}
                              className="rounded-full border border-[var(--border)] px-4 py-3 text-sm font-bold">Voltar</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setConfirmCancel(o.id)}
                            aria-label={`Cancelar pedido ${o.id}`}
                            className="inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-3 text-sm font-extrabold"
                            style={{ borderColor: STATUS_COLORS.cancelado.solid, color: STATUS_COLORS.cancelado.solid }}>
                            <FlatIcon name="x" className="h-4 w-4" /> Cancelar
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {updateStatus.error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[var(--accent)]">{updateStatus.error.message}</p>
        )}
      </section>
    </div>
  );
}

/* ---------------- Admin do dono (área do lojista) ---------------- */

type Draft = {
  id: number | null; name: string; description: string; category: string;
  price: string; promoPrice: string; badge: string; imageKey: string; imageUrl: string;
  available: boolean; featured: boolean; sortOrder: number;
};
const emptyDraft = (sortOrder: number): Draft => ({
  id: null, name: "", description: "", category: "Pizzas promocionais", price: "", promoPrice: "",
  badge: "", imageKey: "", imageUrl: "", available: true, featured: false, sortOrder,
});
const toCents = (v: string) => Math.round(parseFloat(v.replace(/\./g, "").replace(",", ".")) * 100) || 0;
const fromCents = (c: number | null) => (c == null || c === 0 ? "" : (c / 100).toFixed(2).replace(".", ","));

function Admin({ settings, items, isOwner, onBack, onLogout }: { settings: Settings; items: Item[]; isOwner: boolean; onBack: () => void; onLogout: () => void }) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [form, setForm] = useState<Settings>(settings);
  const [deliveryFee, setDeliveryFee] = useState(fromCents(settings.deliveryFeeCents));
  const [adminSearch, setAdminSearch] = useState("");
  const [tab, setTab] = useState<"pedidos" | "cardapio" | "loja">("pedidos");

  const saveItem = useMutation({
    mutationFn: (d: Draft) => api.saveItem({
      id: d.id, name: d.name, description: d.description, category: d.category,
      priceCents: toCents(d.price), promoPriceCents: d.promoPrice.trim() ? toCents(d.promoPrice) : null,
      badge: d.badge, imageKey: d.imageKey, imageUrl: d.imageUrl,
      available: d.available, featured: d.featured, sortOrder: d.sortOrder,
    }),
    onSuccess: () => { setDraft(null); setNotice("Item salvo. O catálogo já está atualizado."); },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });
  const deleteItem = useMutation({
    mutationFn: (id: number) => api.deleteItem({ id }),
    onSuccess: () => { setConfirmDelete(null); setNotice("Item excluído do catálogo."); },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });
  const saveSettings = useMutation({
    mutationFn: () => api.saveSettings({ ...form, deliveryFeeCents: toCents(deliveryFee) }),
    onSuccess: () => setNotice("Textos da loja salvos."),
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadImage({ dataBase64, mimeType });
    },
    onSuccess: ({ url }) => { setDraft((d) => (d ? { ...d, imageUrl: url } : d)); setNotice("Foto enviada."); },
    onError: (e) => setNotice(e.message),
  });
  const uploadLogo = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      const { url } = await api.uploadImage({ dataBase64, mimeType });
      await api.saveLogo({ logoUrl: url });
      return url;
    },
    onSuccess: (url) => {
      setForm((f) => ({ ...f, logoUrl: url }));
      setNotice("Logo atualizada. Ela já aparece no topo do cardápio para os visitantes.");
    },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });
  const removeLogo = useMutation({
    mutationFn: () => api.saveLogo({ logoUrl: "" }),
    onSuccess: () => {
      setForm((f) => ({ ...f, logoUrl: "" }));
      setNotice("Logo removida. O topo do cardápio voltou a mostrar o avatar com as iniciais da loja.");
    },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });

  const visible = items.filter((i) => !adminSearch || norm(i.name).includes(norm(adminSearch)));
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-normal outline-none focus:border-[var(--accent)]";

  const tabs = ([["pedidos", "dashboard", "Pedidos e vendas"], ["cardapio", "utensils", "Cardápio"], ["loja", "store", "Loja e pagamentos"]] as const);
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-3xl bg-[var(--accent)] p-5 text-white lg:sticky lg:top-4">
          <DeliLogo variant="plain" className="h-16" />
          <p className="mt-3 font-mono text-xs font-bold uppercase tracking-wide text-white/85">Acesso do dono · /admin</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">Admin — dono da loja</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-white/85">
            Só o dono entra aqui: dashboard de vendas, preços e cardápio, configurações e chave Pix.
            A cozinha e o atendente usam o acesso operacional separado (/cozinha), só com a fila de pedidos.
          </p>
          <div className="mt-4 flex items-center gap-3">
            <StoreAvatar settings={settings} className="h-11 w-11 shrink-0 text-base" />
            <p className="min-w-0 truncate text-sm font-bold">{settings.name}</p>
          </div>
          <nav className="mt-5 flex flex-wrap gap-1.5 lg:flex-col lg:flex-nowrap" role="tablist" aria-label="Admin do dono">
            {tabs.map(([v, icon, label]) => (
              <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
                className={`inline-flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-bold ${tab === v ? "bg-white/20 text-white" : "text-white/85 hover:bg-white/10"}`}>
                <FlatIcon name={icon} className="h-[18px] w-[18px]" /> {label}
              </button>
            ))}
          </nav>
          <div className="mt-5 flex gap-2 lg:flex-col">
            <button type="button" onClick={onBack} className="flex-1 rounded-full border border-white/40 px-5 py-2.5 font-bold text-white">Ver catálogo</button>
            <button type="button" onClick={onLogout} className="flex-1 rounded-full bg-white px-5 py-2.5 font-extrabold text-[var(--accent-deep)]">Sair</button>
          </div>
        </aside>
        <div className="min-w-0">
      {!isOwner && <p role="alert" className="mb-4 rounded-2xl bg-[var(--accent)]/10 p-4 text-sm font-semibold text-[var(--accent)]">Você está vendo a demonstração; salvar alterações é exclusivo do dono do catálogo.</p>}
      {notice && <p role="status" className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm font-semibold">{notice}</p>}

      {tab === "pedidos" && <OrdersDashboard settings={settings} isOwner={isOwner} />}

      {tab === "cardapio" && (
      <section aria-label="Itens do cardápio" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Cardápio ({items.length} itens)</h2>
          <button type="button" onClick={() => setDraft(emptyDraft(items.length + 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">
            <FlatIcon name="plus" className="h-[18px] w-[18px]" /> Novo item
          </button>
        </div>
        <input aria-label="Buscar item para editar" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)}
          placeholder="Buscar item para editar…" className={`${field} mt-4`} />

        {draft && (
          <form className="mt-5 grid gap-3 rounded-2xl border-2 border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:grid-cols-2"
            onSubmit={(e) => { e.preventDefault(); if (!draft.name.trim()) { setNotice("Informe o nome do item."); return; } saveItem.mutate(draft); }}>
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold sm:col-span-2">{draft.id ? `Editar: ${draft.name}` : "Novo item"}</h3>
            <label className="text-sm font-semibold">Nome
              <input aria-label="Nome do item" {...FIELDS.saveItem.name} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} placeholder="Ex.: Pizza de frango com catupiry" /></label>
            <label className="text-sm font-semibold">Categoria
              <input aria-label="Categoria do item" {...FIELDS.saveItem.category} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={field} list="categorias" />
              <datalist id="categorias">{Array.from(new Set(items.map((i) => i.category))).map((c) => <option key={c} value={c} />)}</datalist></label>
            <label className="text-sm font-semibold sm:col-span-2">Descrição
              <textarea aria-label="Descrição do item" {...FIELDS.saveItem.description} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={2} className={field} placeholder="Ingredientes e detalhes…" /></label>
            <label className="text-sm font-semibold">Preço (R$) — vazio = “Consulte”
              <input aria-label="Preço do item" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} inputMode="decimal" className={field} placeholder="49,90" /></label>
            <label className="text-sm font-semibold">Preço promocional (R$)
              <input aria-label="Preço promocional do item" value={draft.promoPrice} onChange={(e) => setDraft({ ...draft, promoPrice: e.target.value })} inputMode="decimal" className={field} placeholder="44,90" /></label>
            <label className="text-sm font-semibold">Selo (ex.: Promoção, 8 fatias)
              <input aria-label="Selo do item" {...FIELDS.saveItem.badge} value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} className={field} /></label>
            <label className="text-sm font-semibold">Foto do catálogo
              <select aria-label="Foto do item" value={draft.imageKey} onChange={(e) => setDraft({ ...draft, imageKey: e.target.value })} className={field}>
                {Object.entries(IMAGE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
            <label className="text-sm font-semibold">Enviar foto própria
              <input aria-label="Enviar foto do item" type="file" accept="image/jpeg,image/png,image/webp" className={field}
                onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); }} /></label>
            <label className="text-sm font-semibold">…ou URL da foto
              <input aria-label="URL da foto do item" {...FIELDS.saveItem.imageUrl} value={draft.imageUrl} onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })} className={field} placeholder="https://…" /></label>
            <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={draft.available} onChange={(e) => setDraft({ ...draft, available: e.target.checked })} className="h-5 w-5 accent-[#c2184f]" />
                Disponível (desmarque = esgotado)</label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} className="h-5 w-5 accent-[#c2184f]" />
                Destaque</label>
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" disabled={saveItem.isPending} className="rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
                {saveItem.isPending ? "Salvando…" : "Salvar item"}</button>
              <button type="button" onClick={() => setDraft(null)} className="rounded-full border border-[var(--border)] px-6 py-3 font-semibold">Cancelar</button>
            </div>
          </form>
        )}

        <ul className="mt-4 divide-y divide-[var(--border)]">
          {visible.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{i.name} {!i.available && <span className="text-sm font-bold text-[var(--accent)]">(esgotado)</span>}</p>
                <p className="text-sm text-[var(--dim)]">{i.category} · {priceOf(i) > 0 ? brl(priceOf(i)) : "Consulte"}{i.promoPriceCents != null ? ` (promo, de ${brl(i.priceCents)})` : ""}</p>
              </div>
              {confirmDelete === i.id ? (
                <>
                  <span className="text-sm font-semibold">Excluir mesmo?</span>
                  <button type="button" onClick={() => deleteItem.mutate(i.id)} className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]">Sim, excluir</button>
                  <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold">Voltar</button>
                </>
              ) : (
                <>
                  <button type="button" aria-label={`Editar ${i.name}`}
                    onClick={() => setDraft({ id: i.id, name: i.name, description: i.description, category: i.category, price: fromCents(i.priceCents), promoPrice: fromCents(i.promoPriceCents), badge: i.badge, imageKey: i.imageKey, imageUrl: i.imageUrl, available: i.available, featured: i.featured, sortOrder: i.sortOrder })}
                    className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold">Editar</button>
                  <button type="button" aria-label={`Excluir ${i.name}`} onClick={() => setConfirmDelete(i.id)}
                    className="rounded-full px-3 py-2 text-sm font-bold text-[var(--accent)]">Excluir</button>
                </>
              )}
            </li>
          ))}
          {visible.length === 0 && <li className="py-6 text-center text-[var(--dim)]">Nenhum item com esse nome.</li>}
        </ul>
      </section>
      )}

      {tab === "loja" && (
      <section aria-label="Textos da loja" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Textos, contatos e pagamentos</h2>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); saveSettings.mutate(); }}>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Logo da loja</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Envie a logo ou foto de avatar da loja: ela aparece em destaque no topo do cardápio, ao lado do nome,
              e você pode trocar quando quiser. Sem logo enviada, o topo mostra um avatar com as iniciais da loja.
              Prefira uma imagem quadrada (JPG, PNG ou WEBP).
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <StoreAvatar settings={form} className="h-20 w-20 shrink-0 text-3xl" />
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-semibold">
                  {form.logoUrl ? "Trocar a logo" : "Enviar a logo"}
                  <input aria-label="Enviar logo da loja" type="file" accept="image/jpeg,image/png,image/webp" className={field}
                    disabled={uploadLogo.isPending}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const f = e.target.files?.[0];
                      if (f) uploadLogo.mutate(f);
                      e.target.value = "";
                    }} />
                </label>
                {uploadLogo.isPending && <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Enviando logo…</p>}
                {form.logoUrl && (
                  <button type="button" disabled={removeLogo.isPending} onClick={() => removeLogo.mutate()}
                    className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                    {removeLogo.isPending ? "Removendo…" : "Remover logo"}
                  </button>
                )}
              </div>
            </div>
          </div>
          <label className="text-sm font-semibold">Nome da loja
            <input aria-label="Nome da loja" {...FIELDS.saveSettings.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label>
          <label className="text-sm font-semibold">Slogan
            <input aria-label="Slogan da loja" {...FIELDS.saveSettings.tagline} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={field} /></label>
          <label className="text-sm font-semibold sm:col-span-2">Aviso de destaque (topo do catálogo)
            <input aria-label="Aviso de destaque" {...FIELDS.saveSettings.announcement} value={form.announcement} onChange={(e) => setForm({ ...form, announcement: e.target.value })} className={field} /></label>
          <label className="text-sm font-semibold">WhatsApp (com DDD)
            <input aria-label="WhatsApp da loja" {...FIELDS.saveSettings.whatsapp} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} inputMode="tel" className={field} placeholder="5511957805064" /></label>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Redes sociais</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Informe o @ ou o link completo de cada rede. Os ícones aparecem no topo e no rodapé do catálogo —
              só das redes preenchidas. O WhatsApp do campo acima também aparece como ícone.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold">Instagram
                <input aria-label="Instagram da loja" {...FIELDS.saveSettings.instagram} value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className={field} placeholder="@sualoja" /></label>
              <label className="text-sm font-semibold">Facebook
                <input aria-label="Facebook da loja" {...FIELDS.saveSettings.facebook} value={form.facebook} onChange={(e) => setForm({ ...form, facebook: e.target.value })} className={field} placeholder="facebook.com/sualoja" /></label>
              <label className="text-sm font-semibold">TikTok
                <input aria-label="TikTok da loja" {...FIELDS.saveSettings.tiktok} value={form.tiktok} onChange={(e) => setForm({ ...form, tiktok: e.target.value })} className={field} placeholder="@sualoja" /></label>
            </div>
          </div>
          <label className="text-sm font-semibold">Endereço
            <input aria-label="Endereço da loja" {...FIELDS.saveSettings.address} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={field} /></label>
          <label className="text-sm font-semibold">Horário de funcionamento
            <input aria-label="Horário da loja" {...FIELDS.saveSettings.hours} value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className={field} /></label>
          <label className="text-sm font-semibold sm:col-span-2">Sobre a casa
            <textarea aria-label="Sobre a casa" {...FIELDS.saveSettings.about} value={form.about} onChange={(e) => setForm({ ...form, about: e.target.value })} rows={3} className={field} /></label>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Pagamentos e entrega</h3>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Cadastre a chave Pix da loja: no checkout, o cliente paga com o código Pix copia e cola gerado com o valor
              exato do pedido. Cartão de crédito e débito são aceitos somente na maquininha, e dinheiro na entrega ou retirada.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Chave Pix da loja
                <input aria-label="Chave Pix da loja" {...FIELDS.saveSettings.pixKey} value={form.pixKey} onChange={(e) => setForm({ ...form, pixKey: e.target.value })} className={field} placeholder="CPF/CNPJ, e-mail, telefone ou chave aleatória" /></label>
              <label className="text-sm font-semibold">Nome do recebedor (Pix)
                <input aria-label="Nome do recebedor Pix" {...FIELDS.saveSettings.pixReceiver} value={form.pixReceiver} onChange={(e) => setForm({ ...form, pixReceiver: e.target.value })} className={field} placeholder="Ex.: Espaço Di Roma Pizzaria" /></label>
              <label className="text-sm font-semibold">Cidade do recebedor (Pix)
                <input aria-label="Cidade do recebedor Pix" {...FIELDS.saveSettings.pixCity} value={form.pixCity} onChange={(e) => setForm({ ...form, pixCity: e.target.value })} className={field} placeholder="Ribeirão Pires" /></label>
              <label className="text-sm font-semibold">Taxa de entrega (R$) — vazio = grátis
                <input aria-label="Taxa de entrega" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} inputMode="decimal" className={field} placeholder="Ex.: 7,00" /></label>
            </div>
          </div>
          <div className="rounded-2xl border border-[#1fa855] bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Notificações no WhatsApp</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              A cada pedido, o sistema monta duas mensagens: a confirmação
              “Pedido realizado com sucesso” para o cliente e o aviso de novo pedido para a loja,
              com itens, total, pagamento, endereço e dados do cliente. O cliente nunca manda mensagem
              para a loja: o pedido cai no painel e é a loja que confirma. Neste protótipo o envio é com
              um toque — em cada pedido do painel você envia a confirmação para o WhatsApp do cliente,
              já preenchida. Na versão final, com a API
              oficial do WhatsApp Business, as duas mensagens são enviadas 100% automaticamente, sem toque.
            </p>
            <label className="mt-3 block text-sm font-semibold">WhatsApp de notificações da loja (recebe o aviso de novo pedido)
              <input aria-label="WhatsApp de notificações da loja" {...FIELDS.saveSettings.notificationWhatsapp}
                value={form.notificationWhatsapp}
                onChange={(e) => setForm({ ...form, notificationWhatsapp: e.target.value })}
                inputMode="tel" className={field} placeholder="Ex.: 5511957805064 (com DDD)" /></label>
            <p className="mt-2 text-xs text-[var(--dim)]">
              Se ficar vazio, o aviso vai para o WhatsApp principal da loja ({form.whatsapp || "ainda não cadastrado"}).
            </p>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saveSettings.isPending} className="rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)]">
              {saveSettings.isPending ? "Salvando…" : "Salvar alterações"}</button>
          </div>
        </form>
      </section>
      )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Dashboard de pedidos ---------------- */

function OrdersDashboard({ settings, isOwner }: { settings: Settings; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "todos">("todos");
  const [soundOn, setSoundOn] = useState(false);
  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.listOrders({}),
    enabled: isOwner,
    refetchInterval: 10000,
  });
  const { lastNewOrder, clearLastNewOrder } = useOrderAlertSounds(ordersQuery.data?.orders, soundOn);
  const updateStatus = useMutation({
    mutationFn: (args: { orderId: number; status: OrderStatus }) => api.updateOrderStatus(args),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  if (!isOwner) {
    return (
      <section aria-label="Dashboard de pedidos" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Dashboard de pedidos</h2>
        <p className="mt-2 leading-relaxed text-[var(--dim)]">
          Aqui o dono da pizzaria acompanha tudo que foi vendido pelo catálogo: total do dia e do mês, ticket médio,
          sabores mais pedidos e cada pedido com cliente, endereço, forma de pagamento e status
          (aceito, em preparação, finalizado, saiu para entrega, entregue) — com botão para enviar a confirmação
          “Pedido realizado com sucesso” direto no WhatsApp do cliente. O acesso é exclusivo do dono do catálogo.
        </p>
      </section>
    );
  }
  if (ordersQuery.isPending) {
    return <p className="py-10 text-center text-[var(--dim)]">Carregando pedidos…</p>;
  }
  if (ordersQuery.error) {
    return (
      <p role="alert" className="rounded-2xl bg-[var(--accent)]/10 p-4 text-sm font-semibold text-[var(--accent)]">
        Não foi possível carregar os pedidos. {ordersQuery.error.message}
      </p>
    );
  }

  const orders = ordersQuery.data.orders;
  const valid = orders.filter((o) => o.status !== "cancelado");
  const now = new Date();
  const sameDay = (t: number) => {
    const d = new Date(t);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };
  const sameMonth = (t: number) => {
    const d = new Date(t);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  };
  const todayOrders = valid.filter((o) => sameDay(o.createdAt));
  const monthOrders = valid.filter((o) => sameMonth(o.createdAt));
  const soldToday = todayOrders.reduce((a, o) => a + o.totalCents, 0);
  const soldMonth = monthOrders.reduce((a, o) => a + o.totalCents, 0);
  const ticketMedio = monthOrders.length ? Math.round(soldMonth / monthOrders.length) : 0;
  const openOrders = orders.filter((o) => o.status !== "concluido" && o.status !== "cancelado").length;

  const topItems = Array.from(
    monthOrders.reduce((map, o) => {
      for (const l of o.lines) map.set(l.name, (map.get(l.name) ?? 0) + l.qty);
      return map;
    }, new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = topItems[0]?.[1] ?? 1;

  const chartData = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    const cents = valid
      .filter((o) => {
        const d = new Date(o.createdAt);
        return d.getFullYear() === day.getFullYear() && d.getMonth() === day.getMonth() && d.getDate() === day.getDate();
      })
      .reduce((a, o) => a + o.totalCents, 0);
    return {
      dia: day.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" }).replace(".", ""),
      valor: cents / 100,
    };
  });

  const visible = statusFilter === "todos" ? orders : orders.filter((o) => o.status === statusFilter);
  const kpis: [IconName, string, string][] = [
    ["wallet", "Vendido hoje", brl(soldToday)],
    ["receiptCheck", "Pedidos hoje", String(todayOrders.length)],
    ["chart", "Vendido no mês", brl(soldMonth)],
    ["ticket", "Ticket médio (mês)", monthOrders.length ? brl(ticketMedio) : "—"],
    ["clipboard", "Pedidos em aberto", String(openOrders)],
  ];

  const storeWhatsApp = settings.notificationWhatsapp || settings.whatsapp;
  return (
    <div>
      <section aria-label="Sons dos pedidos" className="mb-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Sons dos pedidos</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Um alerta toca quando um pedido novo chega e um som diferente, de conclusão, quando o pedido é
          finalizado. A tela da cozinha (/cozinha) tem os mesmos sons para a equipe.
        </p>
        <div className="mt-3"><SoundControls soundOn={soundOn} onToggle={setSoundOn} /></div>
        {lastNewOrder && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3.5"
            style={{ borderColor: STATUS_COLORS.recebido.solid, backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
            <p className="font-extrabold">Pedido novo nº {lastNewOrder.id} — {lastNewOrder.customerName}</p>
            <button type="button" onClick={clearLastNewOrder} className="rounded-full px-4 py-2 text-sm font-extrabold text-white"
              style={{ backgroundColor: STATUS_COLORS.recebido.solid }}>Entendido</button>
          </div>
        )}
      </section>
      <section aria-label="Notificações no WhatsApp" className="mb-4 rounded-3xl border border-[#1fa855] bg-[var(--surface)] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Notificações no WhatsApp</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          {storeWhatsApp
            ? <>O aviso de novo pedido vai para o WhatsApp <strong className="text-[var(--text)]">{storeWhatsApp}</strong>
              {settings.notificationWhatsapp ? " (número de notificações cadastrado)" : " (WhatsApp principal da loja)"}.
              Em cada pedido abaixo, o botão verde envia a confirmação “Pedido realizado com sucesso” para o
              WhatsApp do cliente, com itens, total, pagamento, endereço e status já preenchidos.</>
            : <>Cadastre o WhatsApp de notificações na aba “Loja e pagamentos” para receber o aviso de cada novo pedido.</>}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          Neste protótipo o envio é com um toque, sem API conectada. Na versão final, com a API oficial do
          WhatsApp Business, a confirmação para o cliente e o aviso para a loja são enviados 100%
          automaticamente assim que o pedido é feito — sem toque nenhum.
        </p>
      </section>
      <section aria-label="Resumo de vendas" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map(([icon, label, value]) => (
          <div key={label} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FlatIcon name={icon} className="h-5 w-5" />
            </span>
            <p className="mt-2.5 text-[13px] font-semibold text-[var(--dim)]">{label}</p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-tight">{value}</p>
          </div>
        ))}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <section aria-label="Vendas dos últimos 7 dias" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Vendas dos últimos 7 dias</h2>
          <div className="mt-3 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#f3e2ea" vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 12, fill: "#6f6a72" }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, "auto"]} tick={{ fontSize: 12, fill: "#6f6a72" }} width={56} axisLine={false} tickLine={false}
                  tickFormatter={(v: number) => `R$ ${v.toFixed(0)}`} />
                <Tooltip formatter={(v) => [brl(Math.round(Number(v) * 100)), "Vendido"]} />
                <Area type="monotone" dataKey="valor" stroke="#c2184f" strokeWidth={2.5} fill="#f6c9da" fillOpacity={0.65} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-label="Itens mais pedidos no mês" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Mais pedidos no mês</h2>
          {topItems.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">Nenhum pedido neste mês ainda. Quando os clientes comprarem pelo catálogo, os sabores campeões aparecem aqui.</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {topItems.map(([name, qty], i) => (
                <li key={name}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold">{i + 1}. {name}</span>
                    <span className="text-[var(--dim)]">{qty} {qty === 1 ? "unidade" : "unidades"}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--border)]" aria-hidden>
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.round((qty / topMax) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section aria-label="Pedidos recebidos" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Pedidos ({orders.length})</h2>
          <button type="button" onClick={() => ordersQuery.refetch()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold">
            <FlatIcon name="refresh" className="h-4 w-4" /> Atualizar
          </button>
        </div>
        <div className="mt-3"><StatusLegend /></div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar pedidos por status">
          {(["todos", ...STATUS_FLOW, "cancelado"] as const).map((s) => {
            const count = s === "todos" ? orders.length : orders.filter((o) => o.status === s).length;
            if (s === "todos") {
              return (
                <button key={s} type="button" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${statusFilter === s ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                  Todos · {count}
                </button>
              );
            }
            const c = STATUS_COLORS[s];
            return (
              <button key={s} type="button" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)}
                className="flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-bold"
                style={statusFilter === s
                  ? { backgroundColor: c.solid, borderColor: c.solid, color: "#ffffff" }
                  : { backgroundColor: c.soft, borderColor: c.solid, color: c.text }}>
                <FlatIcon name={STATUS_ICONS[s]} className="h-4 w-4" />
                {STATUS_LABELS[s]} · {count}
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <p className="py-10 text-center text-[var(--dim)]">
            {orders.length === 0
              ? "Nenhum pedido ainda. Faça um pedido de teste pelo catálogo e ele aparece aqui na hora."
              : "Nenhum pedido com esse status."}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {visible.map((o) => {
              const next = nextStatusOf(o);
              const c = STATUS_COLORS[o.status];
              return (
                <li key={o.id} className="overflow-hidden rounded-2xl border-2 bg-[var(--bg)]" style={{ borderColor: c.solid }}>
                  <div className="h-2" style={{ backgroundColor: c.solid }} aria-hidden />
                  <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-[family-name:var(--font-display)] text-lg font-bold">
                      Pedido nº {o.id}
                      <span className="ml-2 text-sm font-semibold text-[var(--dim)]">
                        {new Date(o.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </p>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-3">
                    <OrderTimeline status={o.status} fulfillment={o.fulfillment} />
                  </div>
                  <p className="mt-2 text-sm">
                    <strong>{o.customerName}</strong> ·{" "}
                    <a href={`tel:${o.customerPhone.replace(/\D/g, "")}`} className="font-semibold text-[var(--accent)] underline">{o.customerPhone}</a>
                  </p>
                  <p className="text-sm text-[var(--dim)]">
                    {o.fulfillment === "entrega"
                      ? `Entrega: ${o.addressStreet}, ${o.addressNumber}${o.addressComplement ? ` — ${o.addressComplement}` : ""}, ${o.addressNeighborhood}${o.addressReference ? ` (${o.addressReference})` : ""}`
                      : "Retirada na loja"}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-sm">
                    {o.lines.map((l, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>{l.qty}x {l.name}</span>
                        <span className="font-semibold">{l.unitPriceCents > 0 ? brl(l.unitPriceCents * l.qty) : "Consulte"}</span>
                      </li>
                    ))}
                  </ul>
                  {o.notes && <p className="mt-2 text-sm italic text-[var(--dim)]">“{o.notes}”</p>}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-sm">
                    <p>
                      <strong>{PAYMENT_LABELS[o.paymentMethod]}</strong>
                      {o.paymentMethod === "dinheiro" && o.changeForCents
                        ? ` · troco para ${brl(o.changeForCents)}`
                        : ""}
                      {o.deliveryFeeCents > 0 ? ` · taxa ${brl(o.deliveryFeeCents)}` : ""}
                    </p>
                    <p className="text-base font-extrabold">Total{o.hasUnpriced ? " parcial" : ""}: {brl(o.totalCents)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {next && (
                      <button type="button" disabled={updateStatus.isPending}
                        onClick={() => updateStatus.mutate({ orderId: o.id, status: next })}
                        className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60"
                        style={{ backgroundColor: STATUS_COLORS[next].solid }}>
                        <FlatIcon name={STATUS_ICONS[next]} className="h-4 w-4" />
                        Avançar: {STATUS_LABELS[next]}
                      </button>
                    )}
                    <a href={waLink(o.customerPhone, customerWhatsAppMessage(o, settings))}
                      target="_blank" rel="noreferrer"
                      aria-label={`Enviar confirmação do pedido ${o.id} no WhatsApp de ${o.customerName}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[#128c4b] px-4 py-2 text-sm font-bold text-white">
                      <SocialIcon network="whatsapp" /> Enviar confirmação no WhatsApp do cliente
                    </a>
                    <label className="text-sm font-semibold">Status
                      <select aria-label={`Status do pedido ${o.id}`} value={o.status}
                        onChange={(e) => updateStatus.mutate({ orderId: o.id, status: e.target.value as OrderStatus })}
                        className="ml-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold">
                        {[...STATUS_FLOW, "cancelado" as const].map((s) => (
                          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {updateStatus.error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[var(--accent)]">{updateStatus.error.message}</p>
        )}
      </section>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim, fileToBase64 } from "@hatch/space-sdk/client";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
/* Fotos de TODOS os 33 itens regeneradas em 30/12/2026 num padrão fotográfico
   único, a pedido do dono: fundo branco limpo, vista de cima, item inteiro e
   centralizado ocupando a mesma proporção do quadro (640×640), mesma luz e
   mesmo estilo — inclusive promoções, rodízio, calzones e bebidas. */
import promoDiaImg from "./assets/promo-dia.jpg";
import promoCalzoneImg from "./assets/promo-2-pizzas-calzone.jpg";
import promoCocaImg from "./assets/promo-2-pizzas-coca.jpg";
import rodizioImg from "./assets/rodizio.jpg";
/* Banner do rodízio presencial (gerado em 31/12/2026 a pedido do dono):
   várias pizzas sendo servidas na mesa. O lojista pode trocar a imagem
   no Admin; sem imagem própria, vale esta. */
import bannerRodizioImg from "./assets/banner-rodizio.webp";
import calabresaImg from "./assets/calabresa.jpg";
import margueritaImg from "./assets/marguerita.jpg";
import portuguesaImg from "./assets/portuguesa.jpg";
import brigadeiroImg from "./assets/brigadeiro.jpg";
import calzoneImg from "./assets/calzone.jpg";
import salaoImg from "./assets/salao.jpg";
import alhoEOleoImg from "./assets/pizza-alho-e-oleo.jpg";
import napolitanaImg from "./assets/pizza-napolitana.jpg";
import paulistaImg from "./assets/pizza-paulista.jpg";
import baconImg from "./assets/pizza-bacon.jpg";
import balacatuImg from "./assets/pizza-balacatu.jpg";
import toscanaImg from "./assets/pizza-toscana.jpg";
import baianaImg from "./assets/pizza-baiana.jpg";
import calabresaSemCebolaImg from "./assets/pizza-calabresa-sem-cebola.jpg";
import batataFritaImg from "./assets/pizza-batata-frita.jpg";
import bauruImg from "./assets/pizza-bauru.jpg";
import berinjelaImg from "./assets/pizza-berinjela.jpg";
import brasileiraImg from "./assets/pizza-brasileira.jpg";
import brocolisImg from "./assets/pizza-brocolis.jpg";
import catupiryImg from "./assets/pizza-catupiry.jpg";
import escarolaImg from "./assets/pizza-escarola.jpg";
import milhoVerdeImg from "./assets/pizza-milho-verde.jpg";
import mussarelaImg from "./assets/pizza-mussarela.jpg";
import abobrinhaImg from "./assets/pizza-abobrinha.jpg";
import beijinhoImg from "./assets/pizza-beijinho.jpg";
import calzoneFrangoImg from "./assets/calzone-frango.jpg";
import calzoneMussarelaImg from "./assets/calzone-mussarela.jpg";
import cocaColaImg from "./assets/bebida-coca-cola-1l.jpg";
import guaranaImg from "./assets/bebida-guarana-1l.jpg";
import aguaMineralImg from "./assets/bebida-agua-mineral.jpg";
/* Logo oficial do Meu Deli (PNG transparente entregue ao Raffael em 30/12/2026).
   Usar sempre estes arquivos — nunca redesenhar a logo com fonte.
   Grafia: "Meu Deli" com maiúsculas em toda comunicação/texto visível;
   minúsculas só dentro da própria logo PNG. */
import logoMeuDeliBranca from "./assets/logo-meu-deli-branca-transparente.png";
import logoMeuDeliFramboesa from "./assets/logo-meu-deli-framboesa-transparente.png";
import logoDeliBranca from "./assets/logo-deli-branca-transparente.png";
import logoDeliFramboesa from "./assets/logo-deli-framboesa-transparente.png";
/* Logo oficial do Espaço Di Roma enviada por Raffael em 31/12/2026, recortada
   em círculo com fundo transparente. É o avatar padrão da loja: usar este
   arquivo exatamente como está, sem redesenhar nem alterar cores/textos. */
import logoEspacoDiRoma from "./assets/logo-espaco-di-roma-avatar.png";

type Catalog = ApiResponse<typeof api, "getCatalog">;
type Item = Catalog["items"][number];
type Settings = NonNullable<Catalog["settings"]>;
type Order = ApiResponse<typeof api, "listOrders">["orders"][number];
type PlacedOrder = ApiResponse<typeof api, "placeOrder">;
type PaymentMethod = Order["paymentMethod"];
type OrderStatus = Order["status"];

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  credito_maquininha: "Cartão de crédito na entrega (maquininha)",
  debito_maquininha: "Cartão de débito na entrega (maquininha)",
  dinheiro: "Dinheiro",
};
/* Nomes de status ÚNICOS em todo o sistema (cardápio, confirmação, Admin,
   Cozinha e prévia do WhatsApp usam exatamente estas palavras). */
const STATUS_LABELS: Record<OrderStatus, string> = {
  recebido: "Aceito",
  em_preparo: "Em preparação",
  pronto: "Pronto",
  saiu_entrega: "Saiu para entrega",
  concluido: "Entregue",
  cancelado: "Cancelado",
};
const STATUS_SHORT: Record<OrderStatus, string> = {
  recebido: "Aceito",
  em_preparo: "Preparação",
  pronto: "Pronto",
  saiu_entrega: "Saiu",
  concluido: "Entregue",
  cancelado: "Cancelado",
};
/** Rótulo do status já pensando em entrega x retirada (retirada nunca
    "sai para entrega" nem termina em "Entregue"). */
function statusLabel(status: OrderStatus, fulfillment?: "entrega" | "retirada"): string {
  if (status === "pronto") return fulfillment === "retirada" ? "Pronto para retirada" : "Pronto para entrega";
  if (status === "concluido" && fulfillment === "retirada") return "Retirado";
  return STATUS_LABELS[status];
}
function statusShort(status: OrderStatus, fulfillment?: "entrega" | "retirada"): string {
  if (status === "pronto") return fulfillment === "retirada" ? "Pronto p/ retirada" : "Pronto";
  if (status === "concluido" && fulfillment === "retirada") return "Retirado";
  return STATUS_SHORT[status];
}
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
  | "chart" | "ticket" | "clipboard" | "user" | "logOut" | "pencil" | "trash" | "megaphone" | "sparkles";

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
  user: (<><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>),
  logOut: (<><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" /><path d="M16 17l5-5-5-5M21 12H9" /></>),
  pencil: (<><path d="M16.5 4.5l3 3L8 19l-4 1 1-4L16.5 4.5z" /><path d="M14.5 6.5l3 3" /></>),
  trash: (<><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" /></>),
  megaphone: (<><path d="M3 10.5v3h3l11 5v-13l-11 5H3z" /><path d="M7 14.2V19a1.6 1.6 0 0 0 3.2 0v-3.4" /></>),
  sparkles: (<><path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7L11 3.5z" /><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" /></>),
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

function StatusBadge({ status, fulfillment }: { status: OrderStatus; fulfillment?: "entrega" | "retirada" }) {
  const c = STATUS_COLORS[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full py-1 pl-2 pr-3 text-xs font-extrabold"
      style={{ backgroundColor: c.soft, color: c.text }}>
      <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full text-white"
        style={{ backgroundColor: c.solid }}>
        <FlatIcon name={STATUS_ICONS[status]} className="h-3 w-3" />
      </span>
      {statusLabel(status, fulfillment)}
    </span>
  );
}

/** Selo discreto do Modo demonstração: pedido fictício nunca se mistura
    com pedido real sem identificação (Admin, Relatórios e Cozinha). */
function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1 align-middle text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-deep)]">
      <FlatIcon name="sparkles" className="h-3.5 w-3.5" /> Demonstração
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
    <ol className="flex items-start" aria-label={`Status do pedido: ${statusLabel(status, fulfillment)}`}>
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
              {statusShort(s, fulfillment)}
            </span>
          </li>
        );
      })}
    </ol>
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
        aria-label={soundOn ? "Som dos pedidos ligado. Toque para desligar" : "Som dos pedidos desligado. Toque para ligar"}
        onClick={() => { if (!soundOn) ensureAudio(); onToggle(!soundOn); }}
        className={`inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-base font-extrabold sm:w-auto sm:px-7 ${soundOn ? "bg-[var(--green)] text-white" : "border-[3px] border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"}`}>
        <FlatIcon name="volume" className="h-6 w-6" />
        {soundOn ? "Som dos pedidos: LIGADO" : "Som dos pedidos: DESLIGADO — toque para ligar"}
      </button>
      <button type="button" onClick={() => { ensureAudio(); playNewOrderSound(); }}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">
        <FlatIcon name="bell" className="h-[18px] w-[18px]" /> Testar pedido novo
      </button>
      <button type="button" onClick={() => { ensureAudio(); playFinishedSound(); }}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">
        <FlatIcon name="check" className="h-[18px] w-[18px]" /> Testar finalizado
      </button>
      {!soundOn && (
        <span className="w-full text-xs font-semibold text-[var(--dim)]">
          O navegador só libera o áudio depois de um toque — ligue uma vez e deixe esta tela aberta.
        </span>
      )}
    </div>
  );
}

const IMAGES: Record<string, string> = {
  "promo-dia": promoDiaImg, "promo-2-pizzas-calzone": promoCalzoneImg,
  "promo-2-pizzas-coca": promoCocaImg, rodizio: rodizioImg,
  calabresa: calabresaImg, marguerita: margueritaImg,
  portuguesa: portuguesaImg, brigadeiro: brigadeiroImg, calzone: calzoneImg, salao: salaoImg,
  "alho-e-oleo": alhoEOleoImg, napolitana: napolitanaImg, paulista: paulistaImg,
  bacon: baconImg, balacatu: balacatuImg, toscana: toscanaImg, baiana: baianaImg,
  "calabresa-sem-cebola": calabresaSemCebolaImg, "batata-frita": batataFritaImg,
  bauru: bauruImg, berinjela: berinjelaImg, brasileira: brasileiraImg,
  brocolis: brocolisImg, catupiry: catupiryImg, escarola: escarolaImg,
  "milho-verde": milhoVerdeImg, mussarela: mussarelaImg, abobrinha: abobrinhaImg,
  beijinho: beijinhoImg, "calzone-frango": calzoneFrangoImg,
  "calzone-mussarela": calzoneMussarelaImg, "coca-cola-1l": cocaColaImg,
  "guarana-1l": guaranaImg, "agua-mineral": aguaMineralImg,
};
const IMAGE_LABELS: Record<string, string> = {
  "": "Sem foto", "promo-dia": "Promoção do dia",
  "promo-2-pizzas-calzone": "2 pizzas + calzone grátis",
  "promo-2-pizzas-coca": "2 pizzas + Coca-Cola 1L grátis",
  rodizio: "Rodízio completo",
  calabresa: "Pizza calabresa", marguerita: "Pizza marguerita",
  portuguesa: "Pizza portuguesa", brigadeiro: "Pizza de brigadeiro",
  calzone: "Calzone de calabresa", salao: "Rodízio (foto antiga)",
  "alho-e-oleo": "Pizza alho e óleo", napolitana: "Pizza napolitana",
  paulista: "Pizza paulista", bacon: "Pizza de bacon", balacatu: "Pizza balacatu",
  toscana: "Pizza toscana", baiana: "Pizza baiana",
  "calabresa-sem-cebola": "Pizza calabresa sem cebola",
  "batata-frita": "Pizza de batata frita", bauru: "Pizza bauru",
  berinjela: "Pizza de berinjela", brasileira: "Pizza brasileira",
  brocolis: "Pizza de brócolis", catupiry: "Pizza de catupiry",
  escarola: "Pizza de escarola", "milho-verde": "Pizza de milho verde",
  mussarela: "Pizza mussarela", abobrinha: "Pizza de abobrinha",
  beijinho: "Pizza de beijinho", "calzone-frango": "Calzone de frango",
  "calzone-mussarela": "Calzone de mussarela", "coca-cola-1l": "Coca-Cola 1L",
  "guarana-1l": "Guaraná 1L", "agua-mineral": "Água mineral",
};

/** Foto do item: URL própria do lojista, foto do catálogo ou, para itens
 *  antigos sem foto cadastrada, a foto padrão do sabor pelo nome. */
const NAME_IMAGE_KEYS: Record<string, string> = {
  "promocao do dia — 1 pizza": "promo-dia",
  "2 pizzas + calzone gratis": "promo-2-pizzas-calzone",
  "2 pizzas + coca-cola 1l gratis": "promo-2-pizzas-coca",
  "rodizio completo": "rodizio",
  "alho e oleo": "alho-e-oleo", napolitana: "napolitana", paulista: "paulista",
  bacon: "bacon", balacatu: "balacatu", toscana: "toscana", baiana: "baiana",
  "calabresa 2": "calabresa-sem-cebola", "calabresa sem cebola": "calabresa-sem-cebola",
  "batata frita": "batata-frita", bauru: "bauru", berinjela: "berinjela",
  brasileira: "brasileira", brocolis: "brocolis", catupiry: "catupiry",
  escarola: "escarola", "milho verde": "milho-verde", mussarela: "mussarela",
  abobrinha: "abobrinha", beijinho: "beijinho", brigadeiro: "brigadeiro",
  calabresa: "calabresa", marguerita: "marguerita", portuguesa: "portuguesa",
  "calzone de calabresa": "calzone", "calzone de frango": "calzone-frango",
  "calzone de mussarela": "calzone-mussarela", "coca-cola 1l": "coca-cola-1l",
  "guarana 1l": "guarana-1l", "agua mineral": "agua-mineral",
};
function itemImage(item: Item): string | undefined {
  return item.imageUrl || IMAGES[item.imageKey] || IMAGES[NAME_IMAGE_KEYS[norm(item.name)] ?? ""];
}
/** Nome exibido ao cliente ("Calabresa 2" virou "Calabresa sem cebola"). */
const displayName = (name: string) => (norm(name) === "calabresa 2" ? "Calabresa sem cebola" : name);
/** Descrição sem o "Pizza de 8 fatias" repetido (vai no subtítulo da seção). */
const displayDescription = (d: string) =>
  d.replace(/\s*Pizza (doce )?de 8 fatias\.?/g, "").trim();

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const priceOf = (i: Item) => i.promoPriceCents ?? i.priceCents;
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Máscara de telefone brasileiro: (11) 99999-9999. */
function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/* ---- Taxa de entrega calculada pelo CEP ----
   Mesma conta do servidor (que é quem vale no pedido): distância ESTIMADA a
   partir dos CEPs, taxa base + valor por km, frete grátis acima de um valor
   e distância máxima de entrega. Na versão final entra a consulta real. */
const cepDigits = (raw: string) => raw.replace(/\D/g, "").slice(0, 8);
/** Máscara de CEP: 00000-000. */
function formatCep(raw: string): string {
  const d = cepDigits(raw);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}
const kmText = (km: number) => `${km.toFixed(1).replace(".", ",")} km`;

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

type DeliveryQuote =
  | { kind: "incomplete"; feeCents: number; distanceKm: null; note: string }
  | { kind: "ok"; feeCents: number; distanceKm: number; note: string }
  | { kind: "free"; feeCents: 0; distanceKm: number; note: string }
  | { kind: "out_of_area"; feeCents: number; distanceKm: number; note: string };

/** Prévia da taxa no checkout, recalculada a cada tecla do CEP/subtotal. */
function quoteDelivery(settings: Settings, customerCep: string, subtotalCents: number): DeliveryQuote {
  const km = estimateKmByCep(settings.storeCep, customerCep);
  if (km === null) {
    return {
      kind: "incomplete",
      feeCents: settings.deliveryFeeCents,
      distanceKm: null,
      note: `Informe seu CEP para calcular a taxa: taxa base de ${brl(settings.deliveryFeeCents)} + ${brl(settings.deliveryPerKmCents)} por km (distância estimada pelo CEP).`,
    };
  }
  const feeCents = Math.round((settings.deliveryFeeCents + settings.deliveryPerKmCents * km) / 10) * 10;
  if (settings.deliveryMaxKm > 0 && km > settings.deliveryMaxKm) {
    return {
      kind: "out_of_area",
      feeCents,
      distanceKm: km,
      note: `Fora da área de entrega: distância estimada de ${kmText(km)} pelo CEP (a loja entrega até ${kmText(settings.deliveryMaxKm)}). Você pode retirar na loja.`,
    };
  }
  if (settings.freeDeliveryAboveCents > 0 && subtotalCents >= settings.freeDeliveryAboveCents) {
    return {
      kind: "free",
      feeCents: 0,
      distanceKm: km,
      note: `Frete grátis em pedidos a partir de ${brl(settings.freeDeliveryAboveCents)} · distância estimada de ${kmText(km)} pelo CEP.`,
    };
  }
  return {
    kind: "ok",
    feeCents,
    distanceKm: km,
    note: `Taxa base ${brl(settings.deliveryFeeCents)} + ${brl(settings.deliveryPerKmCents)}/km × ${kmText(km)} (distância estimada pelo CEP).`,
  };
}

/* ---- Conta do cliente final (login com Google) ----
   Protótipo: o perfil fica salvo NESTE APARELHO (localStorage) — nome,
   e-mail, telefone, endereços e histórico de pedidos. O login Google de
   verdade (OAuth) entra na versão final na Hostinger; aqui nunca pedimos
   senha. Pedir como visitante continua funcionando sem conta. */
type SavedAddress = {
  id: string;
  label: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  reference: string;
};
type SavedOrder = {
  orderId: number;
  trackingToken: string;
  createdAt: number;
  totalCents: number;
  fulfillment: "entrega" | "retirada";
  lines: { itemId: number; name: string; qty: number; unitPriceCents: number }[];
  /** Forma de pagamento e endereço usados — "Repetir pedido" lembra os dois. */
  paymentMethod?: PaymentMethod;
  address?: SavedAddress | null;
  hasUnpriced?: boolean;
};
type CustomerAccount = {
  name: string;
  email: string;
  phone: string;
  addresses: SavedAddress[];
  orders: SavedOrder[];
  loggedIn: boolean;
  /** Como entrou nesta demonstração: Google (1 toque) ou formulário manual. */
  provider?: "google" | "manual";
  lastPaymentMethod?: PaymentMethod;
  defaultAddressId?: string;
};
const ACCOUNT_KEY = "meu-deli-conta-cliente";
function loadAccount(): CustomerAccount | null {
  try {
    const raw = window.localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomerAccount;
    if (!parsed || typeof parsed.email !== "string") return null;
    if (!parsed.email && !parsed.name && parsed.provider !== "google") return null;
    return {
      name: parsed.name ?? "",
      email: parsed.email,
      phone: parsed.phone ?? "",
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      loggedIn: parsed.loggedIn === true,
      provider: parsed.provider === "google" ? "google" : "manual",
      lastPaymentMethod: parsed.lastPaymentMethod,
      defaultAddressId: parsed.defaultAddressId,
    };
  } catch {
    return null;
  }
}
function persistAccount(account: CustomerAccount | null) {
  try {
    if (account) window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    else window.localStorage.removeItem(ACCOUNT_KEY);
  } catch { /* sem persistência neste aparelho */ }
}
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* Pedidos feitos como visitante ficam guardados neste aparelho com o
   telefone usado. Ao criar/entrar na conta com o mesmo telefone, eles são
   vinculados ao histórico — o cliente não perde o que já pediu. */
const GUEST_ORDERS_KEY = "meu-deli-pedidos-visitante";
type GuestOrder = SavedOrder & { phone: string };
function loadGuestOrders(): GuestOrder[] {
  try {
    const raw = window.localStorage.getItem(GUEST_ORDERS_KEY);
    const parsed = raw ? (JSON.parse(raw) as GuestOrder[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function persistGuestOrders(orders: GuestOrder[]) {
  try { window.localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(orders.slice(0, 30))); }
  catch { /* sem persistência neste aparelho */ }
}
const phoneDigits = (raw: string) => raw.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
/** Junta ao histórico os pedidos de visitante feitos com o mesmo telefone. */
function linkGuestOrders(account: CustomerAccount): CustomerAccount {
  const digits = phoneDigits(account.phone);
  if (digits.length < 10) return account;
  const mine = loadGuestOrders().filter((o) => phoneDigits(o.phone) === digits);
  if (mine.length === 0) return account;
  const known = new Set(account.orders.map((o) => o.orderId));
  const merged = [...mine.filter((o) => !known.has(o.orderId)), ...account.orders]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 30);
  const last = merged[0];
  return {
    ...account,
    orders: merged,
    lastPaymentMethod: account.lastPaymentMethod ?? last?.paymentMethod,
  };
}

/* Autopreenchimento de rua/bairro pelo CEP (ViaCEP). Se a consulta falhar
   (offline, CEP inexistente), nada quebra: a pessoa preenche na mão.
   Só sobrescreve campo vazio ou que o próprio autopreenchimento escreveu —
   nunca apaga o que a pessoa digitou. */
function useCepAutofill(
  cep: string,
  street: string,
  neighborhood: string,
  apply: (street: string, neighborhood: string) => void,
) {
  const [status, setStatus] = useState<"" | "buscando" | "ok" | "falhou">("");
  const autoRef = useRef({ street: "", neighborhood: "" });
  const applyRef = useRef(apply);
  applyRef.current = apply;
  const currentRef = useRef({ street, neighborhood });
  currentRef.current = { street, neighborhood };
  useEffect(() => {
    const digits = cepDigits(cep);
    if (digits.length !== 8) { setStatus(""); return; }
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus("buscando");
      fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("cep"))))
        .then((data: { logradouro?: string; bairro?: string; erro?: boolean }) => {
          if (data.erro || (!data.logradouro && !data.bairro)) { setStatus("falhou"); return; }
          const cur = currentRef.current;
          const nextStreet = data.logradouro
            && (!cur.street.trim() || cur.street === autoRef.current.street)
            ? data.logradouro : cur.street;
          const nextNeighborhood = data.bairro
            && (!cur.neighborhood.trim() || cur.neighborhood === autoRef.current.neighborhood)
            ? data.bairro : cur.neighborhood;
          autoRef.current = { street: nextStreet, neighborhood: nextNeighborhood };
          applyRef.current(nextStreet, nextNeighborhood);
          setStatus("ok");
        })
        .catch(() => { if (!ctrl.signal.aborted) setStatus("falhou"); });
    }, 450);
    return () => { window.clearTimeout(timer); ctrl.abort(); };
  }, [cep]);
  return status;
}

/** Aviso forte de total parcial (item com preço a confirmar somando R$ 0). */
function PartialTotalWarning({ compact = false }: { compact?: boolean }) {
  return (
    <p role="alert" className={`flex items-start gap-2.5 rounded-2xl bg-[#fef3c7] font-semibold leading-relaxed text-[#92400e] ${compact ? "p-3 text-[13px]" : "p-4 text-sm"}`}>
      <FlatIcon name="ticket" className="mt-0.5 h-5 w-5 shrink-0" />
      <span>
        <strong>Total parcial — a loja confirma o valor final.</strong>{" "}
        Há item com preço a confirmar neste pedido e ele ainda não está somado.
        Nada é cobrado sem a loja fechar o valor com você antes do preparo.
      </span>
    </p>
  );
}

/** "G" colorido do Google, desenhado em SVG (sem imagem externa). */
function GoogleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`shrink-0 ${className}`} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  );
}

/**
 * "Aberto agora / Fecha às…" calculado do texto de horários da loja, no
 * formato cadastrado ("Seg a qui e dom, 18h às 23h · Sex, 18h às 23h30 ·
 * Sáb, 18h à 0h"). Se o texto não seguir esse padrão, retorna null e o
 * selo simplesmente não aparece — nunca inventa horário.
 */
type OpenStatus = { open: boolean; label: string };
function openStatus(hours: string, now = new Date()): OpenStatus | null {
  const dayIndex: Record<string, number> = { dom: 0, seg: 1, ter: 2, qua: 3, qui: 4, sex: 5, sab: 6 };
  const ranges = new Map<number, [number, number]>();
  for (const segment of hours.split("·")) {
    const m = segment.trim().match(/^(.+?),\s*(\d{1,2})h(\d{2})?\s*(?:às|à|a|-)\s*(\d{1,2})h(\d{2})?$/i);
    if (!m) continue;
    const [, daysPart = "", oh = "0", om = "0", ch = "0", cm = "0"] = m;
    const openMin = Number(oh) * 60 + Number(om || 0);
    let closeMin = Number(ch) * 60 + Number(cm || 0);
    if (closeMin <= openMin) closeMin += 24 * 60; // fecha depois da meia-noite (ex.: 0h)
    const days = new Set<number>();
    for (const part of norm(daysPart).split(/\s+e\s+|,/)) {
      const range = part.trim().match(/^(dom|seg|ter|qua|qui|sex|sab)\s+a\s+(dom|seg|ter|qua|qui|sex|sab)$/);
      const single = part.trim().match(/^(dom|seg|ter|qua|qui|sex|sab)$/);
      if (range) {
        let d = dayIndex[range[1] ?? ""] ?? 0;
        const end = dayIndex[range[2] ?? ""] ?? 0;
        for (let guard = 0; guard < 7; guard++) {
          days.add(d);
          if (d === end) break;
          d = (d + 1) % 7;
        }
      } else if (single) {
        days.add(dayIndex[single[1] ?? ""] ?? 0);
      }
    }
    for (const d of days) ranges.set(d, [openMin, closeMin]);
  }
  if (ranges.size === 0) return null;
  const fmt = (min: number) => {
    const h = Math.floor(min / 60) % 24;
    const mm = min % 60;
    return mm ? `${h}h${String(mm).padStart(2, "0")}` : `${h}h`;
  };
  const today = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  // Janela de hoje e a de ontem que atravessa a meia-noite.
  const todayRange = ranges.get(today);
  const yesterdayRange = ranges.get((today + 6) % 7);
  if (yesterdayRange && yesterdayRange[1] > 24 * 60 && minutes < yesterdayRange[1] - 24 * 60) {
    return { open: true, label: `Aberto agora · fecha às ${fmt(yesterdayRange[1])}` };
  }
  if (todayRange && minutes >= todayRange[0] && minutes < todayRange[1]) {
    return { open: true, label: `Aberto agora · fecha às ${fmt(todayRange[1])}` };
  }
  if (todayRange && minutes < todayRange[0]) {
    return { open: false, label: `Fechado agora · abre hoje às ${fmt(todayRange[0])}` };
  }
  for (let ahead = 1; ahead <= 7; ahead++) {
    const r = ranges.get((today + ahead) % 7);
    if (r) {
      const when = ahead === 1 ? "amanhã" : ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][(today + ahead) % 7];
      return { open: false, label: `Fechado agora · abre ${when} às ${fmt(r[0])}` };
    }
  }
  return null;
}

function OpenBadge({ settings, variant = "dark" }: { settings: Settings; variant?: "dark" | "light" }) {
  const status = openStatus(settings.hours);
  if (!status) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-extrabold ${
      variant === "dark" ? "bg-white text-[var(--accent-deep)]" : status.open ? "bg-[#dcfce7] text-[#14532d]" : "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
    }`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${status.open ? "bg-[#16a34a]" : "bg-[var(--accent)]"}`} />
      {status.label}
    </span>
  );
}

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
  addressCep?: string;
  deliveryDistanceKm?: number | null;
  deliveryFeeNote?: string;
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
    ? `${o.addressStreet}, ${o.addressNumber}${o.addressComplement ? ` — ${o.addressComplement}` : ""}, ${o.addressNeighborhood}${o.addressCep ? ` · CEP ${o.addressCep}` : ""}${o.addressReference ? ` (${o.addressReference})` : ""}`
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
      ? `Taxa de entrega: ${o.deliveryFeeCents > 0 ? brl(o.deliveryFeeCents) : "grátis"}${o.deliveryDistanceKm != null ? ` (distância estimada de ${kmText(o.deliveryDistanceKm)} pelo CEP)` : ""}`
      : "Retirada na loja: sem taxa",
    `*Total${o.hasUnpriced ? " parcial — a loja confirma o valor final" : ""}: ${brl(o.totalCents)}*`,
    o.hasUnpriced ? "_Itens com preço a confirmar ainda não estão somados: a loja confirma o valor final antes do preparo._" : "",
  ].filter(Boolean).join("\n");

const customerStatusText = (o: OrderLike) => {
  switch (o.status) {
    case "em_preparo": return "Em preparação — sua pizza já está sendo feita.";
    case "pronto": return o.fulfillment === "entrega"
      ? "Pronto para entrega — sua pizza saiu do forno e já vai sair."
      : "Pronto para retirada — pode vir buscar na loja.";
    case "saiu_entrega": return "Saiu para entrega — já está a caminho do seu endereço.";
    case "concluido": return o.fulfillment === "retirada"
      ? "Retirado. Bom apetite!"
      : "Entregue. Bom apetite!";
    case "cancelado": return "Cancelado pela loja. Qualquer dúvida, fale com a gente por aqui.";
    default: return o.fulfillment === "entrega"
      ? "Aceito — seu pedido já entrou na fila da cozinha. Avisamos por aqui quando sair para entrega."
      : "Aceito — seu pedido já entrou na fila da cozinha. Avisamos por aqui quando estiver pronto para retirada.";
  }
};

/** Confirmação que o cliente recebe no WhatsApp. */
function customerWhatsAppMessage(o: OrderLike, settings: Settings) {
  const firstName = o.customerName.trim().split(/\s+/)[0] ?? o.customerName;
  return [
    "*Pedido realizado com sucesso!*",
    "",
    `Olá, ${firstName}! Seu pedido *nº ${o.id}* na *${settings.name}* foi aceito.`,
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
    <img src={src} alt="Meu Deli" draggable={false}
      className={`w-auto shrink-0 select-none object-contain ${className}`} />
  );
}

function StoreAvatar({ settings, className = "h-20 w-20 text-3xl" }: { settings: Settings; className?: string }) {
  /* Sem logo enviada pelo lojista, o avatar padrão é a logo oficial do
     Espaço Di Roma (arquivo enviado por Raffael, sem redesenho). Enviar uma
     logo no Admin substitui; remover a enviada volta para a oficial. */
  return (
    <img src={settings.logoUrl || logoEspacoDiRoma} alt={`Logo de ${settings.name}`}
      className={`shrink-0 rounded-full bg-white object-cover ring-2 ring-[#f3c9d8] ${className}`} />
  );
}

const socialHref = (value: string, base: string) => {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?[\w-]+\.(com|com\.br)\//i.test(v)) return `https://${v}`;
  return `${base}${v.replace(/^@/, "")}`;
};

function SocialIcon({ network }: { network: "instagram" | "facebook" | "tiktok" | "whatsapp" | "site" }) {
  const common = "h-5 w-5";
  if (network === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={common} aria-hidden>
        <rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
      </svg>
    );
  }
  if (network === "site") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={common} aria-hidden>
        <circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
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
  const all: { network: "instagram" | "facebook" | "tiktok" | "whatsapp" | "site"; label: string; href: string }[] = [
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

/* Acesso da loja por endereço direto (hash): abrir com #admin ou #cozinha
   vai à tela de acesso já com aquele perfil selecionado — ou direto ao
   painel, se já estiver logado nele. Trocar o hash na barra também navega,
   e a navegação pelos botões atualiza o hash (link compartilhável). */
type AccessRole = "admin" | "cozinha";
type AppView = "loja" | "acesso" | AccessRole;

function savedStoreRole(): AccessRole | null {
  try {
    const saved = window.localStorage.getItem("diroma-access-role");
    return saved === "admin" || saved === "cozinha" ? saved : null;
  } catch { return null; }
}

/** Tela correspondente ao hash atual; null = hash desconhecido, não mexe. */
function viewForHash(auth: AccessRole | null): { view: AppView; role: AccessRole } | null {
  const hash = window.location.hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (hash === "admin" || hash === "cozinha") {
    return { view: auth === hash ? hash : "acesso", role: hash };
  }
  if (hash === "acesso") return { view: "acesso", role: auth ?? "admin" };
  if (hash === "" || hash === "cardapio") return { view: "loja", role: auth ?? "admin" };
  return null;
}

export function App() {
  const queryClient = useQueryClient();
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.getCatalog({}) });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });
  const seed = useMutation({ mutationFn: () => api.seedCatalog({}), onSettled: invalidate });

  const [authRole, setAuthRole] = useState<AccessRole | null>(() => savedStoreRole());
  // Espelho síncrono do login: o ouvinte de hash precisa do valor já atualizado
  // quando o próprio login muda o hash (senão ele voltaria à tela de acesso).
  const authRef = useRef<AccessRole | null>(authRole);
  const [view, setView] = useState<AppView>(() => viewForHash(savedStoreRole())?.view ?? "loja");
  const [accessRole, setAccessRole] = useState<AccessRole>(() => viewForHash(savedStoreRole())?.role ?? "admin");

  const setHash = (hash: string) => {
    if (window.location.hash === hash) return;
    if (hash) window.location.hash = hash;
    else window.history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
  };
  const goLoja = () => { setView("loja"); setHash(""); };
  const openAccess = (role?: AccessRole) => {
    const target = role ?? authRef.current ?? accessRole;
    setAccessRole(target);
    // Já logado naquela área: entra direto. Senão, abre o acesso já na porta pedida.
    setView(authRef.current === target ? target : "acesso");
    setHash(`#${target}`);
  };
  const enter = (role: AccessRole) => {
    authRef.current = role;
    setAuthRole(role);
    try { window.localStorage.setItem("diroma-access-role", role); } catch { /* sem persistência */ }
    setAccessRole(role);
    setView(role);
    setHash(`#${role}`);
  };
  const logout = () => {
    const role = authRef.current ?? accessRole;
    authRef.current = null;
    setAuthRole(null);
    try { window.localStorage.removeItem("diroma-access-role"); } catch { /* sem persistência */ }
    setAccessRole(role);
    setView("acesso");
    setHash(`#${role}`);
  };
  // Endereço direto: #admin / #cozinha / #acesso, ao abrir e ao trocar o hash.
  useEffect(() => {
    const applyHash = () => {
      const next = viewForHash(authRef.current);
      if (!next) return;
      setAccessRole(next.role);
      setView(next.view);
    };
    window.addEventListener("hashchange", applyHash);
    window.addEventListener("popstate", applyHash);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      window.removeEventListener("popstate", applyHash);
    };
  }, []);
  // Trocar de tela sempre volta ao topo (o botão do rodapé abria o acesso fora da vista).
  useEffect(() => { window.scrollTo({ top: 0 }); }, [view]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  /* Conta do cliente final: perfil salvo neste aparelho (protótipo). */
  const [account, setAccount] = useState<CustomerAccount | null>(() => loadAccount());
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  /* Preferências vindas de "Repetir pedido": pagamento, entrega/retirada e
     endereço do pedido repetido já entram no checkout. */
  const [repeatPrefs, setRepeatPrefs] = useState<{
    paymentMethod?: PaymentMethod;
    fulfillment?: "entrega" | "retirada";
    address?: SavedAddress | null;
  } | null>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const scrollToItems = () => {
    window.setTimeout(() => {
      itemsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };
  const saveAccount = (next: CustomerAccount | null) => {
    setAccount(next);
    persistAccount(next);
  };
  const loggedAccount = account && account.loggedIn ? account : null;
  /** Repetir pedido da conta: recoloca os itens disponíveis no carrinho. */
  const repeatOrder = (saved: SavedOrder): string => {
    setRepeatPrefs({
      paymentMethod: saved.paymentMethod,
      fulfillment: saved.fulfillment,
      address: saved.address ?? null,
    });
    const missing: string[] = [];
    setCart((c) => {
      const next = { ...c };
      for (const line of saved.lines) {
        const item = items.find((i) => i.id === line.itemId);
        if (!item || !item.available) missing.push(line.name);
        else next[item.id] = (next[item.id] ?? 0) + line.qty;
      }
      return next;
    });
    return missing.length
      ? `Adicionamos o que está disponível. Fora do cardápio hoje: ${missing.join(", ")}.`
      : "";
  };

  const data = catalog.data;
  const settings = data?.settings ?? null;
  const items = useMemo(() => data?.items ?? [], [data]);
  const categories = useMemo(() => ["Todas", ...Array.from(new Set(items.map((i) => i.category)))], [items]);

  const filtered = items.filter((i) => {
    if (category !== "Todas" && i.category !== category) return false;
    if (search && !norm(`${displayName(i.name)} ${i.description} ${i.category}`).includes(norm(search))) return false;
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
          <Hero settings={settings} account={loggedAccount}
            onLogin={() => setLoginOpen(true)} onOpenAccount={() => setAccountOpen(true)}
            onOpenAccess={() => openAccess()} />
          <main className="mx-auto w-full max-w-7xl px-4 pb-40 sm:px-6">
            {/* Barra única fixa logo abaixo do nome da loja: busca + filtros
                sempre à mão ao rolar, antes dos cartões informativos. */}
            <section aria-label="Buscar e filtrar cardápio"
              className="sticky top-0 z-30 -mx-4 border-b border-[var(--border)] bg-white/95 px-4 py-3 shadow-[0_10px_24px_-18px_rgba(35,33,38,0.45)] backdrop-blur sm:-mx-6 sm:px-6">
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]">
                  <FlatIcon name="search" className="h-5 w-5" />
                </span>
                <input aria-label="Buscar sabor" value={search}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v && !search) scrollToItems();
                    setSearch(v);
                  }}
                  placeholder="Buscar no cardápio…"
                  style={{ paddingLeft: "3rem" }}
                  className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-12 pr-11 text-base text-[var(--text)] outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25" />
                {search && (
                  <button type="button" aria-label="Limpar busca" onClick={() => setSearch("")}
                    className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[var(--dim)]">
                    <FlatIcon name="x" className="h-5 w-5" />
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Categorias">
                {categories.map((c) => (
                  <button key={c} type="button" aria-pressed={category === c}
                    onClick={() => { setCategory(c); scrollToItems(); }}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-bold ${category === c ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
                    {c}
                  </button>
                ))}
              </div>
            </section>
            <BannerCarousel settings={settings} items={items}
              onAddItem={(item) => setQty(item.id, (cart[item.id] ?? 0) + 1)}
              onSeeCategory={(cat) => { setCategory(cat); scrollToItems(); }} />
            <InfoStrip settings={settings} />

            <div ref={itemsRef} className="scroll-mt-36">
            {grouped.length === 0 && (
              <div className="py-14 text-center">
                <svg viewBox="0 0 120 120" className="mx-auto h-28 w-28" role="img" aria-label="Ilustração de uma pizza com lupa">
                  <circle cx="52" cy="52" r="40" fill="#fdeef3" stroke="#c2184f" strokeWidth="4" />
                  <circle cx="38" cy="40" r="7" fill="#c2184f" opacity="0.55" />
                  <circle cx="64" cy="36" r="6" fill="#c2184f" opacity="0.4" />
                  <circle cx="52" cy="62" r="7" fill="#c2184f" opacity="0.55" />
                  <circle cx="70" cy="64" r="5" fill="#128c4b" opacity="0.6" />
                  <circle cx="84" cy="84" r="17" fill="#ffffff" stroke="#232126" strokeWidth="5" />
                  <path d="M96 96 L110 110" stroke="#232126" strokeWidth="7" strokeLinecap="round" />
                </svg>
                <p className="mt-4 font-[family-name:var(--font-display)] text-xl font-extrabold">
                  {search ? `Nada encontrado para “${search}”` : "Nenhum item nesta categoria"}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[var(--dim)]">
                  Confira a escrita ou experimente um dos sabores mais pedidos da casa:
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {["Calabresa", "Marguerita", "Portuguesa", "Brigadeiro"].map((s) => (
                    <button key={s} type="button" onClick={() => { setSearch(s); setCategory("Todas"); scrollToItems(); }}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                      {s}
                    </button>
                  ))}
                </div>
                <button type="button"
                  onClick={() => { setSearch(""); setCategory("Todas"); }}
                  className="mt-5 rounded-full bg-[var(--accent)] px-6 py-3 font-extrabold text-white">
                  Ver cardápio completo
                </button>
              </div>
            )}

            {grouped.map(([cat, list]) => (
              <section key={cat} aria-label={cat} className="mt-7">
                <Reveal>
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="font-[family-name:var(--font-display)] text-[22px] font-extrabold tracking-tight">{cat}</h2>
                    <span className="text-sm font-semibold text-[var(--dim)]">{list.length} {list.length === 1 ? "item" : "itens"}</span>
                  </div>
                  {cat === "Pizzas promocionais" && (
                    <p className="mt-1 text-sm text-[var(--dim)]">Pizza de 8 fatias · todos os sabores por {brl(4990)}.</p>
                  )}
                  {cat === "Pizzas doces" && (
                    <p className="mt-1 text-sm text-[var(--dim)]">Pizza doce de 8 fatias.</p>
                  )}
                  {(cat === "Calzones" || cat === "Bebidas") && (
                    <p className="mt-1 text-sm text-[var(--dim)]">Preço a confirmar pela loja antes do preparo.</p>
                  )}
                </Reveal>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((item) => (
                    <Reveal key={item.id}>
                      <ItemCard item={item} qty={cart[item.id] ?? 0} onQty={(q) => setQty(item.id, q)} />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}

            </div>
            <Reveal className="mt-12">
              <section aria-label="Sobre a casa" className="rounded-3xl bg-[var(--accent-soft)] p-6 sm:p-8">
                <DeliLogo variant="accent" className="h-16" />
                <h2 className="mt-3 font-[family-name:var(--font-display)] text-[26px] font-extrabold tracking-tight">Rodízio de segunda a segunda</h2>
                <p className="mt-2 max-w-2xl leading-relaxed text-[var(--dim)]">{settings.about}</p>
                <ul className="mt-4 space-y-1.5 text-sm text-[var(--dim)]">
                  <li>Rodízio completo{settings.bannerPriceCents > 0 && <>: <strong className="text-[var(--accent)]">{brl(settings.bannerPriceCents)}</strong></>} com refrigerante e água — <strong className="text-[var(--text)]">somente presencial, no local</strong></li>
                  <li>Crianças até 8 anos não pagam · 9 a 11 anos pagam meia</li>
                  <li>À la carte a partir de {brl(4900)}</li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <a href={rodizioReserveLink(settings)} target="_blank" rel="noreferrer"
                    aria-label="Reservar o rodízio presencial pelo WhatsApp da loja"
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#128c4b] px-6 py-3 font-extrabold text-white">
                    <SocialIcon network="whatsapp" /> Reservar rodízio no WhatsApp
                  </a>
                  <a href="#cardapio"
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-extrabold text-white">
                    <FlatIcon name="bag" className="h-[18px] w-[18px]" /> Pedir pelo catálogo
                  </a>
                </div>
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
                Demonstração de catálogo digital com sabores e valores públicos da casa (2026) — não é o canal
                oficial de pedidos; preços e promoções podem mudar.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--text)]">
                  <FlatIcon name="shield" className="h-4 w-4 text-[var(--accent)]" /> Acesso da loja:
                </span>
                <button type="button" onClick={() => openAccess("admin")}
                  aria-label="Acesso da loja — Admin"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--accent)] px-4 py-2 text-sm font-extrabold text-[var(--accent)]">
                  Admin
                </button>
                <button type="button" onClick={() => openAccess("cozinha")}
                  aria-label="Acesso da loja — Cozinha"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--accent)] px-4 py-2 text-sm font-extrabold text-[var(--accent)]">
                  Cozinha
                </button>
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <DeliLogo className="h-12" />
                <p className="text-xs font-semibold">Copyright 2027 © Agência Polari</p>
              </div>
            </footer>
          </main>

          {cartCount > 0 && !cartOpen && (() => {
            const hasUnpriced = cartEntries.some((e) => priceOf(e.item) === 0);
            const freeAbove = settings.freeDeliveryAboveCents;
            const missing = freeAbove > 0 ? freeAbove - cartTotal : 0;
            return (
            <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-safe">
              <button type="button" onClick={() => setCartOpen(true)}
                aria-label={`Ver pedido, ${cartCount} ${cartCount === 1 ? "item" : "itens"}, ${hasUnpriced ? "total parcial" : "total"} ${brl(cartTotal)}`}
                className="mx-auto mb-3 flex w-full max-w-xl items-center gap-3 rounded-2xl bg-[var(--accent)] px-5 py-3.5 text-left font-extrabold text-[var(--on-accent)]">
                <FlatIcon name="bag" className="h-6 w-6 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block whitespace-nowrap text-[15px] leading-tight">
                    Ver pedido · {cartCount} {cartCount === 1 ? "item" : "itens"}
                  </span>
                  <span className="block text-[12.5px] font-bold leading-tight text-white/85">
                    {hasUnpriced
                      ? "Total parcial — loja confirma o valor"
                      : freeAbove > 0 && missing > 0
                        ? `Faltam ${brl(missing)} p/ frete grátis`
                        : freeAbove > 0
                          ? "Frete grátis na entrega"
                          : "Taxa calculada pelo CEP"}
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-base leading-tight">
                  {cartTotal > 0 ? brl(cartTotal) : "A confirmar"}
                  {hasUnpriced && cartTotal > 0 && <span className="block text-right text-[11px] font-bold text-white/85">parcial</span>}
                </span>
                <FlatIcon name="arrowRight" className="h-5 w-5 shrink-0" />
              </button>
            </div>
            );
          })()}
          {cartOpen && (
            <CheckoutSheet settings={settings} entries={cartEntries} subtotal={cartTotal}
              account={loggedAccount} onSaveAccount={saveAccount}
              repeatPrefs={repeatPrefs}
              onRequestLogin={() => setLoginOpen(true)}
              onQty={setQty} onClose={() => { setCartOpen(false); setRepeatPrefs(null); }}
              onPlaced={() => setCart({})}
              onOpenKitchen={() => { setCartOpen(false); openAccess("cozinha"); }} />
          )}
          {loginOpen && (
            <CustomerLoginModal settings={settings} existing={account}
              onClose={() => setLoginOpen(false)}
              onLogin={(acc) => { saveAccount(acc); setLoginOpen(false); }} />
          )}
          {accountOpen && loggedAccount && (
            <CustomerAccountSheet settings={settings} account={loggedAccount}
              onSave={saveAccount}
              onLogout={() => { saveAccount({ ...loggedAccount, loggedIn: false }); setAccountOpen(false); }}
              onRepeat={(saved) => {
                const note = repeatOrder(saved);
                if (!note) { setAccountOpen(false); setCartOpen(true); }
                return note;
              }}
              onClose={() => setAccountOpen(false)} />
          )}
        </>
      ) : view === "acesso" ? (
        <AccessScreen key={accessRole} settings={settings} initialRole={accessRole} onBack={goLoja}
          onPickRole={(role) => openAccess(role)} onEnter={enter} />
      ) : view === "cozinha" ? (
        <Kitchen settings={settings} isOwner={data?.isOwner ?? false}
          onBack={goLoja} onLogout={logout} />
      ) : (
        <Admin settings={settings} items={items} isOwner={data?.isOwner ?? false}
          onBack={goLoja} onLogout={logout} />
      )}
    </div>
  );
}

function Hero({ settings, account, onLogin, onOpenAccount, onOpenAccess }: {
  settings: Settings;
  account: CustomerAccount | null;
  onLogin: () => void;
  onOpenAccount: () => void;
  onOpenAccess: () => void;
}) {
  const firstName = account ? (account.name.trim().split(/\s+/)[0] ?? "") : "";
  return (
    <header className="bg-[var(--accent)] text-white">
      <div className="mx-auto w-full max-w-7xl px-4 pb-5 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DeliLogo variant="plain" className="h-10 sm:h-11" />
          <div className="flex flex-wrap items-center gap-2">
            <SocialLinks settings={settings} variant="dark" />
            {/* Acesso da loja (Admin/Cozinha) visível no topo, discreto ao lado
                do Entrar do cliente — também no rodapé e por #admin/#cozinha. */}
            <button type="button" onClick={onOpenAccess}
              aria-label="Acesso da loja (Admin e Cozinha)"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/50 px-3.5 py-2 text-sm font-bold text-white">
              <FlatIcon name="shield" className="h-4 w-4" /> Acesso da loja
            </button>
            {account ? (
              <button type="button" onClick={onOpenAccount}
                aria-label={`Minha conta${firstName ? `, olá ${firstName}` : ""}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 font-extrabold text-[var(--accent-deep)]">
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-sm font-black text-white">
                  {(firstName || account.email).charAt(0).toUpperCase()}
                </span>
                {firstName ? `Olá, ${firstName}` : "Minha conta"}
              </button>
            ) : (
              <button type="button" onClick={onLogin}
                className="inline-flex min-h-11 items-center rounded-full bg-white px-5 py-2 font-extrabold text-[#232126]">
                Entrar
              </button>
            )}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <StoreAvatar settings={settings} className="h-[72px] w-[72px] shrink-0 text-[26px] sm:h-20 sm:w-20 sm:text-3xl" />
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {settings.name}
            </h1>
            <p className="mt-0.5 font-semibold text-white/85">{settings.tagline}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5"><FlatIcon name="star" className="h-4 w-4" /> 4,3 · Ribeirão Pires · Centro</span>
              <OpenBadge settings={settings} />
            </p>
          </div>
        </div>
        <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-white/90">{settings.announcement}</p>
      </div>
      <span id="cardapio" />
    </header>
  );
}

function InfoStrip({ settings }: { settings: Settings }) {
  const cards: [IconName, string, string][] = [
    ["mapPin", "Endereço", settings.address],
    ["clock", "Horário", settings.hours],
    ["bag", "Pedidos", `Direto pelo catálogo: escolha, informe o endereço e pague no Pix, na maquininha ou em dinheiro · Taxa de entrega calculada pelo seu CEP (base ${brl(settings.deliveryFeeCents)} + ${brl(settings.deliveryPerKmCents)}/km${settings.freeDeliveryAboveCents > 0 ? ` · frete grátis a partir de ${brl(settings.freeDeliveryAboveCents)}` : ""})${settings.deliveryConfigIsExample ? " — valores de exemplo desta demonstração, a loja ajusta no Admin" : ""}`],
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
          {label === "Horário" && (
            <span className="mt-2 block"><OpenBadge settings={settings} variant="light" /></span>
          )}
        </div>
      ))}
    </section>
  );
}

/** Link de reserva do rodízio: WhatsApp DA LOJA (campo próprio do banner
    ou, vazio, o WhatsApp principal), com mensagem de reserva preenchida. */
function rodizioReserveLink(settings: Settings): string {
  const phone = settings.bannerWhatsapp || settings.whatsapp;
  const price = settings.bannerPriceCents > 0 ? ` (${brl(settings.bannerPriceCents)} completo, com refrigerante e água)` : "";
  const message =
    `Olá, ${settings.name}! Quero reservar o rodízio presencial${price}.\n` +
    "Nome: \nQuantas pessoas: \nDia e horário: \n" +
    "Pode confirmar a reserva para mim? Obrigado!";
  return waLink(phone, message);
}

/** Item da promoção do dia para o banner: o marcado com o selo/nome
    "Promoção do dia"; sem ele, o primeiro item disponível de Promoções. */
function promoBannerItem(items: Item[]): Item | undefined {
  const available = items.filter((i) => i.available);
  return (
    available.find((i) => norm(i.badge).includes("promocao do dia") || norm(i.name).includes("promocao do dia")) ??
    available.find((i) => norm(i.category) === "promocoes")
  );
}

/** Link do patrocinador: WhatsApp (número com DDD ou link), Instagram
    (@ ou link) ou site (endereço completo; sem protocolo, assume https). */
function sponsorHref(settings: Settings): string {
  const link = settings.sponsorLink.trim();
  if (!link) return "";
  if (settings.sponsorLinkKind === "instagram") {
    return socialHref(link, "https://www.instagram.com/");
  }
  if (settings.sponsorLinkKind === "site") {
    return /^https?:\/\//i.test(link) ? link : `https://${link}`;
  }
  if (/^https?:\/\//i.test(link)) return link;
  const digits = link.replace(/\D/g, "");
  if (digits.length < 10) return "";
  return waLink(digits, `Olá, ${settings.sponsorName}! Vi seu anúncio no catálogo da ${settings.name} e quero saber mais.`);
}

const bannerCardClass =
  "flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] shadow-[0_18px_36px_-20px_rgba(194,24,79,0.55)]";
const bannerImgClass = "h-44 w-full object-cover sm:h-60";
const bannerBadgeClass =
  "absolute left-3.5 top-3.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-[13px] font-extrabold uppercase tracking-wide text-white";

/** Banner do rodízio: informativo e clicável para reservar no WhatsApp da
    loja. NÃO é item do cardápio — não entra no carrinho nem no pedido
    online; o rodízio é vendido só presencialmente, no local. */
function RodizioSlide({ settings }: { settings: Settings }) {
  return (
    <a href={rodizioReserveLink(settings)} target="_blank" rel="noreferrer"
      aria-label={`${settings.bannerTitle || "Rodízio presencial"}${settings.bannerPriceCents > 0 ? `, ${brl(settings.bannerPriceCents)} completo com refrigerante e água` : ""}. Somente no local — toque para reservar pelo WhatsApp da loja`}
      className={`group ${bannerCardClass}`}>
      <span className="relative block shrink-0">
        <img src={settings.bannerImageUrl || bannerRodizioImg}
          alt="Várias pizzas sendo servidas na mesa do rodízio"
          className={bannerImgClass} loading="lazy" />
        <span className={bannerBadgeClass}>Somente presencial</span>
        {settings.bannerPriceCents > 0 && (
          <span className="absolute bottom-3.5 right-3.5 rounded-2xl bg-white px-4 py-2 text-right shadow-lg">
            <span className="block text-[11px] font-extrabold uppercase tracking-wide text-[var(--dim)]">Rodízio completo</span>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-black leading-none text-[var(--accent)]">
              {brl(settings.bannerPriceCents)}
            </span>
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="block font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl">
          {settings.bannerTitle || "Rodízio presencial"}
        </span>
        {settings.bannerText && (
          <span className="mt-1.5 block max-w-2xl leading-relaxed text-[var(--dim)]">{settings.bannerText}</span>
        )}
        <span className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[13px] font-extrabold text-[var(--accent)]">
            Só no local — não entra no pedido online
          </span>
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[13px] font-extrabold text-[var(--accent)]">
            Refrigerante e água inclusos
          </span>
        </span>
        <span className="mt-auto pt-4">
          <span className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#128c4b] px-6 py-3 font-extrabold text-white transition-transform group-hover:scale-[1.02]">
            <SocialIcon network="whatsapp" />
            Reservar pelo WhatsApp
          </span>
        </span>
      </span>
    </a>
  );
}

/** Banner da promoção do dia da loja: usa o item da promoção do cardápio
    (preço e foto dele, salvo imagem/texto próprios no Admin) e adiciona
    direto ao pedido. */
function PromoSlide({ settings, item, onAddItem, onSeeCategory }: {
  settings: Settings;
  item: Item;
  onAddItem: (item: Item) => void;
  onSeeCategory: (category: string) => void;
}) {
  const [added, setAdded] = useState(false);
  const price = priceOf(item);
  const title = settings.promoBannerTitle || displayName(item.name);
  const text = settings.promoBannerText || displayDescription(item.description);
  const img = settings.promoBannerImageUrl || itemImage(item) || promoDiaImg;
  return (
    <article aria-label={`Promoção do dia: ${title}`} className={bannerCardClass}>
      <span className="relative block shrink-0">
        <img src={img} alt={`Foto de ${displayName(item.name)}`} className={bannerImgClass} loading="lazy" />
        <span className={bannerBadgeClass}>Promoção do dia</span>
        {price > 0 && (
          <span className="absolute bottom-3.5 right-3.5 rounded-2xl bg-white px-4 py-2 text-right shadow-lg">
            <span className="block text-[11px] font-extrabold uppercase tracking-wide text-[var(--dim)]">Hoje por</span>
            <span className="block font-[family-name:var(--font-display)] text-2xl font-black leading-none text-[var(--accent)]">
              {brl(price)}
            </span>
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="block font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl">
          {title}
        </span>
        {text && <span className="mt-1.5 block max-w-2xl leading-relaxed text-[var(--dim)]">{text}</span>}
        <span className="mt-auto flex flex-wrap gap-2.5 pt-4">
          <button type="button"
            aria-label={`Adicionar ${displayName(item.name)} ao pedido`}
            onClick={() => {
              onAddItem(item);
              setAdded(true);
              window.setTimeout(() => setAdded(false), 1600);
            }}
            className={`inline-flex min-h-12 items-center gap-2.5 rounded-full px-6 py-3 font-extrabold text-white ${added ? "bg-[var(--green)]" : "bg-[var(--accent)]"}`}>
            <FlatIcon name={added ? "check" : "bag"} className="h-5 w-5" />
            {added ? "Adicionado ao pedido" : "Pedir a promoção"}
          </button>
          <button type="button" onClick={() => onSeeCategory(item.category)}
            aria-label="Ver todas as promoções no cardápio"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[var(--accent)] px-6 py-3 font-extrabold text-[var(--accent)]">
            Ver promoções
          </button>
        </span>
      </span>
    </article>
  );
}

/** Banner do patrocinador local: UM espaço só, identificado como
    Publicidade, clicável para o WhatsApp/Instagram dele. Cada clique é
    contado (total visível só no Admin). Só existe no catálogo se o
    lojista cadastrar um patrocinador real e ligar o banner — vazio ou
    desligado, simplesmente não aparece (sem placeholder).
    Com imagem, o banner é SÓ a arte do patrocinador (padrão 1600×800,
    proporção 2:1): ela aparece completa, sem recorte e sem nome, texto
    ou botão por cima — a arte já traz tudo e o clique é na imagem
    inteira. Só o selo discreto "Publicidade" fica num canto, pequeno e
    translúcido, sem faixa branca. Sem imagem, vale o cartão com a
    inicial, o nome e o texto cadastrados no Admin. */
function SponsorSlide({ settings }: { settings: Settings }) {
  const href = sponsorHref(settings);
  const isWhats = settings.sponsorLinkKind === "whatsapp";
  const img = settings.sponsorImageUrl;
  const ctaClass = `inline-flex min-h-12 items-center gap-2.5 rounded-full px-6 py-3 font-extrabold text-white transition-transform group-hover:scale-[1.02] ${isWhats ? "bg-[#128c4b]" : "bg-[var(--accent)]"}`;
  const label = `Publicidade: ${settings.sponsorName}. Toque para ${isWhats ? "falar no WhatsApp" : settings.sponsorLinkKind === "site" ? "visitar o site" : "ver no Instagram"} do patrocinador`;
  const trackClick = () => { void api.trackSponsorClick({}).catch(() => undefined); };
  if (img) {
    return (
      <a href={href} target="_blank" rel="noreferrer sponsored"
        aria-label={label} onClick={trackClick}
        className="group relative mx-auto block aspect-[2/1] w-full max-w-[880px] self-start overflow-hidden rounded-3xl border-2 border-[var(--accent)] bg-white shadow-[0_18px_36px_-20px_rgba(194,24,79,0.55)]">
        <img src={img} alt={`Anúncio de ${settings.sponsorName}`}
          className="absolute inset-0 h-full w-full object-contain" loading="lazy" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white backdrop-blur-sm">
          <FlatIcon name="megaphone" className="h-3.5 w-3.5" /> Publicidade
        </span>
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer sponsored"
      aria-label={label} onClick={trackClick}
      className={`group ${bannerCardClass}`}>
      <span className="relative block shrink-0">
        <span aria-hidden className="grid h-44 w-full place-items-center bg-[var(--accent-soft)] sm:h-60">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-white font-[family-name:var(--font-display)] text-5xl font-black text-[var(--accent)]">
            {settings.sponsorName.trim().charAt(0).toUpperCase() || "P"}
          </span>
        </span>
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#232126] px-3.5 py-1.5 text-[13px] font-extrabold uppercase tracking-wide text-white">
          <FlatIcon name="megaphone" className="h-4 w-4" /> Publicidade
        </span>
      </span>
      <span className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="block text-[13px] font-extrabold uppercase tracking-wide text-[var(--dim)]">
          Patrocinador local
        </span>
        <span className="mt-0.5 block font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight tracking-tight sm:text-3xl">
          {settings.sponsorName}
        </span>
        {settings.sponsorText && (
          <span className="mt-1.5 block max-w-2xl leading-relaxed text-[var(--dim)]">{settings.sponsorText}</span>
        )}
        <span className="mt-auto pt-4">
          <span className={ctaClass}>
            <SocialIcon network={isWhats ? "whatsapp" : settings.sponsorLinkKind === "site" ? "site" : "instagram"} />
            {isWhats ? "Falar no WhatsApp" : settings.sponsorLinkKind === "site" ? "Visitar o site" : "Ver no Instagram"}
          </span>
        </span>
      </span>
    </a>
  );
}

/** Carrossel de banners no topo do catálogo: rodízio presencial, promoção
    do dia e patrocinador local — cada um ligável/desligável no Admin.
    Gira sozinho (autoplay de 4,5s por banner, em loop) para o
    patrocinador aparecer sem precisar deslizar; pausa ao tocar, arrastar,
    passar o mouse ou focar, e retoma sozinho depois de alguns segundos.
    Quem prefere menos movimento (prefers-reduced-motion) não recebe
    autoplay. Navegação manual por toque/arrastar (scroll com encaixe),
    indicadores e setas continua valendo. Banner desligado ou sem
    cadastro não aparece; com um banner só, ele aparece sozinho. */
function BannerCarousel({ settings, items, onAddItem, onSeeCategory }: {
  settings: Settings;
  items: Item[];
  onAddItem: (item: Item) => void;
  onSeeCategory: (category: string) => void;
}) {
  const promoItem = settings.promoBannerEnabled ? promoBannerItem(items) : undefined;
  const slides: { key: string; label: string; node: ReactNode }[] = [];
  if (settings.bannerEnabled) {
    slides.push({ key: "rodizio", label: settings.bannerTitle || "Rodízio presencial", node: <RodizioSlide settings={settings} /> });
  }
  if (promoItem) {
    slides.push({
      key: "promocao",
      label: "Promoção do dia",
      node: <PromoSlide settings={settings} item={promoItem} onAddItem={onAddItem} onSeeCategory={onSeeCategory} />,
    });
  }
  if (settings.sponsorEnabled && settings.sponsorName.trim() && sponsorHref(settings)) {
    slides.push({ key: "patrocinador", label: `Publicidade: ${settings.sponsorName}`, node: <SponsorSlide settings={settings} /> });
  }

  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [heights, setHeights] = useState<number[]>([]);
  const count = slides.length;
  const active = Math.min(index, Math.max(count - 1, 0));

  /* Autoplay: avança a cada 4,5s em loop. Qualquer interação (toque,
     arrastar, mouse por cima, foco, setas, pontinhos) pausa e só retoma
     8s depois da última interação — nunca briga com quem está lendo ou
     prestes a tocar num banner. */
  const pauseUntilRef = useRef(0);
  const pauseAutoplay = (ms = 8000) => { pauseUntilRef.current = Date.now() + ms; };
  useEffect(() => {
    if (count <= 1) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    const tick = () => {
      if (reduced.matches) return;
      if (document.hidden || Date.now() < pauseUntilRef.current) {
        timer = window.setTimeout(tick, 500);
        return;
      }
      const el = trackRef.current;
      if (el) {
        const next = (active + 1) % count;
        el.scrollTo({ left: next * (el.clientWidth + 12), behavior: "smooth" });
        setIndex(next);
      }
    };
    timer = window.setTimeout(tick, 4500);
    return () => window.clearTimeout(timer);
  }, [active, count]);

  /* A altura do carrossel acompanha o banner ativo: o patrocinador é só a
     arte 2:1 (mais baixo que rodízio/promoção no celular) e não pode
     sobrar faixa branca em volta dele nem cortar nenhum banner. */
  useEffect(() => {
    const els = slideRefs.current.slice(0, count);
    if (els.length === 0 || typeof ResizeObserver === "undefined") return;
    const measure = () => setHeights((prev) => {
      const next = els.map((el) => el?.offsetHeight ?? 0);
      return next.length === prev.length && next.every((h, i) => h === prev[i]) ? prev : next;
    });
    const observer = new ResizeObserver(measure);
    els.forEach((el) => { if (el) observer.observe(el); });
    measure();
    return () => observer.disconnect();
  }, [count]);

  if (count === 0) return null;

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    pauseAutoplay();
    const target = Math.max(0, Math.min(i, count - 1));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * (el.clientWidth + 12), behavior: reduced ? "auto" : "smooth" });
    setIndex(target);
  };
  const onScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / (el.clientWidth + 12));
    if (i !== index && i >= 0 && i < count) setIndex(i);
  };

  return (
    <Reveal className="pt-5">
      <section aria-label="Destaques da loja" aria-roledescription="carrossel"
        onPointerDown={() => pauseAutoplay()}
        onTouchStart={() => pauseAutoplay()}
        onWheel={() => pauseAutoplay()}
        onFocus={() => pauseAutoplay()}
        onMouseEnter={() => pauseAutoplay(60000)}
        onMouseLeave={() => pauseAutoplay(2000)}>
        <div ref={trackRef} onScroll={onScroll}
          style={heights[active] ? { height: heights[active] + 4 } : undefined}
          className="flex snap-x snap-mandatory items-start gap-3 overflow-x-auto overflow-y-hidden pb-1 transition-[height] duration-300 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {slides.map((s, i) => (
            <div key={s.key} ref={(el) => { slideRefs.current[i] = el; }}
              role="group" aria-roledescription="banner"
              aria-label={`${i + 1} de ${count}: ${s.label}`}
              className="flex w-full shrink-0 snap-center">
              {s.node}
            </div>
          ))}
        </div>
        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3">
            <button type="button" aria-label="Banner anterior" disabled={active === 0}
              onClick={() => goTo(active - 1)}
              className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] disabled:opacity-35">
              <span aria-hidden className="rotate-180"><FlatIcon name="arrowRight" className="h-5 w-5" /></span>
            </button>
            <div className="flex items-center gap-1" role="group" aria-label="Ir para o banner">
              {slides.map((s, i) => (
                <button key={s.key} type="button" onClick={() => goTo(i)}
                  aria-label={`Ver banner: ${s.label}`} aria-current={i === active ? "true" : undefined}
                  className="grid h-11 min-w-8 place-items-center px-1">
                  <span aria-hidden
                    className={`block h-2.5 rounded-full transition-all ${i === active ? "w-8 bg-[var(--accent)]" : "w-2.5 bg-[#e3cdd7]"}`} />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Próximo banner" disabled={active === count - 1}
              onClick={() => goTo(active + 1)}
              className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] disabled:opacity-35">
              <FlatIcon name="arrowRight" className="h-5 w-5" />
            </button>
          </div>
        )}
      </section>
    </Reveal>
  );
}

function ItemCard({ item, qty, onQty }: { item: Item; qty: number; onQty: (q: number) => void }) {
  const img = itemImage(item);
  const name = displayName(item.name);
  const promo = item.promoPriceCents != null && item.promoPriceCents < item.priceCents;
  const unpriced = priceOf(item) === 0;
  const badge = item.badge && norm(item.badge) !== "8 fatias" ? item.badge : "";
  const [justAdded, setJustAdded] = useState(false);
  const add = (q: number) => {
    onQty(q);
    if (q > qty) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 900);
    }
  };
  return (
    <article className={`flex h-full gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3.5 ${item.available ? "" : "opacity-70"}`}>
      <div className="relative shrink-0">
        {img ? (
          <img src={img} alt={`Foto de ${name}`} className="h-28 w-28 rounded-2xl object-cover sm:h-32 sm:w-32" loading="lazy" />
        ) : (
          <span aria-hidden className="grid h-28 w-28 place-items-center rounded-2xl bg-[var(--accent-soft)] font-[family-name:var(--font-display)] text-5xl font-black text-[var(--accent)] sm:h-32 sm:w-32">
            {name.charAt(0)}
          </span>
        )}
        {!item.available && (
          <span className="absolute inset-0 grid place-items-center rounded-2xl bg-black/50 px-2 text-center text-sm font-extrabold text-white">
            Esgotado hoje
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        {badge && (
          <span className="mb-1 w-fit rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--accent)]">
            {badge}
          </span>
        )}
        <h3 className="font-[family-name:var(--font-display)] text-[17px] font-extrabold leading-snug">{name}</h3>
        <p className="mt-1 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--dim)]">{displayDescription(item.description)}</p>
        <div className="mt-2.5 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          {unpriced ? (
            <p>
              <span className="inline-block whitespace-nowrap rounded-full bg-[#fef3c7] px-2.5 py-1 text-[13px] font-extrabold text-[#92400e]">
                Preço a confirmar
              </span>
              <span className="mt-1 block text-xs font-semibold leading-snug text-[var(--dim)]">
                A loja confirma o valor antes do preparo
              </span>
            </p>
          ) : (
            <p>
              {promo && <span className="block text-sm text-[var(--dim)] line-through">{brl(item.priceCents)}</span>}
              <span className="text-lg font-extrabold text-[var(--accent)]">{brl(priceOf(item))}</span>
            </p>
          )}
          {item.available && (qty === 0 ? (
            <button type="button" onClick={() => add(1)} aria-label={`Adicionar ${name} ao pedido`}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-transform duration-200 ${justAdded ? "scale-110 bg-[var(--green)]" : "bg-[var(--accent)]"}`}>
              <FlatIcon name={justAdded ? "check" : "plus"} className="h-5 w-5" />
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1" role="group" aria-label={`Quantidade de ${name}`}>
              <button type="button" aria-label={`Diminuir ${name}`} onClick={() => onQty(qty - 1)}
                className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="minus" className="h-5 w-5" /></button>
              <span className={`w-7 text-center font-extrabold transition-transform duration-200 ${justAdded ? "scale-125 text-[var(--green)]" : ""}`} aria-live="polite">{qty}</span>
              <button type="button" aria-label={`Aumentar ${name}`} onClick={() => add(qty + 1)}
                className={`grid h-11 w-11 place-items-center rounded-full text-white transition-transform duration-200 ${justAdded ? "scale-110 bg-[var(--green)]" : "bg-[var(--accent)]"}`}>
                <FlatIcon name={justAdded ? "check" : "plus"} className="h-5 w-5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

function CheckoutSheet({ settings, entries, subtotal, account, onSaveAccount, repeatPrefs, onRequestLogin, onQty, onClose, onPlaced, onOpenKitchen }: {
  settings: Settings;
  entries: { item: Item; qty: number }[];
  subtotal: number;
  account: CustomerAccount | null;
  onSaveAccount: (account: CustomerAccount) => void;
  repeatPrefs: {
    paymentMethod?: PaymentMethod;
    fulfillment?: "entrega" | "retirada";
    address?: SavedAddress | null;
  } | null;
  onRequestLogin: () => void;
  onQty: (id: number, q: number) => void;
  onClose: () => void;
  onPlaced: () => void;
  onOpenKitchen: () => void;
}) {
  const queryClient = useQueryClient();
  /* Endereço padrão da conta (ou o do pedido repetido) já entra preenchido. */
  const firstAddress = repeatPrefs?.address
    ?? account?.addresses.find((a) => a.id === account.defaultAddressId)
    ?? account?.addresses[0];
  const [name, setName] = useState(account?.name ?? "");
  const [phone, setPhone] = useState(account?.phone ?? "");
  const [fulfillment, setFulfillment] = useState<"entrega" | "retirada">(repeatPrefs?.fulfillment ?? "entrega");
  const [cep, setCep] = useState(firstAddress?.cep ?? "");
  const [street, setStreet] = useState(firstAddress?.street ?? "");
  const [number, setNumber] = useState(firstAddress?.number ?? "");
  const [complement, setComplement] = useState(firstAddress?.complement ?? "");
  const [neighborhood, setNeighborhood] = useState(firstAddress?.neighborhood ?? "");
  const [reference, setReference] = useState(firstAddress?.reference ?? "");
  const [selectedAddressId, setSelectedAddressId] = useState(firstAddress?.id ?? "");
  const applyAddress = (a: SavedAddress) => {
    setSelectedAddressId(a.id);
    setCep(a.cep);
    setStreet(a.street);
    setNumber(a.number);
    setComplement(a.complement);
    setNeighborhood(a.neighborhood);
    setReference(a.reference);
  };
  /* Entrou na conta com o checkout já aberto: preenche o que estiver vazio,
     sem apagar nada que a pessoa já digitou. */
  const appliedAccountRef = useRef(account?.email ?? "");
  useEffect(() => {
    if (!account || appliedAccountRef.current === account.email) return;
    appliedAccountRef.current = account.email;
    setName((v) => v || account.name);
    setPhone((v) => v || account.phone);
    const a = account.addresses[0];
    if (a && !cep && !street) applyAddress(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);
  const [payment, setPayment] = useState<PaymentMethod>(() => {
    const remembered = repeatPrefs?.paymentMethod ?? account?.lastPaymentMethod;
    if (remembered && (remembered !== "pix" || settings.hasPix)) return remembered;
    return settings.hasPix ? "pix" : "dinheiro";
  });
  const [changeFor, setChangeFor] = useState("");
  const [obs, setObs] = useState("");
  const [error, setError] = useState("");
  /* Corrigir qualquer campo limpa o erro na hora — nada de mensagem velha. */
  const clearError = () => setError((e) => (e ? "" : e));
  const cepStatus = useCepAutofill(cep, street, neighborhood, (st, nb) => {
    setStreet(st);
    setNeighborhood(nb);
  });
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // A folha sempre abre no topo (itens e aviso primeiro) e a confirmação
  // também: check, número do pedido e prazo primeiro.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [placed]);
  const storeStatus = openStatus(settings.hours);

  const hasUnpriced = entries.some((e) => priceOf(e.item) === 0);
  const quote = quoteDelivery(settings, cep, subtotal);
  const outOfArea = fulfillment === "entrega" && quote.kind === "out_of_area";
  const cepIncomplete = fulfillment === "entrega" && quote.kind === "incomplete";
  /* Antes do CEP (ou fora da área) NÃO existe taxa/total definitivo para
     mostrar: a interface exibe "a calcular" em vez de um valor inventado. */
  const deliveryFee = fulfillment === "entrega" && !cepIncomplete && !outOfArea ? quote.feeCents : 0;
  const total = subtotal + deliveryFee;
  const totalKnown = !cepIncomplete && !outOfArea;
  const missingForFree = settings.freeDeliveryAboveCents > 0 && quote.kind === "ok"
    ? settings.freeDeliveryAboveCents - subtotal
    : 0;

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
      addressCep: fulfillment === "entrega" ? formatCep(cep) : "",
      paymentMethod: payment,
      changeForCents: payment === "dinheiro" && changeFor.trim() ? toCents(changeFor) : null,
      notes: obs.trim(),
      lines: entries.map((e) => ({ itemId: e.item.id, qty: e.qty })),
    }),
    onSuccess: (result) => {
      setPlaced(result);
      onPlaced();
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      const savedOrder: SavedOrder = {
        orderId: result.orderId,
        trackingToken: result.trackingToken,
        createdAt: result.createdAt,
        totalCents: result.totalCents,
        fulfillment: result.fulfillment,
        lines: result.lines,
        paymentMethod: result.paymentMethod,
        hasUnpriced: result.hasUnpriced,
        address: fulfillment === "entrega"
          ? {
              id: newId(), label: "Endereço do pedido", cep: formatCep(cep),
              street: street.trim(), number: number.trim(),
              complement: complement.trim(), neighborhood: neighborhood.trim(),
              reference: reference.trim(),
            }
          : null,
      };
      if (!account) {
        /* Visitante: guarda neste aparelho com o telefone, para vincular ao
           histórico se a conta for criada depois com o mesmo número. */
        persistGuestOrders([{ ...savedOrder, phone: phone.trim() }, ...loadGuestOrders()]);
      }
      /* Logado: o pedido entra no histórico da conta, o endereço usado fica
         salvo (e vira o padrão), a forma de pagamento é lembrada e pedidos
         anteriores de visitante com o mesmo telefone são vinculados. */
      if (account) {
        const usedAddress = savedOrder.address;
        const existingAddress = usedAddress
          ? account.addresses.find((a) =>
              cepDigits(a.cep) === cepDigits(usedAddress.cep)
              && norm(a.street) === norm(usedAddress.street)
              && a.number.trim() === usedAddress.number)
          : undefined;
        const addresses = usedAddress && !existingAddress
          ? [...account.addresses, usedAddress]
          : account.addresses;
        onSaveAccount(linkGuestOrders({
          ...account,
          name: name.trim() || account.name,
          phone: phone.trim() || account.phone,
          addresses,
          defaultAddressId: usedAddress
            ? (existingAddress?.id ?? usedAddress.id)
            : account.defaultAddressId,
          lastPaymentMethod: result.paymentMethod,
          orders: [savedOrder, ...account.orders].slice(0, 30),
        }));
      }
    },
    onError: (e) => setError(e.message),
  });

  const submit = () => {
    setError("");
    if (entries.length === 0) { setError("Seu pedido está vazio. Adicione um item do cardápio."); return; }
    if (name.trim().length < 2) { setError("Informe seu nome para identificarmos o pedido."); return; }
    if (phone.replace(/\D/g, "").length < 10) { setError("Informe seu telefone com DDD."); return; }
    if (fulfillment === "entrega" && cepDigits(cep).length !== 8) {
      setError("Informe o CEP de entrega (00000-000) para calcularmos a taxa."); return;
    }
    if (fulfillment === "entrega" && (!street.trim() || !number.trim() || !neighborhood.trim())) {
      setError("Para entrega, informe rua, número e bairro."); return;
    }
    if (outOfArea) {
      setError("Seu CEP está fora da área de entrega da loja. Escolha retirar na loja para concluir."); return;
    }
    if (payment === "dinheiro" && changeFor.trim() && !hasUnpriced && toCents(changeFor) < total) {
      setError("O valor para troco é menor que o total do pedido."); return;
    }
    place.mutate();
  };

  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";
  const paymentOptions: { value: PaymentMethod; icon: IconName; title: string; detail: string; disabled?: boolean }[] = [
    {
      value: "pix",
      icon: "pix",
      title: settings.hasPix ? "Pix" : "Pix — indisponível no momento",
      detail: settings.hasPix
        ? hasUnpriced
          ? "Como há item com preço a confirmar, a loja fecha o valor final e envia o código Pix com o total certo — nada de pagar valor parcial."
          : "Ao finalizar, geramos o código Pix copia e cola com o valor exato do pedido."
        : "A loja ainda não cadastrou a chave Pix, por isso esta opção está desligada. Pague na maquininha ou em dinheiro.",
      disabled: !settings.hasPix,
    },
    { value: "credito_maquininha", icon: "card", title: "Cartão de crédito na entrega", detail: "Somente na maquininha, na entrega ou na retirada — nada de cartão online." },
    { value: "debito_maquininha", icon: "card", title: "Cartão de débito na entrega", detail: "Somente na maquininha, na entrega ou na retirada — nada de cartão online." },
    { value: "dinheiro", icon: "banknote", title: "Dinheiro", detail: "Pague na entrega ou retirada. Informe se precisa de troco." },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/45 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-label="Finalizar pedido">
      <div className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white sm:max-w-xl sm:rounded-[28px]">
      <div ref={scrollRef} className="overflow-y-auto p-5 pb-8 pt-6 sm:p-6 sm:pb-8">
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
              <button type="button" onClick={onClose} aria-label="Fechar pedido" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="x" className="h-5 w-5" /></button>
            </div>
            {storeStatus && !storeStatus.open && (
              <p role="status" className="mt-4 rounded-2xl bg-[#fef3c7] p-4 text-sm font-semibold leading-relaxed text-[#92400e]">
                A loja está fechada agora ({storeStatus.label.replace("Fechado agora · ", "")}). Você pode montar
                o pedido, mas o preparo começa no horário de funcionamento: {settings.hours}.
              </p>
            )}
            {entries.length === 0 ? (
              <p className="py-8 text-center text-[var(--dim)]">Seu pedido está vazio. Adicione uma pizza do cardápio.</p>
            ) : (
              <>
                <ul className="mt-4 divide-y divide-[var(--border)]">
                  {entries.map(({ item, qty }) => (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{displayName(item.name)}</p>
                        {priceOf(item) > 0 ? (
                          <p className="text-sm text-[var(--dim)]">{brl(priceOf(item) * qty)}</p>
                        ) : (
                          <p className="mt-0.5"><span className="inline-block rounded-full bg-[#fef3c7] px-2 py-0.5 text-xs font-extrabold text-[#92400e]">Preço a confirmar pela loja</span></p>
                        )}
                      </div>
                      <div className="flex items-center gap-1" role="group" aria-label={`Quantidade de ${displayName(item.name)} no pedido`}>
                        <button type="button" aria-label={`Diminuir ${displayName(item.name)} no pedido`} onClick={() => onQty(item.id, qty - 1)} className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)]"><FlatIcon name="minus" className="h-[18px] w-[18px]" /></button>
                        <span className="w-7 text-center font-extrabold">{qty}</span>
                        <button type="button" aria-label={`Aumentar ${displayName(item.name)} no pedido`} onClick={() => onQty(item.id, qty + 1)} className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"><FlatIcon name="plus" className="h-[18px] w-[18px]" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
                {hasUnpriced && <div className="mt-4"><PartialTotalWarning /></div>}

                <h3 className="mt-7 font-[family-name:var(--font-display)] text-xl font-extrabold">1 · Seus dados</h3>
                {account ? (
                  <p className="mt-3 flex items-center gap-2.5 rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-sm font-bold text-[var(--accent-deep)]">
                    <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-sm font-black text-white">
                      {(account.name.trim().split(/\s+/)[0] || account.email).charAt(0).toUpperCase()}
                    </span>
                    Olá, {account.name.trim().split(/\s+/)[0] || "cliente"}! Seus dados salvos já estão preenchidos — confira e ajuste se precisar.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
                    <p className="min-w-0 flex-1 text-sm leading-relaxed text-[var(--dim)]">
                      <strong className="text-[var(--text)]">Já pediu aqui?</strong> Toque em Entrar e use sua
                      conta Google: seus dados e endereços ficam salvos para a próxima compra. Sem conta, o
                      pedido também funciona.
                    </p>
                    <button type="button" onClick={onRequestLogin}
                      aria-label="Entrar na sua conta"
                      className="inline-flex min-h-11 shrink-0 items-center rounded-full border-2 border-[var(--border)] bg-white px-5 py-2 font-extrabold text-[#232126]">
                      Entrar
                    </button>
                  </div>
                )}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Nome
                    <input aria-label="Seu nome" {...FIELDS.placeOrder.customerName} value={name} onChange={(e) => { setName(e.target.value); clearError(); }} placeholder="Como te chamamos?" className={field} />
                  </label>
                  <label className="text-sm font-semibold">Telefone (com DDD)
                    <input aria-label="Seu telefone" {...FIELDS.placeOrder.customerPhone} value={phone} onChange={(e) => { setPhone(formatPhone(e.target.value)); clearError(); }} inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" className={field} />
                  </label>
                </div>

                <h3 className="mt-7 font-[family-name:var(--font-display)] text-xl font-extrabold">2 · Entrega ou retirada?</h3>
                <div className="mt-3 flex gap-1.5" role="group" aria-label="Entrega ou retirada">
                  {([["entrega", "bike", "Entrega no endereço"], ["retirada", "store", "Retirar na loja"]] as const).map(([v, icon, label]) => (
                    <button key={v} type="button" aria-pressed={fulfillment === v} onClick={() => { setFulfillment(v); clearError(); }}
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold ${fulfillment === v ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}>
                      <FlatIcon name={icon} className="h-[18px] w-[18px]" /> {label}
                    </button>
                  ))}
                </div>
                {fulfillment === "entrega" ? (
                  <>
                  {account && account.addresses.length > 0 && (
                    <div className="mt-3">
                      <p className="text-sm font-semibold">Endereços salvos</p>
                      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Endereços salvos">
                        {account.addresses.map((a) => (
                          <button key={a.id} type="button" aria-pressed={selectedAddressId === a.id}
                            onClick={() => applyAddress(a)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${selectedAddressId === a.id ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                            <FlatIcon name="mapPin" className="h-4 w-4" />
                            {a.label} · {a.cep}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-sm font-semibold">CEP de entrega
                      <input aria-label="CEP de entrega" {...FIELDS.placeOrder.addressCep} value={cep}
                        onChange={(e) => { setCep(formatCep(e.target.value)); setSelectedAddressId(""); clearError(); }}
                        inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" className={field} /></label>
                    <div className={`rounded-2xl p-3.5 text-sm leading-relaxed sm:col-span-2 ${
                      quote.kind === "out_of_area"
                        ? "bg-[#fee2e2] font-semibold text-[#7f1d1d]"
                        : quote.kind === "free"
                          ? "bg-[#dcfce7] font-semibold text-[#14532d]"
                          : "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
                    }`} role="status" aria-live="polite">
                      <p className="flex items-center gap-2 font-extrabold">
                        <FlatIcon name="bike" className="h-5 w-5" />
                        {quote.kind === "incomplete" && "Taxa de entrega calculada pelo CEP"}
                        {quote.kind === "ok" && `Taxa de entrega: ${brl(quote.feeCents)}`}
                        {quote.kind === "free" && "Taxa de entrega: grátis"}
                        {quote.kind === "out_of_area" && "Fora da área de entrega"}
                      </p>
                      <p className="mt-1">{quote.note}
                        {settings.deliveryConfigIsExample && " Valores de exemplo desta demonstração — a loja cadastra os dela no Admin."}
                      </p>
                      {missingForFree > 0 && (
                        <p className="mt-1 font-bold">Faltam {brl(missingForFree)} em itens para o frete sair grátis.</p>
                      )}
                      {quote.kind === "out_of_area" && (
                        <button type="button" onClick={() => setFulfillment("retirada")}
                          className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 font-extrabold text-white">
                          <FlatIcon name="store" className="h-4 w-4" /> Retirar na loja (sem taxa)
                        </button>
                      )}
                    </div>
                    {cepStatus !== "" && (
                      <p role="status" className="text-xs font-semibold text-[var(--dim)] sm:col-span-3">
                        {cepStatus === "buscando" && "Buscando rua e bairro pelo CEP…"}
                        {cepStatus === "ok" && "Rua e bairro preenchidos pelo CEP — confira e informe o número."}
                        {cepStatus === "falhou" && "Não foi possível buscar esse CEP agora — preencha rua e bairro manualmente."}
                      </p>
                    )}
                    <label className="text-sm font-semibold sm:col-span-2">Rua / Avenida
                      <input aria-label="Rua da entrega" {...FIELDS.placeOrder.addressStreet} value={street} onChange={(e) => { setStreet(e.target.value); clearError(); }} placeholder="Ex.: Av. Francisco Monteiro" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Número
                      <input aria-label="Número da entrega" {...FIELDS.placeOrder.addressNumber} value={number} onChange={(e) => { setNumber(e.target.value); clearError(); }} placeholder="924" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Bairro
                      <input aria-label="Bairro da entrega" {...FIELDS.placeOrder.addressNeighborhood} value={neighborhood} onChange={(e) => { setNeighborhood(e.target.value); clearError(); }} placeholder="Centro" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Complemento
                      <input aria-label="Complemento do endereço" {...FIELDS.placeOrder.addressComplement} value={complement} onChange={(e) => setComplement(e.target.value)} placeholder="Apto, bloco…" className={field} />
                    </label>
                    <label className="text-sm font-semibold">Ponto de referência
                      <input aria-label="Ponto de referência" {...FIELDS.placeOrder.addressReference} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Perto de…" className={field} />
                    </label>
                  </div>
                  </>
                ) : (
                  <p className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
                    Retire em <strong>{settings.address}</strong>. Avisamos quando estiver pronto pelo telefone informado.
                  </p>
                )}

                <h3 className="mt-7 font-[family-name:var(--font-display)] text-xl font-extrabold">3 · Forma de pagamento</h3>
                <div className="mt-3 grid gap-2" role="radiogroup" aria-label="Forma de pagamento">
                  {paymentOptions.map((opt) => (
                    <button key={opt.value} type="button" role="radio" aria-checked={payment === opt.value}
                      disabled={opt.disabled} onClick={() => { setPayment(opt.value); clearError(); }}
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
                    <input aria-label="Troco para quanto" value={changeFor} onChange={(e) => { setChangeFor(e.target.value); clearError(); }} inputMode="decimal" placeholder="Ex.: 100,00" className={field} />
                  </label>
                )}

                <label className="mt-4 block text-sm font-semibold">Observações
                  <textarea aria-label="Observações do pedido" {...FIELDS.placeOrder.notes} value={obs} onChange={(e) => setObs(e.target.value)} rows={2}
                    placeholder="Ex.: metade calabresa, metade mussarela; sem cebola…" className={field} />
                </label>

                <dl className="mt-5 space-y-1.5 border-t border-[var(--border)] pt-4 text-sm">
                  <div className="flex justify-between"><dt>Subtotal{hasUnpriced ? " parcial" : ""}</dt><dd className="font-semibold whitespace-nowrap">{brl(subtotal)}</dd></div>
                  <div className="flex justify-between gap-3">
                    <dt>{fulfillment === "entrega" ? "Taxa de entrega" : "Retirada na loja"}</dt>
                    <dd className="font-semibold whitespace-nowrap">
                      {fulfillment === "retirada"
                        ? "Sem taxa — retirada"
                        : outOfArea
                          ? "Fora da área"
                          : cepIncomplete
                            ? "A calcular pelo CEP"
                            : deliveryFee > 0 ? brl(deliveryFee) : "Grátis"}
                    </dd>
                  </div>
                  {fulfillment === "entrega" && totalKnown && (
                    <p className="text-xs leading-relaxed text-[var(--dim)]">{quote.note}</p>
                  )}
                  {outOfArea && (
                    <p className="text-xs font-semibold leading-relaxed text-[#7f1d1d]">
                      Sem taxa e sem total para esse CEP: a loja não entrega aí.
                      Escolha retirar na loja para concluir o pedido.
                    </p>
                  )}
                  <div className="flex justify-between gap-3 text-lg font-extrabold">
                    <dt>Total{hasUnpriced ? " parcial — a loja confirma o valor final" : ""}</dt>
                    <dd className="whitespace-nowrap text-[var(--accent)]">
                      {totalKnown ? brl(total) : "A calcular"}
                    </dd>
                  </div>
                  {hasUnpriced && <PartialTotalWarning compact />}
                </dl>

              </>
            )}
          </>
        )}
      </div>
      {!placed && entries.length > 0 && (
        <div className="border-t border-[var(--border)] bg-white px-5 pb-safe pt-3 shadow-[0_-10px_24px_-18px_rgba(35,33,38,0.45)] sm:px-6">
          {error && <p role="alert" className="mb-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">{error}</p>}
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <span className="min-w-0 text-sm font-bold text-[var(--dim)]">
              {outOfArea
                ? "Fora da área de entrega"
                : cepIncomplete
                  ? "Total a calcular pelo CEP"
                  : <>Total{hasUnpriced ? " parcial" : ""}{fulfillment === "entrega" ? (deliveryFee > 0 ? ` (com taxa de ${brl(deliveryFee)})` : " (entrega grátis)") : " (sem taxa — retirada)"}</>}
              {hasUnpriced && totalKnown && <span className="block text-xs font-semibold text-[#92400e]">A loja confirma o valor final antes do preparo</span>}
            </span>
            <span className="whitespace-nowrap font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--accent)]">
              {totalKnown ? brl(total) : "—"}
            </span>
          </div>
          <button type="button" onClick={submit} disabled={place.isPending || outOfArea}
            className="mb-3 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-extrabold text-[var(--on-accent)] disabled:opacity-60">
            <FlatIcon name={outOfArea ? "mapPin" : "check"} className="h-5 w-5" />
            {place.isPending
              ? "Enviando pedido…"
              : outOfArea
                ? "CEP fora da área — retire na loja"
                : cepIncomplete
                  ? "Informe o CEP para calcular a taxa"
                  : `Confirmar pedido · ${hasUnpriced ? "total parcial " : ""}${brl(total)}`}
          </button>
        </div>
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
    addressCep: placed.addressCep,
    deliveryDistanceKm: placed.deliveryDistanceKm,
    deliveryFeeNote: placed.deliveryFeeNote,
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
        <p className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-2xl bg-[var(--accent-soft)] px-4 py-3 text-sm font-extrabold text-[var(--accent-deep)]">
          <FlatIcon name="clock" className="h-5 w-5" />
          Prazo: a loja confirma o tempo exato na mensagem do seu WhatsApp.
        </p>
      </div>

      <div className="mt-6">
        <OrderTimeline status={currentStatus} fulfillment={fulfillment} />
        <p className="mt-2 text-center">
          <StatusBadge status={currentStatus} fulfillment={fulfillment} />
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

      {placed.hasUnpriced && <div className="mt-5"><PartialTotalWarning /></div>}
      <dl className="mt-5 space-y-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
        <div className="flex justify-between"><dt>Subtotal{placed.hasUnpriced ? " parcial" : ""}</dt><dd className="font-semibold whitespace-nowrap">{brl(placed.subtotalCents)}</dd></div>
        <div className="flex justify-between gap-3">
          <dt>{fulfillment === "retirada" ? "Retirada na loja" : "Taxa de entrega"}</dt>
          <dd className="font-semibold whitespace-nowrap">
            {fulfillment === "retirada" ? "Sem taxa — retirada" : placed.deliveryFeeCents > 0 ? brl(placed.deliveryFeeCents) : "Grátis"}
          </dd>
        </div>
        {placed.deliveryFeeNote && fulfillment === "entrega" && <p className="text-xs leading-relaxed text-[var(--dim)]">{placed.deliveryFeeNote}</p>}
        <div className="flex justify-between gap-3 text-base font-extrabold">
          <dt>Total{placed.hasUnpriced ? " parcial — a loja confirma o valor final" : ""}</dt>
          <dd className="whitespace-nowrap text-[var(--accent)]">{brl(placed.totalCents)}</dd>
        </div>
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
          Demonstração: aqui a loja envia com um toque pelo painel; na versão final, com a API oficial do
          WhatsApp Business, a confirmação chega automaticamente.
        </p>
      </section>

      {placed.paymentMethod === "pix" && placed.hasUnpriced && (
        <p className="mt-5 rounded-2xl border-2 border-[#f59e0b] bg-[#fffbeb] p-4 text-sm font-semibold leading-relaxed text-[#92400e]">
          Pagamento no Pix: como o total ainda é parcial, não pague agora.
          A loja confirma o valor final e envia o código Pix com o total certo
          antes do preparo.
        </p>
      )}
      {placed.paymentMethod === "pix" && !placed.hasUnpriced && placed.pixPayload && (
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
          cartão de {placed.paymentMethod === "credito_maquininha" ? "crédito" : "débito"} no valor {placed.hasUnpriced ? "final confirmado pela loja (o total acima é parcial)" : `de ${brl(placed.totalCents)}`}.
        </p>
      )}
      {placed.paymentMethod === "dinheiro" && (
        <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm">
          <strong>Pagamento em dinheiro:</strong>{" "}
          {placed.hasUnpriced
            ? `valor final confirmado pela loja antes do preparo (total parcial de ${brl(placed.totalCents)}), pago na ${fulfillment === "entrega" ? "entrega" : "retirada"}${changeForCents ? `, com troco para ${brl(changeForCents)} calculado sobre o valor final` : ""}.`
            : `${brl(placed.totalCents)} na ${fulfillment === "entrega" ? "entrega" : "retirada"}${changeForCents ? `, com troco para ${brl(changeForCents)} (troco de ${brl(changeForCents - placed.totalCents)}).` : "."}`}
        </p>
      )}

      <button type="button" onClick={onClose}
        className="mt-6 w-full rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-extrabold text-white">
        Voltar ao cardápio
      </button>
      <button type="button" onClick={onOpenKitchen}
        className="mx-auto mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--dim)] underline-offset-4 hover:text-[var(--accent)] hover:underline">
        <FlatIcon name="chefHat" className="h-4 w-4" />
        Demonstração: ver este pedido na Cozinha
      </button>
    </div>
  );
}



/* ---------------- Conta do cliente final: login com Google + Minha conta ---------------- */

function CustomerLoginModal({ settings, existing, onClose, onLogin }: {
  settings: Settings;
  existing: CustomerAccount | null;
  onClose: () => void;
  onLogin: (account: CustomerAccount) => void;
}) {
  const [accountName, setAccountName] = useState(existing?.name ?? "");
  const [email, setEmail] = useState(existing?.email ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [error, setError] = useState("");
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";

  const submit = () => {
    const cleanEmail = email.trim().toLowerCase();
    if (accountName.trim().length < 2) { setError("Informe seu nome."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError("Informe um e-mail válido da sua conta Google (ex.: seunome@gmail.com).");
      return;
    }
    if (phone.trim() && phone.replace(/\D/g, "").length < 10) {
      setError("Telefone incompleto — informe com DDD ou deixe vazio por enquanto.");
      return;
    }
    /* Mesmo e-mail de antes neste aparelho: endereços e pedidos voltam junto. */
    const keep = existing && existing.email === cleanEmail ? existing : null;
    onLogin(linkGuestOrders({
      name: accountName.trim(),
      email: cleanEmail,
      phone: phone.trim() || keep?.phone || "",
      addresses: keep?.addresses ?? [],
      orders: keep?.orders ?? [],
      loggedIn: true,
      provider: "manual",
      lastPaymentMethod: keep?.lastPaymentMethod,
      defaultAddressId: keep?.defaultAddressId,
    }));
  };

  /* Entrar com Google em 1 toque, sem formulário antes. Demonstração
     honesta: cria/continua a conta local deste aparelho (OAuth de verdade
     na versão final) e nunca pede senha do Gmail. Nome/telefone podem ser
     completados depois, em Minha conta ou no checkout. */
  const enterWithGoogle = () => {
    if (existing) {
      onLogin(linkGuestOrders({ ...existing, loggedIn: true, provider: "google" }));
      return;
    }
    onLogin({
      name: "", email: "", phone: "",
      addresses: [], orders: [], loggedIn: true, provider: "google",
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-black/45 sm:items-center sm:justify-center"
      role="dialog" aria-modal="true" aria-label="Entrar">
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-8 pt-6 sm:max-w-md sm:rounded-[28px] sm:p-6 sm:pb-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <DeliLogo className="h-12" />
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
              Entrar
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Um toque e pronto: sua conta de cliente na {settings.name} guarda dados e
              endereços para pedir mais rápido, com a taxa de entrega calculada pelo seu CEP, e o
              histórico dos seus pedidos — inclusive os feitos antes, com o mesmo telefone.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar login"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)]">
            <FlatIcon name="x" className="h-5 w-5" />
          </button>
        </div>

        <button type="button" onClick={enterWithGoogle}
          aria-label="Entrar com Google"
          className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-white px-6 py-4 text-lg font-extrabold text-[#232126]">
          <GoogleIcon className="h-6 w-6" />
          {existing && !existing.loggedIn
            ? `Continuar como ${existing.name.trim().split(/\s+/)[0] || existing.email || "cliente"}`
            : "Entrar com Google"}
        </button>
        <p className="mt-2.5 text-center text-xs leading-relaxed text-[var(--dim)]">
          Demonstração: nesta versão a conta fica salva neste aparelho e o login Google de verdade
          (OAuth) entra na versão final. Nunca pedimos a senha do seu Gmail.
        </p>

        <div className="mt-5 flex items-center gap-3" aria-hidden>
          <span className="h-px flex-1 bg-[var(--border)]" />
          <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">ou preencher manualmente</span>
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label className="block text-sm font-semibold">Como te chamamos
            <input aria-label="Como te chamamos na conta" {...FIELDS.saveSettings.name} value={accountName} onChange={(e) => { setAccountName(e.target.value); setError(""); }}
              autoComplete="given-name" placeholder="Como te chamamos?" className={field} /></label>
          <label className="mt-3 block text-sm font-semibold">E-mail da sua conta Google (Gmail)
            <input aria-label="E-mail da conta Google" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }}
              type="email" inputMode="email" autoComplete="email" placeholder="seunome@gmail.com" className={field} /></label>
          <label className="mt-3 block text-sm font-semibold">Telefone / WhatsApp (com DDD)
            <input aria-label="Telefone da conta" value={phone}
              onChange={(e) => { setPhone(formatPhone(e.target.value)); setError(""); }}
              inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" className={field} /></label>
          {error && <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">{error}</p>}
          <button type="submit"
            className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-extrabold text-white">
            Criar conta neste aparelho
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-[var(--dim)]">
            Informe o telefone que você usou nos pedidos anteriores para eles
            aparecerem no seu histórico.
          </p>
        </form>
      </div>
    </div>
  );
}

function SavedOrderStatus({ saved }: { saved: SavedOrder }) {
  const status = useQuery({
    queryKey: ["order-status", saved.orderId],
    queryFn: () => api.getOrderStatus({ orderId: saved.orderId, trackingToken: saved.trackingToken }),
    refetchInterval: 30000,
  });
  if (!status.data?.found || !status.data.status) return null;
  return <StatusBadge status={status.data.status} fulfillment={saved.fulfillment} />;
}

function CustomerAccountSheet({ settings, account, onSave, onLogout, onRepeat, onClose }: {
  settings: Settings;
  account: CustomerAccount;
  onSave: (account: CustomerAccount) => void;
  onLogout: () => void;
  onRepeat: (saved: SavedOrder) => string;
  onClose: () => void;
}) {
  const [accountName, setAccountName] = useState(account.name);
  const [phone, setPhone] = useState(account.phone);
  const [notice, setNotice] = useState("");
  const emptyAddress = (): SavedAddress => ({
    id: newId(), label: "Casa", cep: "", street: "", number: "",
    complement: "", neighborhood: "", reference: "",
  });
  const [editing, setEditing] = useState<SavedAddress | null>(null);
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";
  const firstName = account.name.trim().split(/\s+/)[0] || "cliente";

  const saveProfile = () => {
    if (accountName.trim().length < 2) { setNotice("Informe seu nome."); return; }
    if (phone.trim() && phone.replace(/\D/g, "").length < 10) {
      setNotice("Telefone incompleto — informe com DDD.");
      return;
    }
    onSave(linkGuestOrders({ ...account, name: accountName.trim(), phone: phone.trim() }));
    setNotice("Dados salvos. Pedidos anteriores com esse telefone entram no seu histórico.");
  };

  const saveAddress = () => {
    if (!editing) return;
    if (cepDigits(editing.cep).length !== 8) { setNotice("Informe o CEP do endereço (00000-000)."); return; }
    if (!editing.street.trim() || !editing.number.trim() || !editing.neighborhood.trim()) {
      setNotice("Informe rua, número e bairro do endereço.");
      return;
    }
    const clean: SavedAddress = {
      ...editing,
      label: editing.label.trim() || "Endereço",
      cep: formatCep(editing.cep),
      street: editing.street.trim(),
      number: editing.number.trim(),
      complement: editing.complement.trim(),
      neighborhood: editing.neighborhood.trim(),
      reference: editing.reference.trim(),
    };
    const exists = account.addresses.some((a) => a.id === clean.id);
    onSave({
      ...account,
      addresses: exists
        ? account.addresses.map((a) => (a.id === clean.id ? clean : a))
        : [...account.addresses, clean],
    });
    setEditing(null);
    setNotice("Endereço salvo. No checkout ele já entra com o CEP para calcular a taxa.");
  };

  const cepStatus = useCepAutofill(
    editing?.cep ?? "",
    editing?.street ?? "",
    editing?.neighborhood ?? "",
    (street, neighborhood) => setEditing((e) => (e ? { ...e, street, neighborhood } : e)),
  );
  const editingQuote = editing ? quoteDelivery(settings, editing.cep, 0) : null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end bg-black/45 sm:items-center sm:justify-center"
      role="dialog" aria-modal="true" aria-label="Minha conta">
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-8 pt-6 sm:max-w-xl sm:rounded-[28px] sm:p-6 sm:pb-8">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-xl font-black text-white">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
                Olá, {firstName}!
              </h2>
              <p className="truncate text-sm font-semibold text-[var(--dim)]">
                {account.email || "Conta Google · demonstração neste aparelho"}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar minha conta"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)]">
            <FlatIcon name="x" className="h-5 w-5" />
          </button>
        </div>

        {notice && <p role="status" className="mt-4 rounded-2xl bg-[var(--accent-soft)] p-3.5 text-sm font-bold text-[var(--accent-deep)]">{notice}</p>}

        <h3 className="mt-6 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-extrabold">
          <FlatIcon name="user" className="h-5 w-5 text-[var(--accent)]" /> Meus dados
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Como te chamamos
            <input aria-label="Como te chamamos" {...FIELDS.saveSettings.name} value={accountName} onChange={(e) => setAccountName(e.target.value)}
              autoComplete="given-name" className={field} /></label>
          <label className="text-sm font-semibold">Telefone / WhatsApp
            <input aria-label="Telefone na minha conta" value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              inputMode="tel" autoComplete="tel" placeholder="(11) 99999-9999" className={field} /></label>
        </div>
        <button type="button" onClick={saveProfile}
          className="mt-3 rounded-full bg-[var(--accent)] px-6 py-3 font-extrabold text-white">
          Salvar dados
        </button>

        <h3 className="mt-7 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-extrabold">
          <FlatIcon name="mapPin" className="h-5 w-5 text-[var(--accent)]" /> Endereços salvos
        </h3>
        {account.addresses.length === 0 && !editing && (
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Nenhum endereço salvo ainda. Salve o seu CEP e endereço: no checkout, a taxa de entrega
            já aparece calculada e você só confere.
          </p>
        )}
        <ul className="mt-3 space-y-2.5">
          {account.addresses.map((a) => {
            const q = quoteDelivery(settings, a.cep, 0);
            return (
              <li key={a.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-extrabold">{a.label} <span className="font-bold text-[var(--dim)]">· CEP {a.cep}</span>
                      {account.defaultAddressId === a.id && (
                        <span className="ml-2 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent)]">Padrão</span>
                      )}
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">
                      {a.street}, {a.number}{a.complement ? ` — ${a.complement}` : ""}, {a.neighborhood}
                      {a.reference ? ` (${a.reference})` : ""}
                    </p>
                    <p className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-extrabold ${
                      q.kind === "out_of_area" ? "bg-[#fee2e2] text-[#7f1d1d]" : "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
                    }`}>
                      <FlatIcon name="bike" className="h-4 w-4" />
                      {q.kind === "out_of_area"
                        ? `Fora da área de entrega (${kmText(q.distanceKm)} estimados)`
                        : `Taxa de entrega aqui: ${q.feeCents > 0 ? brl(q.feeCents) : "grátis"}${q.distanceKm != null ? ` · ${kmText(q.distanceKm)} pelo CEP` : ""}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    {account.defaultAddressId !== a.id && (
                      <button type="button" aria-label={`Usar endereço ${a.label} como padrão`}
                        onClick={() => { onSave({ ...account, defaultAddressId: a.id }); setNotice(`Endereço “${a.label}” agora é o padrão no checkout.`); }}
                        className="min-h-11 rounded-full border border-[var(--border)] px-3 py-2 text-[13px] font-bold text-[var(--accent)]">
                        Usar como padrão
                      </button>
                    )}
                    <button type="button" aria-label={`Editar endereço ${a.label}`} onClick={() => setEditing({ ...a })}
                      className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)] text-[var(--dim)]">
                      <FlatIcon name="pencil" className="h-[18px] w-[18px]" />
                    </button>
                    <button type="button" aria-label={`Excluir endereço ${a.label}`}
                      onClick={() => {
                        onSave({ ...account, addresses: account.addresses.filter((x) => x.id !== a.id) });
                        setNotice("Endereço excluído.");
                      }}
                      className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border)] text-[var(--dim)]">
                      <FlatIcon name="trash" className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {editing ? (
          <form className="mt-3 rounded-2xl border-2 border-[var(--accent)]/40 bg-[var(--bg)] p-4"
            onSubmit={(e) => { e.preventDefault(); saveAddress(); }}>
            <h4 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
              {account.addresses.some((a) => a.id === editing.id) ? "Editar endereço" : "Novo endereço"}
            </h4>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold">Apelido
                <input aria-label="Apelido do endereço" value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  placeholder="Casa, Trabalho…" className={field} /></label>
              <label className="text-sm font-semibold">CEP
                <input aria-label="CEP do endereço salvo" value={editing.cep}
                  onChange={(e) => setEditing({ ...editing, cep: formatCep(e.target.value) })}
                  inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" className={field} /></label>
              <div className="flex items-end pb-1 text-sm font-bold text-[var(--accent-deep)]" role="status">
                {editingQuote && editingQuote.kind !== "incomplete" && (
                  editingQuote.kind === "out_of_area"
                    ? `Fora da área (${kmText(editingQuote.distanceKm)})`
                    : `Taxa aqui: ${editingQuote.feeCents > 0 ? brl(editingQuote.feeCents) : "grátis"}`
                )}
              </div>
              {cepStatus !== "" && (
                <p role="status" className="text-xs font-semibold text-[var(--dim)] sm:col-span-3">
                  {cepStatus === "buscando" && "Buscando rua e bairro pelo CEP…"}
                  {cepStatus === "ok" && "Rua e bairro preenchidos pelo CEP — confira e informe o número."}
                  {cepStatus === "falhou" && "Não foi possível buscar esse CEP agora — preencha rua e bairro manualmente."}
                </p>
              )}
              <label className="text-sm font-semibold sm:col-span-2">Rua / Avenida
                <input aria-label="Rua do endereço salvo" value={editing.street}
                  onChange={(e) => setEditing({ ...editing, street: e.target.value })}
                  placeholder="Ex.: Av. Francisco Monteiro" className={field} /></label>
              <label className="text-sm font-semibold">Número
                <input aria-label="Número do endereço salvo" value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                  placeholder="924" className={field} /></label>
              <label className="text-sm font-semibold">Bairro
                <input aria-label="Bairro do endereço salvo" value={editing.neighborhood}
                  onChange={(e) => setEditing({ ...editing, neighborhood: e.target.value })}
                  placeholder="Centro" className={field} /></label>
              <label className="text-sm font-semibold">Complemento
                <input aria-label="Complemento do endereço salvo" value={editing.complement}
                  onChange={(e) => setEditing({ ...editing, complement: e.target.value })}
                  placeholder="Apto, bloco…" className={field} /></label>
              <label className="text-sm font-semibold">Ponto de referência
                <input aria-label="Referência do endereço salvo" value={editing.reference}
                  onChange={(e) => setEditing({ ...editing, reference: e.target.value })}
                  placeholder="Perto de…" className={field} /></label>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="submit" className="min-h-12 flex-1 rounded-2xl bg-[var(--accent)] px-6 py-3 font-extrabold text-white">
                Salvar endereço
              </button>
              <button type="button" onClick={() => setEditing(null)}
                className="min-h-12 rounded-2xl border border-[var(--border)] px-6 py-3 font-bold">
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setEditing(emptyAddress())}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[var(--accent)] px-5 py-2.5 font-extrabold text-[var(--accent)]">
            <FlatIcon name="plus" className="h-[18px] w-[18px]" /> Adicionar endereço
          </button>
        )}

        <h3 className="mt-7 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-extrabold">
          <FlatIcon name="receiptCheck" className="h-5 w-5 text-[var(--accent)]" /> Meus pedidos
        </h3>
        {account.orders.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Você ainda não pediu logado. Quando fizer um pedido, ele fica aqui para acompanhar
            o status e repetir com um toque.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {account.orders.map((o) => (
              <li key={o.orderId} className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold">
                    Pedido nº {o.orderId}
                    <span className="ml-2 text-sm font-semibold text-[var(--dim)]">
                      {new Date(o.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      {" · "}{o.fulfillment === "entrega" ? "Entrega" : "Retirada"}
                    </span>
                  </p>
                  <SavedOrderStatus saved={o} />
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
                  {o.lines.map((l) => `${l.qty}x ${l.name}`).join(" · ")}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-extrabold text-[var(--accent)]">
                    {brl(o.totalCents)}
                    {(o.hasUnpriced || o.lines.some((l) => l.unitPriceCents === 0)) && (
                      <span className="block text-xs font-bold text-[#92400e]">total parcial — loja confirma o valor final</span>
                    )}
                  </p>
                  <button type="button"
                    onClick={() => {
                      const note = onRepeat(o);
                      if (note) setNotice(note);
                    }}
                    aria-label={`Repetir pedido ${o.orderId}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-extrabold text-white">
                    <FlatIcon name="refresh" className="h-4 w-4" /> Repetir pedido
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <button type="button" onClick={onLogout}
          className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] px-5 py-2.5 font-extrabold text-[var(--dim)]">
          <FlatIcon name="logOut" className="h-[18px] w-[18px]" /> Sair da conta
        </button>
        <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
          Demonstração: sua conta fica salva neste aparelho; na versão final, o login Google (OAuth)
          guarda seus dados na sua conta de verdade.
        </p>
      </div>
    </div>
  );
}

/* ---------------- Acessos internos: Admin (dono) x Cozinha/Atendente ---------------- */

const DEMO_LOGINS: Record<AccessRole, { user: string; password: string }> = {
  admin: { user: "dono", password: "admin" },
  cozinha: { user: "equipe", password: "cozinha" },
};

function AccessScreen({ settings, initialRole, onBack, onPickRole, onEnter }: {
  settings: Settings;
  initialRole: AccessRole;
  onBack: () => void;
  onPickRole: (role: AccessRole) => void;
  onEnter: (role: AccessRole) => void;
}) {
  const [role, setRole] = useState<AccessRole>(initialRole);
  // Login de demonstração já preenchido: é só tocar em Entrar.
  const [user, setUser] = useState(DEMO_LOGINS[initialRole].user);
  const [password, setPassword] = useState(DEMO_LOGINS[initialRole].password);
  const [error, setError] = useState("");
  const demo = DEMO_LOGINS[role];
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";

  const pickRole = (r: AccessRole) => {
    setRole(r);
    setUser(DEMO_LOGINS[r].user);
    setPassword(DEMO_LOGINS[r].password);
    setError("");
    // Mantém o endereço em sincronia (#admin / #cozinha); se já estiver
    // logado naquele perfil, entra direto no painel.
    onPickRole(r);
  };

  const submit = () => {
    const u = user.trim().toLowerCase();
    const pw = password.trim().toLowerCase();
    /* Sessões separadas: o login precisa ser do perfil escolhido. Estar
       logado no Admin não abre a Cozinha (e vice-versa) sem o login dela. */
    if (DEMO_LOGINS[role].user === u && DEMO_LOGINS[role].password === pw) {
      setError("");
      onEnter(role);
    } else {
      setError(role === "admin"
        ? "Login do Admin incorreto. A Cozinha tem login próprio — escolha o perfil dela acima."
        : "Login da Cozinha incorreto. O Admin tem login próprio — escolha o perfil dele acima.");
    }
  };

  const profiles: { role: AccessRole; icon: IconName; title: string; detail: string }[] = [
    {
      role: "admin", icon: "shield", title: "Admin — dono da loja",
      detail: "Preços, cardápio, configurações, chave Pix e dashboard de vendas.",
    },
    {
      role: "cozinha", icon: "chefHat", title: "Cozinha e atendente",
      detail: "Só a fila de pedidos e o avanço de status, com som de alerta.",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <header className="mt-4 rounded-3xl bg-[var(--accent)] p-5 text-white sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <DeliLogo variant="plain" className="h-12" />
          <button type="button" onClick={onBack} className="rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-[var(--accent-deep)]">Ver cardápio</button>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <StoreAvatar settings={settings} className="h-14 w-14 shrink-0 text-xl" />
          <div className="min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight tracking-tight">Acesso da loja</h1>
            <p className="truncate text-sm text-white/85">{settings.name}</p>
          </div>
        </div>
      </header>

      <form className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">Quem está entrando?</h2>
        <div className="mt-3 grid gap-2.5" role="radiogroup" aria-label="Escolher perfil de acesso">
          {profiles.map((p) => (
            <button key={p.role} type="button" role="radio" aria-checked={role === p.role}
              onClick={() => pickRole(p.role)}
              className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left ${role === p.role ? "border-[var(--accent)] bg-[var(--accent-soft)]/50" : "border-[var(--border)]"}`}>
              <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${role === p.role ? "bg-[var(--accent)] text-white" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>
                <FlatIcon name={p.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{p.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{p.detail}</span>
              </span>
              <span aria-hidden className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${role === p.role ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-transparent"}`}>
                <FlatIcon name="check" className="h-3.5 w-3.5" />
              </span>
            </button>
          ))}
        </div>

        <label className="mt-5 block text-sm font-semibold">Usuário
          <input aria-label="Usuário de acesso" value={user} onChange={(e) => { setUser(e.target.value); setError(""); }}
            autoComplete="username" placeholder={demo.user} className={field} />
        </label>
        <label className="mt-3 block text-sm font-semibold">Senha
          <input aria-label="Senha de acesso" type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }}
            autoComplete="current-password" placeholder="••••••" className={field} />
        </label>
        {error && <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">{error}</p>}
        <button type="submit" className="mt-4 w-full rounded-2xl bg-[var(--accent)] px-6 py-4 text-lg font-extrabold text-[var(--on-accent)]">
          Entrar {role === "admin" ? "no Admin" : "na Cozinha"}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-[var(--dim)]">
          Demonstração: usuário <strong className="font-mono">{demo.user}</strong> · senha{" "}
          <strong className="font-mono">{demo.password}</strong> (já preenchidos). Acesso direto pelos
          endereços <span className="font-mono">#admin</span> e{" "}
          <span className="font-mono">#cozinha</span>; na versão final, cada perfil entra pelo seu link
          com login real no servidor.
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
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--accent)" />
      <header className="mt-4 rounded-3xl bg-[var(--accent)] p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <DeliLogo variant="plain" className="h-12" />
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight">Cozinha e atendente</h1>
              <p className="text-sm text-white/85">{settings.name} · fila de pedidos</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onBack} className="rounded-full border border-white/40 px-4 py-2.5 text-sm font-bold text-white">Ver cardápio</button>
            <button type="button" onClick={onLogout} className="rounded-full bg-white px-4 py-2.5 text-sm font-extrabold text-[var(--accent-deep)]">Sair</button>
          </div>
        </div>
      </header>
      {/* Som grande e óbvio no topo da fila — sem barra fixa cobrindo os
          cartões ao rolar. */}
      <div className="mt-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <SoundControls soundOn={soundOn} onToggle={setSoundOn} />
      </div>
      {isOwner && settings.demoOrderCount > 0 && (
        <p role="status" className="mt-3 flex flex-wrap items-center gap-2 rounded-3xl border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3 text-sm font-semibold text-[var(--accent-deep)]">
          <DemoBadge />
          Modo demonstração ativo: {settings.demoOrderCount} pedidos fictícios no sistema para
          apresentação. Os da fila levam o selo “Demonstração” — gerar/limpar é só no Admin do dono.
        </p>
      )}

      {lastNewOrder && (
        <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 p-4"
          style={{ borderColor: STATUS_COLORS.recebido.solid, backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
          <p className="font-extrabold">
            Pedido novo nº {lastNewOrder.id} · {lastNewOrder.lines.reduce((a, l) => a + l.qty, 0)} itens ·{" "}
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
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold ${filter === s ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.solid }} />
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
            Demonstração: a fila real, com dados dos clientes, só abre para o dono neste protótipo. Na versão
            final, o login da equipe é verificado no servidor e abre esta fila no endereço #cozinha.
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
          <>
          {visible.length > 60 && (
            <p className="mt-4 text-sm font-semibold text-[var(--dim)]">
              Mostrando os 60 pedidos mais recentes de {visible.length} neste filtro — use os filtros de status para detalhar.
            </p>
          )}
          <ul className="mt-5 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.slice(0, 60).map((o) => {
              const c = STATUS_COLORS[o.status];
              const next = nextStatusOf(o);
              const isNew = lastNewOrder?.id === o.id;
              return (
                <li key={o.id} className={`overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg)] ${isNew ? "new-order-pulse" : ""}`}
                  style={{ boxShadow: isNew ? `0 0 0 4px ${c.soft}` : undefined }}>
                  <div className="h-2" style={{ backgroundColor: c.solid }} aria-hidden />
                  <div className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-[family-name:var(--font-display)] text-xl font-bold">
                        Pedido nº {o.id}
                        {o.isDemo && <span className="ml-2"><DemoBadge /></span>}
                        <span className="ml-2 text-sm font-semibold text-[var(--dim)]">
                          {new Date(o.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className={`ml-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 align-middle text-[13px] font-extrabold ${
                          Date.now() - o.createdAt > 40 * 60000
                            ? "bg-[#fee2e2] text-[#991b1b]"
                            : Date.now() - o.createdAt > 20 * 60000
                              ? "bg-[#fef3c7] text-[#92400e]"
                              : "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
                        }`}>
                          <FlatIcon name="clock" className="h-4 w-4" /> esperando {elapsed(o.createdAt)}
                        </span>
                      </p>
                      <StatusBadge status={o.status} fulfillment={o.fulfillment} />
                    </div>
                    <div className="mt-3">
                      <OrderTimeline status={o.status} fulfillment={o.fulfillment} />
                    </div>
                    {/* Cozinha vê só o necessário para preparar: tipo do
                        pedido, itens, observações e status. Telefone,
                        endereço e pagamento ficam na expedição (Admin). */}
                    <p className="mt-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold text-white"
                        style={{ backgroundColor: c.solid }}>
                        <FlatIcon name={o.fulfillment === "entrega" ? "bike" : "store"} className="h-4 w-4" />
                        {o.fulfillment === "entrega" ? "Entrega" : "Retirada na loja (balcão)"}
                      </span>
                    </p>
                    <ul className="mt-3 space-y-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-[15px]">
                      {o.lines.map((l, i) => (
                        <li key={i} className="font-semibold">
                          {l.qty}x {l.name}
                          {l.unitPriceCents === 0 && (
                            <span className="ml-2 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[11px] font-extrabold text-[#92400e]">
                              preço a confirmar
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                    {o.hasUnpriced && <div className="mt-2"><PartialTotalWarning compact /></div>}
                    {o.notes && (
                      <p className="mt-2 rounded-2xl p-3 text-sm font-bold"
                        style={{ backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
                        Observação: {o.notes}
                      </p>
                    )}
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      {next && (
                        <button type="button" disabled={updateStatus.isPending}
                          onClick={() => updateStatus.mutate({ orderId: o.id, status: next })}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                          style={{ backgroundColor: STATUS_COLORS[next].solid }}>
                          <FlatIcon name={STATUS_ICONS[next]} className="h-[18px] w-[18px]" />
                          Avançar: {statusLabel(next, o.fulfillment)}
                        </button>
                      )}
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
          </>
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
  /* O patrocinador pode mudar no servidor com o Admin aberto (gerar/limpar
     o Modo demonstração insere/remove o fictício): se o dono não mexeu nos
     campos do patrocinador, o formulário acompanha o servidor — senão um
     "Salvar alterações" com o formulário velho apagaria o fictício ou
     ressuscitaria um patrocinador já removido. Edição não salva do dono
     nunca é descartada. */
  const prevSponsorRef = useRef({
    sponsorEnabled: settings.sponsorEnabled,
    sponsorName: settings.sponsorName,
    sponsorText: settings.sponsorText,
    sponsorImageUrl: settings.sponsorImageUrl,
    sponsorLinkKind: settings.sponsorLinkKind,
    sponsorLink: settings.sponsorLink,
  });
  useEffect(() => {
    const prev = prevSponsorRef.current;
    const next = {
      sponsorEnabled: settings.sponsorEnabled,
      sponsorName: settings.sponsorName,
      sponsorText: settings.sponsorText,
      sponsorImageUrl: settings.sponsorImageUrl,
      sponsorLinkKind: settings.sponsorLinkKind,
      sponsorLink: settings.sponsorLink,
    };
    prevSponsorRef.current = next;
    setForm((f) => {
      const untouched = f.sponsorEnabled === prev.sponsorEnabled
        && f.sponsorName === prev.sponsorName
        && f.sponsorText === prev.sponsorText
        && f.sponsorImageUrl === prev.sponsorImageUrl
        && f.sponsorLinkKind === prev.sponsorLinkKind
        && f.sponsorLink === prev.sponsorLink;
      return untouched ? { ...f, ...next } : f;
    });
  }, [
    settings.sponsorEnabled, settings.sponsorName, settings.sponsorText,
    settings.sponsorImageUrl, settings.sponsorLinkKind, settings.sponsorLink,
  ]);
  const [deliveryFee, setDeliveryFee] = useState(fromCents(settings.deliveryFeeCents));
  const [deliveryPerKm, setDeliveryPerKm] = useState(fromCents(settings.deliveryPerKmCents));
  const [deliveryMaxKm, setDeliveryMaxKm] = useState(
    settings.deliveryMaxKm > 0 ? String(settings.deliveryMaxKm).replace(".", ",") : "",
  );
  const [freeDeliveryAbove, setFreeDeliveryAbove] = useState(fromCents(settings.freeDeliveryAboveCents));
  const [bannerPrice, setBannerPrice] = useState(fromCents(settings.bannerPriceCents));
  const [testCep, setTestCep] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [tab, setTab] = useState<"pedidos" | "relatorios" | "cardapio" | "loja">("pedidos");

  const saveItem = useMutation({
    mutationFn: (d: Draft) => api.saveItem({
      id: d.id, name: d.name, description: d.description, category: d.category,
      priceCents: toCents(d.price), promoPriceCents: d.promoPrice.trim() ? toCents(d.promoPrice) : null,
      badge: d.badge, imageKey: d.imageKey, imageUrl: d.imageUrl,
      available: d.available, featured: d.featured, sortOrder: d.sortOrder,
    }),
    onSuccess: () => { setDraft(null); setNotice("Alteração salva. O catálogo já está atualizado."); },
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
    mutationFn: () => {
      const { hasPix: _hasPix, deliveryConfigIsExample: _isExample, sponsorClicks: _clicks, sponsorLastClickAt: _lastClick, dailyGoalCents: _goal, dailyGoalIsExample: _goalExample, demoOrderCount: _demoCount, ...rest } = form;
      return api.saveSettings({
        ...rest,
        deliveryFeeCents: toCents(deliveryFee),
        deliveryPerKmCents: toCents(deliveryPerKm),
        deliveryMaxKm: parseFloat(deliveryMaxKm.replace(",", ".")) || 0,
        freeDeliveryAboveCents: toCents(freeDeliveryAbove),
        bannerPriceCents: toCents(bannerPrice),
      });
    },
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
      setNotice("Logo enviada removida. O topo do cardápio voltou a mostrar a logo oficial do Espaço Di Roma.");
    },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });

  const uploadBanner = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadImage({ dataBase64, mimeType });
    },
    onSuccess: ({ url }) => {
      setForm((f) => ({ ...f, bannerImageUrl: url }));
      setNotice("Imagem do banner enviada. Toque em Salvar alterações para ela aparecer no catálogo.");
    },
    onError: (e) => setNotice(e.message),
  });
  const uploadPromoBanner = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadImage({ dataBase64, mimeType });
    },
    onSuccess: ({ url }) => {
      setForm((f) => ({ ...f, promoBannerImageUrl: url }));
      setNotice("Imagem da promoção enviada. Toque em Salvar alterações para ela aparecer no catálogo.");
    },
    onError: (e) => setNotice(e.message),
  });
  const uploadSponsor = useMutation({
    mutationFn: async (file: File) => {
      const { dataBase64, mimeType } = await fileToBase64(file);
      return api.uploadImage({ dataBase64, mimeType });
    },
    onSuccess: ({ url }) => {
      setForm((f) => ({ ...f, sponsorImageUrl: url }));
      setNotice("Imagem do patrocinador enviada. Toque em Salvar alterações para ela aparecer no catálogo.");
    },
    onError: (e) => setNotice(e.message),
  });
  const [confirmResetClicks, setConfirmResetClicks] = useState(false);
  const resetClicks = useMutation({
    mutationFn: () => api.resetSponsorClicks({}),
    onSuccess: () => {
      setConfirmResetClicks(false);
      setNotice("Contagem de cliques do patrocinador zerada.");
    },
    onError: (e) => setNotice(e.message),
    onSettled: invalidate,
  });

  const visible = items.filter((i) => !adminSearch || norm(i.name).includes(norm(adminSearch)));
  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";

  const promoItemAdmin = promoBannerItem(items);
  const tabs = ([["pedidos", "dashboard", "Pedidos e vendas"], ["relatorios", "chart", "Relatórios"], ["cardapio", "utensils", "Cardápio"], ["loja", "store", "Loja e pagamentos"]] as const);
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-3xl bg-[var(--accent)] p-5 text-white lg:sticky lg:top-4">
          <DeliLogo variant="plain" className="h-16" />
          <p className="mt-3 font-mono text-xs font-bold uppercase tracking-wide text-white/85">Acesso do dono · #admin</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">Admin — dono da loja</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-white/85">
            Dashboard de vendas, relatórios financeiros, cardápio, configurações e chave Pix — só o dono.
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

      {tab === "pedidos" && <OrdersDashboard settings={settings} isOwner={isOwner} onOpenReports={() => setTab("relatorios")} />}

      {tab === "relatorios" && <Reports settings={settings} isOwner={isOwner} />}

      {tab === "cardapio" && (
      <section aria-label="Itens do cardápio" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Cardápio ({items.length} itens)</h2>
          <button type="button" onClick={() => setDraft(emptyDraft(items.length + 1))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)]">
            <FlatIcon name="plus" className="h-[18px] w-[18px]" /> Novo item
          </button>
        </div>
        <div className="relative mt-4">
          <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--dim)]">
            <FlatIcon name="search" className="h-5 w-5" />
          </span>
          <input aria-label="Buscar item para editar" value={adminSearch} onChange={(e) => setAdminSearch(e.target.value)}
            placeholder="Buscar item para editar…" style={{ paddingLeft: "3rem" }} className={`${field} mt-0 pl-12`} />
        </div>

        {Array.from(new Set(visible.map((i) => i.category))).map((cat) => (
          <div key={cat} className="mt-6">
            <h3 className="flex items-baseline gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
              {cat}
              <span className="text-sm font-semibold text-[var(--dim)]">
                {visible.filter((i) => i.category === cat).length} itens
              </span>
            </h3>
            <ul className="mt-2 divide-y divide-[var(--border)]">
              {visible.filter((i) => i.category === cat).map((i) => {
                const img = itemImage(i);
                return (
                  <li key={i.id} className="py-3">
                    {/* Celular: nome inteiro e preço sem quebra em cima,
                        ações em linha própria embaixo — nada truncado. */}
                    <div className="flex items-center gap-3">
                      {img ? (
                        <img src={img} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" loading="lazy" />
                      ) : (
                        <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)] font-[family-name:var(--font-display)] text-2xl font-black text-[var(--accent)]">
                          {displayName(i.name).charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug">{displayName(i.name)}</p>
                        <p className="mt-0.5 text-sm text-[var(--dim)]">
                          <span className="whitespace-nowrap font-bold text-[var(--text)]">
                            {priceOf(i) > 0 ? brl(priceOf(i)) : "Preço a confirmar"}
                          </span>
                          {i.promoPriceCents != null && (
                            <span className="whitespace-nowrap"> (promo, de {brl(i.priceCents)})</span>
                          )}
                          {!i.available && <span className="font-bold text-[var(--accent)]"> · esgotado hoje</span>}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 pl-[68px]">
                      <span className="inline-flex items-center gap-2">
                        <button type="button" role="switch" aria-checked={i.available}
                          aria-label={`${displayName(i.name)} disponível`}
                          disabled={saveItem.isPending}
                          onClick={() => saveItem.mutate({
                            id: i.id, name: i.name, description: i.description, category: i.category,
                            price: fromCents(i.priceCents), promoPrice: fromCents(i.promoPriceCents),
                            badge: i.badge, imageKey: i.imageKey, imageUrl: i.imageUrl,
                            available: !i.available, featured: i.featured, sortOrder: i.sortOrder,
                          })}
                          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${i.available ? "bg-[var(--green)]" : "bg-[#d8d2da]"}`}>
                          <span aria-hidden className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${i.available ? "left-7" : "left-1"}`} />
                        </button>
                        <span className="text-xs font-bold text-[var(--dim)]">
                          {i.available ? "Disponível" : "Esgotado"}
                        </span>
                      </span>
                      {confirmDelete === i.id ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                          <button type="button" onClick={() => deleteItem.mutate(i.id)}
                            aria-label={`Confirmar exclusão de ${displayName(i.name)}`}
                            className="min-h-11 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)]">Excluir mesmo</button>
                          <button type="button" onClick={() => setConfirmDelete(null)}
                            className="min-h-11 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold">Voltar</button>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <button type="button" aria-label={`Editar ${displayName(i.name)}`}
                            onClick={() => setDraft({ id: i.id, name: displayName(i.name), description: displayDescription(i.description), category: i.category, price: fromCents(i.priceCents), promoPrice: fromCents(i.promoPriceCents), badge: norm(i.badge) === "8 fatias" ? "" : i.badge, imageKey: i.imageKey || (NAME_IMAGE_KEYS[norm(i.name)] ?? ""), imageUrl: i.imageUrl, available: i.available, featured: i.featured, sortOrder: i.sortOrder })}
                            className="min-h-11 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold">Editar</button>
                          <button type="button" aria-label={`Excluir ${displayName(i.name)}`} onClick={() => setConfirmDelete(i.id)}
                            className="min-h-11 rounded-full px-2.5 py-2 text-[13px] font-semibold text-[var(--dim)] hover:text-[var(--accent)]">Excluir</button>
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {visible.length === 0 && <p className="py-8 text-center text-[var(--dim)]">Nenhum item com esse nome.</p>}
      </section>
      )}

      {draft && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/45 sm:items-center sm:justify-center"
          role="dialog" aria-modal="true" aria-label={draft.id ? `Editar ${draft.name}` : "Novo item"}>
          <form className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-8 pt-6 sm:max-w-2xl sm:rounded-[28px] sm:p-6 sm:pb-8"
            onSubmit={(e) => { e.preventDefault(); if (!draft.name.trim()) { setNotice("Informe o nome do item."); return; } saveItem.mutate(draft); }}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
                {draft.id ? `Editar: ${draft.name}` : "Novo item"}
              </h3>
              <button type="button" onClick={() => setDraft(null)} aria-label="Fechar edição"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)]">
                <FlatIcon name="x" className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Nome
                <input aria-label="Nome do item" {...FIELDS.saveItem.name} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={field} placeholder="Ex.: Pizza de frango com catupiry" /></label>
              <label className="text-sm font-semibold">Categoria
                <input aria-label="Categoria do item" {...FIELDS.saveItem.category} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={field} list="categorias" />
                <datalist id="categorias">{Array.from(new Set(items.map((i) => i.category))).map((c) => <option key={c} value={c} />)}</datalist></label>
              <label className="text-sm font-semibold sm:col-span-2">Descrição
                <textarea aria-label="Descrição do item" {...FIELDS.saveItem.description} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} rows={2} className={field} placeholder="Ingredientes e detalhes…" /></label>
              <label className="text-sm font-semibold">Preço (R$) — vazio = preço a confirmar
                <input aria-label="Preço do item" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} inputMode="decimal" className={field} placeholder="0,00" /></label>
              <label className="text-sm font-semibold">Preço promocional (R$)
                <input aria-label="Preço promocional do item" value={draft.promoPrice} onChange={(e) => setDraft({ ...draft, promoPrice: e.target.value })} inputMode="decimal" className={field} placeholder="0,00" /></label>
              <label className="text-sm font-semibold sm:col-span-2">Selo de diferencial (ex.: Promoção do dia, Calzone grátis)
                <input aria-label="Selo do item" {...FIELDS.saveItem.badge} value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value })} className={field} placeholder="Deixe vazio se não houver diferencial" /></label>
            </div>

            <fieldset className="mt-5 rounded-2xl border border-[var(--border)] p-4">
              <legend className="px-1.5 text-sm font-extrabold">Foto do item</legend>
              <div className="flex items-center gap-4">
                {(draft.imageUrl || IMAGES[draft.imageKey]) ? (
                  <img src={draft.imageUrl || IMAGES[draft.imageKey]} alt="Prévia da foto do item"
                    className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span aria-hidden className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] font-[family-name:var(--font-display)] text-4xl font-black text-[var(--accent)]">
                    {(draft.name || "?").charAt(0)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <label className="block text-sm font-semibold">Enviar foto própria (JPG, PNG ou WEBP)
                    <input aria-label="Enviar foto do item" type="file" accept="image/jpeg,image/png,image/webp" className={field}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); e.target.value = ""; }} /></label>
                  {upload.isPending && <p className="mt-1.5 text-sm font-semibold text-[var(--dim)]">Enviando foto…</p>}
                  {draft.imageUrl && (
                    <button type="button" onClick={() => setDraft({ ...draft, imageUrl: "" })}
                      className="mt-1.5 text-sm font-bold text-[var(--accent)] underline">Remover foto enviada</button>
                  )}
                </div>
              </div>
              <p className="mt-4 text-sm font-semibold">…ou escolha uma foto do catálogo</p>
              <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-8" role="group" aria-label="Fotos do catálogo">
                {Object.entries(IMAGES).map(([k, src]) => (
                  <button key={k} type="button" aria-pressed={!draft.imageUrl && draft.imageKey === k}
                    aria-label={`Usar foto: ${IMAGE_LABELS[k] ?? k}`}
                    title={IMAGE_LABELS[k] ?? k}
                    onClick={() => setDraft({ ...draft, imageKey: k, imageUrl: "" })}
                    className={`overflow-hidden rounded-xl border-[3px] ${!draft.imageUrl && draft.imageKey === k ? "border-[var(--accent)]" : "border-transparent"}`}>
                    <img src={src} alt="" className="aspect-square w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-bold text-[var(--dim)]">…ou colar o endereço (URL) de uma foto</summary>
                <input aria-label="URL da foto do item" {...FIELDS.saveItem.imageUrl} value={draft.imageUrl}
                  onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })} className={field} placeholder="https://…" />
              </details>
            </fieldset>

            <div className="mt-4 flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={draft.available} onChange={(e) => setDraft({ ...draft, available: e.target.checked })} className="h-5 w-5 accent-[#c2184f]" />
                Disponível (desmarque = esgotado)</label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} className="h-5 w-5 accent-[#c2184f]" />
                Destaque</label>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="submit" disabled={saveItem.isPending}
                className="min-h-12 flex-1 rounded-2xl bg-[var(--accent)] px-6 py-3.5 font-extrabold text-[var(--on-accent)] disabled:opacity-60">
                {saveItem.isPending ? "Salvando…" : "Salvar item"}</button>
              <button type="button" onClick={() => setDraft(null)}
                className="min-h-12 rounded-2xl border border-[var(--border)] px-6 py-3.5 font-bold">Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {tab === "loja" && (
      <section aria-label="Textos da loja" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Textos, contatos e pagamentos</h2>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); saveSettings.mutate(); }}>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Logo da loja</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              A logo oficial do Espaço Di Roma já é o avatar padrão no topo do cardápio, ao lado do nome.
              Envie outra logo ou foto de avatar para substituir quando quiser; ao remover a enviada,
              o topo volta para a logo oficial. Prefira uma imagem quadrada (JPG, PNG ou WEBP).
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <StoreAvatar settings={form} className="h-20 w-20 shrink-0 text-3xl" />
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-semibold">
                  {form.logoUrl ? "Trocar a logo" : "Enviar outra logo"}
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
                    {removeLogo.isPending ? "Removendo…" : "Remover logo enviada"}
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
            </div>
            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <h4 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-base font-extrabold">
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <FlatIcon name="bike" className="h-[18px] w-[18px]" />
                </span>
                Taxa de entrega calculada pelo CEP
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
                No checkout, o cliente informa o CEP e o sistema calcula a taxa na hora:
                taxa base + valor por km, com a distância estimada entre o CEP da loja e o do cliente.
                {settings.deliveryConfigIsExample && (
                  <> <strong className="text-[var(--accent)]">Os valores abaixo são de exemplo, para demonstração</strong> —
                  ajuste para os da sua loja e salve.</>
                )}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">CEP da loja
                  <input aria-label="CEP da loja" {...FIELDS.saveSettings.storeCep} value={form.storeCep}
                    onChange={(e) => setForm({ ...form, storeCep: formatCep(e.target.value) })}
                    inputMode="numeric" autoComplete="postal-code" className={field} placeholder="00000-000" /></label>
                <label className="text-sm font-semibold">Taxa base de entrega (R$)
                  <input aria-label="Taxa base de entrega" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} inputMode="decimal" className={field} placeholder="Ex.: 5,00" /></label>
                <label className="text-sm font-semibold">Valor por km (R$)
                  <input aria-label="Valor por km da entrega" value={deliveryPerKm} onChange={(e) => setDeliveryPerKm(e.target.value)} inputMode="decimal" className={field} placeholder="Ex.: 1,00" /></label>
                <label className="text-sm font-semibold">Distância máxima de entrega (km) — vazio = sem limite
                  <input aria-label="Distância máxima de entrega em km" value={deliveryMaxKm} onChange={(e) => setDeliveryMaxKm(e.target.value)} inputMode="decimal" className={field} placeholder="Ex.: 12" /></label>
                <label className="text-sm font-semibold sm:col-span-2">Frete grátis em pedidos a partir de (R$) — vazio = sem frete grátis
                  <input aria-label="Frete grátis a partir de" value={freeDeliveryAbove} onChange={(e) => setFreeDeliveryAbove(e.target.value)} inputMode="decimal" className={field} placeholder="Ex.: 120,00" /></label>
              </div>
              <div className="mt-4 rounded-2xl bg-[var(--accent-soft)] p-3.5">
                <label className="block text-sm font-semibold text-[var(--accent-deep)]">Simular: CEP de um cliente
                  <input aria-label="Simular taxa para um CEP" value={testCep}
                    onChange={(e) => setTestCep(formatCep(e.target.value))}
                    inputMode="numeric" placeholder="00000-000" className={field} /></label>
                {cepDigits(testCep).length === 8 && (() => {
                  const sim = quoteDelivery(
                    {
                      ...settings,
                      storeCep: form.storeCep,
                      deliveryFeeCents: toCents(deliveryFee),
                      deliveryPerKmCents: toCents(deliveryPerKm),
                      deliveryMaxKm: parseFloat(deliveryMaxKm.replace(",", ".")) || 0,
                      freeDeliveryAboveCents: toCents(freeDeliveryAbove),
                    },
                    testCep,
                    0,
                  );
                  return (
                    <p role="status" className="mt-2 text-sm font-bold text-[var(--accent-deep)]">
                      {sim.kind === "out_of_area"
                        ? sim.note
                        : `Taxa para ${formatCep(testCep)}: ${sim.feeCents > 0 ? brl(sim.feeCents) : "grátis"} — ${sim.note}`}
                    </p>
                  );
                })()}
                <p className="mt-2 text-xs leading-relaxed text-[var(--accent-deep)]">
                  Nesta demonstração a distância é estimada pelo CEP; na versão final, a consulta de
                  CEP e distância é real. Retirada na loja nunca tem taxa.
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Banner do rodízio presencial</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              O rodízio <strong className="text-[var(--text)]">não é vendido pelo sistema</strong> — é só para quem
              chega no local. Por isso ele não fica no cardápio nem entra no carrinho: aparece como o primeiro
              banner do carrossel no topo do catálogo, clicável para o cliente reservar pelo WhatsApp da loja.
              Desligue o banner se a sua loja não tiver rodízio.
            </p>
            <label className="mt-3 flex items-center gap-2.5 text-sm font-bold">
              <input type="checkbox" aria-label="Mostrar o banner do rodízio no catálogo" checked={form.bannerEnabled}
                onChange={(e) => setForm({ ...form, bannerEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#c2184f]" />
              Mostrar o banner do rodízio no catálogo
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Título do banner
                <input aria-label="Título do banner do rodízio" {...FIELDS.saveSettings.bannerTitle}
                  value={form.bannerTitle} onChange={(e) => setForm({ ...form, bannerTitle: e.target.value })}
                  className={field} placeholder="Ex.: Rodízio presencial" /></label>
              <label className="text-sm font-semibold">Preço do rodízio completo (R$) — vazio = não mostrar preço
                <input aria-label="Preço do rodízio" value={bannerPrice}
                  onChange={(e) => setBannerPrice(e.target.value)} inputMode="decimal"
                  className={field} placeholder="Ex.: 64,90" /></label>
              <label className="text-sm font-semibold sm:col-span-2">Texto do banner
                <textarea aria-label="Texto do banner do rodízio" {...FIELDS.saveSettings.bannerText}
                  value={form.bannerText} onChange={(e) => setForm({ ...form, bannerText: e.target.value })}
                  rows={3} className={field}
                  placeholder="Ex.: Pizzas salgadas e doces à vontade, com refrigerante e água inclusos. Só no local — reserve pelo WhatsApp!" /></label>
              <label className="text-sm font-semibold sm:col-span-2">WhatsApp de reserva do rodízio (com DDD) — vazio = WhatsApp principal da loja
                <input aria-label="WhatsApp de reserva do rodízio" {...FIELDS.saveSettings.bannerWhatsapp}
                  value={form.bannerWhatsapp} onChange={(e) => setForm({ ...form, bannerWhatsapp: e.target.value })}
                  inputMode="tel" className={field} placeholder={`Ex.: ${form.whatsapp || "5511957805064"}`} /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <img src={form.bannerImageUrl || bannerRodizioImg} alt="Prévia da imagem do banner do rodízio"
                className="h-24 w-40 shrink-0 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-semibold">
                  {form.bannerImageUrl ? "Trocar a imagem do banner" : "Enviar imagem própria do banner (opcional)"}
                  <input aria-label="Enviar imagem do banner do rodízio" type="file"
                    accept="image/jpeg,image/png,image/webp" className={field}
                    disabled={uploadBanner.isPending}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const f = e.target.files?.[0];
                      if (f) uploadBanner.mutate(f);
                      e.target.value = "";
                    }} />
                </label>
                {uploadBanner.isPending && <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Enviando imagem…</p>}
                {form.bannerImageUrl ? (
                  <button type="button" onClick={() => setForm({ ...form, bannerImageUrl: "" })}
                    className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                    Voltar à imagem padrão
                  </button>
                ) : (
                  <p className="mt-2 text-xs text-[var(--dim)]">
                    Sem imagem própria, o banner usa a foto padrão do sistema (várias pizzas sendo servidas na mesa).
                    Prefira uma imagem larga, horizontal.
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Banner da promoção do dia</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Segundo banner do carrossel no topo do catálogo. Ele usa o item da promoção do dia do cardápio
              {promoItemAdmin
                ? <> (hoje: <strong className="text-[var(--text)]">{displayName(promoItemAdmin?.name ?? "")}</strong>
                    {priceOf(promoItemAdmin) > 0 && <> por {brl(priceOf(promoItemAdmin))}</>})</>
                : <> — <strong className="text-[var(--accent)]">nenhum item de promoção disponível hoje, então o banner não aparece</strong></>}
              : o cliente toca em “Pedir a promoção” e o item entra direto no pedido. Título, texto e imagem
              próprios são opcionais; vazios, valem o nome, a descrição e a foto do item.
            </p>
            <label className="mt-3 flex items-center gap-2.5 text-sm font-bold">
              <input type="checkbox" aria-label="Mostrar o banner da promoção do dia no catálogo" checked={form.promoBannerEnabled}
                onChange={(e) => setForm({ ...form, promoBannerEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#c2184f]" />
              Mostrar o banner da promoção do dia no catálogo
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Título do banner (opcional)
                <input aria-label="Título do banner da promoção do dia" {...FIELDS.saveSettings.promoBannerTitle}
                  value={form.promoBannerTitle} onChange={(e) => setForm({ ...form, promoBannerTitle: e.target.value })}
                  className={field} placeholder={promoItemAdmin ? displayName(promoItemAdmin?.name ?? "") : "Ex.: Promoção do dia"} /></label>
              <label className="text-sm font-semibold">Texto do banner (opcional)
                <input aria-label="Texto do banner da promoção do dia" {...FIELDS.saveSettings.promoBannerText}
                  value={form.promoBannerText} onChange={(e) => setForm({ ...form, promoBannerText: e.target.value })}
                  className={field} placeholder="Vazio = descrição do item da promoção" /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <img src={form.promoBannerImageUrl || (promoItemAdmin ? itemImage(promoItemAdmin) : undefined) || promoDiaImg}
                alt="Prévia da imagem do banner da promoção do dia"
                className="h-24 w-40 shrink-0 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-semibold">
                  {form.promoBannerImageUrl ? "Trocar a imagem da promoção" : "Enviar imagem própria da promoção (opcional)"}
                  <input aria-label="Enviar imagem do banner da promoção do dia" type="file"
                    accept="image/jpeg,image/png,image/webp" className={field}
                    disabled={uploadPromoBanner.isPending}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPromoBanner.mutate(f);
                      e.target.value = "";
                    }} />
                </label>
                {uploadPromoBanner.isPending && <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Enviando imagem…</p>}
                {form.promoBannerImageUrl ? (
                  <button type="button" onClick={() => setForm({ ...form, promoBannerImageUrl: "" })}
                    className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                    Voltar à foto do item
                  </button>
                ) : (
                  <p className="mt-2 text-xs text-[var(--dim)]">
                    Sem imagem própria, o banner usa a foto do item da promoção do dia. Prefira uma imagem larga, horizontal.
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold">
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                <FlatIcon name="megaphone" className="h-[18px] w-[18px]" />
              </span>
              Patrocinador local
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              Um espaço só no carrossel do catálogo, identificado como <strong className="text-[var(--text)]">Publicidade</strong>,
              para um comércio vizinho que não concorre com a sua loja — farmácia, pet shop, academia, salão do bairro.
              Você aprova quem entra, pode desligar quando quiser e o banner leva para o WhatsApp ou o Instagram do
              patrocinador. <strong className="text-[var(--text)]">Sem patrocinador cadastrado e ligado, nada aparece
              para o cliente</strong> — nenhum “anuncie aqui” no catálogo. O destino pode ser WhatsApp, Instagram ou o site do patrocinador.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl bg-[var(--accent-soft)] p-4">
              <div>
                <p className="font-[family-name:var(--font-display)] text-4xl font-black leading-none text-[var(--accent)]">
                  {settings.sponsorClicks}
                </p>
                <p className="mt-1 text-[13px] font-extrabold uppercase tracking-wide text-[var(--accent-deep)]">
                  {settings.sponsorClicks === 1 ? "clique no banner" : "cliques no banner"}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--accent-deep)]">
                  {settings.sponsorLastClickAt
                    ? `Último clique em ${new Date(settings.sponsorLastClickAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}`
                    : "Nenhum clique ainda — mostre este número ao patrocinador para provar o valor do espaço."}
                </p>
              </div>
              <div className="ml-auto">
                {confirmResetClicks ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <button type="button" disabled={resetClicks.isPending} onClick={() => resetClicks.mutate()}
                      aria-label="Confirmar zerar a contagem de cliques do patrocinador"
                      className="min-h-11 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]">
                      {resetClicks.isPending ? "Zerando…" : "Zerar mesmo"}
                    </button>
                    <button type="button" onClick={() => setConfirmResetClicks(false)}
                      className="min-h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold">Voltar</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmResetClicks(true)}
                    aria-label="Zerar a contagem de cliques do patrocinador"
                    className="min-h-11 rounded-full border border-[var(--accent)]/50 bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                    Zerar contagem
                  </button>
                )}
              </div>
            </div>
            <label className="mt-3 flex items-center gap-2.5 text-sm font-bold">
              <input type="checkbox" aria-label="Mostrar o banner do patrocinador no catálogo" checked={form.sponsorEnabled}
                onChange={(e) => setForm({ ...form, sponsorEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#c2184f]" />
              Mostrar o banner do patrocinador no catálogo
            </label>
            {form.sponsorEnabled && (!form.sponsorName.trim() || !form.sponsorLink.trim()) && (
              <p role="status" className="mt-2 rounded-xl bg-[#fef3c7] p-3 text-sm font-bold text-[#92400e]">
                Para o banner aparecer, preencha o nome do patrocinador e o link (WhatsApp ou Instagram) e salve.
              </p>
            )}
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Nome do patrocinador
                <input aria-label="Nome do patrocinador" {...FIELDS.saveSettings.sponsorName}
                  value={form.sponsorName} onChange={(e) => setForm({ ...form, sponsorName: e.target.value })}
                  className={field} placeholder="Ex.: Farmácia do Bairro" /></label>
              <label className="text-sm font-semibold">Texto curto do anúncio (só aparece se não houver imagem)
                <input aria-label="Texto do anúncio do patrocinador" {...FIELDS.saveSettings.sponsorText}
                  value={form.sponsorText} onChange={(e) => setForm({ ...form, sponsorText: e.target.value })}
                  className={field} placeholder="Ex.: Entrega grátis no bairro, todos os dias até 22h" /></label>
              <label className="text-sm font-semibold">O banner leva para
                <select aria-label="Destino do link do patrocinador" value={form.sponsorLinkKind}
                  onChange={(e) => setForm({ ...form, sponsorLinkKind: e.target.value as Settings["sponsorLinkKind"] })}
                  className={field}>
                  <option value="whatsapp">WhatsApp do patrocinador</option>
                  <option value="instagram">Instagram do patrocinador</option>
                  <option value="site">Site do patrocinador</option>
                </select></label>
              <label className="text-sm font-semibold">
                {form.sponsorLinkKind === "whatsapp" ? "WhatsApp do patrocinador (com DDD)" : form.sponsorLinkKind === "site" ? "Site do patrocinador (endereço completo)" : "Instagram do patrocinador"}
                <input aria-label={form.sponsorLinkKind === "whatsapp" ? "WhatsApp do patrocinador" : form.sponsorLinkKind === "site" ? "Site do patrocinador" : "Instagram do patrocinador"}
                  {...FIELDS.saveSettings.sponsorLink}
                  value={form.sponsorLink} onChange={(e) => setForm({ ...form, sponsorLink: e.target.value })}
                  inputMode={form.sponsorLinkKind === "whatsapp" ? "tel" : "text"}
                  className={field}
                  placeholder={form.sponsorLinkKind === "whatsapp" ? "Ex.: 5511999999999" : form.sponsorLinkKind === "site" ? "Ex.: https://www.exemplo.com.br" : "Ex.: @farmaciadobairro"} /></label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {form.sponsorImageUrl ? (
                <img src={form.sponsorImageUrl} alt="Prévia da imagem do patrocinador"
                  className="aspect-[2/1] w-44 shrink-0 rounded-2xl border border-[var(--border)] bg-white object-contain" />
              ) : (
                <span aria-hidden className="grid h-24 w-40 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)]">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white font-[family-name:var(--font-display)] text-3xl font-black text-[var(--accent)]">
                    {form.sponsorName.trim().charAt(0).toUpperCase() || "P"}
                  </span>
                </span>
              )}
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-semibold">
                  {form.sponsorImageUrl ? "Trocar a imagem do patrocinador" : "Enviar imagem do patrocinador (opcional)"}
                  <input aria-label="Enviar imagem do patrocinador" type="file"
                    accept="image/jpeg,image/png,image/webp" className={field}
                    disabled={uploadSponsor.isPending}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const f = e.target.files?.[0];
                      if (f) uploadSponsor.mutate(f);
                      e.target.value = "";
                    }} />
                </label>
                {uploadSponsor.isPending && <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Enviando imagem…</p>}
                <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                  Tamanho recomendado da arte: <strong className="text-[var(--text)]">1600×800 px</strong> (proporção
                  2:1, larga e horizontal). A imagem aparece <strong className="text-[var(--text)]">completa</strong> no
                  catálogo, sem corte e sem nenhum texto por cima — nome, oferta e chamada devem estar na própria
                  arte, e o clique é na imagem inteira. Sem imagem, o banner mostra a inicial, o nome e o texto
                  cadastrados acima.
                </p>
                {form.sponsorImageUrl && (
                  <button type="button" onClick={() => setForm({ ...form, sponsorImageUrl: "" })}
                    className="mt-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
                    Remover imagem
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-[#1fa855] bg-[var(--bg)] p-4 sm:col-span-2">
            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold">Notificações no WhatsApp</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              O cliente nunca manda mensagem para a loja: o pedido cai no painel e é a loja que confirma
              no WhatsApp dele. Nesta demonstração o envio é com um toque, já preenchido; na versão final,
              a API oficial do WhatsApp Business envia automaticamente.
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

function OrdersDashboard({ settings, isOwner, onOpenReports }: { settings: Settings; isOwner: boolean; onOpenReports: () => void }) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "todos">("todos");
  const [soundOn, setSoundOn] = useState(false);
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  if (!isOwner) {
    return (
      <section aria-label="Dashboard de pedidos" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Dashboard de pedidos</h2>
        <p className="mt-2 leading-relaxed text-[var(--dim)]">
          Aqui o dono da pizzaria acompanha tudo que foi vendido pelo catálogo: total do dia e dos últimos 30 dias, ticket médio,
          sabores mais pedidos e cada pedido com cliente, endereço, forma de pagamento e status
          (aceito, em preparação, pronto, saiu para entrega, entregue — na retirada: pronto para retirada e retirado) — com botão para enviar a confirmação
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
  /* Janela móvel de 30 dias (incluindo hoje), igual ao "Mês" dos
     Relatórios — no dia 1º o mês corrente mostraria só hoje. */
  const last30Start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29).getTime();
  const todayOrders = valid.filter((o) => sameDay(o.createdAt));
  const monthOrders = valid.filter((o) => o.createdAt >= last30Start);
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
    ["chart", "Vendido nos últimos 30 dias", brl(soldMonth)],
    ["ticket", "Ticket médio (30 dias)", monthOrders.length ? brl(ticketMedio) : "—"],
    ["clipboard", "Pedidos em aberto", String(openOrders)],
  ];

  const storeWhatsApp = settings.notificationWhatsapp || settings.whatsapp;
  return (
    <div>
      <div className="mb-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <SoundControls soundOn={soundOn} onToggle={setSoundOn} />
        {lastNewOrder && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3.5"
            style={{ borderColor: STATUS_COLORS.recebido.solid, backgroundColor: STATUS_COLORS.recebido.soft, color: STATUS_COLORS.recebido.text }}>
            <p className="font-extrabold">Pedido novo nº {lastNewOrder.id} — {lastNewOrder.customerName}</p>
            <button type="button" onClick={clearLastNewOrder} className="rounded-full px-4 py-2 text-sm font-extrabold text-white"
              style={{ backgroundColor: STATUS_COLORS.recebido.solid }}>Entendido</button>
          </div>
        )}
      </div>
      {settings.demoOrderCount > 0 && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3.5">
          <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold text-[var(--accent-deep)]">
            <DemoBadge />
            Modo demonstração ativo: os números abaixo incluem {settings.demoOrderCount} pedidos
            fictícios gerados para apresentação — não são vendas reais.
          </p>
          <button type="button" onClick={onOpenReports}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent)] bg-white px-4 py-2 text-sm font-extrabold text-[var(--accent-deep)]">
            <FlatIcon name="chart" className="h-4 w-4" /> Gerenciar nos Relatórios
          </button>
        </div>
      )}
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

      {/* Meta diária de vendas (financeiro do dono; a Cozinha não vê).
          Sem meta definida, convite neutro — nada de vermelho. */}
      <section aria-label="Meta de vendas de hoje" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {settings.dailyGoalCents > 0 ? (
          <>
            <GoalProgress soldCents={soldToday} goalCents={settings.dailyGoalCents}
              title="Meta de hoje" soldLabel="Vendido hoje" />
            {settings.dailyGoalIsExample && (
              <p className="mt-2 text-xs font-bold text-[var(--accent-deep)]">
                Meta de exemplo da demonstração ({brl(settings.dailyGoalCents)}/dia) — ajuste nos Relatórios quando quiser.
              </p>
            )}
            <button type="button" onClick={onOpenReports}
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
              <FlatIcon name="chart" className="h-4 w-4" /> Ver relatórios e ajustar a meta
            </button>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-[var(--dim)]">
              <strong className="text-[var(--text)]">Meta diária de vendas:</strong> defina um valor
              (ex.: R$ 1.000,00 por dia) e acompanhe aqui se o dia está acima ou abaixo da meta.
            </p>
            <button type="button" onClick={onOpenReports}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-extrabold text-[var(--on-accent)]">
              <FlatIcon name="chart" className="h-4 w-4" /> Definir meta nos Relatórios
            </button>
          </div>
        )}
      </section>

      {valid.some((o) => o.hasUnpriced) && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#fef3c7] p-3.5 text-sm font-semibold leading-relaxed text-[#92400e]">
          Atenção: há pedido com <strong>total parcial</strong> (item com preço a confirmar
          ainda não somado). Os valores de venda acima só fecham quando a loja confirmar
          o valor final desses itens.
        </p>
      )}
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

        <section aria-label="Itens mais pedidos nos últimos 30 dias" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Mais pedidos nos últimos 30 dias</h2>
          {topItems.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--dim)]">Nenhum pedido nos últimos 30 dias ainda. Quando os clientes comprarem pelo catálogo, os sabores campeões aparecem aqui.</p>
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
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold ${statusFilter === s ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
                <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.solid }} />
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
          <>
          {visible.length > 80 && (
            <p className="mt-4 text-sm font-semibold text-[var(--dim)]">
              Mostrando os 80 pedidos mais recentes de {visible.length} neste filtro — use os filtros de status para detalhar.
            </p>
          )}
          <ul className="mt-4 space-y-3">
            {visible.slice(0, 80).map((o) => {
              const next = nextStatusOf(o);
              const c = STATUS_COLORS[o.status];
              return (
                <li key={o.id} className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)]">
                  <div className="h-2" style={{ backgroundColor: c.solid }} aria-hidden />
                  <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-[family-name:var(--font-display)] text-lg font-bold">
                      Pedido nº {o.id}
                      {o.isDemo && <span className="ml-2"><DemoBadge /></span>}
                      <span className="ml-2 text-sm font-semibold text-[var(--dim)]">
                        {new Date(o.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </p>
                    <StatusBadge status={o.status} fulfillment={o.fulfillment} />
                  </div>
                  <div className="mt-3">
                    <OrderTimeline status={o.status} fulfillment={o.fulfillment} />
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <strong>{o.customerName}</strong>
                    {o.isDemo ? (
                      <span className="text-[var(--dim)]">{o.customerPhone} (telefone fictício)</span>
                    ) : o.customerPhone ? (
                      <a href={`tel:${o.customerPhone.replace(/\D/g, "")}`} className="font-semibold text-[var(--accent)] underline">{o.customerPhone}</a>
                    ) : (
                      <span className="text-[var(--dim)]">sem telefone</span>
                    )}
                  </p>
                  <p className="text-sm text-[var(--dim)]">
                    {o.fulfillment === "entrega"
                      ? `Entrega: ${o.addressStreet}, ${o.addressNumber}${o.addressComplement ? ` — ${o.addressComplement}` : ""}, ${o.addressNeighborhood}${o.addressCep ? ` · CEP ${o.addressCep}` : ""}${o.addressReference ? ` (${o.addressReference})` : ""}`
                      : "Retirada na loja"}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-sm">
                    {o.lines.map((l, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>{l.qty}x {l.name}</span>
                        <span className="font-semibold">{l.unitPriceCents > 0 ? brl(l.unitPriceCents * l.qty) : "a confirmar"}</span>
                      </li>
                    ))}
                  </ul>
                  {o.notes && <p className="mt-2 text-sm italic text-[var(--dim)]">“{o.notes}”</p>}
                  {o.hasUnpriced && <div className="mt-2"><PartialTotalWarning compact /></div>}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-sm">
                    <p>
                      <strong>{PAYMENT_LABELS[o.paymentMethod]}</strong>
                      {o.paymentMethod === "dinheiro" && o.changeForCents
                        ? ` · troco para ${brl(o.changeForCents)}`
                        : ""}
                      {o.fulfillment === "entrega"
                        ? ` · taxa de entrega ${o.deliveryFeeCents > 0 ? brl(o.deliveryFeeCents) : "grátis"}${o.deliveryDistanceKm != null ? ` (${kmText(o.deliveryDistanceKm)} pelo CEP)` : ""}`
                        : " · sem taxa — retirada"}
                    </p>
                    <p className="text-base font-extrabold whitespace-nowrap">Total{o.hasUnpriced ? " parcial — a loja confirma o valor final" : ""}: {brl(o.totalCents)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {next && (
                      <button type="button" disabled={updateStatus.isPending}
                        onClick={() => updateStatus.mutate({ orderId: o.id, status: next })}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60"
                        style={{ backgroundColor: STATUS_COLORS[next].solid }}>
                        <FlatIcon name={STATUS_ICONS[next]} className="h-4 w-4" />
                        Avançar: {statusLabel(next, o.fulfillment)}
                      </button>
                    )}
                    {!o.isDemo && (
                      <a href={waLink(o.customerPhone, customerWhatsAppMessage(o, settings))}
                        target="_blank" rel="noreferrer"
                        aria-label={`Enviar confirmação do pedido ${o.id} no WhatsApp de ${o.customerName}`}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#128c4b] px-4 py-2.5 text-sm font-bold text-white">
                        <SocialIcon network="whatsapp" /> WhatsApp do cliente
                      </a>
                    )}
                    <details className="relative">
                      <summary aria-label={`Mais ações do pedido ${o.id}`}
                        className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-bold text-[var(--dim)]">
                        Mais ações
                      </summary>
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                        <label className="text-sm font-semibold">Mudar status para
                          <select aria-label={`Status do pedido ${o.id}`} value={o.status}
                            onChange={(e) => updateStatus.mutate({ orderId: o.id, status: e.target.value as OrderStatus })}
                            className="ml-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold">
                            {[...STATUS_FLOW, "cancelado" as const].map((st) => (
                              <option key={st} value={st}>{STATUS_LABELS[st]}</option>
                            ))}
                          </select>
                        </label>
                        {o.status !== "cancelado" && o.status !== "concluido" && (
                          confirmCancel === o.id ? (
                            <>
                              <button type="button" disabled={updateStatus.isPending}
                                onClick={() => updateStatus.mutate({ orderId: o.id, status: "cancelado" })}
                                className="rounded-full px-4 py-2 text-sm font-extrabold text-white disabled:opacity-60"
                                style={{ backgroundColor: STATUS_COLORS.cancelado.solid }}>
                                Confirmar cancelamento
                              </button>
                              <button type="button" onClick={() => setConfirmCancel(null)}
                                className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold">Voltar</button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setConfirmCancel(o.id)}
                              aria-label={`Cancelar pedido ${o.id}`}
                              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold"
                              style={{ color: STATUS_COLORS.cancelado.solid }}>
                              <FlatIcon name="x" className="h-4 w-4" /> Cancelar pedido
                            </button>
                          )
                        )}
                      </div>
                    </details>
                  </div>
                  </div>
                </li>
              );
            })}
          </ul>
          </>
        )}
        {updateStatus.error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-[var(--accent)]">{updateStatus.error.message}</p>
        )}
      </section>
      <section aria-label="Notificações no WhatsApp" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[#128c4b] text-white"><SocialIcon network="whatsapp" /></span>
          Notificações no WhatsApp
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
          {storeWhatsApp
            ? <>Aviso de novo pedido para <strong className="text-[var(--text)]">{storeWhatsApp}</strong>
              {settings.notificationWhatsapp ? " (número de notificações)" : " (WhatsApp principal)"}.
              Em cada pedido, o botão verde envia a confirmação ao cliente já preenchida.</>
            : <>Cadastre o WhatsApp de notificações na aba “Loja e pagamentos” para receber o aviso de cada novo pedido.</>}
          {" "}Demonstração com um toque; na versão final, a API oficial do WhatsApp Business envia automaticamente.
        </p>
      </section>
    </div>
  );
}

/* ---------------- Relatórios financeiros (só Admin do dono) ----------------
   Resumo do período + rankings (itens/sabores, bairros, meios de
   pagamento) com filtros combináveis. Pedidos cancelados ficam fora.
   A Cozinha não tem acesso a esta aba nem a estes números. */

type ReportPeriod = "hoje" | "ontem" | "7dias" | "mes" | "personalizado";
type PaymentGroup = "pix" | "credito" | "debito" | "dinheiro" | "cartao_nao_especificado";

/* Crédito e débito separados (checkout grava o tipo no pedido).
   Pedido antigo com "cartão" genérico cai em "Cartão (não especificado)".
   Cores da pizza em harmonia com a framboesa #C2184F. */
const PAYMENT_GROUPS: { value: PaymentGroup; label: string; icon: IconName; color: string }[] = [
  { value: "pix", label: "Pix", icon: "pix", color: "#c2184f" },
  { value: "credito", label: "Cartão de crédito na entrega", icon: "card", color: "#e85d8a" },
  { value: "debito", label: "Cartão de débito na entrega", icon: "card", color: "#8e0e3b" },
  { value: "dinheiro", label: "Dinheiro", icon: "banknote", color: "#f2a7c3" },
  { value: "cartao_nao_especificado", label: "Cartão (não especificado)", icon: "card", color: "#b9a8b0" },
];

function paymentGroupOf(method: string): PaymentGroup {
  if (method === "pix") return "pix";
  if (method === "dinheiro") return "dinheiro";
  if (method === "credito_maquininha" || method === "credito") return "credito";
  if (method === "debito_maquininha" || method === "debito") return "debito";
  return "cartao_nao_especificado";
}

/** Bairro do pedido para o relatório: retirada e pedido antigo sem
    bairro têm rótulo próprio, nunca somem do ranking. */
function neighborhoodLabelOf(o: Order): string {
  if (o.fulfillment === "retirada") return "Retirada no balcão";
  const clean = o.addressNeighborhood.trim().replace(/\s+/g, " ");
  return clean || "Sem bairro informado";
}

const pctText = (pct: number) =>
  `${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function dateInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDateInput(value: string): Date | null {
  const parts = value.split("-").map(Number);
  const [y = 0, m = 0, d = 0] = parts;
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/** Indicador da meta: barra de progresso, % atingido e texto claro —
    verde ao atingir/passar, vermelho abaixo (nunca só a cor). */
function GoalProgress({ soldCents, goalCents, title, soldLabel }: {
  soldCents: number;
  goalCents: number;
  title: string;
  soldLabel: string;
}) {
  const pct = goalCents > 0 ? (soldCents / goalCents) * 100 : 0;
  const reached = soldCents >= goalCents;
  const diff = Math.abs(soldCents - goalCents);
  const color = reached ? "#128c4b" : "#dc2626";
  const soft = reached ? "#dcfce7" : "#fee2e2";
  const textColor = reached ? "#14532d" : "#7f1d1d";
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full" style={{ backgroundColor: soft, color }}>
            <FlatIcon name="chart" className="h-4 w-4" />
          </span>
          {title}: {brl(goalCents)}
        </h3>
        <p className="text-sm font-bold" style={{ color: textColor }}>
          {reached ? `Meta batida! +${brl(diff)} acima da meta` : `Faltam ${brl(diff)} pra meta`}
        </p>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--border)]" role="progressbar"
        aria-label={`${title}: ${pctText(pct)} atingido`}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(pct))}>
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }} />
      </div>
      <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
        {soldLabel}: <strong className="text-[var(--text)]">{brl(soldCents)}</strong>
        {" "}· <strong style={{ color: textColor }}>{pctText(pct)} da meta</strong>
      </p>
    </div>
  );
}

type RankingRow = { key: string; label: string; detail: string; value: string; barPct: number };

function RankingList({ title, icon, rows, emptyText, moreCount }: {
  title: string;
  icon: IconName;
  rows: RankingRow[];
  emptyText: string;
  moreCount: number;
}) {
  return (
    <section aria-label={title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
          <FlatIcon name={icon} className="h-4 w-4" />
        </span>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{emptyText}</p>
      ) : (
        <ol className="mt-4 space-y-3.5">
          {rows.map((row, i) => (
            <li key={row.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="min-w-0 font-semibold leading-snug">{i + 1}. {row.label}</span>
                <span className="shrink-0 font-extrabold whitespace-nowrap">{row.value}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--accent-soft)]" aria-hidden>
                  <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(2, Math.min(100, row.barPct))}%` }} />
                </div>
                <span className="shrink-0 text-xs font-semibold whitespace-nowrap text-[var(--dim)]">{row.detail}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
      {moreCount > 0 && (
        <p className="mt-3 text-xs font-semibold text-[var(--dim)]">
          + {moreCount} {moreCount === 1 ? "outro item" : "outros itens"} fora do top 10 — use os filtros para detalhar.
        </p>
      )}
    </section>
  );
}

type DonutSlice = {
  key: string;
  label: string;
  color: string;
  /** Valor que dimensiona a fatia (centavos ou quantidade). */
  value: number;
  /** Linha da legenda: % + R$/qtd + pedidos. */
  legend: string;
};

/** Gráfico de pizza (donut flat) com legenda completa — a legenda carrega
    % e R$/qtd, nunca só a cor. */
function DonutChart({ title, icon, slices, centerLabel, centerValue, emptyText, formatValue }: {
  title: string;
  icon: IconName;
  slices: DonutSlice[];
  centerLabel: string;
  centerValue: string;
  emptyText: string;
  formatValue: (value: number) => string;
}) {
  const visible = slices.filter((s) => s.value > 0);
  /* Total do centro numa linha só, com a fonte ajustada ao comprimento
     para caber no furo do donut (ex.: "R$ 31.000,00" não quebra). */
  const centerFontSize = centerValue.length <= 7 ? 20
    : centerValue.length <= 10 ? 18
    : centerValue.length <= 12 ? 16
    : centerValue.length <= 14 ? 14
    : 12;
  return (
    <section aria-label={title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
          <FlatIcon name={icon} className="h-4 w-4" />
        </span>
        {title}
      </h3>
      {visible.length === 0 ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{emptyText}</p>
      ) : (
        <>
          <div className="relative mx-auto mt-2 h-48 max-w-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip formatter={(value, name) => [formatValue(Number(value)), String(name)]} />
                <Pie data={visible} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="92%"
                  paddingAngle={2} stroke="#ffffff" strokeWidth={2} startAngle={90} endAngle={-270}>
                  {visible.map((slice) => (
                    <Cell key={slice.key} fill={slice.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center" aria-hidden>
              <div className="w-full max-w-32 px-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">{centerLabel}</p>
                <p className="whitespace-nowrap font-[family-name:var(--font-display)] font-extrabold leading-tight"
                  style={{ fontSize: centerFontSize }}>{centerValue}</p>
              </div>
            </div>
          </div>
          <ul className="mt-2 space-y-2">
            {visible.map((slice) => (
              <li key={slice.key} className="flex items-start gap-2.5 text-sm">
                <span aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0 rounded" style={{ backgroundColor: slice.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{slice.label}</span>
                  <span className="block text-xs font-semibold text-[var(--dim)]">{slice.legend}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Modo demonstração (só Admin do dono): gera pedidos fictícios para
    apresentar o Meu Deli com gráficos populados (e meta de exemplo, se
    ainda não houver meta) e limpa só os pedidos fictícios — nunca mexe
    no patrocinador cadastrado pelo lojista. A Cozinha não tem estes
    botões. */
function DemoModePanel({ settings }: { settings: Settings }) {
  const demoOrderCount = settings.demoOrderCount;
  const queryClient = useQueryClient();
  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };
  const generate = useMutation({
    mutationFn: () => api.generateDemoOrders({}),
    onSuccess: (result) => {
      setConfirmGenerate(false);
      setError("");
      setNotice(
        `Demonstração gerada: ${result.created} pedidos fictícios dos últimos 30 dias`
        + (result.replaced > 0 ? ` (substituíram os ${result.replaced} anteriores)` : "")
        + (result.goalExampleSet
          ? `. Como ainda não havia meta, defini ${brl(result.dailyGoalCents)}/dia como meta de exemplo — editável abaixo.`
          : ".")
        + " Confira Dia/Semana/Mês, a pizza de pagamentos e a fila da Cozinha.",
      );
    },
    onError: (e) => { setNotice(""); setError(e.message); },
    onSettled: refresh,
  });
  const clear = useMutation({
    mutationFn: () => api.clearDemoOrders({}),
    onSuccess: (result) => {
      setConfirmClear(false);
      setError("");
      setNotice(result.removed > 0
        ? `Demonstração limpa: ${result.removed} pedidos fictícios removidos. Pedidos reais, cardápio, Pix, meta e patrocinador foram preservados.`
        : "Não havia demonstração para limpar.");
    },
    onError: (e) => { setNotice(""); setError(e.message); },
    onSettled: refresh,
  });
  const busy = generate.isPending || clear.isPending;
  const active = demoOrderCount > 0;

  return (
    <section aria-label="Modo demonstração" className="mb-4 rounded-3xl border border-dashed border-[var(--accent)] bg-[var(--surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-xl font-extrabold tracking-tight">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <FlatIcon name="sparkles" className="h-5 w-5" />
          </span>
          Modo demonstração
        </h2>
        {active
          ? <DemoBadge />
          : <span className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[var(--dim)]">Desligado</span>}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
        {active ? (
          <>
            <strong className="text-[var(--text)]">Demonstração ativa: {demoOrderCount} pedidos fictícios</strong>{" "}
            no sistema. Eles populam relatórios, gráficos, meta e a fila da Cozinha para você mostrar
            o Meu Deli ao cliente — sempre com o selo “Demonstração”, nunca como venda real.
          </>
        ) : (
          <>
            Gere <strong className="text-[var(--text)]">cerca de 180 pedidos fictícios</strong> dos últimos
            30 dias (mais no fim de semana e à noite, com itens reais do cardápio, bairros da região e
            pagamentos variados) para mostrar o sistema ao cliente com gráficos, meta e rankings populados.
          </>
        )}
      </p>
      <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[var(--dim)]">
        São dados fictícios de apresentação. Limpar remove só os pedidos de demonstração, preservando
        pedidos reais, cardápio, chave Pix, meta e o patrocinador cadastrado por você. Se ainda não houver
        meta diária, a demonstração define R$ 1.000,00/dia como
        meta de exemplo (editável). Gerar de novo substitui a demonstração anterior.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {confirmGenerate ? (
          <>
            <button type="button" disabled={busy} onClick={() => generate.mutate()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-extrabold text-[var(--on-accent)] disabled:opacity-60">
              <FlatIcon name="sparkles" className="h-4 w-4" />
              {generate.isPending ? "Gerando…" : "Confirmar: gerar nova demonstração"}
            </button>
            <button type="button" disabled={busy} onClick={() => setConfirmGenerate(false)}
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--dim)] disabled:opacity-60">
              Voltar
            </button>
            <span className="text-sm font-semibold text-[var(--dim)]">
              Isso substitui os {demoOrderCount} pedidos fictícios atuais. Pedidos reais não são tocados.
            </span>
          </>
        ) : (
          <button type="button" disabled={busy}
            onClick={() => (active ? setConfirmGenerate(true) : generate.mutate())}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-extrabold text-[var(--on-accent)] disabled:opacity-60">
            <FlatIcon name="sparkles" className="h-4 w-4" />
            {generate.isPending ? "Gerando pedidos fictícios…" : "Gerar pedidos de demonstração"}
          </button>
        )}
        {active && !confirmGenerate && (
          confirmClear ? (
            <>
              <button type="button" disabled={busy} onClick={() => clear.mutate()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#dc2626] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-60">
                <FlatIcon name="trash" className="h-4 w-4" />
                {clear.isPending ? "Limpando…" : "Confirmar: limpar demonstração"}
              </button>
              <button type="button" disabled={busy} onClick={() => setConfirmClear(false)}
                className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--dim)] disabled:opacity-60">
                Voltar
              </button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => setConfirmClear(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[#dc2626] px-5 py-3 text-sm font-extrabold text-[#dc2626] disabled:opacity-60">
              <FlatIcon name="trash" className="h-4 w-4" /> Limpar demonstração
            </button>
          )
        )}
      </div>
      {notice && <p role="status" className="mt-3 rounded-2xl bg-[#dcfce7] p-3.5 text-sm font-semibold leading-relaxed text-[#14532d]">{notice}</p>}
      {error && <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">{error}</p>}
    </section>
  );
}

function Reports({ settings, isOwner }: { settings: Settings; isOwner: boolean }) {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<ReportPeriod>("hoje");
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return dateInputValue(d);
  });
  const [customEnd, setCustomEnd] = useState(() => dateInputValue(new Date()));
  const [paymentFilter, setPaymentFilter] = useState<PaymentGroup[]>([]);
  const [neighborhoodFilter, setNeighborhoodFilter] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [goalInput, setGoalInput] = useState(() => fromCents(settings.dailyGoalCents));
  const [goalNotice, setGoalNotice] = useState("");
  const [goalError, setGoalError] = useState("");

  useEffect(() => {
    setGoalInput(fromCents(settings.dailyGoalCents));
  }, [settings.dailyGoalCents]);

  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.listOrders({}),
    enabled: isOwner,
    refetchInterval: 30000,
  });

  const saveGoal = useMutation({
    mutationFn: (dailyGoalCents: number) => api.saveDailyGoal({ dailyGoalCents }),
    onSuccess: (result) => {
      setGoalError("");
      setGoalNotice(result.dailyGoalCents > 0
        ? `Meta diária salva: ${brl(result.dailyGoalCents)} por dia.`
        : "Meta diária removida.");
    },
    onError: (e) => { setGoalNotice(""); setGoalError(e.message); },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  if (!isOwner) {
    return (
      <section aria-label="Relatórios financeiros" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">Relatórios financeiros</h2>
        <p className="mt-2 leading-relaxed text-[var(--dim)]">
          Aqui o dono da loja vê o resumo do período (total vendido, pedidos, ticket médio e taxa de
          entrega), os itens/sabores mais vendidos, os bairros com mais pedidos e os meios de pagamento,
          com filtros por período, pagamento, bairro e sabor — além da meta diária de vendas.
          É financeiro da loja: acesso exclusivo do dono do catálogo, a Cozinha não vê.
        </p>
      </section>
    );
  }
  if (ordersQuery.isPending) {
    return <p className="py-10 text-center text-[var(--dim)]">Carregando relatórios…</p>;
  }
  if (ordersQuery.error) {
    return (
      <p role="alert" className="rounded-2xl bg-[var(--accent)]/10 p-4 text-sm font-semibold text-[var(--accent)]">
        Não foi possível carregar os pedidos para o relatório. {ordersQuery.error.message}
      </p>
    );
  }

  /* Período selecionado (datas locais da loja, fim exclusivo).
     Períodos móveis: Dia = hoje, Semana = últimos 7 dias e
     Mês = últimos 30 dias (sempre incluindo hoje) — assim o Mês
     nunca fica igual ao Dia no começo do mês, e a demonstração
     (pedidos dos últimos 30 dias) popula os três períodos. */
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayMs = 24 * 60 * 60 * 1000;
  let rangeStart = todayStart;
  let rangeEnd = new Date(todayStart.getTime() + dayMs);
  let rangeLabel = "Hoje";
  let customInvalid = false;
  if (period === "ontem") {
    rangeStart = new Date(todayStart.getTime() - dayMs);
    rangeEnd = todayStart;
    rangeLabel = "Ontem";
  } else if (period === "7dias") {
    rangeStart = new Date(todayStart.getTime() - 6 * dayMs);
    rangeLabel = "Últimos 7 dias (incluindo hoje)";
  } else if (period === "mes") {
    rangeStart = new Date(todayStart.getTime() - 29 * dayMs);
    rangeLabel = "Últimos 30 dias (incluindo hoje)";
  } else if (period === "personalizado") {
    const start = parseDateInput(customStart);
    const end = parseDateInput(customEnd);
    if (!start || !end || start.getTime() > end.getTime()) {
      customInvalid = true;
    } else {
      rangeStart = start;
      rangeEnd = new Date(end.getTime() + dayMs);
    }
    rangeLabel = "Período personalizado";
  }
  const periodDays = Math.max(1, Math.round((rangeEnd.getTime() - rangeStart.getTime()) / dayMs));
  const fmtDate = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const rangeDates = customInvalid
    ? ""
    : periodDays === 1
      ? fmtDate(rangeStart)
      : `${fmtDate(rangeStart)} a ${fmtDate(new Date(rangeEnd.getTime() - dayMs))}`;

  const orders = ordersQuery.data.orders;
  const valid = orders.filter((o) => o.status !== "cancelado");
  const periodOrders = customInvalid
    ? []
    : valid.filter((o) => o.createdAt >= rangeStart.getTime() && o.createdAt < rangeEnd.getTime());

  /* Opções dos filtros vêm do período inteiro (antes dos demais filtros),
     para a lista não mudar enquanto a pessoa combina os filtros. */
  const neighborhoodOptions = Array.from(
    periodOrders.reduce((map, o) => {
      const label = neighborhoodLabelOf(o);
      const key = norm(label);
      const current = map.get(key);
      map.set(key, { label: current?.label ?? label, count: (current?.count ?? 0) + 1 });
      return map;
    }, new Map<string, { label: string; count: number }>()),
  ).map(([, v]) => v).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"));

  const itemOptions = Array.from(
    periodOrders.reduce((map, o) => {
      for (const l of o.lines) map.set(l.name, (map.get(l.name) ?? 0) + l.qty);
      return map;
    }, new Map<string, number>()),
  ).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name, "pt-BR"));

  const filtered = periodOrders.filter((o) =>
    (paymentFilter.length === 0 || paymentFilter.includes(paymentGroupOf(o.paymentMethod)))
    && (!neighborhoodFilter || norm(neighborhoodLabelOf(o)) === norm(neighborhoodFilter))
    && (!itemFilter || o.lines.some((l) => l.name === itemFilter)));

  /* Com filtro de item/sabor, o "total vendido" é a receita daquele item
     (não o pedido inteiro); a taxa de entrega é a dos pedidos que contêm
     o item. Sem filtro de item, vale o total do pedido. */
  const orderRevenue = (o: Order) => itemFilter
    ? o.lines.filter((l) => l.name === itemFilter).reduce((a, l) => a + l.qty * l.unitPriceCents, 0)
    : o.totalCents;
  const totalSold = filtered.reduce((a, o) => a + orderRevenue(o), 0);
  const deliveryCollected = filtered.reduce((a, o) => a + o.deliveryFeeCents, 0);
  const ticketMedio = filtered.length ? Math.round(totalSold / filtered.length) : 0;
  const hasUnpriced = filtered.some((o) => o.hasUnpriced);
  const filtersActive = paymentFilter.length > 0 || neighborhoodFilter !== "" || itemFilter !== "";

  /* Meta: comparada com a venda do período inteiro (sem os filtros de
     pagamento/bairro/item). A meta SOMA a meta diária por todos os dias
     da janela móvel escolhida: Dia = 1×, Semana = 7×, Mês = 30×
     (ex.: R$ 1.000/dia → R$ 7.000 na semana e R$ 30.000 nos 30 dias),
     Personalizado = dias do intervalo. */
  const periodTotal = periodOrders.reduce((a, o) => a + o.totalCents, 0);
  const periodDemoCount = periodOrders.filter((o) => o.isDemo).length;
  const dailyGoal = settings.dailyGoalCents;
  const goalDays = periodDays;
  const periodGoal = dailyGoal * goalDays;
  const goalTitle = period === "mes"
    ? "Meta dos últimos 30 dias"
    : period === "7dias"
      ? "Meta dos últimos 7 dias"
      : period === "personalizado"
        ? "Meta do período"
        : "Meta do dia";
  const goalSoldLabel = period === "mes"
    ? "Vendido nos últimos 30 dias (sem os filtros abaixo)"
    : period === "7dias"
      ? "Vendido nos últimos 7 dias (sem os filtros abaixo)"
      : "Vendido no período (sem os filtros abaixo)";

  const itemRankingAll = Array.from(
    filtered.reduce((map, o) => {
      for (const l of o.lines) {
        if (itemFilter && l.name !== itemFilter) continue;
        const current = map.get(l.name) ?? { qty: 0, cents: 0 };
        map.set(l.name, { qty: current.qty + l.qty, cents: current.cents + l.qty * l.unitPriceCents });
      }
      return map;
    }, new Map<string, { qty: number; cents: number }>()),
  ).map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.qty - a.qty || b.cents - a.cents);
  const itemMaxQty = itemRankingAll[0]?.qty ?? 1;

  const neighborhoodRankingAll = Array.from(
    filtered.reduce((map, o) => {
      const label = neighborhoodLabelOf(o);
      const key = norm(label);
      const current = map.get(key) ?? { label, count: 0, cents: 0 };
      map.set(key, { label: current.label, count: current.count + 1, cents: current.cents + orderRevenue(o) });
      return map;
    }, new Map<string, { label: string; count: number; cents: number }>()),
  ).map(([, v]) => v).sort((a, b) => b.count - a.count || b.cents - a.cents);
  const neighborhoodMax = neighborhoodRankingAll[0]?.count ?? 1;

  const paymentRanking = PAYMENT_GROUPS.map((group) => {
    const groupOrders = filtered.filter((o) => paymentGroupOf(o.paymentMethod) === group.value);
    const cents = groupOrders.reduce((a, o) => a + orderRevenue(o), 0);
    return { ...group, count: groupOrders.length, cents, share: totalSold > 0 ? (cents / totalSold) * 100 : 0 };
  }).filter((g) => g.count > 0).sort((a, b) => b.cents - a.cents);

  /* Pizzas extras autorizadas pelo dono (além da de meios de pagamento):
     (1) entrega x retirada e (2) top sabores + Outros, por quantidade. */
  const fulfillmentSlices: DonutSlice[] = ([
    { key: "entrega", label: "Entrega", color: "#c2184f", orders: filtered.filter((o) => o.fulfillment === "entrega") },
    { key: "retirada", label: "Retirada no balcão", color: "#f2a7c3", orders: filtered.filter((o) => o.fulfillment === "retirada") },
  ]).map((part) => {
    const cents = part.orders.reduce((a, o) => a + orderRevenue(o), 0);
    const share = totalSold > 0 ? (cents / totalSold) * 100 : 0;
    return {
      key: part.key,
      label: part.label,
      color: part.color,
      value: cents,
      legend: `${pctText(share)} · ${brl(cents)} · ${part.orders.length} ${part.orders.length === 1 ? "pedido" : "pedidos"}`,
    };
  });

  const flavorColors = ["#c2184f", "#e85d8a", "#8e0e3b", "#f2a7c3", "#d6336c"];
  const flavorTotalQty = itemRankingAll.reduce((a, r) => a + r.qty, 0);
  const flavorTop = itemRankingAll.slice(0, 5);
  const flavorRest = itemRankingAll.slice(5);
  const flavorSlices: DonutSlice[] = [
    ...flavorTop.map((row, i) => ({
      key: row.name,
      label: displayName(row.name),
      color: flavorColors[i] ?? "#c2184f",
      value: row.qty,
      legend: `${flavorTotalQty > 0 ? pctText((row.qty / flavorTotalQty) * 100) : "0%"} · ${row.qty} un. · ${brl(row.cents)}`,
    })),
    ...(flavorRest.length > 0
      ? [{
          key: "__outros",
          label: "Outros",
          color: "#b9a8b0",
          value: flavorRest.reduce((a, r) => a + r.qty, 0),
          legend: `${flavorTotalQty > 0 ? pctText((flavorRest.reduce((a, r) => a + r.qty, 0) / flavorTotalQty) * 100) : "0%"} · ${flavorRest.reduce((a, r) => a + r.qty, 0)} un. · ${brl(flavorRest.reduce((a, r) => a + r.cents, 0))}`,
        }]
      : []),
  ];

  /* Seletor principal bem visível: Dia / Semana / Mês.
     Ontem e Personalizado ficam como opções secundárias logo abaixo. */
  const mainPeriods: { value: ReportPeriod; label: string; detail: string }[] = [
    { value: "hoje", label: "Dia", detail: "hoje" },
    { value: "7dias", label: "Semana", detail: "Últimos 7 dias" },
    { value: "mes", label: "Mês", detail: "Últimos 30 dias" },
  ];
  const secondaryPeriods: { value: ReportPeriod; label: string }[] = [
    { value: "ontem", label: "Ontem" },
    { value: "personalizado", label: "Personalizado" },
  ];
  const pickPeriod = (value: ReportPeriod) => {
    setPeriod(value);
    setPaymentFilter([]);
    setNeighborhoodFilter("");
    setItemFilter("");
  };

  const field = "mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 font-normal outline-none placeholder:text-[#8a838d] focus:border-[var(--accent)]";
  const kpis: [IconName, string, string][] = [
    ["wallet", "Total vendido", brl(totalSold)],
    ["receiptCheck", "Pedidos", String(filtered.length)],
    ["ticket", "Ticket médio", filtered.length ? brl(ticketMedio) : "—"],
    ["bike", "Taxa de entrega arrecadada", brl(deliveryCollected)],
  ];

  const togglePayment = (group: PaymentGroup) =>
    setPaymentFilter((current) =>
      current.includes(group) ? current.filter((g) => g !== group) : [...current, group]);

  const submitGoal = () => {
    const cents = toCents(goalInput);
    if (cents <= 0) {
      setGoalNotice("");
      setGoalError("Informe um valor maior que zero para a meta diária (ex.: 1.000,00) ou use “Remover meta”.");
      return;
    }
    saveGoal.mutate(cents);
  };

  return (
    <div>
      <DemoModePanel settings={settings} />
      <section aria-label="Relatórios financeiros" className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
          <span aria-hidden className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <FlatIcon name="chart" className="h-5 w-5" />
          </span>
          Relatórios
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
          Resumo financeiro do período: o que vendeu mais, quais bairros pediram mais e como os
          clientes pagaram. Financeiro do dono — a Cozinha não vê esta aba.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-3xl border border-[var(--border)] bg-[var(--accent-soft)] p-1.5"
          role="group" aria-label="Período do relatório: dia, semana ou mês">
          {mainPeriods.map((chip) => (
            <button key={chip.value} type="button" aria-pressed={period === chip.value}
              aria-label={`Período: ${chip.label} (${chip.detail})`}
              onClick={() => pickPeriod(chip.value)}
              className={`min-h-14 rounded-2xl px-2 py-2.5 ${period === chip.value ? "bg-[var(--accent)] text-white" : "bg-white text-[var(--text)]"}`}>
              <span className="block font-[family-name:var(--font-display)] text-lg font-extrabold leading-tight">{chip.label}</span>
              <span className={`block text-xs font-bold ${period === chip.value ? "text-white/85" : "text-[var(--dim)]"}`}>{chip.detail}</span>
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Outros períodos do relatório">
          {secondaryPeriods.map((chip) => (
            <button key={chip.value} type="button" aria-pressed={period === chip.value}
              onClick={() => pickPeriod(chip.value)}
              className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold ${period === chip.value ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
              {chip.label}
            </button>
          ))}
        </div>
        {period === "personalizado" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Data inicial
              <input type="date" aria-label="Data inicial do período" value={customStart}
                onChange={(e) => setCustomStart(e.target.value)} className={field} />
            </label>
            <label className="text-sm font-semibold">Data final
              <input type="date" aria-label="Data final do período" value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)} className={field} />
            </label>
          </div>
        )}
        {customInvalid ? (
          <p role="alert" className="mt-3 rounded-2xl bg-[var(--accent)]/10 p-3.5 text-sm font-semibold text-[var(--accent)]">
            Confira as datas: a data inicial precisa ser igual ou anterior à data final.
          </p>
        ) : (
          <p className="mt-3 text-sm font-semibold text-[var(--dim)]">
            {rangeLabel} · {rangeDates} · {periodDays} {periodDays === 1 ? "dia" : "dias"}
            {periodDemoCount > 0 && (
              <> · <span className="font-extrabold text-[var(--accent-deep)]">
                inclui {periodDemoCount} {periodDemoCount === 1 ? "pedido" : "pedidos"} de demonstração (fictícios)
                de {periodOrders.length} no período
              </span></>
            )}
          </p>
        )}
      </section>

      {/* Meta diária de vendas + indicador do período */}
      <section aria-label="Meta de vendas" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        {dailyGoal > 0 && !customInvalid ? (
          <>
            <GoalProgress soldCents={periodTotal} goalCents={periodGoal}
              title={goalTitle}
              soldLabel={goalSoldLabel} />
            <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[var(--dim)]">
              {goalDays === 1
                ? `Meta diária de ${brl(dailyGoal)}.`
                : `Somatória do período: ${brl(dailyGoal)}/dia × ${goalDays} dias = ${brl(periodGoal)}.`}
              {" "}Verde ao atingir ou passar da meta; vermelho enquanto estiver abaixo.
            </p>
            {settings.dailyGoalIsExample && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-deep)]">
                <FlatIcon name="sparkles" className="h-3.5 w-3.5" />
                Meta de exemplo da demonstração — edite ou remova abaixo quando quiser.
              </p>
            )}
          </>
        ) : (
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            <strong className="text-[var(--text)]">Meta diária de vendas:</strong> defina um valor
            (ex.: R$ 1.000,00 por dia) para acompanhar se cada período está acima ou abaixo da meta.
            A meta soma por dia: Semana (últimos 7 dias) = meta diária × 7;
            Mês (últimos 30 dias) = meta diária × 30.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-2.5">
          <label className="min-w-44 flex-1 text-sm font-semibold sm:max-w-56">Meta diária de vendas (R$)
            <input aria-label="Meta diária de vendas em reais" value={goalInput}
              onChange={(e) => { setGoalInput(e.target.value); setGoalError(""); }}
              inputMode="decimal" placeholder="Ex.: 1.000,00" className={field} />
          </label>
          <button type="button" onClick={submitGoal} disabled={saveGoal.isPending}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-extrabold text-[var(--on-accent)] disabled:opacity-60">
            <FlatIcon name="check" className="h-4 w-4" /> {saveGoal.isPending ? "Salvando…" : "Salvar meta"}
          </button>
          {dailyGoal > 0 && (
            <button type="button" onClick={() => saveGoal.mutate(0)} disabled={saveGoal.isPending}
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 py-3 text-sm font-bold text-[var(--dim)] disabled:opacity-60">
              Remover meta
            </button>
          )}
        </div>
        {goalNotice && <p role="status" className="mt-3 text-sm font-semibold text-[#14532d]">{goalNotice}</p>}
        {goalError && <p role="alert" className="mt-3 text-sm font-semibold text-[var(--accent)]">{goalError}</p>}
      </section>

      {/* Filtros combináveis */}
      <section aria-label="Filtros do relatório" className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
              <FlatIcon name="sliders" className="h-4 w-4" />
            </span>
            Filtrar por
          </h3>
          {filtersActive && (
            <button type="button"
              onClick={() => { setPaymentFilter([]); setNeighborhoodFilter(""); setItemFilter(""); }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-bold text-[var(--accent)]">
              <FlatIcon name="x" className="h-4 w-4" /> Limpar filtros
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Combine meio de pagamento, bairro e item/sabor — o resumo e os rankings recalculam na hora.
        </p>
        <p className="mt-4 text-sm font-semibold">Meio de pagamento</p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por meio de pagamento">
          {PAYMENT_GROUPS.filter((group) =>
            group.value !== "cartao_nao_especificado"
            || periodOrders.some((o) => paymentGroupOf(o.paymentMethod) === "cartao_nao_especificado"),
          ).map((group) => (
            <button key={group.value} type="button" aria-pressed={paymentFilter.includes(group.value)}
              onClick={() => togglePayment(group.value)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ${paymentFilter.includes(group.value) ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] text-[var(--dim)]"}`}>
              <FlatIcon name={group.icon} className="h-4 w-4" /> {group.label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Bairro
            <select aria-label="Filtrar por bairro" value={neighborhoodFilter}
              onChange={(e) => setNeighborhoodFilter(e.target.value)} className={field}>
              <option value="">Todos os bairros</option>
              {neighborhoodFilter && !neighborhoodOptions.some((o) => norm(o.label) === norm(neighborhoodFilter)) && (
                <option value={neighborhoodFilter}>{neighborhoodFilter}</option>
              )}
              {neighborhoodOptions.map((option) => (
                <option key={norm(option.label)} value={option.label}>
                  {option.label} ({option.count} {option.count === 1 ? "pedido" : "pedidos"})
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">Item / sabor
            <select aria-label="Filtrar por item ou sabor" value={itemFilter}
              onChange={(e) => setItemFilter(e.target.value)} className={field}>
              <option value="">Todos os itens</option>
              {itemFilter && !itemOptions.some((o) => o.name === itemFilter) && (
                <option value={itemFilter}>{displayName(itemFilter)}</option>
              )}
              {itemOptions.map((option) => (
                <option key={option.name} value={option.name}>
                  {displayName(option.name)} ({option.qty} un.)
                </option>
              ))}
            </select>
          </label>
        </div>
        {itemFilter && (
          <p className="mt-3 text-xs font-semibold leading-relaxed text-[var(--dim)]">
            Com o item “{displayName(itemFilter)}” filtrado, o total vendido é a receita desse item
            nos pedidos do recorte; a taxa de entrega é a dos pedidos que contêm o item.
          </p>
        )}
      </section>

      {/* Resumo do recorte */}
      <section aria-label="Resumo do período" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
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
      {hasUnpriced && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#fef3c7] p-3.5 text-sm font-semibold leading-relaxed text-[#92400e]">
          Atenção: há pedido com <strong>total parcial</strong> neste recorte (item com preço a
          confirmar ainda não somado). Os valores só fecham quando a loja confirmar o valor final.
        </p>
      )}
      {filtered.length === 0 && !customInvalid && (
        <p className="mt-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--dim)]">
          Nenhum pedido neste recorte. Troque o período ou limpe os filtros para ver as vendas.
        </p>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <RankingList
          title="Itens / sabores mais vendidos"
          icon="utensils"
          emptyText="Nenhum item vendido neste recorte."
          moreCount={Math.max(0, itemRankingAll.length - 10)}
          rows={itemRankingAll.slice(0, 10).map((row) => ({
            key: row.name,
            label: displayName(row.name),
            detail: `${row.qty} un.`,
            value: brl(row.cents),
            barPct: (row.qty / itemMaxQty) * 100,
          }))}
        />
        <RankingList
          title="Bairros com mais pedidos"
          icon="mapPin"
          emptyText="Nenhum pedido neste recorte."
          moreCount={Math.max(0, neighborhoodRankingAll.length - 10)}
          rows={neighborhoodRankingAll.slice(0, 10).map((row) => ({
            key: norm(row.label),
            label: row.label,
            detail: `${row.count} ${row.count === 1 ? "pedido" : "pedidos"}`,
            value: brl(row.cents),
            barPct: (row.count / neighborhoodMax) * 100,
          }))}
        />
        <DonutChart
          title="Meios de pagamento"
          icon="wallet"
          emptyText="Nenhum pagamento neste recorte."
          centerLabel="Total"
          centerValue={brl(totalSold)}
          formatValue={(value) => brl(value)}
          slices={paymentRanking.map((row) => ({
            key: row.value,
            label: row.label,
            color: row.color,
            value: row.cents,
            legend: `${pctText(row.share)} · ${brl(row.cents)} · ${row.count} ${row.count === 1 ? "pedido" : "pedidos"}`,
          }))}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <DonutChart
          title="Entrega x retirada"
          icon="bike"
          emptyText="Nenhum pedido neste recorte."
          centerLabel="Pedidos"
          centerValue={String(filtered.length)}
          formatValue={(value) => brl(value)}
          slices={fulfillmentSlices}
        />
        <DonutChart
          title="Sabores mais vendidos (participação)"
          icon="utensils"
          emptyText="Nenhum item vendido neste recorte."
          centerLabel="Unidades"
          centerValue={String(flavorTotalQty)}
          formatValue={(value) => `${value} un.`}
          slices={flavorSlices}
        />
      </div>

      <p className="mt-4 text-xs font-semibold leading-relaxed text-[var(--dim)]">
        Pedidos cancelados ficam fora do relatório. Retiradas entram no ranking de bairros como
        “Retirada no balcão” e pedidos antigos sem bairro como “Sem bairro informado”.
        Relatório calculado sobre os pedidos registrados no painel (últimos 500).
      </p>
    </div>
  );
}


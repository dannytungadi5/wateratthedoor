import React from "react";
import { createRoot } from "react-dom/client";
import {
  action,
  createLibrary,
  defineComponent,
  reactive,
  Renderer,
  useRenderNode,
  useStateField,
  useTriggerAction,
} from "@openuidev/react-lang";
import { z } from "zod/v4";

/* ------------------------------------------------------------------ */
/* components                                                          */
/* ------------------------------------------------------------------ */

const SHORT_EN: Record<number, string> = { 1: "Docs", 2: "Meds", 3: "Laptop", 4: "Bag" };
const SHORT_ID: Record<number, string> = { 1: "Dok", 2: "Obat", 3: "Laptop", 4: "Tas" };
const SHELF_ITEMS: Array<[number, string, string]> = [
  [1, "Documents", "Dokumen"],
  [2, "Medicine", "Obat"],
  [3, "Laptop", "Laptop"],
  [4, "Bag", "Tas"],
];
// The ledge the saved items stand on. It is drawn inside the scene, above the artwork, and it
// only appears once something has been lifted. Four fixed slots keep the order stable and stop
// the items overlapping each other.
function ShelfLedge() {
  usePanelSize();
  const lift = useLift();
  if (![1, 2, 3, 4].some((o) => lift[o])) return null;
  const s = shelfLayout();
  const id = typeof document !== "undefined" && document.documentElement.lang === "id";
  const rows = [];
  for (let r = 0; r < s.rows; r++) rows.push(r);
  const rowHas = (r: number) => SHELF_ITEMS.slice(r * s.cols, r * s.cols + s.cols).some(([order]) => lift[order]);
  const used = rows.filter(rowHas);
  const lastUsed = used.length ? used[used.length - 1] : 0;
  const bandH = Math.round(s.rowBoard(lastUsed) - s.top + 3 + s.labelH + 4);
  return (
    <div className="shelfBand" style={{ top: `${s.top}px`, left: `${s.left}px`, width: `${s.bandW}px`, height: `${bandH}px` }} aria-hidden="true">
      {used.map((r) => (
        <React.Fragment key={r}>
          <span className="shelfBoard" style={{ top: `${s.rowBoard(r) - s.top}px` }} />
          {SHELF_ITEMS.slice(r * s.cols, r * s.cols + s.cols).filter(([order]) => lift[order]).map(([order, en, ind], ci) => (
            <span
              className={`shelfSlot${lift[order] ? " on" : ""}`}
              key={order}
              style={{
                left: `${((r * s.cols + ci) % s.cols) * (s.slotW + s.gapX) + s.slotW / 2}px`,
                width: `${Math.max(24, s.slotW - 8)}px`,
                top: `${s.rowBoard(r) - s.top + 3}px`,
                fontSize: `${s.labelFont}px`,
                ["--sh" as any]: `${s.itemH}px`,
              }}
            >
              <b>{s.short ? (id ? SHORT_ID[order] : SHORT_EN[order]) : id ? ind : en}</b>
            </span>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

// The saved-items shelf lives in the panel, above the plan, so it never covers the illustration.

const Shelf = defineComponent({
  name: "Shelf",
  description: "The ledge inside the scene: saved items stand on it.",
  props: z.object({}),
  component: () => ShelfLedge(),
});

const SHELF_SRC: Record<number, string> = { 1: "obj-folder.png", 2: "obj-medicine.png", 3: "obj-laptop.png", 4: "obj-bag.png" };
const ShelfStrip = defineComponent({
  name: "ShelfStrip",
  description: "The shelf of saved items, above the plan.",
  props: z.object({ lang: z.string().optional(), title: z.string().optional(), hint: z.string().optional() }),
  component: ({ props }) => {
    const lift = useLift();
    const triggerAction = useTriggerAction();
    const ref = React.useRef<HTMLDivElement | null>(null);
    const items = [1, 2, 3, 4].filter((o) => lift[o]);
    const shown = items.length > 0;
    React.useEffect(() => {
      const el = ref.current;
      if (!el || !shown) return;
      // Phone: the shelf is pinned above the dock, so shift the plan up by however much the strip
      // would otherwise cover. No spacer is added to the page.
      const set = () => document.documentElement.style.setProperty("--shelfH", `${Math.round(el.offsetHeight) + 8}px`);
      set();
      const ro = new ResizeObserver(set);
      ro.observe(el);
      return () => { ro.disconnect(); document.documentElement.style.removeProperty("--shelfH"); };
    }, [shown]);
    const L = props.lang === "id" ? "id" : "en";
    if (!items.length) return null;
    return (
      <div className="shelfStrip" ref={ref}>
        <div className="shelfStripHead">
          <span className="eyebrow">{props.title || (L === "id" ? "Rak" : "Shelf")}</span>
          <span className="shelfStripHint">{props.hint || (L === "id" ? "Ketuk untuk menurunkan" : "Tap to put back")}</span>
        </div>
        <div className="shelfStripRow">
          {items.map((o) => (
            <button
              type="button"
              key={o}
              className="shelfThumb"
              onFocus={(e) => e.currentTarget.scrollIntoView({ block: "center" })}
              aria-label={`${L === "id" ? "Turunkan" : "Put back"} ${LEAVE_NAMES[o][L === "id" ? 1 : 0]}`}
              onClick={() => {
                const idx = items.indexOf(o);
                setPlanAction(MOVE_KEY[o], false); triggerAction("put back");
                // The thumb that had focus is about to unmount: keep focus on a real element.
                window.setTimeout(() => {
                  const left = Array.from(document.querySelectorAll<HTMLElement>(".shelfThumb"));
                  const next = left[Math.min(idx, left.length - 1)];
                  if (next) { next.focus(); return; }
                  const cands = [document.querySelector(".planShelf"), document.querySelector(".planStatus"), document.querySelector(".planWrap")].filter(Boolean) as HTMLElement[];
                  const b = cands.find((x) => x.getClientRects().length > 0);
                  if (b) { if (!b.hasAttribute("tabindex") && !b.matches("button")) b.setAttribute("tabindex", "-1"); b.focus(); }
                }, 60);
              }}
            >
              <img src={SHELF_SRC[o]} alt="" />
              <b>{LEAVE_NAMES[o][L === "id" ? 1 : 0]}</b>
            </button>
          ))}
        </div>
      </div>
    );
  },
});

const Shell = defineComponent({
  name: "Shell",
  description: "Page frame: headline on top, the scene and panels below.",
  props: z.object({
    headline: z.string(),
    sub: z.string().optional(),
    children: z.array(z.any()),
    compact: reactive(z.boolean()).optional(),
    ctx: z.string().optional(),
    open: reactive(z.boolean()).optional(),
    subShort: z.string().optional(),
    side: z.array(z.any()).optional(),
    warn: z.string().optional(),
    dock: z.array(z.any()).optional(),
    scrollCue: z.string().optional(),
    scrollStart: z.string().optional(),
    lang: z.string().optional(),
    level: reactive(z.number()).optional(),
    under: z.array(z.any()).optional(),
  }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    const field = useStateField<boolean>("compact", Boolean(props.compact));
    const compact = Boolean(field.value);
    const ofield = useStateField<boolean>("open", Boolean(props.open));
    const lfield = useStateField<number>("level", props.level);
    const lvNow = Number(lfield.value ?? 0);
    const L2 = props.lang === "id" ? "id" : "en";
    const levelName = lvNow === 0 ? (L2 === "id" ? "belum ada air" : "dry, water not in yet")
      : lvNow === 1 ? (L2 === "id" ? "setinggi mata kaki, 10 sentimeter" : "ankle deep, 10 centimetres")
      : lvNow === 2 ? (L2 === "id" ? "setinggi lutut, 40 sentimeter" : "knee deep, 40 centimetres")
      : (L2 === "id" ? "setinggi pinggang, 80 sentimeter" : "waist deep, 80 centimetres");
    const wetSub = L2 === "id"
      ? (lvNow === 1 ? "Latihan. Air setinggi mata kaki. Mengetuk barang sudah tidak bisa. Ikuti rencana, pergi saat diperintahkan."
        : lvNow === 2 ? "Latihan. Air setinggi lutut. Tetap ikuti rencana. Pergi saat diperintahkan."
        : "Latihan. Air setinggi pinggang. Pergi saat diperintahkan, dan ikuti arahan resmi.")
      : (lvNow === 1 ? "Drill only. Water is ankle deep. Tapping items is off now. Follow the plan and leave when told."
        : lvNow === 2 ? "Drill only. Water is knee deep. Keep following the plan. Leave when told."
        : "Drill only. Water is waist deep. Leave when told, and follow the official instruction.");
    const panel = usePanelSize();
    const tight = panel.h > 0 && panel.h < 400;
    const [narrow, setNarrow] = React.useState(() => window.innerWidth <= 430);
    React.useEffect(() => {
      const on = () => setNarrow(window.innerWidth <= 430);
      window.addEventListener("resize", on);
      window.addEventListener("orientationchange", on);
      return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
    }, []);
    const [mode, setMode] = React.useState(layoutMode());
    const [big, setBig] = React.useState(() => window.innerWidth >= 1024);
    const [hideChips, setHideChips] = React.useState(false);
    const [fade, setFade] = React.useState({ t: false, b: false });
    React.useEffect(() => {
      let raf = 0, alive = true;
      const measure = () => {
        const side = document.querySelector(".shell .side") as HTMLElement | null;
        const sc = document.getElementById("drill-details");
        const under = document.querySelector(".shell .under") as HTMLElement | null;
        const dock = document.querySelector(".shell .dock") as HTMLElement | null;
        const led = document.querySelector(".side .ledger") as HTMLElement | null;
        if (!side || !sc || !under || !dock || !led) return;
        const contentH = sc.scrollHeight;
        const underH = under.offsetHeight;
        const chipsH = led.offsetHeight;
        const dockH = dock.offsetHeight;
        const sideH = side.clientHeight;
        const availWith = sideH - underH - dockH;
        const availNo = sideH - (underH - chipsH) - dockH;
        const hide = window.innerHeight < 700;
        setHideChips((prev) => (prev === hide ? prev : hide));
        const stage = document.querySelector(".shell .stage") as HTMLElement | null;
        if (stage) stage.style.flex = "";
        const shellEl = document.querySelector(".shell") as HTMLElement | null;
        const sceneEl = document.querySelector(".shell .scene") as HTMLElement | null;
        const sideEl = document.querySelector(".shell .side") as HTMLElement | null;
        if (shellEl && sceneEl && sideEl) {
          const sL = sceneEl.getBoundingClientRect().left;
          const sCs = window.getComputedStyle(sideEl);
          const sR = sideEl.getBoundingClientRect().right - (parseFloat(sCs.paddingRight) || 0);
          shellEl.style.setProperty("--dockL", `${Math.max(0, Math.round(sL))}px`);
          shellEl.style.setProperty("--dockR", `${Math.max(0, Math.round(window.innerWidth - sR))}px`);
        }
      };
      const run = () => {
        if (!alive) return;
        setHideChips((prev) => (prev ? false : prev));
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(() => {
          raf = window.requestAnimationFrame(() => { if (alive) measure(); });
        });
      };
      run();
      const t1 = window.setTimeout(run, 450);
      const t2 = window.setTimeout(run, 1400);
      const on = () => run();
      window.addEventListener("resize", on);
      window.addEventListener("orientationchange", on);
      return () => { alive = false; window.cancelAnimationFrame(raf); window.clearTimeout(t1); window.clearTimeout(t2); window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
    }, [compact, tight, mode]);
    React.useEffect(() => {
      let raf = 0;
      const read = () => {
        const sc = document.getElementById("drill-details");
        if (!sc) return;
        const over = sc.scrollHeight > sc.clientHeight + 2;
        const t = over && sc.scrollTop > 4;
        const b = over && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 4;
        setFade((prev) => (prev.t === t && prev.b === b ? prev : { t, b }));
      };
      const onScroll = () => { window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(read); };
      const sc = document.getElementById("drill-details");
      if (sc) sc.addEventListener("scroll", onScroll, { passive: true });
      read();
      const t1 = window.setTimeout(read, 400);
      const t2 = window.setTimeout(read, 1300);
      window.addEventListener("resize", read);
      return () => { window.cancelAnimationFrame(raf); window.clearTimeout(t1); window.clearTimeout(t2); if (sc) sc.removeEventListener("scroll", onScroll); window.removeEventListener("resize", read); };
    }, [compact, tight, mode]);
    React.useEffect(() => {
      const on = () => { setMode(layoutMode()); setBig(window.innerWidth >= 1024); };
      window.addEventListener("resize", on);
      window.addEventListener("orientationchange", on);
      return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
    }, []);
    return (
      <div className={`shell ${mode}${compact ? " compact" : ""}${Boolean(ofield.value) ? " open" : ""}${tight ? " tight" : ""}${hideChips ? " nochips" : ""}${mode === "wide" && big ? " dockFloat" : ""}`}>
        <div className="headWrap">
          {props.ctx ? <div className="ctx">{props.ctx}</div> : null}
          {props.headline || props.sub ? (
            <header className={compact ? "head compact" : "head"}>
              {props.headline ? <h1 style={narrow ? { lineHeight: 0.98, margin: "0 0 1px" } : undefined}>{props.headline}</h1> : null}
              {props.sub ? <p className="sub" style={narrow ? { lineHeight: 1.13, margin: 0 } : undefined}>{lvNow > 0 ? wetSub : tight && props.subShort ? props.subShort : props.sub}</p> : null}
            </header>
          ) : null}
        </div>
        <div className="stage" role="group" aria-label={props.lang === "id" ? "Gambar ruangan dan barang di lantai" : "Room scene and the items on the floor"} style={narrow ? { margin: "2px 0" } : undefined}>{renderNode(props.children)}</div>
        <div className="side">
          <div className={`sideContent${fade.t ? " fadeT" : ""}${fade.b ? " fadeB" : ""}`} id="drill-details" role="group" aria-label={props.lang === "id" ? "Rencana dan status barang" : "Plan and item status"} tabIndex={0}>{props.side ? renderNode(props.side) : null}</div>
          {props.under ? <div className="under">{renderNode(props.under)}</div> : null}
          {props.dock ? renderNode(props.dock) : null}
        </div>
      </div>
    );
  },
});

const Scene = defineComponent({
  name: "Scene",
  description: "The drawing area. Holds the house, the water and the objects.",
  props: z.object({ children: z.array(z.any()), alarm: z.boolean().optional() }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    const alarm = Boolean(props.alarm);
    React.useEffect(() => {
      document.documentElement.classList.toggle("alarm", alarm);
      return () => document.documentElement.classList.remove("alarm");
    }, [alarm]);
    const box = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
      const el = box.current;
      if (!el) return;
      const read = () => setPanelSize(el.clientWidth, el.clientHeight);
      read();
      const ro = new ResizeObserver(read);
      ro.observe(el);
      window.addEventListener("resize", read);
      return () => {
        ro.disconnect();
        window.removeEventListener("resize", read);
      };
    }, []);
    return (
      <div className="scene" ref={box}>
        <div className="sceneZoom">{renderNode(props.children)}</div>
        <span className={`edgeRed${alarm ? " on" : ""}`} aria-hidden="true" />
      </div>
    );
  },
});

const PLAN_KEY = "watd-plan-v1";
const DRILL_KEY = "watd-drill-v1";
const LANG_KEY = "watd-lang-v1";
const OBJ_ORDER: Record<string, number> = { folder: 1, meds: 2, laptop: 3, bag: 4 };
const MOVE_KEY: Record<number, string> = { 1: "docs", 2: "meds", 3: "laptop", 4: "bag" };
function readTicks(): Record<string, boolean> {
  try { return JSON.parse(window.localStorage.getItem(PLAN_KEY) || "{}") || {}; } catch { return {}; }
}
let completed = readTicks();
const planSubscribers = new Set<() => void>();
function setPlanAction(key: string, value: boolean) {
  if (Boolean(completed[key]) === value) return;
  completed = { ...completed, [key]: value };
  try { localStorage.setItem(PLAN_KEY, JSON.stringify(completed)); } catch { /* storage unavailable */ }
  planSubscribers.forEach(f => f());
}
const getCompleted = () => completed;
// Back to 0/6, every item on the carpet and the water at dry, without a reload.
function clearDrill() {
  completed = {};
  try {
    window.localStorage.removeItem(PLAN_KEY);
    window.localStorage.removeItem(DRILL_KEY);
  } catch { /* storage unavailable */ }
  planSubscribers.forEach((f) => f());
}
function subscribeCompleted(f: () => void) {
  planSubscribers.add(f);
  return () => { planSubscribers.delete(f); };
}
function useTicks() { return React.useSyncExternalStore(subscribeCompleted, getCompleted); }
function useLift(): Record<number, boolean> {
  const ticks = useTicks();
  return { 1: Boolean(ticks.docs), 2: Boolean(ticks.meds), 3: Boolean(ticks.laptop), 4: Boolean(ticks.bag) };
}

const PANEL = { w: 0, h: 0, subs: new Set<() => void>() };

function setPanelSize(w: number, h: number) {
  if (Math.abs(PANEL.w - w) < 0.5 && Math.abs(PANEL.h - h) < 0.5) return;
  PANEL.w = w;
  PANEL.h = h;
  PANEL.subs.forEach((f) => f());
}

function usePanelSize() {
  const [, bump] = React.useState(0);
  React.useEffect(() => {
    const f = () => bump((v) => v + 1);
    PANEL.subs.add(f);
    return () => {
      PANEL.subs.delete(f);
    };
  }, []);
  return PANEL;
}

function layoutMode() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w >= 1024 || (w > h && h < 500)) return "wide";
  if (w >= 768) return "mid";
  return "narrow";
}

// The safe shelf: one ledge pinned to the top of the scene and right-aligned, so it clears the
// bookshelf at every shape and is always inside the visible crop. Slot width comes from the scene
// box, not from the photo, which is why the same shelf works at 390x844, 1440x900 and 980x1740.
function shelfLayout() {
  const w = PANEL.w || 1;
  const h = PANEL.h || 1;
  const pad = Math.max(8, Math.min(14, w * 0.02));
  const top = 6;
  const topPad = Math.max(8, Math.min(14, h * 0.03));
  // The printed gauge stands up the right of the photo, so the ledge has to stop before it:
  // one row of four where that fits, two rows of two where the scene is narrow.
  const c = cover();
  const gaugeX = c.ox + GAUGE.x0 * c.s;
  const gapX = 6;
  const availW = Math.max(120, Math.min(w - pad * 2, gaugeX - pad - 12));
  let cols = 4;
  let slotW = Math.min(88, (availW - gapX * 3) / 4);
  if (slotW < 70) {
    cols = 2;
    slotW = Math.min(88, (availW - gapX) / 2);
  }
  // Below 1024 the ledge is drawn inside the scene, so it has to sit on something that exists in
  // the illustration: the bookcase, which is the shelf in the picture. Above 1024 the ledge is not
  // drawn at all (the panel strip is the shelf), so the old geometry stands.
  if (typeof window !== "undefined" && window.innerWidth < 1024) {
    const bx = Math.round(w * 0.30);
    const bw = Math.max(104, Math.round(w * 0.33));
    const two = Math.min(56, (bw - 6) / 2);
    cols = 2;
    slotW = two;
  }
  const rows = Math.ceil(4 / cols);
  const mobileShelf = typeof window !== "undefined" && window.innerWidth < 1024;
  const itemH = Math.max(28, Math.min(60, slotW * (mobileShelf ? 0.6 : 0.8), h * (mobileShelf ? 0.15 : 0.18)));
  const labelH = Math.max(11, Math.min(14, itemH * 0.42));
  const rowH = Math.round(itemH + 3 + labelH + 4);
  const bandW = Math.round(slotW * cols + gapX * (cols - 1));
  const rowBoard = (r: number) => Math.round(top + topPad + itemH + r * (rowH + 4));
  const mobile = typeof window !== "undefined" && window.innerWidth < 1024;
  const bandLeft = mobile ? Math.round(w * 0.30) : Math.round(pad);
  return {
    top,
    pad,
    cols,
    rows,
    gapX,
    slotW,
    itemH,
    labelH,
    bandW: mobile ? Math.round(slotW * cols + gapX * (cols - 1)) : bandW,
    left: bandLeft,
    bandH: Math.round(rowBoard(rows - 1) - top + 3 + labelH + 4),
    labelFont: Math.max(9, Math.min(11, slotW / 7.4)),
    short: slotW < 62,
    rowBoard,
    gaugeX,
    slotX: (i: number) => bandLeft + (i % cols) * (slotW + gapX) + slotW / 2,
    boardYAt: (i: number) => rowBoard(Math.floor(i / cols)),
  };
}

// An item counts as saved only when it is on the shelf, which is always above the surface.
function savedAbove(order: number, depth: number, lift: Record<number, boolean>) {
  if (!lift[order] || (order === 3 && !lift[4])) return false;
  const c = cover();
  return shelfLayout().rowBoard(0) < c.oy + SCENE.cmY(depth) * c.s;
}
// Fit the 1080x1350 photo to the frame. On tall screens that are at least 768 px wide the whole
// room is shown (width-fit, nothing cropped, the page scrolls instead); everywhere else the photo
// covers the frame, and when that means a horizontal crop it is centred on the four items rather
// than the photo's middle, so the folder and the bag lose about the same at the edges.
const ITEM_BAND_X = 516.5;
function cover() {
  const w = PANEL.w || 1;
  const h = PANEL.h || 1;
  if (typeof window !== "undefined" && window.innerWidth >= 768 && window.innerHeight / window.innerWidth >= 1.6) {
    const s = w / 1080;
    return { w, h, s, ox: 0, oy: 0 };
  }
  const bottom = layoutMode() === "wide" ? 1280 : 1300;
  const s = Math.max(w / 1080, h / bottom);
  const wide = 1080 * s;
  let ox = (w - wide) / 2;
  if (wide > w + 0.5) ox = Math.min(0, Math.max(w - wide, w / 2 - ITEM_BAND_X * s));
  return { w, h, s, ox, oy: h - bottom * s };
}

const SCENE = {
  imgW: 1080,
  imgH: 1350,
  cropTop: 370,
  cropBottom: 1280,
  cropH: 910,
  // The floor of the room in photo pixels, and the scale of the printed wall ruler: its major
  // ticks are 32.4 px apart, which is 10 cm, and 8 of them sit above y=1180. Water heights are
  // measured from the floor, so 10/40/80 cm land on the ruler, on the sofa and on the items.
  floorY: 1180,
  // The room's own floor line, where the wall meets the floor: the printed wall ruler's lowest
  // tick is at y 920 and its ticks are 32.4 px per 10 cm, so its zero is y 952. Water is measured
  // from this line, not from floorY: floorY is where the loose objects stand, ~70 cm nearer the
  // camera, and measuring the water from there put the surface below the back wall and left the
  // floor behind the sofa and the door dry.
  waterFloor: 952,
  pxPerCm: 3.24,
  shelves: { top: 589, mid: 686 },
  shelfScale: { 589: 0.5, 686: 0.62 },
  objects: {
    folder: { asp: 1.1738, x: 230, y: 1252, w: 182, rot: -6, sx: 800, sy: 186, sw: 108 },
    meds: { asp: 0.9235, x: 405, y: 1190, w: 104, rot: 5, sx: 600, sy: 348, sw: 112 },
    laptop: { asp: 1.0438, x: 580, y: 1235, w: 192, rot: -3, sx: 482, sy: 589, sw: 110 },
    bag: { asp: 0.8473, x: 795, y: 1215, w: 152, rot: 7, sx: 522, sy: 686, sw: 116 },
  },
  cmY: (cm: number) => SCENE.floorY - cm * SCENE.pxPerCm,
  userY: (cm: number) => SCENE.floorY - cm * SCENE.pxPerCm - SCENE.cropTop,
  pctX: (x: number) => (x / SCENE.imgW) * 100,
  pctY: (y: number) => ((y - SCENE.cropTop) / SCENE.cropH) * 100,
};

const Room = defineComponent({
  name: "Room",
  description: "The room photograph, full bleed, with the breaker panel lit when the water reaches the sockets.",
  props: z.object({ src: z.string().optional(), breaker: z.string().optional(), lang: z.string().optional() }),
  component: ({ props }) => {
    const p = usePanelSize();
    const c = cover();
    const [failed, setFailed] = React.useState(false);
    const [nonce, setNonce] = React.useState(0);
    React.useEffect(() => {
      const el = document.documentElement;
      if (failed) el.classList.add("roomfail"); else el.classList.remove("roomfail");
      return () => { el.classList.remove("roomfail"); };
    }, [failed]);
    const src = `${props.src || "room.jpg"}${nonce ? `?retry=${nonce}` : ""}`;
    const id = props.lang === "id";
    return (
    <div className="roomArt">
      {failed ? (
        <div className="roomFail" role="alert">
          <p>{id ? "Gambar ruangan gagal dimuat." : "The room image didn't load."}</p>
          <button type="button" onClick={() => {
            setFailed(false); setNonce((n) => n + 1);
            // The Retry button is unmounting: land focus on the scene, not on body.
            window.setTimeout(() => {
              const again = document.querySelector<HTMLElement>(".roomFail button");
              if (again) { again.focus(); return; }
              const item = document.querySelector<HTMLElement>(".stage .item:not([disabled])");
              if (item) { item.focus(); return; }
              const stage = document.querySelector<HTMLElement>(".stage");
              if (stage) { if (!stage.hasAttribute("tabindex")) stage.setAttribute("tabindex", "-1"); stage.focus(); }
            }, 350);
          }}>
            {id ? "Coba lagi" : "Retry"}
          </button>
        </div>
      ) : null}
      <img
        className="roomImg"
        onError={() => setFailed(true)}
        src={src}
        alt=""
        style={{
          left: `${c.ox}px`,
          top: `${c.oy}px`,
          width: `${1080 * c.s}px`,
          height: `${1350 * c.s}px`,
        }}
      />
      <span
        className={`brk${props.breaker === "hot" ? " hot" : ""}`}
        style={{
          left: `${c.ox + 787 * c.s}px`,
          top: `${c.oy + 382 * c.s}px`,
          width: `${113 * c.s}px`,
          height: `${90 * c.s}px`,
        }}
        aria-hidden="true"
      />
      <span className="lip" style={{ top: `${c.oy + 589 * c.s}px`, left: `${c.ox + 418 * c.s}px`, width: `${248 * c.s}px` }} aria-hidden="true" />
      <span className="lip" style={{ top: `${c.oy + 686 * c.s}px`, left: `${c.ox + 418 * c.s}px`, width: `${248 * c.s}px` }} aria-hidden="true" />
    </div>
    );
  },
});

// The depth gauge stands on the floor beside the door. Its ticks are 10 cm apart at the same
// scale as the printed wall ruler, so it reads as one scale, and the water line meets it at the
// height the panel talks about. It is drawn before the water so the submerged part is under it.
const GAUGE = { x0: 868, x1: 914, topCm: 130 };
const Ruler = defineComponent({
  name: "Ruler",
  description: "The depth marker, sitting on the room's printed wall ruler, which already carries the scale.",
  props: z.object({ level: reactive(z.number()) }),
  component: ({ props }) => {
    usePanelSize();
    const field = useStateField<number>("level", props.level);
    const level = Number(field.value ?? 0);
    const cm = level === 0 ? 0 : level === 1 ? 10 : level === 2 ? 40 : 80;
    const c = cover();
    const px = (v: number) => c.ox + v * c.s;
    const y = c.oy + (SCENE.waterFloor - cm * SCENE.pxPerCm) * c.s;
    const left = px(GAUGE.x0) - 8 * c.s;
    const width = (GAUGE.x1 - GAUGE.x0 + 12) * c.s;
    // The room illustration prints the ruler as ticks only, so the numbers are ours: they sit
    // entirely left of the tick column, on the wall, so no label is ever clipped by the ruler.
    const every = 20 * SCENE.pxPerCm * c.s >= 16 ? 20 : 40;
    const fs = Math.max(7, Math.min(11, width * 0.34));
    const nums: number[] = [];
    for (let v = 0; v <= 120; v += every) nums.push(v);
    return (
      <React.Fragment>
        <div className="gaugeScale" aria-hidden="true" style={{ left: `${c.ox + GAUGE.x0 * c.s - 1}px`, top: 0, height: `${c.h}px` }}>
          {nums.map((v) => (
            <span key={v} className="gaugeNum" style={{ top: `${c.oy + (SCENE.waterFloor - v * SCENE.pxPerCm) * c.s}px`, fontSize: `${fs}px` }}>{v}</span>
          ))}
        </div>
        <div className="gauge" aria-hidden="true" style={{ left: `${left}px`, top: `${y}px`, width: `${width}px`, height: 0, opacity: cm === 0 ? 0 : 1 }}>
          <span className="gaugeMark" />
        </div>
      </React.Fragment>
    );
  },
});

// The live depth pill, attached to the right edge of the gauge at the waterline.
// The depth pill sits right of the gauge when the scene has room, otherwise left of it, so it is
// never clipped by the scene edge or its rounded corner.
const BADGE_W = 62;
function badgeLeft(c: { ox: number; s: number }) {
  const w = PANEL.w || 1;
  const right = c.ox + GAUGE.x1 * c.s + 4;
  if (right + BADGE_W <= w - 10) return right;
  return Math.max(8, c.ox + GAUGE.x0 * c.s - 4 - BADGE_W);
}
const RulerBadge = defineComponent({
  name: "RulerBadge",
  description: "Current depth, pinned to the gauge at the surface.",
  props: z.object({ level: reactive(z.number()) }),
  component: ({ props }) => {
    usePanelSize();
    const field = useStateField<number>("level", props.level);
    const lv = Number(field.value ?? 0);
    const cm = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    const [shown, setShown] = React.useState(cm);
    const from = React.useRef(cm);
    React.useEffect(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = cm; setShown(cm); return; }
      const a = from.current;
      const b = cm;
      const t0 = performance.now();
      let raf = 0;
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 2000);
        const e = 1 - Math.pow(1 - k, 3);
        setShown(Math.round(a + (b - a) * e));
        if (k < 1) raf = requestAnimationFrame(tick);
        else from.current = b;
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [cm]);
    const c = cover();
    return (
      <div className="rulerBadge" aria-hidden="true">
        <span className="cmPill" style={{ left: `${badgeLeft(c)}px`, top: `${c.oy + (SCENE.waterFloor - shown * SCENE.pxPerCm) * c.s}px` }}>{cm} cm</span>
      </div>
    );
  },
});

const Water = defineComponent({
  name: "Water",
  description: "Layered water over the room: body, surface highlight, caustic sheen, ripples and rings at the floor.",
  props: z.object({ level: reactive(z.number()) }),
  component: ({ props }) => {
    usePanelSize();
    const field = useStateField<number>("level", props.level);
    const level = Number(field.value ?? 0);
    const cm = level === 0 ? 0 : level === 1 ? 10 : level === 2 ? 40 : 80;
    const c = cover();
    const W = c.w;
    const H = c.h;
    const surface = c.oy + (SCENE.waterFloor - cm * SCENE.pxPerCm) * c.s;
    const cx = (v: number) => c.ox + v * c.s;
    // One wavy surface: a repeating crest that slides sideways, over a soft sheen. No hard
    // vertical shapes inside the water, so a submerged object still reads as under it.
    const per = Math.max(90, W / 3);
    const amp = Math.max(1.1, 2.6 * c.s);
    let wave = `M ${-per} 0`;
    for (let x = -per; x < W + per; x += per) {
      wave += ` q ${per * 0.25} ${-amp} ${per * 0.5} 0 q ${per * 0.25} ${amp} ${per * 0.5} 0`;
    }
    const waveLine = wave;
    wave += ` L ${W + per} 6 L ${-per} 6 Z`;
    return (
      <svg className="waterLayer" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id="wClip">
            <rect x={c.ox} y={c.oy} width={1080 * c.s} height={1350 * c.s} />
          </clipPath>
          <linearGradient id="wBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a788c" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#083c50" stopOpacity="0.62" />
          </linearGradient>
          <linearGradient id="wRefl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c9f4ff" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#c9f4ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wMir" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dff6ff" stopOpacity="0.3" />
            <stop offset="55%" stopColor="#a9dff0" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#8ecfdf" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wDamp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#08272f" stopOpacity="0.5" />
            <stop offset="60%" stopColor="#0b3a42" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0b3a42" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wReflV" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eafcff" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#cdeef8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#bfe6f0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="wNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b4657" stopOpacity="0" />
            <stop offset="55%" stopColor="#0b4657" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#073441" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="wEdge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4fdff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#f4fdff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath="url(#wClip)">
        <g className="water" style={{ transform: `translateY(${surface}px)`, opacity: cm === 0 ? 0 : 1 }}>
          <g className="wBodyG" style={{ opacity: cm === 10 ? 0.72 : cm === 40 ? 0.9 : 1 }}>
            <rect x="0" y="0" width={W} height={H} fill="url(#wBody)" />
          </g>
          <g className="wTopG" style={{ ["--per" as any]: `${per}px` }}>
          <path className="wave" d={wave} fill="#f2fdff" opacity={cm === 10 ? 1 : 0.94} />
          {/* At ankle depth the water is only a hand's width tall, so the surface itself has to
              carry the line: a crisp crest plus a shadow under it, still a line, not a band. */}
          {cm === 10 ? (
            <>
              <path d={waveLine} fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" />
              <rect x="0" y="6" width={W} height="2.2" fill="#eafcff" opacity="0.92" />
              <rect x="0" y="8.4" width={W} height="1.3" fill="#062a35" opacity="0.45" />
            </>
          ) : null}
          <rect x="0" y="6" width={W} height="1.4" fill="#a8e8f7" opacity="0.6" />
          <rect x="0" y="6" width={W} height="16" fill="url(#wRefl)" />
          <g className="mirror" opacity={cm === 10 ? 0.22 : 0.42}>
            <rect x="0" y="7" width={W} height="30" fill="url(#wMir)" />
          </g>
          <rect x="0" y="0" width="22" height="46" fill="url(#wEdge)" />
          <rect x={W - 22} y="0" width="22" height="46" fill="url(#wEdge)" />
          <g className="rip">
            <ellipse cx={cx(250)} cy="7" rx={120 * c.s} ry="1.8" fill="#f6feff" opacity="0.5" />
            <ellipse cx={cx(600)} cy="9" rx={90 * c.s} ry="1.5" fill="#f6feff" opacity="0.34" />
            <ellipse cx={cx(830)} cy="6.6" rx={70 * c.s} ry="1.3" fill="#f6feff" opacity="0.28" />
          </g>
          <g className="caustics">
            <rect x="0" y="11" width={W} height="1.1" fill="#d8f8ff" opacity="0.24" />
            <rect x="0" y="15" width={W} height="0.9" fill="#d8f8ff" opacity="0.16" />
            <rect x="0" y="19" width={W} height="0.8" fill="#d8f8ff" opacity="0.1" />
          </g>
          <g className="shim" style={{ ["--shim" as any]: cm === 10 ? "6s" : cm === 40 ? "7.5s" : "9s" }}>
            <rect x={W * 0.04} y="7.6" width={W * 0.3} height="1.6" fill="#ffffff" opacity="0.5" />
            <rect x={W * 0.46} y="8.8" width={W * 0.22} height="1.2" fill="#eaffff" opacity="0.36" />
            <rect x={W * 0.68} y="7.2" width={W * 0.27} height="1.5" fill="#ffffff" opacity="0.3" />
          </g>
          <g className="damp" opacity={cm === 10 ? 0.5 : 0.32}>
            <rect x="0" y="12" width={W} height="14" fill="url(#wDamp)" />
          </g>
          {/* The near carpet sits far below the waterline, so at ankle depth the body alone reads
              thin. This deepens the foreground only, leaving the surface line where it is. */}
          <rect x="0" y={H * 0.5} width={W} height={H * 0.5} fill="url(#wNear)" opacity={cm === 10 ? 0.9 : cm === 40 ? 0.5 : 0.22} />
          </g>
        </g>

        </g>
      </svg>
    );
  },
});

const Item = defineComponent({
  name: "Item",
  description: "One object in the room. Tap it to lift it onto the shelf above the water.",
  props: z.object({
    label: z.string(),
    shape: z.enum(["folder", "bottle", "tv", "bag"]),
    src: z.string(),
    x: z.number(),
    y: z.number(),
    w: z.number(),
    sx: z.number(),
    sy: z.number(),
    sw: z.number(),
    order: z.number(),
    lifted: reactive(z.boolean()),
    threatened: reactive(z.boolean()).optional(),
    locked: reactive(z.boolean()).optional(),
    rot: z.number().optional(),
    ratio: z.number().optional(),
    level: reactive(z.number()).optional(),
  }),
  component: ({ props }) => {
    usePanelSize();
    const field = useStateField<boolean>("lifted", props.lifted);
    const liftMap = useLift();
    const forced = liftMap[props.order];
    const up = Boolean(forced);
    const triggerAction = useTriggerAction();
    const lockedByMode = Boolean(props.locked) && !up;
    const [lit, setLit] = React.useState(false);
    React.useEffect(() => {
      if (!props.threatened) {
        setLit(false);
        return;
      }
      const id = setTimeout(() => setLit(true), props.order * 200);
      return () => clearTimeout(id);
    }, [props.threatened, props.order]);
    const lfield = useStateField<number>("level", props.level ?? 0);
    const lv = Number(lfield.value ?? 0);
    const cm = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    const hPx = props.w * (props.ratio ?? 1);
    const surfaceY = SCENE.cmY(cm);
    const wet = Math.max(0, Math.min(1, (surfaceY - (props.y - hPx)) / hPx));
    const locked = lockedByMode || (!savedAbove(props.order, cm, liftMap) && cm >= Math.round(hPx / SCENE.pxPerCm));
    const sub = cm === 0 || savedAbove(props.order, cm, liftMap) ? 0 : Math.min(1, cm / (hPx / SCENE.pxPerCm));
    const danger = lv === 0 && lit && !up && !locked;
    const c = cover();
    // on a very short panel the room crop is small: keep the object inside it
    const aspect = props.ratio ?? 1;
    const shelf = shelfLayout();
    const fit = Math.min(props.w, (0.55 * c.h) / Math.max(0.0001, c.s * aspect));
    const floorXs = [SCENE.objects.folder.x, SCENE.objects.meds.x, SCENE.objects.laptop.x, SCENE.objects.bag.x].sort((a, b) => a - b);
    const slot = floorXs.indexOf(props.x);
    const gapL = slot > 0 ? props.x - floorXs[slot - 1] : Infinity;
    const gapR = slot >= 0 && slot < floorXs.length - 1 ? floorXs[slot + 1] - props.x : Infinity;
    const hitW = Math.max(28, Math.min(44, Math.min(gapL, gapR) * c.s));
    return (
      <>
        <button
          type="button"
          className={`item${up ? " up" : ""}${danger ? " danger" : ""}${locked ? " locked" : ""}${sub > 0 ? " sub" : ""}${locked && sub > 0 ? " lost" : ""}`}
          style={{
            left: `${up ? shelf.slotX(props.order - 1) : c.ox + props.x * c.s}px`,
            top: `${up ? shelf.boardYAt(props.order - 1) : c.oy + props.y * c.s}px`,
            width: `${up ? Math.min(shelf.itemH / aspect, shelf.slotW - 12) : fit * c.s}px`,
            transform: `translate(calc(-50% + ${sub > 0 ? 2.5 : 0}px), -100%) rotate(${up ? 0 : props.rot ?? 0}deg)`,
            ["--hitw" as string]: `${hitW}px`,
            opacity: 1,
             
          }}
          disabled={lv > 0 || locked}
          aria-pressed={up}
          data-above={savedAbove(props.order, cm, liftMap)}
          aria-label={props.label}
          onClick={() => {
            if (lv > 0 || locked) return;
            // Lifting or putting back re-renders the scene, which drops focus to the body. Put it
            // back on this item in its new state, or on the next item still in play.
            const keep = () => window.setTimeout(() => {
              const all = Array.from(document.querySelectorAll<HTMLElement>(".stage .item"));
              // A lifted item is display:none in the scene (it is drawn on the shelf), so only
              // count items that are actually on screen and enabled.
              const usable = (el: HTMLElement) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0;
              const mine = all.find((el) => el.getAttribute("aria-label") === props.label && usable(el));
              const next = all.find((el) => usable(el) && el.getAttribute("aria-pressed") !== "true");
              const t = mine || next || all.find(usable);
              if (t) { t.focus(); return; }
              const stage = document.querySelector<HTMLElement>(".stage");
              if (stage) { if (!stage.hasAttribute("tabindex")) stage.setAttribute("tabindex", "-1"); stage.focus(); }
            }, 80);
            if (up) {
              field.setValue(false);
              setPlanAction(MOVE_KEY[props.order], false);
              triggerAction(props.label);
              keep();
              return;
            }
            field.setValue(true);
            setPlanAction(MOVE_KEY[props.order], true);
            triggerAction(props.label);
            keep();
          }}
        >
          <span className="glow" aria-hidden="true" />
          <span className={`sit${up ? " on" : ""}`} aria-hidden="true" />
          <span className="thin" aria-hidden="true" />
          <img
            className="cutout"
            src={props.src}
            alt=""
            style={up ? { height: `${shelf.itemH}px`, width: "100%", objectFit: "contain", objectPosition: "50% 100%" } : undefined}
          />
          <span className="tintOv" style={{ clipPath: `inset(${(1 - sub) * 100}% 0 0)`, maskImage: `url(${props.src})` }} aria-hidden="true" />

        </button>
      </>
    );
  },
});

const LevelRow = defineComponent({
  name: "LevelRow",
  description: "The three water-level buttons.",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return <div className="levels">{renderNode(props.children)}</div>;
  },
});

const LevelBtn = defineComponent({
  name: "LevelBtn",
  description: "Big button that sets the water level.",
  props: z.object({
    label: z.string(),
    sub: z.string().optional(),
    on: reactive(z.boolean()).optional(),
    act: action().optional(),
  }),
  component: ({ props }) => {
    const triggerAction = useTriggerAction();
    return (
      <button
        type="button"
        className={`lvl${props.on ? " on" : ""}`}
        aria-pressed={Boolean(props.on)}
        onClick={() => { window.scrollTo({ top: 0, behavior: "auto" }); triggerAction(props.label, undefined, props.act); }}
      >
        <span>{props.label}</span>
        {props.sub ? <small>{props.sub}</small> : null}
      </button>
    );
  },
});

const Btn = defineComponent({
  name: "Btn",
  description: "A wide action button.",
  props: z.object({
    label: z.string(),
    tone: z.enum(["primary", "danger", "ghost", "escape"]).optional(),
    act: action().optional(),
  }),
  component: ({ props }) => {
    const triggerAction = useTriggerAction();
    return (
      <button
        type="button"
        className={`btn ${props.tone || "primary"}`}
        onClick={() => triggerAction(props.label, undefined, props.act)}
      >
        {props.label}
      </button>
    );
  },
});

const Onboarding = defineComponent({
  name: "Onboarding",
  description: "One-time hint on the first screen. Dismissing stores it so it never returns.",
  props: z.object({ text: z.string(), dismiss: z.string() }),
  component: ({ props }) => {
    const [show, setShow] = React.useState<boolean>(false);
    React.useEffect(() => {
      try {
        setShow(window.localStorage.getItem("watd.hint") !== "1");
      } catch {
        setShow(true);
      }
    }, []);
    if (!show) return null;
    return (
      <div className="hint">
        <p>{props.text}</p>
        <button
          type="button"
          className="btn ghost hintBtn"
          onClick={() => {
            try {
              window.localStorage.setItem("watd.hint", "1");
            } catch {
              /* storage unavailable: the hint simply shows again next time */
            }
            setShow(false);
          }}
        >
          {props.dismiss}
        </button>
      </div>
    );
  },
});

const Card = defineComponent({
  name: "Card",
  description: "A block of text: a step, a warning or a note.",
  props: z.object({
    title: z.string().optional(),
    body: z.string(),
    tone: z.enum(["neutral", "warn", "danger", "safe"]).optional(),
    glyph: z.string().optional(),
    cls: z.string().optional(),
    lead: z.string().optional(),
    leadShort: z.string().optional(),
    h: z.boolean().optional(),
    lang: z.string().optional(),
  }),
  component: ({ props }) => {
    const id = props.lang === "id";
    return (
    <div className={`card ${props.tone || "neutral"}${props.cls ? " " + props.cls : ""}${props.body ? "" : " leadOnly"}`}>
      {props.glyph ? (props.h ? <h2 className="eyebrow cardH">{props.glyph}</h2> : <div className="eyebrow">{props.glyph}</div>) : null}
      {props.lead ? <p className="cardLead">{window.innerWidth < 430 && props.leadShort ? props.leadShort : props.lead}</p> : null}
      {props.title ? <strong>{props.title}</strong> : null}
      {props.body ? <p>{props.body}</p> : null}
      {props.cls === "srcCard" ? (
        <p className="srcLinks">
          <a href="https://www.bnpb.go.id/berita/banjir">BNPB</a>{id ? ", " : ", "}
          <a href="https://www.cdc.gov/floods/safety/reentering-your-flooded-home-safety.html">CDC</a>{id ? " dan " : " and "}
          <a href="https://www.weather.gov/safety/flood-during">{id ? "Dinas Cuaca AS" : "US National Weather Service"}</a>
        </p>
      ) : null}
    </div>
    );
  },
});

const Line = defineComponent({
  name: "Line",
  description: "A single line of text, no card.",
  props: z.object({ text: z.string(), tone: z.enum(["neutral", "warn", "beat"]).optional() }),
  component: ({ props }) => (props.text ? <p className={`line ${props.tone || "neutral"}`}>{props.text}</p> : null),
});

const extraCss = `
.dock .levels .lvl{height:48px;min-height:48px;max-height:48px}
.shelfRow{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:48px;
  padding:8px 10px;border-radius:10px;border:1px solid #2b3d52;background:#101c2b;color:#eaf2fb;text-align:left;cursor:pointer;font-family:inherit}
.shelfRow b{font-size:13.5px;font-weight:800}
.shelfRow span{font-size:11.5px;color:#9fb3c9}
.sheet li + li{margin-top:6px}
`;
const SOURCE_CHECKED = { en: "19 December 2026", id: "19 Desember 2026" };
const RISE = 8; // cm per minute: our own assumption, stated on screen
const LEDGER_ROWS = [
  { k: "folder", name: "Documents", o: 1, hint: "Passport, lease, insurance. Paper does not come back." },
  { k: "meds", name: "Medicine", o: 2, hint: "Prescriptions and what you take every day." },
  { k: "laptop", name: "Laptop", o: 3, hint: "Work and photos live here." },
  { k: "bag", name: "Bag", o: 4, hint: "Dry clothes, charger, water. It leaves with you." },
]
  .map((r) => {
    const o = (SCENE.objects as any)[r.k];
    return { ...r, h: Math.round((o.w * o.asp) / SCENE.pxPerCm) };
  })
  .sort((a, b) => a.h - b.h);

const PLAN_NAMES: Record<string, [string, string]> = {
  meds: ["Medicine", "Obat"],
  laptop: ["Laptop", "Laptop"],
  folder: ["Documents", "Dokumen"],
  bag: ["Bag", "Tas"],
};
const PLAN: Record<string, { title: string; rows: { k: string; t: string; w?: string; obj?: string }[] }[]> = {
  en: [
    { title: "Before water enters", rows: [
      { k: "breaker", t: "Switch off the main breaker.", w: "Only if the breaker and the whole route are dry and safe." },
      { k: "meds", t: "Lift the medicine to the top shelf.", obj: "meds" },
      { k: "laptop", t: "Unplug the laptop and pack it in the bag.", obj: "laptop" },
      { k: "docs", t: "Move the documents to the wall shelf.", obj: "folder" },
      { k: "bag", t: "Lift the bag and fill it: clothes, charger, water.", w: "It leaves with you.", obj: "bag" },
      { k: "meet", t: "Agree a meeting point with everyone here.", w: "Everyone knows where to go." },
    ] },
    { title: "Water is inside", rows: [
      { k: "route", t: "Check for a dry exit.", w: "Never cross floodwater." },
      { k: "people", t: "Keep people together.", w: "Help them find a dry exit." },
      { k: "alert", t: "Alert everyone in the room.", w: "Make sure they know to leave safely." },
      { k: "leaveStuff", t: "Leave belongings behind.", w: "Do not delay to collect anything." },
      { k: "tell", t: "Tell someone where you are going.", w: "So they know where to look." },
      { k: "shoes", t: "Put on shoes if they are within reach.", w: "Do not cross water to get them." },
    ] },
    { title: "Get people to safety", rows: [
      { k: "noswitch", t: "Do not touch the switches or the sockets.", w: "Stay away from electricity." },
      { k: "leaveStuff", t: "Leave belongings behind.", w: "Do not delay to collect anything." },
      { k: "helpPeople", t: "Alert others nearby.", w: "Help them leave without crossing water." },
      { k: "door", t: "Leave by a safe, dry route.", w: "If trapped, move higher safely and call for help." },
      { k: "water", t: "Do not walk or drive through floodwater.", w: "Moving water knocks people over." },
      { k: "tell", t: "Tell someone where you are going.", w: "So they know where to look." },
    ] },
  ],
  id: [
    { title: "Sebelum air masuk", rows: [
      { k: "breaker", t: "Matikan sakelar utama.", w: "Hanya jika MCB dan seluruh jalur ke sana kering dan aman." },
      { k: "meds", t: "Naikkan obat ke rak atas.", obj: "meds" },
      { k: "laptop", t: "Cabut laptop dan masukkan ke tas.", obj: "laptop" },
      { k: "docs", t: "Pindahkan dokumen ke rak dinding.", obj: "folder" },
      { k: "bag", t: "Angkat tas dan isi: pakaian, charger, air.", w: "Tas pergi bersamamu.", obj: "bag" },
      { k: "meet", t: "Sepakati titik kumpul dengan semua orang di sini.", w: "Semua tahu harus ke mana." },
    ] },
    { title: "Air sudah masuk", rows: [
      { k: "route", t: "Cari jalan keluar kering.", w: "Jangan terobos banjir." },
      { k: "people", t: "Tetap bersama.", w: "Bantu cari jalan kering." },
      { k: "alert", t: "Beri tahu semua orang di ruangan.", w: "Pastikan mereka tahu cara keluar dengan aman." },
      { k: "leaveStuff", t: "Tinggalkan barang bawaan.", w: "Jangan tunda untuk mengambil barang." },
      { k: "tell", t: "Beri tahu orang lain tujuanmu.", w: "Supaya mereka tahu harus mencari ke mana." },
      { k: "shoes", t: "Pakai sepatu jika masih terjangkau.", w: "Jangan menyeberangi air untuk mengambilnya." },
    ] },
    { title: "Bawa semua keluar", rows: [
      { k: "noswitch", t: "Jangan sentuh sakelar atau stopkontak.", w: "Jauhi listrik." },
      { k: "leaveStuff", t: "Tinggalkan barang bawaan.", w: "Jangan tunda untuk mengambil barang." },
      { k: "helpPeople", t: "Beri tahu orang di sekitar.", w: "Bantu mereka keluar tanpa menyeberangi air." },
      { k: "door", t: "Keluar lewat jalur kering.", w: "Jika terjebak, naik lebih tinggi dan minta bantuan." },
      { k: "water", t: "Jangan terobos air banjir.", w: "Air mengalir menjatuhkan orang." },
      { k: "tell", t: "Beri tahu ke mana kamu pergi.", w: "Supaya mereka tahu carimu." },
    ] },
  ],
};

const Plan = defineComponent({
  name: "Plan",
  description: "The action checklist for the current water level: rows to tick, a count, and a copy button.",
  props: z.object({
    level: reactive(z.number()),
    mode: z.string().optional(),
    copyLabel: z.string().optional(),
    copiedLabel: z.string().optional(),
    foot: z.string().optional(),
    warn: z.string().optional(),
    lang: z.string().optional(),
    reset: action().optional(),
  }),
  component: ({ props }) => {
    const field = useStateField<number>("level", props.level);
    const triggerAction = useTriggerAction();
    const lv = Number(field.value ?? 0);
    if (props.mode === "done") return null;
    const depth = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    const which = lv >= 2 ? 2 : lv >= 1 ? 1 : 0;
    const L = props.lang === "id" ? "id" : "en";
    const plan = PLAN[L][which];
    const ticks = useTicks();
    const liftMap = useLift();
    const [copied, setCopied] = React.useState(false);
    const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    const rows = plan.rows.map((r) => {
      const o = r.obj ? (SCENE.objects as any)[r.obj] : null;
      const h = o ? Math.round((o.w * o.asp) / SCENE.pxPerCm) : 0;
      const order = r.obj ? OBJ_ORDER[r.obj] : 0;
      const saved = order > 0 && savedAbove(order, depth, liftMap);
      const under = Boolean(o) && !saved && depth >= h;
      const unavailable = false;
      const name = r.obj ? PLAN_NAMES[r.obj][L === "id" ? 1 : 0] : "";
      const verb = r.obj === "folder" ? (L === "id" ? "sudah tenggelam" : "are under") : (L === "id" ? "sudah tenggelam" : "is under");
      const pending = order === 3 && Boolean(liftMap[3]) && !saved;
      const why = order === 3 && liftMap[3] && !saved
        ? (L === "id" ? "Sudah di tas. Angkat tas dari lantai." : "Packed. Lift the bag off the floor.")
        : saved
        ? (L === "id" ? "Di atas permukaan air simulasi." : "Above the simulated waterline.")
        : under
        ? (L === "id" ? `${name} ${verb}. Jangan meraih barang melewati air.` : `${name} ${verb}. Do not reach through water.`)
        : (r.w || `${h} cm, ${L === "id" ? "tenggelam dalam" : "under in"} ${mmss(Math.round(((h - depth) / RISE) * 60))}`)
          + (r.obj === "laptop" && lv === 0 ? (L === "id" ? ". Hanya jika steker dan lantai di sekitarnya kering." : ". Only if the plug and the floor around it are dry.") : "");
      return { ...r, why, pending, under: under || unavailable, done: !under && !unavailable && (r.obj ? saved : Boolean(ticks[r.k])) };
    });
    const doneCount = rows.filter((r) => r.done).length;
    // A step that is packed but not finished still counts toward what the counter shows, so the
    // lift registers at once; the row itself stays unfinished until the bag leaves the floor.
    const packedCount = rows.filter((r) => r.done || r.pending).length;
    const packedPending = packedCount - doneCount;
    const prevKeys = PLAN[L].slice(0, which).flatMap((p) => p.rows.map((r) => r.k));
    const prevTotal = prevKeys.length;
    const prevDone = prevKeys.filter((k) => Boolean(ticks[k])).length;
    const toggle = (k: string) => setPlanAction(k, !getCompleted()[k]);
    const resetDrill = () => {
      clearDrill();
      triggerAction("reset drill", undefined, props.reset);
    };
    const copy = () => {
      const levelLine = L === "id"
        ? `Level air: ${lv === 0 ? "belum ada air (0 cm)" : lv === 1 ? "setinggi mata kaki (10 cm)" : lv === 2 ? "setinggi lutut (40 cm)" : "setinggi pinggang (80 cm)"}`
        : `Water level: ${lv === 0 ? "dry, water not in yet (0 cm)" : lv === 1 ? "ankle deep (10 cm)" : lv === 2 ? "knee deep (40 cm)" : "waist deep (80 cm)"}`;
      const text = [
        plan.title,
        levelLine,
        ...rows.map((r) => `[${r.done ? "x" : " "}] ${r.t}${r.why ? ` - ${r.why}` : ""}`),
        "",
        props.warn || "",
        props.foot || "",
        "https://wateratthedoor.pages.dev/",
      ].join("\n");
      const keep = document.activeElement as HTMLElement | null;
      const flash = () => {
        setCopied(true);
        if (keep && typeof keep.focus === "function") keep.focus({ preventScroll: true });
        window.setTimeout(() => setCopied(false), 2000);
      };
      const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch { /* nothing left to try */ }
        document.body.removeChild(ta);
        if (keep && typeof keep.focus === "function") keep.focus({ preventScroll: true });
        flash();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(flash).catch(fallback);
      } else fallback();
    };
    const [sheet, setSheet] = React.useState(false);
    const [shelfOpen, setShelfOpen] = React.useState(false);
    const shelfRef = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
      if (!shelfOpen) return;
      const t = window.setTimeout(() => { const b = shelfRef.current?.querySelector("button"); if (b) (b as HTMLElement).focus(); }, 30);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") { e.preventDefault(); setShelfOpen(false); return; }
        if (e.key !== "Tab") return;
        const el = shelfRef.current;
        if (!el) return;
        const f = Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]')).filter((x) => x.offsetParent !== null);
        if (!f.length) { e.preventDefault(); return; }
        const first = f[0], last = f[f.length - 1], a = document.activeElement as HTMLElement | null;
        if (e.shiftKey) { if (a === first || !el.contains(a)) { e.preventDefault(); last.focus(); } }
        else if (a === last || !el.contains(a)) { e.preventDefault(); first.focus(); }
      };
      const marked: Element[] = [];
      const el0 = shelfRef.current;
      if (el0) {
        let node: Element | null = el0;
        while (node && node !== document.body) {
          const parent: Element | null = node.parentElement;
          if (!parent) break;
          for (const sib of Array.from(parent.children)) {
            if (sib === node || el0.contains(sib) || sib.contains(el0)) continue;
            if (!sib.hasAttribute("inert")) { sib.setAttribute("inert", ""); sib.setAttribute("aria-hidden", "true"); marked.push(sib); }
          }
          node = parent;
        }
      }
      document.addEventListener("keydown", onKey);
      return () => {
        window.clearTimeout(t);
        document.removeEventListener("keydown", onKey);
        marked.forEach((x) => { x.removeAttribute("inert"); x.removeAttribute("aria-hidden"); });
        const chip = document.querySelector(".planShelf") as HTMLElement | null;
        if (chip) chip.focus();
      };
    }, [shelfOpen]);
    const depthCm = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    // The shelf is what you are holding: anything lifted off the floor, whether or not the plan
    // counts it as saved yet. The chip counts exactly these rows.
    const shelfItems = LEDGER_ROWS.filter((r) => Boolean(liftMap[r.o])).map((r) => ({ o: r.o, name: L === "id" ? PLAN_NAMES[r.k][1] : r.name }));
    const itemRows = LEDGER_ROWS.map((r) => {
      const saved = savedAbove(r.o, depthCm, liftMap);
      const st = saved ? (L === "id" ? "Aman" : "Saved")
        : depthCm >= r.h ? (L === "id" ? "Terendam" : "Underwater")
        : depthCm > 0 ? (L === "id" ? "Berisiko" : "At risk")
        : (L === "id" ? "Kering" : "Dry");
      return { name: L === "id" ? PLAN_NAMES[r.k][1] : r.name, h: r.h, st, saved };
    });
    const savedCount = shelfItems.length;
    const sheetRef = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
      if (!sheet) return;
      const el = sheetRef.current;
      const btn = el ? el.querySelector("button") as HTMLElement | null : null;
      if (btn) btn.focus();
      const marked: Element[] = [];
      if (el) {
        let node: Element | null = el;
        while (node && node !== document.body) {
          const parent: Element | null = node.parentElement;
          if (!parent) break;
          for (const sib of Array.from(parent.children)) {
            if (sib === node || el.contains(sib) || sib.contains(el)) continue;
            if (!sib.hasAttribute("inert")) { sib.setAttribute("inert", ""); sib.setAttribute("aria-hidden", "true"); marked.push(sib); }
          }
          node = parent;
        }
      }
      const onKey = (e: KeyboardEvent) => {
        if (!el) return;
        if (e.key === "Escape") { e.preventDefault(); setSheet(false); return; }
        if (e.key !== "Tab") return;
        const f = Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter((x) => x.offsetParent !== null || x === document.activeElement);
        if (!f.length) { e.preventDefault(); return; }
        const first = f[0], last = f[f.length - 1], a = document.activeElement as HTMLElement | null;
        if (e.shiftKey) { if (a === first || !el.contains(a)) { e.preventDefault(); last.focus(); } }
        else if (a === last || !el.contains(a)) { e.preventDefault(); first.focus(); }
      };
      window.addEventListener("keydown", onKey);
      return () => { window.removeEventListener("keydown", onKey); marked.forEach((x) => { x.removeAttribute("inert"); x.removeAttribute("aria-hidden"); }); const cands = [document.querySelector(".planStatus"), document.querySelector(".planShelf"), document.querySelector(".planWrap")].filter(Boolean) as HTMLElement[];
        const b = cands.find((x) => x.getClientRects().length > 0) || (document.querySelector(".planWrap") as HTMLElement | null);
        if (b) { if (!b.hasAttribute("tabindex") && !b.matches("button")) b.setAttribute("tabindex", "-1"); b.focus(); } };
    }, [sheet]);
    // While a sheet is open the page behind it must not move, by touch, wheel or script. The
    // body is pinned at the current offset and released back onto the same offset on close.
    React.useEffect(() => {
      if (!shelfOpen && !sheet) return;
      const html = document.documentElement;
      const scrolls = html.scrollHeight > window.innerHeight + 2;
      const y = window.scrollY || 0;
      if (scrolls) {
        html.classList.add("sheetLock");
        document.body.style.top = `-${y}px`;
      }
      return () => {
        html.classList.remove("sheetLock");
        document.body.style.top = "";
        if (scrolls) window.scrollTo(0, y);
      };
    }, [shelfOpen, sheet]);
    const [announce, setAnnounce] = React.useState("");
    React.useEffect(() => {
      setAnnounce(L === "id"
        ? `Level air ${lv === 0 ? "kering" : lv === 1 ? "setinggi mata kaki, 10 cm" : lv === 2 ? "setinggi lutut, 40 cm" : "setinggi pinggang, 80 cm"}. ${doneCount} dari ${rows.length} langkah selesai.`
        : `Water level ${lv === 0 ? "dry" : lv === 1 ? "ankle deep, 10 centimetres" : lv === 2 ? "knee deep, 40 centimetres" : "waist deep, 80 centimetres"}. ${doneCount} of ${rows.length} steps done.`);
    }, [lv, doneCount, rows.length, L]);
    const wrapRef = React.useRef<HTMLDivElement | null>(null);
    const [moreBelow, setMoreBelow] = React.useState(false);
    const [rowsFit, setRowsFit] = React.useState(false);
    const [atEnd, setAtEnd] = React.useState(false);
    React.useEffect(() => {
      const el = wrapRef.current;
      if (!el) return;
      const wholeRows = () => {
        const el2 = wrapRef.current;
        if (!el2) return;
        el2.style.maxHeight = "";
        el2.style.height = "";
        el2.style.flex = "";
        el2.style.minHeight = "";
        const avail = el2.clientHeight;
        const card = el2.firstElementChild as HTMLElement | null;
        const list = el2.querySelector(".planList") as HTMLElement | null;
        const rows = el2.querySelectorAll(".planRow");
        if (!card || !list || !rows.length) return;
        const scEl = (el2.closest(".sideContent") as HTMLElement | null) || el2;
        const sbx = scEl.getBoundingClientRect();
        setRowsFit(Array.from(rows).every((r) => { const b = r.getBoundingClientRect(); return b.top >= sbx.top - 1 && b.bottom <= sbx.bottom + 1; }));
        if (el2.scrollHeight <= avail + 2) { setMoreBelow(false); return; }
        const edge = el2.getBoundingClientRect().top;
        const heights = Array.from(rows).map(r => Math.ceil(r.getBoundingClientRect().bottom - edge + el2.scrollTop));
        const room = heights.filter(h => h + 7 <= avail).length;
        if (room === rows.length) { setMoreBelow(false); return; }
        const h = heights[Math.max(0, room - 1)] + 7;
        setMoreBelow(true);
        if (h <= avail) { el2.style.flex = "1 1 auto"; el2.style.minHeight = "0"; el2.style.maxHeight = ""; }

      };
      const check = () => {
        wholeRows();
        onScroll();
        const d = document.querySelector(".dock");
        if (d) document.documentElement.style.setProperty("--dockH", Math.round(d.getBoundingClientRect().height) + "px");
      };
      const onScroll = () => setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 3);
      check();
      const t1 = window.setTimeout(check, 250);
      const t2 = window.setTimeout(check, 900);
      el.addEventListener("scroll", onScroll);
      window.addEventListener("resize", check);
      const host = el.parentElement;
      const ro = host ? new ResizeObserver(() => check()) : null;
      if (ro && host) { ro.observe(host); const ledger = host.querySelector(".ledger"); if (ledger) ro.observe(ledger); }
      return () => {
        if (ro) ro.disconnect();
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        el.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", check);
      };
    }, [lv, props.mode, L]);
    const allAbove = lv === 0 && LEDGER_ROWS.filter((r) => savedAbove(r.o, depth, liftMap)).length === LEDGER_ROWS.length;
    React.useEffect(() => {
      const wrap = wrapRef.current;
      const sc = wrap?.closest(".sideContent") as HTMLElement | null;
      if (!sc) return;
      let raf = 0;
      const fit = () => {
        sc.style.maxHeight = "";
        raf = window.requestAnimationFrame(() => {
          const sb = sc.getBoundingClientRect();
          const rowBoxes = Array.from(sc.querySelectorAll(".planRow")).map((e) => e.getBoundingClientRect());
          const cut = rowBoxes.find((r) => r.top < sb.bottom - 1 && r.bottom > sb.bottom - 1);
          void cut;
          const dock = document.querySelector(".dock");
          if (dock) {
            const db = dock.getBoundingClientRect();
            const overlap = Math.max(0, Math.round(sb.bottom - db.top));
            sc.style.paddingBottom = overlap > 2 ? `${overlap + 14}px` : "";
          }
        });
      };
      fit();
      const t1 = window.setTimeout(fit, 350);
      const t2 = window.setTimeout(fit, 1200);
      window.addEventListener("resize", fit);
      return () => { window.clearTimeout(t1); window.clearTimeout(t2); window.cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
    }, [lv, L]);
    return (
      <div ref={wrapRef} className={`rows planWrap${moreBelow && !atEnd ? " more" : ""}`} tabIndex={0} aria-label={plan.title}>
      <div className="card plan">
        <h2 className="srOnly">{L === "id" ? `Rencana keselamatan, ${plan.title}` : `Safety plan, ${plan.title}`}</h2>
        <p className="srOnly" role="status" aria-live="polite">{announce}</p>
        <div className="planHead">
          <span className="eyebrow">PLAN</span>
          <span className="planTitle">{plan.title}</span>
          <div className="planTools">
          <button type="button" className="planStatus" aria-haspopup="dialog" onClick={() => setSheet(true)}
            aria-label={L === "id" ? "Status barang dan asumsi 8 cm per menit" : "Item status and the 8 cm per minute assumption"}>
            <span aria-hidden="true">{L === "id" ? "Barang" : "Items"}</span>
          </button>

          <button type="button" className="planShelf" aria-haspopup="dialog" aria-expanded={shelfOpen}
            onClick={() => setShelfOpen(true)}
            aria-label={L === "id" ? `Rak, ${savedCount} barang tersimpan, ketuk untuk membuka` : `Shelf, ${savedCount} items saved, tap to open`}>
            {L === "id" ? `Rak ${savedCount}` : `Shelf ${savedCount}`}
          </button>
          <span className={`planCount${packedPending > 0 ? " pend" : ""}`} aria-label={L === "id" ? `${doneCount} dari ${rows.length} langkah selesai${packedPending > 0 ? `, ${packedPending} sudah di tas` : ""}` : `${doneCount} of ${rows.length} steps done${packedPending > 0 ? `, ${packedPending} packed` : ""}`}>{packedCount} / {rows.length}
            {moreBelow && !atEnd && !rowsFit ? <small className="planCue">{L === "id" ? "Gulir ↓" : "Scroll ↓"}</small> : null}
          </span>
          <button type="button" className="planReset" onClick={resetDrill} aria-label={L === "id" ? "Ulangi dari awal" : "Reset drill"} title={L === "id" ? "Ulangi dari awal" : "Reset drill"}>
            <span aria-hidden="true">↺</span>
          </button>
          <button type="button" className="planCopy" onClick={copy}>
            {copied ? (props.copiedLabel || "Copied") : (props.copyLabel || "Copy plan")}
          </button>
          </div>
        </div>


        <ul className="planList">
          {rows.map((r) => (
            <li key={r.k}>
              <button
                type="button"
                className={`planRow${r.done ? " done" : ""}${r.pending ? " pending" : ""}${r.under ? " locked" : ""}`}
                aria-pressed={r.done}
                disabled={r.under}
                onClick={() => { if (!r.under) toggle(r.k); }}
              >
                <span className="pbox" aria-hidden="true">{r.done ? "✓" : r.pending ? "↑" : ""}</span>
                <span className="ptxt"><b>{r.t}</b><small>{r.why}</small></span>
              </button>
            </li>
          ))}
        </ul>
        {lv >= 2 ? (
          <p className="planSame planSameCard">{L === "id"
            ? "Panduan lutut dan pinggang sama: pergi sekarang."
            : "Knee and waist guidance is the same: leave now."}</p>
        ) : null}
      </div>
      {shelfOpen ? (
        <div className="sheetWrap" onClick={(e) => { if (e.target === e.currentTarget) setShelfOpen(false); }}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="shelf-title" ref={shelfRef}>
            <h2 id="shelf-title">{L === "id" ? "Rak" : "Shelf"}</h2>
            {shelfItems.length === 0 ? (
              <p className="sheetNote">{L === "id" ? "Belum ada yang tersimpan." : "Nothing saved yet."}</p>
            ) : (
              <ul>
                {shelfItems.map((it) => (
                  <li key={it.o}>
                    <button type="button" className="shelfRow" onClick={() => {
                        const idx = shelfItems.findIndex((x) => x.o === it.o);
                        setPlanAction(MOVE_KEY[it.o], false); triggerAction("put back");
                        // The row that had focus is about to unmount: keep focus inside the dialog.
                        window.setTimeout(() => {
                          const left = Array.from(document.querySelectorAll<HTMLElement>(".sheet .shelfRow"));
                          const next = left[Math.min(idx, left.length - 1)];
                          if (next) { next.focus(); return; }
                          const close = document.querySelector<HTMLElement>(".sheet > button");
                          if (close) close.focus();
                        }, 60);
                      }}
                      aria-label={`${L === "id" ? "Turunkan" : "Put back"} ${it.name}`}>
                      <b>{it.name}</b>
                      <span>{L === "id" ? "Ketuk untuk menurunkan" : "Tap to put back"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => setShelfOpen(false)}>{L === "id" ? "Tutup" : "Close"}</button>
          </div>
        </div>
      ) : null}
      {sheet ? (
        <div className="sheetWrap" onClick={(e) => { if (e.target === e.currentTarget) setSheet(false); }}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" ref={sheetRef}>
            <h2 id="sheet-title">{L === "id" ? "Status barang dan laju air" : "Item status and how fast the water rises"}</h2>
            <ul>
              {itemRows.map((r) => (
                <li key={r.name}><b>{r.name}</b><span>{r.h} cm · {r.st}</span></li>
              ))}
            </ul>
            <p className="sheetNote">{L === "id"
              ? "Asumsi: air naik sekitar 8 cm per menit. Bukan ramalan banjir nyata."
              : "Assumption: the water rises about 8 cm per minute. Not a forecast of any real flood."}</p>
            <button type="button" onClick={() => setSheet(false)}>{L === "id" ? "Tutup" : "Close"}</button>
          </div>
        </div>
      ) : null}
      </div>
    );
  },
});

const Ledger = defineComponent({
  name: "Ledger",
  description: "The four things in the room: height, state against the current water level, and minutes until the water reaches each.",
  props: z.object({ level: reactive(z.number()), lang: z.string().optional() }),
  component: ({ props }) => {
    const field = useStateField<number>("level", props.level);
    const lv = Number(field.value ?? 0);
    const depth = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    const lift = useLift();
    usePanelSize();
    const id = props.lang === "id";
    const full = (st: string) => id ? ({Dry:"Kering",Saved:"Aman",Underwater:"Terendam","At risk":"Berisiko",Packed:"Di tas"} as Record<string,string>)[st] : st;
    const short = (st: string) => id ? ({"At risk":"Risiko"} as Record<string,string>)[st] || full(st) : ({Underwater:"UNDER","At risk":"RISK"} as Record<string,string>)[st] || st;
    const itemName = (r: typeof LEDGER_ROWS[number]) => id ? PLAN_NAMES[r.k][1] : r.name;
    const [open, setOpen] = React.useState(false);
    React.useEffect(() => {
      if (!open) return;
      const raf = window.requestAnimationFrame(() => {
        const el = document.querySelector(".ledMore");
        if (!el) return;
        const sc = el.closest(".sideContent") as HTMLElement | null;
        if (!sc) { el.scrollIntoView({ block: "nearest" }); return; }
        const r = el.getBoundingClientRect();
        const b = sc.getBoundingClientRect();
        if (r.bottom > b.bottom) sc.scrollTop += r.bottom - b.bottom + 8;
        else if (r.top < b.top) sc.scrollTop -= b.top - r.top + 8;
      });
      return () => window.cancelAnimationFrame(raf);
    }, [open]);
    const wide = layoutMode() === "wide" && window.innerHeight >= 840;
    const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    const rows = LEDGER_ROWS.map((r) => {
      const saved = savedAbove(r.o, depth, lift);
      let st = "Dry", tone = "ok", secs: number | null = null;
      if (saved) { st = "Saved"; tone = "safe"; }
      else if (depth >= r.h) { st = "Underwater"; tone = "danger"; }
      else if (depth === 0 && r.o === 3 && lift[3]) { st = "Packed"; tone = "ok"; }
      else if (depth > 0) { st = "At risk"; tone = "warn"; secs = Math.round(((r.h - depth) / RISE) * 60); }
      else { secs = Math.round(((r.h - depth) / RISE) * 60); }
      return { ...r, st, tone, secs };
    });
    const more = open ? (
      <p className="ledMore">
        {id ? "Laju naiknya air adalah asumsi simulasi, bukan pengukuran banjir nyata. Skala di dinding menunjukkan kedalaman simulasi. Barang di lantai berisiko begitu air masuk. Waktu hingga terendam dihitung dari sisa tinggi barang dibagi laju kenaikan air." : "The rise rate is an assumption, not a measurement of any real flood. The ruler shows the simulated depth. Floor items are at risk as soon as water enters. Time to full submersion is remaining item height divided by the assumed rise rate."}
        {" "}{id ? "Panduan: " : "Safety guidance: "}<a href="https://www.bnpb.go.id/berita/banjir">BNPB</a>, <a href="https://www.cdc.gov/floods/safety/reentering-your-flooded-home-safety.html">CDC</a>{id ? " dan " : " and "}<a href="https://www.weather.gov/safety/flood-during">{id ? "Dinas Cuaca AS" : "US National Weather Service"}</a>{id ? `, dicek ${SOURCE_CHECKED.id}.` : `, checked ${SOURCE_CHECKED.en}.`}

      </p>
    ) : null;
    const link = (
      <button type="button" className="ledBtn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? (id ? "Tutup" : "less") : (id ? "Cara hitung" : "how we know")}
      </button>
    );
    if (wide) {
      return (
        <div className="ledger itemStatus">
          <h2 className="srOnly">{id ? "Status barang dan asumsi kenaikan air" : "Item status and how fast the water rises"}</h2>
          <div className="ledTop">{id ? "Barang yang berisiko dan kapan" : "What you lose, and when"}</div>

          <p className="ledLine">{id ? "Asumsi naik 8 cm/menit. Bukan ramalan." : "Rising about 8 cm a minute. Not a forecast."} {link}</p>
          {more}
          <ul className="ledList">
            {rows.map((r) => (
              <li className={`ledRow ${r.tone}`} key={r.k}>
                <span className="ledName">{itemName(r)}</span>
                <span className="ledH">{r.h} cm</span>
                <span className={`ledSt ${r.tone}`}>{full(r.st)}</span>
                <span className="ledT">{r.secs != null ? mmss(r.secs) : ""}</span>
                <span className="ledHint">{id ? "" : r.hint}</span>
                <span className="ledBar" aria-hidden="true">
                  <i style={{ width: `${Math.max(0, Math.min(100, ((r.h - depth) / r.h) * 100))}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <div className="ledger compactLed itemStatus">
        <h2 className="srOnly">{id ? "Status barang dan asumsi kenaikan air" : "Item status and how fast the water rises"}</h2>
        <div className="chips">
          {rows.map((r) => (
            <span className={`chip ${r.tone}`} key={r.k}>
              <b>{itemName(r)}</b>
              <i title={full(r.st)}>{window.innerWidth < 400 ? short(r.st) : full(r.st)}{r.secs != null ? <span className="chipTime"><span className="chipSep"> · </span>{mmss(r.secs)}</span> : null}</i>
            </span>
          ))}
        </div>
        <p className="ledLine">{id ? "Asumsi: 8 cm/menit." : "Assumed: 8 cm/min."} {link}</p>
        {more}
      </div>
    );
  },
});

const Rows = defineComponent({
  name: "Rows",
  description: "A stack of rows.",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    const ref = React.useRef<HTMLDivElement | null>(null);
    const [more, setMore] = React.useState(false);
    React.useEffect(() => {
      const el = ref.current;
      if (!el) return;
      const check = () => setMore(el.scrollHeight - el.clientHeight > 4);
      check();
      const ro = new ResizeObserver(check);
      ro.observe(el);
      el.addEventListener("scroll", check, { passive: true });
      const id = window.setTimeout(check, 250);
      return () => { ro.disconnect(); el.removeEventListener("scroll", check); window.clearTimeout(id); };
    }, [props.children]);
    return <div className={`rows${more ? " more" : ""}`} ref={ref}>{renderNode(props.children)}</div>;
  },
});

const Step = defineComponent({
  name: "Step",
  description: "One preparation step. Tap to tick it off.",
  props: z.object({
    label: z.string(),
    note: z.string().optional(),
    done: reactive(z.boolean()),
  }),
  component: ({ props }) => {
    const field = useStateField<boolean>("done", props.done);
    const on = Boolean(field.value);
    const triggerAction = useTriggerAction();
    return (
      <button
        type="button"
        className={`step${on ? " on" : ""}`}
        aria-pressed={on}
        onClick={() => {
          field.setValue(!on);
          triggerAction(props.label);
        }}
      >
        <span className="tick">{on ? "✓" : ""}</span>
        <span className="stepText">
          <strong>{props.label}</strong>
          {props.note ? <small>{props.note}</small> : null}
        </span>
      </button>
    );
  },
});

const LEAVE_NAMES: Record<number, [string, string]> = {
  1: ["Documents", "Dokumen"],
  2: ["Medicine", "Obat"],
  3: ["Laptop", "Laptop"],
  4: ["Bag", "Tas"],
};
const LeaveScreen = defineComponent({
  name: "LeaveScreen",
  description: "Full-screen evacuation screen. One message, three lines, no checklist. Driven by the current water level.",
  props: z.object({
    headline: z.string(),
    lines: z.array(z.string()),
    callLabel: z.string(),
    callHref: z.string().optional(),
    backLabel: z.string(),
    foot: z.string().optional(),
    back: action().optional(),
    level: reactive(z.number()).optional(),
    lang: z.string().optional(),
    dryHead: z.string().optional(),
    waistHead: z.string().optional(),
    dryLine: z.string().optional(),
    kneeLine: z.string().optional(),
    waistLine: z.string().optional(),
    lostLabel: z.string().optional(),
    savedLabel: z.string().optional(),
    nothingLost: z.string().optional(),
  }),
  component: ({ props }) => {
    const triggerAction = useTriggerAction();
    const lfield = useStateField<number>("level", props.level ?? 0);
    const lv = Number(lfield.value ?? 0);
    const lift = useLift();
    const L = props.lang === "id" ? "id" : "en";
    const depth = lv === 0 ? 0 : lv === 1 ? 10 : lv === 2 ? 40 : 80;
    const items = [1, 2, 3, 4].map((order) => {
      const key = ["folder", "meds", "laptop", "bag"][order - 1];
      const o = (SCENE.objects as any)[key];
      const h = Math.round((o.w * o.asp) / SCENE.pxPerCm);
      const saved = savedAbove(order, depth, lift);
      return { name: LEAVE_NAMES[order][L === "id" ? 1 : 0], h, saved, under: !saved && depth >= h };
    });
    const saved = items.filter((i) => i.saved).map((i) => i.name);
    const lost = items.filter((i) => i.under).map((i) => i.name);
    const head = lv === 0 ? props.dryHead || props.headline : lv >= 3 ? props.waistHead || props.headline : props.headline;
    const line2 = lv === 0 ? props.dryLine || props.lines[1] : lv === 2 ? props.kneeLine || props.lines[1] : lv >= 3 ? props.waistLine || props.lines[1] : props.lines[1];
    const lines = [props.lines[0], line2, props.lines[2]];
    const levelLabel = lv === 0
      ? (L === "id" ? "Belum ada air · persiapan kering" : "Water is not in yet · dry preparation")
      : lv === 1 ? (L === "id" ? "Mata kaki · 10 cm" : "Ankle deep · 10 cm")
      : lv === 2 ? (L === "id" ? "Lutut · 40 cm" : "Knee deep · 40 cm")
      : (L === "id" ? "Pinggang · 80 cm" : "Waist deep · 80 cm");
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    React.useEffect(() => {
      const root = rootRef.current;
      const h = document.getElementById("leave-title");
      if (h) h.focus();
      // Everything outside the dialog is inert while it is open: the app chrome (language toggle)
      // and the drill itself. Marked siblings on the way up, restored on close.
      const marked: Element[] = [];
      if (root) {
        let node: Element | null = root;
        while (node && node !== document.body) {
          const parent: Element | null = node.parentElement;
          if (!parent) break;
          for (const sib of Array.from(parent.children)) {
            if (sib === node || root.contains(sib) || sib.contains(root)) continue;
            if (!sib.hasAttribute("inert")) { sib.setAttribute("inert", ""); sib.setAttribute("aria-hidden", "true"); marked.push(sib); }
          }
          node = parent;
        }
        // everything else in the document body is inert too, not only the path to the root
        for (const child of Array.from(document.body.children)) {
          if (child === root || root.contains(child) || child.contains(root)) continue;
          if (!child.hasAttribute("inert")) { child.setAttribute("inert", ""); child.setAttribute("aria-hidden", "true"); marked.push(child); }
        }
      }
      const onKey = (e: KeyboardEvent) => {
        if (!root) return;
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); triggerAction(props.backLabel, undefined, props.back); return; }
        if (e.key !== "Tab") return;
        const f = Array.from(root.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
          .filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (!f.length) { e.preventDefault(); return; }
        const first = f[0], last = f[f.length - 1];
        const a = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (a === first || !root.contains(a)) { e.preventDefault(); last.focus(); }
        } else if (a === last || !root.contains(a)) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener("keydown", onKey, true);
      return () => {
        document.removeEventListener("keydown", onKey, true);
        marked.forEach((el) => { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); });
        const b = document.querySelector(".dock .btn.danger") as HTMLElement | null;
        if (b) b.focus();
      };
    }, []);
    return (
      <div className={`leave${lv === 0 ? " dry" : ""}`} role="dialog" aria-modal="true" aria-labelledby="leave-title" ref={rootRef}>
        <div className="leaveTop">
          <span className="leaveBrand">Water at the door</span>
        </div>
        <div className="leaveBody">
          <div className="leaveMark" aria-hidden="true">!</div>
          {lv === 0 ? (
            <p className="leaveBadge">{L === "id" ? "Latihan · bukan peringatan nyata" : "Practice drill · not a real alert"}</p>
          ) : null}
          <p className="leaveLevel">{levelLabel}</p>
          <h1 id="leave-title" tabIndex={-1}>{head}</h1>
          <ul>
            {lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
          {lost.length > 0 ? (
            <p className="leaveLoss">{`${props.lostLabel || "Already lost:"} ${lost.join(", ")}`}</p>
          ) : null}
          {saved.length > 0 ? (
            <p className="leaveLoss leaveSaved">{`${props.savedLabel || "Saved:"} ${saved.join(", ")}`}</p>
          ) : null}
          {lost.length === 0 && saved.length === 0 ? (
            <p className="leaveLoss">{props.nothingLost || ""}</p>
          ) : null}
          {lv === 2 ? (
            <p className="leaveSame">{L === "id"
              ? "Panduan di sini sama dengan saat air setinggi pinggang: jangan menyeberangi air mengalir."
              : "The guidance here is the same as at waist deep: never wade through moving water."}</p>
          ) : null}
          <p className="callLocal">{props.callLabel}</p>
          <button type="button" className="btn ghost" onClick={() => triggerAction(props.backLabel, undefined, props.back)}>
            {props.backLabel}
          </button>
          {props.foot ? <p className="foot">{props.foot}</p> : null}
        </div>
      </div>
    );
  },
});

const Dock = defineComponent({
  name: "Dock",
  description: "Sticky bar at the bottom of the screen.",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
      <div className="dock">
        <div className="dockInner">{renderNode(props.children)}</div>
      </div>
    );
  },
});

const library = createLibrary({
  root: "Shell",
  components: [Shell, Scene, Room, Water, Ruler, RulerBadge, Shelf, ShelfStrip, Item, LevelRow, LevelBtn, Btn, Card, Rows, Step, LeaveScreen, Dock, Line, Onboarding, Ledger, Plan],
});

/* ------------------------------------------------------------------ */
/* the program                                                         */
/* ------------------------------------------------------------------ */

type Lang = "en" | "id";

const T = {
  en: {
    headline: "Water at the door? Try a flood drill.",
    warn: "A what-if, not a forecast. If officials say evacuate, go now and take nothing.",
    warnShort: "Drill only. If told to evacuate, leave now. Take nothing.",
    sub: "Drill only. Evacuate now if told. Take nothing. Tap an item while dry to move it.",
    subShort: "Drill only. Evacuate now if told. Take nothing. Tap an item while dry to move it.",
    open1: "Water isn't in yet",
    open1sub: "Dry preparation",
    openSafety: "Follow local flood guidance.",
    open2: "Water at the door",
    open2sub: "ankle deep",
    open3: "Rising fast, or told to evacuate",
    hint: "In dry prep, tap an item to move it.",
    hintBtn: "Got it",
    open3sub: "leave now",
    dry: "Dry",
    ankle: "Ankle deep",
    knee: "Knee deep",
    waist: "Waist deep",
    doc: "Documents",
    meds: "Medicine",
    elec: "Electronics",
    bag: "Go-bag",
    prep: "Prep",
    evac: "Leave now",
    levels: "How deep is it?",
    safeDryTitle: "Power is still dry",
    safeDry: "Switch off the main breaker only if it and the whole route are dry and safe.",
    safeAnkleTitle: "",
    safeAnkle: "Do not touch wall sockets or switches.",
    safeWetTitle: "",
    safeWet: "Avoid switches and outlets. Use a dry exit.",
    p1: "Photograph your documents",
    p1n: "ID card, family card, certificates. Save them to your phone and to cloud storage.",
    p2: "Pack the go-bag and put it high, near the door",
    p2n: "Documents, medicine, clothes, torch, whistle, power bank, food and water for three days.",
    p3: "Move the electronics up",
    p3n: "The highest shelf in the house, not the floor.",
    p4: "Medicine into the bag",
    p4n: "Daily medicine, plus a copy of the prescription.",
    p5: "Agree a meeting point and save the local number",
    p5n: "Tell everyone where to meet, note your local disaster agency number, and who needs help getting out: older people, pregnant women, children, anyone with a disability.",
    prepTitle: "Get ready before water enters",
    prepDone: "The house is ready",
    prepDoneBody: "Go-bag high by the door, documents copied, electronics up. When the water comes, tap the level.",
    l1Title: "Ankle deep: lift what water ruins",
    l1: "Leave plugged-in equipment alone. Use a dry exit.",
    l2Title: "Knee deep: electricity goes up",
    l2: "Stay away from electricity. Use a safe, dry exit.",
    l3Title: "Waist deep: stop saving things",
    l3: "Things are already lost. People are not. Leave now.",
    leaveNow: "Leave now",
    done: "Done what you can",
    doneTitle: "You have done what you can here",
    doneBody: "Leave now by a safe, dry route. Do not collect belongings or cross floodwater.",
    bagTitle: "What goes in the go-bag",
    bagBody: "Important papers, clothes, medicine, torch, whistle, phone and charger, food and water for three days.",
    fraud: "Flood aid never asks for a transfer or a one-time code.",
    sourcesLabel: "SOURCES",
    sources: `Guidance: BNPB, CDC and the US National Weather Service, checked ${SOURCE_CHECKED.en}.`,
    copyPlan: "Copy plan",
    copied: "Copied",
    limits:
      "This is a reminder of actions, not an early-warning system. It does not predict water. Orders from officials always come first.",
    backLabel: "Back to the water level",
    callLabel: "Call your local emergency services if you need help.",
    safety: "SAFETY",
  safetyElec: "SAFETY · ELECTRICITY",
  scrollCue: "Next steps",
    scrollStart: "Back to top",
    leaveFoot: "Official evacuation orders always come first. This page never overrides them.",
    evacDry: "Practise leaving now",
    leaveDry2: "Nothing is lost yet. Move before the water reaches the door.",
    leaveKnee2: "Water is rising. Use the highest dry route and do not cross moving water.",
    leaveWaist2: "Waist deep. Knee and waist guidance is the same: never wade through moving water.",
    lostLabel: "Already lost at this level:",
    savedLabel: "Saved above the waterline:",
    nothingLost: "Nothing has been lost at this level.",
    lblUpstairs: "UPSTAIRS",
    lblBreaker: "BREAKER",
    lblValve: "MAIN VALVE",
    leaveLines: [
      "Leave now by a safe, dry route. Take nothing.",
      "Do not walk or drive through floodwater.",
      "If trapped, move higher safely and call for help.",
    ],
  },
  id: {
    openSafety: "Ikuti panduan banjir setempat.",
    headline: "Air di pintu? Coba simulasi banjir.",
    warn: "Skenario, bukan ramalan. Kalau petugas bilang evakuasi, pergi sekarang dan jangan bawa apa-apa.",
    warnShort: "Simulasi. Jika diperintah evakuasi, segera pergi. Jangan bawa barang.",
    sub: "Simulasi. Segera evakuasi jika diperintahkan. Jangan bawa barang. Ketuk barang saat kering untuk memindahkannya.",
    subShort: "Simulasi. Segera evakuasi jika diperintahkan. Jangan bawa barang. Ketuk barang saat kering untuk memindahkannya.",
    open1: "Air belum masuk",
    open1sub: "persiapan saat masih kering",
    open2: "Air di pintu",
    open2sub: "setinggi mata kaki",
    open3: "Naik cepat, atau diperintah evakuasi",
    hint: "Saat kering, ketuk barang untuk memindahkannya.",
    hintBtn: "Mengerti",
    open3sub: "pergi sekarang",
    dry: "Kering",
    ankle: "Mata kaki",
    knee: "Lutut",
    waist: "Pinggang",
    doc: "Dokumen",
    meds: "Obat",
    elec: "Elektronik",
    bag: "Tas siaga",
    prep: "Persiapan",
    evac: "Pergi sekarang",
    levels: "Setinggi apa airnya?",
    safeDryTitle: "Listrik masih kering",
    safeDry: "Matikan MCB hanya jika MCB dan seluruh jalur ke sana kering dan aman.",
    safeAnkleTitle: "",
    safeAnkle: "Jauhi stopkontak dan sakelar.",
    safeWetTitle: "",
    safeWet: "Jauhi sakelar dan stopkontak. Cari jalur kering.",
    p1: "Foto dokumen penting",
    p1n: "KTP, KK, ijazah, sertifikat. Simpan di HP dan di cloud.",
    p2: "Isi tas siaga, taruh tinggi dekat pintu",
    p2n: "Dokumen, obat, pakaian, senter, peluit, power bank, makanan dan air untuk tiga hari.",
    p3: "Naikkan barang elektronik",
    p3n: "Ke rak paling tinggi, bukan ke lantai.",
    p4: "Obat masuk ke tas",
    p4n: "Obat harian, plus salinan resepnya.",
    p5: "Sepakati titik kumpul dan simpan nomor BPBD",
    p5n: "Beri tahu semua orang di rumah, catat nomor BPBD setempat, dan siapa yang perlu dibantu keluar: lansia, ibu hamil, anak-anak, penyandang disabilitas.",
    prepTitle: "Bersiap sebelum air masuk",
    prepDone: "Rumah siap",
    prepDoneBody: "Tas siaga tinggi di dekat pintu, dokumen tersalin, elektronik naik. Kalau air datang, ketuk levelnya.",
    l1Title: "Mata kaki: angkat yang dirusak air",
    l1: "Jangan sentuh peralatan yang masih tercolok. Gunakan jalur keluar yang kering.",
    l2Title: "Lutut: semua listrik naik",
    l2: "Jauhi listrik. Gunakan jalur keluar yang kering dan aman.",
    l3Title: "Pinggang: berhenti menyelamatkan barang",
    l3: "Barang sudah tidak bisa diselamatkan. Nyawa bisa. Pergi sekarang.",
    leaveNow: "Pergi sekarang",
    done: "Selesai",
    doneTitle: "Yang bisa kamu lakukan sudah dilakukan",
    doneBody: "Segera pergi. Jangan berhenti untuk mengambil barang. Jangan jalan atau berkendara menembus air mengalir.",
    bagTitle: "Isi tas siaga",
    bagBody: "Surat penting, pakaian, obat, senter, peluit, HP dan charger, makanan dan air untuk tiga hari.",
    fraud: "Bantuan banjir tidak pernah minta transfer atau kode OTP.",
    sourcesLabel: "SUMBER",
    sources: `Panduan: BNPB, CDC, dan Dinas Cuaca AS, dicek ${SOURCE_CHECKED.id}.`,
    copyPlan: "Salin rencana",
    copied: "Tersalin",
    limits:
      "Ini pengingat tindakan, bukan sistem peringatan dini. Tidak memprediksi air. Perintah petugas selalu menang.",
    backLabel: "Kembali ke level air",
    callLabel: "Hubungi layanan darurat setempat jika perlu bantuan.",
    safety: "KESELAMATAN",
  safetyElec: "KESELAMATAN · LISTRIK",
  scrollCue: "Langkah berikutnya",
    scrollStart: "Kembali ke atas",
    leaveFoot: "Perintah evakuasi resmi selalu menang. Halaman ini tidak pernah menggantikannya.",
    evacDry: "Latihan pergi sekarang",
    leaveDry2: "Belum ada yang hilang. Bergerak sebelum air mencapai pintu.",
    leaveKnee2: "Air naik. Pakai jalur kering tertinggi dan jangan menyeberangi air mengalir.",
    leaveWaist2: "Setinggi pinggang. Panduan lutut dan pinggang sama: jangan menyeberangi air mengalir.",
    lostLabel: "Sudah hilang di level ini:",
    savedLabel: "Tersimpan di atas garis air:",
    nothingLost: "Belum ada yang hilang di level ini.",
    lblUpstairs: "LANTAI ATAS",
    lblBreaker: "MCB",
    lblValve: "KERAN UTAMA",
    leaveLines: [
      "Segera pergi lewat jalur kering dan aman. Jangan bawa barang.",
      "Jangan berjalan atau berkendara menembus air banjir.",
      "Jika terjebak, naik ke tempat aman yang lebih tinggi dan minta bantuan.",
    ],
  },
} as const;

function program(lang: Lang): string {
  const t = T[lang];
  return `
$mode = "open"
$leave = false
$level = 0
$doc = false
$meds = false
$elec = false
$bag = false
$p5 = false
$breakerOn = true

root = $leave ? leave : shell

leave = LeaveScreen("${t.evac}", ["${t.leaveLines[0]}", "${t.leaveLines[1]}", "${t.leaveLines[2]}"], "${t.callLabel}", "", "${t.backLabel}", "${t.leaveFoot}", @Set($leave, false), $level, "${lang}", "${t.evacDry}", "${t.leaveNow}", "${t.leaveDry2}", "${t.leaveKnee2}", "${t.leaveWaist2}", "${t.lostLabel}", "${t.savedLabel}", "${t.nothingLost}")

shell = Shell("${t.headline}", "${t.sub}", [scene], $mode == "water" || $mode == "done", "", $mode == "open", "${t.subShort}", [planCard, shelfStrip, panel], "", [evacDock], "${t.scrollCue}", "${t.scrollStart}", "${lang}", $level, [safety, srcCard, closing, ledger])
srcCard = Card("", "${t.sources} ${t.limits}", "neutral", "${t.sourcesLabel}", "srcCard", "", "", false, "${lang}")
ledger = Ledger($level, "${lang}")
scene = Scene([room, ruler, water, rulerBadge, shelf, doc, meds, elec, bag], $level == 3)
shelf = Shelf()
room = Room("", $level >= 2 ? "hot" : "", "${lang}")
water = Water($level)
ruler = Ruler($level)
rulerBadge = RulerBadge($level)

doc = Item("${t.doc}", "folder", "obj-folder.png", ${SCENE.objects.folder.x}, ${SCENE.objects.folder.y}, ${SCENE.objects.folder.w}, ${SCENE.objects.folder.sx}, ${SCENE.objects.folder.sy}, ${SCENE.objects.folder.sw}, 1, $doc, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.folder.rot}, 1.1738, $level)
meds = Item("${t.meds}", "bottle", "obj-medicine.png", ${SCENE.objects.meds.x}, ${SCENE.objects.meds.y}, ${SCENE.objects.meds.w}, ${SCENE.objects.meds.sx}, ${SCENE.objects.meds.sy}, ${SCENE.objects.meds.sw}, 2, $meds, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.meds.rot}, 0.9235, $level)
elec = Item("${t.elec}", "tv", "obj-laptop.png", ${SCENE.objects.laptop.x}, ${SCENE.objects.laptop.y}, ${SCENE.objects.laptop.w}, ${SCENE.objects.laptop.sx}, ${SCENE.objects.laptop.sy}, ${SCENE.objects.laptop.sw}, 3, $elec, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.laptop.rot}, 1.0438, $level)
bag = Item("${t.bag}", "bag", "obj-bag.png", ${SCENE.objects.bag.x}, ${SCENE.objects.bag.y}, ${SCENE.objects.bag.w}, ${SCENE.objects.bag.sx}, ${SCENE.objects.bag.sy}, ${SCENE.objects.bag.sw}, 4, $bag, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.bag.rot}, 0.8473, $level)

safety = $mode == "prep" ? safeDry : $mode == "open" ? safeOpen : $level == 1 ? safeAnkle : safeWet
safeOpen = Card("", "", "warn", "${t.safety}", "", "${t.openSafety}", "", true)
safeDry = Card("${t.safeDryTitle}", "${t.safeDry}", "warn", "${t.safety}", "", "${t.warn}", "${t.warnShort}", true)
safeAnkle = Card("${t.safeAnkleTitle}", "${t.safeAnkle}", "warn", "${t.safety}", "", "${t.warn}", "${t.warnShort}", true)
safeWet = Card("${t.safeWetTitle}", "${t.safeWet}", "warn", "${t.safetyElec}", "", "${t.warn}", "${t.warnShort}", true)

shelfStrip = ShelfStrip("${lang}")
panel = $mode == "done" ? panelDone : null
planCard = Plan($level, $mode, "${t.copyPlan}", "${t.copied}", "${t.limits}", "${t.warn}", "${lang}", Action([@Set($level, 0), @Set($mode, "open")]))
closing = Line($level == 3 ? "${t.l3}" : "", "beat")
levels = $level == 1 ? panel1 : $level == 2 ? panel2 : $level == 3 ? panel3 : panelOpen

panelOpen = Rows([open1, open2, open3])
hint = Onboarding("${t.hint}", "${t.hintBtn}")
open1 = Btn("${t.open1} · ${t.open1sub}", "primary", Action([@Set($mode, "prep")]))
open2 = Btn("${t.open2} · ${t.open2sub}", "primary", Action([@Set($mode, "water"), @Set($level, 1)]))
open3 = Btn("${t.open3} · ${t.open3sub}", "escape", Action([@Set($leave, true)]))

panelPrep = Rows([prepHead, s1, s2, s3, s4, s5, ready, prepFoot])
prepHead = Card("${t.prepTitle}", "${t.open1sub}", "neutral", "BEFORE THE WATER")
s1 = Step("${t.p1}", "${t.p1n}", $doc)
s2 = Step("${t.p2}", "${t.p2n}", $bag)
s3 = Step("${t.p3}", "${t.p3n}", $elec)
s4 = Step("${t.p4}", "${t.p4n}", $meds)
s5 = Step("${t.p5}", "${t.p5n}", $p5)
prepFoot = Btn("${t.open2} · ${t.open2sub}", "primary", Action([@Set($mode, "water"), @Set($level, 1)]))
ready = $doc && $meds && $elec && $bag && $p5 ? readyCard : null
readyCard = Card("${t.prepDone}", "${t.prepDoneBody}", "safe", "READY")

panel1 = Rows([c1])
c1 = Card("${t.l1Title}", "${t.l1}", "neutral", "STEP 1 · ANKLE DEEP")
toDone = Btn("${t.done}", "ghost", Action([@Set($mode, "done")]))

panel2 = Rows([c2])
c2 = Card("${t.l2Title}", "${t.l2}", "neutral", "STEP 2 · KNEE DEEP")
toDone2 = Btn("${t.done}", "ghost", Action([@Set($mode, "done")]))

panel3 = Rows([c3])
c3 = Line("${t.l3}", "beat")

panelDone = Rows([d1, dBag, dFraud, dSources])
d1 = Card("${t.doneTitle}", "${t.doneBody}", "safe", "YOU ARE OUT")
dBag = Card("${t.bagTitle}", "${t.bagBody}", "neutral", "TAKE WITH YOU")
dFraud = Line("${t.fraud}", "warn")
dSources = Card("", "${t.sources} ${t.limits}", "neutral", "${t.sourcesLabel}")

dryBtn = LevelBtn("${t.dry}", "0 cm", $mode == "open", Action([@Set($mode, "open"), @Set($level, 0)]))
ankle = LevelBtn("${t.ankle}", "10 cm", $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
knee = LevelBtn("${t.knee}", "40 cm", $level == 2, Action([@Set($mode, "water"), @Set($level, 2)]))
waist = LevelBtn("${t.waist}", "80 cm", $level == 3, Action([@Set($mode, "water"), @Set($level, 3)]))

evacDock = Dock([dockLevels, evacRow])
openLevels = LevelRow([prepBtn, ankleBtn])
prepBtn = LevelBtn("${t.open1}", "${t.open1sub}", $mode == "open" || $mode == "prep", Action([@Set($mode, "prep")]))
ankleBtn = LevelBtn("${t.open2}", "${t.open2sub}", $mode == "water" && $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
dockLevels = LevelRow([dryBtn, ankle, knee, waist])
evacRow = Btn("${t.evac}", "danger", Action([@Set($leave, true)]))
`;
}

/* ------------------------------------------------------------------ */
/* app                                                                 */
/* ------------------------------------------------------------------ */

const CSS = `
:root{
  --bg:#080b11; --panel:#0f1622; --panel2:#131c2b; --line:#26374d; --ink:#eaf2fb; --dim:#8fa3bd;
  --water:#1b6cae; --warn:#f2c14e; --danger:#e23b3b; --safe:#3f9c6d;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--ink);
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  -webkit-text-size-adjust:100%;overscroll-behavior-y:none}
#root{min-height:100dvh}
.shell{max-width:none;margin:0;padding:8px 14px 0;display:flex;flex-direction:column;height:100dvh;overflow:hidden;background:var(--bg)}
.headWrap{flex:0 0 auto}
.head{padding-right:62px}
.stage{flex:1 1 auto;min-height:40dvh;display:flex;margin:6px 0;min-width:0}
.side{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.ctx{font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#9db2c8;padding:2px 0 9px}
.head.compact h1{font-size:20px;margin-bottom:2px;letter-spacing:-.2px}
.head h1{font-size:clamp(21px,6.4vw,27px);line-height:1.08;letter-spacing:-0.4px;margin:4px 0 6px}
.shell.wide .warnline{display:none}
.warnline{margin:6px 0 0;font-size:12.5px;line-height:1.35;font-weight:600;color:#ffd9a8;background:#2a1c10;border-left:3px solid #c9862f;border-radius:0 8px 8px 0;padding:7px 10px}
.sub{margin:0 0 10px;color:var(--dim);font-size:13.5px;line-height:1.35}
.shell.mid{max-width:640px;margin:0 auto}
.shell.tight .card{padding:6px 11px 7px}
.shell.tight .card .eyebrow{display:none}
.shell.tight .compactLed .ledLine{font-size:9.2px;margin-top:3px}
.shell.tight .card strong{font-size:14.5px}
.shell.tight .card p{font-size:11.8px;line-height:1.3;margin-top:2px}
.shell.tight .rows{padding-bottom:16px}
.shell.tight .head h1{font-size:18.5px;line-height:1.1;margin:2px 0 3px;letter-spacing:-.3px}
.shell.tight .head .sub{font-size:12px;line-height:1.25;margin:0 0 6px;white-space:normal;overflow:visible}
.scene{width:100%;flex:1 1 auto;min-height:0;margin:0;position:relative;overflow:hidden;
  background:#0b1220;border:1px solid var(--line);border-radius:16px}
.scene::before{content:"";position:absolute;inset:-8%;background:url(room.jpg) center/cover no-repeat;filter:blur(22px) brightness(.46) saturate(1.05);opacity:.85}
.layer{position:absolute;inset:0;width:100%;height:100%}
.roomArt{position:absolute;inset:0;overflow:hidden;background:#e7d9c2}
.roomImg{position:absolute;display:block;max-width:none}
.roomArt::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 26px rgba(40,26,12,.2)}
.brk{position:absolute;border-radius:3px;opacity:0;transition:opacity .4s;
  box-shadow:0 0 0 2px rgba(226,69,60,.9),0 0 22px 8px rgba(226,69,60,.5)}
.brk.hot{opacity:1;animation:hotPulse 1.6s ease-in-out infinite}
@keyframes hotPulse{0%,100%{box-shadow:0 0 0 2px rgba(226,69,60,.95),0 0 16px 5px rgba(226,69,60,.4)}
  50%{box-shadow:0 0 0 3px rgba(226,69,60,.6),0 0 26px 10px rgba(226,69,60,.72)}}
.edgeRed{position:fixed;inset:0;z-index:15;pointer-events:none;opacity:0;transition:opacity .6s;
  background:radial-gradient(120% 85% at 50% 42%,rgba(226,69,60,0) 42%,rgba(226,69,60,.62) 100%)}
.edgeRed.on{opacity:1;animation:edgePulse 2.4s ease-in-out infinite}
@keyframes edgePulse{0%,100%{opacity:.75}50%{opacity:1}}
html.alarm .btn.danger{animation:leavePulse 1.5s ease-in-out infinite}
@keyframes leavePulse{0%,100%{box-shadow:0 0 0 0 rgba(226,69,60,.55);filter:brightness(1)}
  50%{box-shadow:0 0 0 8px rgba(226,69,60,0);filter:brightness(1.18)}}
.seep{transform-box:fill-box;transform-origin:right center;animation:seep 1.8s cubic-bezier(.2,.7,.3,1) both}
@keyframes seep{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
.seepRip{animation:seepRip 2.6s ease-out infinite}
@keyframes seepRip{0%{opacity:.75;transform:translateX(0)}100%{opacity:0;transform:translateX(-14px)}}
.waterLayer{position:absolute;inset:0;width:100%;height:100%}
.water{transition:transform 2000ms cubic-bezier(.22,.9,.24,1)}
.shim rect{animation:shim var(--shim,6s) linear infinite}
.shim rect:nth-child(2){animation-duration:calc(var(--shim,6s) * 1.45);animation-delay:-2s}
.shim rect:nth-child(3){animation-duration:calc(var(--shim,6s) * 1.2);animation-delay:-4.2s}
@keyframes shim{0%{transform:translateX(-26%)}100%{transform:translateX(26%)}}
.rip{animation:rip 7s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.shim rect{animation:none}.rip{animation:none}}
@keyframes rip{0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}}
.gauge{position:absolute;pointer-events:none;z-index:3}
.gaugeMark{position:absolute;left:0;right:0;height:0;border-top:2px solid #f2fdff;box-shadow:0 0 6px rgba(140,230,255,.95),0 0 1px rgba(0,0,0,.55);transform:translateY(-1px)}
.gaugeFace{position:absolute;inset:0;border-radius:3px;background:linear-gradient(90deg,#f8f0dd,#e7d9bd);
  border:1px solid #c9b795;box-shadow:0 1px 4px rgba(60,40,20,.32)}
.gaugeTick{position:absolute;left:0;height:1px;background:#2e2a24;opacity:.8;transform:translateY(-50%)}
.gaugeTick.major{height:1.5px;opacity:.95}
.gaugeScale{position:absolute;width:0;pointer-events:none;z-index:3}
.gaugeNum{position:absolute;right:100%;margin-right:3px;white-space:nowrap;transform:translateY(-50%);color:#2b2a26;font-weight:800;
  font-variant-numeric:tabular-nums;letter-spacing:-.2px;line-height:1}
.gaugeUnit{position:absolute;left:3px;color:#5b5347;font-weight:700;letter-spacing:.3px}
.rulerBadge{position:absolute;inset:0;pointer-events:none;z-index:5}
.wTopG .wave{animation:waveMove 9s linear infinite}
@keyframes waveMove{from{transform:translateX(0)}to{transform:translateX(calc(-1 * var(--per,120px)))}}
@media (prefers-reduced-motion:reduce){.wTopG .wave{animation:none}}
.cmPill{position:absolute;transform:translateY(-50%);font-size:9px;font-weight:800;color:#06364c;
  background:#a6e8ff;padding:2px 5px;border-radius:5px;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.35);
  transition:top 2s cubic-bezier(.22,.9,.24,1)}
.item{position:absolute;transform:translate(-50%,-100%);padding:0;border:0;background:none;cursor:pointer;
  -webkit-tap-highlight-color:transparent;
  transition:left .42s cubic-bezier(.2,.7,.2,1),top .42s cubic-bezier(.2,.7,.2,1),width .32s ease,opacity .42s ease-out}
@media (prefers-reduced-motion:reduce){.item{transition:none}}
.cutout{display:block;width:100%;height:auto}
.item.up .cutout{filter:drop-shadow(0 5px 6px rgba(0,0,0,.16))}
.item.danger .cutout{filter:drop-shadow(0 0 9px rgba(247,197,90,.55))}
.item.locked .cutout{filter:saturate(.5) brightness(.78)}
.glow{position:absolute;left:50%;bottom:-10%;width:158%;aspect-ratio:1;transform:translateX(-50%);
  border-radius:50%;opacity:0;transition:opacity .35s;pointer-events:none;
  background:radial-gradient(circle,rgba(240,178,60,.34) 0%,rgba(240,178,60,.13) 46%,rgba(240,178,60,0) 72%)}
.thin{position:absolute;left:50%;bottom:-3%;width:106%;aspect-ratio:1;transform:translateX(-50%);
  border-radius:50%;border:1.5px solid rgba(240,178,60,.8);opacity:0;transition:opacity .35s;pointer-events:none}
.item.danger .glow{opacity:1;animation:glowPulse 2.4s ease-in-out infinite}
.item.danger .thin{opacity:1;animation:thinPulse 2.4s ease-in-out infinite}
@keyframes glowPulse{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes thinPulse{0%,100%{transform:translateX(-50%) scale(.96);opacity:.45}50%{transform:translateX(-50%) scale(1.05);opacity:.9}}
.check{position:absolute;right:-10px;bottom:-4px;width:14px;height:14px;border-radius:50%;background:#3f9c6d;color:#04170f;
  font-size:10px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;
  box-shadow:0 2px 6px rgba(0,0,0,.4),0 0 0 1.5px rgba(6,20,14,.5);
  animation:pop .45s cubic-bezier(.34,1.6,.64,1) both}
@keyframes pop{0%{transform:scale(0)}100%{transform:scale(1)}}
.cutout{display:block;width:100%;height:auto}
.item.up .cutout{filter:drop-shadow(0 5px 6px rgba(0,0,0,.16))}
.item.danger .cutout{filter:drop-shadow(0 0 10px rgba(247,197,90,.5))}
.item.locked .cutout{filter:saturate(.5) brightness(.8)}
.tintOv{position:absolute;inset:0;mask-size:100% 100%;mask-repeat:no-repeat;pointer-events:none;opacity:0;transition:opacity .6s;
  mix-blend-mode:multiply;background:linear-gradient(180deg,rgba(26,120,140,.5),rgba(8,60,80,.66))}
.item.sub .tintOv{opacity:1}
.lip{position:absolute;height:4px;z-index:3;border-radius:1px;
  background:linear-gradient(180deg,#d2965a,#7d4d23);box-shadow:0 1px 3px rgba(40,22,6,.55)}
.lipFront{position:absolute;left:-4%;right:-4%;bottom:0;height:6px;z-index:4;border-radius:1px;
  background:linear-gradient(180deg,#d9a463,#a2682f 62%,#7d4a1e);box-shadow:0 1px 3px rgba(40,22,6,.5)}
.sit{position:absolute;left:50%;bottom:-4px;width:96%;height:12px;transform:translateX(-50%);
  border-radius:50%;background:radial-gradient(ellipse at 50% 50%,rgba(30,16,4,.42),rgba(30,16,4,0) 70%);
  opacity:0;transition:opacity .4s;pointer-events:none}
.sit.on{opacity:1}
.shell.wide{display:grid;grid-template-columns:1fr 420px;grid-template-rows:auto minmax(0,1fr);
  grid-template-areas:"stage head" "stage side";padding:0;gap:0;height:100dvh}
.shell.wide .headWrap{grid-area:head;padding:16px 22px 6px}
.shell.wide .head{padding-right:56px}
.shell.wide .head h1{font-size:25px;line-height:1.06;margin:0 0 5px}
.shell.wide .head .sub{font-size:13.5px;margin:0 0 4px}
.shell.wide .stage{grid-area:stage;margin:0;min-height:0;padding:10px 10px 10px 10px}
.shell.wide .scene{background:var(--bg);border-color:transparent;border-radius:0}
.shell.wide .side{grid-area:side;min-height:0;overflow:hidden;padding:0 22px 0}
.shell.wide .rows{max-height:none;flex:1 1 auto;min-height:132px;margin-top:8px}
.shell.wide .planList{display:flex;flex-direction:column;gap:0;margin-top:0}
.shell.wide .planList li + li .planRow{margin-top:2px}
.shell.wide .planRow{min-height:25px;padding:0 4px;align-items:center}
.shell.wide .side > .sideContent > .card{margin-top:6px}
.shell.wide .side > .under{gap:2px}
.shell.wide .side .sideContent > .planWrap{margin-top:2px}
.shell.wide .plan{padding:2px 10px 2px}
.shell.wide .planHead{margin-bottom:0}
.shell.wide .planTitle{line-height:1.05}
.shell.wide.open .dock{padding-top:8px;padding-bottom:8px}
.shell.wide .planRow .pbox{flex:0 0 auto}
.shell.wide .ptxt{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:5px}
.shell.wide .ptxt b{font-size:11.8px;line-height:1.14}
.shell.wide .ptxt small{font-size:10px;line-height:1.1;color:#a6b8ce}
.shell.wide .side .sideContent > .shelfStrip{order:-1}
.shell.wide .shelfStrip{display:flex;align-items:center;gap:10px;padding:3px 9px;margin-bottom:0}
.shell.wide .shelfStripHead{margin:0;flex:0 0 auto}
.shell.wide .shelfStripHint{display:none}
.shell.wide .shelfStripRow{flex:1 1 auto;grid-auto-columns:minmax(0,116px);grid-auto-flow:column;overflow:hidden;justify-content:end}
.shell.wide .shelfThumb{flex-direction:row;align-items:center;gap:5px;padding:3px 5px}
.shell.wide .shelfThumb img{height:15px;width:20px}
.shell.wide .shelfStripRow:has(> .shelfThumb:nth-child(4)) .shelfThumb img{display:none}
.shell.wide .shelfThumb b{font-size:9.5px}
.shell.wide .planHead{margin-bottom:0;padding:0}
.shell.wide .planHead .eyebrow{display:none}
.shell.wide .plan>strong{display:none}
.shell.wide .planTitle{display:block;font-size:11.8px;font-weight:800;color:#eaf2fb;margin-right:auto}
.shell.wide .planDone{margin:6px 0 0;font-size:11.5px;line-height:1.3;color:#8ce8b6}
.planCopy{min-height:40px;padding:0 12px;font-size:11.5px}
.shell.wide .ledRow{padding-top:4px;padding-bottom:4px}
.shell.wide .ledBar{display:none}
.shell.wide .rows.more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),rgba(0,0,0,.15));
  mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),rgba(0,0,0,.15))}
.shell.wide .card{margin-top:8px}
.shell.wide .side > .sideContent > .ledger{order:1}
.shell.wide .side > .sideContent > .rows{order:2}
.shell.wide .side > .sideContent > .card:not(.srcCard):not(.plan){order:3}
.shell.wide .side > .sideContent > .card.srcCard{order:4;margin-top:10px}
.shell.wide .side > .sideContent > .line{order:5}
.shell.wide .side > .dock{order:6}
.srcCard{display:block}
.srcLinks{margin:6px 0 0;font-size:11.5px;line-height:1.3}
.srcLinks a{color:#7fb6ea;text-decoration:underline;text-underline-offset:2px}
.shell.wide .srcCard{display:none}
.shell.wide .dock{margin:0 -22px;padding:10px 22px calc(10px + env(safe-area-inset-bottom))}
.shell.wide .dockInner{max-width:376px}
.shell.wide .lvl{min-height:52px}
.shell.wide .dock .btn{min-height:50px}
.ledger{flex:0 0 auto;margin-top:8px;border:1px solid var(--line);border-radius:12px;background:#0f1622;padding:9px 11px 8px}
.ledTop{font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;color:#8aa0b8;margin-bottom:4px}
.ledLine{margin:0;font-size:11.5px;line-height:1.3;color:#c8d6e8}
.ledBtn{background:none;border:0;padding:0 0 0 4px;position:relative;min-height:44px;display:inline-flex;align-items:center;vertical-align:middle;color:#7fb6ea;font-size:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px;cursor:pointer;font-family:inherit}
.shell.wide .ledBtn{min-height:0;display:inline}
.ledBtn::after{content:"";position:absolute;left:-6px;right:-6px;top:50%;transform:translateY(-50%);height:44px}
.ledMore a{color:#a5cff4}.ledMore{margin:6px 0 0;font-size:10.8px;line-height:1.34;color:#9fb3c9}
.ledList{list-style:none;margin:7px 0 0;padding:0}
.ledRow{min-height:44px;display:grid;grid-template-columns:1fr auto auto 46px;grid-template-areas:"n h s t" "x x x x";
  align-items:center;gap:2px 7px;padding:5px 0;border-top:1px solid #1b2836}
.ledName{grid-area:n}.ledH{grid-area:h}.ledSt{grid-area:s}.ledT{grid-area:t}
.ledHint{grid-area:x;font-size:11px;line-height:1.3;color:#9fb3c9}
.ledBar{grid-column:1 / -1;display:block;height:4px;border-radius:2px;background:#1b2836;overflow:hidden;margin-top:5px}
.ledBar i{display:block;height:100%;background:#3f9c6d;transition:width .6s ease}
.ledRow.warn .ledBar i{background:#c99a2e}
.ledRow.danger .ledBar i{background:#e2443b;opacity:.7}
.ledRow.safe .ledBar i{background:#2f6f4f}
.ledRow:first-child{border-top:0}
.ledName{font-size:13.5px;font-weight:700;color:#eaf2fb}
.ledH{font-size:11px;color:#8fa3bd;font-variant-numeric:tabular-nums}
.ledSt{font-size:9.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:2px 6px;border-radius:6px;white-space:nowrap}
.ledSt.ok{color:#8ce8b6;background:#11261b}
.ledSt.warn{color:#f6c65a;background:#2a2210}
.ledSt.danger{color:#ff9a9a;background:#2a1414}
.ledSt.safe{color:#8ce8b6;background:#123024}
.ledT{font-size:12px;font-weight:800;color:#dbe7f4;font-variant-numeric:tabular-nums;text-align:right}
.compactLed{padding:6px 8px 5px;margin-top:5px}
.chips{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.chip{min-height:44px;justify-content:center;display:flex;flex-direction:column;gap:0;padding:2px 5px 3px;border-radius:7px;background:#131c2b;border:1px solid #22303f;min-width:0}
.chip b{font-size:10px;font-weight:700;letter-spacing:-.2px;color:#eaf2fb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[lang=id] .chipTime{display:block;line-height:1.05}
html[lang=id] .chipSep{display:none}
.chip i{font-style:normal;font-size:9px;font-weight:800;letter-spacing:.2px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip.ok i{color:#8ce8b6}.chip.warn i{color:#f6c65a}.chip.danger i{color:#ff9a9a}.chip.safe i{color:#8ce8b6}
.compactLed .ledLine{margin-top:4px;font-size:9.8px;line-height:1.25}
.compactLed .ledMore{font-size:10px}
.shell.wide .ledger{margin-top:0;flex:0 0 auto;display:flex;flex-direction:column}
.shell.nochips .side .ledger{display:none !important}
@media (max-height:600px){
.shell.wide .side{overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}
.shell.wide .rows{flex:0 0 auto;min-height:0;overflow:visible}
.shell.wide .dock{position:sticky;bottom:0;background:linear-gradient(#0b1520e0,#0b1520);backdrop-filter:blur(6px)}
}
.shell.wide .ledList{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.shell.wide .ledRow{flex:0 0 auto;align-content:center}
.shell.wide .ledHint{display:none}
.shell.wide .ledName{font-size:14.5px}
.shell.wide .ledRow{padding:3px 0}
.plan{padding:10px 12px 10px}
.planHead{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px}
.planHead{position:relative;z-index:40;background:#0f1622}
.planTools{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;justify-content:flex-end}
.planTitle{display:block;font-size:13.5px;font-weight:800;color:#eaf2fb;margin-right:auto;line-height:1.15;
  white-space:normal;overflow:visible;text-overflow:clip;min-width:0;max-width:2.1em;flex:1 1 auto}
.planTitle{max-width:none}
@media (max-height:720px) and (max-width:767px){
.side{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.side .planWrap{flex:0 0 auto;max-height:none;overflow:visible}
.side .dock{position:sticky;bottom:0;background:#0b1520;box-shadow:0 -8px 18px #0b1520}
.side .line.beat{position:sticky;bottom:var(--dockH,118px);z-index:2;background:#0b1520;padding-bottom:8px}
.side > .sideContent > .card:not(.plan):not(.srcCard){order:1}
.side > .sideContent > .rows{order:2}
.side > .sideContent > .line.beat{order:3}
.side > .dock{order:4}
}
.plan .eyebrow{display:none}
.plan>strong{display:none}
.planCount.pend{color:#e0a64a}
.planCount{font-size:10.5px;font-weight:800;letter-spacing:.4px;color:#8ce8b6;font-variant-numeric:tabular-nums;
  white-space:nowrap;flex:0 0 auto;display:flex;align-items:center;gap:4px}
.planList{list-style:none;margin:7px 0 0;padding:0;display:flex;flex-direction:column;gap:5px}
.planRow{display:flex;gap:9px;align-items:flex-start;width:100%;min-height:44px;text-align:left;padding:7px 9px;
  border-radius:10px;border:1px solid #22303f;background:#131c2b;color:var(--ink);cursor:pointer;font-family:inherit}
.planRow:active{background:#16233a}
.pbox{flex:0 0 18px;width:18px;height:18px;margin-top:1px;border-radius:5px;border:1.5px solid #3a4f6b;
  display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#04160d}
.ptxt{display:flex;flex-direction:column;gap:1px;min-width:0}
.ptxt b{font-size:13.5px;line-height:1.22;font-weight:700}
.ptxt small{font-size:11px;line-height:1.28;color:#93a4bb}
.planRow.done{background:#101a17;border-color:#24402f}
.planRow.pending .pbox{border-style:dashed;border-color:#e0a64a;color:#e0a64a}
.planRow.pending{border-color:rgba(224,166,74,.5)}
.planRow.pending .ptxt small{color:#e6c68a}
.planRow.done .pbox{background:#3f9c6d;border-color:#3f9c6d}
.planRow.done .ptxt b{text-decoration:line-through;opacity:.82}
.planRow.done .ptxt small{opacity:1;color:#c9d8e6}
.planRow.locked{background:#0e1620;border-color:#1b2836;cursor:default;opacity:.75}
.planRow.locked .ptxt b{color:#8fa3bd}
.planRow.locked .ptxt small{color:#c99a2e}
.planCopy{margin-top:0;margin-left:auto;width:auto;min-height:44px;padding:0 10px;border-radius:9px;border:1px solid #2b3a50;background:#16212f;
  color:#cfe0f2;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;flex:0 0 auto}
.planReset{flex:0 0 auto;width:32px;height:32px;min-height:32px;margin-left:4px;padding:0;border-radius:9px;
  border:1px solid #2b3a50;background:#16212f;color:#cfe0f2;font-size:16px;line-height:1;cursor:pointer;
  display:flex;align-items:center;justify-content:center;font-family:inherit}
.planReset:active{background:#1d2a3d}
.shell.tight .planRow{min-height:44px;padding:6px 8px}
@media (max-width:430px){.ptxt b{font-size:12.3px;line-height:1.18}.ptxt small{font-size:9.8px;line-height:1.14}.planRow{padding:4px 8px;min-height:44px}.planTitle{font-size:12.5px}.plan{padding:8px 10px 8px}}
.shell.tight .ptxt b{font-size:12.5px}
.shell.tight .ptxt small{font-size:10.5px}
/* lost at waist: the objects left in the water read as gone */
.item.lost .cutout{filter:saturate(.4) brightness(.62) contrast(.95)}
.item.lost .thin{opacity:1;border-color:rgba(200,60,50,.75);animation:lostPulse 3s ease-in-out infinite}
.item.lost .glow{opacity:1;background:radial-gradient(circle,rgba(200,60,50,.22) 0%,rgba(200,60,50,.08) 46%,rgba(200,60,50,0) 72%);animation:none}
@keyframes lostPulse{0%,100%{opacity:.35}50%{opacity:.7}}
.spot{position:absolute;transform:translate(-50%,-50%);aspect-ratio:3;border-radius:50%;
  background:rgba(0,0,0,.18);filter:blur(1px);opacity:0;transition:opacity .4s .2s}
.spot.show{opacity:1}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
.levels{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}
.dock .levels{gap:6px}
.dock .levels .lvl{font-size:12.5px;padding:6px 4px;min-height:50px}
.dock .levels .lvl small{font-size:10px}
.lvl{position:relative;display:flex;flex-direction:column;gap:1px;align-items:center;justify-content:center;
  min-height:54px;padding:7px 5px;border-radius:14px;border:1px solid #3a4f6b;background:#16212f;
  color:var(--ink);font-size:14px;font-weight:700;cursor:pointer}
.lvl small{font-weight:500;color:var(--dim);font-size:11px}
.lvl.on{border-color:#8fd0ff;background:#1d5c93;box-shadow:inset 0 0 0 2px #8fd0ff,0 0 0 1px #8fd0ff;color:#fff}
.lvl.on small{color:#dcefff}
.lvl.on::before{content:"●";position:absolute;top:3px;right:6px;font-size:8px;color:#bfe6ff;line-height:1}
.btn{display:block;width:100%;min-height:58px;padding:13px 15px;border-radius:15px;border:1px solid transparent;
  font-size:16.5px;font-weight:700;cursor:pointer;text-align:center;text-decoration:none;line-height:1.22}
.btn.primary{background:#1f5fa8;color:#fff}
.btn.danger{background:var(--danger);color:#fff}
.btn.ghost{background:transparent;border-color:#3a4f6b;color:var(--ink)}
.btn.escape{background:transparent;border-color:#8f2b2b;color:#ff9a9a}
.rows{display:flex;flex-direction:column;gap:9px;margin-top:10px;padding-bottom:14px;
  flex:0 1 auto;min-height:0;max-height:38dvh;overflow-y:auto;overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#3a4f6b transparent;padding-bottom:2px}
.rows.more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 28px),rgba(0,0,0,0));
  mask-image:linear-gradient(to bottom,#000 calc(100% - 28px),rgba(0,0,0,0))}
.hint{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 12px;border-radius:12px;background:#16222f;border-left:3px solid #4b7fae}
.hint p{margin:0;font-size:13px;line-height:1.35;color:#c8d6e8;flex:1}
.hintBtn{flex:0 0 auto;padding:7px 12px;font-size:12.5px;margin:0}
.card{animation:rise .2s ease-out both;margin-top:10px;padding:11px 14px 12px;border-radius:4px 14px 14px 4px;background:#18222e;border:0;border-left:3px solid #33424f;box-shadow:0 2px 12px rgba(0,0,0,.38)}
.eyebrow{font-size:10.5px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;color:#8aa0b8;margin-bottom:3px}
.rows .card{margin-top:0}
.card p{margin:4px 0 0;font-size:13.5px;line-height:1.38;color:#c8d6e8}
.card.leadOnly{padding:2px 0 2px 10px;background:none;box-shadow:none}
.cardLead{margin:0 0 6px;font-size:11.5px;line-height:1.32;font-weight:700;color:#ffd9a8}
.card strong{font-size:16px;font-weight:800;letter-spacing:-.2px;display:block;line-height:1.25}

.cardGlyph{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:7px;
  background:#1d2b3d;font-size:12px;color:var(--dim)}
.card.warn{border-left-color:#c99a2e;background:#1d1a12}
.card.warn strong{color:#f6c65a}
.card.warn .eyebrow{color:#c99a2e}
.card.danger{border-left-color:#e2443b;background:#241314}
.card.danger strong{color:#ffa39a}
.card.danger .eyebrow{color:#e2443b}
.card.safe{border-left-color:#3f9c6d;background:#112019}
.card.safe strong{color:#8ce8b6}
.card.safe .eyebrow{color:#3f9c6d}
.step{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:12px;border-radius:14px;
  border:1px solid var(--line);background:var(--panel2);color:var(--ink);cursor:pointer}
.step .tick{flex:0 0 24px;width:24px;height:24px;border-radius:8px;border:1.5px solid #3a4f6b;display:flex;
  align-items:center;justify-content:center;font-size:14px;color:#0a0f16;background:transparent}
.step.on .tick{background:var(--safe);border-color:var(--safe);color:#04160d}
.stepText{display:flex;flex-direction:column;gap:3px}
.stepText strong{font-size:15px;line-height:1.25}
.stepText small{color:var(--dim);font-size:12.5px;line-height:1.35}
.dock{position:relative;flex:0 0 auto;z-index:20;margin:0 -14px;padding:8px 14px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(8,11,17,.99) 55%,rgba(8,11,17,.9));border-top:1px solid #1b2a3d}
.dockInner{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:7px}
.dock .btn{min-height:48px;font-size:15px;border-radius:12px;padding:10px 14px}
.line{margin:2px 2px 0;font-size:13px;line-height:1.4}
.line.warn{color:#f2c14e}
.line.beat{color:#ffb3ad;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.4px;padding-top:18px}
.shell.wide .line.beat{font-size:16.5px;line-height:1.18;padding-top:6px;margin:4px 2px 0}
.line.beat{padding-top:12px}
.leave{position:fixed;inset:0;z-index:12;min-height:100dvh;width:100%;max-width:none;margin:0;
  padding:clamp(12px,2vw,26px) clamp(16px,4vw,60px) clamp(12px,2vh,24px);
  display:flex;flex-direction:column;background:#8f1616;overflow-y:auto}
.leaveTop{flex:0 0 auto;display:flex;align-items:center;min-height:44px;padding-right:58px;
  font-size:11.5px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase;color:rgba(255,255,255,.72)}
.leaveBody{flex:1 1 auto;display:flex;flex-direction:column;gap:clamp(10px,1.5vh,18px);
  width:100%;max-width:760px;margin:0 auto;justify-content:center;padding:6px 0 2px}
.leave .foot{margin-top:auto;padding-top:10px}
.leaveMark{width:clamp(34px,3vw,52px);height:clamp(34px,3vw,52px);border-radius:12px;background:#fff;color:#8f1616;display:flex;align-items:center;
  justify-content:center;font-size:clamp(20px,2vw,32px);font-weight:900}
.leave h1{margin:0;font-size:clamp(34px,4.4vw,58px);line-height:0.96;letter-spacing:-1px;text-transform:uppercase;color:#fff;max-width:15ch}
.leave.dry{background:#132131}
.leave.dry h1{text-transform:none;letter-spacing:-.6px;color:#eaf2fb}
.leave.dry .leaveMark{background:#1d3348;color:#cfe1f4}
.leave.dry .leaveTop{color:rgba(234,242,251,.66)}
.leave.dry .ghost{border-color:rgba(207,225,244,.5);color:#eaf2fb}
.leave .foot{margin-top:20px;font-size:13px;line-height:1.4;color:rgba(255,255,255,.85)}
.leave ul{margin:2px 0 0;padding-left:22px;display:flex;flex-direction:column;gap:clamp(8px,1.2vh,14px);font-size:clamp(17px,1.5vw,22px);line-height:1.32;max-width:44ch}
.leave .btn{margin-top:4px}
.leave .call{background:#fff;color:#8f1616;font-size:20px;margin-top:auto}
.leave .ghost{border-color:rgba(255,255,255,.55);color:#fff}
@media (max-width:480px), (max-height:700px){
  .leave{padding:14px 16px;gap:10px}
  .leaveMark{width:34px;height:34px;font-size:20px;border-radius:9px}
  .leave h1{font-size:32px;line-height:.98}
  .leave ul{margin:2px 0 0;gap:9px;font-size:18px;line-height:1.26;padding-left:18px}
  .leave .callLocal{font-size:15px;margin:2px 0}
  .leave .btn{min-height:44px}
  .leave .foot{margin-top:8px;font-size:12px;line-height:1.3}
}
@media (max-height:500px){
  .leave{padding:10px 14px;gap:7px;min-height:100dvh;justify-content:flex-start}
  .leaveMark{width:26px;height:26px;border-radius:8px;font-size:16px}
  .leave h1{font-size:22px;line-height:1;letter-spacing:-.4px}
  .leave ul{margin:2px 0 0;padding-left:18px;gap:5px;font-size:13px;line-height:1.22}
  .leave .callLocal{font-size:14px;margin:2px 0}
  .leave .btn{min-height:40px;margin-top:2px;font-size:13.5px}
  .leave .foot{margin-top:4px;font-size:10.5px;line-height:1.25}
}
.shell.open{padding:8px 14px 0}
.shell.open .head h1{font-size:19.5px;line-height:1.06;margin:2px 0 4px;letter-spacing:-.3px}
.shell.open .head .sub{font-size:11.5px;line-height:1.26;margin:0 0 6px}
.shell.open .hint{margin-top:7px;padding:6px 10px}
.shell.open .hint p{font-size:11.5px;line-height:1.25}
.shell.open .hintBtn{padding:6px 10px;font-size:11.5px}
.shell.open .card{margin-top:7px;padding:7px 12px 8px}
.shell.open .card strong{font-size:14.5px}
.shell.open .card p{font-size:11.5px;line-height:1.26;margin-top:2px}
.shell.open .rows{gap:5px;margin-top:6px}
.shell.open .btn{min-height:48px;font-size:13.5px;padding:7px 12px}
.shell.compact{padding:8px 14px 0}
.shell.compact .ctx{font-size:11px;padding:0 0 6px}
.shell.compact .card{margin-top:6px;padding:7px 11px 8px}
.shell.compact .card strong{font-size:15px}
.shell.compact .card p{font-size:12.5px;line-height:1.28;margin-top:2px}
.shell.compact .rows{gap:5px;margin-top:5px}
.shell.compact .lvl{min-height:48px}
.shell.compact .dock{padding:6px 14px calc(8px + env(safe-area-inset-bottom))}
.shell.compact .dock .btn{min-height:48px}
@media (max-width:380px){.head.compact h1{font-size:20px;margin-bottom:2px;letter-spacing:-.2px}
.head h1{font-size:26px}.leave h1{font-size:38px}}
@media (max-width:430px){
  .shell.compact:has(.planWrap) .stage{flex:1 1 34dvh;min-height:34dvh;margin:4px 0}
  .shell.compact .compactLed{padding:4px 6px 3px;margin-top:2px}
  .shell.compact .compactLed .ledLine{display:flex;align-items:center;gap:4px;height:15px;margin:1px 0 0}
  .shell.compact .compactLed .ledBtn{min-height:0;display:inline;padding:0}
  .shell.compact .planWrap .plan{margin:0;padding:2px 8px 1px}
  .shell.compact .planWrap .planList{margin-top:2px;gap:3px}
  .shell.compact .cardLead{font-size:11px}
  .shell.compact .side>.sideContent>.card:not(.srcCard){padding:3px 8px 3px;margin-top:2px}
  .shell.compact .side:not(:has(.beat)) > .sideContent > .card:not(.plan):not(.srcCard){order:1}
  .shell.compact .side:not(:has(.beat)) > .sideContent > .planWrap{order:2}
  .shell.compact .side:not(:has(.beat)) > .dock{order:4;margin-top:auto}
  .rows.planWrap.more{mask-image:linear-gradient(to bottom,#000 calc(100% - 7px),transparent)}
}
@media (max-height:720px) and (max-width:430px){
  .shell.compact .side:has(.planWrap):not(:has(.beat)){overflow:hidden;flex:1 1 0}
  .shell.compact .side:not(:has(.beat)) .planWrap{flex:1 1 auto;min-height:0;overflow-y:auto}
  .shell.compact .side:not(:has(.beat)) .planWrap{order:2;margin-top:3px;padding-bottom:0}
  .shell.compact .side:not(:has(.beat)) .dock{padding-top:3px;padding-bottom:4px;box-shadow:none}
  .shell.compact .cardLead{font-size:11px;line-height:1.2}
  .shell.compact .side:not(:has(.beat)) .planList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
  .shell.compact .side:not(:has(.beat)) .planList li:nth-child(n+3){grid-column:1/-1}
  .shell.compact .side:not(:has(.beat)) .planList li:nth-child(-n+2) .planRow{height:100%;padding:3px 5px;gap:5px;align-items:center}
  .shell.compact .side:not(:has(.beat)) .planList li:nth-child(-n+2) .ptxt b{font-size:11.5px;line-height:1.14}
  .shell.compact .side:not(:has(.beat)) .planList li:nth-child(-n+2) .ptxt small{font-size:9.4px;line-height:1.15}
}

.sideContent{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.under{display:flex;flex-direction:column;gap:4px;flex:0 0 auto;padding-bottom:6px}
.sideContent.fadeB{mask-image:linear-gradient(to bottom,#000 calc(100% - 16px),transparent)}
.sideContent.fadeT{mask-image:linear-gradient(to bottom,transparent,#000 16px)}
.sideContent.fadeT.fadeB{mask-image:linear-gradient(to bottom,transparent,#000 16px,#000 calc(100% - 16px),transparent)}
.sceneZoom{position:absolute;inset:0;transform:scale(var(--zoom,1));transform-origin:50% 66%}
.shelfBand{position:absolute;z-index:6;pointer-events:none;border-radius:12px;background:#0d1622;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 8px 20px rgba(0,0,0,.45)}
.shelfBoard{position:absolute;left:0;right:0;height:5px;border-radius:2px;
  background:linear-gradient(180deg,#c99a63,#7a4f2a 62%,#5a3719);box-shadow:0 2px 5px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.35)}
.shelfSlot{position:absolute;transform:translateX(-50%);text-align:center;line-height:1.15}
.shelfSlot b{display:block;font-weight:700;letter-spacing:.2px;color:#9fb3c9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.shelfSlot.on b{color:#eaf2fb}
/* Below 1024 there is no shelf strip, so the lifted item is drawn in the scene on the shelf
   ledge itself. From 1024 up the strip in the panel is the representation, exactly as before. */
@media (max-width:1023px){
  .item.up{display:block!important}
  .shelfBand{background:transparent;box-shadow:none}
  .shelfBoard{height:6px;box-shadow:0 3px 6px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.45)}
  .shelfSlot{display:none}
}
@media (min-width:1024px){.shelfBand{display:none}}
.item.up{display:none}
.item.up::before{content:"";position:absolute;left:-2px;right:-2px;top:0;bottom:-2px;border-radius:6px;
  background:radial-gradient(70% 60% at 50% 85%,rgba(24,34,46,.45),rgba(24,34,46,0) 78%)}
.shelfSlot::before{display:none}
.sideCue{display:none}
.planCue{display:block;white-space:nowrap;color:#b9d5ef;font-size:9px;font-weight:600;letter-spacing:0}
.item::after{content:"";position:absolute;left:50%;top:50%;width:min(44px,var(--hitw,44px));height:44px;transform:translate(-50%,-50%);border-radius:10px}
.item:disabled{cursor:default}
.item:disabled .glow,.item:disabled .thin{display:none;animation:none}
.callLocal{margin:0;font-size:16px;line-height:1.4;font-weight:700}
@media (prefers-reduced-motion:reduce){.water,.cmPill{transition:none}.seep,.seepRip{animation:none}}
@media (max-width:767px){
  .shell.open .stage,.shell:not(.wide) .stage{flex:0 0 36dvh;height:36dvh;min-height:200px}
  .shell.open .head h1{font-size:17px;line-height:1.04;margin:0 0 3px}
  .shell.open .head .sub{font-size:11px;line-height:1.22;margin:0 0 4px}
  .shell:not(.wide) .sideContent.fadeB{mask-image:linear-gradient(to bottom,#000 calc(100% - 30px),transparent)}
  .shell:not(.wide) .sideContent.fadeT.fadeB{mask-image:linear-gradient(to bottom,transparent,#000 18px,#000 calc(100% - 30px),transparent)}
  .shell.open .planHead{padding:2px 0 1px}
  .shell.open .planTitle{font-size:12px}
  .shell.open .planRow{min-height:40px;padding:0 6px}
  .shell.open .planList{gap:0}
  .shell.open .card.plan{padding:2px 10px 4px}
  .shell.open .planList li + li .planRow{margin-top:0}
  .shell.open .planCopy{min-height:40px;padding:0 8px;font-size:10.5px}
  .shell.open .planTitle{font-size:11px;line-height:1.1}
  .shell.open .planHead{gap:5px;padding:0}
  .shell.open .head .sub{font-size:10.5px}
  .shell.open .side,.shell:not(.wide) .side{flex:1 1 0;min-height:0;overflow:hidden;display:flex;flex-direction:column}
  .shell.open .side .sideContent,.shell:not(.wide) .side .sideContent{
    display:flex;flex:1 1 auto;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin
  }
  .shell.open .side .sideContent > *,.shell:not(.wide) .side .sideContent > *{flex:0 0 auto;order:9}
  .shell.open .side .sideContent > .planWrap,.shell:not(.wide) .side .sideContent > .planWrap{order:1;margin-top:0}
  .shell.open .side .sideContent > .card:not(.srcCard),.shell:not(.wide) .side .sideContent > .card:not(.srcCard){order:2;margin-top:6px}
  .shell.open .side .sideContent > .line.beat,.shell:not(.wide) .side .sideContent > .line.beat{order:3;position:relative;inset:auto;background:none;margin:10px 0 10px;padding:0 0 4px}
  .shell.open .side .sideContent > .ledger,.shell:not(.wide) .side .sideContent > .ledger{order:4;margin-top:6px}
  .shell.open .side .planWrap,.shell:not(.wide) .side .planWrap{height:auto!important;max-height:none!important;flex:0 0 auto!important;overflow:visible!important;mask-image:none!important}
  .planCue{display:none}
  .shell.open .side .dock,.shell:not(.wide) .side .dock{position:relative;bottom:auto;flex:0 0 auto;box-shadow:none;margin-top:0}
  .shell.open .sideCue,.shell:not(.wide) .sideCue{display:block;flex:0 0 auto;min-height:44px;border:1px solid #344a61;border-radius:8px;background:#132032;color:#d7e8fa;font-weight:650;cursor:pointer;margin:4px 0 3px}
  .shell.compact .side:not(:has(.beat)) .planList,.shell.open .side .planList{display:flex;flex-direction:column;gap:4px}
  .shell.compact .side:not(:has(.beat)) .planList li:nth-child(n+3),.shell.open .side .planList li{grid-column:auto}
}
@media (min-width:1024px), (min-height:501px) and (min-width:768px){
  .shell.wide .side{display:flex;flex-direction:column;overflow:hidden}
  .shell.wide .side .sideContent{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  .shell.wide .side .sideContent > *{flex:0 0 auto}
  .shell.wide .side .planWrap{height:auto!important;max-height:none!important;flex:0 0 auto!important;overflow:visible!important;mask-image:none!important}
  .shell.wide .side .dock{position:relative;bottom:auto;flex:0 0 auto;box-shadow:none;margin-top:auto}
  .shell.wide .side .sideCue{display:none}
}
@media (min-width:768px) and (max-width:1023px) and (min-height:501px){
  .shell .stage{flex:1 1 auto;height:auto;min-height:361px;max-height:46dvh}
  .shell.mid .headWrap{padding:2px 0 1px}
  .shell.mid .head h1{font-size:19px;line-height:1.03;margin:0 0 2px}
  .shell.mid .head .sub{font-size:11px;line-height:1.15;margin:0 0 2px}
  .shell.mid .plan{padding:2px 10px 2px}
  .shell.mid .planList{gap:0}
  .shell.mid .side .sideContent > .card:not(.srcCard){padding:4px 10px;margin-top:3px}
  .shell.mid .side .sideContent > .ledger{margin-top:3px}
  .shell .head .sub{font-size:12px;line-height:1.25;margin:0 0 4px}
  .shell.mid .planRow{min-height:34px;height:34px;padding:0 5px}
  .shell.mid .dock{padding-top:4px;padding-bottom:4px}
  .shell.mid .ptxt{gap:0}
  .shell.mid .ptxt b{font-size:11.4px;line-height:1.08}
  .shell.mid .ptxt small{font-size:9.8px;line-height:1.1;color:#a6b8ce}
  .shell.mid .compactLed{padding:2px 8px;display:flex;align-items:center;gap:8px}
  .shell.mid .compactLed .chips{flex:1 1 auto;min-width:0}
  .shell.mid .compactLed .ledLine{margin:0;flex:0 0 auto;max-width:168px;text-align:right}
  .shell.mid .compactLed .ledLine{font-size:9px;margin-top:2px}
  .shell.mid .lvl{min-height:40px;padding-top:0;padding-bottom:0}
  .shell .compactLed{padding:4px 8px}
  .shell .chip{min-height:40px}
  .shell .side{flex:0 1 auto;min-height:0;overflow:hidden;display:flex;flex-direction:column}
  .shell .side .sideContent{display:flex;flex-direction:column;flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  .shell .side .sideContent > *{flex:0 0 auto}
  .shell .side .planWrap{max-height:none!important;overflow:visible!important;flex:0 0 auto!important;mask-image:none!important;-webkit-mask-image:none!important}
  .shell .side .sideContent > .planWrap{order:1;margin-top:0}
  .shell .side .sideContent > .card:not(.srcCard){order:2;margin-top:4px}
  .shell.mid .side .sideContent > .card:not(.srcCard){padding:5px 10px}
  .shell .side .sideContent > .line.beat{order:3}
  .shell .side .sideContent > .ledger{order:4;margin-top:6px}
  .shell .side .dock{position:relative;bottom:auto;margin-top:0;flex:0 0 auto}
  .shell.mid .side .sideCue{display:block;flex:0 0 auto;min-height:40px;border:1px solid #344a61;border-radius:8px;background:#132032;color:#d7e8fa;font-weight:650;cursor:pointer;margin:6px 0 4px}
}
@media (max-height:500px){
  .shell.wide{grid-template-columns:minmax(0,1fr) 352px}
  .shell.wide .stage{padding:6px 8px 6px 10px}
  .shell.wide.open .stage{flex:1 1 auto;height:auto;min-height:0}
  .shell.wide .headWrap{padding:4px 22px 1px}
  .shell.wide .head{padding-right:56px}
  .shell.wide .head h1{font-size:13px;line-height:1.05;margin:0 0 2px;white-space:nowrap;letter-spacing:-.2px}
  .shell.wide .head .sub{display:none}
  .shell.wide .ctx{font-size:10px;padding:0 0 2px}
  .shell.wide .side .sideContent{padding-bottom:4px}
  .shell.wide .side .line.beat{margin-top:6px;font-size:17px;line-height:1.14;letter-spacing:-.2px}
  .shell.wide .planHead{margin-bottom:0;padding:0}
  .shell.wide .planHead .eyebrow{display:none}
  .shell.wide .planTitle{font-size:12px}
  .shell.wide .planCopy{min-height:40px;padding:0 8px;font-size:10.5px}
  .shell.wide .planRow{min-height:40px;padding:0 7px}
  .shell.wide .planList li + li .planRow{margin-top:0}
  .shell.wide .side .sideContent > .planWrap{margin-top:0}
  .shell.wide .lvl{min-height:40px;padding-top:0;padding-bottom:0;white-space:nowrap;font-size:12.5px;line-height:1.05}
  .shell.wide .lvl small{display:none}
  .shell.wide .rows.more{-webkit-mask-image:none;mask-image:none}
  .shell.wide .side .dock{margin-top:auto}
  .shell.wide .chip{padding-left:4px;padding-right:4px}
  .shell.wide .chip b{font-size:9.2px;letter-spacing:-.3px}
  .shell.wide .dock .btn{min-height:44px}
  .shell.wide .dock{padding-top:6px;padding-bottom:6px}
  .shell.wide .ptxt small{font-size:9.5px;line-height:1.12}
  .shell.wide .side{display:flex;flex-direction:column;overflow:hidden}
  .shell.wide .side .sideContent{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  .shell.wide .side .sideContent > *{flex:0 0 auto;order:9}
  .shell.wide .side .sideContent > .planWrap{order:1;margin-top:2px}
  .shell.wide .side .sideContent > .card:not(.srcCard){order:2;margin-top:6px}
  .shell.wide .side .sideContent > .line.beat{order:3;position:relative;inset:auto;background:none;margin:6px 0 2px;padding:0 0 4px}
  .shell.wide .side .sideContent > .ledger{order:4;margin-top:6px}
  .shell.wide .side .planWrap{height:auto!important;max-height:none!important;flex:0 0 auto!important;overflow:visible!important;mask-image:none!important}
  .shell.wide .side .dock{position:relative;bottom:auto;flex:0 0 auto;box-shadow:none}
  .shell.wide .side .sideCue{display:block;flex:0 0 auto;min-height:40px;border:1px solid #344a61;border-radius:8px;background:#132032;color:#d7e8fa;font-weight:650;cursor:pointer;margin:4px 0 3px}
  .planCue{display:none}
}
.shell:not(.wide) .side{flex:0 1 auto}

.shell:not(.wide) .side .sideContent{flex:0 1 auto}
.shell .side .sideContent > .planWrap{flex:0 1 auto !important;min-height:0;max-height:none}
.shell .side .sideContent > .planWrap > .plan{flex:0 0 auto}
.shell:not(.wide) .stage{flex:1 1 0;min-height:34dvh;max-height:none}
@media (max-width:767px) and (max-height:880px){
  .shell.open:not(.wide) .stage{flex:0 0 auto;height:calc(34dvh - 45px);min-height:190px}
}
@media (max-width:767px) and (min-height:761px) and (max-height:880px){
  .shell.open:not(.wide) .stage{flex:1 1 auto;height:auto;min-height:120px}
  .shell.open:not(.wide) .sideContent{flex:0 0 auto;overflow:visible}
  .shell.open:not(.wide) .under .compactLed{display:none}
}
.shell.dockFloat{grid-template-areas:"head head" "stage side";padding-bottom:0}
.shell.dockFloat .headWrap{grid-area:head}
.shell.dockFloat .stage{grid-area:stage}
.shell.dockFloat .side{grid-area:side;padding-bottom:calc(var(--dockH,126px) + 6px)}
.shell.dockFloat .side > .sideContent{margin-top:auto}
.shell.dockFloat .side > .under{margin-bottom:auto}
.shell.dockFloat .side .dock{position:fixed;left:0;right:0;bottom:0;margin:0;padding:10px var(--dockR,22px) calc(10px + env(safe-area-inset-bottom)) var(--dockL,22px);z-index:40;background:linear-gradient(to top,rgba(8,11,17,.99) 55%,rgba(8,11,17,.9));border-top:1px solid #1b2a3d;backdrop-filter:none}
.shell.dockFloat .side .dockInner{max-width:none;margin:0}
.shell.dockFloat .side .sideContent{flex:0 1 auto}
.shell.dockFloat .stage{margin-bottom:calc(var(--dockH,130px) + 6px)}
@media (min-width:1024px){
  .shell.wide{grid-template-areas:"head head" "stage side";padding-bottom:0}
  .shell.wide .headWrap{grid-area:head}
  .shell.wide .stage{grid-area:stage}
  .shell.wide .side{grid-area:side;padding-bottom:calc(var(--dockH,126px) + 0px)}
  .shell.wide .dock{position:fixed;left:0;right:0;bottom:0;margin:0;padding:10px 22px calc(10px + env(safe-area-inset-bottom));z-index:40;background:linear-gradient(to top,rgba(8,11,17,.99) 55%,rgba(8,11,17,.9));border-top:1px solid #1b2a3d;backdrop-filter:none}
  .shell.wide .dockInner{max-width:560px;margin:0 auto}
}
/* Phone scene box: a fixed height at every level, so it does not follow the plan panel, and
   independent of the shelf strip in the panel (the page scrolls instead of the room shrinking).
   Tablet and desktop shapes keep their own stage height, which is the full-room height in the
   tall 768+ full-scene mode. */
@media (max-width:767px){
  .shell:not(.wide) .stage,.shell.open:not(.wide) .stage,.shell.compact:not(.wide) .stage{
    flex:0 0 auto!important;height:clamp(200px,34dvh,300px)!important;min-height:0!important;max-height:none!important}
  .shell:not(.wide) .stage .scene{height:100%}
}
.srOnly{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.planStatus{display:none}
.planSame{margin:6px 0 0;font-size:10.5px;line-height:1.3;color:#9fb3c9}
.cardH{margin:0;font-size:10.5px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase}
.shell.wide .planShelf{display:none}
.shell.wide .planTitle{white-space:nowrap}
.planShelf{display:inline-flex;align-items:center;gap:4px;min-height:28px;margin:4px 0 0;padding:0 9px;border-radius:8px;
  border:1px solid #2b3d52;background:#101c2b;color:#cfe1f4;font-size:10px;font-weight:700;cursor:pointer}
html.sheetLock body{position:fixed!important;left:0!important;right:0!important;width:100%!important;overflow:hidden!important;touch-action:none!important}
html.sheetLock{overflow:hidden!important}
/* The toggle stays fixed on the page, but under a sheet's scrim it must not read as available. */
body:has(.sheetWrap) .langToggle{opacity:.18!important;pointer-events:none!important}
.sheetWrap{position:fixed;inset:0;z-index:60;background:rgba(6,10,16,.74);display:flex;align-items:center;justify-content:center;padding:14px}
.sheet{width:100%;max-width:420px;max-height:82vh;overflow:auto;background:#0d1622;border:1px solid #2b3d52;border-radius:14px;padding:14px;color:#e8f1fb}
.sheet h2{margin:0 0 10px;font-size:15px;line-height:1.2}
.sheet ul{list-style:none;margin:0 0 10px;padding:0;display:flex;flex-direction:column;gap:6px}
.sheet li{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;border-bottom:1px solid #1b2a3d;padding-bottom:6px}
.sheet li span{color:#a9bdd4;white-space:nowrap}
.sheetNote{margin:4px 0 12px;font-size:11.5px;line-height:1.35;color:#9fb3c9}
.sheet button{width:100%;min-height:44px;border-radius:10px;border:1px solid #3a5470;background:#17283b;color:#eaf2fb;font-weight:700;cursor:pointer}
@media (min-width:1024px){.planSameCard{display:none}}
.roomFail{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;display:flex;flex-direction:column;align-items:center;gap:8px;
  padding:14px 16px;border-radius:12px;background:#0d1622ee;border:1px solid #2b3d52;color:#e8f1fb;font-size:12.5px;text-align:center;max-width:86%}
.roomFail p{margin:0}
.roomFail button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #3a5470;background:#17283b;color:#eaf2fb;font-weight:700;cursor:pointer}
.leaveSame{margin:8px 0 0;font-size:12.5px;line-height:1.32;color:#cfe1f4}
html.roomfail .scene{min-height:260px}
html.roomfail .shell.wide .scene{min-height:420px}
.leave h1:focus{outline:none}
.leave h1:focus-visible{outline:none}
.leaveBadge{display:inline-block;margin:0 0 6px;padding:4px 10px;border-radius:999px;background:#7a2b1f;color:#ffe6df;
  font-size:10.5px;font-weight:900;letter-spacing:1.4px;text-transform:uppercase}
@media (max-width:767px){
  .planStatus{display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:0 8px;border-radius:8px;
    border:1px solid #2b3d52;background:#101c2b;color:#cfe1f4;font-size:9.5px;font-weight:700;white-space:nowrap;cursor:pointer}
  .planHead .eyebrow{display:none}
  .planHead{flex-wrap:wrap;row-gap:2px;gap:5px}
  .planTitle{flex:1 1 100%;order:-1;margin-right:0}
  /* The controls share one line at every phone width: they shrink and ellipsis rather than wrap,
     so the shelf chip stays put and Copy plan never drops to a second row. */
  .planTools{flex-wrap:nowrap;gap:5px}
  .planHead .planShelf,.planHead .planCopy{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
/* Phone: the shelf strip is one compact line (44-48 px) and the plan rows are 40 px, so the six
   rows fit above the dock at rest. Nothing here touches the scene. */
@media (max-width:767px){
  .shell:not(.wide) .shelfStrip{display:none!important}
    .shelfStripHead{margin:0;flex:0 0 auto;display:flex;flex-direction:column;align-items:flex-start;gap:0}
  .shelfStripHint{display:block;font-size:9.5px;line-height:1.1;color:#9fb3c9;font-weight:600}
  .shelfStrip{scroll-margin-block:120px}
  .shelfStripRow{flex:1 1 auto;display:flex;gap:6px;justify-content:flex-end;min-width:0}
  .shelfThumb{flex:0 1 auto;min-width:0;height:44px;min-height:44px;flex-direction:row;align-items:center;gap:5px;padding:0 6px}
  .shelfThumb img{height:24px;width:28px}
  .shelfThumb b{font-size:9px}
  .planRow{min-height:40px!important;padding:3px 8px!important;position:relative}
  .planRow::after{content:"";position:absolute;left:0;right:0;top:-2px;bottom:-2px}
  .planHead{padding:0}
  .plan{padding:5px 9px 2px!important}
  .planList{margin-top:2px!important;gap:0!important}
  .planHead{padding-bottom:0!important}
  .shell:not(.wide) .dock{padding-top:2px!important;padding-bottom:calc(2px + env(safe-area-inset-bottom))!important}
  .shell:not(.wide) .dock .lvl{height:48px!important;min-height:48px!important;max-height:48px!important}
  .shell:not(.wide) .dock .lvl span,.shell:not(.wide) .dock .lvl small{white-space:nowrap}
  .planList li + li .planRow{margin-top:0!important}
}
/* Content dissolves just above the dock instead of being sliced by its edge. */
.shell:not(.wide)::after{content:"";position:fixed;left:0;right:0;bottom:calc(var(--dockH,110px));height:24px;
  background:linear-gradient(to bottom,rgba(8,11,17,0),rgba(8,11,17,.96));pointer-events:none;z-index:39}
/* Mid shapes (768-1023): the scene box is sized from the width and never from the panel column,
   so it is identical at dry, ankle, knee and waist. The page scrolls instead. */
@media (min-width:768px) and (max-width:1023px) and (min-height:501px){
  .shell:not(.wide) .stage{flex:0 0 auto!important;width:100%!important;min-height:0!important;max-height:none!important}
  .shell:not(.wide) .stage .scene{width:100%!important;height:100%!important}
  .shell:not(.wide) .side{flex:0 0 auto!important;height:auto!important;min-height:0!important;overflow:visible!important}
  .shell:not(.wide) .side .sideContent{flex:0 0 auto!important;height:auto!important;max-height:none!important;overflow:visible!important}
  .shell:not(.wide){height:auto!important;min-height:100dvh!important;overflow:visible!important;
    padding-bottom:calc(var(--dockH,110px) + 28px)!important}
  html,body{overflow-y:auto!important;height:auto!important}
}
@media (min-width:768px) and (max-width:1023px) and (min-height:501px) and (max-aspect-ratio:5/8){
  .shell:not(.wide) .stage{height:auto!important;aspect-ratio:1080/1350}
}
@media (min-width:768px) and (max-width:1023px) and (min-height:501px) and (min-aspect-ratio:5/8){
  .shell:not(.wide) .stage{height:40dvh!important}
}
/* Same header whatever the water level: the scene must not move when the level changes. */
@media (min-width:1024px){
  .shell.wide .head h1{font-size:19.5px!important;line-height:1.06!important;margin:2px 0 4px!important;letter-spacing:-.3px!important}
  .shell.wide .head .sub{font-size:11.5px!important;line-height:1.26!important;margin:0 0 6px!important}
  .shell.wide .headWrap{padding:16px 22px 6px!important}
}
.shell:not(.wide){padding-top:8px!important}
.shell:not(.wide) .stage{margin:6px 0!important}
/* The dock must always be on screen: the panel scrolls, the dock never gets pushed off. */
.shell:not(.wide) .side{flex:1 1 auto!important;min-height:0!important}
.shell:not(.wide) .side .sideContent{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important}
.shell:not(.wide) .side .dock{flex:0 0 auto!important;position:relative!important;bottom:auto!important}
/* Phone and tablet: the page scrolls, the dock stays put. No row is ever sliced inside a box. */
@media (max-width:1023px){
  .shell:not(.wide){height:auto!important;min-height:100dvh;overflow:visible!important;
    padding-bottom:calc(var(--dockH,128px) + 8px + env(safe-area-inset-bottom))!important}
  /* The language toggle is fixed at the top right; Copy plan must sit below it at every scroll
     position. These 28 px of padding and spacing below the copy button pull it under the toggle
     without touching the plan rows, the scene or the ledger's clearance above the dock. */
  .shell:not(.wide) .rows.planWrap{padding-bottom:6px!important}
  .shell:not(.wide) .card.plan{padding-bottom:0!important}
  .shell:not(.wide) .side{flex:0 0 auto!important;min-height:0!important}
  .shell:not(.wide) .side .sideContent{display:block!important;flex:0 0 auto!important;min-height:0!important;
    height:auto!important;overflow:visible!important;max-height:none!important;padding-bottom:0!important}
  .shell:not(.wide) .side .sideContent::after{display:none!important}
  .shell:not(.wide) .side .dock{position:fixed!important;left:0!important;right:0!important;bottom:0!important;
    margin:0!important;z-index:40!important;box-shadow:0 -8px 18px #0b1520!important}
}
.shell.wide .dock{min-height:130px}
.shell.wide.dockFloat .stage{margin-bottom:136px!important}
@media (max-width:767px){
  .shell:not(.wide) .head h1{font-size:17px!important;line-height:1.12!important;margin:0 0 3px!important}
  .shell:not(.wide) .head .sub{font-size:11px!important;line-height:1.22!important;margin:0 0 4px!important}
}
.btn{touch-action:manipulation}
.leave{z-index:60}
.planNote{margin:3px 0 5px;font-size:10.5px;line-height:1.25;color:#8fb0cf}
.shell.wide .planNote{font-size:10px;margin:2px 0 4px}
.leaveLevel{font-size:11.5px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.82);margin:0}
.leaveLoss{font-size:clamp(13px,1.15vw,15px);line-height:1.35;color:rgba(255,255,255,.92);margin:0;max-width:44ch}

/* One shelf pattern per width range: below 1024 the chip in the plan head and its sheet, from
   1024 up the strip in the side panel. Never both. */
@media (max-width:1023px){
  .shelfStrip{display:none!important}
  .shell.wide .planShelf{display:inline-flex}
  /* Below 1024 the sheet is a bottom sheet, anchored to the bottom edge. */
  .sheetWrap{align-items:flex-end;justify-content:center;padding:0}
  .sheet{max-width:none;width:100%;max-height:82vh;border-radius:16px 16px 0 0;border-left:0;border-right:0;border-bottom:0;
    padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
}
@media (min-width:1024px){.planShelf{display:none}}
.shelfStrip{background:#0d1622;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:7px 9px 8px;margin:0 0 8px}
.shelfStripHead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}
.shelfStripHead .eyebrow{font-size:9.5px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#7f97b3}
.shelfStripHint{font-size:9.5px;color:#6d8299}
.shelfStripRow{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}
@media (min-width:768px){.shelfStripRow{grid-auto-columns:minmax(0,148px);justify-content:center}}
.shelfThumb{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 3px 4px;border-radius:9px;border:1px solid rgba(255,255,255,.14);
  background:radial-gradient(64% 64% at 50% 36%,#2b3949,#16202d 78%);cursor:pointer}
.shelfThumb img{height:34px;width:100%;object-fit:contain;object-position:50% 100%}
.shelfThumb b{font-size:9.5px;font-weight:700;color:#dbe9f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}

`;

function readLang(): Lang {
  try { return window.localStorage.getItem(LANG_KEY) === "id" ? "id" : "en"; } catch { return "en"; }
}
function readDrill(): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(DRILL_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch { return {}; }
}
// The whole drill is remembered: language, screen and depth. A reload puts you back where you
// were, which is what the saved checklist already did for the items on the shelf.
function saveDrill(s: Record<string, unknown>) {
  try {
    const keep: Record<string, unknown> = {};
    ["$mode", "$level", "$leave"].forEach((k) => { if (k in s) keep[k] = s[k]; });
    window.localStorage.setItem(DRILL_KEY, JSON.stringify(keep));
  } catch { /* storage unavailable */ }
}

function App() {
  const [lang, setLang] = React.useState<Lang>(readLang);
  const stateRef = React.useRef<Record<string, unknown>>(readDrill());
  const source = React.useMemo(() => program(lang), [lang]);
  React.useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  React.useEffect(() => {
    const boot = document.getElementById("boot");
    if (boot) boot.remove();
  }, []);
  const [streamed, setStreamed] = React.useState("");
  const [streaming, setStreaming] = React.useState(true);
  const firstLoad = React.useRef(true);

  React.useEffect(() => {
    if (!firstLoad.current) {
      setStreamed(source);
      setStreaming(false);
      return;
    }
    firstLoad.current = false;
    const lines = source.split("\n");
    const step = Math.max(1, Math.ceil(lines.length / 14));
    let i = 0;
    setStreamed("");
    setStreaming(true);
    const id = window.setInterval(() => {
      i = Math.min(lines.length, i + step);
      setStreamed(lines.slice(0, i).join("\n"));
      if (i >= lines.length) {
        window.clearInterval(id);
        setStreaming(false);
      }
    }, 45);
    return () => window.clearInterval(id);
  }, [source]);

  React.useEffect(() => {
    const el = document.getElementById("app-css");
    if (el) el.textContent = CSS + extraCss;
  }, []);

  // The leave screen replaces the whole shell, so the page is rebuilt on close. Remember where the
  // reader was and put them back.
  React.useEffect(() => {
    let saved: { y: number; side: number } | null = null;
    // Remember the position as the reader scrolls: by the time the leave screen has mounted the
    // page has already collapsed to one screen and scrollY reads 0.
    let lastY = window.scrollY || 0;
    let lastSide = 0;
    const track = () => {
      const side = document.querySelector(".side") as HTMLElement | null;
      if (!document.querySelector(".leave")) { lastY = window.scrollY || 0; lastSide = side ? side.scrollTop : 0; }
    };
    track();
    window.addEventListener("scroll", track, { passive: true });
    document.addEventListener("scroll", track, { capture: true, passive: true } as any);
    const obs = new MutationObserver(() => {
      const leave = document.querySelector(".leave");
      const side = document.querySelector(".side") as HTMLElement | null;
      if (leave && !saved) { saved = { y: lastY, side: lastSide }; }
      else if (!leave && saved) {
        const s2 = saved; saved = null;
        // The shell rebuilds and streams back in, so the page is short for a moment. Keep putting
        // the reader back until the layout can hold the position (or give up after two seconds).
        let tries = 0;
        const restore = () => {
          window.scrollTo(0, s2.y);
          const sc = document.querySelector(".side") as HTMLElement | null;
          if (sc) sc.scrollTop = s2.side;
          tries += 1;
          if (tries > 70 || Math.abs((window.scrollY || 0) - s2.y) < 2) window.clearInterval(iv);
        };
        const iv = window.setInterval(restore, 120);
        requestAnimationFrame(restore);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    return () => { obs.disconnect(); window.removeEventListener("scroll", track); document.removeEventListener("scroll", track, true); };
  }, []);
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => {
      const side = document.querySelector(".side") as HTMLElement | null;
      const y = Math.max(window.scrollY || 0, side ? side.scrollTop : 0);
      setScrolled(y > 96);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true } as any);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, []);

  const switchLang = () => {
    setLang((l) => {
      const next: Lang = l === "en" ? "id" : "en";
      try { window.localStorage.setItem(LANG_KEY, next); } catch { /* storage unavailable */ }
      return next;
    });
  };

  return (
    <div>
      <button
        type="button"
        className="langToggle"
        onClick={switchLang}
        aria-label={lang === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}
        style={{
          position: "fixed",
          top: 8,
          right: 8,
          zIndex: 60,
          height: 44,
          minWidth: 44,
          padding: "0 10px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          border: "1px solid rgba(226,238,250,.34)",
          background: "#0a101a",
          color: "#eaf2fb",
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: 0.6,
          boxShadow: "0 6px 18px rgba(0,0,0,.45)",
        }}
      >
        {lang === "en" ? "ID" : "EN"}
      </button>
      <Renderer
        key="drill"
        library={library}
        response={streamed}
        isStreaming={streaming}
        initialState={stateRef.current}
        onStateUpdate={(s) => {
          stateRef.current = s;
          saveDrill(s as Record<string, unknown>);
        }}
        onError={(e) => { const s = JSON.stringify(e); if (s && s !== "[]" && s !== "{}" && s !== "null" && s !== "undefined") console.error("openui", s); }}
        onAction={() => {}}
      />
    </div>
  );
}

const style = document.createElement("style");
style.id = "app-css";
style.textContent = CSS + extraCss;
document.head.appendChild(style);

createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

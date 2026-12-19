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

const STRIP_ITEMS: Array<[number, string]> = [[1, "obj-folder.png"], [2, "obj-medicine.png"], [3, "obj-laptop.png"], [4, "obj-bag.png"]];
function ShelfStrip() {
  const lift = useLift();
  return (
    <div className="shelfStrip" aria-hidden="true">
      <span className="stripShelf" />
      {STRIP_ITEMS.map(([order, src]) => (
        <span className={`stripSlot${lift[order] ? " on" : ""}`} key={order}>
          <img src={src} alt="" />
          {lift[order] ? <i className="stripTick">✓</i> : null}
        </span>
      ))}
    </div>
  );
}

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
    under: z.array(z.any()).optional(),
  }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    const field = useStateField<boolean>("compact", Boolean(props.compact));
    const compact = Boolean(field.value);
    const ofield = useStateField<boolean>("open", Boolean(props.open));
    const panel = usePanelSize();
    const tight = panel.h > 0 && panel.h < 400;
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
              {props.headline ? <h1>{props.headline}</h1> : null}
              {props.sub ? <p className="sub">{tight && props.subShort ? props.subShort : props.sub}</p> : null}
            </header>
          ) : null}
        </div>
        <div className="stage">{renderNode(props.children)}</div>
        <div className="side">
          <div className={`sideContent${fade.t ? " fadeT" : ""}${fade.b ? " fadeB" : ""}`} id="drill-details" tabIndex={0}>{props.side ? renderNode(props.side) : null}</div>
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
        <ShelfStrip />
        <span className={`edgeRed${alarm ? " on" : ""}`} aria-hidden="true" />
      </div>
    );
  },
});

const PLAN_KEY = "watd-plan-v1";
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

const DEST: Record<number, [number, number, number]> = {
  1: [800, 186, 108], 2: [600, 348, 112], 3: [895, 186, 116], 4: [895, 186, 116],
};
function destination(order: number) { return DEST[order]; }
function savedAbove(order: number, depth: number, lift: Record<number, boolean>) {
  if (!lift[order] || (order === 3 && !lift[4])) return false;
  return destination(order)[1] < SCENE.cmY(depth);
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
  floorY: 920,
  pxPerCm: 3.23,
  shelves: { top: 589, mid: 686 },
  shelfScale: { 589: 0.5, 686: 0.62 },
  objects: {
    folder: { asp: 1.1738, x: 230, y: 1252, w: 182, rot: -6, sx: 800, sy: 186, sw: 108 },
    meds: { asp: 0.9235, x: 405, y: 1190, w: 140, rot: 5, sx: 600, sy: 348, sw: 112 },
    laptop: { asp: 1.0438, x: 580, y: 1235, w: 192, rot: -3, sx: 482, sy: 589, sw: 110 },
    bag: { asp: 0.8473, x: 795, y: 1215, w: 198, rot: 7, sx: 522, sy: 686, sw: 116 },
  },
  cmY: (cm: number) => SCENE.floorY - cm * SCENE.pxPerCm,
  userY: (cm: number) => SCENE.floorY - cm * SCENE.pxPerCm - SCENE.cropTop,
  pctX: (x: number) => (x / SCENE.imgW) * 100,
  pctY: (y: number) => ((y - SCENE.cropTop) / SCENE.cropH) * 100,
};

const Room = defineComponent({
  name: "Room",
  description: "The room photograph, full bleed, with the breaker panel lit when the water reaches the sockets.",
  props: z.object({ src: z.string().optional(), breaker: z.string().optional() }),
  component: ({ props }) => {
    const p = usePanelSize();
    const c = cover();
    return (
    <div className="roomArt">
      <img
        className="roomImg"
        src={props.src || "room.jpg"}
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

const Ruler = defineComponent({
  name: "Ruler",
  description: "Live depth readout sitting on the printed wall ruler, climbing with the water.",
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
      <div className="ruler" aria-hidden="true">
        <span className="cmPill" style={{ top: `${c.oy + (SCENE.floorY - shown * SCENE.pxPerCm) * c.s}px`, right: `${Math.max(4, c.w - (c.ox + 1080 * c.s) + 6)}px` }}>{cm} cm</span>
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
    const surface = c.oy + (SCENE.floorY - cm * SCENE.pxPerCm) * c.s;
    const o = SCENE.objects;
    const cx = (v: number) => c.ox + v * c.s;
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
          <linearGradient id="wEdge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4fdff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#f4fdff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath="url(#wClip)">
        <g className="water" style={{ transform: `translateY(${surface}px)`, opacity: cm === 0 ? 0 : 1 }}>
          <g className="wBodyG" style={{ opacity: cm === 10 ? 0.44 : cm === 40 ? 0.86 : 1 }}>
            <rect x="0" y="0" width={W} height={H} fill="url(#wBody)" />
          </g>
          <g className="wTopG">
          <rect x="0" y="0" width={W} height="1.2" fill="#fbffff" opacity="0.96" />
          <rect x="0" y="1.2" width={W} height="2.2" fill="#a8e8f7" opacity="0.7" />
          <rect x="0" y="1.2" width={W} height="14" fill="url(#wRefl)" />
          <g className="mirror" opacity={cm === 10 ? 0.26 : 0.5}>
            <rect x="0" y="3" width={W} height="34" fill="url(#wMir)" />
          </g>
          <rect x="0" y="0" width="22" height="46" fill="url(#wEdge)" />
          <rect x={W - 22} y="0" width="22" height="46" fill="url(#wEdge)" />
          <g className="rip">
            <ellipse cx={cx(250)} cy="1.4" rx={120 * c.s} ry="1.6" fill="#f6feff" opacity="0.6" />
            <ellipse cx={cx(600)} cy="2.6" rx={90 * c.s} ry="1.4" fill="#f6feff" opacity="0.42" />
            <ellipse cx={cx(830)} cy="1.2" rx={70 * c.s} ry="1.2" fill="#f6feff" opacity="0.34" />
          </g>
          <g className="caustics">
            <rect x="0" y="5" width={W} height="1.1" fill="#d8f8ff" opacity="0.26" />
            <rect x="0" y="9" width={W} height="0.9" fill="#d8f8ff" opacity="0.18" />
            <rect x="0" y="13" width={W} height="0.8" fill="#d8f8ff" opacity="0.12" />
          </g>
          <g className="meniscus">
            <rect x="0" y="0" width={W} height="1.1" fill="#fbffff" opacity="0.95" />
            <rect x="0" y="1.1" width={W} height="4.2" fill="#bdf0ff" opacity={cm === 10 ? 0.3 : 0.44} />
            <rect x="0" y="5.3" width={W} height="1" fill="#0b3547" opacity="0.5" />
          </g>
          <g className="shim" style={{ ["--shim" as any]: cm === 10 ? "6s" : cm === 40 ? "7.5s" : "9s" }}>
            <rect x={W * 0.04} y="1.5" width={W * 0.3} height="1.6" fill="#ffffff" opacity="0.5" />
            <rect x={W * 0.46} y="2.7" width={W * 0.22} height="1.2" fill="#eaffff" opacity="0.36" />
            <rect x={W * 0.68} y="1.1" width={W * 0.27} height="1.5" fill="#ffffff" opacity="0.3" />
          </g>
          <g className="damp" opacity={cm === 10 ? 0.5 : 0.32}>
            <rect x="0" y="6" width={W} height={14} fill="url(#wDamp)" />
          </g>
          <g className="refl" opacity={cm === 10 ? 0.42 : 0.2}>
            <rect x={cx(o.folder.x) - 16 * c.s} y="6" width={32 * c.s} height={H * 0.5} fill="url(#wReflV)" />
            <rect x={cx(o.meds.x) - 12 * c.s} y="6" width={24 * c.s} height={H * 0.38} fill="url(#wReflV)" />
            <rect x={cx(o.bag.x) - 18 * c.s} y="6" width={36 * c.s} height={H * 0.44} fill="url(#wReflV)" />
          </g>
          <g className="legs" fill="none" stroke="#f0fdff" strokeWidth="1.4" opacity="0.55">
            <ellipse cx={cx(o.folder.x)} cy="0" rx={46 * c.s} ry={5 * c.s} />
            <ellipse cx={cx(o.meds.x)} cy="0" rx={40 * c.s} ry={4.4 * c.s} />
            <ellipse cx={cx(o.laptop.x)} cy="0" rx={52 * c.s} ry={5 * c.s} />
            <ellipse cx={cx(o.bag.x)} cy="0" rx={56 * c.s} ry={5.2 * c.s} />
          </g>
          </g>
        </g>
        {cm === 0 ? (
          <g className="seepG">
            <rect className="seep" x={cx(884)} y={surface - 7 * c.s} width={126 * c.s} height={7 * c.s} fill="#8fd8f5" opacity="0.85" />
            <ellipse className="seepRip" cx={cx(886)} cy={surface - 4 * c.s} rx={10 * c.s} ry={2 * c.s} fill="#d9f4ff" opacity="0.7" />
          </g>
        ) : null}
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
    const inBag = up && props.order === 3;
    const d = up ? destination(props.order) : null;
    const bagPoint = liftMap[4] ? destination(4) : null;
    const px = inBag ? (bagPoint?.[0] ?? SCENE.objects.bag.x) : d ? d[0] : props.x;
    const py = inBag ? (bagPoint?.[1] ?? SCENE.objects.bag.y) - 5 : d ? d[1] : props.y;
    const pw = inBag ? props.w * 0.42 : d ? d[2] : props.w;
    const onBoard = Boolean(d) && !inBag;
    // on a very short panel the room crop is small: keep the object inside it
    const aspect = props.ratio ?? 1;
    const fit = Math.min(pw, (0.55 * c.h) / Math.max(0.0001, c.s * aspect));
    const floorXs = [SCENE.objects.folder.x, SCENE.objects.meds.x, SCENE.objects.laptop.x, SCENE.objects.bag.x].sort((a, b) => a - b);
    const slot = floorXs.indexOf(props.x);
    const gapL = slot > 0 ? props.x - floorXs[slot - 1] : Infinity;
    const gapR = slot >= 0 && slot < floorXs.length - 1 ? floorXs[slot + 1] - props.x : Infinity;
    const hitW = Math.max(28, Math.min(44, Math.min(gapL, gapR) * c.s));
    return (
      <>
        <span
          className={`spot${up ? " show" : ""}`}
          style={{
            left: `${c.ox + props.x * c.s}px`,
            top: `${c.oy + props.y * c.s}px`,
            width: `${props.w * c.s * 0.74}px`,
          }}
          aria-hidden="true"
        />
        <button
          type="button"
          className={`item${up ? " up" : ""}${danger ? " danger" : ""}${locked ? " locked" : ""}${sub > 0 ? " sub" : ""}${locked && sub > 0 ? " lost" : ""}`}
          style={{
            left: `${c.ox + px * c.s}px`,
            top: `${c.oy + py * c.s}px`,
            width: `${(inBag ? pw : onBoard ? pw * 0.62 : fit) * c.s}px`,
            transform: `translate(calc(-50% + ${sub > 0 ? 2.5 : 0}px), -100%) rotate(${inBag ? -14 : onBoard ? 0 : props.rot ?? 0}deg)`,
            ["--hitw" as string]: `${hitW}px`,
            opacity: 1,
             
          }}
          disabled={lv > 0 || locked || inBag}
          aria-pressed={up}
          data-above={savedAbove(props.order, cm, liftMap)}
          aria-label={props.label}
          onClick={() => {
            if (lv > 0 || locked) return;
            field.setValue(true);
            setPlanAction(MOVE_KEY[props.order], true);
            triggerAction(props.label);
          }}
        >
          <span className="glow" aria-hidden="true" />
          <span className={`sit${up ? " on" : ""}`} aria-hidden="true" />
          <span className="thin" aria-hidden="true" />
          <img className="cutout" src={props.src} alt="" />
          {onBoard ? <span className="lipFront" aria-hidden="true" /> : null}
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
  }),
  component: ({ props }) => (
    <div className={`card ${props.tone || "neutral"}${props.cls ? " " + props.cls : ""}${props.body ? "" : " leadOnly"}`}>
      {props.glyph ? <div className="eyebrow">{props.glyph}</div> : null}
      {props.lead ? <p className="cardLead">{window.innerWidth < 430 && props.leadShort ? props.leadShort : props.lead}</p> : null}
      {props.title ? <strong>{props.title}</strong> : null}
      {props.body ? <p>{props.body}</p> : null}
    </div>
  ),
});

const Line = defineComponent({
  name: "Line",
  description: "A single line of text, no card.",
  props: z.object({ text: z.string(), tone: z.enum(["neutral", "warn", "beat"]).optional() }),
  component: ({ props }) => (props.text ? <p className={`line ${props.tone || "neutral"}`}>{props.text}</p> : null),
});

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
    { title: "Bawa semua orang ke tempat aman", rows: [
      { k: "noswitch", t: "Jangan sentuh sakelar atau stopkontak.", w: "Jauhi listrik." },
      { k: "leaveStuff", t: "Tinggalkan barang bawaan.", w: "Jangan tunda untuk mengambil barang." },
      { k: "helpPeople", t: "Beri tahu orang di sekitar.", w: "Bantu mereka keluar tanpa menyeberangi air." },
      { k: "door", t: "Keluar lewat jalur yang kering dan aman.", w: "Jika terjebak, naik ke tempat aman yang lebih tinggi dan minta bantuan." },
      { k: "water", t: "Jangan berjalan atau berkendara menembus air banjir.", w: "Air mengalir menjatuhkan orang." },
      { k: "tell", t: "Beri tahu orang lain kamu pergi ke mana.", w: "Supaya mereka tahu carimu." },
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
  }),
  component: ({ props }) => {
    const field = useStateField<number>("level", props.level);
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
      const unavailable = Boolean(o) && !destination(order === 3 ? 4 : order);
      const name = r.obj ? PLAN_NAMES[r.obj][L === "id" ? 1 : 0] : "";
      const verb = r.obj === "folder" ? (L === "id" ? "sudah tenggelam" : "are under") : (L === "id" ? "sudah tenggelam" : "is under");
      const why = order === 3 && liftMap[3] && !saved
        ? (L === "id" ? "Sudah di tas. Angkat tas dari lantai." : "Packed. Lift the bag off the floor.")
        : saved
        ? (L === "id" ? "Di atas permukaan air simulasi." : "Above the simulated waterline.")
        : under
        ? (L === "id" ? `${name} ${verb}. Jangan meraih barang melewati air.` : `${name} ${verb}. Do not reach through water.`)
        : (r.w || `${h} cm, ${L === "id" ? "tenggelam dalam" : "under in"} ${mmss(Math.round(((h - depth) / RISE) * 60))}`)
          + (r.obj === "laptop" && lv === 0 ? (L === "id" ? ". Hanya jika steker dan lantai di sekitarnya kering." : ". Only if the plug and the floor around it are dry.") : "");
      return { ...r, why, under: under || unavailable, done: !under && !unavailable && Boolean(ticks[r.k]) };
    });
    const doneCount = rows.filter((r) => r.done).length;
    const toggle = (k: string) => setPlanAction(k, !getCompleted()[k]);
    const copy = () => {
      const text = [
        plan.title,
        ...rows.map((r) => `[${r.done ? "x" : " "}] ${r.t}${r.why ? ` - ${r.why}` : ""}`),
        "",
        props.warn || "",
        props.foot || "",
        "https://wateratthedoor.pages.dev/",
      ].join("\n");
      const flash = () => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); };
      const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch { /* nothing left to try */ }
        document.body.removeChild(ta); flash();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(flash).catch(fallback);
      } else fallback();
    };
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
        <div className="planHead">
          <span className="eyebrow">PLAN</span>
          <span className="planTitle">{plan.title}</span>

          <span className="planCount">{doneCount} / {rows.length}
            {moreBelow && !atEnd && !rowsFit ? <small className="planCue">{L === "id" ? "Gulir ↓" : "Scroll ↓"}</small> : null}
          </span>
          <button type="button" className="planCopy" onClick={copy}>
            {copied ? (props.copiedLabel || "Copied") : (props.copyLabel || "Copy plan")}
          </button>
        </div>

        <ul className="planList">
          {rows.map((r) => (
            <li key={r.k}>
              <button
                type="button"
                className={`planRow${r.done ? " done" : ""}${r.under ? " locked" : ""}`}
                aria-pressed={r.done}
                disabled={r.under}
                onClick={() => { if (!r.under) toggle(r.k); }}
              >
                <span className="pbox" aria-hidden="true">{r.done ? "✓" : ""}</span>
                <span className="ptxt"><b>{r.t}</b><small>{r.why}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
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
        <div className="ledger">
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
      <div className="ledger compactLed">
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

const LeaveScreen = defineComponent({
  name: "LeaveScreen",
  description: "Full-screen evacuation screen. One message, three lines, no checklist.",
  props: z.object({
    headline: z.string(),
    lines: z.array(z.string()),
    callLabel: z.string(),
    callHref: z.string().optional(),
    backLabel: z.string(),
    foot: z.string().optional(),
    back: action().optional(),
  }),
  component: ({ props }) => {
    const triggerAction = useTriggerAction();
    return (
      <div className="leave">
        <div className="leaveMark">!</div>
        <h1>{props.headline}</h1>
        <ul>
          {props.lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
        <p className="callLocal">{props.callLabel}</p>
        <button type="button" className="btn ghost" onClick={() => triggerAction(props.backLabel, undefined, props.back)}>
          {props.backLabel}
        </button>
        {props.foot ? <p className="foot">{props.foot}</p> : null}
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
  components: [Shell, Scene, Room, Water, Ruler, Item, LevelRow, LevelBtn, Btn, Card, Rows, Step, LeaveScreen, Dock, Line, Onboarding, Ledger, Plan],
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

leave = LeaveScreen("${t.evac}", ["${t.leaveLines[0]}", "${t.leaveLines[1]}", "${t.leaveLines[2]}"], "${t.callLabel}", "", "${t.backLabel}", "${t.leaveFoot}", @Set($leave, false))

shell = Shell($mode == "water" || $mode == "done" ? "" : "${t.headline}", $mode == "open" ? "${t.sub}" : "", [scene], $mode == "water" || $mode == "done", $mode == "water" ? ($level == 1 ? "${t.ankle} · 10 CM" : $level == 2 ? "${t.knee} · 40 CM" : $level == 3 ? "${t.waist} · 80 CM" : "") : "", $mode == "open", "${t.subShort}", [planCard, panel], "", [evacDock], "${t.scrollCue}", "${t.scrollStart}", [safety, srcCard, closing, ledger])
srcCard = Card("", "${t.sources} ${t.limits}", "neutral", "${t.sourcesLabel}", "srcCard")
ledger = Ledger($level, "${lang}")
scene = Scene([room, water, ruler, doc, meds, elec, bag], $level == 3)
room = Room("", $level >= 2 ? "hot" : "")
water = Water($level)
ruler = Ruler($level)

doc = Item("${t.doc}", "folder", "obj-folder.png", ${SCENE.objects.folder.x}, ${SCENE.objects.folder.y}, ${SCENE.objects.folder.w}, ${SCENE.objects.folder.sx}, ${SCENE.objects.folder.sy}, ${SCENE.objects.folder.sw}, 1, $doc, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.folder.rot}, 1.1738, $level)
meds = Item("${t.meds}", "bottle", "obj-medicine.png", ${SCENE.objects.meds.x}, ${SCENE.objects.meds.y}, ${SCENE.objects.meds.w}, ${SCENE.objects.meds.sx}, ${SCENE.objects.meds.sy}, ${SCENE.objects.meds.sw}, 2, $meds, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.meds.rot}, 0.9235, $level)
elec = Item("${t.elec}", "tv", "obj-laptop.png", ${SCENE.objects.laptop.x}, ${SCENE.objects.laptop.y}, ${SCENE.objects.laptop.w}, ${SCENE.objects.laptop.sx}, ${SCENE.objects.laptop.sy}, ${SCENE.objects.laptop.sw}, 3, $elec, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.laptop.rot}, 1.0438, $level)
bag = Item("${t.bag}", "bag", "obj-bag.png", ${SCENE.objects.bag.x}, ${SCENE.objects.bag.y}, ${SCENE.objects.bag.w}, ${SCENE.objects.bag.sx}, ${SCENE.objects.bag.sy}, ${SCENE.objects.bag.sw}, 4, $bag, $level >= 1 && $level < 3, $level == 3, ${SCENE.objects.bag.rot}, 0.8473, $level)

safety = $mode == "prep" ? safeDry : $mode == "open" ? safeOpen : $level == 1 ? safeAnkle : safeWet
safeOpen = Card("", "", "warn", "${t.safety}", "", "${t.openSafety}")
safeDry = Card("${t.safeDryTitle}", "${t.safeDry}", "warn", "${t.safety}", "", "${t.warn}", "${t.warnShort}")
safeAnkle = Card("${t.safeAnkleTitle}", "${t.safeAnkle}", "warn", "${t.safety}", "", "${t.warn}", "${t.warnShort}")
safeWet = Card("${t.safeWetTitle}", "${t.safeWet}", "danger", "${t.safetyElec}", "", "${t.warn}", "${t.warnShort}")

panel = $mode == "done" ? panelDone : null
planCard = Plan($level, $mode, "${t.copyPlan}", "${t.copied}", "${t.limits}", "${t.warn}", "${lang}")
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

ankle = LevelBtn("${t.ankle}", "10 cm", $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
knee = LevelBtn("${t.knee}", "40 cm", $level == 2, Action([@Set($mode, "water"), @Set($level, 2)]))
waist = LevelBtn("${t.waist}", "80 cm", $level == 3, Action([@Set($mode, "water"), @Set($level, 3)]))

evacDock = Dock([$mode == "water" ? dockLevels : openLevels, evacRow])
openLevels = LevelRow([prepBtn, ankleBtn])
prepBtn = LevelBtn("${t.open1}", "${t.open1sub}", $mode == "open" || $mode == "prep", Action([@Set($mode, "prep")]))
ankleBtn = LevelBtn("${t.open2}", "${t.open2sub}", $mode == "water" && $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
dockLevels = LevelRow([ankle, knee, waist])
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
.ruler{position:absolute;right:0;top:0;bottom:0;width:22%;pointer-events:none}
.cmPill{position:absolute;right:4%;transform:translateY(-50%);font-size:9px;font-weight:800;color:#06364c;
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
.shell.wide .planRow{min-height:44px;padding:1px 8px;align-items:center}
.shell.wide .side > .sideContent > .card{margin-top:6px}
.shell.wide .plan{padding:3px 10px 2px}
.shell.wide .planHead{margin-bottom:0}
.shell.wide .planTitle{line-height:1.05}
.shell.wide.open .dock{padding-top:8px;padding-bottom:8px}
.shell.wide .planRow .pbox{flex:0 0 auto}
.shell.wide .ptxt{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:5px}
.shell.wide .ptxt b{font-size:12px;line-height:1.18}
.shell.wide .ptxt small{font-size:9.8px;line-height:1.15}
.shell.wide .planHead{margin-bottom:2px}
.shell.wide .planHead .eyebrow{display:none}
.shell.wide .plan>strong{display:none}
.shell.wide .planTitle{display:block;font-size:13.5px;font-weight:800;color:#eaf2fb;margin-right:auto}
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
.srcCard{display:none}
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
.planHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:2px}
.planHead{position:relative;z-index:4;background:#0f1622}
.planTitle{display:block;font-size:13.5px;font-weight:800;color:#eaf2fb;margin-right:auto;line-height:1.15}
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
.planCount{font-size:10.5px;font-weight:800;letter-spacing:.4px;color:#8ce8b6;font-variant-numeric:tabular-nums}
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
.planRow.done .pbox{background:#3f9c6d;border-color:#3f9c6d}
.planRow.done .ptxt b{text-decoration:line-through;opacity:.6}
.planRow.done .ptxt small{opacity:.45}
.planRow.locked{background:#0e1620;border-color:#1b2836;cursor:default;opacity:.75}
.planRow.locked .ptxt b{color:#8fa3bd}
.planRow.locked .ptxt small{color:#c99a2e}
.planCopy{margin-top:0;margin-left:auto;width:auto;min-height:44px;padding:0 12px;border-radius:9px;border:1px solid #2b3a50;background:#16212f;
  color:#cfe0f2;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit}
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
.line.beat{padding-top:12px}
.leave{min-height:100dvh;background:#8f1616;padding:26px 20px;display:flex;flex-direction:column;gap:16px;
  max-width:520px;margin:0 auto}
.leaveMark{width:46px;height:46px;border-radius:12px;background:#fff;color:#8f1616;display:flex;align-items:center;
  justify-content:center;font-size:30px;font-weight:900}
.leave h1{margin:0;font-size:46px;line-height:0.95;letter-spacing:-1px;text-transform:uppercase;color:#fff}
.leave .foot{margin-top:20px;font-size:13px;line-height:1.4;color:rgba(255,255,255,.85)}
.leave ul{margin:6px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:14px;font-size:19px;line-height:1.32}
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
.shelfStrip{display:none}
@media (max-width:767px){
  .shelfStrip{display:flex;position:absolute;left:0;right:0;top:0;height:28px;z-index:5;align-items:flex-end;justify-content:space-around;
    padding:0 6px 3px;background:linear-gradient(#0b1520e6,#0b1520b8);border-bottom:1px solid #2b3a5066}
  .stripShelf{position:absolute;left:4px;right:4px;bottom:3px;height:4px;border-radius:2px;background:linear-gradient(#8a6239,#5d3f22)}
  .stripSlot{position:relative;width:23%;height:22px;display:flex;align-items:flex-end;justify-content:center;opacity:.52;filter:grayscale(.3)}
  .stripSlot::before{content:"";position:absolute;inset:1px 5px 5px;border:1px dashed #5d82a8;border-radius:5px;opacity:.75}
  .stripSlot.on::before{display:none}
  .stripSlot img{max-height:18px;max-width:86%;object-fit:contain}
  .stripSlot.on{opacity:1;filter:none}
  .stripTick{position:absolute;right:0;bottom:-1px;width:11px;height:11px;border-radius:50%;background:#3f9c6d;color:#04170f;
    font-size:8px;font-style:normal;font-weight:900;display:flex;align-items:center;justify-content:center}
}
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
  .shell.open .side .sideContent > .line.beat,.shell:not(.wide) .side .sideContent > .line.beat{order:3;position:relative;inset:auto;background:none;margin:6px 0 2px;padding:0 0 4px}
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
  .shell.mid .planRow{min-height:40px;height:40px;padding:0 5px}
  .shell.mid .ptxt{gap:0}
  .shell.mid .ptxt b{font-size:11.4px;line-height:1.08}
  .shell.mid .ptxt small{font-size:9.2px;line-height:1.08}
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
  .shell.wide .side{grid-area:side;padding-bottom:calc(var(--dockH,126px) + 6px)}
  .shell.wide .dock{position:fixed;left:0;right:0;bottom:0;margin:0;padding:10px 22px calc(10px + env(safe-area-inset-bottom));z-index:40;background:linear-gradient(to top,rgba(8,11,17,.99) 55%,rgba(8,11,17,.9));border-top:1px solid #1b2a3d;backdrop-filter:none}
  .shell.wide .dockInner{max-width:560px;margin:0 auto}
}
`;

function App() {
  const [lang, setLang] = React.useState<Lang>("en");
  const stateRef = React.useRef<Record<string, unknown>>({});
  const source = React.useMemo(() => program(lang), [lang]);
  React.useEffect(() => { document.documentElement.lang = lang; }, [lang]);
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
    if (el) el.textContent = CSS;
  }, []);

  const switchLang = () => {
    setLang((l) => (l === "en" ? "id" : "en"));
  };

  return (
    <div>
      <button
        type="button"
        onClick={switchLang}
        aria-label={lang === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}
        style={{
          position: "fixed",
          top: 8,
          right: 8,
          zIndex: 30,
          height: 44,
          minWidth: 44,
          padding: "0 10px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          border: "1px solid rgba(226,238,250,.34)",
          background: "rgba(10,16,26,.62)",
          color: "#eaf2fb",
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: 0.6,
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
        }}
        onError={(e) => console.warn("openui", JSON.stringify(e))}
        onAction={(e) => console.log("action", e.type, e.humanFriendlyMessage)}
      />
    </div>
  );
}

const style = document.createElement("style");
style.id = "app-css";
style.textContent = CSS;
document.head.appendChild(style);

createRoot(document.getElementById("root")!).render(<App />);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

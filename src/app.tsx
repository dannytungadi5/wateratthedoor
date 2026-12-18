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

const Shell = defineComponent({
  name: "Shell",
  description: "Page frame: headline on top, the scene and panels below.",
  props: z.object({
    headline: z.string(),
    sub: z.string().optional(),
    children: z.array(z.any()),
    compact: reactive(z.boolean()).optional(),
    ctx: z.string().optional(),
  }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    const field = useStateField<boolean>("compact", Boolean(props.compact));
    const compact = Boolean(field.value);
    return (
      <div className="shell">
        {props.ctx ? <div className="ctx">{props.ctx}</div> : null}
        {props.headline || props.sub ? (
          <header className={compact ? "head compact" : "head"}>
            {props.headline ? <h1>{props.headline}</h1> : null}
            {props.sub ? <p className="sub">{props.sub}</p> : null}
          </header>
        ) : null}
        {renderNode(props.children)}
      </div>
    );
  },
});

const Scene = defineComponent({
  name: "Scene",
  description: "The drawing area. Holds the house, the water and the objects.",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return <div className="scene">{renderNode(props.children)}</div>;
  },
});

const GLYPHS: Record<string, React.ReactNode> = {
  folder: (
    <g>
      <path d="M3 8h9l2.5 3H25v13H3z" />
      <rect x="8" y="4" width="12" height="5" rx="0.8" fill="#f4ead0" />
      <path d="M3 13h22" opacity="0.45" />
      <rect x="6" y="16" width="10" height="2" fill="#8a6a35" opacity="0.8" />
    </g>
  ),
  bottle: (
    <g>
      <rect x="10" y="2" width="8" height="4" rx="1" fill="#e08a3c" />
      <path d="M7 8h14v17H7z" />
      <rect x="7" y="13" width="14" height="6" fill="#f7f1e2" />
      <path d="M10 16.5h8" stroke="#9a9282" strokeWidth="1.2" />
    </g>
  ),
  tv: (
    <g>
      <rect x="3" y="5" width="22" height="14" rx="2" />
      <rect x="5.5" y="7.5" width="17" height="9" rx="1" fill="#63d2ea" />
      <path d="M14 19v4" />
      <path d="M8 24h12" />
    </g>
  ),
  bag: (
    <g>
      <path d="M7 9h14v16H7z" />
      <path d="M10.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
      <rect x="10" y="15" width="8" height="7" rx="1" fill="#5c6739" />
      <path d="M7 12h14" stroke="#3f4a26" strokeWidth="1.6" />
    </g>
  ),
};

const House = defineComponent({
  name: "House",
  description:
    "Close-up of the ground floor: ceiling to floor, stairs leaving the frame, a door with a cold sliver of outside, a counter with a lit lamp, a rug, a chair, a picture and a depth gauge on the wall.",
  props: z.object({
    reachable: reactive(z.boolean()).optional(),
    upstairs: z.string().optional(),
    breaker: z.string().optional(),
    valve: z.string().optional(),
  }),
  component: ({ props }) => {
    const field = useStateField<boolean>("reachable", props.reachable);
    const lit = field.value !== false;
    return (
      <svg className="layer" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#37495c" />
            <stop offset="70%" stopColor="#26333f" />
            <stop offset="100%" stopColor="#1a242f" />
          </linearGradient>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a4653" />
            <stop offset="100%" stopColor="#232c36" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffce7a" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#ffb64d" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffb64d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="winGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dff0ff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#8fc4e8" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="cold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9fd8ff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#5aa9dd" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="counterG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a4757" />
            <stop offset="100%" stopColor="#222d3a" />
          </linearGradient>
          <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2.4" floodColor="#05080d" floodOpacity="0.55" />
          </filter>
        </defs>

        <rect x="14" y="6" width="372" height="246" fill="url(#wall)" />
        <rect x="14" y="6" width="372" height="5" fill="#3d4c5e" />
        <rect x="14" y="6" width="372" height="246" fill="none" stroke="#0b1119" strokeWidth="2" opacity="0.7" />
        <g opacity="0.16" stroke="#8fa6bd" strokeWidth="1">
          <line x1="14" y1="72" x2="386" y2="72" />
          <line x1="14" y1="140" x2="386" y2="140" />
          <line x1="14" y1="206" x2="386" y2="206" />
        </g>

        <rect x="14" y="240" width="372" height="12" fill="url(#floorG)" />
        <rect x="14" y="240" width="372" height="2.5" fill="#6a7d92" />
        <g stroke="#2a3644" strokeWidth="1" opacity="0.85">
          <line x1="14" y1="245" x2="386" y2="245" />
          <line x1="70" y1="240" x2="70" y2="252" />
          <line x1="140" y1="240" x2="140" y2="252" />
          <line x1="212" y1="240" x2="212" y2="252" />
          <line x1="284" y1="240" x2="284" y2="252" />
          <line x1="352" y1="240" x2="352" y2="252" />
        </g>
        <rect x="14" y="234" width="372" height="6" fill="#2f3c4b" />

        <g filter="url(#soft)">
          <rect x="66" y="114" width="70" height="126" rx="3" fill="#43586c" />
          <rect x="71" y="119" width="60" height="121" rx="2" fill="#1b2530" />
          <rect x="78" y="128" width="46" height="44" rx="2" fill="#131c25" stroke="#33424f" strokeWidth="1.2" />
          <rect x="78" y="180" width="46" height="46" rx="2" fill="#131c25" stroke="#33424f" strokeWidth="1.2" />
          <rect x="118" y="186" width="4" height="11" rx="2" fill="#b08c3e" />
          <rect x="71" y="234" width="60" height="4" fill="url(#cold)" opacity="0.9" />
        </g>

        <g>
          <rect x="24" y="112" width="22" height="134" rx="4" fill="#111a24" stroke="#33424f" strokeWidth="1.5" />
          <rect x="24" y="234" width="22" height="6" rx="2" fill="#4a5a6d" />
          <g fill="#0d151d" opacity="0.9">
            <rect x="26" y="234" width="18" height="11" rx="3" />
            <rect x="26" y="224" width="18" height="11" rx="3" />
            <rect x="26" y="194" width="18" height="11" rx="3" />
            <rect x="26" y="154" width="18" height="11" rx="3" />
            <rect x="26" y="114" width="18" height="11" rx="3" />
          </g>
          <g fontSize="9" fill="#a9c0d6" textAnchor="end" fontFamily="system-ui,sans-serif">
            <text x="43" y="243">0</text>
            <text x="43" y="233">10</text>
            <text x="43" y="203">40</text>
            <text x="43" y="163">80</text>
            <text x="43" y="123">120</text>
          </g>
          <g stroke="#7f95ab" strokeWidth="1.6">
            <line x1="14" y1="240" x2="26" y2="240" />
            <line x1="16" y1="230" x2="26" y2="230" />
            <line x1="14" y1="200" x2="26" y2="200" />
            <line x1="14" y1="160" x2="26" y2="160" />
            <line x1="14" y1="120" x2="26" y2="120" />
          </g>
        </g>

        <g filter="url(#soft)">
          <rect x="196" y="192" width="122" height="14" rx="3" fill="url(#counterG)" />
          <rect x="196" y="192" width="122" height="4" rx="2" fill="#54657a" />
          <rect x="204" y="206" width="10" height="34" fill="#1d2733" />
          <rect x="300" y="206" width="10" height="34" fill="#1d2733" />
        </g>

        <g>
          <circle cx="257" cy="170" r="96" fill="url(#lampGlow)" />
          <line x1="257" y1="112" x2="257" y2="150" stroke="#2f3c4b" strokeWidth="2" />
          <path d="M239 148 h36 l-7 15 h-22 z" fill="#7a5a2a" />
          <path d="M239 148 h36 l-1.5 3 h-33 z" fill="#c99a52" />
          <ellipse cx="257" cy="163" rx="10" ry="3" fill="#ffe6b0" opacity="0.9" />
        </g>

        <g filter="url(#soft)">
          <rect x="330" y="150" width="56" height="102" fill="#18222e" />
          <path d="M330 252 v-16 h12 v-16 h12 v-16 h12 v-16 h12 v-16 h8 v80 z" fill="#243040" stroke="#3a4a5c" strokeWidth="1.5" />
          <path d="M330 236 h56 M342 220 h44 M354 204 h32 M366 188 h20" stroke="#5d7389" strokeWidth="2.5" />
          <path d="M330 252 h56 M342 236 h44 M354 220 h32 M366 204 h20 M378 188 h8" stroke="#33445a" strokeWidth="2" />
          <line x1="334" y1="248" x2="384" y2="196" stroke="#6b8299" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        <g filter="url(#soft)">
          <rect x="140" y="196" width="52" height="7" rx="2" fill="#5c7286" />
          <rect x="146" y="203" width="6" height="16" fill="#3d4a5a" />
          <rect x="180" y="203" width="6" height="16" fill="#3d4a5a" />
          <rect x="212" y="206" width="80" height="34" rx="2" fill="#2c3948" />
          <rect x="216" y="210" width="34" height="26" rx="1" fill="#1d2836" />
          <rect x="254" y="210" width="34" height="26" rx="1" fill="#1d2836" />
          <rect x="246" y="220" width="4" height="8" rx="1.5" fill="#7f95ab" />
          <line x1="212" y1="234" x2="292" y2="234" stroke="#4a5f74" strokeWidth="2" />
        </g>
        <g filter="url(#soft)">
          <rect x="236" y="54" width="80" height="62" rx="3" fill="#5a6f86" />
          <rect x="241" y="59" width="70" height="52" rx="2" fill="#3d5c78" />
          <rect x="241" y="59" width="70" height="52" rx="2" fill="url(#winGlow)" opacity="0.5" />
          <g stroke="#bcdcf2" strokeWidth="1.1" opacity="0.55">
            <line x1="248" y1="62" x2="243" y2="72" />
            <line x1="258" y1="62" x2="248" y2="80" />
            <line x1="270" y1="62" x2="256" y2="90" />
            <line x1="282" y1="62" x2="264" y2="100" />
            <line x1="294" y1="62" x2="274" y2="106" />
            <line x1="306" y1="62" x2="286" y2="110" />
            <line x1="311" y1="70" x2="298" y2="111" />
          </g>
          <path d="M276 59v52M241 85h70" stroke="#42586d" strokeWidth="3.5" />
          <rect x="232" y="116" width="88" height="6" rx="2" fill="#61788f" />
        </g>
        <g filter="url(#soft)">
          <rect x="120" y="234" width="118" height="10" rx="5" fill="#3a2f3f" />
          <rect x="120" y="234" width="118" height="3" rx="2" fill="#4d3f54" />
        </g>

        <g opacity={lit ? 1 : 0.75}>
          <rect x="206" y="176" width="14" height="16" rx="2" fill="#1b2636" stroke={lit ? "#f2c14e" : "#e23b3b"} strokeWidth="2" />
          <rect x="176" y="176" width="14" height="16" rx="2" fill="#1b2636" stroke={lit ? "#f2c14e" : "#e23b3b"} strokeWidth="2" />
        </g>
        <g stroke="#44608a" strokeWidth="2" fill="none">
          <circle cx="332" cy="182" r="7" />
          <line x1="323" y1="182" x2="341" y2="182" />
          <line x1="332" y1="173" x2="332" y2="191" />
        </g>

      </svg>
    );
  },
});

const Water = defineComponent({
  name: "Water",
  description: "Flood water inside the house. Fills the ground floor from the floor line upward, with a visible surface.",
  props: z.object({ level: reactive(z.number()) }),
  component: ({ props }) => {
    const field = useStateField<number>("level", props.level);
    const level = Number(field.value ?? 0);
    const depth = level === 0 ? 0 : level === 1 ? 10 : level === 2 ? 41 : 81;
    return (
      <svg className="layer" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="reflG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cdeeff" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#cdeeff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="edgeG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dff4ff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#dff4ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4fb3e8" />
            <stop offset="55%" stopColor="#2b8dc8" />
            <stop offset="100%" stopColor="#1b6394" />
          </linearGradient>
          <clipPath id="inside">
            <rect x="15" y="7" width="370" height="233" />
          </clipPath>
        </defs>
        <g clipPath="url(#inside)">
          <g
            className="water"
            style={{ transform: `translateY(${240 - depth}px)`, opacity: depth === 0 ? 0 : 1 }}
          >
            <rect x="14" y="0" width="372" height="300" fill="url(#waterG)" opacity="0.58" />
            <rect x="14" y="0" width="372" height="3.5" fill="#bfe8ff" opacity="0.98" />
            <rect x="14" y="3.5" width="372" height="14" fill="#7fc8f5" opacity="0.30" />
            <rect x="14" y="16" width="372" height="26" fill="url(#reflG)" opacity="0.75" />
            <rect x="15" y="0" width="11" height="30" fill="url(#edgeG)" />
            <rect x="374" y="0" width="11" height="30" fill="url(#edgeG)" />
            <g className="rip">
              <ellipse cx="120" cy="1.6" rx="86" ry="2.6" fill="#e8f7ff" opacity="0.34" />
              <ellipse cx="296" cy="4" rx="62" ry="2" fill="#e8f7ff" opacity="0.22" />
            </g>
          </g>
        </g>
      </svg>
    );
  },
});

const Item = defineComponent({
  name: "Item",
  description: "One object standing in the house. Tap it to lift it onto the safe shelf.",
  props: z.object({
    label: z.string(),
    shape: z.enum(["folder", "bottle", "tv", "bag"]),
    x: z.number(),
    y: z.number(),
    sx: z.number(),
    sy: z.number(),
    order: z.number(),
    lifted: reactive(z.boolean()),
    threatened: reactive(z.boolean()).optional(),
    locked: reactive(z.boolean()).optional(),
  }),
  component: ({ props }) => {
    const field = useStateField<boolean>("lifted", props.lifted);
    const up = Boolean(field.value);
    const triggerAction = useTriggerAction();
    const locked = Boolean(props.locked) && !up;
    const danger = Boolean(props.threatened) && !up && !locked;
    return (
      <>
        <span
          className={`spot${up ? " show" : ""}`}
          style={{ left: `${props.x}%`, top: `${props.y}%` }}
          aria-hidden="true"
        />
        <button
          type="button"
          className={`item s-${props.shape}${up ? " up" : ""}${danger ? " danger" : ""}${locked ? " locked" : ""}`}
          style={{
            left: `${up ? props.sx : props.x}%`,
            top: `${up ? props.sy : props.y}%`,
            ["--d" as string]: `${0.15 + props.order * 0.2}s`,
          }}
          aria-pressed={up}
          aria-label={props.label}
          onClick={() => {
            if (locked) return;
            field.setValue(true);
            triggerAction(props.label);
          }}
        >
          <svg viewBox="0 0 28 28" className="shape" aria-hidden="true">
            {GLYPHS[props.shape]}
          </svg>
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
  }),
  component: ({ props }) => (
    <div className={`card ${props.tone || "neutral"}`}>
      {props.glyph ? <div className="eyebrow">{props.glyph}</div> : null}
      {props.title ? <strong>{props.title}</strong> : null}
      <p>{props.body}</p>
    </div>
  ),
});

const Line = defineComponent({
  name: "Line",
  description: "A single line of text, no card.",
  props: z.object({ text: z.string(), tone: z.enum(["neutral", "warn", "beat"]).optional() }),
  component: ({ props }) => <p className={`line ${props.tone || "neutral"}`}>{props.text}</p>,
});

const Rows = defineComponent({
  name: "Rows",
  description: "A stack of rows.",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return <div className="rows">{renderNode(props.children)}</div>;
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
    callHref: z.string(),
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
        <a className="btn danger call" href={props.callHref}>
          {props.callLabel}
        </a>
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
  components: [Shell, Scene, House, Water, Item, LevelRow, LevelBtn, Btn, Card, Rows, Step, LeaveScreen, Dock, Line],
});

/* ------------------------------------------------------------------ */
/* the program                                                         */
/* ------------------------------------------------------------------ */

type Lang = "en" | "id";

const T = {
  en: {
    headline: "Water at the door? You have ten minutes.",
    sub: "Tap the water level. The house shows what to lift, what to switch off, and when to leave.",
    open1: "Water isn't in yet",
    open1sub: "10-minute prep",
    open2: "Water at the door",
    open2sub: "ankle deep",
    open3: "Rising fast, or told to evacuate",
    hint: "Tap the water level. Then tap the things to lift them.",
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
    safeDry: "Switch off the main breaker now, from a dry place. Then leave it off.",
    safeAnkleTitle: "Water is on the floor",
    safeAnkle: "Do not touch wall sockets. Switch the breaker off only if you can reach it dry.",
    safeWetTitle: "Do not touch electricity",
    safeWet: "The water has reached the sockets. Stay away from switches, sockets and appliances. Get out.",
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
    prepTitle: "Ten minutes now saves the week after",
    prepDone: "The house is ready",
    prepDoneBody: "Go-bag high by the door, documents copied, electronics up. When the water comes, tap the level.",
    l1Title: "Ankle deep: lift what water ruins",
    l1: "Documents, medicine and small electronics go up. Pull the plugs from low sockets.",
    l2Title: "Knee deep: electricity goes up",
    l2: "Switch the breaker off only from a dry place. Valuables upstairs. Be ready to leave.",
    l3Title: "Waist deep: stop saving things",
    l3: "Things are already lost. People are not. Leave now.",
    leaveNow: "Leave now",
    done: "Done what you can",
    doneTitle: "You have done what you can here",
    doneBody: "Take the go-bag, your medicine and your phone. Do not walk or drive through moving water.",
    bagTitle: "What goes in the go-bag",
    bagBody: "Important papers, clothes, medicine, torch, whistle, phone and charger, food and water for three days.",
    fraud: "Flood aid never asks for a transfer or a one-time code.",
    sources: "Guidance: Indonesia's national disaster agency (BNPB) and the US CDC, checked 18 December 2026.",
    limits:
      "This is a reminder of actions, not an early-warning system. It does not predict water. Orders from officials always come first.",
    backLabel: "Back to the water level",
    callLabel: "Call 112",
    leaveFoot: "Official evacuation orders always come first. This page never overrides them.",
    lblUpstairs: "UPSTAIRS",
    lblBreaker: "BREAKER",
    lblValve: "MAIN VALVE",
    leaveLines: [
      "Take the go-bag, your medicine and your phone.",
      "Do not walk or drive through moving water.",
      "Follow officials and your local disaster agency.",
    ],
  },
  id: {
    headline: "Air di pintu? Kamu punya sepuluh menit.",
    sub: "Ketuk level airnya. Rumah yang menunjukkan apa yang diangkat, apa yang dimatikan, dan kapan pergi.",
    open1: "Air belum masuk",
    open1sub: "persiapan 10 menit",
    open2: "Air di pintu",
    open2sub: "setinggi mata kaki",
    open3: "Naik cepat, atau diperintah evakuasi",
    hint: "Ketuk level air. Lalu ketuk barang yang mau diangkat.",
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
    safeDry: "Matikan MCB sekarang, dari tempat kering. Setelah itu biarkan mati.",
    safeAnkleTitle: "Air sudah di lantai",
    safeAnkle: "Jangan sentuh stopkontak. Matikan MCB hanya kalau kamu masih kering.",
    safeWetTitle: "Jangan sentuh listrik",
    safeWet: "Air sudah menyentuh stopkontak. Jauhi saklar, stopkontak dan peralatan listrik. Keluar.",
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
    prepTitle: "Sepuluh menit sekarang, hemat seminggu sesudahnya",
    prepDone: "Rumah siap",
    prepDoneBody: "Tas siaga tinggi di dekat pintu, dokumen tersalin, elektronik naik. Kalau air datang, ketuk levelnya.",
    l1Title: "Mata kaki: angkat yang dirusak air",
    l1: "Dokumen, obat dan elektronik kecil naik. Cabut colokan dari stopkontak rendah.",
    l2Title: "Lutut: semua listrik naik",
    l2: "Matikan MCB hanya dari tempat kering. Barang berharga ke lantai atas. Siap pergi.",
    l3Title: "Pinggang: berhenti menyelamatkan barang",
    l3: "Barang sudah tidak bisa diselamatkan. Nyawa bisa. Pergi sekarang.",
    leaveNow: "Pergi sekarang",
    done: "Selesai",
    doneTitle: "Yang bisa kamu lakukan sudah dilakukan",
    doneBody: "Bawa tas siaga, obat dan HP. Jangan jalan atau berkendara menembus air mengalir.",
    bagTitle: "Isi tas siaga",
    bagBody: "Surat penting, pakaian, obat, senter, peluit, HP dan charger, makanan dan air untuk tiga hari.",
    fraud: "Bantuan banjir tidak pernah minta transfer atau kode OTP.",
    sources: "Panduan: BNPB dan CDC Amerika Serikat, dicek 18 Desember 2026.",
    limits:
      "Ini pengingat tindakan, bukan sistem peringatan dini. Tidak memprediksi air. Perintah petugas selalu menang.",
    backLabel: "Kembali ke level air",
    callLabel: "Telepon 112",
    leaveFoot: "Perintah evakuasi resmi selalu menang. Halaman ini tidak pernah menggantikannya.",
    lblUpstairs: "LANTAI ATAS",
    lblBreaker: "MCB",
    lblValve: "KERAN UTAMA",
    leaveLines: [
      "Bawa tas siaga, obat dan HP.",
      "Jangan jalan atau berkendara menembus air mengalir.",
      "Ikuti petugas dan BPBD setempat.",
    ],
  },
} as const;

function program(lang: Lang): string {
  const t = T[lang];
  return `
$mode = "open"
$level = 0
$doc = false
$meds = false
$elec = false
$bag = false
$p5 = false
$breakerOn = true

root = $mode == "leave" ? leave : shell

leave = LeaveScreen("${t.evac}", ["${t.leaveLines[0]}", "${t.leaveLines[1]}", "${t.leaveLines[2]}"], "${t.callLabel}", "tel:112", "${t.backLabel}", "${t.leaveFoot}", @Set($mode, "water"))

shell = Shell($mode == "water" || $mode == "done" ? "" : "${t.headline}", $mode == "open" ? "${t.sub}" : "", [scene, safety, panel, evacDock], $mode == "water" || $mode == "done", $mode == "water" ? ($level == 1 ? "${t.ankle} · 10 CM" : $level == 2 ? "${t.knee} · 40 CM" : "${t.waist} · 80 CM") : "")
scene = Scene([house, water, doc, meds, elec, bag])
house = House($level < 2, "${t.lblUpstairs}", "${t.lblBreaker}", $level >= 2 ? "" : "${t.lblValve}")
water = Water($level)

doc = Item("${t.doc}", "folder", 41.25, 57.7, 27, 50.3, 1, $doc, $level >= 1 && $level < 3, $level == 3)
meds = Item("${t.meds}", "bottle", 61.25, 72.3, 43, 50.3, 2, $meds, $level >= 1 && $level < 3, $level == 3)
elec = Item("${t.elec}", "tv", 72, 56.3, 59, 50.3, 3, $elec, $level >= 1 && $level < 3, $level == 3)
bag = Item("${t.bag}", "bag", 37.5, 72.3, 75, 50.3, 4, $bag, $level >= 1 && $level < 3, $level == 3)

safety = $mode == "prep" ? safeDry : $level == 0 ? safeDry : $level == 1 ? safeAnkle : safeWet
safeDry = Card("${t.safeDryTitle}", "${t.safeDry}", "warn", "SAFETY")
safeAnkle = Card("${t.safeAnkleTitle}", "${t.safeAnkle}", "warn", "SAFETY")
safeWet = Card("${t.safeWetTitle}", "${t.safeWet}", "danger", "SAFETY · ELECTRICITY")

panel = $mode == "prep" ? panelPrep : $mode == "done" ? panelDone : levels
levels = $level == 1 ? panel1 : $level == 2 ? panel2 : $level == 3 ? panel3 : panelOpen

panelOpen = Rows([hint, open1, open2, open3])
hint = Onboarding("${t.hint}", "${t.hintBtn}")
open1 = Btn("${t.open1} · ${t.open1sub}", "primary", Action([@Set($mode, "prep")]))
open2 = Btn("${t.open2} · ${t.open2sub}", "primary", Action([@Set($mode, "water"), @Set($level, 1)]))
open3 = Btn("${t.open3} · ${t.open3sub}", "escape", Action([@Set($mode, "leave")]))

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
dSources = Card("", "${t.sources} ${t.limits}", "neutral", "SOURCES")

ankle = LevelBtn("${t.ankle}", "10 cm", $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
knee = LevelBtn("${t.knee}", "40 cm", $level == 2, Action([@Set($mode, "water"), @Set($level, 2)]))
waist = LevelBtn("${t.waist}", "80 cm", $level == 3, Action([@Set($mode, "water"), @Set($level, 3)]))

evacDock = $mode == "water" ? Dock([dockLevels, evacRow]) : Dock([evacRow])
dockLevels = LevelRow([ankle, knee, waist])
evacRow = Btn("${t.evac}", "danger", Action([@Set($mode, "leave")]))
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
.shell{max-width:520px;margin:0 auto;padding:12px 14px 148px;display:flex;flex-direction:column;min-height:100vh}
.head{padding-right:62px}
.ctx{font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#9db2c8;padding:2px 0 9px}
.head.compact h1{font-size:20px;margin-bottom:2px;letter-spacing:-.2px}
.head h1{font-size:clamp(21px,6.4vw,27px);line-height:1.08;letter-spacing:-0.4px;margin:4px 0 6px}
.head .sub{margin:0 0 10px;color:var(--dim);font-size:13.5px;line-height:1.35}
.scene{width:100%;max-width:345px;height:259px;margin:0 auto;position:relative;background:#0b1220;border:1px solid var(--line);border-radius:18px;overflow:hidden}
.layer{position:absolute;inset:0;width:100%;height:100%}
.water{transition:transform 1800ms cubic-bezier(.33,0,.2,1)}
.rip{animation:rip 7s ease-in-out infinite}
@keyframes rip{0%,100%{transform:translateX(-11px)}50%{transform:translateX(11px)}}
.item{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;
  justify-content:flex-end;gap:1px;padding:2px 3px;border:0;background:transparent;color:#9fb4cd;
  cursor:pointer;transition:left .8s cubic-bezier(.33,0,.2,1),top .8s cubic-bezier(.33,0,.2,1),
  color .3s,opacity .3s;-webkit-tap-highlight-color:transparent}
.item .shape{width:40px;height:40px;fill:#3d4c5b;stroke:#1b2836;stroke-width:1;stroke-linejoin:round;
  transition:fill .3s,stroke .3s,filter .3s;filter:drop-shadow(0 2px 2.5px rgba(0,0,0,.55))}
.item.s-folder .shape{fill:#c9a35e;stroke:#7a5c2a}
.item.s-bottle .shape{fill:#e6dfd0;stroke:#9c9382}
.item.s-tv .shape{fill:#333a45;stroke:#1b2129}
.item.s-bag .shape{fill:#6f7c47;stroke:#3f4a26}
.item.danger .shape{filter:drop-shadow(0 0 10px rgba(247,197,90,.8)) drop-shadow(0 2px 2.5px rgba(0,0,0,.55))}
.item.up .shape{filter:drop-shadow(0 0 7px rgba(110,220,150,.5)) drop-shadow(0 2px 2.5px rgba(0,0,0,.55))}
.item .lbl{font-size:8px;font-weight:600;letter-spacing:0;line-height:1;text-align:center;white-space:nowrap;
  padding:1.5px 3px;border-radius:4px;background:rgba(8,13,20,.82)}
.item.up{color:#8ce8b6}
.item.up{gap:0}
.item.up .shape{fill:#123b2a}
.item.danger{color:#f7cf74}
.item.danger .shape{animation:pulse 1.8s ease-in-out infinite;animation-delay:var(--d,1s)}
.item.danger .shape{fill:#2a2413}
.item.locked{color:#e2564f;cursor:default;opacity:.95}
.item.locked .shape{fill:#2b1114}
.spot{position:absolute;transform:translate(-50%,-50%);width:26px;height:30px;border-radius:7px;background:rgba(125,146,173,.10);
  border:2px dashed #7d92ad;opacity:0;transition:opacity .4s .3s}
.spot.show{opacity:1;border-color:#7d92ad}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.55}}
.levels{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.lvl{display:flex;flex-direction:column;gap:1px;align-items:center;justify-content:center;
  min-height:54px;padding:7px 5px;border-radius:14px;border:1px solid #3a4f6b;background:#16212f;
  color:var(--ink);font-size:14px;font-weight:700;cursor:pointer}
.lvl small{font-weight:500;color:var(--dim);font-size:11px}
.lvl.on{border-color:#4d9be0;background:#12304d;box-shadow:inset 0 0 0 1px #4d9be0}
.btn{display:block;width:100%;min-height:58px;padding:13px 15px;border-radius:15px;border:1px solid transparent;
  font-size:16.5px;font-weight:700;cursor:pointer;text-align:center;text-decoration:none;line-height:1.22}
.btn.primary{background:#1f5fa8;color:#fff}
.btn.danger{background:var(--danger);color:#fff}
.btn.ghost{background:transparent;border-color:#3a4f6b;color:var(--ink)}
.btn.escape{background:transparent;border-color:#8f2b2b;color:#ff9a9a}
.rows{display:flex;flex-direction:column;gap:9px;margin-top:10px}
.hint{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 12px;border-radius:12px;background:#16222f;border-left:3px solid #4b7fae}
.hint p{margin:0;font-size:13px;line-height:1.35;color:#c8d6e8;flex:1}
.hintBtn{flex:0 0 auto;padding:7px 12px;font-size:12.5px;margin:0}
.card{animation:rise .2s ease-out both;margin-top:10px;padding:11px 14px 12px;border-radius:4px 14px 14px 4px;background:#18222e;border:0;border-left:3px solid #33424f;box-shadow:0 2px 12px rgba(0,0,0,.38)}
.eyebrow{font-size:10.5px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;color:#8aa0b8;margin-bottom:3px}
.rows .card{margin-top:0}
.card p{margin:4px 0 0;font-size:13.5px;line-height:1.38;color:#c8d6e8}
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
.dock{position:fixed;left:0;right:0;bottom:0;z-index:20;margin:0;padding:8px 14px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(8,11,17,.98) 55%,rgba(8,11,17,.86));border-top:1px solid #1b2a3d}
.dockInner{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:7px}
.dock .btn{min-height:46px;font-size:15px;border-radius:12px;padding:10px 14px}
.line{margin:2px 2px 0;font-size:13px;line-height:1.4}
.line.warn{color:#f2c14e}
.line.beat{color:#ffb3ad;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.4px;padding-top:18px}
.rows:has(.line.beat){flex:1 1 auto;justify-content:flex-end}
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
@media (max-width:380px){.head.compact h1{font-size:20px;margin-bottom:2px;letter-spacing:-.2px}
.head h1{font-size:26px}.leave h1{font-size:38px}}
`;

function App() {
  const [lang, setLang] = React.useState<Lang>("en");
  const stateRef = React.useRef<Record<string, unknown>>({});
  const [switching, setSwitching] = React.useState(false);

  React.useEffect(() => {
    const el = document.getElementById("app-css");
    if (el) el.textContent = CSS;
  }, []);

  const switchLang = () => {
    setSwitching(true);
    setLang((l) => (l === "en" ? "id" : "en"));
    setTimeout(() => setSwitching(false), 0);
  };

  return (
    <div>
      <button
        type="button"
        onClick={switchLang}
        aria-label={lang === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English"}
        style={{
          position: "fixed",
          top: 10,
          right: 10,
          zIndex: 30,
          padding: "8px 12px",
          borderRadius: 10,
          border: "1px solid #3a4f6b",
          background: "rgba(11,18,32,.92)",
          color: "#eaf2fb",
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: 0.4,
        }}
      >
        {lang === "en" ? "ID" : "EN"}
      </button>
      <Renderer
        key={lang + String(switching)}
        library={library}
        response={program(lang)}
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

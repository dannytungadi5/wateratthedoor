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
  }),
  component: ({ props }) => {
    const renderNode = useRenderNode();
    return (
      <div className="shell">
        <header className="head">
          <h1>{props.headline}</h1>
          {props.sub ? <p className="sub">{props.sub}</p> : null}
        </header>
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

const House = defineComponent({
  name: "House",
  description: "Cutaway drawing of the house: roof, safe shelf, upstairs windows, breaker and wall socket.",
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
            <stop offset="0%" stopColor="#16202f" />
            <stop offset="100%" stopColor="#101927" />
          </linearGradient>
        </defs>
        <rect x="18" y="30" width="364" height="254" fill="url(#wall)" stroke="#3d5473" strokeWidth="2.5" />
        <polyline points="6,34 200,4 394,34" fill="none" stroke="#3d5473" strokeWidth="3.5" strokeLinejoin="round" />
        <line x1="18" y1="88" x2="382" y2="88" stroke="#31465f" strokeWidth="2" />
        <rect x="30" y="52" width="340" height="30" rx="6" fill="none" stroke="#2b3e56" strokeWidth="1.6" strokeDasharray="6 5" />
        <line x1="18" y1="158" x2="382" y2="158" stroke="#31465f" strokeWidth="2" />
        <g stroke="#2b3e56" strokeWidth="2" fill="#0d1521">
          <rect x="56" y="100" width="54" height="40" rx="2" />
          <rect x="174" y="100" width="54" height="40" rx="2" />
          <rect x="292" y="100" width="54" height="40" rx="2" />
          <line x1="83" y1="100" x2="83" y2="140" />
          <line x1="201" y1="100" x2="201" y2="140" />
          <line x1="319" y1="100" x2="319" y2="140" />
        </g>
        <text x="200" y="152" textAnchor="middle" fontSize="9.5" fill="#4d688a" letterSpacing="1.4">
          {props.upstairs || "UPSTAIRS"}
        </text>
        <line x1="18" y1="284" x2="382" y2="284" stroke="#3d5473" strokeWidth="3" />
        <g opacity={lit ? 1 : 0.6}>
          <rect x="38" y="172" width="26" height="30" rx="3" fill="#1d2b3d" stroke={lit ? "#f2c14e" : "#e23b3b"} strokeWidth="2" />
          <line x1="44" y1="182" x2="58" y2="182" stroke={lit ? "#f2c14e" : "#e23b3b"} strokeWidth="2.5" />
          <text x="70" y="191" fontSize="9" fill={lit ? "#7d92ad" : "#e23b3b"} letterSpacing="1">
            {props.breaker || "BREAKER"}
          </text>
        </g>
        <g>
          <rect x="326" y="188" width="18" height="24" rx="2" fill="#1d2b3d" stroke="#3d5473" strokeWidth="2" />
          <circle cx="335" cy="196" r="2" fill="#8fa3bd" />
          <circle cx="335" cy="204" r="2" fill="#8fa3bd" />
        </g>
        <g stroke="#3d5473" strokeWidth="2" fill="none">
          <circle cx="212" cy="190" r="7" />
          <line x1="203" y1="190" x2="221" y2="190" />
          <line x1="212" y1="181" x2="212" y2="199" />
        </g>
        <text x="226" y="194" fontSize="9" fill="#7d92ad" letterSpacing="1">
          {props.valve || "MAIN VALVE"}
        </text>
      </svg>
    );
  },
});

const Water = defineComponent({
  name: "Water",
  description: "Flood water inside the drawing. Rises smoothly when the level changes.",
  props: z.object({ level: reactive(z.number()) }),
  component: ({ props }) => {
    const field = useStateField<number>("level", props.level);
    const level = Number(field.value ?? 0);
    const depth = level === 0 ? 0 : level === 1 ? 24 : level === 2 ? 72 : 122;
    return (
      <svg className="layer" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g
          className="water"
          style={{ transform: `translateY(${284 - depth}px)`, opacity: depth === 0 ? 0 : 1 }}
        >
          <rect x="18" y="0" width="364" height="300" fill="#1b6cae" opacity="0.62" />
          <rect x="18" y="0" width="364" height="3" fill="#a5d8ff" opacity="0.9" />
        </g>
      </svg>
    );
  },
});

const Item = defineComponent({
  name: "Item",
  description: "One object standing in the house. Tap it to lift it to the top shelf.",
  props: z.object({
    label: z.string(),
    glyph: z.string(),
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
    const style: React.CSSProperties = {
      left: `${up ? props.sx : props.x}%`,
      top: `${up ? props.sy : props.y}%`,
      ["--d" as string]: `${0.9 + props.order * 0.3}s`,
    };
    return (
      <button
        type="button"
        className={`item${up ? " up" : ""}${danger ? " danger" : ""}${locked ? " locked" : ""}`}
        style={style}
        aria-pressed={up}
        onClick={() => {
          if (locked) return;
          field.setValue(true);
          triggerAction(props.label);
        }}
      >
        <span className="glyph">{props.glyph}</span>
        <span className="lbl">{props.label}</span>
      </button>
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
        onClick={() => triggerAction(props.label, undefined, props.act)}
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
      <div className="cardTop">
        {props.glyph ? <span className="cardGlyph">{props.glyph}</span> : null}
        {props.title ? <strong>{props.title}</strong> : null}
      </div>
      <p>{props.body}</p>
    </div>
  ),
});

const Line = defineComponent({
  name: "Line",
  description: "A single line of text, no card.",
  props: z.object({ text: z.string(), tone: z.enum(["neutral", "warn"]).optional() }),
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
    return <div className="dock">{renderNode(props.children)}</div>;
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
    safeAnkle: "Do not touch wall sockets. Switch the breaker off only if you can reach it with dry hands and dry feet.",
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
    l1: "Documents, medicine and small electronics go up. Pull the plugs from low sockets. Go-bag by the door.",
    l2Title: "Knee deep: everything electrical goes up",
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
    safeAnkle: "Jangan sentuh stopkontak. Matikan MCB hanya kalau tangan dan kaki kamu masih kering.",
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
    l1: "Dokumen, obat dan elektronik kecil naik. Cabut colokan dari stopkontak rendah. Tas siaga dekat pintu.",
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

shell = Shell("${t.headline}", "${t.sub}", [scene, safety, panel, evacDock])
scene = Scene([house, water, doc, meds, elec, bag])
house = House($level < 2, "${t.lblUpstairs}", "${t.lblBreaker}", "${t.lblValve}")
water = Water($level)

doc = Item("${t.doc}", "▤", 16, 88, 16, 26, 1, $doc, $level >= 1 && $level < 3, $level == 3)
meds = Item("${t.meds}", "✚", 39, 88, 39, 26, 2, $meds, $level >= 1 && $level < 3, $level == 3)
elec = Item("${t.elec}", "▭", 61, 88, 61, 26, 3, $elec, $level >= 1 && $level < 3, $level == 3)
bag = Item("${t.bag}", "◪", 84, 88, 84, 26, 4, $bag, $level >= 1 && $level < 3, $level == 3)

safety = $mode == "prep" ? safeDry : $level == 0 ? safeDry : $level == 1 ? safeAnkle : safeWet
safeDry = Card("${t.safeDryTitle}", "${t.safeDry}", "warn", "⚡")
safeAnkle = Card("${t.safeAnkleTitle}", "${t.safeAnkle}", "warn", "⚡")
safeWet = Card("${t.safeWetTitle}", "${t.safeWet}", "danger", "⚡")

panel = $mode == "prep" ? panelPrep : $mode == "done" ? panelDone : levels
levels = $level == 1 ? panel1 : $level == 2 ? panel2 : $level == 3 ? panel3 : panelOpen

panelOpen = Rows([open1, open2, open3])
open1 = Btn("${t.open1} · ${t.open1sub}", "primary", Action([@Set($mode, "prep")]))
open2 = Btn("${t.open2} · ${t.open2sub}", "primary", Action([@Set($mode, "water"), @Set($level, 1)]))
open3 = Btn("${t.open3} · ${t.open3sub}", "escape", Action([@Set($mode, "leave")]))

panelPrep = Rows([prepHead, s1, s2, s3, s4, s5, ready, prepFoot])
prepHead = Card("${t.prepTitle}", "${t.open1sub}", "neutral", "⏱")
s1 = Step("${t.p1}", "${t.p1n}", $doc)
s2 = Step("${t.p2}", "${t.p2n}", $bag)
s3 = Step("${t.p3}", "${t.p3n}", $elec)
s4 = Step("${t.p4}", "${t.p4n}", $meds)
s5 = Step("${t.p5}", "${t.p5n}", $p5)
prepFoot = Btn("${t.open2} · ${t.open2sub}", "primary", Action([@Set($mode, "water"), @Set($level, 1)]))
ready = $doc && $meds && $elec && $bag && $p5 ? readyCard : null
readyCard = Card("${t.prepDone}", "${t.prepDoneBody}", "safe", "✓")

panel1 = Rows([c1, p1row, toDone])
c1 = Card("${t.l1Title}", "${t.l1}", "neutral", "1")
p1row = LevelRow([ankle, knee, waist])
toDone = Btn("${t.done}", "ghost", Action([@Set($mode, "done")]))

panel2 = Rows([c2, p2row, toDone2])
c2 = Card("${t.l2Title}", "${t.l2}", "neutral", "2")
p2row = LevelRow([ankle, knee, waist])
toDone2 = Btn("${t.done}", "ghost", Action([@Set($mode, "done")]))

panel3 = Rows([c3, p3row])
c3 = Card("${t.l3Title}", "${t.l3}", "danger", "3")
p3row = LevelRow([ankle, knee, waist])

panelDone = Rows([d1, dBag, dFraud, dSources])
d1 = Card("${t.doneTitle}", "${t.doneBody}", "safe", "✓")
dBag = Card("${t.bagTitle}", "${t.bagBody}", "neutral", "◪")
dFraud = Line("${t.fraud}", "warn")
dSources = Card("", "${t.sources} ${t.limits}", "neutral", "i")

ankle = LevelBtn("${t.ankle}", "10 cm", $level == 1, Action([@Set($mode, "water"), @Set($level, 1)]))
knee = LevelBtn("${t.knee}", "40 cm", $level == 2, Action([@Set($mode, "water"), @Set($level, 2)]))
waist = LevelBtn("${t.waist}", "80 cm", $level == 3, Action([@Set($level, 3), @Set($mode, "leave")]))

evacDock = Dock([evacRow])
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
.shell{max-width:520px;margin:0 auto;padding:14px 14px 84px}
.head h1{font-size:clamp(21px,6.4vw,27px);line-height:1.08;letter-spacing:-0.4px;margin:4px 0 6px}
.head .sub{margin:0 0 10px;color:var(--dim);font-size:13.5px;line-height:1.35}
.scene{position:relative;aspect-ratio:4/3;background:#0b1220;border:1px solid var(--line);border-radius:18px;overflow:hidden}
.layer{position:absolute;inset:0;width:100%;height:100%}
.water{transition:transform 1800ms cubic-bezier(.33,0,.2,1)}
.item{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:2px;width:22%;padding:6px 3px;border-radius:11px;border:1px solid #33475f;
  background:#16212f;color:var(--ink);font-size:10.5px;font-weight:600;line-height:1.1;text-align:center;
  transition:left .8s cubic-bezier(.33,0,.2,1),top .8s cubic-bezier(.33,0,.2,1),
  background .3s,border-color .3s,opacity .3s;cursor:pointer}
.item .glyph{font-size:15px;opacity:.9}
.item.up{background:#123b2a;border-color:#3f9c6d;color:#c8f0da}
.item.danger{border-color:var(--warn);background:#2a2413;animation:pulse 1.5s ease-in-out infinite;animation-delay:var(--d,1s)}
.item.locked{opacity:.45;cursor:default}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(242,193,78,0)}50%{box-shadow:0 0 0 5px rgba(242,193,78,.28)}}
.levels{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.lvl{display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;
  min-height:60px;padding:9px 6px;border-radius:14px;border:1px solid #3a4f6b;background:#16212f;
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
.card{margin-top:10px;padding:11px 13px;border-radius:14px;background:var(--panel);border:1px solid var(--line)}
.rows .card{margin-top:0}
.card p{margin:4px 0 0;font-size:13.5px;line-height:1.38;color:#c8d6e8}
.card strong{font-size:14.5px}
.cardTop{display:flex;align-items:center;gap:8px}
.cardGlyph{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:7px;
  background:#1d2b3d;font-size:12px;color:var(--dim)}
.card.warn{border-color:#6b5620;background:#221c0f}
.card.warn strong,.card.warn .cardGlyph{color:var(--warn)}
.card.danger{border-color:#7a2626;background:#2a1111}
.card.danger strong,.card.danger .cardGlyph{color:#ff9a9a}
.card.safe{border-color:#1f5c40;background:#0f2419}
.card.safe strong,.card.safe .cardGlyph{color:#7ee0a8}
.step{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;padding:12px;border-radius:14px;
  border:1px solid var(--line);background:var(--panel2);color:var(--ink);cursor:pointer}
.step .tick{flex:0 0 24px;width:24px;height:24px;border-radius:8px;border:1.5px solid #3a4f6b;display:flex;
  align-items:center;justify-content:center;font-size:14px;color:#0a0f16;background:transparent}
.step.on .tick{background:var(--safe);border-color:var(--safe);color:#04160d}
.stepText{display:flex;flex-direction:column;gap:3px}
.stepText strong{font-size:15px;line-height:1.25}
.stepText small{color:var(--dim);font-size:12.5px;line-height:1.35}
.dock{position:sticky;bottom:0;margin-top:10px;padding:6px 0 8px;background:linear-gradient(to top,var(--bg) 70%,rgba(8,11,17,0))}
.dock .btn{min-height:50px;font-size:15.5px;border-radius:13px}
.line{margin:2px 2px 0;font-size:13px;line-height:1.4}
.line.warn{color:#f2c14e}
.leave{min-height:100dvh;background:#8f1616;padding:26px 20px;display:flex;flex-direction:column;gap:16px;
  max-width:520px;margin:0 auto}
.leaveMark{width:46px;height:46px;border-radius:12px;background:#fff;color:#8f1616;display:flex;align-items:center;
  justify-content:center;font-size:30px;font-weight:900}
.leave h1{margin:0;font-size:46px;line-height:0.95;letter-spacing:-1px;text-transform:uppercase;color:#fff}
.leave .foot{margin-top:auto;font-size:13px;line-height:1.4;color:rgba(255,255,255,.85)}
.leave ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;font-size:18px;line-height:1.3}
.leave .btn{margin-top:4px}
.leave .call{background:#fff;color:#8f1616;font-size:20px}
.leave .ghost{border-color:rgba(255,255,255,.55);color:#fff}
@media (max-width:380px){.head h1{font-size:26px}.leave h1{font-size:38px}}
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

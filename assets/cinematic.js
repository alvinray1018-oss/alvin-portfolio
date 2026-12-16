/*
 * Cinematic hero.
 *
 * The hero is a tall section with a sticky stage. Scroll progress through the
 * section (0 to 1) drives five scenes by setting CSS custom properties on the
 * stage; the CSS does the drawing. All text and buttons are real HTML.
 *
 * Image sequence: when assets/cinematic/manifest.json lists frames, they are
 * drawn on a <canvas> in place of the layered portrait, with the frame picked
 * from scroll progress. Without frames (the current state) nothing is loaded
 * and the layered portrait is used. See assets/cinematic/README.txt.
 */
import { reduceMotion } from "./demos/shared.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a));
/* Visible between a and b, fading in and out over `fade`. */
const window01 = (p, a, b, fade = 0.05) => Math.min(ramp(p, a, a + fade), 1 - ramp(p, b - fade, b));

/* Scene timeline, in scroll progress. Kept short so recruiters reach the work fast. */
const SCENES = { copyOut: [0.16, 0.26], cap2: [0.2, 0.42], cap3: [0.4, 0.63], cap4: [0.61, 0.84], cap5: [0.84, 1.01] };

export function setupCinematic() {
  const section = document.getElementById("top");
  const stage = section?.querySelector(".cine-stage");
  if (!stage) return;
  const copy = stage.querySelector(".cine-copy");
  const cards = stage.querySelector(".cine-cards");
  const path = document.getElementById("cine-path");
  const packet = document.getElementById("cine-packet");
  const bar = document.getElementById("cine-bar");
  const pathLength = path?.getTotalLength?.() ?? 0;

  const wide = window.matchMedia("(min-width: 64rem) and (min-height: 36rem)");
  let scrollMode = false;
  let frame = 0;
  let lastP = -1;
  const sequence = createSequence(stage);

  function setMode() {
    scrollMode = wide.matches && !reduceMotion.matches;
    section.classList.toggle("is-scroll", scrollMode);
    lastP = -1;
    if (!scrollMode) apply(0);
    requestUpdate();
  }

  function progress() {
    const total = section.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    return clamp(-section.getBoundingClientRect().top / total);
  }

  function apply(p) {
    const s = stage.style;
    const copyOut = ramp(p, ...SCENES.copyOut);
    s.setProperty("--p", p.toFixed(4));
    s.setProperty("--s2", ramp(p, 0.18, 0.42).toFixed(4));
    s.setProperty("--s3", ramp(p, 0.42, 0.6).toFixed(4));
    s.setProperty("--s4", ramp(p, 0.62, 0.8).toFixed(4));
    s.setProperty("--s5", ramp(p, 0.84, 1).toFixed(4));
    s.setProperty("--copy", (1 - copyOut).toFixed(4));
    for (const key of ["cap2", "cap3", "cap4", "cap5"]) s.setProperty(`--${key}`, window01(p, ...SCENES[key]).toFixed(4));
    // Hide faded content from keyboard and screen readers so focus never lands on something invisible.
    const copyHidden = copyOut > 0.7;
    if (copy.inert !== copyHidden) copy.inert = copyHidden;
    if (cards.inert !== copyHidden) cards.inert = copyHidden;
    if (packet && pathLength) {
      const point = path.getPointAtLength(ramp(p, 0.62, 0.8) * pathLength);
      packet.setAttribute("cx", point.x.toFixed(1));
      packet.setAttribute("cy", point.y.toFixed(1));
    }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    sequence.draw(p);
  }

  function update() {
    frame = 0;
    const p = scrollMode ? progress() : 0;
    if (Math.abs(p - lastP) < 0.0005) return;
    lastP = p;
    apply(p);
  }
  function requestUpdate() { if (!frame) frame = requestAnimationFrame(update); }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => { sequence.resize(); lastP = -1; requestUpdate(); });
  wide.addEventListener("change", setMode);
  reduceMotion.addEventListener("change", setMode);
  setMode();
  sequence.init(() => scrollMode).then(() => { lastP = -1; requestUpdate(); });
}

/* ---------- Scroll-driven image sequence (dormant until frames exist) ---------- */
function createSequence(stage) {
  const canvas = document.getElementById("cine-canvas");
  const ctx = canvas?.getContext("2d");
  let images = [];
  let failed = new Set();
  let config = null;
  let active = false;
  let wanted = 0;
  let drawn = -1;

  function frameUrl(set, i) {
    const n = String(set.start + i).padStart(set.pad ?? 3, "0");
    return `./assets/cinematic/${set.dir}/${set.prefix ?? "frame_"}${n}.${set.ext ?? "webp"}`;
  }

  function load(set, i) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { images[i] = img; resolve(true); };
      img.onerror = () => { failed.add(i); resolve(false); }; // A missing frame is skipped, never fatal.
      img.src = frameUrl(set, i);
    });
  }

  /* Nearest frame that has loaded, searching outward from the one we want. */
  function nearest(i) {
    for (let d = 0; d < images.length || d < (config?.count ?? 0); d += 1) {
      if (images[i - d]) return i - d;
      if (images[i + d]) return i + d;
    }
    return -1;
  }

  function resize() {
    if (!active) return;
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr ?? 1.5);
    const box = stage.getBoundingClientRect();
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    drawn = -1;
    paint();
  }

  function paint() {
    const i = nearest(wanted);
    if (i < 0 || i === drawn) return;
    const img = images[i];
    const { width: cw, height: ch } = canvas;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // cover
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const fx = config.focusX ?? 0.6;
    const fy = config.focusY ?? 0.35;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - w) * fx, (ch - h) * fy, w, h);
    drawn = i;
  }

  async function init(isScrollMode) {
    if (!canvas || !ctx) return;
    const saveData = navigator.connection?.saveData;
    if (reduceMotion.matches || saveData) return;
    try {
      const response = await fetch("./assets/cinematic/manifest.json", { cache: "no-cache" });
      if (!response.ok) return;
      config = await response.json();
    } catch { return; }
    const small = window.matchMedia("(max-width: 63.99rem)").matches;
    const set = small ? config.mobile : config.desktop;
    if (!set || !set.count || (!isScrollMode() && !small)) return;
    config.count = set.count;
    images = new Array(set.count);
    failed = new Set();
    // First frame first; the layered portrait stays until it arrives.
    if (!(await load(set, 0))) return;
    active = true;
    canvas.hidden = false;
    stage.classList.add("has-sequence");
    resize();
    // Then the rest, a few at a time, nearest to the current position first.
    const queue = [...Array(set.count).keys()].slice(1);
    const next = () => {
      if (!queue.length) return Promise.resolve();
      queue.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted));
      const i = queue.shift();
      return load(set, i).then(() => { if (Math.abs(i - wanted) < 3) paint(); return next(); });
    };
    await Promise.all(Array.from({ length: 4 }, next));
    paint();
  }

  function draw(p) {
    if (!active) return;
    const [a, b] = config.range ?? [0, 0.45];
    wanted = Math.round(clamp((p - a) / (b - a)) * (config.count - 1));
    paint();
  }

  return { init, draw, resize };
}

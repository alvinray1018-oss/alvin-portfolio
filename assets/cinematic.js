/*
 * Cinematic hero, driven by scroll.
 *
 * The hero is a tall section with a sticky stage. Scroll progress through the
 * section (0 to 1) picks a frame of Alvin's approved portrait video, drawn on a
 * <canvas>, and sets CSS custom properties that the stylesheet uses to stage the
 * text, cards and workflow line. Scrolling back reverses everything; when the
 * scroll stops, the frame stops. The video never plays on its own.
 *
 * Frames come from assets/cinematic/manifest.json. The poster (frame 1) is in
 * the HTML, so the hero is complete before any frame loads. Phones get a
 * lighter, square-cropped set. Reduced motion, Save-Data and low-memory
 * devices keep the still poster and load no frames.
 */
import { reduceMotion } from "./demos/shared.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a));
const band = (p, a, b, fade = 0.06) => Math.min(ramp(p, a, a + fade), 1 - ramp(p, b - fade, b));

/* Scroll progress -> position in the video. The head turn sits between 25% and 50% of the scroll. */
function videoTime(p, keys) {
  for (let i = 1; i < keys.length; i += 1) {
    const [p0, v0] = keys[i - 1];
    const [p1, v1] = keys[i];
    if (p <= p1) return v0 + (v1 - v0) * ramp(p, p0, p1);
  }
  return keys[keys.length - 1][1];
}

function lowPowerDevice() {
  const memory = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;
  return navigator.connection?.saveData === true || (memory && memory <= 2) || (cores && cores <= 2);
}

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

  const desktop = window.matchMedia("(min-width: 64rem) and (min-height: 36rem)");
  const tallPhone = window.matchMedia("(max-width: 63.99rem) and (min-height: 44rem)");
  const lowPower = lowPowerDevice();
  let scrollMode = false;
  let raf = 0;
  let lastP = -1;
  const sequence = createSequence(stage);

  function setMode() {
    scrollMode = !reduceMotion.matches && !lowPower && (desktop.matches || tallPhone.matches);
    section.classList.toggle("is-scroll", scrollMode);
    section.classList.toggle("is-still", !scrollMode);
    if (scrollMode) sequence.start(desktop.matches ? "desktop" : "mobile").then(() => { lastP = -1; requestUpdate(); });
    lastP = -1;
    apply(scrollMode ? progress() : 1);
  }

  function progress() {
    const total = section.offsetHeight - window.innerHeight;
    return total > 0 ? clamp(-section.getBoundingClientRect().top / total) : 0;
  }

  function apply(p) {
    const s = stage.style;
    const still = !scrollMode;
    const fadeOut = ramp(p, 0.76, 0.86);
    s.setProperty("--name", still ? 0 : (1 - ramp(p, 0.24, 0.38)).toFixed(4));
    s.setProperty("--title", still ? 1 : ramp(p, 0.3, 0.46).toFixed(4));
    s.setProperty("--copy", still ? 1 : (1 - fadeOut).toFixed(4));
    s.setProperty("--cards", still ? 1 : Math.min(ramp(p, 0.5, 0.6), 1 - fadeOut).toFixed(4));
    s.setProperty("--flow", still ? 0 : band(p, 0.5, 0.86).toFixed(4));
    s.setProperty("--draw", ramp(p, 0.52, 0.74).toFixed(4));
    s.setProperty("--handoff", still ? 0 : band(p, 0.8, 1.01).toFixed(4));
    s.setProperty("--dim", still ? 0 : ramp(p, 0.84, 1).toFixed(4));
    // Content that has faded out leaves the tab order, so focus never lands on something invisible.
    const copyHidden = !still && fadeOut > 0.7;
    const cardsHidden = !still && (p < 0.5 || fadeOut > 0.7);
    if (copy.inert !== copyHidden) copy.inert = copyHidden;
    if (cards.inert !== cardsHidden) cards.inert = cardsHidden;
    if (packet && pathLength) {
      const point = path.getPointAtLength(ramp(p, 0.52, 0.74) * pathLength);
      packet.setAttribute("cx", point.x.toFixed(1));
      packet.setAttribute("cy", point.y.toFixed(1));
    }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (scrollMode) sequence.show(p);
  }

  function update() {
    raf = 0;
    if (!scrollMode) return;
    const p = progress();
    if (Math.abs(p - lastP) < 0.0003) return;
    lastP = p;
    apply(p);
  }
  function requestUpdate() { if (!raf) raf = requestAnimationFrame(update); }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => { sequence.resize(); lastP = -1; requestUpdate(); });
  window.addEventListener("orientationchange", () => { sequence.resize(); lastP = -1; requestUpdate(); });
  desktop.addEventListener("change", setMode);
  tallPhone.addEventListener("change", setMode);
  reduceMotion.addEventListener("change", setMode);
  setMode();
}

/* ---------- Image sequence on canvas ---------- */
function createSequence(stage) {
  const canvas = document.getElementById("cine-canvas");
  const box = stage.querySelector(".cine-media");
  const status = document.getElementById("cine-loading");
  const ctx = canvas?.getContext("2d", { alpha: false });
  let manifest = null;
  let set = null;
  let setName = "";
  let images = [];
  let loaded = 0;
  let wanted = 0;
  let drawn = -1;
  let ready = false;
  let generation = 0;

  const frameUrl = (i) => `./assets/cinematic/${set.dir}/${set.prefix}${String(set.start + i).padStart(set.pad, "0")}.${set.ext}`;

  async function load(i, gen) {
    const img = new Image();
    img.decoding = "async";
    img.src = frameUrl(i);
    try { await img.decode(); } catch { return; } // A missing or broken frame is skipped; its neighbours stand in.
    if (gen !== generation) return;
    images[i] = img;
    loaded += 1;
    if (status) status.textContent = loaded < set.count ? `${loaded}/${set.count}` : "";
    if (Math.abs(i - wanted) <= 2) paint();
  }

  /* The closest frame that has loaded, so the canvas is never blank. */
  function nearest(i) {
    for (let d = 0; d < set.count; d += 1) {
      if (images[i - d]) return i - d;
      if (images[i + d]) return i + d;
    }
    return -1;
  }

  function resize() {
    if (!ready) return;
    const dpr = Math.min(window.devicePixelRatio || 1, manifest.maxDpr ?? 1.5);
    const rect = box.getBoundingClientRect();
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    drawn = -1;
    paint();
  }

  function paint() {
    if (!ready) return;
    const i = nearest(wanted);
    if (i < 0 || i === drawn) return;
    const img = images[i];
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // cover, like the poster
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - w) * (set.focusX ?? 0.5), (ch - h) * (set.focusY ?? 0.3), w, h);
    drawn = i;
  }

  async function start(name) {
    if (!canvas || !ctx || name === setName) return;
    setName = name;
    generation += 1;
    const gen = generation;
    ready = false;
    canvas.hidden = true;
    try {
      if (!manifest) {
        const response = await fetch("./assets/cinematic/manifest.json");
        if (!response.ok) return;
        manifest = await response.json();
      }
    } catch { return; }
    set = manifest[name];
    if (!set?.count || gen !== generation) return;
    images = new Array(set.count);
    loaded = 0;
    drawn = -1;
    await load(0, gen); // frame 1 matches the poster, so the swap is invisible
    if (!images[0] || gen !== generation) return;
    ready = true;
    resize();
    canvas.hidden = false;
    // Coarse pass first (every 8th frame) so fast scrolling always has something close, then fill in,
    // each time nearest to where the visitor is.
    const coarse = [...Array(set.count).keys()].filter((i) => i && i % 8 === 0);
    const fine = [...Array(set.count).keys()].filter((i) => i && i % 8 !== 0);
    for (const pass of [coarse, fine]) {
      const queue = [...pass];
      const worker = async () => {
        while (queue.length && gen === generation) {
          queue.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted));
          await load(queue.shift(), gen);
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    }
    paint();
  }

  function show(p) {
    if (!manifest || !set) return;
    wanted = Math.round(videoTime(p, manifest.keys) * (set.count - 1));
    paint();
  }

  return { start, show, resize };
}

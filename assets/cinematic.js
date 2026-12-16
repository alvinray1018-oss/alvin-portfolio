/*
 * Cinematic hero.
 *
 * The portrait clip (3 s, Alvin turning from a three-quarter view to the
 * camera) plays once at its natural speed and rests on its last frame, a
 * relaxed smile with both eyes open. It never loops, never reverses and is
 * never scrubbed by scroll.
 *
 * Scrolling through the hero only sets --p (0 at the top, 1 when the hero has
 * scrolled away). The stylesheet uses it to drift the ambient light and the
 * type, and the workflow line draws itself with it.
 *
 * Reduced motion, Save-Data, or a visitor who arrives further down the page
 * (a deep link) get the last frame as a still image and the clip is not loaded.
 */
import { reduceMotion } from "./demos/shared.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const END_FRAME = "./assets/cinematic/poster-end.webp";

export function setupCinematic() {
  const section = document.getElementById("top");
  const stage = section?.querySelector(".cine-stage");
  if (!stage) return;
  setupPortrait(section);
  setupScroll(section, stage);
}

function setupPortrait(section) {
  const video = document.getElementById("cine-video");
  const poster = document.getElementById("cine-poster");
  if (!video || !poster) return;
  let settled = false;

  const showStill = () => {
    settled = true;
    if (!video.paused) video.pause();
    if (!poster.src.endsWith("poster-end.webp")) poster.src = END_FRAME;
    section.classList.remove("is-playing");
    section.classList.add("is-rested");
  };

  const saveData = navigator.connection?.saveData === true;
  const deepLink = location.hash.length > 1 && location.hash !== "#top";
  const awayFromHero = deepLink || section.getBoundingClientRect().bottom < window.innerHeight * 0.4;
  if (reduceMotion.matches || saveData || awayFromHero || typeof video.play !== "function") {
    showStill();
    return;
  }

  // The clip only shows once it is really playing, so the start poster never blinks out.
  video.addEventListener("playing", () => section.classList.add("is-playing"), { once: true });
  video.addEventListener("ended", () => {
    settled = true;
    poster.src = END_FRAME; // the frame the video rests on, kept underneath as the fallback
    section.classList.add("is-rested");
  }, { once: true });
  video.addEventListener("error", showStill, { once: true });
  reduceMotion.addEventListener("change", () => { if (reduceMotion.matches && !settled) showStill(); });

  const start = () => {
    if (settled) return;
    const attempt = video.play();
    if (attempt?.catch) attempt.catch(showStill); // autoplay refused: the friendly still instead
  };
  // A short beat after the page settles, so the visitor sees the composition before the turn.
  video.addEventListener("canplay", () => setTimeout(start, 450), { once: true });
  video.preload = "auto";
  video.load();
  // Very slow connection: rather than start the turn late, rest on the still.
  setTimeout(() => { if (!section.classList.contains("is-playing") && !settled) showStill(); }, 6000);
}

function setupScroll(section, stage) {
  const path = document.getElementById("cine-path");
  const packet = document.getElementById("cine-packet");
  const pathLength = path?.getTotalLength?.() ?? 0;
  let raf = 0;
  let lastP = -1;

  function apply() {
    raf = 0;
    const height = section.offsetHeight || 1;
    const still = reduceMotion.matches;
    const p = still ? 0 : clamp(-section.getBoundingClientRect().top / height);
    if (Math.abs(p - lastP) < 0.001) return;
    lastP = p;
    // The line starts a third drawn so it reads as a line at the top, and completes early in the scroll.
    const draw = still ? 1 : clamp(0.32 + p * 2.2);
    stage.style.setProperty("--p", p.toFixed(4));
    stage.style.setProperty("--draw", draw.toFixed(4));
    if (packet && pathLength) {
      const point = path.getPointAtLength(draw * pathLength);
      packet.setAttribute("cx", point.x.toFixed(1));
      packet.setAttribute("cy", point.y.toFixed(1));
    }
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(apply); };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { lastP = -1; request(); });
  reduceMotion.addEventListener("change", () => { lastP = -1; request(); });
  apply();
}

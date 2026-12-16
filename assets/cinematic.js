/*
 * Cinematic hero.
 *
 * The hero is one screen tall and is not pinned. The portrait is a still: Alvin's
 * real photo with the background removed (assets/cinematic/portrait-cutout.webp).
 * Scrolling past the hero sets --p (0 at the top, 1 once the hero has scrolled
 * away); the stylesheet uses it to drift the background light and move the
 * portrait and text apart a little. The face itself never animates.
 * With reduced motion, --p stays 0.
 */
import { reduceMotion } from "./demos/shared.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function setupCinematic() {
  const section = document.getElementById("top");
  const stage = section?.querySelector(".cine-stage");
  if (!stage) return;
  let raf = 0;
  let lastP = -1;

  function apply() {
    raf = 0;
    const p = reduceMotion.matches ? 0 : clamp(-section.getBoundingClientRect().top / (section.offsetHeight || 1));
    if (Math.abs(p - lastP) < 0.002) return;
    lastP = p;
    stage.style.setProperty("--p", p.toFixed(3));
  }
  const request = () => { if (!raf) raf = requestAnimationFrame(apply); };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => { lastP = -1; request(); });
  reduceMotion.addEventListener("change", () => { lastP = -1; request(); });
  apply();
}

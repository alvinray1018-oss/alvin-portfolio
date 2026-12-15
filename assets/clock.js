// Shows the current time in the Philippines in the About section.
const el = document.getElementById("ph-time");
if (el) {
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
  const tick = () => { el.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 30000);
  el.parentElement.setAttribute("aria-label", "Current time in the Philippines");
}

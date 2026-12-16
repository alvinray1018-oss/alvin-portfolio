import { byId, reduceMotion } from "./demos/shared.js";
import { setupHero } from "./demos/hero.js?v=cine-6";
import { setupCinematic } from "./cinematic.js?v=cine-6";
import { setupBeforeAfter } from "./demos/beforeafter.js?v=cine-6";
import { setupCrm } from "./demos/crm.js?v=cine-6";
import { setupLeads } from "./demos/leads.js?v=cine-6";
import { setupReporting, SAMPLE_MONTHS } from "./demos/reporting.js?v=cine-6";
import { setupEmail } from "./demos/email.js?v=cine-6";
import { setupIntake } from "./demos/intake.js?v=cine-6";
import { setupScheduler } from "./demos/scheduler.js?v=cine-6";
import { setupFollowUps } from "./demos/followups.js?v=cine-6";
import { setupLab } from "./demos/lab.js?v=cine-6";

const canWatch = "IntersectionObserver" in window;

/* Run each setup on its own, so one failure can't break the rest of the page. */
function safely(name, setup) {
  try { return setup(); } catch (error) { console.error(`${name} failed to start`, error); return null; }
}

/* ---------- Header: background on scroll, mobile menu, active section ---------- */
function setupHeader() {
  const header = byId("topbar");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const button = byId("menu-toggle");
  const nav = byId("site-nav");
  button.hidden = false;
  header.classList.add("has-menu");
  const label = button.querySelector(".menu-label");
  const close = () => {
    header.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
    label.textContent = "Menu";
  };
  button.addEventListener("click", () => {
    const open = !header.classList.contains("menu-open");
    header.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close" : "Menu";
    if (open) nav.querySelector("a").focus();
  });
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) close(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) { close(); button.focus(); }
  });
  window.matchMedia("(min-width: 56rem)").addEventListener("change", close);
}

function setupActiveNav() {
  const links = new Map([...document.querySelectorAll("#site-nav a")].map((link) => [link.hash.slice(1), link]));
  const indicator = document.querySelector(".nav-indicator");
  const nav = byId("site-nav");
  const sectionFor = { console: "top", transform: "top", "case-studies": "automation", tools: "experience", process: "experience", faq: "contact" };
  let currentLink = null;

  function moveIndicator() {
    if (!currentLink || !indicator) { if (indicator) indicator.style.opacity = "0"; return; }
    const navBox = nav.getBoundingClientRect();
    const box = currentLink.getBoundingClientRect();
    indicator.style.width = `${box.width}px`;
    indicator.style.transform = `translateX(${box.left - navBox.left}px)`;
    indicator.style.opacity = "1";
  }

  function setCurrent(id) {
    const key = links.has(id) ? id : sectionFor[id];
    currentLink = links.get(key) ?? null;
    for (const [name, link] of links) {
      if (name === key) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    moveIndicator();
  }

  if (canWatch) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
    }, { rootMargin: "-40% 0px -55% 0px" });
    for (const section of document.querySelectorAll("main > section[id]")) observer.observe(section);
  }
  window.addEventListener("resize", moveIndicator);
  setCurrent("top");
}

/* ---------- Reveal: one quiet entrance per block, once ---------- */
function setupReveal() {
  if (!canWatch || reduceMotion.matches) return;
  const targets = document.querySelectorAll(".section-head, .ba-grid, .svc, .project, .lab-shell, .case-study, .about, .timeline > li, .tool-group, .steps > li, .faq-list, .contact > *");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("shown");
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px 15% 0px", threshold: 0 }); // start just before the element enters, so nothing is blank mid-scroll
  for (const target of targets) {
    if (target.getBoundingClientRect().top < window.innerHeight) continue;
    const siblings = [...target.parentElement.children].filter((el) => el.matches(".svc, .project, .tool-group, .steps > li, .timeline > li"));
    const index = siblings.indexOf(target);
    if (index > 0) target.style.transitionDelay = `${Math.min(index, 3) * 70}ms`;
    target.classList.add("reveal");
    observer.observe(target);
  }
}

/* Pause decorative loops while they are off screen. */
function setupOffscreenPause() {
  if (!canWatch) return;
  for (const el of document.querySelectorAll(".svc-auto, .cine")) {
    new IntersectionObserver(([entry]) => el.classList.toggle("offscreen", !entry.isIntersecting)).observe(el);
  }
}

/* ---------- Projects: filters, deep links, copy links ---------- */
const filterButtons = [...document.querySelectorAll("#filters button")];
const projects = [...document.querySelectorAll(".project")];

function applyFilter(filter) {
  let shown = 0;
  for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  for (const project of projects) {
    const match = filter === "all" || project.dataset.service.split(" ").includes(filter);
    if (match && project.hidden && !reduceMotion.matches) {
      project.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
    project.hidden = !match;
    if (match) shown += 1;
  }
  byId("filter-count").textContent = filter === "all" ? `${projects.length} projects` : `Showing ${shown} of ${projects.length} projects`;
}

function setupFilters() {
  byId("filters").hidden = false;
  for (const button of filterButtons) button.addEventListener("click", () => applyFilter(button.dataset.filter));
  applyFilter("all");
}

function openLinkedDemo(hash = window.location.hash) {
  const target = byId(decodeURIComponent(hash.slice(1)));
  if (!target) return;
  const project = target.closest(".project, .case-study");
  if (!project) return;
  if (project.hidden) applyFilter("all");
  const details = project.querySelector("details");
  if (details) details.open = true;
  for (const other of projects) other.classList.toggle("targeted", other === project);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function setupCopy() {
  const status = byId("copy-status");
  for (const button of document.querySelectorAll("[data-copy-hash]")) {
    button.addEventListener("click", async () => {
      const url = `${location.origin}${location.pathname}#${button.dataset.copyHash}`;
      const ok = await copyText(url);
      status.textContent = ok ? `Link copied: ${url}` : `Copy this link: ${url}`;
    });
  }
  const emailButton = byId("copy-email");
  emailButton.hidden = false;
  emailButton.addEventListener("click", async () => {
    const ok = await copyText("alvinrayp.davis@gmail.com");
    byId("email-status").textContent = ok ? "Email address copied." : "Copy failed. The address is alvinrayp.davis@gmail.com.";
  });
}

/* ---------- Services previews ---------- */
function setupServicePreviews() {
  const tasks = [...document.querySelectorAll("#mini-tasks input")];
  const count = byId("task-count");
  const updateTasks = () => { count.textContent = `${tasks.filter((t) => t.checked).length} of ${tasks.length} done`; };
  for (const task of tasks) task.addEventListener("change", updateTasks);
  updateTasks();

  const cols = [...document.querySelectorAll("#mini-pipe b")];
  const counts = [2, 1, 1, 0];
  const note = byId("mini-pipe-note");
  byId("mini-advance").addEventListener("click", () => {
    let from = counts.slice(0, 3).findLastIndex((value) => value > 0);
    if (from === -1) {
      counts.splice(0, 4, 2, 1, 1, 0);
      note.textContent = "All leads won. The sample is reset.";
    } else {
      counts[from] -= 1;
      counts[from + 1] += 1;
      const names = ["New", "Contacted", "Proposal", "Won"];
      note.textContent = `A lead moved from ${names[from]} to ${names[from + 1]}.`;
    }
    cols.forEach((el, i) => {
      if (el.textContent !== String(counts[i])) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
      el.textContent = counts[i];
    });
  });

  const bars = byId("mini-bars");
  const total = byId("mini-total");
  const quarterButtons = [...document.querySelectorAll(".mini-filter button")];
  const top = Math.max(...SAMPLE_MONTHS.map(([, rev]) => rev));
  function showQuarter(q) {
    const months = q === "3" ? SAMPLE_MONTHS.slice(0, 3) : SAMPLE_MONTHS.slice(3);
    for (const b of quarterButtons) b.setAttribute("aria-pressed", String(b.dataset.q === q));
    bars.replaceChildren(...months.map(([month, rev]) => {
      const li = document.createElement("li");
      li.setAttribute("aria-label", `${month}: $${rev.toLocaleString("en-US")}`);
      const bar = document.createElement("i");
      bar.style.setProperty("--h", rev / top);
      const label = document.createElement("span");
      label.textContent = month.slice(0, 3);
      li.append(bar, label);
      return li;
    }));
    const sum = months.reduce((s, [, rev]) => s + rev, 0);
    total.textContent = `Q${q} sample revenue: $${sum.toLocaleString("en-US")}`;
  }
  for (const b of quarterButtons) b.addEventListener("click", () => showQuarter(b.dataset.q));
  showQuarter("3");
}

/* ---------- Command palette ---------- */
function setupPalette(lab) {
  const dialog = byId("palette");
  const opener = byId("palette-open");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const input = byId("palette-input");
  const list = byId("palette-list");
  const items = [
    ["Home", "Section", "#top"], ["Operations console demo", "Demo", "#console"], ["Before and after", "Section", "#transform"], ["Services", "Section", "#services"],
    ["Work samples", "Section", "#work"], ["Automation Lab", "Section", "#automation"], ["Case studies", "Section", "#case-studies"],
    ["Experience", "Section", "#experience"], ["Tools", "Section", "#tools"], ["How I work", "Section", "#process"], ["Contact", "Section", "#contact"],
    ["CRM data cleanup", "Demo", "#crm-cleanup"], ["Lead management pipeline", "Demo", "#lead-pipeline"], ["Business reporting dashboard", "Demo", "#reporting-dashboard"],
    ["AI-assisted email management", "Demo", "#email-management"], ["Automated lead intake", "Demo", "#lead-intake"], ["Customer follow-up system", "Demo", "#follow-ups"],
    ["Meeting scheduler", "Demo", "#meeting-scheduler"],
    ["Email triage workflow", "Lab", "lab:email"], ["Lead management workflow", "Lab", "lab:lead"], ["Follow-up reminder workflow", "Lab", "lab:followup"],
    ["Copy email address", "Action", "copy-email"], ["Open LinkedIn profile", "Link", "https://www.linkedin.com/in/alvinraydavis/"],
  ];
  let results = items;
  let active = 0;
  let returnFocus = null;

  function render() {
    const term = input.value.trim().toLowerCase();
    results = items.filter(([name, kind]) => `${name} ${kind}`.toLowerCase().includes(term));
    active = Math.min(active, Math.max(0, results.length - 1));
    if (!results.length) {
      const li = document.createElement("li");
      li.className = "none";
      li.textContent = "No matches";
      list.replaceChildren(li);
      input.removeAttribute("aria-activedescendant");
      return;
    }
    list.replaceChildren(...results.map(([name, kind], index) => {
      const li = document.createElement("li");
      li.id = `pal-${index}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(index === active));
      li.append(name);
      const span = document.createElement("span");
      span.textContent = kind;
      li.append(span);
      li.addEventListener("click", () => choose(index));
      li.addEventListener("mousemove", () => { if (active !== index) { active = index; render(); } });
      return li;
    }));
    input.setAttribute("aria-activedescendant", `pal-${active}`);
    list.children[active]?.scrollIntoView({ block: "nearest" });
  }

  function open() {
    returnFocus = document.activeElement;
    input.value = "";
    active = 0;
    render();
    dialog.showModal();
    input.focus();
  }

  function choose(index) {
    const item = results[index];
    if (!item) return;
    const target = item[2];
    returnFocus = null;
    dialog.close();
    if (target === "copy-email") { byId("copy-email").click(); byId("contact").scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" }); return; }
    if (target.startsWith("https://")) { window.open(target, "_blank", "noopener"); return; }
    if (target.startsWith("lab:")) {
      lab?.open(target.slice(4));
      location.hash = "#automation";
      byId("lab-run").focus({ preventScroll: true });
      return;
    }
    location.hash = target;
    const el = document.querySelector(target);
    el?.querySelector("summary, h2, h3")?.setAttribute("tabindex", "-1");
    (el?.querySelector("summary") ?? el?.querySelector("h2, h3"))?.focus({ preventScroll: true });
  }

  input.addEventListener("input", () => { active = 0; render(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") { event.preventDefault(); active = (active + 1) % Math.max(1, results.length); render(); }
    if (event.key === "ArrowUp") { event.preventDefault(); active = (active - 1 + results.length) % Math.max(1, results.length); render(); }
    if (event.key === "Enter") { event.preventDefault(); choose(active); }
  });
  dialog.addEventListener("close", () => { returnFocus?.focus?.(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  opener.hidden = false;
  if (/Mac|iPhone|iPad/.test(navigator.platform)) opener.querySelector("kbd").textContent = "⌘K";
  opener.addEventListener("click", open);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) dialog.close(); else open();
    }
  });
}

/* ---------- Local time in the Philippines ---------- */
function setupClock() {
  const el = byId("ph-time");
  if (!el) return;
  const format = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
  const tick = () => { el.textContent = `${format.format(new Date())} PHT`; };
  tick();
  setInterval(tick, 30000);
}

/* ---------- Contact form: builds an email draft in the visitor's own mail app ---------- */
function setupInquiry() {
  const inquiry = byId("inquiry");
  const packageField = byId("package");
  const draftLink = byId("inquiry-draft");
  const inquiryStatus = byId("inquiry-status");
  const recipient = draftLink.getAttribute("href").split("?")[0];

  function updateDraft() {
    const fields = new FormData(inquiry);
    const option = packageField.selectedOptions[0];
    const subject = packageField.value ? `${option.textContent} inquiry` : "Discovery call request";
    const message = [
      "Hi Alvin,",
      "",
      packageField.value ? `I'm interested in a ${option.textContent.trim().toLowerCase()}.` : "I'd like to talk about getting some help.",
      "",
      `Tasks I'd like to hand off: ${String(fields.get("goal")).trim()}`,
      `Best time to talk, with time zone: ${String(fields.get("callTime")).trim()}`,
      `Start date: ${fields.get("deadline")}`,
      "",
      "Thanks,",
    ].join("\r\n");
    draftLink.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  inquiry.addEventListener("input", updateDraft);
  packageField.addEventListener("change", () => {
    inquiryStatus.textContent = packageField.value ? `${packageField.selectedOptions[0].textContent} selected.` : "";
  });
  inquiry.addEventListener("submit", (event) => { event.preventDefault(); draftLink.click(); });
  draftLink.addEventListener("click", () => { inquiryStatus.textContent = "Opening your email app with the draft. Nothing has been sent."; });
  updateDraft();
  inquiry.hidden = false;
}

/* ---------- Start ---------- */
safely("header", setupHeader);
safely("navigation", setupActiveNav);
safely("cinematic", setupCinematic);
safely("hero", setupHero);
safely("before-after", setupBeforeAfter);
safely("services", setupServicePreviews);
for (const [name, setup] of [["crm", setupCrm], ["leads", setupLeads], ["reporting", setupReporting], ["email", setupEmail], ["intake", setupIntake], ["scheduler", setupScheduler], ["follow-ups", setupFollowUps]]) {
  safely(name, setup);
}
const lab = safely("lab", setupLab);
safely("filters", setupFilters);
safely("copy", setupCopy);
safely("palette", () => setupPalette(lab));
safely("clock", setupClock);
safely("inquiry", setupInquiry);
safely("reveal", setupReveal);
safely("offscreen", setupOffscreenPause);

for (const link of document.querySelectorAll("[data-open-workflow]")) {
  link.addEventListener("click", () => lab?.open(link.dataset.openWorkflow));
}
window.addEventListener("hashchange", () => openLinkedDemo());
openLinkedDemo();
// Content above may have changed height while scripts ran; land on the linked section again.
if (location.hash.length > 1) {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
}

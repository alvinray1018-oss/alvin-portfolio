import { byId, reduceMotion } from "./demos/shared.js";
import { setupCrm } from "./demos/crm.js";
import { setupLeads } from "./demos/leads.js?v=ops-2";
import { setupReporting } from "./demos/reporting.js";
import { setupEmail } from "./demos/email.js";
import { setupIntake } from "./demos/intake.js";
import { setupScheduler } from "./demos/scheduler.js";
import { setupFollowUps } from "./demos/followups.js";
import { setupAutomation } from "./demos/automation.js";

const canWatch = "IntersectionObserver" in window;

/* Run a callback only while an element is on screen. */
function whileVisible(element, onChange, threshold = 0.2) {
  if (!canWatch) return onChange(true);
  new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold }).observe(element);
}

/* Hero console: fictional inquiries move through the daily routine, one step at a time. */
function setupConsole() {
  const steps = [...document.querySelectorAll("#console-steps .cstep")];
  if (!steps.length || reduceMotion.matches) return;
  const who = byId("console-who");
  const what = byId("console-what");
  const meter = byId("console-meter");
  const toggle = byId("console-toggle");
  const cases = [
    ["Northwind Dental", "Asked for a quote on monthly bookkeeping support",
      ["Website form, 9:02 AM ET", "Email format OK, no duplicate found", "Stage set to New, owner assigned", "Thursday, 10:00 AM ET", "New leads this week: 15", "Waiting for your approval"]],
    ["Harbor Home Services", "Asked to move Friday’s cleaning to Monday",
      ["Email, 10:15 AM ET", "Existing customer matched by email", "Booking note added to the record", "Monday, 9:00 AM ET, confirmation sent for approval", "Reschedules this month: 4", "Confirmation reply ready"]],
    ["Oak & Ivy Studio", "Sent a signed proposal for admin support",
      ["Email with attachment, 1:40 PM ET", "Contact and company details complete", "Stage moved from Proposal to Won", "Kickoff call, Tuesday, 11:00 AM ET", "Won this month: $4,300", "Welcome email waiting for approval"]],
  ];
  let caseIndex = cases.length - 1;
  let stepIndex = steps.length;
  let timer;
  let paused = false;
  let visible = false;

  function load(index) {
    const [name, request, details] = cases[index];
    who.textContent = name;
    what.textContent = request;
    for (const [i, step] of steps.entries()) {
      step.className = "cstep";
      step.querySelector("span").textContent = details[i];
    }
    meter.style.inlineSize = "0%";
    stepIndex = 0;
  }

  function tick() {
    if (stepIndex >= steps.length) {
      caseIndex = (caseIndex + 1) % cases.length;
      load(caseIndex);
    } else {
      steps[stepIndex - 1]?.classList.replace("running", "done");
      steps[stepIndex].classList.add("running");
      stepIndex += 1;
      meter.style.inlineSize = `${stepIndex / steps.length * 100}%`;
      if (stepIndex === steps.length) {
        setTimeout(() => steps.at(-1).classList.replace("running", "done"), 700);
      }
    }
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden) return;
    timer = setTimeout(tick, stepIndex >= steps.length ? 2600 : 900);
  }

  meter.style.inlineSize = "100%";
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? "Play" : "Pause";
    toggle.setAttribute("aria-pressed", String(paused));
    schedule();
  });
  whileVisible(document.querySelector(".console"), (isVisible) => { visible = isVisible; schedule(); }, 0.3);
  document.addEventListener("visibilitychange", schedule);
}

/* Mobile menu */
function setupMenu() {
  const button = byId("menu-toggle");
  const nav = byId("site-nav");
  const header = document.querySelector(".topbar");
  button.hidden = false;
  header.classList.add("has-menu");
  const close = () => {
    header.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
  };
  button.addEventListener("click", () => {
    const open = !header.classList.contains("menu-open");
    header.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    if (open) nav.querySelector("a").focus();
  });
  nav.addEventListener("click", (event) => { if (event.target.closest("a")) close(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) {
      close();
      button.focus();
    }
  });
  window.matchMedia("(min-width: 60rem)").addEventListener("change", close);
}

/* Highlight the nav link for the section on screen. */
function setupActiveNav() {
  if (!canWatch) return;
  const links = new Map([...document.querySelectorAll("#site-nav a")].map((link) => [link.hash.slice(1), link]));
  const sectionFor = { tools: "automation", process: "experience", about: "experience", faq: "contact" };
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = links.has(entry.target.id) ? entry.target.id : sectionFor[entry.target.id];
      for (const [key, link] of links) {
        if (key === id) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  for (const section of document.querySelectorAll("main > section[id]")) observer.observe(section);
}

/* Fade sections in once as they scroll into view. */
function setupReveal() {
  if (!canWatch || reduceMotion.matches) return;
  const targets = document.querySelectorAll(".section-intro, .service, .project, .wf, .tool-group, .timeline > li, .steps > li, .about-card, .about-tile, .faq-list, .contact > *");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("shown");
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  for (const target of targets) {
    target.classList.add("reveal");
    observer.observe(target);
  }
}

/* Card previews only animate while the card is on screen. */
function setupPreviews() {
  for (const project of document.querySelectorAll(".project")) {
    whileVisible(project, (isVisible) => project.classList.toggle("in-view", isVisible), 0.25);
  }
}

/* Projects: filter by service. */
const filterButtons = [...document.querySelectorAll("#filters button")];
const projects = [...document.querySelectorAll(".project")];

function applyFilter(filter) {
  let shown = 0;
  for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  for (const project of projects) {
    const match = filter === "all" || project.dataset.service.split(" ").includes(filter);
    if (match && project.hidden && !reduceMotion.matches) {
      project.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
    project.hidden = !match;
    if (match) shown += 1;
  }
  byId("filter-count").textContent = filter === "all" ? "" : `Showing ${shown} of ${projects.length} samples.`;
}

function setupFilters() {
  byId("filters").hidden = false;
  for (const button of filterButtons) button.addEventListener("click", () => applyFilter(button.dataset.filter));
}

function openLinkedDemo(hash = window.location.hash) {
  const project = byId(decodeURIComponent(hash.slice(1)));
  if (!project?.matches(".project")) return;
  if (project.hidden) applyFilter("all");
  const details = project.querySelector("details");
  if (details) details.open = true;
}

/* Local time in the Philippines. */
function setupClock() {
  const el = byId("ph-time");
  if (!el) return;
  const format = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
  const tick = () => { el.textContent = format.format(new Date()); };
  tick();
  setInterval(tick, 30000);
}

setupConsole();
setupMenu();
setupActiveNav();
setupReveal();
setupPreviews();
setupCrm();
setupLeads();
setupReporting();
setupEmail();
setupIntake();
setupScheduler();
setupFollowUps();
setupAutomation();
setupFilters();
setupClock();
for (const id of ["clean", "reset", "export", "lead-fields", "leadexport", "leadreset", "period", "reportexport", "schedule-fields", "followup-reset"]) {
  byId(id).disabled = false;
}
window.addEventListener("hashchange", () => openLinkedDemo());
openLinkedDemo();

/* Inquiry form: builds an email draft in the visitor's own mail app. */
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
    `Tasks I'd like to hand off: ${fields.get("goal").trim()}`,
    `Best time to talk, with time zone: ${fields.get("callTime").trim()}`,
    `Start date: ${fields.get("deadline")}`,
    "",
    "Thanks,",
  ].join("\r\n");
  draftLink.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

function announcePackage() {
  inquiryStatus.textContent = packageField.value ? `${packageField.selectedOptions[0].textContent} selected.` : "";
}

inquiry.addEventListener("input", updateDraft);
packageField.addEventListener("change", announcePackage);
inquiry.addEventListener("submit", (event) => {
  event.preventDefault();
  draftLink.click();
});

for (const link of document.querySelectorAll("[data-package]")) {
  link.href = "#contact";
  link.addEventListener("click", () => {
    packageField.value = link.dataset.package;
    announcePackage();
    updateDraft();
    setTimeout(() => packageField.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 450);
  });
}

updateDraft();
inquiry.hidden = false;

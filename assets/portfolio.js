import { byId } from "./demos/shared.js";
import { setupCrm } from "./demos/crm.js";
import { setupLeads } from "./demos/leads.js";
import { setupReporting } from "./demos/reporting.js";
import { setupTriage } from "./demos/triage.js";
import { setupScheduler } from "./demos/scheduler.js";
import { setupFollowUps } from "./demos/followups.js";
import { setupPlanner } from "./demos/planner.js";
import { setupWorkflow } from "./demos/workflow.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const canWatch = "IntersectionObserver" in window;

/* Run a callback only while an element is on screen. */
function whileVisible(element, onChange, threshold = 0.2) {
  if (!canWatch) return onChange(true);
  new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold }).observe(element);
}

/* Hero headline: the highlighted word cycles through what Alvin handles. */
function setupRotator() {
  const word = document.querySelector(".rotator .word");
  if (!word || reduceMotion.matches) return;
  const words = ["inbox", "calendar", "CRM", "follow-ups", "reports"];
  let index = 0;
  let timer;
  let visible = true;

  function next() {
    word.classList.remove("in");
    word.classList.add("out");
    word.addEventListener("animationend", () => {
      index = (index + 1) % words.length;
      word.textContent = words[index];
      word.classList.remove("out");
      word.classList.add("in");
    }, { once: true });
  }
  function run() {
    clearInterval(timer);
    if (visible && !document.hidden) timer = setInterval(next, 2400);
  }
  whileVisible(document.querySelector(".hero"), (isVisible) => { visible = isVisible; run(); }, 0.1);
  document.addEventListener("visibilitychange", run);
}

/* Hero board: new example tasks keep arriving and get filed into a lane. */
function setupBoard() {
  const board = document.querySelector(".board");
  if (!board || reduceMotion.matches) return;
  const incoming = byId("incoming");
  const counter = byId("sorted-count");
  const toggle = byId("board-toggle");
  const lane = (name) => board.querySelector(`.lane[data-lane="${name}"] ol`);
  const pool = [
    ["Client asks for Friday’s agenda", "Calendar", "today"],
    ["Refund request from an order", "Customer support", "today"],
    ["Quote sent, no reply yet", "Follow-up", "follow"],
    ["New contact form signup", "Added to CRM", "auto"],
    ["Contract needs a signature", "Documents", "today"],
    ["Ask the designer for an update", "Follow-up", "follow"],
    ["Daily sales sheet", "Report updated", "auto"],
    ["Instagram post for Wednesday", "Scheduled", "auto"],
    ["Customer left a question on Facebook", "Reply drafted", "today"],
    ["Webinar attendees list", "Contacts cleaned", "auto"],
    ["Vendor invoice missing a PO", "Follow-up", "follow"],
    ["Team meeting moved to 3 PM", "Calendar", "today"],
  ];
  let next = 0;
  let sorted = Number(counter.textContent);
  let timer;
  let paused = false;
  let visible = false;

  function makeTask([title, note, name]) {
    const task = document.createElement("li");
    task.className = "task arriving";
    task.dataset.lane = name;
    const b = document.createElement("b");
    b.textContent = title;
    const span = document.createElement("span");
    span.textContent = note;
    task.append(b, span);
    return task;
  }

  function flip(elements, change) {
    const before = new Map(elements.map((el) => [el, el.getBoundingClientRect()]));
    change();
    for (const [el, from] of before) {
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx || dy) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
          { duration: 600, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    }
  }

  function step() {
    const waiting = incoming.firstElementChild;
    if (!waiting) {
      incoming.append(makeTask(pool[next]));
      next = (next + 1) % pool.length;
    } else {
      const target = lane(waiting.dataset.lane);
      waiting.classList.remove("arriving");
      flip([waiting, ...target.children], () => target.prepend(waiting));
      sorted += 1;
      counter.textContent = sorted;
      const extra = target.children[3];
      if (extra) {
        extra.classList.add("leaving");
        setTimeout(() => extra.remove(), 400);
      }
    }
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!paused && visible && !document.hidden) {
      timer = setTimeout(step, incoming.firstElementChild ? 1300 : 1700);
    }
  }

  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? "Play" : "Pause";
    toggle.setAttribute("aria-pressed", String(paused));
    schedule();
  });
  whileVisible(board, (isVisible) => { visible = isVisible; schedule(); }, 0.3);
  document.addEventListener("visibilitychange", schedule);
}

/* Tools strip: a second copy makes the loop seamless. */
function setupMarquee() {
  const track = document.querySelector(".marquee-track");
  if (!track) return;
  for (const item of [...track.children]) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.append(copy);
  }
}

/* Card previews only animate while the card is on screen. */
function setupPreviews() {
  for (const project of document.querySelectorAll(".project")) {
    whileVisible(project, (isVisible) => project.classList.toggle("in-view", isVisible), 0.25);
  }
}

/* Work samples: filter by service. */
const filterButtons = [...document.querySelectorAll("#work-filters button")];
const projects = [...document.querySelectorAll(".project")];

function applyFilter(filter) {
  let shown = 0;
  for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  for (const project of projects) {
    const match = filter === "all" || project.dataset.service.split(" ").includes(filter);
    if (match && project.hidden && !reduceMotion.matches) {
      project.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
    project.hidden = !match;
    if (match) shown += 1;
  }
  byId("filter-count").textContent = filter === "all" ? "" : `Showing ${shown} of ${projects.length} samples.`;
}

function setupFilters() {
  byId("work-filters").hidden = false;
  for (const button of filterButtons) button.addEventListener("click", () => applyFilter(button.dataset.filter));
}

function openLinkedDemo(hash = window.location.hash) {
  const project = byId(hash.slice(1));
  if (!project?.matches(".project")) return;
  if (project.hidden) applyFilter("all");
  const details = project.querySelector("details");
  if (details) details.open = true;
}

setupRotator();
setupBoard();
setupMarquee();
setupPreviews();
setupCrm();
setupLeads();
setupReporting();
setupTriage();
setupScheduler();
setupFollowUps();
setupPlanner();
setupWorkflow();
setupFilters();
for (const id of [
  "clean", "reset", "export", "lead-fields", "leadexport", "leadreset", "period", "reportexport", "email-fields",
  "schedule-fields", "followup-reset", "planner-fields", "planner-export", "planner-reset", "workflow-email", "workflow-run-button",
]) {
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
  const subject = packageField.value ? `${option.textContent.split(",")[0]} support inquiry` : "Discovery call request";
  const message = [
    "Hi Alvin,",
    "",
    packageField.value ? `I'm interested in ${option.textContent.trim().toLowerCase()}.` : "I'd like to talk about getting some help.",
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

import { byId } from "./demos/shared.js";
import { setupCrm } from "./demos/crm.js";
import { setupLeads } from "./demos/leads.js";
import { setupReporting } from "./demos/reporting.js";
import { setupTriage } from "./demos/triage.js";

function openLinkedDemo(hash = window.location.hash) {
  const project = byId(hash.slice(1));
  if (!project?.matches(".project")) return;

  byId("all-samples").open = true;
  project.querySelector("details").open = true;
  project.scrollIntoView({ block: "start" });
}

setupCrm();
setupLeads();
setupReporting();
setupTriage();

for (const id of ["clean", "reset", "export", "lead-fields", "leadexport", "leadreset", "period", "reportexport", "email-fields"]) {
  byId(id).disabled = false;
}
window.addEventListener("hashchange", () => openLinkedDemo());
for (const link of document.querySelectorAll('a[href^="#"]')) {
  if (byId(link.hash.slice(1))?.matches(".project")) {
    link.addEventListener("click", () => openLinkedDemo(link.hash));
  }
}
openLinkedDemo();

const inquiry = byId("inquiry");
const inquiryPanel = byId("inquiry-panel");
const packageField = byId("package");
const draftLink = byId("inquiry-draft");
const inquiryStatus = byId("inquiry-status");
const recipient = draftLink.getAttribute("href").split("?")[0];

function updateDraft() {
  const fields = new FormData(inquiry);
  const tier = packageField.selectedOptions[0];
  const name = tier.value;
  const subject = name ? `${name} support inquiry` : "Discovery call request";
  const message = [
    "Hi Alvin,",
    "",
    name ? `I'm interested in ${tier.textContent.trim()}.` : "I'd like to discuss a project or role.",
    "",
    `Project goal: ${fields.get("goal").trim()}`,
    `Preferred call time and time zone: ${fields.get("callTime").trim()}`,
    `Preferred deadline: ${fields.get("deadline")}`,
    "",
    "Thanks,",
  ].join("\r\n");
  draftLink.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

function announcePackage() {
  inquiryStatus.textContent = packageField.value ? `${packageField.value} selected.` : "";
}

draftLink.addEventListener("click", (event) => {
  if (!inquiry.reportValidity()) event.preventDefault();
});

inquiry.addEventListener("input", updateDraft);
packageField.addEventListener("change", announcePackage);
inquiry.addEventListener("submit", (event) => {
  event.preventDefault();
  draftLink.click();
});

for (const link of document.querySelectorAll("[data-package], #discovery")) {
  link.href = "#inquiry-panel";
  link.addEventListener("click", () => {
    inquiryPanel.open = true;
    if ("package" in link.dataset) packageField.value = link.dataset.package;
    announcePackage();
    updateDraft();
    packageField.focus({ preventScroll: true });
  });
}

const navLinks = [...document.querySelectorAll(".site-header nav a")];
const sections = navLinks.map(link => link.hash === "#top" ? document.querySelector(".hero") : byId(link.hash.slice(1)));
function updateNav() {
  let active = 0;
  for (let i = 1; i < sections.length; i++) {
    if (sections[i].getBoundingClientRect().top <= window.innerHeight / 3) active = i;
  }
  navLinks.forEach((link, i) => {
    if (i === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

const observer = new IntersectionObserver(updateNav, { rootMargin: "0px 0px -67% 0px" });
sections.forEach(section => observer.observe(section));
updateNav();
updateDraft();
inquiry.hidden = false;
inquiryPanel.hidden = false;
if (window.location.hash === "#inquiry-panel") inquiryPanel.open = true;

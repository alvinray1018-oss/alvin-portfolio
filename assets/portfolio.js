import { byId } from "./demos/shared.js";
import { setupCrm } from "./demos/crm.js";
import { setupLeads } from "./demos/leads.js";
import { setupReporting } from "./demos/reporting.js";
import { setupTriage } from "./demos/triage.js";

function openLinkedDemo() {
  const project = byId(window.location.hash.slice(1));
  const details = project?.matches(".project") ? project.querySelector("details") : null;
  if (details) details.open = true;
}

setupCrm();
setupLeads();
setupReporting();
setupTriage();

for (const id of ["clean", "reset", "export", "lead-fields", "leadexport", "leadreset", "period", "reportexport", "email-fields"]) {
  byId(id).disabled = false;
}
window.addEventListener("hashchange", openLinkedDemo);
openLinkedDemo();

const inquiry = byId("inquiry");
const packageField = byId("package");
const draftLink = byId("inquiry-draft");
const inquiryStatus = byId("inquiry-status");
const recipient = draftLink.getAttribute("href").split("?")[0];

function updateDraft() {
  const fields = new FormData(inquiry);
  const tier = packageField.selectedOptions[0];
  const name = tier.value;
  const subject = name ? `${name} package inquiry` : "Portfolio inquiry";
  const message = [
    "Hi Alvin,",
    "",
    name ? `I'm interested in the ${name} package (starting at $${tier.dataset.price} USD).` : "I'd like to discuss a project or role.",
    "",
    `Project goal: ${fields.get("goal").trim()}`,
    `Approximate row count: ${fields.get("rows")}`,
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

for (const link of document.querySelectorAll("[data-package]")) {
  link.href = "#contact";
  link.addEventListener("click", () => {
    packageField.value = link.dataset.package;
    announcePackage();
    updateDraft();
    packageField.focus({ preventScroll: true });
  });
}

updateDraft();
inquiry.hidden = false;

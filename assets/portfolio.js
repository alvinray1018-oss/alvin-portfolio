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

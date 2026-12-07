import { byId } from "./shared.js";

export function setupTriage() {
  const input = byId("emailtext");
  const output = byId("triageout");

  input.addEventListener("input", () => {
    input.setCustomValidity("");
    output.textContent = "";
  });

  byId("triage-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message) {
      input.setCustomValidity("Enter a fictional email to analyze.");
      input.reportValidity();
      return;
    }

    const urgent = /\b(?:urgent|asap|deadline|tomorrow)\b/i.test(message);
    const billing = /\b(?:invoices?|payments?|billing)\b/i.test(message);
    const scheduling = /\b(?:meetings?|schedul(?:e|ed|es|ing)|appointments?)\b/i.test(message);
    let category = "General";
    let topic = "your request";
    if (billing) {
      category = "Billing";
      topic = "the billing details";
    } else if (scheduling) {
      category = "Scheduling";
      topic = "the scheduling request";
    }
    const timing = urgent ? "as soon as possible" : "with an update";
    output.textContent = `Priority: ${urgent ? "High" : "Normal"} · Category: ${category} · Suggested draft: Thank you for your message. I will review ${topic} and follow up ${timing}.`;
  });
}

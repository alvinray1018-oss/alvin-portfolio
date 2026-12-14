import { byId } from "./shared.js";

/* Keyword rules that stand in for the AI step of the email workflow. */
export function classifyEmail(message) {
  const urgent = /\b(?:urgent|asap|deadline|tomorrow|today)\b/i.test(message);
  const billing = /\b(?:invoices?|payments?|billing|refunds?)\b/i.test(message);
  const scheduling = /\b(?:meetings?|calls?|schedul(?:e|ed|es|ing)|appointments?|reschedul\w*)\b/i.test(message);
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
  return {
    priority: urgent ? "High" : "Normal",
    category,
    reply: `Thank you for your message. I will review ${topic} and follow up ${timing}.`,
  };
}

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
    const result = classifyEmail(message);
    output.textContent = `Priority: ${result.priority} · Category: ${result.category} · Suggested draft: ${result.reply}`;
  });
}

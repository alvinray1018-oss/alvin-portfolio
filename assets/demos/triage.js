/* Keyword rules that stand in for the AI step in the browser demo.
   The downloadable n8n workflow sends the email to Google Gemini instead. */
export function classifyEmail(message) {
  const text = String(message);
  const urgent = /\b(?:urgent|asap|deadline|tomorrow|today|immediately)\b/i.test(text);
  const rules = [
    ["Billing", /\b(?:invoices?|payments?|billing|refunds?|charged?|receipts?)\b/i, "the billing details"],
    ["Support", /\b(?:sign in|log ?in|password|error|broken|damaged|replacement|not working|can['’]?t|issue|problem)\b/i, "the issue you reported"],
    ["Scheduling", /\b(?:meetings?|calls?|schedul\w*|reschedul\w*|appointments?)\b/i, "the scheduling request"],
    ["Sales", /\b(?:quotes?|quotation|pricing|prices?|proposal|interested|rates?)\b/i, "your inquiry"],
  ];
  const match = rules.find(([, pattern]) => pattern.test(text));
  if (!match) {
    return { category: "Needs review", priority: urgent ? "High" : "Normal", reply: "Thank you for reaching out. Could you share a few more details so I can point you to the right person?" };
  }
  const [category, , topic] = match;
  return {
    category,
    priority: urgent ? "High" : "Normal",
    reply: `Thank you for your message. I’m looking into ${topic} and will follow up ${urgent ? "as soon as possible today" : "within one business day"}.`,
  };
}

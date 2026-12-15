import { wait } from "./shared.js";

/* Output shown under each node, per scenario. "skip" marks steps a stopped run never reaches. */
const RUNS = {
  email: [
    ["New email: “Invoice for November” from Brightside Dental.", "Gemini returns: billing.", "Label applied: Billing.",
      "Planned: “tomorrow” and “urgently” mark it High.", "Planned: one row added to the tracking sheet.", "Planned: reply saved as a Gmail draft.", "Planned: waits for your approval."],
    ["New email: “Quick question. Can we talk?”", "No clear category, so Gemini returns review.", "Label applied: Review, for a person to check.",
      "Planned: no urgent words, normal priority.", "Planned: one row added to the tracking sheet.", "Planned: no draft for unclear emails.", "Planned: you decide how to reply."],
  ],
  intake: [
    ["Webhook receives: Ava Cruz, “ AVA@EXAMPLE.COM ”, Fable Studio.", "Cleaned: ava@example.com. Format is valid.", "No existing row for this email.", "Added a new row with status New.", "Planned: the owner gets a short notification."],
    ["Webhook receives: Sam Lee, “invalid-email”, Daybreak.", "Error: a valid lead email is required. The run stops here.", "skip", "skip", "skip"],
  ],
  followup: [
    ["Runs at 9:00 AM on a weekday.", "Reads 6 customer requests.", "3 open requests have waited two days or more.", "3 follow-up drafts prepared.", "Waiting for you to approve each draft."],
    ["Runs at 9:00 AM on a weekday.", "Reads 6 customer requests.", "No open request has waited two days.", "skip", "skip"],
  ],
};

export function setupAutomation() {
  for (const card of document.querySelectorAll("[data-wf]")) {
    const runs = RUNS[card.dataset.wf];
    const nodes = [...card.querySelectorAll(".wf-node")];
    const select = card.querySelector("select");
    const out = card.querySelector(".wf-out");
    const runButton = card.querySelector("[data-wf-run]");
    const resetButton = card.querySelector("[data-wf-reset]");
    let token = 0;

    function reset() {
      token += 1;
      for (const node of nodes) {
        node.classList.remove("running", "done", "error", "skipped");
        node.querySelector(".wf-note")?.remove();
      }
      out.textContent = "";
      runButton.disabled = false;
    }

    async function run() {
      reset();
      const mine = token;
      const notes = runs[Number(select.value)];
      runButton.disabled = true;
      let stopped = false;
      for (const [index, node] of nodes.entries()) {
        const text = notes[index];
        if (text === "skip") {
          node.classList.add("skipped");
          continue;
        }
        node.classList.add("running");
        await wait(550);
        if (mine !== token) return;
        node.classList.remove("running");
        const failed = text.startsWith("Error");
        node.classList.add(failed ? "error" : "done");
        const note = document.createElement("small");
        note.className = "wf-note";
        note.textContent = text;
        node.append(note);
        if (failed) stopped = true;
      }
      out.textContent = stopped ? "Run stopped with an error, as designed." : "Run complete.";
      runButton.disabled = false;
    }

    runButton.addEventListener("click", run);
    resetButton.addEventListener("click", reset);
    select.addEventListener("change", reset);
    for (const control of [select, runButton, resetButton]) control.disabled = false;
  }
}

import { byId, logLine, resetNodes, wait, writeCell } from "./shared.js";
import { classifyEmail } from "./triage.js?v=premium-2";

const SAMPLES = [
  { from: "Grace, Brightside Dental", subject: "Invoice for November", body: "Hi, can you send the November invoice by tomorrow? Our accountant needs it urgently." },
  { from: "Dan, Harbor Home Services", subject: "Can’t sign in to the portal", body: "Our team can’t sign in to the customer portal since this morning. Please look at it today." },
  { from: "Lena, Oak & Ivy Studio", subject: "Quote for monthly support", body: "We’re interested in monthly admin support. Could you send your pricing and a short proposal?" },
  { from: "Paul, Northline Builders", subject: "Move our call?", body: "Something came up. Can we reschedule Thursday’s call to Friday afternoon?" },
  { from: "Sam", subject: "Quick question", body: "Hey, can we talk sometime?" },
];
const STEP_TIME = 650;

export function setupEmail() {
  const pick = byId("email-sample");
  const text = byId("email-text");
  const run = byId("email-run");
  const reset = byId("email-reset");
  const log = byId("email-log");
  const approval = byId("email-approval");
  const draft = byId("email-draft");
  const sheet = byId("email-sheet");
  const nodes = [...document.querySelectorAll("#email-flow .node")];
  let currentRow = null;
  let busy = false;

  for (const [index, email] of SAMPLES.entries()) pick.add(new Option(`${email.subject} (${email.from})`, String(index)));
  pick.add(new Option("Write my own email", "custom"));

  function loadSample() {
    const email = SAMPLES[pick.value];
    text.value = email ? email.body : "";
    if (!email) text.focus();
    clearRun();
  }

  function clearRun() {
    resetNodes(nodes);
    log.replaceChildren();
    approval.hidden = true;
    byId("email-inspect").hidden = true;
    currentRow = null;
  }

  function addRow(from, subject, result) {
    sheet.querySelector(".empty")?.remove();
    const row = sheet.insertRow(0);
    writeCell(row, from);
    writeCell(row, subject);
    writeCell(row, result.category);
    writeCell(row, result.priority);
    const status = document.createElement("span");
    status.className = "pill review";
    status.textContent = "Waiting for approval";
    row.insertCell().append(status);
    return status;
  }

  run.addEventListener("click", async () => {
    if (busy) return;
    const body = text.value.trim();
    if (!body) {
      text.setCustomValidity("Enter a fictional email first.");
      text.reportValidity();
      return;
    }
    const sample = SAMPLES[pick.value];
    const from = sample && sample.body === body ? sample.from : "You (custom email)";
    const subject = sample && sample.body === body ? sample.subject : body.slice(0, 40) + (body.length > 40 ? "…" : "");
    const result = classifyEmail(`${subject} ${body}`);
    const steps = [
      [`New email from ${from}: “${subject}”.`, "ok"],
      result.category === "Needs review"
        ? ["No clear category, so it goes to the review queue instead of guessing.", "warn"]
        : [`Sorted as ${result.category}.`, "ok"],
      result.priority === "High"
        ? ["Urgent words found, so it moves to the top of today’s list.", "warn"]
        : ["No urgent words, so it waits for the next inbox check.", "ok"],
      ["Logged one row in the tracking sheet.", "ok"],
      ["Reply drafted. It is not sent.", "ok"],
      ["Waiting for your approval below.", "ok"],
    ];

    busy = true;
    run.disabled = pick.disabled = text.disabled = true;
    clearRun();
    for (const [index, node] of nodes.entries()) {
      node.classList.add("running");
      await wait(STEP_TIME);
      node.classList.remove("running");
      node.classList.add(steps[index][1] === "warn" ? "warn" : "done");
      logLine(log, steps[index][0], steps[index][1]);
      if (index === 3) currentRow = addRow(from, subject, result);
    }
    draft.value = result.reply;
    approval.hidden = false;
    byId("email-in").textContent = JSON.stringify({ from, subject, body }, null, 2);
    byId("email-out").textContent = JSON.stringify({ category: result.category, priority: result.priority, loggedRow: { from, subject, category: result.category, priority: result.priority, status: "Waiting for approval" }, draft: { body: result.reply, sent: false } }, null, 2);
    byId("email-inspect").hidden = false;
    busy = false;
    run.disabled = pick.disabled = text.disabled = false;
    run.textContent = "Run another email";
  });

  byId("email-approve").addEventListener("click", () => {
    if (!currentRow) return;
    if (!draft.value.trim()) {
      draft.setCustomValidity("The draft is empty.");
      draft.reportValidity();
      return;
    }
    currentRow.className = "pill success";
    currentRow.textContent = "Approved";
    logLine(log, "Approved. In a live setup this is when the reply would be sent. This demo sends nothing.", "ok");
    approval.hidden = true;
    currentRow = null;
  });

  byId("email-hold").addEventListener("click", () => {
    if (!currentRow) return;
    currentRow.textContent = "Kept for review";
    logLine(log, "Kept for review. The draft stays unsent.", "warn");
    approval.hidden = true;
    currentRow = null;
  });

  draft.addEventListener("input", () => draft.setCustomValidity(""));
  text.addEventListener("input", () => {
    text.setCustomValidity("");
    if (pick.value !== "custom" && SAMPLES[pick.value]?.body !== text.value) pick.value = "custom";
  });
  pick.addEventListener("change", loadSample);

  reset.addEventListener("click", () => {
    if (busy) return;
    pick.value = "0";
    loadSample();
    sheet.innerHTML = '<tr class="empty"><td colspan="5">No emails logged yet. Run the workflow to add a row.</td></tr>';
    run.textContent = "Run the workflow";
  });

  loadSample();
  for (const control of [pick, text, run, reset]) control.disabled = false;
}

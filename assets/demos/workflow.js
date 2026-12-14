import { byId } from "./shared.js";
import { classifyEmail } from "./triage.js";

const EMAILS = [
  { from: "Grace (Brightside Dental)", subject: "Invoice for November", body: "Hi, can you send the November invoice by tomorrow? Our accountant needs it urgently." },
  { from: "Paul (Northline Builders)", subject: "Move our call?", body: "Something came up. Can we reschedule Thursday's call to Friday afternoon?" },
  { from: "Lena (Oak & Ivy Studio)", subject: "Quick question", body: "Do you also help with Canva graphics for our Instagram page?" },
];
const STEP_TIME = 750;

export function setupWorkflow() {
  const pick = byId("workflow-email");
  const preview = byId("workflow-preview");
  const run = byId("workflow-run-button");
  const log = byId("workflow-log");
  const nodes = [...document.querySelectorAll("#workflow-nodes .node")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduceMotion.matches ? 0 : ms));

  function showEmail() {
    const email = EMAILS[pick.value];
    preview.textContent = `From ${email.from}. Subject: ${email.subject}. “${email.body}”`;
  }

  function reset() {
    for (const node of nodes) node.classList.remove("running", "done");
    log.replaceChildren();
  }

  function note(text) {
    const line = document.createElement("li");
    line.textContent = text;
    log.append(line);
  }

  pick.addEventListener("change", () => {
    showEmail();
    reset();
  });

  run.addEventListener("click", async () => {
    const email = EMAILS[pick.value];
    const result = classifyEmail(`${email.subject} ${email.body}`);
    const outputs = [
      `New email from ${email.from}: “${email.subject}”.`,
      `Sorted as ${result.category}, ${result.priority.toLowerCase()} priority.`,
      result.priority === "High" ? "High priority, so it goes to the top of today’s list." : "Normal priority, so it waits for the next inbox check.",
      `Logged a row in the tracking sheet: sender, subject, ${result.category}, ${result.priority}.`,
      `Reply drafted in Gmail: “${result.reply}” Nothing is sent until you approve it.`,
    ];
    run.disabled = true;
    pick.disabled = true;
    reset();
    for (const [index, node] of nodes.entries()) {
      node.classList.add("running");
      await wait(STEP_TIME);
      node.classList.replace("running", "done");
      note(outputs[index]);
    }
    run.disabled = false;
    pick.disabled = false;
    run.textContent = "Run it again";
  });

  showEmail();
}

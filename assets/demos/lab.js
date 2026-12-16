import { byId, reduceMotion, wait } from "./shared.js";
import { classifyEmail } from "./triage.js?v=premium-2";

/* Automation Lab: three node-based workflows. Each scenario's outputs are computed
   from its input by the run() function below, so what a node shows follows from
   what came before it. Nothing here connects to a live service. */

const titleCase = (text) => String(text ?? "").trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const DAY = 86400000;

export const WORKFLOWS = {
  email: {
    desc: "Sorts each new email, flags urgent ones and prepares a reply that waits for a person. The trigger, classification and labelling exist in the downloadable n8n file, where Google Gemini does the classifying. Here, keyword rules stand in for Gemini.",
    files: [["./workflows/gmail-triage.json", "Download the n8n workflow (Gmail labels)"]],
    cols: 7, rows: 2,
    nodes: [
      { id: "trigger", name: "Gmail Trigger", type: "Trigger", col: 1, row: 1, built: true, desc: "Picks up each new email in the inbox and passes the sender, subject and text on." },
      { id: "classify", name: "Classification", type: "AI step (simulated)", col: 2, row: 1, built: true, desc: "Chooses one category: Billing, Support, Scheduling, Sales, or Needs review. In n8n, Gemini picks from this fixed list; here keyword rules do it." },
      { id: "priority", name: "Priority check", type: "IF", col: 3, row: 1, built: false, desc: "Marks the email High when it contains words like urgent, today or tomorrow." },
      { id: "route", name: "Branching logic", type: "Switch", col: 4, row: 1, built: true, desc: "Clear categories continue to logging and a draft. Unclear emails go to a person instead of guessing. In n8n this applies the Gmail label." },
      { id: "log", name: "Logging", type: "Google Sheets", col: 5, row: 1, built: false, desc: "Adds one row per email to a tracking sheet." },
      { id: "draft", name: "Draft reply", type: "Gmail draft", col: 6, row: 1, built: false, desc: "Prepares a reply and saves it as a draft. It is never sent automatically." },
      { id: "approval", name: "Human approval", type: "Wait", col: 7, row: 1, built: false, desc: "A person reads the draft and decides whether to send it." },
      { id: "review", name: "Review queue", type: "Gmail label", col: 5, row: 2, built: true, desc: "Unclear emails get the review label for a person to handle." },
    ],
    edges: [["trigger", "classify"], ["classify", "priority"], ["priority", "route"], ["route", "log", "clear"], ["log", "draft"], ["draft", "approval"], ["route", "review", "unclear"]],
    scenarios: [
      { label: "Urgent invoice request", input: { from: "grace.lim@example.com", subject: "Invoice for November", body: "Hi, can you send the November invoice by tomorrow? Our accountant needs it urgently." } },
      { label: "Support issue, normal priority", input: { from: "dan.cole@example.com", subject: "Portal password", body: "I forgot my portal password. Could you help me reset it when you have a moment?" } },
      { label: "Unclear message (branch)", input: { from: "sam@example.com", subject: "Quick question", body: "Hey, can we talk sometime?" } },
      { label: "Empty email (error)", input: { from: "no-reply@example.com", subject: "", body: "   " } },
    ],
    run(input) {
      const trace = [];
      const body = String(input.body ?? "").trim();
      if (!body) {
        trace.push({ node: "trigger", status: "error", input, output: { error: "Email has no text to classify." }, log: "Error: the email has no text. The run stops so nothing empty is classified." });
        return trace;
      }
      const email = { from: input.from, subject: input.subject || "(no subject)", text: body.slice(0, 200) };
      trace.push({ node: "trigger", status: "ok", input, output: email, log: `New email from ${email.from}: “${email.subject}”.` });
      const result = classifyEmail(`${email.subject} ${email.text}`);
      const classified = { ...email, category: result.category };
      trace.push({ node: "classify", from: "trigger", status: result.category === "Needs review" ? "warn" : "ok", input: email, output: classified,
        log: result.category === "Needs review" ? "No category matched clearly: Needs review." : `Category: ${result.category}.` });
      const prioritized = { ...classified, priority: result.priority };
      trace.push({ node: "priority", from: "classify", status: "ok", input: classified, output: prioritized, log: `Priority: ${result.priority}.` });
      const unclear = result.category === "Needs review";
      const routed = { ...prioritized, route: unclear ? "review" : "handle", gmailLabel: unclear ? "AI-Review" : `AI-${result.category}` };
      trace.push({ node: "route", from: "priority", status: "ok", input: prioritized, output: routed, log: unclear ? "Branch: unclear, send to a person." : `Branch: clear. Label ${routed.gmailLabel} applied.` });
      if (unclear) {
        trace.push({ node: "review", from: "route", status: "warn", input: routed, output: { queue: "Review", assignedTo: "a person", draft: null }, log: "Added to the review queue. No draft is written for unclear emails." });
        return trace;
      }
      const row = { from: routed.from, subject: routed.subject, category: routed.category, priority: routed.priority, status: "Logged" };
      trace.push({ node: "log", from: "route", status: "ok", input: routed, output: { sheet: "Inbox log", appendedRow: row }, log: "One row added to the tracking sheet." });
      const draft = { to: routed.from, subject: `Re: ${routed.subject}`, body: result.reply, sent: false };
      trace.push({ node: "draft", from: "log", status: "ok", input: row, output: draft, log: "Reply saved as a draft. Not sent." });
      trace.push({ node: "approval", from: "draft", status: "ok", input: draft, output: { status: "Waiting for approval", sent: false }, log: "Waiting for a person to approve. Nothing is sent." });
      return trace;
    },
  },

  lead: {
    desc: "Receives a website form, validates and cleans it, then adds a new sheet row or updates the existing one for that email. The downloadable n8n file covers every step except the follow-up task.",
    files: [["./workflows/lead-intake.json", "Download the n8n workflow (lead intake)"]],
    cols: 6, rows: 2,
    nodes: [
      { id: "form", name: "Website form", type: "Webhook", col: 1, row: 1, built: true, desc: "Receives the form submission as JSON. In n8n the webhook requires a secret header." },
      { id: "validate", name: "Validation", type: "Code", col: 2, row: 1, built: true, desc: "Checks that the email is a valid address. A bad email stops the run with an error, so it shows in n8n’s execution list instead of the sheet." },
      { id: "clean", name: "Data cleaning", type: "Code", col: 3, row: 1, built: true, desc: "Trims spaces, title-cases the name and lowercases the email. A missing company marks the lead Needs review." },
      { id: "dup", name: "Duplicate check", type: "Lookup", col: 4, row: 1, built: true, desc: "Looks for an existing row with the same email." },
      { id: "create", name: "Create record", type: "Google Sheets", col: 5, row: 1, built: true, desc: "Adds a new row when the email is new." },
      { id: "update", name: "Update record", type: "Google Sheets", col: 5, row: 2, built: true, desc: "Updates the existing row instead of adding a duplicate. In n8n this is the “append or update” option matched on email." },
      { id: "task", name: "Follow-up task", type: "Task (planned)", col: 6, row: 1, built: false, desc: "Creates a follow-up task for the next business day and tells the owner a lead arrived." },
    ],
    edges: [["form", "validate"], ["validate", "clean"], ["clean", "dup"], ["dup", "create", "new"], ["dup", "update", "exists"], ["create", "task"], ["update", "task"]],
    sheet: [{ email: "jules.tan@example.com", name: "Jules Tan", company: "Northline Media", status: "New" }],
    scenarios: [
      { label: "New lead", input: { name: "  ava CRUZ ", email: " AVA.CRUZ@EXAMPLE.COM ", company: "Fable Studio", source: "Website" } },
      { label: "Existing lead (update branch)", input: { name: "Jules Tan", email: "Jules.Tan@example.com", company: "Northline Creative", source: "Website" } },
      { label: "Missing company (review)", input: { name: "mika reyes", email: "mika.reyes@example.com", company: "", source: "Website" } },
      { label: "Invalid email (error)", input: { name: "Sam Lee", email: "invalid-email", company: "Daybreak", source: "Website" } },
    ],
    run(input) {
      const trace = [];
      trace.push({ node: "form", status: "ok", input, output: input, log: "Form submission received." });
      const email = String(input.email ?? "").trim().toLowerCase();
      if (!validEmail(email)) {
        trace.push({ node: "validate", from: "form", status: "error", input, output: { error: "A valid lead email is required.", received: input.email }, log: `Error: “${String(input.email).trim()}” is not a valid email. The run stops; nothing reaches the sheet.` });
        return trace;
      }
      trace.push({ node: "validate", from: "form", status: "ok", input, output: { ...input, emailValid: true }, log: "Email format is valid." });
      const lead = { email, name: titleCase(input.name), company: String(input.company ?? "").trim(), source: input.source, status: input.company?.trim() ? "New" : "Needs review" };
      trace.push({ node: "clean", from: "validate", status: lead.status === "New" ? "ok" : "warn", input: { ...input, emailValid: true }, output: lead,
        log: lead.status === "New" ? `Cleaned: ${lead.name}, ${lead.email}.` : "Cleaned, but the company is missing, so the lead is marked Needs review." });
      const existing = this.sheet.find((row) => row.email === email);
      trace.push({ node: "dup", from: "clean", status: "ok", input: lead, output: { ...lead, match: existing ? { row: this.sheet.indexOf(existing) + 2, ...existing } : null },
        log: existing ? `Match found on row ${this.sheet.indexOf(existing) + 2}. Branch: exists.` : `No row with ${email} among ${this.sheet.length} rows. Branch: new.` });
      if (existing) {
        const updated = { ...existing, ...lead };
        trace.push({ node: "update", from: "dup", status: "ok", input: lead, output: { action: "updated", row: this.sheet.indexOf(existing) + 2, before: existing, after: updated }, log: "Existing row updated. No duplicate created." });
        trace.push({ node: "task", from: "update", status: "ok", input: updated, output: { task: `Follow up with ${updated.name}`, due: "Next business day, 10:00 AM" }, log: "Follow-up task prepared (planned step)." });
      } else {
        trace.push({ node: "create", from: "dup", status: "ok", input: lead, output: { action: "appended", row: this.sheet.length + 2, values: lead }, log: `New row ${this.sheet.length + 2} added.` });
        trace.push({ node: "task", from: "create", status: "ok", input: lead, output: { task: `Follow up with ${lead.name}`, due: "Next business day, 10:00 AM" }, log: "Follow-up task prepared (planned step)." });
      }
      return trace;
    },
  },

  followup: {
    desc: "A proposed workflow, not built in n8n yet: each weekday morning it reads open requests, finds the ones waiting two days or more, and prepares reminders for a person to approve.",
    files: [],
    cols: 6, rows: 2,
    nodes: [
      { id: "sched", name: "Scheduled trigger", type: "Cron", col: 1, row: 1, built: false, desc: "Runs every weekday at 9:00 AM." },
      { id: "fetch", name: "Retrieve records", type: "Google Sheets", col: 2, row: 1, built: false, desc: "Reads the open customer requests." },
      { id: "dates", name: "Check dates", type: "Code", col: 3, row: 1, built: false, desc: "Works out how many days each customer has waited. Rows with an unreadable date are set aside, not guessed." },
      { id: "filter", name: "Filter overdue", type: "IF", col: 4, row: 1, built: false, desc: "Keeps open requests that have waited two days or more." },
      { id: "prepare", name: "Prepare reminder", type: "Code", col: 5, row: 1, built: false, desc: "Writes a short follow-up draft for each overdue customer." },
      { id: "queue", name: "Approval queue", type: "Wait", col: 6, row: 1, built: false, desc: "Holds the drafts until a person approves each one." },
      { id: "none", name: "Nothing to send", type: "End", col: 5, row: 2, built: false, desc: "Ends the run quietly when no request is overdue." },
    ],
    edges: [["sched", "fetch"], ["fetch", "dates"], ["dates", "filter"], ["filter", "prepare", "overdue"], ["prepare", "queue"], ["filter", "none", "none due"]],
    scenarios: [
      { label: "Weekday check", input: { runAt: "2026-12-14T09:00", records: [
        { customer: "Maria Santos", request: "damaged order", lastReply: "2026-12-11", status: "Open" },
        { customer: "Kevin Lee", request: "refund request", lastReply: "2026-12-13", status: "Open" },
        { customer: "Dana Cruz", request: "portal sign-in", lastReply: "2026-12-10", status: "Open" },
        { customer: "Ben Ortiz", request: "delivery date", lastReply: "2026-12-14", status: "Open" },
        { customer: "Aisha Khan", request: "invoice copy", lastReply: "2026-12-12", status: "Open" },
        { customer: "Tom Reyes", request: "bulk pricing", lastReply: "2026-12-08", status: "Resolved" },
      ] } },
      { label: "Nothing overdue (branch)", input: { runAt: "2026-12-14T09:00", records: [
        { customer: "Kevin Lee", request: "refund request", lastReply: "2026-12-13", status: "Open" },
        { customer: "Ben Ortiz", request: "delivery date", lastReply: "2026-12-14", status: "Open" },
        { customer: "Tom Reyes", request: "bulk pricing", lastReply: "2026-12-08", status: "Resolved" },
      ] } },
      { label: "Record with a bad date (warning)", input: { runAt: "2026-12-14T09:00", records: [
        { customer: "Maria Santos", request: "damaged order", lastReply: "2026-12-11", status: "Open" },
        { customer: "Leo Park", request: "contract question", lastReply: "last week", status: "Open" },
        { customer: "Ben Ortiz", request: "delivery date", lastReply: "2026-12-14", status: "Open" },
      ] } },
    ],
    run(input) {
      const trace = [];
      const today = new Date(`${input.runAt.slice(0, 10)}T00:00:00Z`).getTime();
      trace.push({ node: "sched", status: "ok", input: { schedule: "Weekdays at 9:00 AM" }, output: { runAt: input.runAt }, log: `Triggered at ${input.runAt.replace("T", " ")}.` });
      trace.push({ node: "fetch", from: "sched", status: "ok", input: { runAt: input.runAt }, output: { count: input.records.length, records: input.records }, log: `Read ${input.records.length} customer requests.` });
      const checked = [];
      const skipped = [];
      for (const record of input.records) {
        const time = /^\d{4}-\d{2}-\d{2}$/.test(record.lastReply) ? new Date(`${record.lastReply}T00:00:00Z`).getTime() : NaN;
        if (Number.isNaN(time)) skipped.push({ customer: record.customer, reason: `Unreadable date “${record.lastReply}”` });
        else checked.push({ ...record, daysWaiting: Math.round((today - time) / DAY) });
      }
      trace.push({ node: "dates", from: "fetch", status: skipped.length ? "warn" : "ok", input: { records: input.records }, output: { checked, setAside: skipped },
        log: skipped.length ? `${checked.length} dates read. ${skipped.length} set aside for a person: ${skipped.map((s) => s.customer).join(", ")}.` : `${checked.length} dates read.` });
      const overdue = checked.filter((record) => record.status === "Open" && record.daysWaiting >= 2);
      trace.push({ node: "filter", from: "dates", status: "ok", input: { checked }, output: { overdue, branch: overdue.length ? "overdue" : "none due" },
        log: overdue.length ? `${overdue.length} open ${overdue.length === 1 ? "request" : "requests"} waited 2+ days. Branch: overdue.` : "No open request has waited 2 days. Branch: none due." });
      if (!overdue.length) {
        trace.push({ node: "none", from: "filter", status: "ok", input: { overdue }, output: { reminders: 0 }, log: "Run ends. No reminders needed today." });
        return trace;
      }
      const drafts = overdue.map((record) => ({ to: record.customer, waitedDays: record.daysWaiting,
        draft: `Hi ${record.customer.split(" ")[0]}, I’m following up on your ${record.request}. I’ll update you again within one business day.` }));
      trace.push({ node: "prepare", from: "filter", status: "ok", input: { overdue }, output: { drafts }, log: `${drafts.length} reminder ${drafts.length === 1 ? "draft" : "drafts"} prepared.` });
      trace.push({ node: "queue", from: "prepare", status: "ok", input: { drafts }, output: { awaitingApproval: drafts.length, sent: 0 }, log: `${drafts.length} ${drafts.length === 1 ? "draft" : "drafts"} waiting for approval. Nothing sent.` });
      return trace;
    },
  },
};

const SVG_NS = "http://www.w3.org/2000/svg";
const STATUS_TEXT = { ok: "Success", warn: "Warning", error: "Error", running: "Running", skipped: "Not reached" };

export function setupLab() {
  const shell = byId("lab");
  if (!shell) return null;
  const tabs = [...shell.querySelectorAll("[role=tab]")];
  const scenarioSelect = byId("lab-scenario");
  const canvas = byId("lab-canvas");
  const svg = byId("lab-edges");
  const inspector = byId("inspector");
  const logList = byId("lab-log");
  const stateEl = byId("lab-state");
  const controls = { run: byId("lab-run"), step: byId("lab-step"), pause: byId("lab-pause"), replay: byId("lab-replay"), reset: byId("lab-reset") };

  let wf, nodeEls = new Map(), edgeEls = new Map(), trace = [], records = new Map(), pos = 0, playing = false, paused = false, busy = false, selected = null, token = 0;

  function setState(text, state = "") {
    stateEl.textContent = text;
    stateEl.dataset.state = state;
  }

  function syncControls() {
    const done = trace.length && pos >= trace.length;
    controls.run.disabled = playing && !paused;
    controls.run.textContent = paused ? "Resume" : "Run";
    controls.step.disabled = (playing && !paused) || done || busy;
    controls.pause.disabled = !playing || paused;
    controls.pause.setAttribute("aria-pressed", String(paused));
    controls.replay.disabled = !trace.length;
  }

  function buildCanvas() {
    for (const el of canvas.querySelectorAll(".wnode")) el.remove();
    nodeEls = new Map();
    canvas.style.setProperty("--cols", wf.cols);
    canvas.style.setProperty("--rows", wf.rows);
    for (const node of wf.nodes) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wnode";
      button.dataset.built = String(node.built);
      button.style.gridColumn = node.col;
      button.style.gridRow = node.row;
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `<span class="wtype"></span><span class="wname"></span><span class="wstat"></span>`;
      button.querySelector(".wtype").textContent = node.type;
      button.querySelector(".wname").textContent = node.name;
      button.querySelector(".wstat").textContent = node.built ? "Built" : "Simulated";
      button.setAttribute("aria-label", `${node.name}, ${node.type}, ${node.built ? "built in the n8n file" : "simulated or planned"}`);
      button.addEventListener("click", () => select(node.id));
      canvas.append(button);
      nodeEls.set(node.id, button);
    }
    requestAnimationFrame(drawEdges);
  }

  function drawEdges() {
    svg.replaceChildren();
    edgeEls = new Map();
    const box = canvas.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    for (const [from, to, label] of wf.edges) {
      const a = nodeEls.get(from).getBoundingClientRect();
      const b = nodeEls.get(to).getBoundingClientRect();
      const horizontal = b.left >= a.right - 4;
      let d, mx, my;
      if (horizontal) {
        const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top;
        const x2 = b.left - box.left, y2 = b.top + b.height / 2 - box.top;
        const c = Math.max(24, (x2 - x1) / 2);
        d = `M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`;
        mx = (x1 + x2) / 2; my = (y1 + y2) / 2 - 6;
      } else {
        const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top;
        const x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top;
        const c = Math.max(12, (y2 - y1) / 2);
        d = `M${x1},${y1} C${x1},${y1 + c} ${x2},${y2 - c} ${x2},${y2}`;
        mx = (x1 + x2) / 2 + 8; my = (y1 + y2) / 2 + 3;
      }
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.append(path);
      edgeEls.set(`${from}>${to}`, path);
      if (label) {
        const text = document.createElementNS(SVG_NS, "text");
        text.setAttribute("x", mx);
        text.setAttribute("y", my);
        text.setAttribute("text-anchor", horizontal ? "middle" : "start");
        text.textContent = label;
        svg.append(text);
      }
    }
    // Keep edge colours after a redraw.
    for (const record of trace.slice(0, pos)) {
      if (record.from) edgeEls.get(`${record.from}>${record.node}`)?.classList.add(record.status === "error" ? "fail" : "ok");
    }
  }

  function renderInspector() {
    if (!selected) {
      inspector.innerHTML = '<p class="muted">Select a node to inspect it.</p>';
      return;
    }
    const node = wf.nodes.find((n) => n.id === selected);
    const record = records.get(selected);
    const el = nodeEls.get(selected);
    const status = record ? record.status : el.classList.contains("skipped") ? "skipped" : null;
    inspector.replaceChildren();
    const head = document.createElement("div");
    head.className = "insp-head";
    const h = document.createElement("h3");
    h.textContent = node.name;
    const tag = document.createElement("span");
    tag.className = node.built ? "tag tag-n8n" : "tag";
    tag.textContent = node.built ? "Built in n8n file" : "Simulated or planned";
    head.append(h, tag);
    if (status) {
      const pill = document.createElement("span");
      pill.className = `pill ${status === "ok" ? "success" : status === "warn" ? "review" : status === "error" ? "error" : ""}`;
      pill.textContent = STATUS_TEXT[status];
      head.append(pill);
    }
    const desc = document.createElement("p");
    desc.className = "insp-desc";
    desc.textContent = `${node.type}. ${node.desc}`;
    inspector.append(head, desc);

    const tabBar = document.createElement("div");
    tabBar.className = "insp-tabs";
    tabBar.setAttribute("role", "group");
    tabBar.setAttribute("aria-label", "Data shown");
    const pre = document.createElement("pre");
    const show = (which) => {
      for (const b of tabBar.children) b.setAttribute("aria-selected", String(b.dataset.which === which));
      if (!record) pre.textContent = status === "skipped" ? "This node was not reached in this run." : "Not executed yet. Run or step through the workflow.";
      else pre.textContent = JSON.stringify(which === "input" ? record.input : record.output, null, 2);
    };
    for (const which of ["input", "output"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.which = which;
      b.textContent = which === "input" ? "Input JSON" : "Output JSON";
      b.addEventListener("click", () => show(which));
      tabBar.append(b);
    }
    inspector.append(tabBar, pre);
    show(record ? "output" : "input");
  }

  function select(id) {
    selected = id;
    for (const [key, el] of nodeEls) el.setAttribute("aria-pressed", String(key === id));
    renderInspector();
  }

  function clearRun() {
    token += 1;
    trace = [];
    records = new Map();
    pos = 0;
    playing = paused = busy = false;
    for (const el of nodeEls.values()) {
      el.classList.remove("running", "ok", "warn", "error", "skipped");
      el.querySelector(".wstat").textContent = el.dataset.built === "true" ? "Built" : "Simulated";
    }
    for (const path of edgeEls.values()) path.classList.remove("active", "ok", "fail");
    logList.replaceChildren();
    setState("Ready");
    renderInspector();
    syncControls();
  }

  async function animatePacket(path, mine) {
    if (reduceMotion.matches || !path) return;
    path.classList.add("active");
    const length = path.getTotalLength();
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("r", "4");
    svg.append(dot);
    const start = performance.now();
    const duration = 380;
    await new Promise((resolve) => {
      const frame = (now) => {
        if (mine !== token) { resolve(); return; }
        const t = Math.min(1, (now - start) / duration);
        const p = path.getPointAtLength(length * t);
        dot.setAttribute("cx", p.x);
        dot.setAttribute("cy", p.y);
        if (t < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
    dot.remove();
    path.classList.remove("active");
  }

  async function executeNext() {
    if (pos >= trace.length) return false;
    const mine = token;
    busy = true;
    syncControls();
    const record = trace[pos];
    const edge = record.from ? edgeEls.get(`${record.from}>${record.node}`) : null;
    await animatePacket(edge, mine);
    if (mine !== token) return false;
    const el = nodeEls.get(record.node);
    el.classList.add("running");
    el.querySelector(".wstat").textContent = "Running";
    setState(`Running: ${wf.nodes.find((n) => n.id === record.node).name}`, "running");
    await wait(320);
    if (mine !== token) return false;
    el.classList.remove("running");
    el.classList.add(record.status);
    el.querySelector(".wstat").textContent = STATUS_TEXT[record.status];
    edge?.classList.add(record.status === "error" ? "fail" : "ok");
    records.set(record.node, record);
    const li = document.createElement("li");
    li.dataset.state = record.status;
    const time = document.createElement("time");
    time.textContent = `+${(pos * 0.35 + 0.05).toFixed(2)}s`;
    li.append(time, record.log);
    logList.append(li);
    li.scrollIntoView({ block: "nearest" });
    pos += 1;
    select(record.node);
    busy = false;
    if (pos >= trace.length) finish();
    syncControls();
    return true;
  }

  function finish() {
    playing = paused = false;
    for (const [id, el] of nodeEls) {
      if (!records.has(id)) { el.classList.add("skipped"); el.querySelector(".wstat").textContent = STATUS_TEXT.skipped; }
    }
    const failed = trace.some((r) => r.status === "error");
    const warned = trace.some((r) => r.status === "warn");
    setState(failed ? "Stopped with an error, as designed" : warned ? "Completed with warnings" : "Completed", failed ? "error" : "ok");
    renderInspector();
  }

  function prepare() {
    if (trace.length && pos < trace.length) return;
    clearRun();
    const scenario = wf.scenarios[Number(scenarioSelect.value)];
    trace = wf.run(structuredClone(scenario.input));
  }

  async function play() {
    prepare();
    playing = true;
    paused = false;
    syncControls();
    const mine = token;
    while (playing && !paused && mine === token && pos < trace.length) {
      await executeNext();
      if (pos < trace.length) await wait(180);
    }
    syncControls();
  }

  controls.run.addEventListener("click", () => {
    if (trace.length && pos >= trace.length) clearRun();
    play();
  });
  controls.step.addEventListener("click", async () => {
    if (busy) return;
    if (trace.length && pos >= trace.length) clearRun();
    prepare();
    playing = true;
    paused = true;
    syncControls();
    await executeNext();
    if (pos < trace.length) setState(`Paused after step ${pos} of ${trace.length}`, "running");
    syncControls();
  });
  controls.pause.addEventListener("click", () => {
    paused = true;
    setState(`Paused after step ${pos} of ${trace.length}`, "running");
    syncControls();
  });
  controls.replay.addEventListener("click", () => { clearRun(); play(); });
  controls.reset.addEventListener("click", () => { clearRun(); selected = null; renderInspector(); for (const el of nodeEls.values()) el.setAttribute("aria-pressed", "false"); });

  function load(id) {
    wf = WORKFLOWS[id];
    for (const tab of tabs) {
      const on = tab.dataset.workflow === id;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    }
    byId("lab-stage").setAttribute("aria-labelledby", `tab-${id}`);
    scenarioSelect.replaceChildren(...wf.scenarios.map((s, i) => new Option(s.label, String(i))));
    byId("lab-desc").textContent = wf.desc;
    const files = byId("lab-files");
    files.replaceChildren();
    if (wf.files.length) {
      for (const [href, label] of wf.files) {
        const a = document.createElement("a");
        a.className = "text-link download";
        a.href = href;
        a.setAttribute("download", "");
        a.textContent = label;
        files.append(a);
      }
    } else {
      files.textContent = "Proposed workflow: there is no n8n file for it yet.";
    }
    selected = null;
    buildCanvas();
    clearRun();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => load(tab.dataset.workflow));
    tab.addEventListener("keydown", (event) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!move) return;
      event.preventDefault();
      const next = tabs[(index + move + tabs.length) % tabs.length];
      next.focus();
      load(next.dataset.workflow);
    });
  });
  scenarioSelect.addEventListener("change", () => clearRun());
  if ("ResizeObserver" in window) new ResizeObserver(() => drawEdges()).observe(canvas);
  else window.addEventListener("resize", drawEdges);

  shell.hidden = false;
  load("email");

  return {
    open(id) {
      if (!WORKFLOWS[id]) return;
      load(id);
    },
  };
}

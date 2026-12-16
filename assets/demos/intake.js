import { byId, logLine, resetNodes, wait, writeCell } from "./shared.js";

const SAMPLES = [
  { name: "Ava Cruz", email: " AVA@EXAMPLE.COM ", company: "Fable Studio" },
  { name: "Jules Tan", email: "jules@example.com", company: "Northline Creative" },
  { name: "Mika Reyes", email: "mika@example.com", company: "" },
  { name: "Sam Lee", email: "invalid-email", company: "Daybreak" },
];
const SEED = [{ email: "jules@example.com", name: "Jules Tan", company: "Northline Media", status: "New" }];
const STEP_TIME = 600;
const clean = (value, max) => String(value ?? "").trim().slice(0, max);

export function setupIntake() {
  const pick = byId("intake-sample");
  const fields = { name: byId("intake-name"), email: byId("intake-email"), company: byId("intake-company") };
  const run = byId("intake-run");
  const reset = byId("intake-reset");
  const log = byId("intake-log");
  const sheet = byId("intake-sheet");
  const nodes = [...document.querySelectorAll("#intake-flow .node")];
  let rows = SEED.map((row) => ({ ...row }));
  let busy = false;
  let lastEmail = "";

  function render() {
    sheet.replaceChildren();
    for (const row of rows) {
      const tr = sheet.insertRow();
      if (row.email === lastEmail) tr.className = "changed";
      writeCell(tr, row.email);
      writeCell(tr, row.name || "—");
      writeCell(tr, row.company || "—");
      const pill = document.createElement("span");
      pill.className = row.status === "New" ? "pill success" : "pill review";
      pill.textContent = row.status;
      tr.insertCell().append(pill);
    }
  }

  function loadSample() {
    const sample = SAMPLES[pick.value];
    for (const key of Object.keys(fields)) fields[key].value = sample[key];
    resetNodes(nodes);
    log.replaceChildren();
    byId("intake-inspect").hidden = true;
  }

  function showIo(input, output) {
    byId("intake-in").textContent = JSON.stringify(input, null, 2);
    byId("intake-out").textContent = JSON.stringify(output, null, 2);
    byId("intake-inspect").hidden = false;
  }

  async function step(index, text, state = "ok") {
    nodes[index].classList.add("running");
    await wait(STEP_TIME);
    nodes[index].classList.remove("running");
    nodes[index].classList.add(state === "error" ? "error" : state === "warn" ? "warn" : "done");
    logLine(log, text, state);
  }

  run.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    run.disabled = pick.disabled = true;
    resetNodes(nodes);
    log.replaceChildren();
    byId("intake-inspect").hidden = true;

    const raw = { name: fields.name.value, email: fields.email.value, company: fields.company.value };
    const lead = { name: clean(raw.name, 120), email: clean(raw.email, 254).toLowerCase(), company: clean(raw.company, 120) };
    await step(0, `Form received: ${[raw.name, raw.email, raw.company].map((v) => v || "(blank)").join(", ")}.`);
    await step(1, `Cleaned: email is now “${lead.email || "(blank)"}”.`);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
      await step(2, "Stopped: a valid email is required. In n8n this run fails and shows in the execution list, so nothing bad reaches the sheet.", "error");
      for (const node of nodes.slice(3)) node.classList.add("skipped");
      showIo(raw, { error: "A valid lead email is required.", received: raw.email, sheetChanged: false });
    } else {
      const status = lead.name && lead.company ? "New" : "Needs review";
      await step(2, status === "New" ? "Email format is valid." : "Email is valid, but the name or company is missing, so it is marked Needs review.", status === "New" ? "ok" : "warn");
      const existing = rows.find((row) => row.email === lead.email);
      await step(3, existing ? `Found an existing row for ${lead.email}, so it will be updated.` : "No row with this email yet, so a new row will be added.");
      if (existing) Object.assign(existing, lead, { status });
      else rows.push({ ...lead, status });
      lastEmail = lead.email;
      await step(4, existing ? "Updated the existing row. No duplicate created." : `Added a new row. The sheet now has ${rows.length} leads.`);
      showIo(raw, { action: existing ? "updated" : "appended", row: { ...lead, status }, sheetRows: rows.length });
      render();
    }
    busy = false;
    run.disabled = pick.disabled = false;
  });

  pick.addEventListener("change", loadSample);
  reset.addEventListener("click", () => {
    if (busy) return;
    rows = SEED.map((row) => ({ ...row }));
    lastEmail = "";
    render();
    loadSample();
  });

  loadSample();
  render();
  for (const control of [pick, run, reset, ...Object.values(fields)]) control.disabled = false;
}

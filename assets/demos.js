"use strict";

const byId = (id) => document.getElementById(id);
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (value) => currency.format(value);

function writeCell(row, value) {
  row.insertCell().textContent = value;
}

function csvField(value) {
  const text = String(value);
  // Keep text cells from being evaluated as formulas in spreadsheet programs.
  const safe = /^(?:\s*[=+\-@]|[\t\r\n])/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function downloadCsv(name, rows, statusId) {
  const content = rows.map((row) => row.map(csvField).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  byId(statusId).textContent = `CSV download started: ${name}.`;
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function seedCrm() {
  return Array.from({ length: 300 }, (_, index) => {
    const contact = index >= 270 ? index - 270 : index;
    return [
      index % 2 ? `  contact ${contact} ` : `CONTACT ${contact}`,
      index % 29 === 0 ? "" : `${index % 2 ? " CONTACT" : "contact"}${contact}@example.com `,
      `Sample Company ${contact % 17}`,
    ];
  });
}

function setupCrm() {
  const preview = byId("records");
  const status = byId("stats");
  let records = seedCrm();
  let removed = 0;
  let cleaned = false;

  function render() {
    preview.replaceChildren();
    for (const record of records.slice(0, 12)) {
      const row = preview.insertRow();
      for (const value of record) writeCell(row, value || "Missing");
      const badge = document.createElement("span");
      const hasEmail = Boolean(record[1].trim());
      badge.className = hasEmail && cleaned ? "pill success" : hasEmail ? "pill" : "pill review";
      badge.textContent = hasEmail ? (cleaned ? "Cleaned" : "Raw") : "Needs email";
      row.insertCell().append(badge);
    }
    const missing = records.filter((record) => !record[1].trim()).length;
    status.dataset.state = cleaned ? "success" : "ready";
    status.textContent = `${cleaned ? "Cleanup complete · " : ""}${records.length} records · ${missing} missing emails · ${removed} duplicates removed`;
  }

  byId("clean").addEventListener("click", () => {
    const seen = new Set();
    const before = records.length;
    records = records.map(([name, email, company]) => [
      name.trim().toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()),
      email.trim().toLowerCase(),
      company.trim(),
    ]).filter(([, email]) => {
      if (!email) return true;
      if (seen.has(email)) return false;
      seen.add(email);
      return true;
    });
    removed += before - records.length;
    cleaned = true;
    byId("crm-export-status").textContent = "";
    render();
  });

  byId("reset").addEventListener("click", () => {
    records = seedCrm();
    removed = 0;
    cleaned = false;
    byId("crm-export-status").textContent = "";
    render();
  });

  byId("export").addEventListener("click", () => {
    downloadCsv("crm-records.csv", [["Name", "Email", "Company"], ...records], "crm-export-status");
  });

  render();
}

const stages = ["New", "Contacted", "Proposal", "Won", "Lost"];
const leadKey = "ard-leads-v1";

function seedLeads() {
  return [
    { name: "Demo Agency A", value: 150, status: "New" },
    { name: "Demo Agency B", value: 250, status: "Contacted" },
    { name: "Demo Agency C", value: 65, status: "Won" },
  ];
}

function setupLeads() {
  const form = byId("leadform");
  const company = byId("company");
  const value = byId("value");
  const rows = byId("leads");
  const storageNote = byId("storage-note");
  let leads = seedLeads();

  try {
    const stored = JSON.parse(localStorage.getItem(leadKey));
    if (Array.isArray(stored)) {
      leads = stored.filter((lead) => lead && typeof lead.name === "string"
        && Number.isFinite(lead.value) && stages.includes(lead.status));
    }
  } catch {
    // The next edit can save valid data if an older value was malformed.
  }

  function save() {
    byId("lead-export-status").textContent = "";
    try {
      localStorage.setItem(leadKey, JSON.stringify(leads));
      storageNote.hidden = true;
    } catch {
      storageNote.hidden = false;
    }
  }

  function updateTotals() {
    let open = 0;
    let won = 0;
    for (const lead of leads) {
      if (lead.status === "Won") won += lead.value;
      else if (lead.status !== "Lost") open += lead.value;
    }
    byId("pipeline").textContent = `${leads.length} prospects · Open pipeline ${money(open)} · Won ${money(won)}`;
  }

  function render() {
    rows.replaceChildren();
    for (const [index, lead] of leads.entries()) {
      const row = rows.insertRow();
      writeCell(row, lead.name);
      writeCell(row, money(lead.value));

      const select = document.createElement("select");
      select.className = "stage";
      select.dataset.stage = lead.status;
      select.setAttribute("aria-label", `Status for ${lead.name}`);
      for (const stage of stages) select.add(new Option(stage, stage));
      select.value = lead.status;
      select.addEventListener("change", () => {
        lead.status = select.value;
        select.dataset.stage = lead.status;
        save();
        updateTotals();
      });
      row.insertCell().append(select);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${lead.name}`);
      remove.addEventListener("click", () => {
        leads.splice(index, 1);
        save();
        render();
        const next = rows.rows[Math.min(index, rows.rows.length - 1)]?.querySelector("button");
        (next ?? company).focus();
      });
      row.insertCell().append(remove);
    }
    updateTotals();
  }

  company.addEventListener("input", () => company.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = company.value.trim();
    if (!name) {
      company.setCustomValidity("Enter a company name.");
      company.reportValidity();
      return;
    }
    leads.push({ name, value: value.valueAsNumber, status: "New" });
    save();
    form.reset();
    render();
    company.focus();
  });

  byId("leadreset").addEventListener("click", () => {
    leads = seedLeads();
    save();
    render();
  });

  byId("leadexport").addEventListener("click", () => {
    downloadCsv("pipeline.csv", [
      ["Company", "Value", "Status"],
      ...leads.map(({ name, value, status }) => [name, value, status]),
    ], "lead-export-status");
  });

  render();
}

function setupReporting() {
  const months = [
    ["October", 4200, 2800],
    ["November", 5100, 3100],
    ["December", 6300, 3500],
  ];
  const maximumRevenue = Math.max(...months.map(([, revenue]) => revenue));
  const period = byId("period");
  const bars = byId("bars");
  const selected = () => period.value === "all" ? months : [months[Number(period.value)]];

  function render() {
    const rows = selected();
    const revenue = rows.reduce((total, [, amount]) => total + amount, 0);
    const expenses = rows.reduce((total, [, , amount]) => total + amount, 0);
    const profit = revenue - expenses;
    const margin = (profit / revenue * 100).toFixed(1);
    byId("report").textContent = `Revenue ${money(revenue)} · Expenses ${money(expenses)} · Profit ${money(profit)} · Margin ${margin}%`;

    bars.replaceChildren();
    for (const [month, amount] of rows) {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = `${month} · ${money(amount)}`;
      const track = document.createElement("div");
      track.className = "revenue-track";
      track.setAttribute("aria-hidden", "true");
      const bar = document.createElement("div");
      bar.className = "revenue-bar";
      bar.style.inlineSize = `${amount / maximumRevenue * 100}%`;
      track.append(bar);
      item.append(label, track);
      bars.append(item);
    }
  }

  period.addEventListener("change", () => {
    byId("report-export-status").textContent = "";
    render();
  });
  byId("reportexport").addEventListener("click", () => {
    downloadCsv("report.csv", [
      ["Month", "Revenue", "Expenses", "Profit"],
      ...selected().map(([month, revenue, expenses]) => [month, revenue, expenses, revenue - expenses]),
    ], "report-export-status");
  });

  render();
}

function setupTriage() {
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

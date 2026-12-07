import { byId, downloadCsv, money, writeCell } from "./shared.js";

const stages = ["New", "Contacted", "Proposal", "Won", "Lost"];
const leadKey = "ard-leads-v1";

function seedLeads() {
  return [
    { name: "Demo Agency A", value: 150, status: "New" },
    { name: "Demo Agency B", value: 250, status: "Contacted" },
    { name: "Demo Agency C", value: 65, status: "Won" },
  ];
}

export function setupLeads() {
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

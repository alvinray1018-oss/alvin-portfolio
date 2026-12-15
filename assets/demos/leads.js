import { byId, downloadCsv, money } from "./shared.js";

const stages = ["New", "Contacted", "Proposal", "Won", "Lost"];
const leadKey = "ard-leads-v2";

function isoDay(offset = 0) {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
}

function seedLeads() {
  return [
    { name: "Brightside Dental", contact: "Grace Lim", value: 1200, status: "New", next: isoDay(0) },
    { name: "Northline Builders", contact: "Paul Ramos", value: 2500, status: "Contacted", next: isoDay(-1) },
    { name: "Oak & Ivy Studio", contact: "Lena Cho", value: 1800, status: "Proposal", next: isoDay(3) },
    { name: "Harbor Home Services", contact: "Dan Cole", value: 950, status: "Won", next: "" },
  ];
}

const isOpen = (lead) => lead.status !== "Won" && lead.status !== "Lost";
const isDue = (lead) => isOpen(lead) && lead.next && lead.next <= isoDay(0);
const validDate = (value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value);

export function setupLeads() {
  const form = byId("leadform");
  const company = byId("company");
  const contact = byId("lead-contact");
  const value = byId("value");
  const nextDate = byId("followup-date");
  const rows = byId("leads");
  const storageNote = byId("storage-note");
  let leads = seedLeads();

  try {
    const stored = JSON.parse(localStorage.getItem(leadKey));
    if (Array.isArray(stored)) {
      leads = stored.filter((lead) => lead && typeof lead.name === "string" && typeof lead.contact === "string"
        && Number.isFinite(lead.value) && stages.includes(lead.status) && typeof lead.next === "string" && validDate(lead.next));
    }
  } catch {
    // A malformed saved value is replaced on the next change.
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
    const due = leads.filter(isDue).length;
    byId("pipeline").textContent = `${leads.length} leads. Open pipeline ${money(open)}. Won ${money(won)}. ${due === 1 ? "1 follow-up is due" : `${due} follow-ups are due`}.`;
    byId("pipeline").dataset.state = due ? "" : "success";
    const summary = byId("stage-summary");
    summary.replaceChildren(...stages.map((stage) => {
      const item = document.createElement("li");
      item.dataset.stage = stage;
      const count = document.createElement("b");
      count.textContent = leads.filter((lead) => lead.status === stage).length;
      item.append(count, ` ${stage}`);
      return item;
    }));
  }

  function render() {
    rows.replaceChildren();
    for (const [index, lead] of leads.entries()) {
      const row = rows.insertRow();
      if (isDue(lead)) row.className = "due";

      const who = row.insertCell();
      const name = document.createElement("b");
      name.textContent = lead.name;
      const person = document.createElement("span");
      person.textContent = lead.contact || "No contact yet";
      who.append(name, person);

      row.insertCell().textContent = money(lead.value);

      const select = document.createElement("select");
      select.className = "stage";
      select.dataset.stage = lead.status;
      select.setAttribute("aria-label", `Stage for ${lead.name}`);
      for (const stage of stages) select.add(new Option(stage, stage));
      select.value = lead.status;
      select.addEventListener("change", () => {
        lead.status = select.value;
        save();
        render();
      });
      row.insertCell().append(select);

      const when = row.insertCell();
      const date = document.createElement("input");
      date.type = "date";
      date.value = lead.next;
      date.className = "date-cell";
      date.setAttribute("aria-label", `Next follow-up for ${lead.name}`);
      date.addEventListener("change", () => {
        if (!validDate(date.value)) return;
        lead.next = date.value;
        save();
        render();
      });
      when.append(date);
      if (isDue(lead)) {
        const flag = document.createElement("span");
        flag.className = "pill review";
        flag.textContent = lead.next < isoDay(0) ? "Overdue" : "Due today";
        when.append(flag);
      }

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button small";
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
    leads.push({ name, contact: contact.value.trim(), value: value.valueAsNumber, status: "New", next: validDate(nextDate.value) ? nextDate.value : "" });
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
      ["Company", "Contact", "Value", "Stage", "Next follow-up"],
      ...leads.map(({ name, contact, value, status, next }) => [name, contact, value, status, next]),
    ], "lead-export-status");
  });

  render();
}

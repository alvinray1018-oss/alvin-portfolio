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
  const board = byId("kanban");
  const storageNote = byId("storage-note");
  const search = byId("lead-search");
  const filter = byId("lead-filter");
  const submit = byId("lead-submit");
  const cancel = byId("lead-cancel");
  const legend = byId("lead-legend");
  let leads = seedLeads();
  let editing = null;
  let dragged = null;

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
    let lost = 0;
    for (const lead of leads) {
      if (lead.status === "Won") won += lead.value;
      else if (lead.status === "Lost") lost += lead.value;
      else open += lead.value;
    }
    const due = leads.filter(isDue).length;
    const pipeline = byId("pipeline");
    pipeline.textContent = `${leads.length} leads. Open pipeline ${money(open)}. Won ${money(won)}. Lost ${money(lost)}. ${due === 1 ? "1 follow-up is due" : `${due} follow-ups are due`}.`;
    pipeline.dataset.state = due ? "" : "success";
  }

  function stopEditing() {
    editing = null;
    form.reset();
    legend.textContent = "Add a fictional lead";
    submit.textContent = "Add lead";
    cancel.hidden = true;
  }

  function startEditing(lead) {
    editing = lead;
    company.value = lead.name;
    contact.value = lead.contact;
    value.value = lead.value;
    nextDate.value = lead.next;
    legend.textContent = `Editing ${lead.name}`;
    submit.textContent = "Save changes";
    cancel.hidden = false;
    form.scrollIntoView({ block: "nearest" });
    company.focus();
  }

  function moveLead(lead, stage) {
    if (!stages.includes(stage) || lead.status === stage) return;
    lead.status = stage;
    save();
    render();
  }

  function matches(lead) {
    const term = search.value.trim().toLowerCase();
    if (term && !`${lead.name} ${lead.contact}`.toLowerCase().includes(term)) return false;
    if (filter.value === "due") return isDue(lead);
    if (filter.value === "open") return isOpen(lead);
    return true;
  }

  function card(lead) {
    const item = document.createElement("li");
    item.className = isDue(lead) ? "kcard due" : "kcard";
    item.draggable = true;
    item.addEventListener("dragstart", (event) => {
      dragged = lead;
      item.classList.add("dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", lead.name);
    });
    item.addEventListener("dragend", () => { item.classList.remove("dragging"); dragged = null; });

    const name = document.createElement("b");
    name.textContent = lead.name;
    const meta = document.createElement("div");
    meta.className = "meta";
    const person = document.createElement("span");
    person.textContent = lead.contact || "No contact yet";
    const amount = document.createElement("strong");
    amount.textContent = money(lead.value);
    meta.append(person, amount);

    const stage = document.createElement("select");
    stage.setAttribute("aria-label", `Stage for ${lead.name}`);
    for (const s of stages) stage.add(new Option(s, s));
    stage.value = lead.status;
    stage.addEventListener("change", () => {
      moveLead(lead, stage.value);
      board.querySelector(`select[aria-label="Stage for ${CSS.escape(lead.name)}"]`)?.focus();
    });

    const date = document.createElement("input");
    date.type = "date";
    date.value = lead.next;
    date.setAttribute("aria-label", `Next follow-up for ${lead.name}`);
    date.addEventListener("change", () => {
      if (!validDate(date.value)) return;
      lead.next = date.value;
      save();
      render();
    });

    item.append(name, meta, stage, date);
    if (isDue(lead)) {
      const flag = document.createElement("span");
      flag.className = "pill review";
      flag.textContent = lead.next < isoDay(0) ? "Overdue" : "Due today";
      item.append(flag);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "button small";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${lead.name}`);
    edit.addEventListener("click", () => startEditing(lead));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button small danger";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", `Delete ${lead.name}`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`Delete ${lead.name} from the sample pipeline?`)) return;
      leads.splice(leads.indexOf(lead), 1);
      if (editing === lead) stopEditing();
      save();
      render();
      company.focus();
    });
    actions.append(edit, remove);
    item.append(actions);
    return item;
  }

  function render() {
    board.replaceChildren(...stages.map((stage) => {
      const column = document.createElement("section");
      column.className = "kcol";
      column.dataset.stage = stage;
      column.setAttribute("aria-label", `${stage} column`);
      const inStage = leads.filter((lead) => lead.status === stage);
      const shown = inStage.filter(matches);
      const head = document.createElement("h4");
      head.className = "kcol-head";
      const total = document.createElement("span");
      total.textContent = `${inStage.length}, ${money(inStage.reduce((sum, lead) => sum + lead.value, 0))}`;
      head.append(stage, total);
      const list = document.createElement("ul");
      list.style.cssText = "list-style:none;display:grid;gap:.4rem;margin:0;padding:0";
      list.append(...shown.map(card));
      column.append(head, list);
      if (!shown.length) {
        const empty = document.createElement("p");
        empty.className = "kempty";
        empty.textContent = inStage.length ? "No matches" : "Drop a lead here";
        column.append(empty);
      }
      column.addEventListener("dragover", (event) => { if (dragged) { event.preventDefault(); column.classList.add("drop"); } });
      column.addEventListener("dragleave", () => column.classList.remove("drop"));
      column.addEventListener("drop", (event) => {
        event.preventDefault();
        column.classList.remove("drop");
        if (dragged) moveLead(dragged, stage);
      });
      return column;
    }));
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
    if (!Number.isFinite(value.valueAsNumber) || value.valueAsNumber < 0) {
      value.setCustomValidity("Enter a value of 0 or more.");
      value.reportValidity();
      return;
    }
    const details = { name, contact: contact.value.trim(), value: value.valueAsNumber, next: validDate(nextDate.value) ? nextDate.value : "" };
    if (editing) Object.assign(editing, details);
    else leads.push({ ...details, status: "New" });
    save();
    stopEditing();
    render();
    company.focus();
  });
  value.addEventListener("input", () => value.setCustomValidity(""));
  cancel.addEventListener("click", () => { stopEditing(); company.focus(); });
  search.addEventListener("input", render);
  filter.addEventListener("change", render);

  byId("leadreset").addEventListener("click", () => {
    leads = seedLeads();
    stopEditing();
    search.value = "";
    filter.value = "all";
    save();
    render();
  });

  byId("leadexport").addEventListener("click", () => {
    downloadCsv("pipeline.csv", [
      ["Company", "Contact", "Value", "Stage", "Next follow-up"],
      ...leads.map(({ name, contact: person, value: amount, status, next }) => [name, person, amount, status, next]),
    ], "lead-export-status");
  });

  render();
  for (const id of ["lead-fields", "leadexport", "leadreset"]) byId(id).disabled = false;
}

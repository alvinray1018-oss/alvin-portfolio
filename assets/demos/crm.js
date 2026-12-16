import { byId, downloadCsv, wait, writeCell } from "./shared.js";

const SEED_SIZE = 300;

function seedCrm() {
  return Array.from({ length: SEED_SIZE }, (_, index) => {
    const contact = index >= 270 ? index - 270 : index;
    return [
      index % 2 ? `  contact ${contact} ` : `CONTACT ${contact}`,
      index % 29 === 0 ? "" : `${index % 2 ? " CONTACT" : "contact"}${contact}@example.com `,
      `Sample Company ${contact % 17}`,
    ];
  });
}

const titleCase = (text) => text.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

/* The cleanup itself: format first, then keep the first record per email. */
export function cleanRecords(records) {
  const seen = new Set();
  const formatted = records.map(([name, email, company]) => [titleCase(name), email.trim().toLowerCase(), company.trim()]);
  const kept = formatted.filter(([, email]) => {
    if (!email) return true;
    if (seen.has(email)) return false;
    seen.add(email);
    return true;
  });
  return { records: kept, removed: formatted.length - kept.length };
}

export function setupCrm() {
  const preview = byId("records");
  const status = byId("stats");
  const statRow = byId("crm-statrow");
  const steps = [...document.querySelectorAll("#crm-steps li")];
  const search = byId("crm-search");
  const filter = byId("crm-filter");
  const caption = byId("crm-caption");
  const sortButtons = [...document.querySelectorAll("#crm-cleanup .sort")];
  let records = seedCrm();
  let startCount = records.length;
  let removed = 0;
  let cleaned = false;
  let busy = false;
  let sort = null; // [column, direction]

  function visibleRecords() {
    const term = search.value.trim().toLowerCase();
    let list = records.filter((record) => {
      const hasEmail = Boolean(record[1].trim());
      if (filter.value === "missing" && hasEmail) return false;
      if (filter.value === "ok" && !hasEmail) return false;
      return !term || record.some((value) => value.toLowerCase().includes(term));
    });
    if (sort) {
      const [column, direction] = sort;
      list = [...list].sort((a, b) => a[column].trim().localeCompare(b[column].trim(), "en", { numeric: true }) * direction);
    }
    return list;
  }

  function stat(label, value, note) {
    const div = document.createElement("div");
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    if (note) { const small = document.createElement("small"); small.textContent = ` ${note}`; dd.append(small); }
    div.append(dt, dd);
    return div;
  }

  function render() {
    const list = visibleRecords();
    preview.replaceChildren();
    for (const record of list.slice(0, 12)) {
      const row = preview.insertRow();
      for (const value of record) writeCell(row, value || "Missing");
      const badge = document.createElement("span");
      const hasEmail = Boolean(record[1].trim());
      badge.className = hasEmail && cleaned ? "pill success" : hasEmail ? "pill" : "pill review";
      badge.textContent = hasEmail ? (cleaned ? "Cleaned" : "Raw") : "Needs email";
      row.insertCell().append(badge);
    }
    if (!list.length) {
      const row = preview.insertRow();
      row.className = "empty";
      const cell = row.insertCell();
      cell.colSpan = 4;
      cell.textContent = "No records match.";
    }
    caption.textContent = `Showing ${Math.min(12, list.length)} of ${list.length} matching records. The CSV includes every row.`;
    const missing = records.filter((record) => !record[1].trim()).length;
    status.dataset.state = cleaned ? "success" : "ready";
    status.textContent = cleaned
      ? `Cleanup complete. Before: ${startCount} records. After: ${records.length} records, ${removed} duplicates removed, ${missing} flagged for a missing email.`
      : `${records.length} raw records. ${missing} have no email. Run the cleanup to fix formatting and remove duplicates.`;
    statRow.replaceChildren(
      stat("Records before", startCount),
      stat("Records now", records.length),
      stat("Duplicates removed", removed),
      stat("Missing email", missing),
    );
  }

  function setSort(column) {
    const direction = sort && sort[0] === column ? -sort[1] : 1;
    sort = [column, direction];
    for (const button of sortButtons) {
      const th = button.closest("th");
      th.setAttribute("aria-sort", Number(button.dataset.sort) === column ? (direction === 1 ? "ascending" : "descending") : "none");
    }
    render();
  }

  byId("clean").addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    byId("clean").disabled = true;
    byId("crm-export-status").textContent = "";
    for (const step of steps) step.className = "";
    for (const step of steps) {
      step.classList.add("running");
      await wait(260);
      step.classList.replace("running", "done");
    }
    const before = records.length;
    const result = cleanRecords(records);
    records = result.records;
    removed += before - records.length;
    cleaned = true;
    busy = false;
    byId("clean").disabled = false;
    render();
  });

  byId("reset").addEventListener("click", () => {
    records = seedCrm();
    startCount = records.length;
    removed = 0;
    cleaned = false;
    sort = null;
    search.value = "";
    filter.value = "all";
    for (const button of sortButtons) button.closest("th").setAttribute("aria-sort", "none");
    for (const step of steps) step.className = "";
    byId("crm-export-status").textContent = "";
    render();
  });

  byId("export").addEventListener("click", () => {
    downloadCsv("crm-records.csv", [["Name", "Email", "Company"], ...records], "crm-export-status");
  });

  byId("crm-add").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = byId("crm-add-name").value.slice(0, 80);
    const email = byId("crm-add-email").value.slice(0, 120);
    const company = byId("crm-add-company").value.slice(0, 80);
    if (!name.trim() && !email.trim()) {
      byId("crm-add-name").setCustomValidity("Enter a name or an email.");
      byId("crm-add-name").reportValidity();
      return;
    }
    records.unshift([name, email, company]);
    startCount += 1;
    cleaned = false;
    for (const step of steps) step.className = "";
    event.target.reset();
    search.value = "";
    filter.value = "all";
    sort = null;
    render();
    status.textContent = `Added. ${status.textContent} Your record is at the top; run the cleanup to see it fixed.`;
  });
  byId("crm-add-name").addEventListener("input", (event) => event.target.setCustomValidity(""));

  search.addEventListener("input", render);
  filter.addEventListener("change", render);
  for (const button of sortButtons) button.addEventListener("click", () => setSort(Number(button.dataset.sort)));

  render();
  for (const id of ["clean", "reset", "export", "crm-search", "crm-filter", "crm-add-fields"]) byId(id).disabled = false;
}

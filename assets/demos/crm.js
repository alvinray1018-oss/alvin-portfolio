import { byId, downloadCsv, writeCell } from "./shared.js";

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

export function setupCrm() {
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
    status.textContent = cleaned
      ? `Cleanup complete. Before: 300 records. After: ${records.length} records, ${removed} duplicates removed, ${missing} flagged for a missing email.`
      : `${records.length} raw records. ${missing} have no email. Run the cleanup to fix formatting and remove duplicates.`;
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

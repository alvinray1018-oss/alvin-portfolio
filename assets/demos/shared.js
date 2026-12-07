export const byId = (id) => document.getElementById(id);
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (value) => currency.format(value);

export function writeCell(row, value) {
  row.insertCell().textContent = value;
}

function csvField(value) {
  const text = String(value);
  // Keep text cells from being evaluated as formulas in spreadsheet programs.
  const safe = /^(?:\s*[=+\-@]|[\t\r\n])/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function downloadCsv(name, rows, statusId) {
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

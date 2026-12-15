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

export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduceMotion.matches ? 0 : ms));

/* Workflow nodes: clear every run state. */
export function resetNodes(nodes) {
  for (const node of nodes) node.classList.remove("running", "done", "error", "warn", "skipped");
}

/* Add one line to a run log. state: "ok", "warn" or "error". */
export function logLine(list, text, state = "ok") {
  const line = document.createElement("li");
  line.dataset.state = state;
  line.textContent = text;
  list.append(line);
}

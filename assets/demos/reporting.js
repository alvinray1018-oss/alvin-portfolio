import { byId, downloadCsv, money } from "./shared.js";

export function setupReporting() {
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

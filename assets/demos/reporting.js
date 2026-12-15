import { byId, downloadCsv, money } from "./shared.js";

/* Fictional monthly figures for a small service business. */
const MONTHS = [
  ["July", 3800, 2600],
  ["August", 4000, 2700],
  ["September", 3900, 2750],
  ["October", 4200, 2800],
  ["November", 5100, 3100],
  ["December", 6300, 3500],
];

const pct = (value) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(1)}%`;

export function setupReporting() {
  const top = Math.max(...MONTHS.map(([, revenue]) => revenue));
  const period = byId("period");
  const bars = byId("bars");
  const kpis = byId("report");
  const compare = byId("report-compare");
  const selected = () => period.value === "all" ? MONTHS : [MONTHS[Number(period.value)]];

  function kpi(label, value) {
    const box = document.createElement("div");
    const term = document.createElement("span");
    term.textContent = label;
    const amount = document.createElement("b");
    amount.textContent = value;
    box.append(term, amount);
    return box;
  }

  function render() {
    const rows = selected();
    const revenue = rows.reduce((sum, [, amount]) => sum + amount, 0);
    const expenses = rows.reduce((sum, [, , amount]) => sum + amount, 0);
    const profit = revenue - expenses;
    kpis.replaceChildren(
      kpi("Revenue", money(revenue)),
      kpi("Expenses", money(expenses)),
      kpi("Profit", money(profit)),
      kpi("Margin", `${(profit / revenue * 100).toFixed(1)}%`),
    );

    const index = Number(period.value);
    if (period.value === "all") {
      const [first, last] = [MONTHS[0], MONTHS.at(-1)];
      compare.textContent = `Revenue grew from ${money(first[1])} in ${first[0]} to ${money(last[1])} in ${last[0]}.`;
    } else if (index === 0) {
      compare.textContent = "July is the first month in this sample, so there is no earlier month to compare.";
    } else {
      const [, prevRevenue, prevExpenses] = MONTHS[index - 1];
      const [month, nowRevenue, nowExpenses] = MONTHS[index];
      const prevProfit = prevRevenue - prevExpenses;
      const nowProfit = nowRevenue - nowExpenses;
      compare.textContent = `Compared with ${MONTHS[index - 1][0]}, ${month} revenue changed ${pct((nowRevenue - prevRevenue) / prevRevenue * 100)} and profit changed ${pct((nowProfit - prevProfit) / prevProfit * 100)}.`;
    }

    bars.replaceChildren();
    for (const [month, rev, exp] of rows) {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = `${month}: revenue ${money(rev)}, expenses ${money(exp)}, profit ${money(rev - exp)}`;
      const tracks = document.createElement("div");
      tracks.className = "bar-pair";
      tracks.setAttribute("aria-hidden", "true");
      for (const [kind, amount] of [["rev", rev], ["exp", exp]]) {
        const track = document.createElement("div");
        track.className = "bar-track";
        const bar = document.createElement("div");
        bar.className = `bar bar-${kind}`;
        bar.style.inlineSize = `${amount / top * 100}%`;
        track.append(bar);
        tracks.append(track);
      }
      item.append(label, tracks);
      bars.append(item);
    }
  }

  period.addEventListener("change", () => {
    byId("report-export-status").textContent = "";
    render();
  });
  byId("reportexport").addEventListener("click", () => {
    downloadCsv("monthly-report.csv", [
      ["Month", "Revenue", "Expenses", "Profit", "Margin %"],
      ...selected().map(([month, revenue, expenses]) => [month, revenue, expenses, revenue - expenses, ((revenue - expenses) / revenue * 100).toFixed(1)]),
    ], "report-export-status");
  });

  render();
}

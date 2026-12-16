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
const margin = (revenue, expenses) => `${((revenue - expenses) / revenue * 100).toFixed(1)}%`;
const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(name, attrs = {}) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  return el;
}

export function setupReporting() {
  const from = byId("period-from");
  const to = byId("period-to");
  const kpis = byId("report");
  const compare = byId("report-compare");
  const chart = byId("report-chart");
  const tip = byId("chart-tip");
  const table = byId("report-table");

  for (const [index, [month]] of MONTHS.entries()) {
    from.add(new Option(month, String(index)));
    to.add(new Option(month, String(index)));
  }
  from.value = "0";
  to.value = String(MONTHS.length - 1);

  const range = () => {
    const a = Number(from.value);
    const b = Number(to.value);
    return [Math.min(a, b), Math.max(a, b)];
  };
  const selected = () => { const [a, b] = range(); return MONTHS.slice(a, b + 1); };

  function kpi(label, value) {
    const box = document.createElement("div");
    const term = document.createElement("span");
    term.textContent = label;
    const amount = document.createElement("b");
    amount.textContent = value;
    box.append(term, amount);
    return box;
  }

  function describe([month, rev, exp]) {
    return `${month}: revenue ${money(rev)}, expenses ${money(exp)}, profit ${money(rev - exp)}, margin ${margin(rev, exp)}.`;
  }

  function drawChart(rows) {
    const W = 560, H = 230, padL = 46, padB = 26, padT = 10;
    const top = Math.max(...MONTHS.map(([, rev]) => rev));
    const scale = (v) => (H - padB - padT) * (v / top);
    const slot = (W - padL) / rows.length;
    const barW = Math.min(34, slot / 3);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Revenue and expenses for ${rows.length} months. The table below lists the same figures.` });
    const grid = svgEl("g", { class: "grid" });
    for (let i = 0; i <= 4; i++) {
      const value = top / 4 * i;
      const y = H - padB - scale(value);
      grid.append(svgEl("line", { x1: padL, x2: W, y1: y, y2: y }));
      const label = svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end" });
      label.textContent = `$${Math.round(value / 100) / 10}k`;
      grid.append(label);
    }
    svg.append(grid);
    const points = [];
    rows.forEach((row, i) => {
      const [month, rev, exp] = row;
      const x0 = padL + slot * i;
      const cx = x0 + slot / 2;
      const group = svgEl("g", { class: "month", tabindex: "0", role: "img", "aria-label": describe(row) });
      group.append(svgEl("rect", { class: "hit", x: x0 + 2, y: padT, width: slot - 4, height: H - padB - padT, rx: 4 }));
      group.append(svgEl("rect", { class: "bar bar-rev", x: cx - barW - 2, y: H - padB - scale(rev), width: barW, height: scale(rev), rx: 3 }));
      group.append(svgEl("rect", { class: "bar bar-exp", x: cx + 2, y: H - padB - scale(exp), width: barW, height: scale(exp), rx: 3 }));
      const label = svgEl("text", { class: "xlab", x: cx, y: H - 8, "text-anchor": "middle" });
      label.textContent = month.slice(0, 3);
      group.append(label);
      const showTip = () => { tip.textContent = describe(row); };
      group.addEventListener("mouseenter", showTip);
      group.addEventListener("focus", showTip);
      group.addEventListener("click", showTip);
      svg.append(group);
      points.push([cx, H - padB - scale(rev - exp)]);
    });
    if (points.length > 1) svg.append(svgEl("polyline", { class: "profit-line", points: points.map((p) => p.join(",")).join(" ") }));
    for (const [x, y] of points) svg.append(svgEl("circle", { class: "profit-dot", cx: x, cy: y, r: 3.5 }));
    chart.replaceChildren(svg);
  }

  function render() {
    const rows = selected();
    const [a, b] = range();
    const revenue = rows.reduce((sum, [, amount]) => sum + amount, 0);
    const expenses = rows.reduce((sum, [, , amount]) => sum + amount, 0);
    const profit = revenue - expenses;
    kpis.replaceChildren(
      kpi("Revenue", money(revenue)),
      kpi("Expenses", money(expenses)),
      kpi("Profit", money(profit)),
      kpi("Profit margin", `${(profit / revenue * 100).toFixed(1)}%`),
    );

    if (a === b) {
      if (a === 0) compare.textContent = "July is the first month in this sample, so there is no earlier month to compare.";
      else {
        const [, prevRevenue, prevExpenses] = MONTHS[a - 1];
        const [month, nowRevenue, nowExpenses] = MONTHS[a];
        compare.textContent = `Compared with ${MONTHS[a - 1][0]}, ${month} revenue changed ${pct((nowRevenue - prevRevenue) / prevRevenue * 100)} and profit changed ${pct(((nowRevenue - nowExpenses) - (prevRevenue - prevExpenses)) / (prevRevenue - prevExpenses) * 100)}.`;
      }
    } else {
      const first = rows[0];
      const last = rows.at(-1);
      compare.textContent = `Revenue went from ${money(first[1])} in ${first[0]} to ${money(last[1])} in ${last[0]} (${pct((last[1] - first[1]) / first[1] * 100)}). Best month for profit: ${rows.reduce((best, row) => (row[1] - row[2] > best[1] - best[2] ? row : best))[0]}.`;
    }

    drawChart(rows);
    tip.textContent = "Hover, tap or focus a month for its figures.";
    table.replaceChildren(...rows.map(([month, rev, exp]) => {
      const tr = document.createElement("tr");
      for (const value of [month, money(rev), money(exp), money(rev - exp), margin(rev, exp)]) tr.insertCell().textContent = value;
      return tr;
    }));
  }

  for (const select of [from, to]) select.addEventListener("change", () => {
    byId("report-export-status").textContent = "";
    render();
  });
  byId("reportreset").addEventListener("click", () => {
    from.value = "0";
    to.value = String(MONTHS.length - 1);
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
  for (const id of ["period-from", "period-to", "reportexport", "reportreset"]) byId(id).disabled = false;
}

/* Small helper for the services preview. */
export const SAMPLE_MONTHS = MONTHS;

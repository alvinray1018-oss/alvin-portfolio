import { byId } from "./shared.js";
import { classifyEmail } from "./triage.js?v=premium-2";

/* One messy week of customer messages, as a small team might keep it. Fictional. */
const RAW = [
  { name: "  maria SANTOS", email: "Maria.Santos@Example.com ", message: "Order arrived damaged, need a replacement", days: 3 },
  { name: "kevin lee ", email: "kevin.lee@example.com", message: "can you send the invoice for november?", days: 1 },
  { name: "Maria Santos", email: "maria.santos@example.com", message: "following up on my damaged order!!", days: 3 },
  { name: "DANA CRUZ", email: "", message: "Cant sign in to the portal since monday", days: 4 },
  { name: "ben ortiz", email: " BEN.ORTIZ@example.com", message: "interested in your monthly pricing", days: 0 },
  { name: "Aisha  Khan", email: "aisha.khan@example", message: "can we reschedule thursday's call", days: 2 },
];
const FOLLOW_UP_AFTER = 2;

const titleCase = (text) => text.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/* The organized version: cleaned, merged by email, categorized, follow-ups flagged. */
export function organize(rows) {
  const byEmail = new Map();
  const out = [];
  let merged = 0;
  for (const row of rows) {
    const email = row.email.trim().toLowerCase();
    const record = {
      name: titleCase(row.name),
      email,
      category: classifyEmail(row.message).category,
      days: row.days,
      issue: !email ? "Missing email" : !validEmail(email) ? "Invalid email" : "",
    };
    if (email && byEmail.has(email)) { merged += 1; continue; }
    if (email) byEmail.set(email, record);
    out.push(record);
  }
  const due = out.filter((record) => record.days >= FOLLOW_UP_AFTER).length;
  const issues = out.filter((record) => record.issue).length;
  return { records: out, merged, due, issues };
}

const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICON_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

export function setupBeforeAfter() {
  const before = byId("ba-before");
  const after = byId("ba-after");
  if (!before) return;
  const head = byId("ba-head");
  const rows = byId("ba-rows");
  const points = byId("ba-points");
  const sheetName = byId("ba-sheet-name");
  const count = byId("ba-count");
  const sheet = rows.closest(".ba-sheet");
  const result = organize(RAW);

  function header(labels) {
    const tr = document.createElement("tr");
    for (const label of labels) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      tr.append(th);
    }
    head.replaceChildren(tr);
  }

  function cell(tr, text, className) {
    const td = tr.insertCell();
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function list(items, kind) {
    points.replaceChildren(...items.map(([title, text], index) => {
      const li = document.createElement("li");
      li.className = kind;
      li.style.animationDelay = `${index * 50}ms`;
      li.innerHTML = kind === "neg" ? ICON_X : ICON_OK;
      const div = document.createElement("div");
      const b = document.createElement("b");
      b.textContent = title;
      div.append(b, text);
      li.append(div);
      return li;
    }));
  }

  function showBefore() {
    sheet.dataset.view = "before";
    sheetName.textContent = "customers_FINAL_v3 (2).xlsx";
    count.textContent = `${RAW.length} rows`;
    header(["name", "email", "message", "last reply"]);
    const seen = new Set();
    rows.replaceChildren(...RAW.map((row) => {
      const tr = document.createElement("tr");
      const email = row.email.trim().toLowerCase();
      cell(tr, row.name, row.name !== titleCase(row.name) ? "warn-cell" : "");
      cell(tr, row.email || "(blank)", !email || !validEmail(email) ? "bad" : row.email !== email ? "warn-cell" : "");
      cell(tr, row.message);
      cell(tr, row.days === 0 ? "today" : `${row.days}d ago?`);
      if (email && seen.has(email)) tr.className = "dup-row";
      seen.add(email);
      return tr;
    }));
    list([
      ["Unorganized spreadsheet", " Names and emails typed differently on every row."],
      ["Duplicate customer information", " The same customer appears twice."],
      ["Unsorted inquiries", " Billing, support and sales mixed in one list."],
      ["Missed follow-ups", " Nobody can see who has waited two days or more."],
      ["Manual reporting", " Counts are rebuilt by hand each week."],
    ], "neg");
  }

  function showAfter() {
    sheet.dataset.view = "after";
    sheetName.textContent = "Customer requests (organized)";
    count.textContent = `${result.records.length} records`;
    header(["Name", "Email", "Category", "Follow-up"]);
    rows.replaceChildren(...result.records.map((record, index) => {
      const tr = document.createElement("tr");
      tr.style.animationDelay = `${index * 40}ms`;
      cell(tr, record.name);
      cell(tr, record.email || "Missing", record.issue ? "bad" : "");
      cell(tr, record.category);
      const td = tr.insertCell();
      const pill = document.createElement("span");
      pill.className = record.issue ? "pill error" : record.days >= FOLLOW_UP_AFTER ? "pill review" : "pill success";
      pill.textContent = record.issue ? record.issue : record.days >= FOLLOW_UP_AFTER ? `Due, ${record.days} days` : "On track";
      td.append(pill);
      return tr;
    }));
    list([
      ["Structured customer records", ` ${RAW.length} rows became ${result.records.length} records with consistent names and emails.`],
      ["Duplicates merged", ` ${result.merged} repeat ${result.merged === 1 ? "entry" : "entries"} merged by email.`],
      ["Categorized inquiries", " Each message sorted as billing, support, sales or scheduling."],
      ["Organized follow-up queue", ` ${result.due} customers flagged for a follow-up today.`],
      ["Problems surfaced, not hidden", ` ${result.issues} records need a valid email before anyone replies.`],
    ], "pos");
  }

  function select(showAfterView) {
    before.setAttribute("aria-pressed", String(!showAfterView));
    after.setAttribute("aria-pressed", String(showAfterView));
    if (showAfterView) showAfter(); else showBefore();
  }

  before.addEventListener("click", () => select(false));
  after.addEventListener("click", () => select(true));
  select(false);
}

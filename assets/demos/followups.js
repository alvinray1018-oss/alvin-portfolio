import { byId } from "./shared.js";

/* Fictional customer requests. "last" is days since the last message to the customer. */
const SAMPLE = [
  { customer: "Maria Santos", issue: "Order arrived damaged", last: 3, status: "Open" },
  { customer: "Kevin Lee", issue: "Asked for a refund", last: 1, status: "Open" },
  { customer: "Dana Cruz", issue: "Can’t sign in to the customer portal", last: 4, status: "Open" },
  { customer: "Ben Ortiz", issue: "Wants to change the delivery date", last: 0, status: "Open" },
  { customer: "Aisha Khan", issue: "Needs a copy of an invoice", last: 2, status: "Open" },
  { customer: "Tom Reyes", issue: "Question about bulk pricing", last: 6, status: "Resolved" },
];
const FOLLOW_UP_AFTER = 2;

const isDue = (ticket) => ticket.status === "Open" && ticket.last >= FOLLOW_UP_AFTER;
const ago = (days) => (days === 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`);

export function setupFollowUps() {
  const body = byId("tickets");
  const summary = byId("followup-summary");
  const draft = byId("followup-draft");
  let tickets = SAMPLE.map((ticket) => ({ ...ticket }));

  function button(label, onClick, primary) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = primary ? "button primary small" : "button small";
    element.textContent = label;
    element.addEventListener("click", onClick);
    return element;
  }

  function render() {
    const ordered = [...tickets].sort((a, b) => Number(isDue(b)) - Number(isDue(a)) || (a.status === "Resolved") - (b.status === "Resolved") || b.last - a.last);
    body.replaceChildren(...ordered.map((ticket) => {
      const row = document.createElement("tr");
      if (isDue(ticket)) row.className = "due";
      const who = row.insertCell();
      const name = document.createElement("b");
      name.textContent = ticket.customer;
      const issue = document.createElement("span");
      issue.textContent = ticket.issue;
      who.append(name, issue);
      row.insertCell().textContent = ago(ticket.last);
      const state = document.createElement("span");
      const label = isDue(ticket) ? "Follow up today" : ticket.status;
      state.className = `pill ${isDue(ticket) ? "review" : ticket.status === "Resolved" ? "success" : ""}`;
      state.textContent = label;
      row.insertCell().append(state);
      const actions = row.insertCell();
      actions.className = "row-actions";
      if (isDue(ticket)) {
        actions.append(button("Draft follow-up", () => {
          const first = ticket.customer.split(" ")[0];
          draft.textContent = `Draft for ${ticket.customer}: Hi ${first}, I’m following up on your message about this: ${ticket.issue.toLowerCase()}. Here is where things stand, and I’ll update you again within one business day. Is there anything else you need from us?`;
          ticket.last = 0;
          ticket.status = "Open";
          render();
        }, true));
      }
      if (ticket.status !== "Resolved") {
        actions.append(button("Mark resolved", () => {
          ticket.status = "Resolved";
          draft.textContent = `${ticket.customer}’s request is closed.`;
          render();
        }));
      }
      return row;
    }));

    const open = tickets.filter((ticket) => ticket.status === "Open").length;
    const due = tickets.filter(isDue).length;
    const resolved = tickets.length - open;
    summary.textContent = due
      ? `${open} open, ${due} need a follow-up today, ${resolved} resolved.`
      : `${open} open, nobody is waiting on a reply, ${resolved} resolved.`;
  }

  byId("followup-reset").addEventListener("click", () => {
    tickets = SAMPLE.map((ticket) => ({ ...ticket }));
    draft.textContent = "";
    render();
  });

  render();
}

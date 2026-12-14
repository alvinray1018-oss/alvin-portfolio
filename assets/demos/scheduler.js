import { byId } from "./shared.js";

/* A fictional client's Tuesday, in the client's own time (minutes after midnight). */
const BUSY = [
  [540, 600, "Team stand-up"],
  [690, 750, "Lunch"],
  [780, 870, "Sales call"],
  [960, 990, "1:1 with Sam"],
];
const DAY_START = 540; // 9:00 AM
const DAY_END = 1020; // 5:00 PM
const MANILA_OFFSET = 8;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday"];
const CLIENT_DAY = 1;
const MAX_SLOTS = 8;

function clock(minutes) {
  const total = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  const suffix = hours < 12 ? "AM" : "PM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(mins).padStart(2, "0")} ${suffix}`;
}

function inManila(minutes, offset) {
  const shifted = minutes + (MANILA_OFFSET - offset) * 60;
  const day = DAYS[CLIENT_DAY + Math.floor(shifted / 1440)];
  return { time: clock(shifted), day };
}

function openSlots(length, buffer) {
  const starts = new Set();
  for (let start = DAY_START; start < DAY_END; start += 15) starts.add(start);
  for (const [, end] of BUSY) starts.add(end + buffer);
  return [...starts]
    .sort((a, b) => a - b)
    .filter((start) => start >= DAY_START && start + length <= DAY_END)
    .filter((start) => BUSY.every(([from, to]) => start + length <= from - buffer || start >= to + buffer))
    .slice(0, MAX_SLOTS);
}

export function setupScheduler() {
  const zone = byId("client-zone");
  const length = byId("meeting-length");
  const buffer = byId("meeting-buffer");
  const strip = byId("day-strip");
  const list = byId("slots");
  const output = byId("schedule-out");
  const span = DAY_END - DAY_START;
  const place = (element, from, to) => {
    element.style.left = `${((from - DAY_START) / span) * 100}%`;
    element.style.width = `${((to - from) / span) * 100}%`;
  };

  for (const [from, to, title] of BUSY) {
    const block = document.createElement("span");
    block.className = "busy";
    block.textContent = title;
    place(block, from, to);
    strip.append(block);
  }
  const picked = document.createElement("span");
  picked.className = "picked";
  picked.hidden = true;
  strip.append(picked);

  function render() {
    const offset = Number(zone.value);
    const zoneName = zone.selectedOptions[0].dataset.short;
    const minutes = Number(length.value);
    const slots = openSlots(minutes, buffer.checked ? 15 : 0);
    picked.hidden = true;
    output.textContent = `${slots.length} open times fit a ${minutes === 60 ? "1-hour" : "30-minute"} meeting. Pick one to draft the invite.`;
    list.replaceChildren(...slots.map((start) => {
      const end = start + minutes;
      const manila = inManila(start, offset);
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot";
      button.setAttribute("aria-pressed", "false");
      const client = document.createElement("b");
      client.textContent = `${clock(start)} ${zoneName}`;
      const local = document.createElement("span");
      local.textContent = `${manila.time} ${manila.day} in Manila`;
      button.append(client, local);
      button.addEventListener("click", () => {
        for (const other of list.querySelectorAll(".slot")) other.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        place(picked, start, end);
        picked.hidden = false;
        const manilaEnd = inManila(end, offset);
        output.textContent = `Invite drafted: Project check-in, Tuesday ${clock(start)} to ${clock(end)} ${zoneName}. In Manila that is ${manila.day} ${manila.time} to ${manilaEnd.time}. It goes out after you approve it.`;
      });
      item.append(button);
      return item;
    }));
  }

  byId("schedule-form").addEventListener("change", render);
  byId("schedule-form").addEventListener("submit", (event) => event.preventDefault());
  render();
}

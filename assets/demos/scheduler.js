import { byId } from "./shared.js";

/* A fictional client's Tuesday, in the client's own local time (minutes after midnight). */
const BUSY = [
  [540, 600, "Team stand-up"],
  [690, 750, "Lunch"],
  [780, 870, "Sales call"],
  [960, 990, "1:1 with Sam"],
];
const DAY_START = 540; // 9:00 AM
const DAY_END = 1020; // 5:00 PM
const MAX_SLOTS = 8;
const MANILA = "Asia/Manila";

function clock(minutes) {
  const total = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${hours % 12 || 12}:${String(mins).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

/* Offset of a time zone from UTC, in minutes, at a given instant. Uses the browser's
   time zone database, so daylight saving time is applied for the actual date. */
function zoneOffset(timeZone, instant) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(instant).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute);
  return Math.round((asUtc - instant.getTime()) / 60000);
}

/* The next Tuesday's calendar date (year, month, day). */
function nextTuesday() {
  const now = new Date();
  const day = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const add = (2 - day.getUTCDay() + 7) % 7 || 7;
  day.setUTCDate(day.getUTCDate() + add);
  return day;
}

/* Convert "minutes after midnight on the client's date" into a real instant. */
function toInstant(date, minutes, timeZone) {
  const guess = new Date(date.getTime() + minutes * 60000);
  const offset = zoneOffset(timeZone, guess);
  const instant = new Date(guess.getTime() - offset * 60000);
  const corrected = zoneOffset(timeZone, instant);
  return corrected === offset ? instant : new Date(guess.getTime() - corrected * 60000);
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
  const invite = byId("invite");
  const span = DAY_END - DAY_START;
  const date = nextTuesday();
  const dateLabel = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(date);
  const place = (element, from, to) => {
    element.style.left = `${((from - DAY_START) / span) * 100}%`;
    element.style.width = `${((to - from) / span) * 100}%`;
  };

  byId("day-label").textContent = `The client’s ${dateLabel}, 9 AM to 5 PM, client time`;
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

  function zoneName(timeZone, instant) {
    return new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" }).formatToParts(instant).find((p) => p.type === "timeZoneName").value;
  }
  function inZone(instant, timeZone) {
    return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "numeric", minute: "2-digit" }).format(instant);
  }

  function render() {
    const tz = zone.value;
    const minutes = Number(length.value);
    const slots = openSlots(minutes, buffer.checked ? 15 : 0);
    const short = zoneName(tz, toInstant(date, 720, tz));
    picked.hidden = true;
    invite.hidden = true;
    output.textContent = `${slots.length} open times fit a ${minutes === 60 ? "1-hour" : `${minutes}-minute`} meeting (client time zone: ${short}). Pick one to draft the invite.`;
    list.replaceChildren(...slots.map((start) => {
      const end = start + minutes;
      const startInstant = toInstant(date, start, tz);
      const endInstant = toInstant(date, end, tz);
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot";
      button.setAttribute("aria-pressed", "false");
      const client = document.createElement("b");
      client.textContent = `${clock(start)} ${short}`;
      const local = document.createElement("span");
      local.textContent = `${inZone(startInstant, MANILA)} in Manila`;
      button.append(client, local);
      button.addEventListener("click", () => {
        for (const other of list.querySelectorAll(".slot")) other.setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        place(picked, start, end);
        picked.hidden = false;
        output.textContent = `Invite drafted for ${clock(start)} to ${clock(end)} ${short}. In Manila that is ${inZone(startInstant, MANILA)} to ${inZone(endInstant, MANILA)}. It goes out only after you approve it.`;
        invite.hidden = false;
        invite.textContent = [
          "Subject: Project check-in",
          `When: ${dateLabel}, ${clock(start)} to ${clock(end)} ${short}`,
          `Manila: ${inZone(startInstant, MANILA)} to ${inZone(endInstant, MANILA)} PHT`,
          `Length: ${minutes} minutes`,
          "Status: draft, waiting for approval (not sent)",
        ].join("\n");
      });
      item.append(button);
      return item;
    }));
  }

  byId("schedule-form").addEventListener("change", render);
  byId("schedule-form").addEventListener("submit", (event) => event.preventDefault());
  render();
  byId("schedule-fields").disabled = false;
}

import { byId, reduceMotion } from "./shared.js";

/* Fictional inquiries for the hero console. Every detail shown is computed from these rows. */
const INQUIRIES = [
  { source: "Website form", time: "9:02 AM ET", name: "  grace LIM ", email: " Grace.Lim@Example.com ", company: "Brightside Dental",
    message: "Hi, we need help keeping our patient follow-ups organized. Can we talk this week?" },
  { source: "Gmail", time: "10:15 AM ET", name: "Dan Cole", email: "dan.cole@example.com", company: "Harbor Home Services",
    message: "Could we move Friday’s cleaning visit to Monday morning?" },
  { source: "Website form", time: "1:40 PM ET", name: "lena cho", email: "lena@oakivy", company: "Oak & Ivy Studio",
    message: "Interested in monthly admin support. Please call me at the studio." },
];
const SEED_CRM = [
  { name: "Dan Cole", email: "dan.cole@example.com", company: "Harbor Home Services", stage: "Customer" },
  { name: "Paul Ramos", email: "paul.ramos@example.com", company: "Northline Builders", stage: "Contacted" },
];
const STEP_MS = 750;
const GAP_MS = 1500;

const titleCase = (text) => text.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/* Work out what each of the 8 steps says for one inquiry, and what it changes. */
function plan(inquiry, crm) {
  const name = titleCase(inquiry.name);
  const email = inquiry.email.trim().toLowerCase();
  const ok = validEmail(email);
  const match = ok ? crm.find((record) => record.email === email) : null;
  const steps = [
    { text: `${inquiry.source}, ${inquiry.time}` },
    { text: `name: ${name}, company: ${inquiry.company}` },
    ok ? { text: `${email} is valid` } : { text: `“${email}” is not a valid address`, state: "warn" },
    !ok ? { text: "Skipped until the email is fixed", state: "warn" }
      : match ? { text: `Match found: ${match.name}, ${match.stage}` } : { text: `No match in ${crm.length} records` },
    !ok ? { text: "Saved with status Needs review", state: "warn", effect: "review" }
      : match ? { text: "Existing record updated with a note", effect: "update" } : { text: `Record #${crm.length + 1} created, stage New`, effect: "create" },
    !ok ? { text: "Task: call to confirm the email", task: `Confirm email, ${name}` }
      : match ? { text: "Task: confirm Monday visit", task: `Confirm visit, ${name}` } : { text: "Task: discovery call, tomorrow 10 AM ET", task: `Discovery call, ${name}` },
    ok ? { text: "Reply drafted, waiting for approval", effect: "draft" } : { text: "No draft: no valid address to reply to", state: "warn" },
    { text: ok ? "Done, 8 of 8 steps" : "Done with 1 issue flagged for review", state: ok ? "ok" : "warn" },
  ];
  return { name, email, company: inquiry.company, match, steps };
}

export function setupHero() {
  const panel = byId("ops-panel");
  if (!panel) return;
  const stepEls = [...panel.querySelectorAll(".pstep")];
  const meter = byId("panel-meter");
  const status = byId("panel-status");
  const card = byId("panel-inquiry");
  const crmList = byId("panel-crm");
  const queueList = byId("panel-queue");
  const metricEls = Object.fromEntries([...panel.querySelectorAll("[data-metric]")].map((el) => [el.dataset.metric, el]));
  const buttons = { run: byId("panel-run"), pause: byId("panel-pause"), replay: byId("panel-replay"), reset: byId("panel-reset") };

  let crm, queue, metrics, inquiryIndex, stepIndex, current, timer, playing, paused, visible = false, finished, newEmail;

  function setMetric(key, value) {
    if (metrics[key] === value) return;
    metrics[key] = value;
    metricEls[key].textContent = value;
    metricEls[key].classList.remove("bump");
    void metricEls[key].offsetWidth;
    metricEls[key].classList.add("bump");
  }

  function renderLists() {
    crmList.replaceChildren(...crm.slice(-4).reverse().map((record) => {
      const li = document.createElement("li");
      if (record.email === newEmail) li.className = "new";
      li.textContent = `${record.name}, ${record.company}`;
      const em = document.createElement("em");
      em.textContent = record.stage;
      li.append(em);
      return li;
    }));
    const tasks = queue.length ? queue.slice(-3).reverse() : null;
    queueList.replaceChildren(...(tasks ?? [null]).map((task) => {
      const li = document.createElement("li");
      if (!task) { li.className = "empty"; li.textContent = "No tasks yet"; return li; }
      li.textContent = task;
      const em = document.createElement("em");
      em.textContent = "Open";
      li.append(em);
      return li;
    }));
  }

  function loadInquiry(index) {
    const inquiry = INQUIRIES[index];
    current = plan(inquiry, crm);
    byId("panel-source").textContent = inquiry.source;
    byId("panel-time").textContent = inquiry.time;
    byId("panel-who").textContent = `${current.name}, ${inquiry.company}`;
    byId("panel-msg").textContent = `“${inquiry.message}”`;
    card.classList.remove("flash");
    void card.offsetWidth;
    card.classList.add("flash");
    for (const el of stepEls) {
      el.className = "pstep";
      el.querySelector("[data-detail]").textContent = "Waiting";
    }
    stepIndex = 0;
    meter.style.inlineSize = "0%";
  }

  function reset() {
    clearTimeout(timer);
    crm = SEED_CRM.map((record) => ({ ...record }));
    queue = [];
    metrics = { processed: 0, created: 0, updated: 0, drafts: 0 };
    for (const [key, el] of Object.entries(metricEls)) { el.textContent = "0"; el.classList.remove("bump"); }
    inquiryIndex = 0;
    playing = false;
    paused = false;
    finished = false;
    newEmail = "";
    loadInquiry(0);
    for (const el of stepEls) el.querySelector("[data-detail]").textContent = "Waiting to run";
    panel.classList.remove("is-running");
    renderLists();
    status.textContent = "Press Run demo to process three fictional inquiries.";
    syncButtons();
  }

  function syncButtons() {
    buttons.run.disabled = playing && !paused;
    buttons.run.textContent = paused ? "Resume" : finished ? "Run again" : "Run demo";
    buttons.pause.disabled = !playing || paused;
    buttons.pause.setAttribute("aria-pressed", String(paused));
    buttons.replay.disabled = !playing && !finished && inquiryIndex === 0 && stepIndex === 0;
  }

  function applyEffect(step) {
    const { name, email, company, match } = current;
    if (step.effect === "create") { crm.push({ name, email, company, stage: "New" }); newEmail = email; setMetric("created", metrics.created + 1); }
    if (step.effect === "review") { crm.push({ name, email, company, stage: "Needs review" }); newEmail = email; setMetric("created", metrics.created + 1); }
    if (step.effect === "update") { match.stage = "Customer, updated"; newEmail = match.email; setMetric("updated", metrics.updated + 1); }
    if (step.effect === "draft") setMetric("drafts", metrics.drafts + 1);
    if (step.task) queue.push(step.task);
    renderLists();
  }

  function tick() {
    const previous = stepEls[stepIndex - 1];
    if (previous) previous.classList.replace("running", current.steps[stepIndex - 1].state === "warn" ? "warn" : "done");

    if (stepIndex >= stepEls.length) {
      setMetric("processed", metrics.processed + 1);
      if (inquiryIndex >= INQUIRIES.length - 1) {
        playing = false;
        finished = true;
        panel.classList.remove("is-running");
        status.textContent = `Finished: ${metrics.processed} inquiries, ${metrics.created} records created, ${metrics.updated} updated, ${metrics.drafts} drafts waiting for approval. Nothing was sent.`;
        syncButtons();
        return;
      }
      inquiryIndex += 1;
      timer = setTimeout(() => { loadInquiry(inquiryIndex); status.textContent = `Inquiry ${inquiryIndex + 1} of ${INQUIRIES.length}`; schedule(); }, reduceMotion.matches ? 0 : GAP_MS);
      return;
    }

    const step = current.steps[stepIndex];
    const el = stepEls[stepIndex];
    el.classList.add("running");
    el.querySelector("[data-detail]").textContent = step.text;
    applyEffect(step);
    stepIndex += 1;
    meter.style.inlineSize = `${((inquiryIndex * stepEls.length + stepIndex) / (INQUIRIES.length * stepEls.length)) * 100}%`;
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || paused || !visible || document.hidden) return;
    timer = setTimeout(tick, reduceMotion.matches ? 120 : STEP_MS);
  }

  function run() {
    if (finished) reset();
    playing = true;
    paused = false;
    panel.classList.add("is-running");
    status.textContent = `Inquiry ${inquiryIndex + 1} of ${INQUIRIES.length}`;
    syncButtons();
    schedule();
  }

  buttons.run.addEventListener("click", run);
  buttons.pause.addEventListener("click", () => {
    paused = true;
    clearTimeout(timer);
    status.textContent = "Paused. Press Resume to continue.";
    syncButtons();
  });
  buttons.replay.addEventListener("click", () => { reset(); run(); });
  buttons.reset.addEventListener("click", () => { reset(); buttons.run.focus(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: 0.25 }).observe(panel);
  } else visible = true;
  document.addEventListener("visibilitychange", schedule);

  reset();
  for (const button of Object.values(buttons)) button.disabled = false;
  syncButtons();
  // Start once, the first time the console is on screen, unless the visitor prefers reduced motion.
  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    const starter = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      starter.disconnect();
      setTimeout(() => { if (!playing && !finished && stepIndex === 0) run(); }, 500);
    }, { threshold: 0.4 });
    starter.observe(panel);
  }
}

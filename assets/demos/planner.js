import { byId, downloadCsv } from "./shared.js";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PLATFORMS = { fb: "Facebook", ig: "Instagram", tt: "TikTok" };
const SAMPLE = [
  { title: "New ube cheesecake", day: 0, platforms: ["fb", "ig"] },
  { title: "Behind the scenes: the morning bake", day: 2, platforms: ["ig", "tt"] },
  { title: "Weekend pre-order reminder", day: 4, platforms: ["fb", "ig", "tt"] },
];

export function setupPlanner() {
  const week = byId("week");
  const form = byId("planner-form");
  const title = byId("post-title");
  const day = byId("post-day");
  const summary = byId("planner-summary");
  const warning = byId("planner-warning");
  let posts = SAMPLE.map((post) => ({ ...post }));

  const columns = DAYS.map((name) => {
    const column = document.createElement("li");
    column.className = "day";
    const label = document.createElement("h4");
    label.textContent = name.slice(0, 3);
    label.title = name;
    const list = document.createElement("ul");
    column.append(label, list);
    week.append(column);
    return list;
  });

  function render(added) {
    columns.forEach((list) => list.replaceChildren());
    posts.forEach((post, index) => {
      const chip = document.createElement("li");
      chip.className = "post";
      if (post === added) chip.classList.add("arriving");
      const name = document.createElement("b");
      name.textContent = post.title;
      const tags = document.createElement("span");
      tags.className = "platforms";
      for (const key of post.platforms) {
        const tag = document.createElement("i");
        tag.className = `platform-${key}`;
        tag.textContent = PLATFORMS[key];
        tags.append(tag);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${post.title} from ${DAYS[post.day]}`);
      remove.addEventListener("click", () => {
        posts.splice(index, 1);
        render();
      });
      chip.append(name, tags, remove);
      columns[post.day].append(chip);
    });

    const counts = Object.entries(PLATFORMS).map(([key, label]) => `${label} ${posts.filter((post) => post.platforms.includes(key)).length}`);
    summary.textContent = `${posts.length} ${posts.length === 1 ? "post" : "posts"} this week. ${counts.join(", ")}.`;

    const clashes = [];
    DAYS.forEach((dayName, dayIndex) => {
      for (const [key, label] of Object.entries(PLATFORMS)) {
        const same = posts.filter((post) => post.day === dayIndex && post.platforms.includes(key));
        if (same.length > 1) clashes.push(`two ${label} posts on ${dayName}`);
      }
    });
    warning.textContent = clashes.length ? `Check the spacing: ${clashes.join(" and ")}. Move one so your followers see both.` : "";
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const chosen = [...form.querySelectorAll("input[name=platform]:checked")].map((box) => box.value);
    title.setCustomValidity(title.value.trim() ? "" : "Give the post a short title.");
    if (!title.reportValidity()) return;
    if (!chosen.length) {
      warning.textContent = "Pick at least one platform for this post.";
      return;
    }
    const post = { title: title.value.trim(), day: Number(day.value), platforms: chosen };
    posts.push(post);
    title.value = "";
    render(post);
  });
  title.addEventListener("input", () => title.setCustomValidity(""));

  byId("planner-reset").addEventListener("click", () => {
    posts = SAMPLE.map((post) => ({ ...post }));
    render();
  });
  byId("planner-export").addEventListener("click", () => {
    const rows = [["Day", "Post", "Platforms"]];
    [...posts].sort((a, b) => a.day - b.day).forEach((post) => {
      rows.push([DAYS[post.day], post.title, post.platforms.map((key) => PLATFORMS[key]).join(", ")]);
    });
    downloadCsv("content-calendar-sample.csv", rows, "planner-export-status");
  });

  render();
}

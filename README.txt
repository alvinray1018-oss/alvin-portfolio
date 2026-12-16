ALVIN RAY DAVIS | OPERATIONS & WORKFLOW AUTOMATION PORTFOLIO

Live site: https://alvinray1018-oss.github.io/alvin-portfolio/

Rollback points:
- backup/pre-cinematic: the premium version before the cinematic hero (commit a3d2e18)
- backup/pre-premium-upgrade: the site before the December 2026 premium upgrade (commit b0376e3)
- backup/pre-ops-redesign: the older creative and social media version

LOCAL PREVIEW
Run py -m http.server 8000 (Windows) or python3 -m http.server 8000
from the repository root. Open http://localhost:8000/. JavaScript modules
load over HTTP. No build step or dependencies are required.

FILES
index.html              All page content (semantic sections, no framework)
assets/styles.css       Design tokens (top of file) and all component styles
assets/portfolio.js     Page wiring: header, nav, filters, deep links, palette, contact form
assets/cinematic.js     Cinematic hero: scroll plays the portrait video (image sequence on canvas) and stages the text
assets/cinematic/       Video frames (desktop/, mobile/), posters, manifest and README
assets/demos/shared.js  Shared helpers (CSV export with formula-injection guard, waits, logs)
assets/demos/hero.js    Hero inquiry console
assets/demos/beforeafter.js  "From scattered tasks" before/after table
assets/demos/lab.js     Automation Lab: workflows, scenarios and their run() logic
assets/demos/*.js       One module per work sample (crm, leads, reporting, email,
                        intake, followups, scheduler) plus triage.js (keyword rules)
workflows/*.json        Real n8n exports with no credentials

SMOKE TEST
- Cinematic hero: scrolling the first 2.8 screens plays the portrait video
  (head turns to camera), swaps the name for the headline, shows the cards
  and a workflow line, then hands off to the console. Scrolling back reverses
  it; stopping holds the frame. Desktop loads 96 frames, tall phones/tablets
  64 square frames. Reduced motion, Save-Data, low-power devices and short
  screens show the still poster and load no frames. Skip intro jumps to the console.
- Operations console (#console): three fictional inquiries run once, when first on screen (Run demo, Pause, Resume,
  Replay, Reset). It ends with 3 processed, 2 created, 1 updated, 2 drafts.
  With reduced motion on, it waits for Run demo.
- Before/after: "Organized workflow" shows 5 records, 1 duplicate merged.
- Navigation: active section highlighted; below 56rem the Menu button opens the
  links; Escape closes and returns focus. Ctrl+K (Cmd+K) opens the search palette.
- Deep links such as #crm-cleanup open that sample. "Copy link" copies it.
- Filters: "Automation" shows 2 of 7 projects.
- CRM cleanup: 300 records become 273, 27 duplicates removed, 11 missing emails.
  Search, filter, sort, add a record, export CSV, reset.
- Lead pipeline: sample shows 2 follow-ups due. Add, edit, change stage (drag or
  stage menu), delete (asks to confirm), search, filter, export, reset.
- Reporting: November alone shows $2,000 profit and 39.2% margin; December
  compares with November (+23.5% revenue). Chart tooltips, table, CSV, reset.
- Email management: invoice sample ends "Waiting for approval"; Approve logs
  that nothing is sent. Inspect shows input and output JSON.
- Lead intake: "Invalid email" stops at Validate; "Existing lead" updates the row.
- Follow-ups: "5 open, 3 need a follow-up today, 1 resolved." Filter and details.
- Scheduler: New York, 30 minutes, 15-minute gap: 6 open times, first is
  10:15 AM EST = 11:15 PM Tuesday in Manila (during US standard time).
  Uses the browser time zone database, so daylight saving time is handled.
- Automation Lab: each workflow and scenario; Run, Step, Pause, Replay, Reset;
  select nodes to inspect JSON. Error scenarios stop at the failing node; branch
  scenarios take the second path.
- Check widths 320 to 1920, keyboard focus, and reduced motion.

DEPLOY
GitHub Pages publishes from main at the repository root. When CSS or JS
changes, bump the ?v= key everywhere (index.html, portfolio.js imports and the
triage.js imports in demos). After a push, check the Pages run under Actions,
then visit the live site.

WHAT IS REAL AND WHAT IS SIMULATED
- workflows/gmail-triage.json and workflows/lead-intake.json are real n8n
  exports with no credentials. The Lab marks which steps they contain.
- The follow-up reminder workflow is a proposal; there is no n8n file for it.
- Every demo runs in the browser with fictional data. Nothing connects to
  Gmail, Google Sheets or Gemini. Keyword rules stand in for the AI step.
  There is no backend or analytics script. Lead entries use browser storage.
- The contact form only opens an email draft in the visitor's own mail app.
- No resume file is published yet. Add one to assets/ and link it from the
  hero and contact sections once it is final.

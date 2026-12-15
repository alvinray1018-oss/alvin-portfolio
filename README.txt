ALVIN RAY DAVIS | BUSINESS OPERATIONS & WORKFLOW AUTOMATION PORTFOLIO

Live site: https://alvinray1018-oss.github.io/alvin-portfolio/

The previous creative and social media version is kept on the branch
backup/pre-ops-redesign.

LOCAL PREVIEW
Run py -m http.server 8000 (Windows) or python3 -m http.server 8000
from the repository root. Open http://localhost:8000/. JavaScript modules
load over HTTP. No build step or dependencies are required.

SMOKE TEST
- Hero console: one fictional inquiry moves through six steps, then the next
  one starts. Pause stops it. With reduced motion on, it stays still.
- Navigation: the current section is highlighted. Below 60rem the Menu button
  opens the links; Escape or a link closes it.
- Follow a link such as #crm-cleanup and check that the sample opens.
- Project filters: "Automation" shows 2 of 7 samples.
- CRM cleanup: run cleanup and verify 273 records, 27 duplicates removed and
  11 missing emails. Export CSV, then reset to 300 rows.
- Lead pipeline: the sample shows 2 follow-ups due. Add a fictional lead with
  a past follow-up date, change its stage, reload, remove it, export, reset.
- Reporting dashboard: November shows $2,000 profit and 39.2% margin;
  December compares with November (+23.5% revenue). Export the CSV.
- AI-assisted email management: the invoice sample ends with a row marked
  "Waiting for approval". Approve logs that nothing is sent. Reset clears it.
- Automated lead intake: "Sam Lee" stops at Validate with an error and skips
  the sheet. "Jules Tan" updates the existing row instead of adding one.
- Customer follow-ups: verify "5 open, 3 need a follow-up today, 1 resolved."
- Meeting scheduler: New York, 30 minutes, with the 15-minute gap shows 6 open
  times; the first is 10:15 AM ET, 11:15 PM Tuesday in Manila.
- Workflow automation: run each diagram with both scenarios. Planned steps
  have dashed borders. The invalid-email lead stops at Data validation.
- "Book a call" and the Services links scroll to their targets. "Write the
  email" opens a draft with the entered details. The site sends no email
  itself and shows no prices.
- Check widths 320 to 1920, keyboard focus, and reduced motion.

DEPLOY
GitHub Pages publishes from main at the repository root. Bump the ?v= key on
styles.css and portfolio.js in index.html when they change. After a push,
check the Pages run under Actions, then visit the live site.

WHAT IS REAL AND WHAT IS SIMULATED
- workflows/gmail-triage.json and workflows/lead-intake.json are real n8n
  exports with no credentials. Steps marked "planned" are not in them yet.
- Every demo on the page runs in the browser with fictional data. Nothing
  connects to Gmail, Google Sheets or Gemini. There is no backend or
  analytics script. Lead entries use browser storage when available.

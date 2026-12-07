ALVIN RAY DAVIS | OPERATIONS & AUTOMATION PORTFOLIO

Live site: https://alvinray1018-oss.github.io/alvin-portfolio/

LOCAL PREVIEW
Open index.html in Chrome, Edge, or Firefox. For a consistent browser-storage
origin, run py -m http.server 8000 (Windows) or python3 -m http.server 8000
from the repository root. Open http://localhost:8000/. No build or install step
is required.

SMOKE TEST
- Tab from the top to reveal the skip link. Open and close a demo with Enter.
- CRM cleanup: run cleanup and verify 273 rows, 11 missing emails, and 27
  duplicates removed. Run cleanup again, export CSV, then reset to 300 rows.
- Leads: add a fictional prospect, update its stage, reload, remove it,
  then export or reset the pipeline.
- Reporting: select November and verify $2,000 profit. Export the report CSV.
- Email triage: analyze the default email and verify High priority and Billing.
- Confirm each Request button fills in the correct service name and starting
  price in an email draft. Review the contact links and check a narrow screen.

DEPLOY
Review and merge the pull request when ready. The existing GitHub Pages site
publishes from main at the repository root. Check the Pages build and deployment
run under Actions and then visit the live site. Check links, asset loading, and
demo behavior at the live URL. If the release needs a rollback, revert the merged
change in a new commit on main and wait for Pages to publish it.

DEMO DATA
The demos use fictional data. The email triage demo applies local keyword
rules. Lead entries use browser storage when available. The contact links open
the visitor's email application. There is no backend or analytics script.

FONT
Inter is served locally as a Latin variable WOFF2. The SIL Open Font License
and copyright notice are in assets/inter-license.txt.

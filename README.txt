ALVIN RAY DAVIS | VIRTUAL ASSISTANT PORTFOLIO

Live site: https://alvinray1018-oss.github.io/alvin-portfolio/

LOCAL PREVIEW
Run py -m http.server 8000 (Windows) or python3 -m http.server 8000
from the repository root. Open http://localhost:8000/. JavaScript modules
load over HTTP. No build step or dependencies are required.

SMOKE TEST
- Tab from the top to reveal the skip link. Open and close a demo with Enter.
- CRM cleanup: run cleanup and verify 273 rows, 11 missing emails, and 27
  duplicates removed. Run cleanup again, export CSV, then reset to 300 rows.
- Leads: add a fictional prospect, update its stage, reload, remove it,
  then export or reset the pipeline.
- Reporting: select November and verify $2,000 profit. Export the report CSV.
- Email triage: analyze the default email and verify High priority and Billing.
- Check each Request button scrolls to Contact and selects its hourly or retainer option.
  Enter sample project details and open a draft. Confirm the subject, price,
  and entered details appear in your email client. The site sends no email itself.
- Disable JavaScript and verify the Request buttons still open package-specific
  email drafts. Check navigation and demo layouts at a narrow screen width.
- Enable reduced motion and confirm scrolling and feedback remain usable.

DEPLOY
The GitHub Pages site
publishes from main at the repository root. Check the Pages build and deployment
run under Actions and then visit the live site. Check links, asset loading, and
demo behavior at the live URL. If the release needs a rollback, revert the merged
change in a new commit on main and wait for Pages to publish it.

DEMO DATA
The demos use fictional data. The email triage demo applies local keyword
rules. Lead entries use browser storage when available. The contact links open
the visitor's email application. There is no backend or analytics script.

FONTS
Inter is served locally as a Latin variable WOFF2. The SIL Open Font License
and copyright notice are in assets/inter-license.txt. Instrument Serif and
Allura are served locally with their licenses in assets/fonts/.

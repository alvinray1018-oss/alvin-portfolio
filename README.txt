ALVIN RAY DAVIS | ADMIN & OPERATIONS VIRTUAL ASSISTANT PORTFOLIO

Live site: https://alvinray1018-oss.github.io/alvin-portfolio/

LOCAL PREVIEW
Run py -m http.server 8000 (Windows) or python3 -m http.server 8000
from the repository root. Open http://localhost:8000/. JavaScript modules
load over HTTP. No build step or dependencies are required.

SMOKE TEST
- Hero board: the six example tasks move from the inbox into Today, Follow up
  and Automated when the board scrolls into view. "Sort again" replays it.
  With reduced motion on, the tasks appear already sorted.
- Follow a link such as #crm-cleanup and check that the sample opens.
- CRM cleanup: run cleanup and verify 273 rows, 11 missing emails, and 27
  duplicates removed. Export CSV, then reset to 300 rows.
- Lead tracker: add a fictional prospect, change its stage, reload, remove it,
  then export or reset the pipeline.
- Monthly report: select November and verify $2,000 profit. Export the CSV.
- Email triage: sort the default email and verify High priority and Billing.
- Email workflow: run the invoice email and verify five steps finish, ending with "Nothing is sent until you approve it."
- Meeting scheduler: New York, 30 minutes, with the 15-minute gap shows 6 open times; the first is 10:15 AM ET, 11:15 PM Tuesday in Manila.
- Customer follow-ups: verify "5 open, 3 need a follow-up today, 1 resolved." Drafting one follow-up drops it to 2.
- Week planner: verify "3 posts this week." Adding a Friday post on Facebook and Instagram shows the spacing warning.
- Service filters: "Inbox and calendar" shows 3 of 8 samples. Each "Try the ..." link in Services opens its sample.
- Each "Ask about" link and "Book a call" scrolls to the contact form and
  selects the matching option. "Write the email" opens a draft with the
  entered details. The site sends no email itself and shows no prices.
- Disable JavaScript: the inbox list, sample summaries and contact links
  still show, and the "Ask about" links open email drafts.
- Check the layout at a narrow screen width and with keyboard focus.

DEPLOY
GitHub Pages publishes from main at the repository root. After a push, check
the Pages run under Actions, then visit the live site.

DEMO DATA
All samples use fictional data and run in the browser. Lead entries use
browser storage when available. There is no backend or analytics script.

FONTS
Inter is served locally (assets/inter-latin.woff2, license in
assets/inter-license.txt). Bricolage Grotesque loads from Google Fonts.

IMAGES
The portrait is from Alvin's OnlineJobs.ph profile. The social card
(assets/social-card.png) was made from the site's own colors and type.
- Ad designs: six ads show in a 3-column grid on desktop. Selecting one opens
  a larger view; Escape or the yellow close button closes it and returns focus.
- FAQ: each question opens and closes. "How I work" shows three steps.

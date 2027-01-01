# Scholarship finder
Static site, no build step. Serve the folder (`python3 -m http.server`) and open it. Run the matching tests with `node test.js`.
- `data.js`: scholarships and their rules. Edit this to add schools.
- `match.js`: decides if a person qualifies, sorts bookmarks and builds the calendar alarms.
- `plan.js`: turns each bookmark into steps with suggested dates. Signed-in students keep their details and plans in their account.
- `tracker.js`: builds the Excel tracker from the bookmarks, without a library.
- Light and dark mode: colours are variables at the top and bottom of `style.css`. The site follows the device until the student picks one.
- `example.js`: the example student for the demo. These details are never saved.
- `app.js`, `index.html`, `style.css`: the page.
- `scan.js`: gets the text out of a transcript (PDF, scan or photo). It straightens the picture and removes table lines first.
- `transcript.js`: finds the courses and units in that text, and estimates ECTS per subject.

## Transcripts

Transcripts are read in the student's own browser and are never uploaded. The first scan or photo downloads about 7 MB from `vendor/ocr`. Text recognition is set to English.

ECTS figures are estimates: 60 ECTS for each full-time year, shared out by the student's own credit units. In `data.js`, `credits` holds a programme's minimum per subject and `courses` lists the subjects it wants to see. Only add these from the university's own page.

`vendor/` holds [pdf.js](https://github.com/mozilla/pdf.js) and [tesseract.js](https://github.com/naptha/tesseract.js) (both Apache 2.0, licences in the same folder).

## Keeping the list current

The list is updated every week by following [UPDATING.md](UPDATING.md). `node tests/list.js --todo` prints what is due for a check.

### Automatic updater

`.github/workflows/update.yml` runs `updater/update.js` on GitHub. Its weekly timer is off, because it needs a paid API key: the list is updated every Monday from Claude instead. To turn it on, add the key below and uncomment `schedule` in that file. It asks Claude, with web search, to check the dates and find new scholarships, then rewrites `UPDATES` and `ADDED` in `data.js` and publishes. The report is on the run's page under **Actions**.

The AI only suggests. A date is published only when the quoted words are really on the official website, they give that day and year, and a second separate check agrees (`updater/rules.js`). Everything else goes in the report.

Set up, on GitHub under **Settings > Secrets and variables > Actions**:

| Name | Kind | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | Secret | A key from the [Claude Console](https://platform.claude.com/). Needed |
| `UPDATER_MODEL` | Variable | `claude-opus-5-6` if empty. `claude-sonnet-5-6` and `claude-haiku-5-5` cost less |
| `UPDATER_MAX_USD` | Variable | Stops a run when this much is spent. 5 if empty |

To try it without changing the website, open **Actions > Weekly scholarship update > Run workflow** and untick **Publish**.

## Email reminders

Students join with their email under **My bookmarks**. A sign-in link that works once, for 30 minutes, proves the email. They then choose a password (stored only as a salted scrypt hash) and can sign in anywhere with it. The same link resets a forgotten password. Every day at 07:00 UTC, `api/reminders.js` emails anyone with a bookmark closing in 1 week, 3 days or today. If a day is missed, the next run catches up. Each reminder is sent once.

Without the settings below the site still works, and the email box stays hidden.

### Set up on Vercel

1. Import this repository as a new Vercel project.
2. In the project, open **Storage** and add a Neon Postgres database. This sets `DATABASE_URL`. The tables are created on first use.
3. Add the other settings from `.env.example` under **Settings > Environment Variables**. Keep them out of the code.
4. Redeploy, open the site, bookmark something and join with your own email.

Gmail is fine for a first test, but it limits how many emails you can send in a day. Use an email service with your own domain before many students join.

## Letter planner

`letter.js` makes a motivation letter outline on the student's device, from their details and the scholarship's rules. It marks every unknown as `[add your example]` and uses no AI.

With `ANTHROPIC_API_KEY` set on the server, signed-in students also see **Improve with AI**. They must tick a box that lists what is sent. `api/letter.js` allows 5 uses a day for each student and 100 for the whole site. `LETTER_MODEL` picks another model. Sentences with a number the student never gave are removed.

### Run it locally

Copy `.env.example` to `.env`, fill it in, then run `npm install` and `npm run dev`.

`npm test` checks the matching rules on a frozen copy of the list, and that the live list in `data.js` is well formed. `npm run test:server` checks accounts and emails, and needs `DATABASE_URL` set to an empty local Postgres database, because it deletes what is there.

## Flags

The country and EU flags in `flags/` come from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence, in the same folder). `africa.svg` is the African Union flag, drawn for this project from its official design.

## Reports

**Report a mistake** on each scholarship saves the text in the `reports` table and emails it to the site's own address (`MAIL_FROM`). Nothing about the student is added.

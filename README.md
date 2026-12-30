# Scholarship finder
Static site, no build step. Serve the folder (`python3 -m http.server`) and open it. Run the matching tests with `node test.js`.
- `data.js`: scholarships and their rules. Edit this to add schools.
- `match.js`: decides if a person qualifies, sorts bookmarks and builds the calendar alarms.
- `app.js`, `index.html`, `style.css`: the page.
Reading photos of transcripts only works where the page runs on claude.ai. PDFs with real text work anywhere.

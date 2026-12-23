# Rightway Matriculation School website, version 7

Nine pages, plus privacy and "page not found". Plain HTML, CSS and JavaScript; no framework.

## Run it
You need Node 22 or newer, and Google Chrome for the tests. In this folder:

    npm install        # once; only the tests and screenshots need it
    npm start          # serves the site on this computer

Then open http://localhost:5100/. Useful endings for an address: `?lang=ta` (Tamil), `?intro=1` (replay the Home opening).

## Work on it
Work on the `dev` branch and open a pull request into `main`. Pushing does not update the live site: the owner deploys it.
Use only real photos and films of this school. No children's names, and no invented facts, figures or quotes.

## Change a fact
Every school fact is in `school.json`. Edit it, then run `npm run build`.

- `{ "value": "English", "ta": "Tamil" }` gives a fact in both languages.
- `null` shows a "To be confirmed" label on the site.
- `{ "value": "...", "provisional": true }` shows the value with a "Provisional" label. Remove the wrapper once the school confirms it.

**Fees:** `admissions.feeTable` in `school.json` is `null`, so the site tells parents to ask the office. Put the real figures there, in the shape of `lab/fees.sample.json`, and a fee table appears. The figures in that sample file are made up and are never published.

Page text is in `src/pages/`; the header and footer are in `src/layout.html`. Never edit the `.html` files in the main folder: the build overwrites them. Commit the rebuilt files with your change. Tamil sits beside the English in `data-ta="..."`.

## Connect the enquiry form
There is no server yet. The form opens WhatsApp with the message filled in, and never claims that an enquiry was received.
To use a server, set `enquiryEndpoint` in `school.json` to an https address and rebuild. It receives a JSON POST; any 2xx answer counts as received.

## Add school news
These lists in `school.json` are empty, and nothing shows on the site until you fill them. Leave out `ta` and the English is shown in both languages.

    "notices":  [{ "value": "School is closed on Friday", "ta": "...", "until": "2027-01-15" }]          strip at the top of every page; gone after that day
    "calendar": [{ "date": "2027-01-10", "to": "2027-01-17", "value": "Pongal holidays", "ta": "..." }]   Home and Admissions; "to" is optional
    "transport": { "routes": [{ "value": "Route name", "leaves": "8:00 am", "term": 0 }] }                Admissions; "term" is the fee in rupees
    "quotes":   [{ "value": "The parent's own words", "who": "Parent of a Grade 3 student", "consent": true }]

A quote needs the parent's written permission. A wrong date, or a quote without `"consent": true`, stops the build and says why. The entries above only show the shape.

## The film
Every moving picture is cut from the school's own films. `lab/clips.json` lists each clip: film, start, end, speed, crop, caption, description. `node lab/clips.mjs <id>` cuts one again (needs ffmpeg and the school's original films in `../rightway-media-library`, which are not in this repo; ask the owner), then takes each section's colour from its picture. To choose a colour by eye, give the clip a `"hue"` (0 to 360).
A visitor can pause any clip. With reduced motion or data saving switched on, clips wait for the play button.

## Test it
With the server running, in a second terminal (`npm test` runs them all):

    node lab/e2e.cjs                 # every page; add --only pages,links,calm,film,tools,keys,tamil,forms for part of it
    node lab/header.cjs              # header fits at 15 widths, English and Tamil
    node lab/admissions.test.cjs     # enquiry form
    node lab/album.test.cjs          # album filters and viewer
    node lab/test.data.mjs           # notices, calendar, routes and quotes (no server needed)

`node lab/shot.cjs <page>` takes screenshots. `CONTRACT.md` holds the rules for anyone building on this.

## Before going live
- Replace the "ask the office" answers in `school.json` with the real details: admission dates, fees, ages, documents, medium, languages, class size, Arabic and Hifz classes, activity days and coaches.
- Confirm the Principal's name, the WhatsApp number, and that the vision and mission are the school's own wording.
- Have a native writer check the Tamil, and an Arabic teacher check the verse and Arabic words on Islamic Education.
- Have the privacy page reviewed by a lawyer, and keep a written record of consent for the children shown.
- Tell the web host to use `404.html` for missing pages.
- Upload everything except `lab/`, `src/`, `node_modules/`, `school.json`, `package.json`, `package-lock.json`, `CONTRACT.md` and this file.

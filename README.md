# StudyTrack: student study and syllabus tracker

A Student Study and Syllabus Progress Tracker designed to organize study tasks, manage syllabus, and track academic progress.

StudyTrack is written in HTML, CSS and TypeScript. It is built from the final working mockup in `reference/studytrack-mockup.html` and looks the same: every page matches the mockup pixel for pixel at desktop (1280px) and phone (390px) width. Every button, form and feature works.

## Pages

| Page | File |
|---|---|
| Today | `index.html` |
| Subjects | `subjects.html` |
| Add subject | `add-subject.html` |
| Subject detail | `subject-mathematics.html`, `subject-physics.html`, `subject-chemistry.html` |
| Any other subject (ones you add) | `subject.html?id=…` |
| Revise | `revise.html` |
| Preferences | `preferences.html` |

Open `index.html` in a browser; no server or build is needed. The header tabs (or the bottom tab bar on phones), the subject cards, Add subject, Cancel, "← All subjects", "See all in Revise" and "All subjects" are real links between the pages, so they also work without JavaScript.

## CSS

Every page loads the same stylesheets, in this order. The order is the mockup's, so the cascade is unchanged.

| File | Holds |
|---|---|
| `css/reset.css` | Browser reset |
| `css/tokens.css` | Colours, fonts, radii and spacing as custom properties, with dark-theme values for later |
| `css/base.css` | Element defaults, including links |
| `css/layout.css` | Header, top tabs and the phone tab bar |
| `css/components.css` | Cards, buttons, chips, progress bars and form fields |
| `css/today.css`, `subjects.css`, `revise.css`, `preferences.css` | Screen-specific styles |
| `css/toast.css` | The status message bar |
| `css/responsive.css` | Breakpoints: top tab bar and two-column Today from 760px, tighter spacing up to 420px |

Fonts are Bricolage Grotesque (headings) and Figtree (text), from Google Fonts.

## Features

| Page | What works |
|---|---|
| Today | Tick tasks off (updates the daily goal, the week chart, the syllabus and revision dates), Add task with checks on topic, time and minutes, remove a task with Undo, ‹ Today › to move between days (the day is kept in the address bar as `?day=`) |
| Subjects / Add subject | Create a subject with a colour and pasted topics (`#` lines start chapters), with checks for empty and duplicate names |
| Subject detail | Tick topics on and off (with Undo), add topics and chapters, collapse chapters, delete topics with Undo, add, edit or remove the exam, delete the subject with Undo |
| Revise | Mark revised and Review early, which move topics up the 1, 3, 7, 14, 30-day review ladder, with Undo; the Revise badge counts topics due |
| Preferences | Daily task goal, week start day, Show and Copy CSV, Reset demo data |

Escape closes an open form. Keyboard users keep their place: when a form closes, focus goes back to the button that opened it, and after a delete it moves to the next row. Every page passes an automated accessibility audit (axe-core) at desktop and phone width. Saved data is checked when it loads: data from an older version or a damaged backup is repaired where possible, and unreadable data falls back to the sample instead of breaking the app. Changes are saved in the browser's local storage (`studytrack-data-v1`), so they survive reloads, and pages open in other tabs update too. "Today" is the real date on your device, and a page left open past midnight moves on to the new day. The sample data is laid out around today, so a first visit always shows a plan for today, revision due and an exam 18 days away, as in the mockup.

## Dark mode, offline and installing

- **Dark mode** follows the device setting, using the dark colours in `css/tokens.css`. Every page passes the accessibility audit in dark mode too, including colour contrast.
- **Offline:** when StudyTrack is served from a website, `sw.js` keeps a copy of the app and its fonts, so it opens and works without a connection. Its own files are fetched fresh whenever the network is available, so updates show up right away. If you add a page, CSS file or icon, add it to `APP_FILES` in `sw.js`. Browsers don't run this for files opened straight from disk; everything else works the same there.
- **Installing:** `manifest.webmanifest` and the icons in `icons/` let phones and computers install StudyTrack like an app, from the browser's "Add to Home Screen" or "Install" option.

## TypeScript

The source is in `src/` and is bundled into `js/app.js`, which every page loads at the end of `<body>`. The JavaScript redraws each page from saved data, using the same markup as the HTML files, so the design doesn't change.

| File | Holds |
|---|---|
| `src/main.ts` | Start-up: works out which page is open, draws it and attaches the event handlers |
| `src/types.ts` | The data model: subjects, chapters, topics, tasks, exams, settings |
| `src/data.ts` | The sample data |
| `src/store.ts` | Loading and saving |
| `src/normalize.ts` | Checks saved data and repairs it where needed |
| `src/model.ts` | Queries and updates: progress, due topics, streak, review ladder, ticking tasks and topics |
| `src/pages.ts` | Page detection, links between pages and screen state |
| `src/render.ts` | Redraws a page, keeping typed text and keyboard focus |
| `src/actions.ts` | Every button, checkbox and form |
| `src/toast.ts` | The status bar, Undo, and messages carried to the next page |
| `src/dates.ts`, `src/format.ts` | Date and text helpers |
| `src/views/` | One file per screen, plus the tabs and icons |

After changing anything in `src/`, rebuild:

```bash
npm run build
```

`npm run watch` rebuilds on every save. `npm run typecheck` checks the types only.

## Keeping the design unchanged

`reference/screens` holds 16 screenshots of the final mockup: every page at both widths. The design check renders the pages and compares them pixel by pixel:

```bash
npm install
```

```bash
npm run check
```

Run it after every change. It fails if any pixel differs, a page scrolls sideways, a script error happens or something fails to load. Only when the design is meant to change, refresh the screenshots with `npm run check:update`.

## Feature tests

`npm test` clicks through every button, form and link in a real browser at desktop and phone width (148 checks), checks that the app follows the real date, repairs damaged saved data, keeps keyboard focus in place, stays readable in dark mode and works offline, and fails on any script error. Both checks pin the clock to Wed, Oct 28, 2026, the day shown in the mockup, so the pages always render the same.

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request. It installs the dependencies, type-checks and builds, fails if `js/app.js` wasn't rebuilt after a change in `src/`, and runs the feature tests. The pixel-for-pixel design check isn't part of it: GitHub's machines draw text slightly differently from the ones the reference screenshots were taken on, so run `npm run check` locally instead.

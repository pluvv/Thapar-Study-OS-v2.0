# Thapar Study OS v2.0

A responsive, local-first study planner built for a Thapar Institute student. It runs as a static site with no build step.

## Included in this MVP
- Overview dashboard with upcoming work and weekly focus totals.
- Subject list with weekly hour targets and difficulty.
- Tasks, assignments, labs, revision items and exam dates, with completion status.
- Suggested weekly study sessions prioritised by due date, with daily caps and configurable session length.
- Recurring weekly timetable blocks with overlap validation.
- Pomodoro focus timer and completed-session log.
- Quick active-recall prompts from pasted notes.
- JSON backup and restore; data persists in browser local storage.

## Deploy to GitHub Pages
1. In repository **Settings → Pages**, select **GitHub Actions** as the source.
2. The included workflow publishes the repository root on every push to `main`.
3. Watch the **Actions** tab. The expected URL after a successful run is https://pluvv.github.io/Thapar-Study-OS-v2.0/.

## Run locally
Open `index.html` in a modern browser. All app logic is bundled into this file.

## Data and privacy
Planner data is stored in local storage in the current browser. Export a backup before clearing browser data. Do not enter passwords or sensitive personal data.

## Scope and honest limitations
This is a functional starter MVP, not a perfect or production-verified system. It does not currently connect to TIET Moodle, call Gemini/Groq/OpenRouter, extract PDF/Office study files, generate adaptive lessons, or sync calendars. Those features require institution/API permissions, secure server-side secret handling and additional end-to-end testing. The recall prompts are generated locally from sentence fragments and are intended as a self-testing aid, not an AI-generated assessment. This is not an official Thapar/TIET service.

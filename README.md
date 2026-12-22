# Thapar Study OS v2.0

A mobile-first, local-first study command centre for Thapar students. Static front end: vanilla HTML/CSS/JavaScript, no build step. Optional Cloudflare Worker for AI and timetable vision extraction. This is an independent student project, not an official TIET service.

## Features currently in the repository
- Dashboard, subject targets, assignments/exams/tasks and completion tracking.
- Deterministic weekly study-plan suggestions from pending task deadlines, with daily caps and adjustable session length.
- Weekly recurring timetable editor with overlap validation.
- Pomodoro timer and completed-session log.
- Active recall prompts from pasted notes.
- Typed, browser voice-dictated and TXT/Markdown uploaded-answer practice with AI feedback through the Worker.
- Due-date notifications while the app is open; best-effort periodic background checks through the service worker on browsers that support Periodic Background Sync and installed PWAs.
- PWA manifest and service-worker cache for basic offline app-shell access.
- Timetable image/PDF upload flow through Gemini vision Worker; extracted rows require manual review before acceptance.
- Material library for PDF, DOCX, PPTX, TXT/Markdown and image imports; PDF.js, Mammoth, JSZip and Tesseract.js perform local text extraction/OCR. Scanned PDFs can be OCR'd after a confirmation.
- AI tutor with Gemini primary / Groq / OpenRouter fallback through a Worker; the tutor can use saved materials, tasks, timetable, mastery and synced Moodle data as context. Interactive lessons generate progressive sections, worked examples, recall checks, answer feedback and browser speech narration; last lesson progress is saved locally.
- Self-reported topic mastery tracker and revision priority list.
- Moodle integration tiers: Web Service API (requires institution-enabled service/token), calendar URL (CORS permitting), manual ICS import.
- Timetable ICS export, full JSON backup/restore for planner and extended study data (sensitive access/calendar keys are excluded). Core and extended local state now recover to safe defaults if stored JSON is malformed; backup restore validates the expected collection shapes before replacing workspace data.

## Run locally
Open `index.html` in a modern browser, or serve the folder with any static server. The app uses localStorage; browser data is not automatically synced between devices.

## GitHub Pages
Repository Settings → Pages → Build and deployment → Source: **GitHub Actions**. A repository owner must set this once; GitHub denies the connected integration permission to enable Pages. After that, run the `Deploy to GitHub Pages` workflow manually from Actions whenever you want to publish. The live URL is shown in the workflow's deployment summary.

## Optional AI Worker deployment
1. In GitHub repository Settings → Secrets and variables → Actions, add `CLOUDFLARE_API_TOKEN` (with Workers Scripts edit permission) and `CLOUDFLARE_ACCOUNT_ID`.
2. Open Actions → **Deploy Cloudflare Worker** → Run workflow. This deploys the Worker defined in `worker/wrangler.toml`.
3. In the Cloudflare dashboard, open the deployed Worker → Settings → Variables and Secrets. Add `APP_ACCESS_KEY` (required; choose a long random value) and `GEMINI_API_KEY`; optionally add `GROQ_API_KEY` and `OPENROUTER_API_KEY` as secrets. Set `OPENROUTER_MODEL` as a variable if needed.
4. In the app's Integrations tab, enter the deployed Worker URL, the same app access key and preferred provider. The Worker fails closed until the access key is configured.

The Worker deployment workflow only deploys code; it does not create or expose provider secrets. Keep all keys in Cloudflare secrets, never in frontend files or Git commits.

API keys belong in Cloudflare Worker secrets only. Never put secrets in frontend JS, GitHub commits, or screenshots. The included Worker supports chat, answer feedback, Gemini timetable extraction, and Moodle sync for the current user's courses, assignments and due dates, assignment submission status, calendar events, quizzes and attempts, course contents/files metadata, grades, forums and discussions where the Moodle service token has the required functions. Unsupported functions are returned as partial-sync errors. Set `APP_ACCESS_KEY` as a Worker secret; API routes reject requests when it is missing or incorrect. The app displays a local request counter (not provider token billing).

## Moodle integration tiers
- Tier 1 connection: enter the exact HTTPS Thapar Moodle cluster URL assigned by your department and a web-service token explicitly issued/enabled by TIET. The token is held in browser session storage (cleared when the tab session ends) and sent over HTTPS to your configured Worker; it is not stored in app settings, backups, or the repository. The Worker accepts only known Thapar LMS hostnames and rejects arbitrary hosts to prevent an open proxy/SSRF. A normal campus login password is not a web-service token. If TIET has not enabled Moodle web services or issued a token with the required functions, API sync cannot work; contact TIET LMS support.
- Tier 1: Moodle Web Service API can expose courses, events, assignments/submission state, quizzes, grades, forums, files and announcements only when the institution enables the required functions and grants a token. The optional Worker implements a Tier 1 sync endpoint for site identity, courses, assignments/submission status, calendar events, quiz lists/attempts, grade items, course-content/file metadata, forum discussions and forum announcements where the Moodle service token exposes the required functions, using the individual student’s TIET-issued web-service token, sent for that sync request only. Moodle function availability varies by site; unsupported functions return an error. The Worker now attempts quiz lists/attempts, grade data, course contents, forums/discussions and per-assignment submission status; availability depends on the functions enabled for the token. Forum announcements are only visible where they are exposed through the returned forum discussions; there is no guaranteed site-wide announcements feed.
- Tier 2: Calendar URL import fetches ICS where browser CORS policy permits. If blocked, download the private calendar file and import it using Tier 3. Treat private calendar URLs as credentials.
- Tier 3: Manual ICS upload imports event summaries and dates locally. This does not import grades, files or quiz attempts.

## Limitations / safety
- DOCX and PPTX text extraction is supported locally in the browser through Mammoth and JSZip; PDF text extraction uses PDF.js. TXT and Markdown imports are supported directly. Scanned/image-only PDFs and images can use best-effort English OCR through Tesseract and may produce incomplete text.
- AI features require a deployed Worker and user-supplied provider keys. Provider fallback only occurs among configured keys.
- Timetable OCR is best-effort and must be checked against the original timetable.
- Moodle endpoints, API permissions, and token availability are institution-controlled and must be confirmed; do not paste campus passwords into this app.
- Mastery scores are self-reported. The planner is deterministic and advisory, not a guarantee of optimal scheduling.
- Browser-closed reminders depend on Periodic Background Sync support, permission and PWA installation; they are not guaranteed on every browser/device. Moodle coverage remains permission-dependent and reports unavailable service functions as partial-sync errors. Voice dictation depends on browser speech-recognition support.


> Deployment note: GitHub Pages deploys automatically on pushes to `main` and can also be started manually from Actions.

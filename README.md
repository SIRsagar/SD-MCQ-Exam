# SD MCQ Exam

An online multiple-choice exam app with a candidate exam flow and an admin panel.
Built by Sagar.

## Features
- Timed MCQ exam with question palette, mark for review, clear answer and auto-submit
- Per-candidate randomisation of question order and option order
- Candidates never see their score
- Admin panel: candidate-wise results, CSV export, exam settings, question bank upload, audit log
- Tab-switch detection and one attempt per Candidate ID
- Answers autosave, so a reload resumes the session with the remaining time

## Run locally
Open `index.html` in a browser. No build step or dependencies.

## Admin access
Demo password: `admin123` (placeholder only; change it in `app.js` before real use).

## Question bank format
Paste JSON, or one question per line in the admin panel:

    Question | Option A | Option B | Option C | Option D | Correct letter

## Limitations
- Data is stored in the browser (`localStorage`), so it is not shared across devices.
- No real authentication, proctoring or load handling. A production version needs a backend and database.

## Project structure
    index.html   page layout
    style.css    styles (light and dark mode)
    app.js       exam logic, admin panel, storage

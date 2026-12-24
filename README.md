# Campus Event Finder

A responsive Campus Event Finder built with plain HTML, CSS, and JavaScript using the exact provided starter data in `events.js`.

## Features
- **Event List:** Displays title, category badge, formatted local date (`YYYY-MM-DD` preserved on `<time>`), and remaining seats (`Full` at `0`).
- **Search & Filter:** Case-insensitive title search combined dynamically with category filters (`All`, `Coding`, `Design`, `Clubs`).
- **RSVP Toggle:** Dynamic RSVP and Cancel RSVP per event, prevents new RSVPs on `Full` events and negative seat counts, and still allows cancellation by users who already RSVP'd.
- **Empty State & Mobile Layout:** Clear message when no events match, responsive layout tested down to `375px` width.
- **Additional (client-side via `localStorage`):** Create Account → Login start screen, editable student profile, pass-style digital tickets (printable), and timestamped booking history. *(Create a demo account on first load to enter the event list.)*

## How to Run
Open `index.html` directly in a browser, or run a local server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Notes & AI Disclosure
I assumed all authentication, seat updates, and booking history run client-side in `localStorage` without a backend, and handled key edge cases including preventing negative seat counts, allowing already-RSVP'd users to cancel `Full` events, parsing `YYYY-MM-DD` dates in local time to prevent timezone day-shifts, and blocking login until an account is created (showing the error only on submit). With two more hours, I would add a real backend with hashed passwords and a database, date/seat sorting, dedicated event detail views, and automated CI tests. I used AI tools (Antigravity) to scaffold and refine the HTML/CSS/JavaScript, implement filtering/RSVP/local profile logic, fetch free Unsplash images, and run automated Node.js and headless Chrome checks. I reviewed the output in the browser and directed the design and behavior myself—including switching to the simple light color palette, adding real college student card photos and a campus background, enlarging the header title, adding printable pass-style tickets with booking history, and enforcing the Create Account → Login flow with submit-only error alerts.

## Project Files
- `index.html` — Starting auth screen, main event finder layout, and Profile / My Passes / History hub.
- `styles.css` — Responsive light-mode styles, ticket pass layout, and print styles.
- `events.js` — Exact unmodified starter data array.
- `app.js` — Search, category filtering, RSVP state/guards, local demo auth, digital passes, and booking history.
- `images/` — Local Unsplash photos for the 6 event cards and landing background.

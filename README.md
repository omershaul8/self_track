# self_track

A simple phone-first web app (installable PWA) for tracking medications and meals. No backend: all data stays on the device in IndexedDB.

## Features
- Medications with times, repeat on chosen weekdays or every N days, start/end dates
- Today checklist: taken / skip / undo, overdue highlighting
- Reminders: calendar (.ics) export for reliable alerts, plus in-app alerts while the app is open
- Optional pill count per medication: decrements when a dose is taken, warns on Today when supply is low, and adds a refill event to the calendar export
- Meal log: one tap per meal (breakfast, lunch, dinner, snack)
- 14-day history and JSON backup/restore

## Reminders on iOS
A closed web app can't fire timed notifications without a push server. The "Add reminders to Calendar" button exports recurring events with alarms, which iOS Calendar handles natively. Re-export after changing a medication.

## Development
```
npm install
npm run dev      # dev server
npm test         # unit tests
npm run build    # production build in dist/
```
Install on iPhone: open the deployed site in Safari → Share → Add to Home Screen.

# PARVAH (परवाह) — care and safety for elders in rural Sikkim

PARVAH is a web app for three kinds of people. It is built for elders first: large text, simple steps, voice and three languages (English, हिन्दी, नेपाली).

| Role | What they do |
|---|---|
| **Senior** | Daily “I AM SAFE” check-in, emergency help (112 / 108 / alert the trusted circle), “Check on me” timer, medicines, appointments, health diary, trusted circle, doctors, voice assistant |
| **Family caregiver** | Honest status of their elder, alerts with a full timeline (acknowledge, call, assign a volunteer, escalate, note, resolve), consented health view, weekly printable report |
| **Community volunteer** | Accept or decline visit requests, mark arrival, welfare checklist (observe and report only), visit outcome |

One person can hold several roles and switch between them from the account menu.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # 50 unit tests (Vitest)
npm run test:e2e   # 12 browser tests + axe scans (Playwright, uses your installed Chrome)
npm run build      # type check + production build into dist/
```

## Important: what this build does **not** do

These limits are shown to users in the app. They must not be hidden.

1. **No server.** All data lives in this browser's IndexedDB. The three roles “see” each other only because they share one device. A real deployment needs a backend behind `src/services/sync.ts`.
2. **No OTP sign-in.** `src/services/auth.ts` returns `unavailable`. The Verify screen says so and offers “Continue on this phone”. The phone number is stored but **not verified**.
3. **No SMS, push or automatic calls.** Alerts appear inside PARVAH only. Every call button is a `tel:` link that opens the phone dialer. PARVAH never claims it contacted emergency services.
4. **Volunteer verification is a label only.** New volunteers show “Verification pending”; there is no coordinator workflow yet.
5. **Welfare scheme details need re-checking.** `src/data/schemes.ts` was last reviewed on 8 Dec 2026. Rules and amounts change; the app tells users to confirm at the official office. Full details are in English only.
6. **Voice depends on the browser.** Speech output uses `speechSynthesis`; voice input uses the browser's speech recognition (Chrome/Edge). Hindi and Nepali quality depends on the voices installed on the device. Intent matching is keyword-based (`src/lib/intents.ts`), not a language model.
7. **One tab at a time.** Two open tabs each hold their own copy of the state; the last one to save wins.
8. **Not a medical device.** No diagnosis, no dose advice, no clinical assessment by volunteers. A medicine with no answer is “Not confirmed”, never “Missed”.

## Privacy model

- Family always sees check-ins and help requests (that is the safety contract).
- Health conditions, medicines and readings are shared with family **only** if the senior allows it (`consents`, step 7 of onboarding or Settings → Privacy).
- Volunteers see only: first name, village, landmark (if allowed), mobility needs (if allowed) and the visit reason. Never health data.
- Records made offline are marked “Waiting to share” and are invisible to family until they sync.
- After one online visit, the production build opens with no internet: `sw.js` (generated at build time in `vite.config.ts`) caches every built file. The dev server has no service worker.
- Notifications never include health details.
- “Delete my information from this phone” clears the store and IndexedDB.

## Architecture

```
src/
  App.tsx              routes, role gates, applies display prefs to <html>, online/offline listeners, 10 s tick
  store/app.ts         Zustand store (persisted to IndexedDB through Dexie): all data and actions
  store/selectors.ts   derived logic: dosesFor, seniorStatus, profileCompletion, sharedOnly, pendingRecords
  store/prefs.ts       display/language prefs (localStorage) and UI state (toasts, network)
  services/            seams to replace in production
    auth.ts            AuthService      → plug in an OTP provider
    sync.ts            SyncService      → plug in an HTTP API; returns accepted ids
    notifications.ts   availableChannels() → add SMS / push channels here
    emergency.ts       numbers and tel: links
    speech.ts          speech output and browser recognition
    db.ts              Dexie key–value table used by the persisted store
  i18n/                en.ts is the source; hi.ts and ne.ts are typed as Messages,
                       so a missing key fails the build
  components/ui        Button, Card, Dialog (native <dialog>), Toggle, Segmented…
  components/care      check-in, SOS, timer, medicines, contacts, incidents
  pages/               auth, onboarding (8 steps), senior, family, volunteer, shared
```

**Sync.** Every record a senior creates carries `sync: 'synced' | 'pending'`. `share()` in the store marks it synced when online, otherwise adds a queue item with any notifications it should raise. Going back online (or “Share now”) calls `flushQueue()`, which pushes through `syncService` and marks accepted records synced. Family and volunteer actions need a connection and are disabled offline.

**Status honesty.** `seniorStatus()` never says “safe”. A check-in means “they were well at that moment”; a missed one is “a reason to check”, not an emergency.

**Accessibility.** All sizes are in `rem`, so the text-size setting (15/16/18/20 px) scales the whole UI. High contrast, reduced motion, relaxed line spacing and a stronger focus ring are data attributes on `<html>`. Touch targets are at least 48 px. Colour pairs are checked against WCAG AA in `src/lib/contrast.test.ts`, which reads the real tokens from `index.css`. Layouts were checked for horizontal overflow at 320 px and at extra-large text on 375 px.

## Tests

`npm test` runs:

- `src/lib/contrast.test.ts` — every text/background token pair ≥ 4.5:1, borders and focus ring ≥ 3:1
- `src/lib/intents.test.ts` — voice intents, including every “Try asking” prompt in all three languages
- `src/i18n/parity.test.ts` — hi/ne have exactly the English keys and keep every `{{variable}}`
- `src/store/logic.test.ts` — dose states, duplicate check-in, offline queue and sync, SOS status flow, volunteer visit rules

`npm run test:e2e` builds the app, serves it with `vite preview` on port 4310 and runs, in Chrome:

- `e2e/flows.spec.ts` — check-in and duplicate tap; help request → family acknowledges → volunteer accepts, arrives, completes → family resolves (volunteer never sees health data); offline check-in queued, hidden from family, shared on reconnect; untaken medicine shows “Not confirmed”, never “Missed”; no sideways scroll at 320 px on 13 pages; app reloads and opens new pages with no internet
- `e2e/a11y.spec.ts` — axe (WCAG 2.2 A/AA + best practice) on every sign-in, onboarding, senior, family and volunteer page, the SOS, medicine and assign dialogs, in Hindi and Nepali, and with high contrast + extra-large text; plus the skip link by keyboard

Axe catches about a third of accessibility problems. Screen-reader use with TalkBack/NVDA was not tested.

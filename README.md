# hotseat — AI mock interviewer

Next.js (App Router) + React + TypeScript, animated with [Motion](https://motion.dev) (Framer Motion).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

The microphone and camera only work on `localhost` or HTTPS.

## Screens

| Route | What it does |
| --- | --- |
| `/` | Upload a resume (drag and drop or browse, PDF/DOC/DOCX, max 5 MB) and enter a role. "Try a sample resume" skips the upload. |
| `/setup` | Real mic permission with a live input meter, a speaker test tone, an optional camera preview, and interview settings (type, length, interviewer style). "Continue in demo mode" works without a mic. |
| `/interview` | Live call: Pip types out each question, a caption shows your answer, then Pip thinks and moves on. Mute, captions, pause, repeat and skip all work. Transcript and live notes are in the sidebar, and the self-view can be dragged. |
| `/report` | Scorecard: overall score count-up, pixel meters, skill cards, filterable per-question feedback, share (copy link) and print to PDF. |

## Animation

- **Pixel blobs** (`components/PixelBlob.tsx`): tiles pop in, rippling out from the centre, then drift. Accent tiles flip now and then. CSS keyframes keep it light.
- **Pip** (`components/Pip.tsx`): blinks; moves its mouth and bobs while speaking; looks aside while listening; tilts while thinking.
- **Motion**: page fade-up (`app/template.tsx`), staggered hero, a sliding highlight on pills, tabs and filters (`layoutId`), list enter and exit (`AnimatePresence`), a spring-in "that's a wrap" card, and a count-up score.
- Honours `prefers-reduced-motion`.

## Project layout

```
app/
  layout.tsx          fonts + InterviewProvider
  template.tsx        route transition
  globals.css         design tokens and shared classes
  page.tsx            upload
  setup/page.tsx      device check + settings
  interview/page.tsx  live call
  report/page.tsx     scorecard
components/
  PixelBlob.tsx  Pip.tsx  ui.tsx (Logo, Pills, PixelMeter, Waveform, Icon, FileChip)
lib/
  types.ts            shared types
  store.tsx           interview state (React context, kept in sessionStorage)
  questions.ts        question bank + buildQuestions(settings)
  useMockInterview.ts the interview loop (simulated)
  report.ts           scoring (mocked)
  media.ts            mic/camera/test-sound helpers
  hooks.ts            useAudioLevel, useCountUp, useStopwatch
```

## Making it real

Everything AI-related is mocked behind three seams. Swap them for your backend:

1. **Resume parsing**: `accept()` in `app/page.tsx`. Upload the file to object storage, then parse it on the server.
2. **The voice loop**: `lib/useMockInterview.ts`. Keep the hook's return shape (`phase`, `pipText`, `youText`, `transcript`, `skip`, `repeat`, `end`). Drive it from a realtime voice stack instead of timers: for example, a LiveKit room with speech-to-text for the candidate, and an LLM plus text-to-speech for Pip.
3. **Scoring**: `buildReport()` in `lib/report.ts`. Send the transcript to an LLM with a rubric and return the same `Report` shape.

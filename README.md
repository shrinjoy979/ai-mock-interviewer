# hotseat — AI mock interviewer

Next.js (App Router) + React + TypeScript, animated with [Motion](https://motion.dev) (Framer Motion).

## Voice

Pip's questions are spoken with **ElevenLabs** (text to speech) and your answers are transcribed with **Deepgram** (speech to text). Both keys stay on the server, in `.env` (copy `.env.example` to start):

```
DEEPGRAM_API_KEY=...
ELEVEN_LABS_API_KEY=...        # 51 characters, starts with sk_
ELEVEN_LABS_VOICE_ID=...       # optional, defaults to "George"
```

How a question goes: Pip's line is spoken and its text appears in step with the audio → your mic records the answer → after about 3 seconds of quiet (or when you press **Done answering**) the recording goes to Deepgram → the transcript lands in the sidebar and Pip moves on. Each answer is transcribed after you finish it, because live streaming from the browser would need a Deepgram key that can create temporary tokens.

Fallbacks: if ElevenLabs fails, questions are typed out on screen and a notice says why. Demo mode (no mic) types out a sample answer instead of recording.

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
| `/` | Upload a resume (drag and drop or browse, PDF/DOC/DOCX, max 5 MB). "Try a sample resume" skips the upload. Once a file is in, the page turns into "what's your story?": the file card (remove, or drop another file to replace it) and three choices: Roast, Improve, or AI interview (paid). |
| `/roast` | Brutally honest feedback: a heat level, a verdict, and one card per weak line with the quote, the roast and a fix. Tick each off as fixed. |
| `/improve` | Rewritten summary and bullets shown before/after. Keep or reject each rewrite, copy them all, or save as PDF. Plus structure tips. |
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
  page.tsx            upload + choose (roast / improve / interview)
  roast/page.tsx      resume roast
  improve/page.tsx    resume rewrite
  setup/page.tsx      device check + settings
  interview/page.tsx  live call
  report/page.tsx     scorecard
components/
  PixelBlob.tsx  Pip.tsx  ui.tsx (Logo, Pills, PixelMeter, Waveform, Icon, FileChip)
lib/
  types.ts            shared types
  store.tsx           interview state (React context, kept in sessionStorage)
  questions.ts        question bank + buildQuestions(settings)
  useVoiceInterview.ts the interview loop (ElevenLabs voice + Deepgram transcription)
  voice.ts            TTS fetch, answer recorder with silence detection, STT fetch
app/api/
  tts/route.ts        POST { text } → ElevenLabs → audio/mpeg
  stt/route.ts        POST audio → Deepgram (nova-3) → { transcript }
  report.ts           scoring (mocked)
  resumeReview.ts     roast + rewrite content (mocked)
  media.ts            mic/camera/test-sound helpers
  hooks.ts            useAudioLevel, useCountUp, useStopwatch
```

## Making it real

Everything AI-related is mocked behind three seams. Swap them for your backend:

1. **Resume parsing**: `accept()` in `app/page.tsx`. Upload the file to object storage, then parse it on the server.
2. **The voice loop**: `lib/useVoiceInterview.ts`. This one is real (see "Voice" below). Pip's questions still come from a fixed bank in `lib/questions.ts`; an LLM could write follow-ups from the transcript.
3. **Scoring**: `buildReport()` in `lib/report.ts`. Send the transcript to an LLM with a rubric and return the same `Report` shape.
4. **Roast and rewrite**: `buildRoast()` / `buildImprovements()` in `lib/resumeReview.ts`, and the fake delay in `useAnalysis()` (`components/ResumeTool.tsx`). Send the parsed resume text to an LLM and return the same shapes.

Set the AI interview price shown on the landing page in `INTERVIEW_PRICE` (`app/page.tsx`).

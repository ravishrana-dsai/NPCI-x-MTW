// Single source of truth for video/audio timing.
// Edited by sync-check.mjs and assemble-final.mjs.

export const VIDEO = "recordings/nazar-demo-final.mp4";
export const VO_DIR = "recordings/voiceover";
export const OUT = "recordings/nazar-demo-with-audio.mp4";

// Voiceover segments. `tempo` speeds up audio without changing pitch.
// `anchors` mark known phrase offsets (raw seconds, before tempo) to enable
// phrase-level sync checks.
export const TIMINGS = [
  {
    file: "vo-1-hook.mp3",
    startMs: 3000,
    gain: 1.0,
    tempo: 1.12,
    anchors: [
      // Hook leads the visual — narrates BEFORE the punchline stat appears.
      { offsetSec: 0.0, phrase: "Har nau second mein...", expectBeat: "Landing page loaded" },
      { offsetSec: 5.5, phrase: "Nazar AI rukta hai...", expectBeat: "9-sec stat visible" },
    ],
  },
  {
    file: "vo-2-demo.mp3",
    startMs: 13500,
    gain: 1.0,
    tempo: 1.12,
    anchors: [
      { offsetSec: 0.0, phrase: "Yeh dekhiye...", expectBeat: "Live demo opens" },
      { offsetSec: 3.5, phrase: "PAY tap karte hi", expectBeat: "PAY tapped" },
      { offsetSec: 5.5, phrase: "Risk score 100 out of 100", expectBeat: "Verdict appears" },
      { offsetSec: 9.0, phrase: "Sirf chaar din purana VPA", expectBeat: "Reasons populate" },
      { offsetSec: 13.5, phrase: "Aur Nazar khud call karta hai", expectBeat: "Verify clicked" },
    ],
  },
  {
    file: "vo-2b-blocked.mp3",
    startMs: 43000,
    gain: 1.0,
    tempo: 1.05,
    anchors: [
      { offsetSec: 0.0, phrase: "Koi response nahi. Payment blocked.", expectBeat: "Payment blocked appears" },
    ],
  },
  {
    file: "vo-3-data.mp3",
    startMs: 46000,
    gain: 1.0,
    tempo: 1.20,
    anchors: [
      { offsetSec: 0.0, phrase: "Aur sabse important baat...", expectBeat: "Data tab opens" },
      { offsetSec: 5.0, phrase: "VPA Central Mapper, UPI Switch, RBI Sachet, CFCFRMS", expectBeat: "Data scroll mid" },
      { offsetSec: 12.5, phrase: "Nazar sirf inko ek verdict mein jodta hai", expectBeat: "Data scroll end" },
    ],
  },
  {
    file: "vo-4-tagline.mp3",
    startMs: 59500,
    gain: 1.0,
    tempo: 1.10,
    anchors: [
      { offsetSec: 0.0, phrase: "Ek nazar, har payment se pehle.", expectBeat: "Closing hold" },
    ],
  },
];

// In-app Nazar AI voice clips that play during the simulated call.
// Layered at lower volume during the call beat (28-42s in video).
// These fill the otherwise-silent stretch with the actual AI verification call.
export const CALL_OVERLAYS = [
  { path: "public/sounds/nazar-line-1.m4a", startMs: 30000, gain: 0.85, tempo: 1.0 },
  { path: "public/sounds/nazar-line-2.m4a", startMs: 33500, gain: 0.85, tempo: 1.0 },
  { path: "public/sounds/nazar-line-3.m4a", startMs: 37000, gain: 0.85, tempo: 1.0 },
  { path: "public/sounds/nazar-line-4.m4a", startMs: 41000, gain: 0.85, tempo: 1.0 },
];

// Visual beats in the video timeline. Edit these whenever the recording script
// changes timing. Sourced from the Playwright recording log.
export const VISUAL_BEATS = [
  { t: 0.0, name: "Intro card visible" },
  { t: 5.0, name: "Landing page loaded" },
  { t: 9.0, name: "9-sec stat visible" },
  { t: 13.0, name: "Live demo opens" },
  { t: 16.0, name: "PAY tapped" },
  { t: 18.0, name: "Verdict appears" },
  { t: 20.0, name: "Reasons populate" },
  { t: 22.0, name: "Coercion phrases visible" },
  { t: 25.0, name: "Verify clicked" },
  { t: 28.0, name: "Start call clicked" },
  { t: 30.0, name: "Call audio begins" },
  { t: 43.0, name: "Payment blocked appears" },
  { t: 46.0, name: "Data tab opens" },
  { t: 50.0, name: "Data scroll mid" },
  { t: 56.0, name: "Data scroll end" },
  { t: 58.0, name: "Closing hold" },
  { t: 61.5, name: "Video ends" },
];

// Sync tolerance in seconds. Anchors landing within this window of their
// expected beat are considered aligned.
export const SYNC_TOLERANCE_SEC = 2.0;

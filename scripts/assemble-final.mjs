// Final assembly: mix 4 voiceover MP3s onto the silent recording.
// Output: recordings/nazar-demo-with-audio.mp4 — ready for upload.
//
// Run: node scripts/assemble-final.mjs

import { execFileSync } from "child_process";
import { existsSync, statSync } from "fs";
import { createRequire } from "module";
import { VIDEO, VO_DIR, OUT, TIMINGS, CALL_OVERLAYS } from "./lib/sync-config.mjs";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");

// Build a unified track list: voice segments (VO_DIR/file) + in-app call overlays (full path).
const TRACKS = [
  ...TIMINGS.map((t) => ({ ...t, path: `${VO_DIR}/${t.file}`, label: t.file })),
  ...(CALL_OVERLAYS || []).map((c) => ({ ...c, label: c.path.split("/").pop() })),
];

function log(prefix, msg) {
  const t = new Date().toISOString().slice(11, 19);
  console.log(`[${t}] ${prefix.padEnd(10)} ${msg}`);
}

// Validate inputs exist
if (!existsSync(VIDEO)) {
  console.error(`Missing video: ${VIDEO}`);
  process.exit(1);
}
for (const t of TRACKS) {
  if (!existsSync(t.path)) {
    console.error(`Missing track: ${t.path}`);
    process.exit(1);
  }
}

log("setup", `video: ${VIDEO} (${(statSync(VIDEO).size / 1024 / 1024).toFixed(2)} MB)`);
TRACKS.forEach((t) => log("setup", `track: ${t.label} @ ${(t.startMs / 1000).toFixed(2)}s gain=${t.gain}`));

// Build the filter_complex graph.
// For each track: optional tempo, adelay (silence padding before), optional volume.
// Then amix all delayed tracks. normalize=0 keeps each track at its set gain.
const filterParts = [];
TRACKS.forEach((t, i) => {
  // Input index in ffmpeg is i+1 (since video is index 0)
  const label = `a${i + 1}`;
  const tempoFilter = t.tempo && t.tempo !== 1.0 ? `atempo=${t.tempo},` : "";
  const volFilter = t.gain && t.gain !== 1.0 ? `,volume=${t.gain}` : "";
  filterParts.push(
    `[${i + 1}:a]${tempoFilter}adelay=${t.startMs}|${t.startMs}${volFilter}[${label}]`,
  );
});
const mixInputs = TRACKS.map((_, i) => `[a${i + 1}]`).join("");
filterParts.push(
  `${mixInputs}amix=inputs=${TRACKS.length}:duration=longest:normalize=0[aout]`,
);
const filterComplex = filterParts.join(";");

// Build ffmpeg args
const args = ["-y", "-i", VIDEO];
TRACKS.forEach((t) => {
  args.push("-i", t.path);
});
args.push(
  "-filter_complex",
  filterComplex,
  "-map",
  "0:v",
  "-map",
  "[aout]",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-ar",
  "44100",
  "-movflags",
  "+faststart",
  OUT,
);

log("ffmpeg", `mixing ${TRACKS.length} audio tracks onto video`);
log("ffmpeg", `output: ${OUT}`);

try {
  execFileSync(ffmpegPath, args, { stdio: ["ignore", "ignore", "inherit"] });
} catch (err) {
  console.error("\nffmpeg failed");
  process.exit(1);
}

const outSize = (statSync(OUT).size / 1024 / 1024).toFixed(2);
log("done", `${OUT} (${outSize} MB)`);
log("done", "ready to upload to Reels / X / LinkedIn");

// Sync verification for nazar-demo-with-audio.mp4.
// Reports voiceover placement vs. visual beats and flags misalignments.
//
// Run: node scripts/sync-check.mjs

import { execFileSync } from "child_process";
import { existsSync } from "fs";
import { createRequire } from "module";
import {
  VIDEO,
  VO_DIR,
  OUT,
  TIMINGS,
  CALL_OVERLAYS,
  VISUAL_BEATS,
  SYNC_TOLERANCE_SEC,
} from "./lib/sync-config.mjs";

const require = createRequire(import.meta.url);
const ffmpegPath = require("ffmpeg-static");

// ANSI colors
const C = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function header(text) {
  console.log(`\n${C.bold}${C.cyan}━━━ ${text} ━━━${C.reset}`);
}

function getDurationSec(path) {
  if (!existsSync(path)) return null;
  try {
    execFileSync(ffmpegPath, ["-i", path], { stdio: "pipe" });
  } catch (err) {
    const out = (err.stderr?.toString() || "") + (err.stdout?.toString() || "");
    const m = out.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
    if (m) return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseFloat(m[3]);
  }
  return null;
}

function fmt(sec) {
  return `${sec.toFixed(2)}s`;
}

function pad(s, w) {
  return String(s).padEnd(w);
}

function statusIcon(deltaSec) {
  const a = Math.abs(deltaSec);
  if (a <= SYNC_TOLERANCE_SEC) return `${C.green}✓${C.reset}`;
  if (a <= SYNC_TOLERANCE_SEC * 2) return `${C.yellow}⚠${C.reset}`;
  return `${C.red}✗${C.reset}`;
}

function statusLabel(deltaSec) {
  const a = Math.abs(deltaSec);
  if (a <= SYNC_TOLERANCE_SEC) return `${C.green}aligned${C.reset}`;
  if (a <= SYNC_TOLERANCE_SEC * 2)
    return `${C.yellow}drift ${deltaSec > 0 ? "+" : ""}${deltaSec.toFixed(1)}s${C.reset}`;
  return `${C.red}MISALIGNED ${deltaSec > 0 ? "+" : ""}${deltaSec.toFixed(1)}s${C.reset}`;
}

// ─── Probe durations ─────────────────────────────────────────────────────────
header("Probing durations");
const videoDur = getDurationSec(VIDEO);
const mixedDur = getDurationSec(OUT);
if (!videoDur) {
  console.error(`${C.red}Missing video: ${VIDEO}${C.reset}`);
  process.exit(1);
}
console.log(`  video:        ${VIDEO} → ${fmt(videoDur)}`);
if (mixedDur) console.log(`  assembled:    ${OUT} → ${fmt(mixedDur)}`);

const segments = TIMINGS.map((t) => {
  const path = `${VO_DIR}/${t.file}`;
  const rawDur = getDurationSec(path);
  const tempo = t.tempo || 1.0;
  const effDur = rawDur ? rawDur / tempo : null;
  const start = t.startMs / 1000;
  const end = effDur ? start + effDur : null;
  return { ...t, path, rawDur, effDur, start, end, tempo, kind: "voice" };
});

// Call overlays are real audio but treated separately (lower volume, ambient).
const overlays = (CALL_OVERLAYS || []).map((c) => {
  const path = c.path;
  const rawDur = getDurationSec(path);
  const tempo = c.tempo || 1.0;
  const effDur = rawDur ? rawDur / tempo : null;
  const start = c.startMs / 1000;
  const end = effDur ? start + effDur : null;
  return {
    ...c,
    file: path.split("/").pop(),
    path,
    rawDur,
    effDur,
    start,
    end,
    tempo,
    kind: "overlay",
  };
});

const allTracks = [...segments, ...overlays];

segments.forEach((s) => {
  const status = s.rawDur ? "" : ` ${C.red}(missing)${C.reset}`;
  console.log(
    `  ${pad(s.file, 18)} ${fmt(s.start)} → ${fmt(s.end || 0)}  ${C.gray}(raw ${fmt(s.rawDur || 0)} × ${s.tempo})${C.reset}${status}`,
  );
});
if (overlays.length) {
  console.log(`  ${C.gray}— Call overlays (lower-volume ambient layer) —${C.reset}`);
  overlays.forEach((o) => {
    console.log(
      `  ${pad(o.file, 18)} ${fmt(o.start)} → ${fmt(o.end || 0)}  ${C.gray}(gain ${o.gain})${C.reset}`,
    );
  });
}

// ─── Overlap detection ───────────────────────────────────────────────────────
header("Overlap check");
let overlaps = 0;
for (let i = 0; i < segments.length; i++) {
  for (let j = i + 1; j < segments.length; j++) {
    const a = segments[i];
    const b = segments[j];
    if (!a.end || !b.end) continue;
    if (a.start < b.end && b.start < a.end) {
      const overlapStart = Math.max(a.start, b.start);
      const overlapEnd = Math.min(a.end, b.end);
      console.log(
        `  ${C.red}✗ ${a.file} overlaps ${b.file} from ${fmt(overlapStart)} to ${fmt(overlapEnd)}${C.reset}`,
      );
      overlaps++;
    }
  }
}
if (overlaps === 0) console.log(`  ${C.green}✓ no overlaps${C.reset}`);

// ─── Gap detection ───────────────────────────────────────────────────────────
header("Silence gap analysis");
// Include overlays — they fill what would otherwise be silence.
const sorted = [...allTracks].filter((s) => s.end).sort((a, b) => a.start - b.start);
const gaps = [];
let cursor = 0;
sorted.forEach((s) => {
  if (s.start > cursor + 0.1) gaps.push({ from: cursor, to: s.start, kind: "before " + s.file });
  cursor = Math.max(cursor, s.end);
});
if (cursor < videoDur - 0.5) {
  gaps.push({ from: cursor, to: videoDur, kind: "trailing silence" });
}

gaps.forEach((g) => {
  const len = g.to - g.from;
  let label;
  if (len < 1.0) label = `${C.gray}small breath${C.reset}`;
  else if (len < 4.0) label = `${C.green}OK pause${C.reset}`;
  else if (len < 8.0) label = `${C.yellow}long silence — consider tightening${C.reset}`;
  else label = `${C.red}very long silence — likely a missed beat${C.reset}`;
  console.log(`  ${fmt(g.from)} → ${fmt(g.to)}  (${fmt(len)})  ${g.kind} — ${label}`);
});
if (gaps.length === 0) console.log(`  ${C.green}✓ no significant gaps${C.reset}`);

// ─── Visual beat coverage ────────────────────────────────────────────────────
header("Visual beat coverage");
console.log(`  ${C.gray}For each visual beat, which voiceover (if any) is playing.${C.reset}\n`);

VISUAL_BEATS.forEach((beat) => {
  const voice = segments.find(
    (s) => s.end && s.start <= beat.t && beat.t <= s.end,
  );
  const overlay = overlays.find(
    (o) => o.end && o.start <= beat.t && beat.t <= o.end,
  );
  let tag;
  if (voice) tag = `${C.green}▶ ${voice.file}${C.reset}`;
  else if (overlay) tag = `${C.blue}○ ${overlay.file}${C.reset} ${C.gray}(call overlay)${C.reset}`;
  else tag = `${C.gray}— silence${C.reset}`;
  console.log(`  ${pad(fmt(beat.t), 8)} ${pad(beat.name, 28)} ${tag}`);
});

// ─── Phrase-level anchor alignment ───────────────────────────────────────────
header("Phrase-to-beat alignment");
console.log(`  ${C.gray}Each anchor phrase compared with its expected visual beat. Tolerance: ${SYNC_TOLERANCE_SEC}s.${C.reset}\n`);

const beatMap = Object.fromEntries(VISUAL_BEATS.map((b) => [b.name, b.t]));
const misalignments = [];

segments.forEach((s) => {
  if (!s.anchors?.length) return;
  console.log(`  ${C.bold}${s.file}${C.reset} (starts ${fmt(s.start)} @ ${s.tempo}x)`);
  s.anchors.forEach((a) => {
    const playsAt = s.start + a.offsetSec / s.tempo;
    const expectedAt = beatMap[a.expectBeat];
    if (expectedAt == null) {
      console.log(`    ${C.gray}? unknown beat "${a.expectBeat}"${C.reset}`);
      return;
    }
    const delta = playsAt - expectedAt;
    const status = statusIcon(delta);
    const lbl = statusLabel(delta);
    console.log(
      `    ${status} ${pad('"' + a.phrase + '"', 50)} plays @ ${fmt(playsAt)}  expects ${fmt(expectedAt)}  ${lbl}`,
    );
    if (Math.abs(delta) > SYNC_TOLERANCE_SEC) {
      misalignments.push({
        segment: s.file,
        phrase: a.phrase,
        playsAt,
        expectedAt,
        delta,
      });
    }
  });
});

// ─── Recommendations ─────────────────────────────────────────────────────────
header("Recommendations");
if (misalignments.length === 0 && overlaps === 0 && gaps.every((g) => g.to - g.from < 4.0)) {
  console.log(`  ${C.green}${C.bold}✓ All checks passed. Ready to ship.${C.reset}`);
} else {
  if (overlaps > 0) {
    console.log(`  ${C.red}• Resolve ${overlaps} overlap(s) above — overlapping VO sounds chaotic.${C.reset}`);
  }
  misalignments.forEach((m) => {
    const direction = m.delta > 0 ? "earlier" : "later";
    const segConfig = TIMINGS.find((t) => t.file === m.segment);
    const newStartSec = (segConfig.startMs / 1000) - m.delta;
    console.log(
      `  ${C.yellow}• ${m.segment} "${m.phrase.slice(0, 40)}..." is ${Math.abs(m.delta).toFixed(1)}s ${direction === "earlier" ? "late" : "early"}.${C.reset}`,
    );
    console.log(
      `    ${C.gray}Suggested: set ${m.segment} startMs to ${Math.max(0, Math.round(newStartSec * 1000))} (currently ${segConfig.startMs})${C.reset}`,
    );
  });
  const bigGaps = gaps.filter((g) => g.to - g.from >= 4.0);
  bigGaps.forEach((g) => {
    console.log(
      `  ${C.yellow}• Silence ${fmt(g.from)} → ${fmt(g.to)} (${fmt(g.to - g.from)}) — consider extending an adjacent segment or shifting timings.${C.reset}`,
    );
  });
}

console.log();
console.log(
  `${C.gray}Edit scripts/lib/sync-config.mjs to update TIMINGS or VISUAL_BEATS, then re-run.${C.reset}`,
);
console.log(
  `${C.gray}After changes: node scripts/assemble-final.mjs && node scripts/sync-check.mjs${C.reset}\n`,
);

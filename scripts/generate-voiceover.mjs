// Generates the 4-segment Hinglish voiceover via ElevenLabs API.
// Reads ELEVENLABS_API_KEY from .env.local
// Outputs MP3s to recordings/voiceover/

import { writeFileSync, mkdirSync, readFileSync, existsSync } from "fs";
import { join } from "path";

// --- Load .env.local manually (no dotenv dependency) ---
function loadEnv() {
  const p = ".env.local";
  if (!existsSync(p)) return;
  const lines = readFileSync(p, "utf8").split("\n");
  for (const line of lines) {
    const m = line.match(/^([A-Z_]+)=(.+)$/);
    if (m) process.env[m[1]] = m[2].trim();
  }
}
loadEnv();

const API_KEY = process.env.ELEVENLABS_API_KEY;
if (!API_KEY) {
  console.error("Missing ELEVENLABS_API_KEY in .env.local");
  process.exit(1);
}

const MODEL_ID = "eleven_multilingual_v2";

// Default voice — Sarah, a common ElevenLabs voice that works with multilingual_v2.
// Override by setting ELEVENLABS_VOICE_ID in .env.local for a specific (e.g. Indian) voice.
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMAC"; // Sarah
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID;

const VOICE_SETTINGS = {
  stability: 0.5,
  similarity_boost: 0.75,
  style: 0.3,
  use_speaker_boost: true,
};

const OUT_DIR = "recordings/voiceover";
mkdirSync(OUT_DIR, { recursive: true });

// The 4 segments matching VOICEOVER_NOTES.md
const SEGMENTS = [
  {
    name: "vo-1-hook",
    label: "Hook + Solution",
    text:
      'Har nau second mein, <break time="200ms"/> ek Indian UPI scam ka shikaar ban raha hai. ' +
      '<break time="500ms"/> Nazar AI rukta hai us ek second mein, jab paisa jaane wala hai. ' +
      '<break time="300ms"/> Aur dikhata hai, jo bank nahi dikhata.',
  },
  {
    name: "vo-2-demo",
    label: "Demo flow (split, part 1)",
    text:
      'Yeh dekhiye. <break time="250ms"/> Customer Care Help ko, pandrah hazaar rupees. ' +
      '<break time="500ms"/> PAY tap karte hi, <break time="300ms"/> Nazar ka risk score: ' +
      '<break time="200ms"/> 100 out of 100. <break time="350ms"/> High risk. ' +
      '<break time="600ms"/> Sirf chaar din purana VPA. <break time="200ms"/> Unyaasi alag log paise bhej rahe hain. ' +
      '<break time="200ms"/> Saintaalis scam reports. ' +
      '<break time="500ms"/> Aur Nazar khud call karta hai payee ko, verify karne ke liye.',
  },
  {
    name: "vo-2b-blocked",
    label: "Payment blocked outcome (split, part 2)",
    text: 'Koi response nahi. <break time="300ms"/> Payment blocked.',
  },
  {
    name: "vo-3-data",
    label: "Data proof",
    text:
      'Aur sabse important baat: <break time="300ms"/> yeh sab data NPCI ke paas, pehle se hai. ' +
      '<break time="500ms"/> VPA Central Mapper. <break time="200ms"/> UPI Switch logs. ' +
      '<break time="200ms"/> RBI Sachet. <break time="200ms"/> CFCFRMS feed. ' +
      '<break time="400ms"/> Nazar sirf inko, ek verdict mein jodta hai.',
  },
  {
    name: "vo-4-tagline",
    label: "Closing tagline",
    text: 'Ek nazar, <break time="400ms"/> har payment se pehle.',
  },
];

function log(prefix, msg) {
  const t = new Date().toISOString().slice(11, 19);
  console.log(`[${t}] ${prefix.padEnd(14)} ${msg}`);
}

async function findBestVoice() {
  log("voices", "fetching voice library");
  const res = await fetch("https://api.elevenlabs.io/v1/voices", {
    headers: { "xi-api-key": API_KEY },
  });
  if (!res.ok) {
    throw new Error(`/voices failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  const voices = data.voices || [];
  log("voices", `${voices.length} voices in library`);

  // Score voices for Hinglish narration suitability
  const PREFERRED_NAMES = [
    /monika/i,
    /niraj/i,
    /anika/i,
    /priya/i,
    /riya/i,
    /bhuvi/i,
    /raju/i,
    /ananya/i,
  ];

  const isIndianish = (v) => {
    const labels = v.labels || {};
    const txt = `${v.name} ${labels.accent || ""} ${labels.language || ""} ${labels.description || ""}`.toLowerCase();
    return /hindi|indian|india/.test(txt);
  };
  const isFemale = (v) => /female/i.test(v.labels?.gender || "");

  // Pass 1: exact-name Indian female voice
  for (const re of PREFERRED_NAMES) {
    const hit = voices.find((v) => re.test(v.name));
    if (hit) {
      log("voices", `matched preferred name: ${hit.name}`);
      return hit;
    }
  }
  // Pass 2: any voice labeled Hindi/Indian, prefer female
  const indianFemale = voices.find((v) => isIndianish(v) && isFemale(v));
  if (indianFemale) {
    log("voices", `matched Indian female: ${indianFemale.name}`);
    return indianFemale;
  }
  const indianAny = voices.find(isIndianish);
  if (indianAny) {
    log("voices", `matched Indian voice: ${indianAny.name}`);
    return indianAny;
  }
  // Pass 3: fallback to first female voice
  const anyFemale = voices.find(isFemale);
  if (anyFemale) {
    log("voices", `falling back to female voice: ${anyFemale.name}`);
    return anyFemale;
  }
  // Last resort
  log("voices", `falling back to first available: ${voices[0]?.name}`);
  return voices[0];
}

async function generateSegment(voiceId, segment) {
  log("generate", `${segment.name} (${segment.label}) — ${segment.text.length} chars`);
  // 128kbps MP3 — Starter+ tier. Sonically identical to 192 for spoken word.
  // Regenerate API key to unlock 192kbps on Creator+ tier.
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": API_KEY,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: segment.text,
      model_id: MODEL_ID,
      voice_settings: VOICE_SETTINGS,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Generate failed for ${segment.name}: ${res.status} ${errText}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const out = join(OUT_DIR, `${segment.name}.mp3`);
  writeFileSync(out, buf);
  log("saved", `${out} (${(buf.length / 1024).toFixed(1)} KB)`);
}

(async () => {
  try {
    log("config", `voice_id=${VOICE_ID} (override with ELEVENLABS_VOICE_ID)`);
    log("config", `model=${MODEL_ID} stability=${VOICE_SETTINGS.stability} similarity=${VOICE_SETTINGS.similarity_boost} style=${VOICE_SETTINGS.style}`);

    // Try to enrich with voice name if voices_read permission exists.
    try {
      const v = await findBestVoice();
      if (v) log("voices", `library voice picked: ${v.name} (${v.voice_id}) — consider setting ELEVENLABS_VOICE_ID=${v.voice_id}`);
    } catch (e) {
      log("voices", `(skipping voice lookup: ${e.message.slice(0, 80)})`);
    }

    for (const seg of SEGMENTS) {
      await generateSegment(VOICE_ID, seg);
    }

    log("done", `${SEGMENTS.length} MP3s written to ${OUT_DIR}/`);
    log("done", "Next: drop these into CapCut alongside nazar-demo-final.mp4");
  } catch (err) {
    console.error("\nGeneration failed:", err.message);
    process.exit(1);
  }
})();

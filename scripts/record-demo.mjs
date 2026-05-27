// Nazar end-to-end demo recorder (v2 — simpler, robust).
// Drives Chromium through the full flow, records vertical 9:16 video.
//
// Run:  node scripts/record-demo.mjs
// Out:  ./recordings/<auto-named>.webm
//
// Audio is NOT captured (Playwright limitation). Add narration + simulated
// AI voice (public/sounds/nazar-line-*.m4a) in CapCut as overlay tracks.

import { chromium } from "playwright";
import { mkdirSync, readdirSync, statSync, renameSync, existsSync } from "fs";
import { join } from "path";

const OUT_DIR = "./recordings";
const URL = "http://localhost:3000";

const VIEWPORT = { width: 540, height: 960 };
const RECORD_SIZE = { width: 1080, height: 1920 };

mkdirSync(OUT_DIR, { recursive: true });

// Self-contained intro card — animates in, holds, hands off to the demo.
const INTRO_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=540">
<title>Nazar</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Instrument+Serif&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; background: #f4f2ed; font-family: 'Inter', system-ui, sans-serif; color: #0b1437; overflow: hidden; }
  body::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(circle at 1px 1px, rgba(11,20,55,0.05) 1px, transparent 0);
    background-size: 18px 18px;
    pointer-events: none;
  }
  .wrap {
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    padding: 48px;
    text-align: center;
  }
  .eye {
    width: 160px;
    height: 160px;
    filter: drop-shadow(0 24px 48px rgba(11, 20, 55, 0.22));
  }
  .wordmark {
    font-family: 'Instrument Serif', Georgia, serif;
    font-size: 96px;
    line-height: 1;
    letter-spacing: -0.02em;
    margin-top: 8px;
  }
  .tagline {
    font-family: 'Instrument Serif', Georgia, serif;
    font-size: 34px;
    line-height: 1.18;
    color: #0b1437;
    opacity: 0.88;
    margin-top: 4px;
    max-width: 440px;
  }
  .meta {
    margin-top: 32px;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 9px 20px;
    border-radius: 999px;
    background: rgba(11, 20, 55, 0.07);
    font-size: 13px;
    letter-spacing: 0.10em;
    text-transform: uppercase;
    color: #0b1437;
    font-weight: 500;
  }
  .dot {
    width: 9px;
    height: 9px;
    background: #ffb020;
    border-radius: 50%;
    animation: pulse 1.6s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 0.45; transform: scale(0.85); }
    50% { opacity: 1; transform: scale(1.15); }
  }
  .fade { animation: fadeUp 700ms ease-out both; }
  .fade:nth-child(1) { animation-delay: 0ms; }
  .fade:nth-child(2) { animation-delay: 140ms; }
  .fade:nth-child(3) { animation-delay: 280ms; }
  .fade:nth-child(4) { animation-delay: 540ms; }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
</head>
<body>
<div class="wrap">
  <svg class="eye fade" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-label="Nazar">
    <path d="M4 32 C 16 12, 48 12, 60 32 C 48 52, 16 52, 4 32 Z" fill="#0B1437"/>
    <circle cx="32" cy="32" r="14" fill="#1F2A6B"/>
    <circle cx="32" cy="32" r="10.5" fill="none" stroke="#FFB020" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="5.5" fill="#05091F"/>
    <circle cx="34.5" cy="29.5" r="1.6" fill="#FFFFFF"/>
  </svg>
  <div class="wordmark fade">Nazar</div>
  <div class="tagline fade">Ek nazar,<br>har payment se pehle.</div>
  <div class="meta fade"><span class="dot"></span>MTW × NPCI 2026 · Concept</div>
</div>
</body>
</html>`;

function log(step, msg) {
  const t = new Date().toISOString().slice(11, 19);
  console.log(`[${t}] ${step.padEnd(14)} ${msg}`);
}

async function reveal(page, locator, hold = 1200) {
  await locator.waitFor({ state: "visible", timeout: 12000 });
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(hold);
}

(async () => {
  log("setup", `viewport ${VIEWPORT.width}x${VIEWPORT.height}, record ${RECORD_SIZE.width}x${RECORD_SIZE.height}`);

  const browser = await chromium.launch({
    headless: false,
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--disable-blink-features=AutomationControlled",
    ],
  });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    recordVideo: { dir: OUT_DIR, size: RECORD_SIZE },
  });

  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  // === BEAT 0: Intro card ===
  log("beat-0", "rendering intro card");
  await page.setContent(INTRO_HTML, { waitUntil: "load" });
  // Wait for Instrument Serif to load so wordmark renders correctly
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(3200); // animation (~1.2s) + hold (~2s)

  // === BEAT 1: Landing + Concept stat ===
  log("beat-1", "loading landing page");
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(2200);

  log("beat-1", "switching to Concept tab");
  await page.locator('button:has-text("Concept")').first().click();
  await page.waitForTimeout(900);

  log("beat-1", "revealing the 9-sec stat");
  await reveal(page, page.locator("text=From scam SMS to money gone").first(), 2400);

  // === BEAT 2: Live demo flow ===
  log("beat-2", "switching to Live demo");
  await page.locator('button:has-text("Live demo")').first().click();
  await page.waitForTimeout(1300);

  log("beat-2", "revealing PAY button");
  const payBtn = page.locator('button:has-text("PAY")').first();
  await reveal(page, payBtn, 1500);

  log("beat-2", "tapping PAY");
  await payBtn.click();

  log("beat-2", "waiting for Nazar verdict");
  await page.waitForSelector("text=Why Nazar flagged this", { timeout: 20000 });
  await page.waitForTimeout(2400); // gauge sweep + headline

  log("beat-2", "revealing reasons section");
  await reveal(
    page,
    page.locator("text=Why Nazar flagged this").first(),
    2800,
  );

  log("beat-2", "revealing coercion phrases (if present)");
  const coercion = page.locator("text=Coercive language detected").first();
  if (await coercion.count()) {
    await coercion.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
  }

  log("beat-2", "revealing action row + Verify button");
  const verifyBtn = page.locator('button:has-text("Verify with call")');
  await reveal(page, verifyBtn, 1800);

  log("beat-2", "tapping Verify with call");
  await verifyBtn.click();
  await page.waitForTimeout(800);

  log("beat-2", "phone dialog: revealing Start call");
  const startCallBtn = page.locator('button:has-text("Start call")');
  await reveal(page, startCallBtn, 1200);

  log("beat-2", "tapping Start call (simulated)");
  await startCallBtn.click();

  log("beat-2", "letting the simulated call play out");
  try {
    await page.waitForSelector("text=Payment blocked", { timeout: 30000 });
    log("beat-2", "hit Payment blocked state");
  } catch {
    log("beat-2", "timeout waiting for blocked — continuing");
  }

  log("beat-2", "revealing blocked screen result");
  const blockedTitle = page.locator("text=Payment blocked").first();
  if (await blockedTitle.count()) {
    await blockedTitle.scrollIntoViewIfNeeded();
  }
  await page.waitForTimeout(2800);

  // === BEAT 3: Data proof ===
  log("beat-3", "switching to Data access tab");
  await page.locator('button:has-text("Data access")').first().click();
  await page.waitForTimeout(1300);

  log("beat-3", "cinematic slow scroll");
  // Use window scroll with a guarded loop (max iterations) — page-level scroll.
  await page.evaluate(async () => {
    const ms = (n) => new Promise((r) => setTimeout(r, n));
    const maxIterations = 600; // hard cap
    let i = 0;
    let last = -1;
    while (i < maxIterations) {
      window.scrollBy(0, 2);
      await ms(14);
      i++;
      // Stop when we can't scroll further
      const cur = window.scrollY;
      if (cur === last) break;
      last = cur;
      if (i % 50 === 0) {
        // intermediate hold on each signal card
        await ms(120);
      }
    }
  });
  await page.waitForTimeout(1500);

  // === BEAT 4: Closing hold ===
  log("beat-4", "returning to top + Live demo");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await page.waitForTimeout(900);
  await page.locator('button:has-text("Live demo")').first().click();
  await page.waitForTimeout(2800);

  log("close", "closing context (writes video)");
  await context.close();
  await browser.close();

  // Rename the latest webm for clarity
  const files = readdirSync(OUT_DIR)
    .filter((f) => f.endsWith(".webm") && !f.startsWith("nazar-demo-"))
    .map((f) => ({ f, mtime: statSync(join(OUT_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);

  if (files.length) {
    const newest = files[0].f;
    const renamed = `nazar-demo-${Date.now()}.webm`;
    const src = join(OUT_DIR, newest);
    const dst = join(OUT_DIR, renamed);
    if (!existsSync(dst)) {
      try {
        renameSync(src, dst);
      } catch {}
    }
    log("done", `video saved → ${dst}`);
  } else {
    log("done", "no new video file found in " + OUT_DIR);
  }
})();

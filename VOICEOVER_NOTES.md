# Nazar Voiceover Notes for ElevenLabs

> Paste-ready spec for generating the voiceover that goes on top of `recordings/nazar-demo-final.mp4` (61.5s, vertical 9:16). Add the generated MP3 as an overlay track in CapCut.

---

## 1. Voice + model setup

### Pick a voice
Browse the ElevenLabs **Voice Library** and filter by language **Hindi**. Recommended profiles (in priority order):

1. **Monika Sogam — Hindi Modulated** — warm, urban Indian English with natural Hinglish blend. Best fit for the trust-coded narrator we want.
2. **Niraj** if you prefer a male voice — calm, confident, broadcast-quality Hindi-English.
3. **Anika** or any "Indian English female, conversational" voice in their voice marketplace.

If you have your own voice cloned, use that for maximum authenticity.

### Model selection
**Eleven Multilingual v2** is the right choice. It handles Hindi + English in one sentence without distortion. Do NOT use `eleven_turbo_v2.5` for Hinglish — the English-only models mangle words like "shikaar", "rukta hai", "hazaar".

If you have access to **Eleven v3** (alpha) try it first. It's noticeably better at code-switching between Hindi and English.

### Voice settings (the sliders)

| Slider | Value | Why |
|---|---|---|
| **Stability** | **45-50%** | Higher = more consistent but flat. Lower = more emotional but unpredictable. 45-50 is the sweet spot for a 1-minute narration. |
| **Similarity Boost** | **75-80%** | Keeps the voice recognizably itself across the whole clip. |
| **Style Exaggeration** | **30-35%** | Adds gentle emphasis on punchlines. Above 50 gets theatrical. |
| **Speaker Boost** | **ON** | Improves clarity, no cost. |

### Output format
Generate as **MP3 at 192 kbps**. That's fine for video overlay. (PCM/WAV is overkill.)

---

## 2. Generate in 4 segments (NOT one shot)

ElevenLabs quality degrades on long single generations. Break the script into 4 segments, generate each separately, then concat in CapCut. This also lets you regenerate just one segment if it's off, instead of the whole thing.

For each segment below, paste the **text** field into ElevenLabs verbatim. The break tags (`<break time="Xms"/>`) are honored and control pacing.

---

### Segment 1 — Hook + Solution (target ~12s, video 3-15s)

**Tone:** start serious and slightly urgent. Soften by the end of the second sentence.

```
Har nau second mein, <break time="200ms"/> ek Indian UPI scam ka shikaar ban raha hai. <break time="500ms"/> Nazar AI rukta hai us ek second mein, jab paisa jaane wala hai. <break time="300ms"/> Aur dikhata hai, jo bank nahi dikhata.
```

**Pronunciation guard:**
- "Nazar" → ElevenLabs usually nails it. If it sounds like "nah-zer", try writing it as "Nuh-zar" or "Nazaar" instead.
- "shikaar" → if mangled, write as "shi-kaar"

---

### Segment 2 — Demo flow (target ~22s, video 15-37s)

**Tone:** observational, like you're showing a friend. Slight rise on "100 out of 100".

```
Yeh dekhiye. <break time="250ms"/> Customer Care Help ko, pandrah hazaar rupees. <break time="500ms"/> PAY tap karte hi, <break time="300ms"/> Nazar ka risk score: <break time="200ms"/> 100 out of 100. <break time="350ms"/> High risk. <break time="600ms"/> Sirf chaar din purana VPA. <break time="200ms"/> Unyaasi alag log paise bhej rahe hain. <break time="200ms"/> Saintaalis scam reports. <break time="500ms"/> Aur Nazar khud call karta hai payee ko, verify karne ke liye. <break time="400ms"/> Koi response nahi. <break time="300ms"/> Payment blocked.
```

**Number pronunciation tips:**
- ₹15,000 → **"pandrah hazaar rupees"** (15 thousand) — sounds natural, not robotic
- "4 days" → **"chaar din"** is friendlier than "four din" or "4 din"
- "89 senders" → **"unyaasi alag log"** (89 different people) — more natural than reading the digit
- "47 scam reports" → **"saintaalis scam reports"**

**Pronunciation guard:**
- "Saintaalis" → if it stumbles, try "Sain-taa-lis" with hyphens
- "Unyaasi" → write as "Unn-yaasi" if it stumbles

---

### Segment 3 — Data proof (target ~13s, video 37-50s)

**Tone:** quiet confidence. This is the "punchline that lands without raising your voice" moment.

```
Aur sabse important baat: <break time="300ms"/> yeh sab data NPCI ke paas, pehle se hai. <break time="500ms"/> VPA Central Mapper. <break time="200ms"/> UPI Switch logs. <break time="200ms"/> RBI Sachet. <break time="200ms"/> CFCFRMS feed. <break time="400ms"/> Nazar sirf inko, ek verdict mein jodta hai.
```

**Pronunciation guard:**
- "NPCI" → spell-out works: "N-P-C-I"
- "VPA" → "V-P-A" (letter by letter)
- "UPI" → ElevenLabs usually says "you-pee-eye" naturally. If it says "ooo-pee" instead, write as "yoo-pee-aaye"
- "Sachet" → "sachet" (sa-shay, Hindi pronunciation) — if it says "say-shay" (French), rewrite as "Sachet portal"
- "CFCFRMS" → spelling-out: "C-F-C-F-R-M-S" works. If it stumbles, just say "the Cybercrime feed" instead.

---

### Segment 4 — Closing tagline (target ~5s, video 56-61s)

**Tone:** slow, deliberate. Almost a whisper at the end.

```
Ek nazar, <break time="400ms"/> har payment se pehle.
```

**Critical:** this is the brand sign-off. Generate this 3-4 times and pick the most resonant take. Don't accept the first attempt.

---

## 3. Pacing checklist (when you assemble in CapCut)

The video runtime is **61.5 seconds**. The intro card is **0-3.5s** — leave it silent or add a single soft brand tone. Voiceover starts at ~3.5s and ends by ~60s.

Approximate timeline:

| Video time | What's on screen | Voiceover segment |
|---|---|---|
| 0-3.5s | Intro card (logo + tagline animate in) | (silent, or 1s ambient music sting) |
| 3.5-7s | Landing page hold | Segment 1 starts (Hook) |
| 7-15s | Concept stat zoom | Segment 1 ends (Solution) |
| 15-20s | Live demo, form visible | Segment 2 starts (Demo intro) |
| 20-30s | Verdict reveal + reasons | Segment 2 middle (risk score + reasons) |
| 30-37s | Verify call + Payment blocked | Segment 2 ends (call beat) |
| 37-50s | Data access tab scroll | Segment 3 (Data proof) |
| 50-58s | Closing hold | Brief silence, then... |
| 58-61s | Logo + tagline | Segment 4 (Tagline) |

When you drop the 4 segments into CapCut, **align Segment 1 to start at 3.5s** (after the intro card animates in). Don't anchor to 0s — the intro card needs its silent moment.

---

## 4. After generating

### Bulk download
Inside the ElevenLabs project, select all 4 generations and use **History → Download** to grab all MP3s at once.

### Naming convention
Rename them so the order is obvious:
```
vo-1-hook.mp3
vo-2-demo.mp3
vo-3-data.mp3
vo-4-tagline.mp3
```

### In CapCut
1. New project, import `nazar-demo-final.mp4` (it has a silent audio track already)
2. Drop the 4 voiceover MP3s onto a new audio track above the video
3. Align Segment 1 to ~3.5s mark
4. Use CapCut's "Auto Subtitles" → English to burn captions (60% of Reels viewers watch muted)
5. Manual cleanup: the auto-captioner will mangle "Nazar" → fix to "Nazar" everywhere
6. Light background music at -22 dB (CapCut library → "Tension/Resolve" category, anything ambient)
7. Add the in-app AI voice clips (`public/sounds/nazar-line-1.m4a` through `4.m4a`) layered DURING the call beat (video 30-37s). These are the actual Nazar AI agent voice that judges should hear "in the call" — drop them on a separate audio track, lower volume than the main voiceover (-6 dB).

### Export
- Format: MP4
- Resolution: 1080×1920
- Frame rate: 30 fps
- Bitrate: high

---

## 5. Iteration tips

If a generated take sounds off:
- **Too flat / monotone** → drop Stability to 35-40
- **Too dramatic / inconsistent** → raise Stability to 55-60
- **Voice doesn't sound Indian enough** → switch voice; settings can't fix this
- **Numbers sound robotic** → spell them out in Hindi (as in the tips above)
- **Random English accent on a Hindi word** → put the Hindi word inside quotes or rewrite phonetically

If a whole segment is wrong, regenerate **only that segment**. Don't redo everything.

---

## 6. Compliance check before publishing

The voiceover doesn't violate any contest rules but verify:

- [ ] No mention of "PhonePe", "Google Pay", "Paytm" or any other UPI app (only BHIM appears visually on screen)
- [ ] No claim of real bank linking
- [ ] No comparison with other apps
- [ ] Final tagline matches `lib/constants.ts` → `APP_TAGLINE` value

---

## 7. Quick reference card

**Voice:** Monika Sogam (Hindi Modulated) or equivalent Indian English female
**Model:** Eleven Multilingual v2
**Stability / Similarity / Style:** 50 / 75 / 30
**Output:** MP3 @ 192kbps, 4 separate generations
**Total runtime:** ~52 seconds of voice spread across 61.5 seconds of video
**First voice cue:** 3.5 seconds into the video
**Brand sign-off:** "Ek nazar, har payment se pehle."

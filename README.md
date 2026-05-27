# Nazar — AI safety overlay for UPI payments

> **"Saaf nazar, surakshit payment."** A safety layer that intercepts the gap between bank confirmation and *tap pay* — exactly where UPI push-payment scams still succeed.

Built for the **Mumbai Tech Week × NPCI #AIInDigitalPayments** contest.

---

## What it does

When a user is about to send money via UPI, Nazar:

1. **Analyses the payee VPA** with Google **Gemini** — looks at VPA age, velocity, name-pattern (impersonation), prior scam reports, and message coercion signals.
2. **Renders a clear risk verdict** (Safe / Caution / High-Risk) with a 0–100 score and 3 plain-English reasons.
3. For high-risk payees, places a **real outbound voice call** via **Vapi.ai**, asks the recipient to confirm name and intent in Hinglish, and shows a live transcript.
4. **Blocks the payment** if the recipient hangs up, stays silent, or doesn't pick up.

---

## Demo flow

| Step | Try this | Expected |
|---|---|---|
| 1 | Pick `customercare.help@upi`, ₹15,000, "Urgent KYC update required" | HIGH_RISK with 3 reasons |
| 2 | Click **Verify with call** → use default phone or your own | Live transcript appears, second device rings (when Vapi is configured) |
| 3 | Recipient hangs up / stays silent | Payment **BLOCKED** screen with "₹15,000 saved" |
| 4 | Try `rahul.sharma@upi`, ₹500 | SAFE / PROCEED with no call required |
| 5 | Try `mohan.kirana@upi` (high velocity but trusted merchant) | SAFE — established pattern overrides |

---

## Tech stack

- **Next.js 16** (App Router) + **TypeScript**
- **Tailwind v4** + custom shadcn-style primitives
- **Framer Motion** for the overlay-reveal animation
- **Google Generative AI SDK** (`@google/generative-ai`) — Gemini 2.0 Flash / 3.5
- **Vapi.ai REST API** for outbound voice calls
- **Local JSON** seed VPA database (6 mocked records)

---

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the keys:

```bash
cp .env.example .env.local
```

```bash
GEMINI_API_KEY=AIza...          # from https://aistudio.google.com
GEMINI_MODEL=gemini-2.0-flash-exp

VAPI_API_KEY=...                # from https://vapi.ai
VAPI_ASSISTANT_ID=...
VAPI_PHONE_NUMBER_ID=...
```

**Both providers are optional.**
- Without `GEMINI_API_KEY`, the analyzer falls back to a deterministic rule-based score (still uses the same risk weighting).
- Without Vapi keys, the "Verify with call" flow runs a built-in simulated call (`lib/demo-calls.ts`) with realistic timing and Hinglish transcripts. This is great for screen-recording the demo even if Vapi setup isn't done.

### 3. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>.

### 4. Build / deploy

```bash
npm run build && npm start
```

For Vercel:

```bash
vercel
```

Add the four env vars to the Vercel project settings.

---

## Project structure

```
nazar/
├── app/
│   ├── layout.tsx              # Root layout, fonts, metadata
│   ├── page.tsx                # State machine + UI composition
│   ├── globals.css             # Tailwind + brand tokens
│   └── api/
│       ├── analyze/route.ts    # POST → Gemini risk analysis
│       └── call/
│           ├── start/route.ts  # POST → Vapi / demo call start
│           └── status/route.ts # GET  → poll for transcript + status
├── components/
│   ├── ui/                     # button, input, card, badge
│   ├── NazarLogo.tsx
│   ├── PaymentInput.tsx        # form + demo VPA chips
│   ├── AnalyzingScreen.tsx     # "Nazar is analyzing…" with stagger
│   ├── RiskVerdict.tsx         # animated verdict + score ring
│   ├── VoiceVerifyCall.tsx     # ringing + live transcript
│   ├── BlockedScreen.tsx       # final BLOCKED / PROCEED
│   ├── BhimShell.tsx           # BHIM-themed wrapper (per contest rules)
│   └── PhoneNumberDialog.tsx
├── lib/
│   ├── gemini.ts               # Gemini client + fallback rule engine
│   ├── vapi.ts                 # Vapi REST wrapper
│   ├── demo-calls.ts           # In-memory simulated call provider
│   ├── vpa-db.ts               # findVpa, listDemoVpas, synthesise unknown
│   ├── types.ts
│   ├── constants.ts            # Copy strings, colors, demo amounts
│   └── utils.ts                # cn, formatINR, relativeDays
├── data/
│   └── vpas.json               # 6 seed VPA records
└── .env.example
```

---

## API contracts

### `POST /api/analyze`

```json
{ "vpa": "customercare.help@upi", "amount": 15000, "message": "Urgent KYC" }
```

```json
{
  "riskScore": 92,
  "riskLevel": "HIGH_RISK",
  "reasons": [
    "VPA registered 4 days ago",
    "₹3.2L received from 89 unique senders this week",
    "Display name matches known impersonation pattern"
  ],
  "recommendation": "BLOCK",
  "vpaMeta": { "...": "VpaRecord" }
}
```

### `POST /api/call/start`

```json
{ "vpa": "customercare.help@upi", "amount": 15000, "phoneNumber": "+91XXXXXXXXXX" }
```

```json
{ "callId": "abc-123-def", "mode": "vapi" }
```

`mode: "demo"` is returned when Vapi isn't configured.

### `GET /api/call/status?callId=...`

```json
{
  "status": "in-progress",
  "transcript": "assistant: Namaste...\ncustomer: Haan, mera naam...",
  "endedReason": null,
  "durationSeconds": 4
}
```

---

## Risk engine

Weights are documented in `lib/gemini.ts`. Gemini is asked to follow them and return strict JSON. The same weights are reimplemented as a local fallback so the app works offline.

| Signal | Score |
|---|---|
| VPA < 7 days old | +40 |
| VPA 7–30 days old | +20 |
| > 50 unique senders / 7d | +25 |
| Prior scam reports > 0 | +30 (capped) |
| Name pattern impersonation | +35 |
| Amount > ₹10k to unfamiliar VPA | +10 |
| Coercive language in message | +15 |
| Established merchant, long history | bonus deduction |

| Range | Level | Recommendation |
|---|---|---|
| 0–30 | SAFE | PROCEED |
| 31–65 | CAUTION | VERIFY |
| 66–100 | HIGH_RISK | BLOCK |

---

## Roadmap (post-contest)

- Real BHIM SDK / Android accessibility-service overlay
- Sancharsaathi + cross-bank scam report integration
- Family / elder mode with secondary approval
- Multi-language voice agent (Hindi, Tamil, Telugu, Bengali, Marathi)
- Browser extension for desktop UPI flows
- Coercion NLP on WhatsApp/SMS context

---

## Contest compliance

- Only BHIM is shown as the UPI app context (per contest rules).
- No real bank linking flow shown.
- No comparison with other UPI apps in copy or visuals.
- "Concept Demo" watermark on every screen.

---

Built in one day. Demo video on the way.

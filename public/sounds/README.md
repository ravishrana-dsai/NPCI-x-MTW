# Nazar demo audio

These are pre-recorded audio files for each line the AI assistant says during the verification call. Shipping real audio files makes the demo recording-ready and removes any dependency on the browser's `speechSynthesis` engine (which is unreliable across platforms).

## Files

| File | Spoken line | Used in |
|---|---|---|
| `nazar-line-1.m4a` | "Namaste. This is Nazar, an A I safety system." | All scenarios (greeting) |
| `nazar-line-2.m4a` | "A payment is being verified to your number." | Hangup scenario |
| `nazar-line-3.m4a` | "Can you state your name and the reason for receiving this?" | All scenarios |
| `nazar-line-4.m4a` | "Dhanyavaad. Verification complete." | Answer scenario |

## How they're generated

Generated with macOS `say` (Indian English voice `Rishi`) and converted to AAC-in-MP4 (`.m4a`, universally supported by `<audio>` in all evergreen browsers) via `afconvert`:

```bash
say -v Rishi -r 180 -o /tmp/out.aiff "your text here"
afconvert -f m4af -d aac /tmp/out.aiff public/sounds/nazar-line-N.m4a
```

To regenerate all four lines at once, re-run the generation block from the build session — or use ElevenLabs / Google Cloud TTS for a more natural-sounding voice and overwrite the `.m4a` files in place.

## How they're used

`components/VoiceVerifyCall.tsx` builds an `Audio()` pool on mount with these sources, then matches each incoming transcript line by regex to one of the files and plays it. If no file matches (or playback fails), it falls back to the browser's `speechSynthesis` API. The pre-recorded path is always preferred because it's deterministic, doesn't need a voice to be installed on the OS, and never silently fails.

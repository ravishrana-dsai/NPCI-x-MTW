/**
 * Browser autoplay policies require `speechSynthesis.speak()` to be initiated
 * as a direct consequence of a user gesture. Once a single utterance has been
 * fired during a gesture handler, the audio context stays unlocked for the
 * rest of the page lifecycle.
 *
 * We call this during high-confidence gesture handlers (clicking "Start call",
 * etc.) with a near-silent priming utterance so that the real call-time
 * speech can fire reliably from inside async effects later.
 */
export function unlockSpeechSynthesis(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.speechSynthesis) {
      const synth = window.speechSynthesis;
      synth.resume();
      synth.getVoices();
      const priming = new SpeechSynthesisUtterance(" ");
      priming.volume = 0;
      priming.rate = 10;
      synth.speak(priming);
    }
  } catch (err) {
    console.warn("[audio] tts unlock failed:", err);
  }
  try {
    const probe = new Audio(
      "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=",
    );
    probe.volume = 0;
    probe.muted = true;
    void probe.play().then(
      () => {
        probe.pause();
        probe.remove?.();
      },
      () => {
        /* ignore — at least the gesture is recorded */
      },
    );
  } catch (err) {
    console.warn("[audio] html-audio unlock failed:", err);
  }
}

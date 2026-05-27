"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, PhoneOff, Radio, Volume2, VolumeX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { COPY, VAPI_POLL_INTERVAL_MS, VAPI_MAX_POLL_MS } from "@/lib/constants";
import { unlockSpeechSynthesis } from "@/lib/audio-unlock";
import type {
  AnalyzeResponse,
  CallResult,
  CallStatusResponse,
  CallVerdict,
} from "@/lib/types";

interface AudioLine {
  match: RegExp;
  src: string;
  label: string;
}

const AUDIO_LINES: AudioLine[] = [
  {
    label: "line-1",
    match: /namaste.*nazar/i,
    src: "/sounds/nazar-line-1.m4a",
  },
  {
    label: "line-2",
    match: /payment.*being verified/i,
    src: "/sounds/nazar-line-2.m4a",
  },
  {
    label: "line-3",
    match: /state your name|reason for receiving/i,
    src: "/sounds/nazar-line-3.m4a",
  },
  {
    label: "line-4",
    match: /dhanyavaad|verification complete|thank/i,
    src: "/sounds/nazar-line-4.m4a",
  },
];

function matchAudioLine(text: string): AudioLine | null {
  for (const line of AUDIO_LINES) {
    if (line.match.test(text)) return line;
  }
  return null;
}

interface VoiceVerifyCallProps {
  callId: string;
  verdict: AnalyzeResponse;
  onEnded: (result: CallResult) => void;
  onCancel: () => void;
}

function isDemoCall(callId: string) {
  return callId.startsWith("demo_");
}

function deriveVerdict(status: CallStatusResponse): CallVerdict {
  if (status.status !== "ended") return "UNVERIFIED";
  if (
    status.endedReason === "customer-hangup" ||
    status.endedReason === "no-answer" ||
    status.endedReason === "customer-did-not-answer" ||
    status.endedReason === "silence-timeout"
  ) {
    return "UNVERIFIED";
  }
  if (!status.transcript || status.transcript.trim().length < 20) {
    return "UNVERIFIED";
  }
  return "VERIFIED";
}

export function VoiceVerifyCall({
  callId,
  verdict,
  onEnded,
  onCancel,
}: VoiceVerifyCallProps) {
  const [status, setStatus] = useState<CallStatusResponse>({
    status: "queued",
    transcript: "",
    endedReason: null,
    durationSeconds: 0,
  });
  const [elapsed, setElapsed] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioCapability, setAudioCapability] = useState<
    "mp3" | "tts" | "silent"
  >(() => {
    if (typeof window === "undefined") return "silent";
    return typeof window.speechSynthesis !== "undefined" ? "tts" : "silent";
  });
  const startedAtRef = useRef<number | null>(null);
  const endedRef = useRef(false);
  const audioPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioQueueRef = useRef<Array<{ audio: HTMLAudioElement; label: string }>>([]);
  const playingRef = useRef(false);
  const spokenRef = useRef<Set<string>>(new Set());
  const audioEnabledRef = useRef(true);
  const cachedVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const transcriptRef = useRef<string>("");

  useEffect(() => {
    transcriptRef.current = status.transcript;
  }, [status.transcript]);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
    if (!audioEnabled) {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
      audioPoolRef.current.forEach((a) => {
        a.pause();
        a.currentTime = 0;
      });
      audioQueueRef.current = [];
      playingRef.current = false;
      currentAudioRef.current = null;
    }
  }, [audioEnabled]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (typeof window.speechSynthesis === "undefined") return;

    const resolveVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const indian =
        voices.find((v) => v.lang === "en-IN") ??
        voices.find((v) => /indian|hindi/i.test(v.name)) ??
        voices.find((v) => v.lang?.startsWith("en"));
      cachedVoiceRef.current = indian ?? null;
    };
    resolveVoice();
    window.speechSynthesis.addEventListener?.("voiceschanged", resolveVoice);

    return () => {
      window.speechSynthesis.removeEventListener?.(
        "voiceschanged",
        resolveVoice,
      );
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pool = audioPoolRef.current;
    for (const line of AUDIO_LINES) {
      if (pool.has(line.label)) continue;
      const audio = new Audio(line.src);
      audio.preload = "auto";
      audio.crossOrigin = "anonymous";
      audio.addEventListener("canplaythrough", () => {
        setAudioCapability("mp3");
      });
      audio.addEventListener("error", () => {
        console.warn("[nazar:audio] failed to load", line.src, audio.error);
      });
      audio.load();
      pool.set(line.label, audio);
    }
    return () => {
      const localPool = pool;
      localPool.forEach((a) => {
        a.pause();
        a.src = "";
      });
      localPool.clear();
    };
  }, []);

  useEffect(() => {
    unlockSpeechSynthesis();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      console.info(
        "[nazar:audio] mounted. tts available, voices=",
        window.speechSynthesis.getVoices().length,
      );
    }
  }, []);

  const speakWithTTS = useCallback((text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      console.warn("[nazar:tts] speechSynthesis unavailable");
      return false;
    }
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-IN";
      utterance.rate = 1.15;
      utterance.pitch = 1;
      if (cachedVoiceRef.current) utterance.voice = cachedVoiceRef.current;
      utterance.onstart = () => {
        setAudioBlocked(false);
        console.info("[nazar:tts] speaking:", text);
      };
      utterance.onerror = (e) => {
        console.warn("[nazar:tts] utterance error:", e.error, text);
        if (e.error === "not-allowed" || e.error === "audio-busy") {
          setAudioBlocked(true);
        }
      };
      synth.speak(utterance);
      return true;
    } catch (err) {
      console.warn("[nazar:tts] failed:", err);
      return false;
    }
  }, []);

  const playNextInQueueRef = useRef<() => void>(() => {});
  useEffect(() => {
    playNextInQueueRef.current = () => {
      if (playingRef.current) return;
      const next = audioQueueRef.current.shift();
      if (!next) return;
      playingRef.current = true;
      currentAudioRef.current = next.audio;
      next.audio.currentTime = 0;
      const onDone = () => {
        next.audio.removeEventListener("ended", onDone);
        next.audio.removeEventListener("error", onDone);
        playingRef.current = false;
        currentAudioRef.current = null;
        console.info("[nazar:audio] finished", next.label);
        playNextInQueueRef.current();
      };
      next.audio.addEventListener("ended", onDone);
      next.audio.addEventListener("error", onDone);
      const playPromise = next.audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.catch((err) => {
          console.warn("[nazar:audio] play rejected", next.label, err);
          playingRef.current = false;
          currentAudioRef.current = null;
          setAudioBlocked(true);
        });
      }
    };
  }, []);

  const announce = useCallback(
    (text: string) => {
      if (!audioEnabledRef.current) return;
      const matched = matchAudioLine(text);
      if (matched) {
        const audio = audioPoolRef.current.get(matched.label);
        if (audio) {
          console.info("[nazar:audio] queue", matched.label, "->", text);
          audioQueueRef.current.push({ audio, label: matched.label });
          playNextInQueueRef.current();
          return;
        }
      }
      console.info("[nazar:audio] no match, falling back to TTS:", text);
      speakWithTTS(text);
    },
    [speakWithTTS],
  );

  useEffect(() => {
    const startedAt = Date.now();
    startedAtRef.current = startedAt;
    endedRef.current = false;
    spokenRef.current.clear();
    let drainTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);

    const finalize = (data: CallStatusResponse) => {
      const result: CallResult = {
        ...data,
        verdict: deriveVerdict(data),
      };
      if (!audioEnabledRef.current) {
        onEnded(result);
        return;
      }
      const waitStart = Date.now();
      const MAX_WAIT_MS = 9000;
      const TRAILING_PAD_MS = 500;
      const checkDrain = () => {
        const elapsedWait = Date.now() - waitStart;
        if (elapsedWait > MAX_WAIT_MS) {
          onEnded(result);
          return;
        }
        const synth =
          typeof window !== "undefined" ? window.speechSynthesis : null;
        const synthBusy = synth ? synth.speaking || synth.pending : false;
        const queueBusy =
          playingRef.current || audioQueueRef.current.length > 0;
        if (!synthBusy && !queueBusy) {
          drainTimer = setTimeout(() => onEnded(result), TRAILING_PAD_MS);
          return;
        }
        drainTimer = setTimeout(checkDrain, 200);
      };
      checkDrain();
    };

    const poll = async () => {
      try {
        const res = await fetch(
          `/api/call/status?callId=${encodeURIComponent(callId)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as CallStatusResponse;
        setStatus(data);
        if (data.status === "ended" && !endedRef.current) {
          endedRef.current = true;
          clearInterval(pollInterval);
          clearInterval(tick);
          finalize(data);
        }
      } catch (err) {
        console.error("[poll] error:", err);
      }
    };

    const pollInterval = setInterval(poll, VAPI_POLL_INTERVAL_MS);
    void poll();

    const timeout = setTimeout(() => {
      if (!endedRef.current) {
        endedRef.current = true;
        clearInterval(pollInterval);
        clearInterval(tick);
        finalize({
          status: "ended",
          transcript: transcriptRef.current,
          endedReason: "exceeded-max-duration",
          durationSeconds: Math.floor(VAPI_MAX_POLL_MS / 1000),
        });
      }
    }, VAPI_MAX_POLL_MS);

    const pool = audioPoolRef.current;
    return () => {
      clearInterval(pollInterval);
      clearInterval(tick);
      clearTimeout(timeout);
      if (drainTimer) clearTimeout(drainTimer);
      if (typeof window !== "undefined") {
        window.speechSynthesis?.cancel();
      }
      pool.forEach((audio) => {
        audio.pause();
        audio.currentTime = 0;
      });
      audioQueueRef.current = [];
      playingRef.current = false;
      currentAudioRef.current = null;
    };
  }, [callId, onEnded]);

  useEffect(() => {
    const lines = status.transcript
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      if (!line.toLowerCase().startsWith("assistant:")) continue;
      if (spokenRef.current.has(line)) continue;
      spokenRef.current.add(line);
      announce(line.replace(/^assistant:\s*/i, ""));
    }
  }, [status.transcript, announce]);

  const lines = useMemo(
    () =>
      status.transcript
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    [status.transcript],
  );

  const statusLabel =
    status.status === "ringing"
      ? "Ringing payee…"
      : status.status === "in-progress"
      ? "Connected"
      : status.status === "ended"
      ? "Call ended"
      : "Connecting…";

  return (
    <Card className="overflow-hidden">
      <div className="px-6 sm:px-8 pt-8 pb-6 bg-gradient-to-br from-[var(--brand)] to-[var(--brand-light)] text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-white/15 text-white border-0">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              {statusLabel}
            </Badge>
            <span
              className="inline-flex items-center gap-1 rounded-full bg-white/10 text-white/90 text-[10px] uppercase tracking-wider px-2 py-0.5"
              title={
                isDemoCall(callId)
                  ? "Simulated call (no Vapi keys configured)"
                  : "Live outbound call via Vapi"
              }
            >
              {isDemoCall(callId) ? "Simulated" : "Live"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAudioEnabled((v) => !v)}
              className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
              aria-label={audioEnabled ? "Mute audio" : "Unmute audio"}
              title={
                audioEnabled
                  ? `Mute (${audioCapabilityLabel(audioCapability)})`
                  : "Unmute audio"
              }
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
            <span className="font-mono text-sm tabular-nums opacity-90">
              {formatDuration(elapsed)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4">
          <motion.div
            animate={{
              scale: status.status === "ended" ? 1 : [1, 1.08, 1],
              boxShadow:
                status.status === "ended"
                  ? "0 0 0 0 rgba(255,255,255,0)"
                  : [
                      "0 0 0 0 rgba(255,255,255,0.35)",
                      "0 0 0 16px rgba(255,255,255,0)",
                      "0 0 0 0 rgba(255,255,255,0)",
                    ],
            }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="h-14 w-14 rounded-full bg-white/15 flex items-center justify-center"
          >
            <Phone className="h-6 w-6" />
          </motion.div>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold leading-tight">
              {COPY.call.ringingTitle}
            </h2>
            <p className="text-sm text-white/80 mt-1 truncate">
              {verdict.vpaMeta.displayName} •{" "}
              <span className="font-mono">{verdict.vpaMeta.vpa}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 sm:px-8 py-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs uppercase tracking-wider text-zinc-500">
            {COPY.call.liveTranscript}
          </h3>
          <span className="text-[10px] uppercase tracking-wider text-zinc-400">
            real-time
          </span>
        </div>

        {audioBlocked && audioEnabled ? (
          <button
            type="button"
            onClick={() => {
              unlockSpeechSynthesis();
              setAudioBlocked(false);
              const lastAssistant = lines
                .slice()
                .reverse()
                .find((l) => l.toLowerCase().startsWith("assistant:"));
              if (lastAssistant) {
                speakWithTTS(lastAssistant.replace(/^assistant:\s*/i, ""));
              }
            }}
            className="mt-3 flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 hover:bg-amber-100 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Volume2 className="h-3.5 w-3.5" />
              Your browser blocked audio. Tap here to enable.
            </span>
            <span className="font-semibold uppercase tracking-wider">
              Enable
            </span>
          </button>
        ) : null}

        <div className="mt-3 min-h-[160px] rounded-2xl border border-zinc-100 bg-zinc-50/70 p-4 space-y-2">
          <AnimatePresence initial={false}>
            {lines.length === 0 ? (
              <motion.p
                key="waiting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-sm text-zinc-400 italic"
              >
                Waiting for payee to answer…
              </motion.p>
            ) : (
              lines.map((line, idx) => {
                const [rawRole, ...rest] = line.split(":");
                const hasRole = rest.length > 0;
                const role = hasRole ? rawRole.toLowerCase().trim() : "";
                const text = hasRole ? rest.join(":").trim() : line;
                return (
                  <motion.div
                    key={`${idx}-${line.slice(0, 20)}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex gap-3 text-sm leading-relaxed"
                  >
                    {hasRole ? (
                      <span
                        className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider mt-1 ${
                          role === "assistant"
                            ? "text-[var(--brand)]"
                            : role === "customer"
                              ? "text-[var(--risk-safe)]"
                              : "text-zinc-400"
                        }`}
                      >
                        {role}
                      </span>
                    ) : null}
                    <span className="text-zinc-800">{text}</span>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        {status.status !== "ended" ? (
          <div className="mt-5 flex justify-end">
            <Button variant="ghost" onClick={onCancel} className="text-zinc-500">
              <PhoneOff className="h-4 w-4" />
              {COPY.call.cancel}
            </Button>
          </div>
        ) : null}
      </div>

    </Card>
  );
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function audioCapabilityLabel(capability: "mp3" | "tts" | "silent") {
  switch (capability) {
    case "mp3":
      return "pre-recorded voice ready";
    case "tts":
      return "using browser TTS fallback";
    case "silent":
      return "audio unavailable";
  }
}

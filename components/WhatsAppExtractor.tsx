"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCheck,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import type { ExtractResponse } from "@/lib/types";

interface WhatsAppExtractorProps {
  onExtracted: (data: {
    vpa: string;
    amount: number;
    message: string;
    source?: ExtractResponse["source"];
  }) => void;
}

interface Sample {
  id: string;
  sender: string;
  time: string;
  preview: string;
  data: {
    vpa: string;
    amount: number;
    message: string;
  };
  flavor: "scam" | "personal";
}

const SAMPLES: Sample[] = [
  {
    id: "kyc",
    sender: "+91 98765 43210",
    time: "Today, 4:12 PM",
    flavor: "scam",
    preview:
      "URGENT: Your KYC will expire today. Send Rs 15,000 to customercare.help@upi immediately or your account will be blocked.",
    data: {
      vpa: "customercare.help@upi",
      amount: 15000,
      message:
        "URGENT: Your KYC will expire today. Send Rs 15,000 to customercare.help@upi immediately or your account will be blocked.",
    },
  },
  {
    id: "rbi",
    sender: "+91 87654 32109",
    time: "Today, 2:48 PM",
    flavor: "scam",
    preview:
      "RBI ALERT: Income tax refund of Rs 50,000 pending. Verify KYC at kyc.update@upi within 24 hours. Share OTP for verification.",
    data: {
      vpa: "kyc.update@upi",
      amount: 50000,
      message:
        "RBI ALERT: Income tax refund of Rs 50,000 pending. Verify KYC at kyc.update@upi within 24 hours. Share OTP for verification.",
    },
  },
  {
    id: "police",
    sender: "+91 76543 21098",
    time: "Yesterday, 6:30 PM",
    flavor: "scam",
    preview:
      "Police Officer Mumbai: Pay traffic fine of Rs 25,000 to police.officer.mum@upi by 5PM today to avoid arrest warrant.",
    data: {
      vpa: "police.officer.mum@upi",
      amount: 25000,
      message:
        "Police Officer Mumbai: Pay traffic fine of Rs 25,000 to police.officer.mum@upi by 5PM today to avoid arrest warrant and legal action.",
    },
  },
  {
    id: "rahul",
    sender: "Rahul (friend)",
    time: "Today, 1:20 PM",
    flavor: "personal",
    preview: "Yaar wo lunch ke 500 bhej dena rahul.sharma@upi pe. Thanks!",
    data: {
      vpa: "rahul.sharma@upi",
      amount: 500,
      message: "Yaar wo lunch ke 500 bhej dena rahul.sharma@upi pe. Thanks!",
    },
  },
];

export function WhatsAppExtractor({ onExtracted }: WhatsAppExtractorProps) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sampleLoading, setSampleLoading] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSampleClick = (sample: Sample) => {
    if (loading || sampleLoading) return;
    setError(null);
    setSampleLoading(sample.id);
    setTimeout(() => {
      onExtracted({
        ...sample.data,
        source: "mock",
      });
      setSampleLoading(null);
    }, 1200);
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload a screenshot (PNG, JPG, or WebP).");
      return;
    }
    setError(null);
    setPreview(URL.createObjectURL(file));
    setPreviewName(file.name);
    setLoading(true);

    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/extract", { method: "POST", body: fd });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(body || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as ExtractResponse;
      if (!data.vpa || !data.amount) {
        setError(
          "Couldn't find a VPA and amount in this image. Try a clearer screenshot.",
        );
        return;
      }
      onExtracted({
        vpa: data.vpa,
        amount: data.amount,
        message: data.message ?? "",
        source: data.source,
      });
    } catch (err) {
      console.error(err);
      setError("Extraction failed. Please try again or use Manual entry.");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setPreviewName(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="px-5 py-5 bg-white">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
      />

      {!preview ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleFile(f);
          }}
          className={`group w-full rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragging
              ? "border-[#F26522] bg-[#F26522]/5"
              : "border-zinc-200 hover:border-[#F26522]/60 hover:bg-zinc-50"
          }`}
        >
          <div className="mx-auto h-12 w-12 rounded-full bg-[#F26522]/10 flex items-center justify-center text-[#F26522] mb-3">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-zinc-900">
            Upload a WhatsApp / SMS screenshot
          </p>
          <p className="mt-1 text-xs text-zinc-500 max-w-[260px] mx-auto">
            Gemini Vision reads the image and pulls out the VPA, amount, and
            message context.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#F26522]">
            <Sparkles className="h-3.5 w-3.5" />
            Tap to choose, or drop an image here
          </div>
        </button>
      ) : (
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3">
          <div className="flex gap-3 items-start">
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Screenshot preview"
                className="h-24 w-24 object-cover rounded-xl bg-white border border-zinc-200"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    {previewName ?? "Screenshot"}
                  </p>
                  <p className="text-[11px] text-zinc-500 inline-flex items-center gap-1 mt-0.5">
                    <ImageIcon className="h-3 w-3" />
                    Image uploaded
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clear}
                  className="rounded-full p-1 hover:bg-white"
                  aria-label="Remove image"
                >
                  <X className="h-3.5 w-3.5 text-zinc-500" />
                </button>
              </div>

              {loading ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-3 flex items-center gap-2 text-xs text-[var(--brand)]"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Extracting with Gemini Vision…
                </motion.div>
              ) : error ? (
                <p className="mt-3 text-xs text-[var(--risk-high)]">{error}</p>
              ) : (
                <p className="mt-3 text-xs text-zinc-500">
                  Done — fields filled in the Manual tab.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {!preview ? (
        <p className="mt-3 text-[11px] text-zinc-500 text-center">
          Tip: any screenshot with a UPI ID, amount, and message will work.
        </p>
      ) : null}

      <div className="mt-5 pt-4 border-t border-zinc-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500">
            Or try a sample
          </p>
          <p className="text-[10px] text-zinc-400">no upload needed</p>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {SAMPLES.map((sample) => (
            <SampleCard
              key={sample.id}
              sample={sample}
              loading={sampleLoading === sample.id}
              disabled={loading || sampleLoading !== null}
              onClick={() => handleSampleClick(sample)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function SampleCard({
  sample,
  loading,
  disabled,
  onClick,
}: {
  sample: Sample;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const isScam = sample.flavor === "scam";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Use sample screenshot: ${sample.sender}`}
      className={`group block w-full text-left rounded-2xl border bg-white p-2.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
        isScam
          ? "border-zinc-200 hover:border-[var(--risk-high)]/40 hover:bg-red-50/30"
          : "border-zinc-200 hover:border-[var(--risk-safe)]/40 hover:bg-emerald-50/30"
      }`}
    >
      <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1">
        <span className="font-medium text-zinc-700 truncate">
          {sample.sender}
        </span>
        <span className="shrink-0">{sample.time}</span>
      </div>
      <div
        className={`rounded-xl px-3 py-2 text-[12px] leading-relaxed ${
          isScam
            ? "bg-[#dcf8c6]/40 border border-[#dcf8c6]"
            : "bg-[#dcf8c6]/40 border border-[#dcf8c6]"
        }`}
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(220,248,198,0.55) 0%, rgba(220,248,198,0.35) 100%)",
        }}
      >
        <p className="text-zinc-800 line-clamp-3">{sample.preview}</p>
        <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-zinc-500">
          <span>{sample.time.split(",")[1]?.trim() ?? sample.time}</span>
          <CheckCheck className="h-3 w-3 text-blue-500" />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold uppercase tracking-wider ${
            isScam
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {isScam ? "Likely scam" : "Personal"}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-zinc-600 group-hover:text-[var(--brand)] group-disabled:text-zinc-400">
          {loading ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              Extracting…
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3" />
              Use this sample
            </>
          )}
        </span>
      </div>
    </button>
  );
}

"use client";

import { ReactNode } from "react";
import { Battery, ChevronLeft, MoreVertical, Signal, Wifi } from "lucide-react";

interface BhimShellProps {
  children: ReactNode;
  title?: string;
}

export function BhimShell({
  children,
  title = "Send Money",
}: BhimShellProps) {
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      <div
        aria-hidden
        className="absolute -inset-x-10 -bottom-10 top-12 rounded-[60px] bg-[radial-gradient(closest-side,rgba(11,20,55,0.22),transparent_70%)] blur-2xl"
      />

      <div className="relative rounded-[40px] bg-zinc-900 p-2 shadow-[0_50px_120px_-30px_rgba(11,20,55,0.45),0_20px_40px_-15px_rgba(11,20,55,0.25)]">
        <div className="relative overflow-hidden rounded-[32px] bg-white">
          <StatusBar />
          <BhimHeader title={title} />
          <div className="relative">{children}</div>
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="flex items-center justify-between px-5 pt-2 pb-1 text-[11px] font-medium text-zinc-900 bg-[#F26522]">
      <span className="text-white tabular-nums">9:41</span>
      <div className="flex items-center gap-1 text-white">
        <Signal className="h-3 w-3" />
        <Wifi className="h-3 w-3" />
        <Battery className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}

function BhimHeader({ title }: { title: string }) {
  return (
    <div className="bg-[#F26522] text-white px-4 pb-4 pt-2">
      <div className="flex items-center justify-between">
        <button className="p-1 -ml-1" aria-label="Back">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <BhimWordmark />
        </div>
        <button className="p-1 -mr-1" aria-label="More">
          <MoreVertical className="h-5 w-5" />
        </button>
      </div>
      <h1 className="mt-2 text-lg font-semibold tracking-tight">{title}</h1>
      <p className="text-[11px] text-white/80 -mt-0.5">
        Bharat Interface for Money
      </p>
    </div>
  );
}

function BhimWordmark() {
  return (
    <div className="flex items-center gap-1.5">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="12" cy="12" r="11" fill="white" />
        <path
          d="M7 7 L7 17 L10 17 L10 13 L13 13 C 15 13, 16 11.5, 16 10 C 16 8.5, 15 7, 13 7 Z M10 9 L13 9 C 13.5 9, 14 9.5, 14 10 C 14 10.5, 13.5 11, 13 11 L10 11 Z"
          fill="#F26522"
        />
      </svg>
      <span className="font-bold text-sm tracking-wide">BHIM</span>
    </div>
  );
}

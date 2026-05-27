import vpasData from "@/data/vpas.json";
import type { VpaRecord } from "./types";

const RECORDS = vpasData as VpaRecord[];

export function listDemoVpas(): VpaRecord[] {
  return RECORDS;
}

export function findVpa(vpa: string): VpaRecord | null {
  const normalised = vpa.trim().toLowerCase();
  return (
    RECORDS.find((record) => record.vpa.toLowerCase() === normalised) ?? null
  );
}

export function findOrSynthesizeVpa(vpa: string): VpaRecord {
  const existing = findVpa(vpa);
  if (existing) return existing;

  const normalised = vpa.trim();
  const handle = normalised.split("@")[0] ?? normalised;
  const displayName = handle
    .replace(/[._-]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

  return {
    vpa: normalised,
    displayName: displayName || "Unknown Payee",
    registeredDays: 45,
    uniqueSenders7d: 6,
    totalReceived7d: 4200,
    reportedScam: 0,
    namePattern: "unknown",
  };
}

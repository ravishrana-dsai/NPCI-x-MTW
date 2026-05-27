import { cn } from "@/lib/utils";

interface NazarLogoProps {
  className?: string;
  size?: number;
  withWordmark?: boolean;
}

export function NazarLogo({
  className,
  size = 36,
  withWordmark = false,
}: NazarLogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Nazar logo"
      >
        {/* Eye almond */}
        <path
          d="M4 32 C 16 12, 48 12, 60 32 C 48 52, 16 52, 4 32 Z"
          fill="#0B1437"
        />
        {/* Iris */}
        <circle cx="32" cy="32" r="14" fill="#1F2A6B" />
        {/* Amber accent ring (the brand flash) */}
        <circle
          cx="32"
          cy="32"
          r="10.5"
          fill="none"
          stroke="#FFB020"
          strokeWidth="1.8"
        />
        {/* Pupil */}
        <circle cx="32" cy="32" r="5.5" fill="#05091F" />
        {/* Catchlight */}
        <circle cx="34.5" cy="29.5" r="1.6" fill="#FFFFFF" />
      </svg>
      {withWordmark ? (
        <span className="font-serif text-zinc-900 text-xl leading-none">
          Nazar
        </span>
      ) : null}
    </div>
  );
}

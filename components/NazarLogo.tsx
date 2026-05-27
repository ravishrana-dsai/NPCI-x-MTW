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
        <defs>
          <radialGradient id="iris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0B1437" />
            <stop offset="55%" stopColor="#1F2A6B" />
            <stop offset="100%" stopColor="#0B1437" />
          </radialGradient>
          <linearGradient id="eyeRim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1F2A6B" />
            <stop offset="100%" stopColor="#0B1437" />
          </linearGradient>
        </defs>
        <path
          d="M4 32 C 16 12, 48 12, 60 32 C 48 52, 16 52, 4 32 Z"
          fill="url(#eyeRim)"
        />
        <circle cx="32" cy="32" r="14" fill="url(#iris)" />
        <circle cx="32" cy="32" r="5" fill="#FFB020" />
        <circle cx="28" cy="28" r="2" fill="#ffffff" opacity="0.9" />
      </svg>
      {withWordmark ? (
        <span className="font-semibold tracking-tight text-zinc-900 text-lg">
          Nazar
        </span>
      ) : null}
    </div>
  );
}

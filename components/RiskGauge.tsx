"use client";

import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "framer-motion";
import { useState } from "react";

interface RiskGaugeProps {
  score: number;
  size?: number;
  label?: string;
}

export function RiskGauge({ score, size = 200, label }: RiskGaugeProps) {
  const value = useMotionValue(0);
  const [displayScore, setDisplayScore] = useState(0);
  const color = useTransform(
    value,
    [0, 30, 65, 100],
    ["#10b981", "#f59e0b", "#ef4444", "#dc2626"],
  );

  const stroke = 16;
  const padding = stroke / 2 + 4;
  const width = size;
  const height = size / 2 + padding * 2;
  const cx = width / 2;
  const cy = height - padding;
  const radius = (size - padding * 2) / 2;

  const arcStart = { x: padding, y: cy };
  const arcEnd = { x: width - padding, y: cy };

  const arcPath = `M ${arcStart.x} ${arcStart.y} A ${radius} ${radius} 0 0 1 ${arcEnd.x} ${arcEnd.y}`;
  const arcLength = Math.PI * radius;

  const dashOffset = useTransform(value, [0, 100], [arcLength, 0]);
  const tickAngle = useTransform(value, [0, 100], [180, 360]);

  useMotionValueEvent(value, "change", (v) => {
    setDisplayScore(Math.round(v));
  });

  useEffect(() => {
    const controls = animate(value, score, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
    });
    return controls.stop;
  }, [score, value]);

  const tone =
    score >= 66
      ? { label: "High risk", text: "text-[#ef4444]" }
      : score >= 31
        ? { label: "Caution", text: "text-[#f59e0b]" }
        : { label: "Safe", text: "text-[#10b981]" };

  return (
    <div
      className="relative flex flex-col items-center select-none"
      style={{ width, height: height + 12 }}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <path
          d={arcPath}
          stroke="rgba(11,20,55,0.08)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
        />
        <motion.path
          d={arcPath}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          style={{ strokeDashoffset: dashOffset }}
        />
        <motion.g
          style={{
            originX: `${cx}px`,
            originY: `${cy}px`,
            rotate: tickAngle,
          }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx + radius - 6}
            y2={cy}
            stroke="#0b1437"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r={6} fill="#0b1437" />
        </motion.g>
      </svg>
      <div className="absolute inset-x-0 bottom-3 flex flex-col items-center">
        <motion.span
          className="text-[44px] leading-none font-semibold tracking-tight tabular-nums"
          style={{ color }}
        >
          {displayScore}
        </motion.span>
        <span
          className={`mt-1 text-[10px] uppercase tracking-[0.16em] font-semibold ${tone.text}`}
        >
          {label ?? tone.label}
        </span>
      </div>
      <div
        className="absolute inset-x-0 flex justify-between text-[10px] text-zinc-400 px-1"
        style={{ top: height - 4 }}
      >
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}

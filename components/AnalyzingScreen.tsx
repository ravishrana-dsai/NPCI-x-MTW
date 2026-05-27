"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { COPY } from "@/lib/constants";

export function AnalyzingScreen() {
  return (
    <Card className="p-8">
      <div className="flex flex-col items-center text-center gap-6">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          className="relative"
        >
          <div className="absolute inset-0 rounded-full bg-[var(--brand)]/10 blur-xl" />
          <div className="relative h-20 w-20 rounded-full bg-[var(--brand)] text-white flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </motion.div>

        <div>
          <h2 className="text-xl font-semibold text-zinc-900">
            {COPY.analyzing.title}
          </h2>
          <p className="mt-2 text-sm text-zinc-500 max-w-sm">
            {COPY.analyzing.subtitle}
          </p>
        </div>

        <ul className="w-full max-w-sm space-y-2">
          {COPY.analyzing.steps.map((step, idx) => (
            <motion.li
              key={step}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.35 }}
              className="flex items-center gap-3 rounded-2xl border border-zinc-100 bg-zinc-50/60 px-4 py-2.5"
            >
              <motion.span
                className="h-2 w-2 rounded-full bg-[var(--brand)]"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  delay: idx * 0.2,
                }}
              />
              <span className="text-sm text-zinc-700">{step}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

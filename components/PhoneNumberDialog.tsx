"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { unlockSpeechSynthesis } from "@/lib/audio-unlock";

interface PhoneNumberDialogProps {
  open: boolean;
  defaultValue?: string;
  onClose: () => void;
  onConfirm: (phoneNumber: string) => void;
}

function DialogBody({
  defaultValue,
  onClose,
  onConfirm,
}: Omit<PhoneNumberDialogProps, "open">) {
  const [value, setValue] = useState(defaultValue ?? "+91");
  return (
    <motion.div
      initial={{ y: 20, opacity: 0, scale: 0.98 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: 20, opacity: 0, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      className="w-full max-w-md rounded-3xl bg-white shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="p-6 pb-2 flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-zinc-900">
            Verify with a real call
          </h3>
          <p className="text-sm text-zinc-500 mt-1">
            Nazar will call this number and ask the payee to confirm.
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-full p-1.5 hover:bg-zinc-100"
          aria-label="Close"
        >
          <X className="h-4 w-4 text-zinc-500" />
        </button>
      </div>
      <div className="px-6 py-4 space-y-3">
        <label className="text-sm font-medium text-zinc-700">
          Phone number to call
        </label>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="+91XXXXXXXXXX"
          autoFocus
        />
        <p className="text-xs text-zinc-500">
          Tip: leave blank or use the default to run a simulated call. The live
          call requires Vapi to be configured.
        </p>
      </div>
      <div className="px-6 py-4 border-t border-zinc-100 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="accent"
          onClick={() => {
            unlockSpeechSynthesis();
            onConfirm(value.trim() || "+910000000000");
          }}
        >
          <Phone className="h-4 w-4" />
          Start call
        </Button>
      </div>
    </motion.div>
  );
}

export function PhoneNumberDialog({
  open,
  defaultValue,
  onClose,
  onConfirm,
}: PhoneNumberDialogProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={onClose}
        >
          <DialogBody
            defaultValue={defaultValue}
            onClose={onClose}
            onConfirm={onConfirm}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

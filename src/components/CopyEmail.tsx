"use client";

import { useState } from "react";

/** Copies the address for people whose mail client isn't the default one. */
export function CopyEmail({ email, idle, done }: { email: string; idle: string; done: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  }

  return (
    <button type="button" className="button button--solid" onClick={copy} data-cursor={copied ? done : idle} aria-live="polite">
      {copied ? `${done} ✓` : idle}
    </button>
  );
}

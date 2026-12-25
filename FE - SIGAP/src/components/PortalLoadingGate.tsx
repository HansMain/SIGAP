"use client";

import React, { useEffect, useState } from "react";
import { isIOSClient } from "@/lib/device";

/**
 * Menampilkan skeleton transisi instan khusus pada iOS (iPhone/iPad)
 * sehingga perangkat Windows, macOS, dan Android tetap tidak terpengaruh.
 */
export default function PortalLoadingGate() {
  const [showForIOS, setShowForIOS] = useState(false);

  useEffect(() => {
    if (isIOSClient()) {
      setShowForIOS(true);
    }
  }, []);

  if (!showForIOS) return null;

  return (
    <div className="space-y-6 motion-safe:animate-pulse py-2" aria-busy="true" aria-label="Memuat halaman">
      <div className="space-y-2 border-b border-rule pb-5">
        <div className="h-3.5 w-36 rounded-control bg-paper-3" />
        <div className="h-7 w-56 rounded-control bg-paper-3" />
      </div>

      <div className="grid grid-cols-2 gap-4 border-b border-rule pb-5">
        <div className="h-14 rounded-control bg-paper-3" />
        <div className="h-14 rounded-control bg-paper-3" />
      </div>

      <div className="rounded-card bg-paper-2 border border-rule p-5 space-y-3">
        <div className="h-4 w-44 rounded-control bg-paper-3" />
        <div className="h-11 w-full rounded-control bg-paper-3" />
        <div className="h-11 w-full rounded-control bg-paper-3" />
      </div>
    </div>
  );
}

"use client";

import { Loader2 } from "lucide-react";

export function FetchingOverlay() {
  return (
    <div className="fixed bg-background top-0 left-0 w-full h-full flex justify-center items-center z-50">
      <Loader2 className="animate-spin" />
    </div>
  );
}

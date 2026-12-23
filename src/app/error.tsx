"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6 py-16">
      <div className="enterprise-card max-w-md w-full rounded-2xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-extrabold text-[#102B50]">Temporary Service Interruption</h2>
        <p className="text-xs text-[#202B38]/75 leading-relaxed">
          An unexpected error occurred while processing this request. No sensitive system details are exposed.
          {error.digest ? ` Reference: ${error.digest}` : ""}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try Again
          </button>
          <Link
            href="/"
            className="px-4 py-2.5 rounded-xl border border-[#CBDDF2] text-[#102B50] text-xs font-bold hover:bg-[#F4F8FC]"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

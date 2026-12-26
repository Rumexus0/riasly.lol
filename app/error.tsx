"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[riasly:error]", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mx-auto max-w-lg rounded-card border border-edge bg-panel p-10 sm:p-12">
        <span className="inline-block rounded-micro bg-red-950/60 border border-red-500/30 px-3 py-1 text-xs font-bold uppercase tracking-widest text-red-300">
          Error
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-softwhite sm:text-4xl">
          Something went wrong
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mutedtext">
          An unexpected error occurred. Please try again or refresh the page.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            onClick={() => reset()}
            className="inline-flex h-11 items-center justify-center rounded-pill border border-plumborder bg-plum px-6 text-sm font-medium text-softwhite transition-colors hover:bg-aubergine"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-pill border border-edge bg-nearblack px-6 text-sm font-medium text-mutedtext transition-colors hover:text-softwhite"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}

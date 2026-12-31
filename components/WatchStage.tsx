"use client";

import dynamic from "next/dynamic";
import { texts } from "@/brands";
import type { ViewerProps } from "./Viewer";

function Notice({ children }: { children: string }) {
  return (
    <p role="status" className="absolute inset-0 grid place-items-center p-8 text-center text-muted">
      {children}
    </p>
  );
}

// Three.js only runs in the browser and is loaded after the page text.
const Viewer = dynamic(() => import("./Viewer"), { ssr: false, loading: () => <Notice>{texts.loading}</Notice> });

/** Fills its parent, which has to be positioned and have a height. */
export function WatchStage(props: Omit<ViewerProps, "fallback" | "loading">) {
  return (
    <div role="region" aria-label={texts.viewerLabel} className="@container absolute inset-0">
      <Viewer {...props} fallback={<Notice>{texts.noWebgl}</Notice>} loading={<Notice>{texts.loading}</Notice>} />
    </div>
  );
}

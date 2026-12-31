import type { Metadata } from "next";
import { Suspense } from "react";
import { MasterPage } from "@/components/MasterPage";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <MasterPage />
    </Suspense>
  );
}

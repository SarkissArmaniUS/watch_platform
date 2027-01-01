import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopOrderPage } from "@/components/ShopOrderPage";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <ShopOrderPage />
    </Suspense>
  );
}

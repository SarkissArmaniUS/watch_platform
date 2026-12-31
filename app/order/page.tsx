import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderPage } from "@/components/OrderPage";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <OrderPage />
    </Suspense>
  );
}

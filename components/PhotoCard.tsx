"use client";

import { useRouter } from "next/navigation";
import { texts } from "@/brands";
import { useWatch } from "@/lib/store";
import { Icon } from "./ui";

/** Takes a photo on the home page and opens the design studio with it. The photo stays on this device. */
export function PhotoCard({ href, className }: { href: string; className: string }) {
  const router = useRouter();
  const setPhoto = useWatch((s) => s.setPhoto);
  return (
    <label className={`${className} cursor-pointer flex-col justify-between border border-dashed border-ink/50 bg-page transition-colors hover:bg-accent/10 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent`}>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setPhoto(file);
          router.push(href);
        }}
      />
      <span className="grid size-11 place-items-center rounded-full border border-ink/50">
        <Icon name="plus" />
      </span>
      {texts.homePage.upload}
    </label>
  );
}

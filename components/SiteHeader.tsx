"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand, texts } from "@/brands";
import { shop } from "@/lib/shop";
import { Icon } from "./ui";

const links: [string, string][] = [
  [texts.home, "/"],
  ...(shop.length ? [[texts.shop.menu, "/watches"] as [string, string]] : []),
  [texts.homePage.collections, "/#collections"],
  [texts.homePage.inspiration, "/#styles"],
  [texts.myDesign, "/design"],
  [texts.photo.menu, "/photo"],
  [texts.masterRoom, "/master"],
];

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-panel focus:p-3">
        {texts.skip}
      </a>
      <header
        className="sticky top-0 z-30 border-b border-ink/10 bg-panel"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          setOpen(false);
          toggle.current?.focus();
        }}
      >
        <div className="site-wrap grid h-[67px] grid-cols-[1fr_auto_1fr] items-center gap-2 sm:h-[72px]">
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
            className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold"
          >
            <Icon name={open ? "close" : "menu"} size={20} />
            {texts.menu}
          </button>
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className={`flex min-h-11 items-center text-center font-bold leading-none ${brand.name.length > 8 ? "text-base tracking-[.06em] sm:text-2xl" : "text-[29px] tracking-[.135em]"}`}
          >
            {brand.name}
          </Link>
          <Link
            href="/design"
            onClick={() => setOpen(false)}
            aria-current={path === "/design" ? "page" : undefined}
            className="flex min-h-11 items-center gap-2 justify-self-end rounded-full border border-ink/15 px-3.5 text-sm font-semibold transition-colors hover:bg-page"
          >
            {texts.myDesign}
            <Icon name="diagonal" size={15} className="hidden sm:block" />
          </Link>
        </div>
        <nav id="site-menu" aria-label={texts.mainMenu} hidden={!open} className="absolute inset-x-0 top-full border-y border-ink/10 bg-panel shadow-lg">
          <div className="site-wrap grid py-3 sm:grid-cols-3 lg:grid-cols-4">
            {links.map(([title, href], i) => (
              <Link
                key={href}
                ref={i === 0 ? first : undefined}
                href={href}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center gap-2 px-2 text-sm font-semibold hover:bg-page"
              >
                {title}
                <Icon name="diagonal" size={14} />
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}

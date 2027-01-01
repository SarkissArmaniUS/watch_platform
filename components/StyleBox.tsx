"use client";

import { useEffect, useState } from "react";
import { brand, texts } from "@/brands";
import type { Product } from "@/lib/brand";
import { selectedOption, type Build } from "@/lib/build";
import { paletteOf, suggest } from "@/lib/style";
import { useWatch } from "@/lib/store";
import { Icon } from "./ui";

const MAX_FILE = 20 * 1024 * 1024;

/** Reads the colours on this device. The picture is never sent or kept. */
async function photoPalette(file: File): Promise<string[]> {
  const bitmap = await createImageBitmap(file, { resizeWidth: 96, resizeHeight: 96, resizeQuality: "medium" });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("No canvas");
    context.drawImage(bitmap, 0, 0);
    return paletteOf(context.getImageData(0, 0, 96, 96).data).map((c) => c.hex);
  } finally {
    bitmap.close();
  }
}

function Dots({ colors }: { colors: string[] }) {
  return (
    <span aria-hidden className="flex">
      {colors.map((color, i) => (
        <span key={i} style={{ backgroundColor: color }} className="-ml-1 size-4 rounded-full ring-1 ring-panel first:ml-0" />
      ))}
    </span>
  );
}

/** Small drawing of a watch in the colours of a build. */
function Sketch({ product, build }: { product: Product; build: Build }) {
  const slots = product.styleParts!;
  const color = (id: string) => selectedOption(product.parts.find((p) => p.id === id)!, build).look!.color;
  const [caseColor, bezel, hands] = [0, 1, 2].map((i) => color(slots.metals[Math.min(i, slots.metals.length - 1)]!));
  return (
    <svg aria-hidden viewBox="0 0 60 92" className="mx-auto h-24">
      <path d="M20 2h20l2 26H18zM20 90h20l2-26H18z" fill={color(slots.strap)} />
      <path d="M15 24h5v44h-5zM40 24h5v44h-5z" fill={caseColor} />
      <rect x="51" y="43" width="5" height="6" rx="1" fill={caseColor} />
      <circle cx="30" cy="46" r="22.5" fill={caseColor} />
      <circle cx="30" cy="46" r="21" fill={bezel} />
      <circle cx="30" cy="46" r="17.5" fill={color(slots.dial)} stroke="rgba(0,0,0,.25)" strokeWidth=".6" />
      <g stroke={hands} strokeWidth="1.4" strokeLinecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M30 31v2.6" transform={`rotate(${i * 30} 30 46)`} />
        ))}
        <path d="M30 46L21.5 40.5M30 46L40 36.5" strokeWidth="1.9" />
      </g>
    </svg>
  );
}

const chip =
  "min-h-11 cursor-pointer rounded-full px-4 text-sm ring-1 ring-ink/25 aria-pressed:bg-ink aria-pressed:text-panel aria-pressed:ring-ink";

/** `start` is the style the home page opened. */
export function StyleBox({ product, start }: { product: Product; start: string | null }) {
  const { build, choose, photo, setPhoto } = useWatch();
  const first = brand.styles.find((s) => s.id === start);
  const [open, setOpen] = useState(first !== undefined);
  const [tab, setTab] = useState(first?.id ?? brand.styles[0]?.id ?? "own");
  const [picked, setPicked] = useState<string | null>(first?.start ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [own, setOwn] = useState<[string, string]>(["#1f4a3a", "#bfa57f"]);
  const [palette, setPalette] = useState<string[]>(first?.items.find((item) => item.id === first.start)?.palette ?? []);
  const [error, setError] = useState<string | null>(null);
  const group = brand.styles.find((s) => s.id === tab);
  const results = suggest(product, build, palette);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  // A photo chosen on the home page.
  useEffect(() => {
    if (!photo) return;
    setPhoto(null);
    setOpen(true);
    show("photo");
    void readPhoto(photo);
  });

  function show(id: string) {
    setTab(id);
    setPicked(null);
    setError(null);
    setPreview(null);
    setPalette(id === "own" ? own : []);
  }

  async function readPhoto(file: File) {
    setError(null);
    setPreview(null);
    setPalette([]);
    if (file.size > MAX_FILE) return setError(texts.stylePhotoBig);
    try {
      const colors = await photoPalette(file);
      if (!colors.length) throw new Error("Empty picture");
      setPalette(colors);
      setPreview(URL.createObjectURL(file));
    } catch {
      setError(texts.stylePhotoError);
    }
  }

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group mt-5 rounded-lg border border-ink/15 px-4 [&[open]]:pb-4">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-semibold [&::-webkit-details-marker]:hidden">
        {texts.styleTitle}
        <Icon name="chevron" className="group-open:rotate-180" />
      </summary>
      <p className=" text-sm leading-relaxed text-muted">{texts.styleHint}</p>
      <div role="group" aria-label={texts.styleTitle} className="mt-3 flex flex-wrap gap-2">
        {[...brand.styles, { id: "own", label: texts.styleOwn }, { id: "photo", label: texts.stylePhoto }].map((s) => (
          <button key={s.id} type="button" aria-pressed={tab === s.id} onClick={() => show(s.id)} className={chip}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {group && (
          <div role="group" aria-label={group.label} className="flex flex-wrap gap-2">
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={picked === item.id}
                onClick={() => {
                  setPicked(item.id);
                  setPalette(item.palette);
                }}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm ring-1 ring-ink/25 aria-pressed:ring-2 aria-pressed:ring-ink"
              >
                <Dots colors={item.palette} />
                {item.label}
              </button>
            ))}
          </div>
        )}
        {tab === "own" && (
          <div className="flex flex-wrap gap-6">
            {[texts.styleMain, texts.styleSecond].map((label, i) => (
              <label key={label} className="flex items-center gap-3 text-sm">
                <input
                  type="color"
                  value={own[i]}
                  onChange={(e) => {
                    const next: [string, string] = i ? [own[0], e.target.value] : [e.target.value, own[1]];
                    setOwn(next);
                    setPalette(next);
                  }}
                  className="size-11 cursor-pointer rounded-lg border border-ink/25 bg-white p-1"
                />
                {label}
              </label>
            ))}
          </div>
        )}
        {tab === "photo" && (
          <div>
            <label className="text-sm font-medium">
              {texts.stylePhotoLabel}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && void readPhoto(e.target.files[0])}
                className="mt-2 block w-full cursor-pointer text-sm font-normal text-muted file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-5 file:text-panel"
              />
            </label>
            <p className="mt-2 text-sm leading-relaxed text-muted">{texts.stylePhotoHint}</p>
            {palette.length > 0 && (
              <p className="mt-3 flex items-center gap-3 text-sm">
                {preview && <img src={preview} alt={texts.stylePhotoYours} className="size-12 rounded object-cover" />}
                {texts.styleColors} <Dots colors={palette} />
              </p>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-[#b3261e]">
            {error}
          </p>
        )}
      </div>

      {results.length > 0 && (
        <div role="group" aria-label={texts.styleResults} className="mt-5 grid grid-cols-3 gap-2">
          {results.map((result) => {
            const shown = Object.entries(result.build).every(([id, option]) => build[id] === option);
            return (
              <button
                key={result.id}
                type="button"
                aria-pressed={shown}
                aria-label={`${texts.styleUse}: ${texts.styleNames[result.id]}`}
                onClick={() => choose(result.build)}
                className="cursor-pointer rounded-lg bg-page px-1 py-3 text-xs aria-pressed:ring-2 aria-pressed:ring-ink"
              >
                <Sketch product={product} build={result.build} />
                <span className="mt-2 block">{texts.styleNames[result.id]}</span>
              </button>
            );
          })}
        </div>
      )}
    </details>
  );
}

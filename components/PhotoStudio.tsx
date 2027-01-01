"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { brand, defaultProduct, findProduct, texts } from "@/brands";
import { buildQuery, defaultBuild, parseBuild } from "@/lib/build";
import { ANSWER, COPY, SHOT, sceneIds, scenes, type SceneId } from "@/lib/photo";
import { useWatch } from "@/lib/store";
import { Button, Icon, linkClass } from "./ui";
import type { Capture } from "./Viewer";
import { WatchStage } from "./WatchStage";

const t = texts.photo;
const pill = "min-h-11 cursor-pointer rounded-full border border-ink/25 px-4 text-sm hover:bg-page aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:font-semibold aria-pressed:text-accent";
/** Same shape as the saved picture, so the picture shows exactly what is on the stage. */
const frame = "relative mx-auto aspect-[4/5] w-full max-w-[calc(72svh*.8)] overflow-hidden rounded-xl";

/** `watch` and `build` belong to the moment of the shot: the customer may change the design later. */
type Shot = { canvas: HTMLCanvasElement; url: string; scene: SceneId; watch: string; build: string };
type Result = { state: "working" | "failed"; text: string } | { state: "done"; url: string; type: string };

function paint(size: { width: number; height: number }, draw: (pen: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, size);
  draw(canvas.getContext("2d")!);
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("No picture"))), type, quality));

function takeShot(capture: Capture, scene: SceneId): HTMLCanvasElement {
  const { width, height } = SHOT;
  return paint(SHOT, (pen) => {
    const light = pen.createRadialGradient(width / 2, height * 0.42, 0, width / 2, height * 0.42, height * 0.72);
    light.addColorStop(0, scenes[scene].from);
    light.addColorStop(1, scenes[scene].to);
    pen.fillStyle = light;
    pen.fillRect(0, 0, width, height);
    capture(SHOT, (picture) => pen.drawImage(picture, 0, 0));
  });
}

/** Small copies for the AI: the whole picture and its middle, closer. */
function copies(shot: HTMLCanvasElement): Promise<Blob[]> {
  const { width, height } = shot;
  return Promise.all(
    [1, 0.5].map((part) =>
      toBlob(
        paint(COPY, (pen) => {
          pen.imageSmoothingQuality = "high";
          pen.drawImage(shot, (width * (1 - part)) / 2, (height * (1 - part)) / 2, width * part, height * part, 0, 0, COPY.width, COPY.height);
        }),
        "image/jpeg",
        0.92,
      ),
    ),
  );
}

export function PhotoStudio({ ai }: { ai: boolean }) {
  const { product, build, load } = useWatch();
  const capture = useRef<Capture | null>(null);
  const stop = useRef<AbortController | null>(null);
  const resultBox = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [canShoot, setCanShoot] = useState(false);
  const [scene, setScene] = useState<SceneId>("studio");
  const [tilt, setTilt] = useState(0);
  const [shot, setShot] = useState<Shot | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(false);

  const onCapture = useCallback((next: Capture | null) => {
    capture.current = next;
    setCanShoot(next !== null);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Without a link the design from before stays.
    if (params.size) {
      const asked = findProduct(params.get("watch")) ?? defaultProduct;
      load(asked, parseBuild(asked, window.location.search));
    }
    setReady(true);
    return () => stop.current?.abort();
  }, [load]);

  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);
  useEffect(() => () => void (result?.state === "done" && URL.revokeObjectURL(result.url)), [result]);

  async function shoot() {
    if (!capture.current) return;
    stop.current?.abort();
    setError(false);
    try {
      const canvas = takeShot(capture.current, scene);
      const url = URL.createObjectURL(await toBlob(canvas, "image/jpeg", 0.95));
      setShot({ canvas, url, scene, watch: product.id, build: buildQuery(product, build) });
      setResult(null);
      requestAnimationFrame(() => resultBox.current?.scrollIntoView({ block: "start" }));
    } catch {
      setError(true);
    }
  }

  async function improve(from: Shot) {
    const control = new AbortController();
    stop.current = control;
    setResult({ state: "working", text: t.working });
    try {
      const form = new FormData();
      form.set("scene", from.scene);
      form.set("watch", from.watch);
      form.set("build", from.build);
      for (const picture of await copies(from.canvas)) form.append("picture", picture, "watch.jpg");
      const response = await fetch("/api/photo", { method: "POST", body: form, signal: control.signal });
      if (!response.ok) return setResult({ state: "failed", text: response.status === 429 ? t.limit : t.failed });
      const picture = await response.blob();
      setResult({ state: "done", url: URL.createObjectURL(picture), type: picture.type });
    } catch {
      // A new shot stops the old request on purpose.
      if (!control.signal.aborted) setResult({ state: "failed", text: t.failed });
    }
  }

  const name = `${brand.name} ${product.name}`;
  const design = `/design?watch=${product.id}&${buildQuery(product, build)}`;
  const file = (kind: string, ext: string) => `${name}-${kind}.${ext}`.toLowerCase().replaceAll(" ", "-");

  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <div className="site-wrap py-9 sm:py-12">
        <p className="eyebrow text-accent">{t.eyebrow}</p>
        <h1 className="mt-2 text-5xl font-semibold tracking-[-.07em] sm:text-[4.5rem] sm:leading-[1.05]">{t.title}</h1>
        <p className="mt-3 max-w-[60ch] text-muted">{t.line}</p>

        <div className="mt-7 grid gap-8 md:grid-cols-2 lg:gap-14">
          <div className={frame} style={{ background: `radial-gradient(circle at 50% 42%, ${scenes[scene].from}, ${scenes[scene].to} 90%)` }}>
            {ready && <WatchStage product={product} build={build} tilt={tilt} onCapture={onCapture} />}
          </div>

          <div className="min-w-0 self-center">
            <h2 className="text-2xl font-semibold tracking-tight">{name}</h2>
            <Link href={design} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
              {t.change}
            </Link>
            {brand.products.length > 1 && (
              <div role="group" aria-label={texts.models} className="mt-2 flex flex-wrap gap-2">
                {brand.products.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === product.id}
                    onClick={() => item.id !== product.id && load(item, { ...defaultBuild(item), ...item.card.start })}
                    className={pill}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}

            <h3 className="mt-6 font-semibold">{t.position}</h3>
            <p className="mt-1 text-sm text-muted">{t.positionHint}</p>
            <label className="mt-2 flex min-h-11 max-w-sm items-center gap-4 text-sm font-medium">
              {t.tilt}
              <input type="range" min={-90} max={90} step={5} value={tilt} onChange={(event) => setTilt(Number(event.target.value))} className="h-11 min-w-0 flex-1 cursor-pointer accent-accent" />
              <output className="w-10 text-right tabular-nums text-muted">{tilt}°</output>
            </label>

            <h3 className="mt-5 font-semibold">{t.place}</h3>
            <div role="group" aria-label={t.place} className="mt-2 flex flex-wrap gap-2">
              {sceneIds.map((id) => (
                <button key={id} type="button" aria-pressed={scene === id} onClick={() => setScene(id)} className={pill}>
                  {t.scenes[id]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{ai ? t.placeHint : t.placeHintPlain}</p>

            <Button kind="main" className="mt-6" disabled={!canShoot} onClick={shoot}>
              {t.take} <Icon name="arrow" />
            </Button>
            {error && (
              <p role="alert" className="mt-3 text-sm text-[#b3261e]">
                {t.shotFailed}
              </p>
            )}
          </div>
        </div>

        {shot && (
          <section ref={resultBox} aria-labelledby="your-photo" className="mt-12 scroll-mt-24 border-t border-ink/12 pt-9">
            <h2 id="your-photo" className="text-3xl font-semibold tracking-[-.05em]">
              {t.yours}
            </h2>
            <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-14">
              <figure>
                <img src={shot.url} alt={`${t.plain}: ${t.scenes[shot.scene]}`} className={frame} />
                <figcaption className="mx-auto mt-3 flex max-w-[calc(72svh*.8)] flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold">{t.plain}</span>
                  <a href={shot.url} download={file("photo", "jpg")} className={linkClass.plain}>
                    {t.download}
                  </a>
                </figcaption>
              </figure>
              {result?.state === "done" ? (
                <figure>
                  <img src={result.url} width={ANSWER.width} height={ANSWER.height} alt={`${t.withAi}: ${t.scenes[shot.scene]}`} className={`${frame} object-cover`} />
                  <figcaption className="mx-auto mt-3 flex max-w-[calc(72svh*.8)] flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">{t.withAi}</span>
                    <span className="flex flex-wrap gap-2">
                      <Button onClick={() => void improve(shot)}>{t.again}</Button>
                      <a href={result.url} download={file("ai", result.type === "image/png" ? "png" : "jpg")} className={linkClass.plain}>
                        {t.download}
                      </a>
                    </span>
                    <span className="w-full text-muted">{t.aiNote}</span>
                  </figcaption>
                </figure>
              ) : (
                <div className={`${frame} grid! place-items-center border border-dashed border-ink/40 bg-page p-6 text-center`}>
                  <div className="max-w-xs">
                    <h3 className="text-xl font-semibold tracking-tight">{t.withAi}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{ai ? t.aiLine : t.aiOff}</p>
                    {ai && (
                      <Button kind="main" className="mt-5" disabled={result?.state === "working"} onClick={() => void improve(shot)}>
                        {t.make}
                      </Button>
                    )}
                    <p role="status" className={`mt-3 text-sm ${result?.state === "failed" ? "text-[#b3261e]" : "text-muted"}`}>
                      {result?.text}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
        {product.model.kind === "glb" && (
          <p className="mt-10 text-xs leading-relaxed text-muted">
            <a href={product.model.creditUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
              {product.model.credit}
            </a>
          </p>
        )}
      </div>
    </main>
  );
}

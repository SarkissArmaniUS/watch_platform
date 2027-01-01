"use client";

import { CameraControls, Environment, Html, Lightformer, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { brand, texts } from "@/brands";
import type { Product } from "@/lib/brand";
import type { Build } from "@/lib/build";
import { Chronograph } from "@/lib/chronograph";
import { buildClassicWatch, disposeWatch } from "@/lib/classic-watch";

/** Draws the watch at this size and hands over the picture, which is see-through around the watch. */
export type Capture = (size: { width: number; height: number }, use: (picture: HTMLCanvasElement) => void) => void;

type ViewName = keyof typeof texts.views;
export type Point = [number, number, number];
export type Pin = { label: string; at: Point };
export type ViewerProps = {
  product: Product;
  build: Build;
  /** Called with the part under the pointer, or null next to every part. */
  onPick?: (partId: string | null, at: Point | null) => void;
  pins?: Pin[];
  /** Turns the watch around the middle of its dial, in degrees. */
  tilt?: number;
  /** For the photo studio: called with a way to take a picture, and with null when the watch goes away. */
  onCapture?: (capture: Capture | null) => void;
  fallback: ReactNode;
  loading: ReactNode;
};

/** Middle of each kind of watch, in scene units. */
const TARGETS = { glb: [0, -0.3, -1.7], classic: [0, -0.35, -2.45] } as const;
/** The parts spread out to both sides of the case, so the camera steps back and looks more from the side. */
const APART_VIEW = { target: [0, 0, -1.9], angle: [0.9, 0.4, 0.72], distance: 1.6 } as const;
/** Direction from the watch to the camera, and the distance on a square or wider screen. */
const VIEWS: Record<ViewName, { from: [number, number, number]; distance: number }> = {
  angle: { from: [0.62, 0.3, 0.8], distance: 15.5 },
  front: { from: [0, 0, 1], distance: 15.5 },
  side: { from: [1, 0.05, 0.05], distance: 15.5 },
  clasp: { from: [0.35, -0.45, -0.85], distance: 15.5 },
};

type WatchProps = Pick<ViewerProps, "product" | "build" | "onPick"> & { onReady: () => void };

/** Reports a click, unless the person was turning the watch. */
function report(event: ThreeEvent<MouseEvent>, partId: string | null, onPick: ViewerProps["onPick"]) {
  if (event.delta > 4) return;
  event.stopPropagation();
  onPick?.(partId, partId ? event.point.toArray() : null);
}

/** 1 mm of the classic watch in scene units, so both watches fill the picture alike. */
const MM = 0.112;

function ClassicWatch({ product, build, onPick, onReady }: WatchProps) {
  const invalidate = useThree((s) => s.invalidate);
  const model = useMemo(() => buildClassicWatch(product, build, brand.name), [product, build]);
  useEffect(() => {
    invalidate();
    return () => disposeWatch(model);
  }, [model, invalidate]);
  useEffect(onReady, [onReady]);
  return <primitive object={model} scale={MM} onClick={(e: ThreeEvent<MouseEvent>) => report(e, e.object.userData.partId ?? null, onPick)} />;
}

function GlbWatch({ product, url, dialName, build, apart, onPick, onReady }: WatchProps & { url: string; dialName: string; apart: boolean }) {
  const { scene } = useGLTF(url, false, true);
  const invalidate = useThree((s) => s.invalidate);
  const watch = useMemo(() => new Chronograph(scene, product), [scene, product]);
  const amount = useRef(0);

  useEffect(() => () => watch.dispose(), [watch]);
  useEffect(() => {
    watch.apply(build, dialName);
    invalidate();
  }, [watch, build, dialName, invalidate]);
  useEffect(onReady, [onReady]);
  useEffect(() => invalidate(), [apart, invalidate]);

  useFrame((_, delta) => {
    const goal = apart ? 1 : 0;
    if (amount.current === goal) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = Math.min(delta, 0.05) / 0.9;
    amount.current = still ? goal : apart ? Math.min(1, amount.current + step) : Math.max(0, amount.current - step);
    const t = amount.current;
    watch.takeApart(t * t * (3 - 2 * t));
    invalidate();
  });

  return <primitive object={watch.root} onClick={(e: ThreeEvent<MouseEvent>) => report(e, e.object.userData.partId ?? null, onPick)} />;
}

function Camera({ view, target: whole, apart }: { view: { name: ViewName; n: number }; target: readonly [number, number, number]; apart: boolean }) {
  const controls = useRef<CameraControls>(null);
  const invalidate = useThree((s) => s.invalidate);
  const aspect = useThree((s) => s.size.width / s.size.height);
  // On a low stage the view buttons take a larger share, so the watch steps back.
  const low = useThree((s) => s.size.height < 480);

  useEffect(() => {
    const target = apart ? APART_VIEW.target : whole;
    const from = apart && view.name === "angle" ? APART_VIEW.angle : VIEWS[view.name].from;
    const distance = VIEWS[view.name].distance * (apart ? APART_VIEW.distance : 1);
    const length = Math.hypot(...from);
    const d = (distance * (low ? 1.2 : 1.05)) / Math.min(1, aspect);
    const [x, y, z] = from.map((v, i) => target[i]! + (v / length) * d) as [number, number, number];
    const still = view.n === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void controls.current?.setLookAt(x, y, z, ...target, !still);
    // Without the movement nothing else asks for a new picture.
    invalidate();
  }, [view, whole, apart, aspect, low, invalidate]);

  return <CameraControls ref={controls} makeDefault minDistance={5} maxDistance={70} truckSpeed={0} />;
}

function Camcorder({ onCapture }: { onCapture: (capture: Capture | null) => void }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    onCapture((picture, use) => {
      const { gl, scene, camera, size, viewport } = get();
      try {
        gl.setPixelRatio(1);
        gl.setSize(picture.width, picture.height, false);
        gl.render(scene, camera);
        // The browser clears this picture soon, so it has to be used right away.
        use(gl.domElement);
      } finally {
        gl.setPixelRatio(viewport.dpr);
        gl.setSize(size.width, size.height, false);
        gl.render(scene, camera);
      }
    });
    return () => onCapture(null);
  }, [get, onCapture]);
  return null;
}

/** Turns its content around a point in front of the dial. */
function Tilt({ degrees, around: [x, y, z], children }: { degrees: number; around: readonly [number, number, number]; children: ReactNode }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [degrees, invalidate]);
  return (
    <group position={[x, y, z]} rotation-z={(-degrees * Math.PI) / 180}>
      <group position={[-x, -y, -z]}>{children}</group>
    </group>
  );
}

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#63676a"]} />
      <Lightformer form="rect" intensity={4.4} position={[0, 7, 3]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
      <Lightformer form="rect" intensity={3.4} position={[-8, 1, 2]} rotation-y={Math.PI / 2} scale={[7, 5, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[8, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
      <Lightformer form="rect" intensity={1.6} position={[0, 1, -9]} scale={[8, 3, 1]} />
      <Lightformer form="rect" color="#1a1f1e" intensity={1} position={[0, -7, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} />
    </Environment>
  );
}

class Catch extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function hasWebgl(): boolean {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

export default function Viewer({ product, build, onPick, pins = [], tilt = 0, onCapture, fallback, loading }: ViewerProps) {
  const [supported] = useState(hasWebgl);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<{ name: ViewName; n: number }>({ name: "angle", n: 0 });
  const [apart, setApart] = useState(false);
  const canTakeApart = product.model.kind === "glb" && !onCapture;
  const isApart = canTakeApart && apart;
  const onReady = useMemo(() => () => setReady(true), []);
  if (!supported) return fallback;

  return (
    <Catch fallback={fallback}>
      {!ready && loading}
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: 30, near: 0.5, far: 120, position: [8, 4, 10] }}
        data-ready={ready}
        className="touch-none"
      >
        <directionalLight position={[4, 7, 8]} intensity={1.4} />
        <Camera view={view} target={TARGETS[product.model.kind]} apart={isApart} />
        <Suspense fallback={null}>
          <Studio />
          <Tilt degrees={tilt} around={TARGETS[product.model.kind]}>
            {product.model.kind === "glb" ? (
              <GlbWatch
                product={product}
                url={product.model.url}
                dialName={product.model.dialName}
                build={build}
                apart={isApart}
                // A place on a part that has moved says nothing about the finished watch.
                onPick={(partId, at) => onPick?.(partId, isApart ? null : at)}
                onReady={onReady}
              />
            ) : (
              <ClassicWatch product={product} build={build} onPick={onPick} onReady={onReady} />
            )}
          </Tilt>
          {onCapture && ready && <Camcorder onCapture={onCapture} />}
          {!isApart && pins.map((pin) => (
            <Html key={pin.label} position={pin.at} center zIndexRange={[5, 0]} className="pointer-events-none">
              <span className="grid size-6 place-items-center rounded-full bg-accent text-xs font-semibold text-panel ring-2 ring-panel">
                {pin.label}
              </span>
            </Html>
          ))}
        </Suspense>
      </Canvas>
      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 whitespace-nowrap @2xl:bottom-7">
        <div role="group" aria-label={texts.viewsLabel} className="flex rounded-full bg-panel p-1">
          {(Object.keys(texts.views) as ViewName[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={view.name === name}
              onClick={() => setView((v) => ({ name, n: v.n + 1 }))}
              className="min-h-10 cursor-pointer rounded-full px-2.5 text-sm text-muted aria-pressed:bg-ink aria-pressed:text-panel @sm:px-4"
            >
              {texts.views[name]}
            </button>
          ))}
        </div>
        {canTakeApart && (
          <button
            type="button"
            onClick={() => {
              setApart(!apart);
              setView((v) => ({ name: "angle", n: v.n + 1 }));
            }}
            className="min-h-10 cursor-pointer rounded-full bg-panel px-3 text-sm font-medium @sm:px-4"
          >
            {apart ? texts.putTogether : texts.takeApart}
          </button>
        )}
      </div>
    </Catch>
  );
}

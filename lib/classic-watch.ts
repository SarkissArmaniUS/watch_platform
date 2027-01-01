import {
  BufferGeometry, CanvasTexture, CapsuleGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute,
  Group, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, RingGeometry, Shape, SRGBColorSpace,
  TorusGeometry, Vector2, Vector3, type Material,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Option, Product } from "./brand";
import { selectedOption, type Build } from "./build";

/*
 * The classic watch, drawn from the sizes in the catalogue. Everything is in millimetres:
 * x goes to the crown, y to 12 o'clock, z towards the person looking at the dial.
 */

type Z = number;
const DIAL_Z: Z = 1.6;
const GLASS_Z: Z = 4.3;
const BACK_Z: Z = -4.4;

/** Turned part from [radius, z] pairs, with crisp edges where the profile bends. */
function turned(profile: [number, number][], segments = 128): BufferGeometry {
  const lathe = new LatheGeometry(profile.map(([r, z]) => new Vector2(r, z)), segments).rotateX(Math.PI / 2);
  return crisp(lathe);
}

const crisp = (geometry: BufferGeometry, angle = 0.45): BufferGeometry => {
  const result = toCreasedNormals(geometry, angle);
  if (result !== geometry) geometry.dispose();
  return result;
};

export function plate(shape: Shape, depth: number, bevel: number, curveSegments = 24): BufferGeometry {
  return new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - 2 * bevel), bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments,
  }).translate(0, 0, bevel);
}

export function merged(list: BufferGeometry[]): BufferGeometry {
  const flat = list.map((g) => {
    const plain = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(plain.attributes)) if (name !== "position" && name !== "normal") plain.deleteAttribute(name);
    plain.clearGroups();
    return plain;
  });
  const result = mergeGeometries(flat);
  if (!result) throw new Error("Parts of the watch could not be joined");
  new Set([...list, ...flat]).forEach((g) => g.dispose());
  return result;
}

const roundedBox = (w: number, h: number, d: number, r: number): BufferGeometry => {
  const x = w / 2, y = h / 2;
  const shape = new Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return plate(shape, d, Math.min(r, d / 3), 4).translate(0, 0, -d / 2);
};

/* ---------- strap ---------- */

export type StrapPoint = { at: Vector3; out: Vector3; along: Vector3; t: number };

/** The way of the strap round the wrist, from the lugs at 12 to the lugs at 6. `t` runs from 0 to 1. */
export function strapPath(caseRadius: number, count: number): StrapPoint[] {
  const start = caseRadius + 2.1;
  const wide = start + 4.4, deep = 23, middle = -26;
  const raw: Vector2[] = [];
  // A flattened circle round the wrist, open towards the case.
  const from = 0.1, steps = 400;
  for (let i = 0; i <= steps; i++) {
    const a = from - (i / steps) * (Math.PI + 2 * from);
    const c = Math.cos(a), s = Math.sin(a);
    raw.push(new Vector2(wide * Math.sign(c) * Math.abs(c) ** 0.86, middle + deep * Math.sign(s) * Math.abs(s) ** 0.9));
  }
  // Lead from the spring bar into the curve without a corner.
  const lead = (side: 1 | -1) => {
    const end = side === 1 ? raw[0]! : raw.at(-1)!;
    const a = new Vector2(side * start, -1.6), c = new Vector2(end.x, -7);
    return Array.from({ length: 24 }, (_, i) => {
      const u = i / 24, v = 1 - u;
      return new Vector2(v * v * a.x + 2 * v * u * c.x + u * u * end.x, v * v * a.y + 2 * v * u * c.y + u * u * end.y);
    });
  };
  const line = [...lead(1), ...raw, ...lead(-1).reverse()];
  const length = [0];
  for (let i = 1; i < line.length; i++) length.push(length[i - 1]! + line[i]!.distanceTo(line[i - 1]!));
  const total = length.at(-1)!;
  const place = (t: number): Vector2 => {
    const goal = Math.min(1, Math.max(0, t)) * total;
    let i = 1;
    while (i < line.length - 1 && length[i]! < goal) i++;
    const share = (goal - length[i - 1]!) / Math.max(1e-6, length[i]! - length[i - 1]!);
    return line[i - 1]!.clone().lerp(line[i]!, share);
  };
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const p = place(t);
    const d = place(t + 0.004).sub(place(t - 0.004)).normalize();
    // The wrist is on the right-hand side when walking from 12 over the outside to 6.
    return { at: new Vector3(0, p.x, p.y), along: new Vector3(0, d.x, d.y), out: new Vector3(0, -d.y, d.x).multiplyScalar(outward(p, d, middle)), t };
  });
}
const outward = (p: Vector2, d: Vector2, middle: number): 1 | -1 => (-d.y * p.x + d.x * (p.y - middle) >= 0 ? 1 : -1);

const strapWidth = (lug: number, t: number) => lug - 0.4 - 3.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.8;

/** One soft-edged band along the path. */
function band(points: StrapPoint[], lug: number, thick: (t: number) => number): BufferGeometry {
  const section = 20;
  const position: number[] = [], index: number[] = [];
  points.forEach((p) => {
    const w = strapWidth(lug, p.t) / 2, h = thick(p.t) / 2;
    for (let k = 0; k < section; k++) {
      const a = (k / section) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const x = w * Math.sign(c) * Math.abs(c) ** 0.28, y = h * Math.sign(s) * Math.abs(s) ** 0.55;
      const v = p.at.clone().addScaledVector(p.out, y);
      position.push(x, v.y, v.z);
    }
  });
  for (let i = 0; i < points.length - 1; i++)
    for (let k = 0; k < section; k++) {
      const a = i * section + k, b = i * section + ((k + 1) % section), c = a + section, d = b + section;
      index.push(a, b, c, b, d, c);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Places a part drawn at the origin (y along the strap, z outwards) on the path. */
const onStrap = (geometry: BufferGeometry, p: StrapPoint, lift = 0, x = 0): BufferGeometry => {
  const side = new Vector3().crossVectors(p.along, p.out);
  const at = p.at.clone().addScaledVector(p.out, lift).add(new Vector3(x, 0, 0));
  return geometry.applyMatrix4(new Matrix4().makeBasis(side, p.along, p.out).setPosition(at));
};

/* ---------- dial ---------- */

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

export type DialPrint = { color: string; radius: number; brand: string; line: string; numerals: boolean; date: boolean; enamel: boolean };

function dialTexture(print: DialPrint): CanvasTexture {
  const size = 1024, half = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const mm = half / print.radius;
  g.fillStyle = print.color;
  g.fillRect(0, 0, size, size);
  if (!print.enamel) {
    // Sunray brushing: light and dark wedges that repeat round the centre.
    const rays = g.createConicGradient(0.6, half, half);
    for (let i = 0; i <= 8; i++) rays.addColorStop(i / 8, i % 2 ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.17)");
    g.fillStyle = rays;
    g.fillRect(0, 0, size, size);
  }
  const ink = luminance(print.color) > 0.42 ? "#1c1d1f" : "#f3f1ea";
  g.translate(half, half);
  g.strokeStyle = g.fillStyle = ink;
  for (let i = 0; i < 60; i++) {
    const hour = i % 5 === 0;
    g.save();
    g.rotate((i * Math.PI) / 30);
    g.fillRect(-(hour ? 0.11 : 0.055) * mm, -(print.radius - 0.55) * mm, (hour ? 0.22 : 0.11) * mm, (hour ? 1.15 : 0.8) * mm);
    g.restore();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  const font = (weight: number, height: number) => `${weight} ${height * mm}px "Manrope Variable", Arial, sans-serif`;
  if (print.numerals) {
    g.font = font(500, 2.9);
    for (let h = 1; h <= 12; h++) {
      if (h === 3 && print.date) continue;
      const a = (h * Math.PI) / 6, r = (print.radius - 3.5) * mm;
      g.fillText(String(h), Math.sin(a) * r, -Math.cos(a) * r);
    }
  }
  g.font = font(600, 1.25);
  g.fillText(print.brand, 0, -print.radius * 0.42 * mm, print.radius * 0.95 * mm);
  g.font = font(400, 0.82);
  g.fillText(print.line, 0, print.radius * 0.43 * mm, print.radius * 0.9 * mm);
  if (print.date) {
    const x = (print.radius - 3.3) * mm;
    g.fillStyle = "#f7f5ef";
    g.fillRect(x - 1.35 * mm, -0.95 * mm, 2.7 * mm, 1.9 * mm);
    g.fillStyle = "#17181a";
    g.font = font(600, 1.55);
    g.fillText("28", x, 0.06 * mm);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* ---------- hands ---------- */

export function handShape(kind: string, length: number, width: number): Shape {
  const s = new Shape();
  const tail = -length * 0.16;
  if (kind === "dauphine")
    return s.moveTo(0, tail).lineTo(width, length * 0.12).lineTo(0, length).lineTo(-width, length * 0.12).closePath();
  if (kind === "leaf") {
    const neck = width * 0.32;
    s.moveTo(-neck, tail).lineTo(neck, tail).lineTo(neck, length * 0.16);
    s.bezierCurveTo(width * 1.15, length * 0.36, width * 0.95, length * 0.62, 0, length);
    s.bezierCurveTo(-width * 0.95, length * 0.62, -width * 1.15, length * 0.36, -neck, length * 0.16);
    return s.closePath();
  }
  const w = width * 0.62;
  return s.moveTo(-w, tail).lineTo(w, tail).lineTo(w, length - w).lineTo(0, length).lineTo(-w, length - w).closePath();
}

/* ---------- the whole watch ---------- */

export type ClassicSizes = { outer: number; dial: number; lug: number; minuteHand: number; movement: number };

export function classicSizes(product: Product, build: Build): ClassicSizes {
  const pick = (role: string) => {
    const part = product.parts.find((p) => p.role === role)!;
    return selectedOption(part, build).spec;
  };
  const watchCase = pick("case");
  return {
    outer: (watchCase.outerMm ?? 40) / 2,
    dial: (watchCase.dialSeatMm ?? 31) / 2,
    lug: watchCase.lugWidthMm ?? 20,
    minuteHand: pick("hands").minuteHandMm ?? 13,
    movement: (pick("movement").diameterMm ?? 25) / 2,
  };
}

/** Builds the watch in millimetres. Every mesh carries `userData.partId`, which a click reports. */
export function buildClassicWatch(product: Product, build: Build, brandName: string): Group {
  const root = new Group();
  const option = (partId: string): Option => selectedOption(product.parts.find((p) => p.id === partId)!, build);
  const { outer: R, dial: D, lug, minuteHand, movement } = classicSizes(product, build);

  const metal = (partId: string, rough = 0): MeshStandardMaterial => {
    const look = option(partId).look!;
    return new MeshStandardMaterial({ color: look.color, metalness: look.metalness, roughness: Math.min(1, look.roughness + rough) });
  };
  const add = (partId: string, geometry: BufferGeometry, material: Material, z = 0): Mesh => {
    const mesh = new Mesh(geometry, material);
    mesh.position.z = z;
    mesh.userData.partId = partId;
    root.add(mesh);
    return mesh;
  };

  const caseMetal = metal("case-color");
  const caseBrushed = metal("case-color", 0.16);
  const bezelMetal = metal("bezel");
  const handMetal = metal("hand-color");
  const steel = new MeshStandardMaterial({ color: "#c4c7ca", metalness: 1, roughness: 0.32 });

  // Case, with a ring that leaves the back open for the movement.
  const window = movement + 0.4;
  add("case-color", turned([
    [window, BACK_Z], [R - 3.4, BACK_Z], [R - 2.4, BACK_Z + 0.7], [R - 0.9, BACK_Z + 1.3], [R, BACK_Z + 2.3], [R, 1.4], [R - 0.5, 2], [R - 1.2, 2.1],
  ]), caseBrushed);
  add("bezel", turned([
    [R - 1.2, 2.1], [R - 0.9, 2.4], [R - 1, 3.1], [R - 1.8, 4], [D + 0.8, 4.5], [D + 0.45, 4.45], [D + 0.35, 4.1],
  ]), bezelMetal);
  // Inner ring between glass and dial.
  const flange = turned([[D + 0.4, 4.15], [D, DIAL_Z]]);
  add("case-color", flange, new MeshStandardMaterial({ color: "#b9bcbe", metalness: 0.9, roughness: 0.4, side: DoubleSide }));

  // Lugs: a side view, given a thickness, four times.
  const tip = R + 3.8;
  // Starts under the bezel, so nothing shows through the dial opening.
  const root0 = Math.sqrt((D + 1.2) ** 2 - (lug / 2) ** 2);
  const side = new Shape()
    .moveTo(root0, 1.9).quadraticCurveTo(R + 1.2, 1.7, tip, -3).quadraticCurveTo(tip + 0.2, -4.2, tip - 1, -4.1)
    .quadraticCurveTo(R - 1, -3.2, root0, -3.2).closePath();
  const lugs = [-1, 1].flatMap((up) => [-1, 1].map((right) => {
    // Shape axes: x along the watch, y towards the front. Turned so that they become y and z.
    const g = plate(side, 2.4, 0.4, 16).applyMatrix4(new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
    g.translate(lug / 2 + 0.1, 0, 0);
    if (right === -1) g.rotateZ(Math.PI);
    if (up * right === -1) g.applyMatrix4(new Matrix4().makeScale(1, -1, 1)), flip(g);
    return g;
  }));
  add("case-color", merged(lugs), caseMetal);
  const bars = [-1, 1].map((up) => new CylinderGeometry(0.75, 0.75, lug + 0.4, 16).rotateZ(Math.PI / 2).translate(0, up * (R + 2.1), -1.6));
  add("strap", merged(bars), steel);

  // Crown: a knurled wheel on a short neck.
  const teeth = 28, knurl = new Shape();
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2, r = i % 2 ? 2.85 : 3.1;
    knurl[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  add("case-color", merged([
    plate(knurl, 3, 0.35, 1).rotateY(Math.PI / 2).translate(R + 0.7, 0, -0.9),
    new CylinderGeometry(1.7, 1.7, 1.6, 24).rotateZ(Math.PI / 2).translate(R + 0.2, 0, -0.9),
  ]), caseMetal);

  // Dial and markers.
  const dialKind = option("dial"), hasDate = dialKind.spec.hasDate === true, enamel = dialKind.id === "enamel";
  const markers = option("markers").id;
  const dialFace = new Mesh(
    new RingGeometry(0, D, 96),
    new MeshPhysicalMaterial({
      map: dialTexture({
        color: option("dial-color").look!.color, radius: D, brand: brandName.toUpperCase(), line: option("movement").id === "slim" ? "HAND-WOUND" : "AUTOMATIC",
        numerals: markers === "numerals", date: hasDate, enamel,
      }),
      metalness: 0, roughness: enamel ? 0.16 : 0.38, clearcoat: enamel ? 1 : 0.25, clearcoatRoughness: 0.12,
    }),
  );
  dialFace.position.z = DIAL_Z;
  dialFace.userData.partId = "dial-color";
  root.add(dialFace);
  if (markers !== "numerals") {
    const list: BufferGeometry[] = [];
    for (let h = 0; h < 12; h++) {
      if (h === 3 && hasDate) continue;
      const a = -(h * Math.PI) / 6;
      if (markers === "dots")
        list.push(crisp(new CylinderGeometry(h % 3 ? 0.6 : 0.85, h % 3 ? 0.68 : 0.95, 0.4, 32).rotateX(Math.PI / 2)).translate(0, D - 2.9, 0.2).rotateZ(a));
      else
        for (const x of h === 0 ? [-0.55, 0.55] : [0])
          list.push(roundedBox(h % 3 ? 0.55 : 0.75, 3, 0.45, 0.14).translate(x, D - 3.3, 0.22).rotateZ(a));
    }
    add("markers", merged(list), handMetal, DIAL_Z);
  }
  if (hasDate) {
    const frame = new Shape().moveTo(-1.6, -1.2).lineTo(1.6, -1.2).lineTo(1.6, 1.2).lineTo(-1.6, 1.2).closePath();
    frame.holes.push(new Path().moveTo(-1.35, -0.95).lineTo(-1.35, 0.95).lineTo(1.35, 0.95).lineTo(1.35, -0.95).closePath());
    add("dial", plate(frame, 0.22, 0.05, 1), handMetal, DIAL_Z).position.x = D - 3.3;
  }

  // Hands at eight past ten, the classic display time.
  const kind = option("hand-shape").id;
  const hand = (length: number, width: number, z: number, minutes: number) =>
    plate(handShape(kind, length, width), 0.28, 0.07, 20).rotateZ(-(minutes / 60) * Math.PI * 2).translate(0, 0, z);
  add("hand-shape", merged([
    hand(minuteHand * 0.66, 0.95, 0.75, 50.7),
    hand(minuteHand, 0.8, 1.15, 8),
    new CylinderGeometry(0.95, 0.95, 1.1, 32).rotateX(Math.PI / 2).translate(0, 0, 0.75),
  ]), handMetal, DIAL_Z);
  const seconds = new Shape().moveTo(-0.13, -4).lineTo(0.13, -4).lineTo(0.05, minuteHand).lineTo(-0.05, minuteHand).closePath();
  add("hand-length", merged([
    plate(seconds, 0.14, 0.03, 1).rotateZ(-(35 / 60) * Math.PI * 2).translate(0, 0, 1.6),
    new CylinderGeometry(0.55, 0.55, 0.5, 24).rotateX(Math.PI / 2).translate(0, 0, 1.65),
  ]), handMetal, DIAL_Z);

  // Glass, a shallow dome. It lets clicks through.
  const glass = new Mesh(
    turned([[0.001, GLASS_Z + 0.75], [D * 0.35, GLASS_Z + 0.66], [D * 0.7, GLASS_Z + 0.4], [D + 0.4, GLASS_Z]], 64),
    new MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.07, roughness: 0.03, depthWrite: false }),
  );
  glass.raycast = () => {};
  root.add(glass);

  addMovement(add, option("movement").id === "auto", movement, steel);
  addStrap(add, option("strap").id, R, lug, option("strap-color").look!, caseMetal, caseBrushed);
  return root;
}

export type Add = (partId: string, geometry: BufferGeometry, material: Material, z?: number) => Mesh;

/** Mirroring turns triangles inside out, so their corners are put back in order. */
function flip(geometry: BufferGeometry): void {
  for (const attribute of Object.values(geometry.attributes)) {
    const size = attribute.itemSize;
    for (let i = 0; i < attribute.count; i += 3)
      for (let k = 0; k < size; k++) {
        const a = attribute.getComponent(i, k);
        attribute.setComponent(i, k, attribute.getComponent(i + 2, k));
        attribute.setComponent(i + 2, k, a);
      }
  }
}

/** What the glass back shows: a plate, bridges, wheels, and a rotor on the automatic one. */
export function addMovement(add: Add, automatic: boolean, radius: number, steel: Material): void {
  const brass = new MeshStandardMaterial({ color: "#c9a24f", metalness: 1, roughness: 0.35 });
  const ruby = new MeshStandardMaterial({ color: "#b3203c", metalness: 0, roughness: 0.15 });
  const z = BACK_Z + 0.9;
  add("movement", new CylinderGeometry(radius, radius, 0.6, 96).rotateX(Math.PI / 2), steel, z + 0.6);
  // Wheel train in a curve from the barrel to the balance: [radius, x, y], for a movement 25.6 mm wide.
  const k = radius / 12.8;
  const train = [[4.4, -5.6, 5.4], [3.1, 1.4, 7.2], [2.6, 6.6, 3.8], [2.1, 8.6, -0.8], [3.6, 5.2, -6]].map((w) => w.map((n) => n * k)) as [number, number, number][];
  const wheel = (r: number, x: number, y: number) => [
    new TorusGeometry(r, r * 0.09, 8, 48).translate(x, y, 0),
    ...[0, 1, 2].map((i) => roundedBox(2 * r, r * 0.12, 0.25, 0.05).rotateZ((i * Math.PI) / 3 + r).translate(x, y, 0)),
  ];
  add("movement", merged(train.flatMap(([r, x, y]) => wheel(r, x, y))), brass, z + 0.15);
  add("movement", merged([...train.map(([, x, y]) => [x, y]), [0, 0]].map(([x, y]) =>
    new CylinderGeometry(0.5, 0.5, 0.5, 20).rotateX(Math.PI / 2).translate(x!, y!, 0))), ruby, z);
  const brush = new MeshStandardMaterial({ color: "#a9adb0", metalness: 1, roughness: 0.45 });
  const cock = new Shape().absarc(0, 0, radius - 0.7, 0.94 * Math.PI, 1.5 * Math.PI, false).lineTo(1.5, -2).lineTo(-2.4, 1.6).closePath();
  add("movement", plate(cock, 0.4, 0.1, 48), brush, z + 0.05);
  if (automatic) {
    const r = radius - 0.5;
    const rotor = new Shape().moveTo(-r, 0).absarc(0, 0, r, Math.PI, 2 * Math.PI, false).lineTo(1.4, 0).absarc(0, 0, 1.4, 0, Math.PI, false).closePath();
    rotor.holes.push(new Path().absarc(0, 0, r * 0.62, 1.12 * Math.PI, 1.88 * Math.PI, false).lineTo(1.3, -1.6).lineTo(-1.3, -1.6).closePath());
    add("movement", plate(rotor, 0.55, 0.08, 48).rotateZ(0.75), brass, z - 0.75);
  } else {
    const bridge = new Shape().absarc(0, 0, radius - 0.7, 0.42 * Math.PI, 0.86 * Math.PI, false).lineTo(-3.4, 2.2).lineTo(-0.6, 3).closePath();
    add("movement", plate(bridge, 0.4, 0.1, 48), brush, z - 0.4);
  }
  const glass = new MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.08, roughness: 0.03, depthWrite: false, side: DoubleSide });
  add("movement", new RingGeometry(0, radius + 0.4, 64), glass, BACK_Z + 0.1).raycast = () => {};
}

export function addStrap(
  add: Add, kind: string, R: number, lug: number, look: NonNullable<Option["look"]>, polished: Material, brushed: Material,
): void {
  if (kind === "bracelet") {
    const outer: BufferGeometry[] = [], centre: BufferGeometry[] = [];
    const rows = 40, points = strapPath(R, rows);
    const pitch = points[20]!.at.distanceTo(points[21]!.at);
    for (const p of points.slice(0, rows)) {
      const w = strapWidth(lug, p.t), mid = w * 0.42, wing = (w - mid) / 2 - 0.12;
      centre.push(onStrap(roundedBox(mid, pitch * 0.94, 2.9, 0.5), p));
      for (const sideways of [-1, 1]) outer.push(onStrap(roundedBox(wing, pitch * 0.94, 2.5, 0.5), p, 0, sideways * (mid / 2 + 0.12 + wing / 2)));
    }
    add("strap", merged(outer), brushed);
    add("strap", merged(centre), polished);
    return;
  }

  const leather = kind === "leather";
  const thick = (t: number) => (leather ? 2.2 + 1.5 * Math.abs(2 * t - 1) ** 5 : 2.9);
  const points = strapPath(R, 180);
  const fabric = new MeshPhysicalMaterial({
    color: look.color, metalness: 0, roughness: leather ? look.roughness : 0.7, envMapIntensity: 0.6, specularIntensity: 0.4,
  });
  add("strap-color", band(points, lug, thick), fabric);

  if (leather) {
    const stitches: BufferGeometry[] = [];
    for (const p of strapPath(R, 96).slice(3, -3)) {
      if (Math.abs(p.t - 0.5) < 0.05) continue;
      for (const x of [-1, 1])
        stitches.push(onStrap(new CapsuleGeometry(0.14, 0.95, 3, 6), p, thick(p.t) / 2 - 0.1, x * (strapWidth(lug, p.t) / 2 - 1.7)));
    }
    add("strap", merged(stitches), new MeshStandardMaterial({ color: "#d9cfbd", roughness: 0.8 }));
  }

  // Buckle, pin and keeper on the far side of the wrist.
  const near = strapPath(R, 181);
  const at = near[90]!, keeper = near[101]!, second = near[108]!;
  const w = strapWidth(lug, 0.5), frame = new Shape();
  const x = w / 2 + 1.9, y = 5;
  frame.moveTo(-x + 1.5, -y).lineTo(x - 1.5, -y).quadraticCurveTo(x, -y, x, -y + 1.5).lineTo(x, y - 1.5).quadraticCurveTo(x, y, x - 1.5, y)
    .lineTo(-x + 1.5, y).quadraticCurveTo(-x, y, -x, y - 1.5).lineTo(-x, -y + 1.5).quadraticCurveTo(-x, -y, -x + 1.5, -y);
  const hx = w / 2 + 0.25, hy = y - 1.7;
  frame.holes.push(new Path().moveTo(-hx, -hy).lineTo(-hx, hy).lineTo(hx, hy).lineTo(hx, -hy).closePath());
  add("case-color", merged([
    onStrap(plate(frame, 1.7, 0.35, 8), at, 0.6),
    onStrap(roundedBox(1.5, 2 * y - 0.6, 0.9, 0.35), at, 1.9),
  ]), polished);
  const loop = (p: StrapPoint) => {
    const s = new Shape();
    const lx = strapWidth(lug, p.t) / 2 + 0.7, lz = thick(p.t) / 2 + 0.6;
    s.moveTo(-lx, -lz).lineTo(lx, -lz).lineTo(lx, lz).lineTo(-lx, lz).closePath();
    s.holes.push(new Path().moveTo(-lx + 0.55, -lz + 0.55).lineTo(-lx + 0.55, lz - 0.55).lineTo(lx - 0.55, lz - 0.55).lineTo(lx - 0.55, -lz + 0.55).closePath());
    return onStrap(plate(s, 3, 0.25, 1).translate(0, 0, -1.5).rotateX(Math.PI / 2), p);
  };
  add("strap-color", merged([loop(keeper), loop(second)]), fabric);
}

/** Frees what `buildClassicWatch` made. Materials and pictures are not shared with anything else. */
export function disposeWatch(root: Group): void {
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    for (const material of [node.material].flat() as MeshPhysicalMaterial[]) {
      material.map?.dispose();
      material.dispose();
    }
  });
}

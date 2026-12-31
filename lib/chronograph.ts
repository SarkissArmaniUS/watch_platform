import {
  BufferGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  type Material, type Object3D,
} from "three";
import type { Option, Product } from "./brand";
import { selectedOption, type Build } from "./build";
import { addMovement, addStrap, disposeWatch, handShape, merged, plate, type Add } from "./classic-watch";

/*
 * The chronograph as separate parts. The GLB holds one node for each physical part, named as below.
 * Parts the file does not have (movement, other straps, hands and dials) are drawn here in code.
 * x goes to the crown, y to 12 o'clock, z towards the person looking at the dial.
 */

type Vec = readonly [number, number, number];

/** Where each part goes when the watch is taken apart, in scene units. */
export const APART: Record<string, Vec> = {
  Glass: [0, 0, 4.4],
  HandSeconds: [0, 0, 3.75],
  HandMinutes: [0, 0, 3.4],
  HandHours: [0, 0, 3.05],
  HandSetting: [0, 0, 2.7],
  Markers: [0, 0, 2.25],
  Dial: [0, 0, 1.5],
  BezelScrews: [0, 0, 1.1],
  Case: [0, 0, 0],
  FrontButton: [0, -0.9, 0.5],
  Crown: [1.3, 0, 0],
  Sensor: [-1.3, 0, 0],
  PushersRight: [0.8, 0, 0],
  PushersLeft: [-0.8, 0, 0],
  Movement: [0, 0, -1.6],
  CaseBack: [0, 0, -2.6],
  StrapEnd12: [0, 1.2, -0.3],
  StrapEnd6: [0, -1.2, -0.3],
  StrapScrews12: [0, 2.1, -0.3],
  StrapScrews6: [0, -2.1, -0.3],
  StrapUpper: [0, 1.5, -3.6],
  StrapLower: [0, -1.5, -3.6],
  StrapWhole: [0, 0, -3.8],
  Buckle: [0, 0, -5.4],
};

/** 1 mm in scene units. */
const MM = 0.112;
/** The sizes the 3D model was drawn with. */
const MODEL_CASE_MM = 40;
const MODEL_HAND_MM = 14;
/** The radius that makes the strap from the classic watch meet this case, and the width between its ends. */
const STRAP_RADIUS_MM = 19.4;
const STRAP_WIDTH_MM = 20;

const isMesh = (node: Object3D): node is Mesh<BufferGeometry, MeshStandardMaterial> => node instanceof Mesh;

export class Chronograph {
  readonly root = new Group();
  private readonly parts = new Map<string, Object3D>();
  private readonly materials = new Map<string, MeshStandardMaterial>();
  private readonly partOfMaterial: Map<string, string>;
  /** What is drawn in code for the current build. */
  private drawn: Group[] = [];

  constructor(scene: Object3D, private readonly product: Product) {
    this.partOfMaterial = new Map(product.parts.flatMap((p) => p.materials.map((m) => [m, p.id] as const)));
    const model = scene.clone(true);
    this.root.add(model);
    model.traverse((node) => {
      if (node.name in APART) this.parts.set(node.name, node);
      if (!isMesh(node)) return;
      const { name } = node.material;
      let material = this.materials.get(name);
      if (!material) {
        // Real refraction needs a second render of the scene, so the glass is a clear film instead.
        material =
          name === "Glass Face"
            ? new MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.06, roughness: 0.05, depthWrite: false })
            : node.material.clone();
        material.name = name;
        this.materials.set(name, material);
      }
      node.material = material;
      node.userData.partId = this.partOfMaterial.get(name);
      if (name === "Glass Face") node.raycast = () => {}; // look through the glass
    });
    for (const name of Object.keys(APART)) {
      if (this.parts.has(name)) continue;
      const group = new Group();
      group.name = name;
      this.parts.set(name, group);
      this.root.add(group);
    }
  }

  /** Shows the chosen parts. */
  apply(build: Build, dialName: string): void {
    this.clear();
    const option = (id: string): Option | undefined => {
      const part = this.product.parts.find((p) => p.id === id);
      return part && selectedOption(part, build);
    };
    const paint = (name: string, look: Option["look"]) => {
      const material = this.materials.get(name);
      if (!material || !look) return;
      material.color.set(look.color);
      material.metalness = look.metalness;
      material.roughness = look.roughness;
    };
    for (const part of this.product.parts) for (const name of part.materials) paint(name, selectedOption(part, build).look);

    const spec = (role: string) => selectedOption(this.product.parts.find((p) => p.role === role)!, build);
    this.root.scale.setScalar((spec("case").spec.outerMm ?? MODEL_CASE_MM) / MODEL_CASE_MM);

    // Strap.
    const strap = spec("strap").id;
    const own = strap === "rubber";
    for (const name of ["StrapUpper", "StrapLower", "Buckle"]) this.show(name, own);
    const metal = (look: Option["look"], extra = 0) =>
      new MeshStandardMaterial({ color: look?.color ?? "#c4c7ca", metalness: look?.metalness ?? 1, roughness: Math.min(1, (look?.roughness ?? 0.3) + extra) });
    const clasp = option("clasp")?.look;
    if (strap === "bracelet") paint("Strap Ends", clasp);
    if (!own) {
      const colour = option("strap-color")?.look ?? { color: "#17181a", metalness: 0, roughness: 0.5 };
      this.draw("StrapWhole", (add) =>
        addStrap(
          // The strap code belongs to the classic watch, where the buckle is part of the case.
          (id, ...rest) => add(id === "case-color" ? "clasp" : id, ...rest),
          strap, STRAP_RADIUS_MM, STRAP_WIDTH_MM, colour, metal(clasp), metal(clasp, 0.16),
        ));
    }

    // Movement. It sits between the case back and the dial, so it shows when the watch is taken apart.
    const movement = spec("movement");
    this.draw("Movement", (add) => addMovement(add, movement.id === "auto", (movement.spec.diameterMm ?? 25) / 2, metal(undefined))).position.z = 0.71;

    // Hands. The numbers in the catalogue are samples, so the length is relative to the model.
    const long = (spec("hands").spec.minuteHandMm ?? MODEL_HAND_MM) / MODEL_HAND_MM;
    const shape = option("hand-shape")?.id ?? "sport";
    for (const name of ["HandHours", "HandMinutes"]) {
      const node = this.parts.get(name)!;
      node.scale.set(long, long, 1);
      for (const child of node.children) child.visible = shape === "sport";
    }
    if (shape !== "sport") {
      const colour = this.materials.get("Hand Color")!;
      const hand = (length: number, width: number, z: number, minutes: number) => (add: Add) => {
        const blade = plate(handShape(shape, length, width), 0.28, 0.07, 20).rotateZ(-(minutes / 60) * Math.PI * 2);
        add("hand-shape", merged([blade, new CylinderGeometry(0.85, 0.85, 0.28, 32).rotateX(Math.PI / 2).translate(0, 0, 0.14)]), colour, z / MM);
      };
      this.draw("HandHours", hand(6.4, 0.95, 0.738, 50.6));
      this.draw("HandMinutes", hand(9.5, 0.8, 0.774, 8.4));
    }

    // Dial: the name, and a cover over the date display when there is no date.
    const dial = spec("dial");
    this.draw("Dial", (add) => {
      add(this.partId("dial"), new PlaneGeometry(4.4, 1.32).translate(3.2, 5.7, 0), nameMaterial(dialName), 0.668 / MM);
      if (dial.spec.hasDate) return;
      const enamel = dial.id === "enamel";
      const cover = new MeshStandardMaterial({ color: enamel ? "#efe9d8" : "#3a3c3f", metalness: enamel ? 0 : 0.6, roughness: enamel ? 0.15 : 0.45 });
      add(this.partId("dial"), new PlaneGeometry(11.7, 4.9).translate(0, -5.45, 0), cover, 0.66 / MM);
    });
  }

  /** 0 is the finished watch, 1 has every part on its own. */
  takeApart(amount: number): void {
    for (const [name, [x, y, z]] of Object.entries(APART)) this.parts.get(name)!.position.set(x * amount, y * amount, z * amount);
  }

  dispose(): void {
    this.clear();
    this.materials.forEach((m) => m.dispose());
  }

  private partId(role: string): string {
    return this.product.parts.find((p) => p.role === role)!.id;
  }

  private show(name: string, visible: boolean): void {
    this.parts.get(name)!.visible = visible;
  }

  /** Draws in millimetres inside one part. */
  private draw(name: string, fill: (add: Add) => void): Group {
    const group = new Group();
    group.scale.setScalar(MM);
    fill((partId, geometry, material: Material, z = 0) => {
      const mesh = new Mesh(geometry, material);
      mesh.position.z = z;
      mesh.userData.partId = partId;
      group.add(mesh);
      return mesh;
    });
    this.parts.get(name)!.add(group);
    this.drawn.push(group);
    return group;
  }

  private clear(): void {
    for (const group of this.drawn) {
      group.removeFromParent();
      disposeWatch(group);
    }
    this.drawn = [];
  }
}

function nameMaterial(name: string): MeshStandardMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 154;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '700 128px "Archivo Variable", Arial, sans-serif';
  g.fillText(name, 256, 82, 500);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({ map, transparent: true, roughness: 0.5, depthWrite: false });
}

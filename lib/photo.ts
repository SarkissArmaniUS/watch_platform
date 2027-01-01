import { z } from "zod";
import type { Product } from "./brand";
import { activeParts, selectedOption, type Build } from "./build";

/**
 * Places for a photo. `from` and `to` are the light and the edge of the backdrop behind the 3D watch,
 * `setting` is what the AI draws around it.
 */
export const scenes = {
  studio: { from: "#fbfaf7", to: "#d3d0c9", setting: "on a seamless light grey studio backdrop, large softbox light, soft shadow under the watch" },
  marble: { from: "#ffffff", to: "#c9ccd1", setting: "resting on a polished white marble slab with fine grey veins, bright window light from the left" },
  oak: { from: "#ead3b1", to: "#8b6237", setting: "resting on a worn oak desk beside a closed leather notebook, warm late afternoon light" },
  yacht: { from: "#e3f0f6", to: "#6796b2", setting: "resting on the teak deck of a yacht, blurred blue sea behind, clear midday sun" },
  night: { from: "#5a6478", to: "#10141d", setting: "resting on dark wet slate, blurred city lights at night behind, cool rim light, small water drops" },
} as const;
export type SceneId = keyof typeof scenes;
export const sceneIds = Object.keys(scenes) as SceneId[];

/** Width and height of the shot, of the copies for the AI (it takes less than 512) and of its answer. */
export const SHOT = { width: 1120, height: 1400 };
export const COPY = { width: 400, height: 500 };
export const ANSWER = { width: 896, height: 1120 };

const MAX_COPY = 400_000;
export const photoRequest = z.object({
  scene: z.enum(sceneIds),
  watch: z.string().max(60),
  /** Chosen parts, written like the link to a design. */
  build: z.string().max(1000),
  /** The whole watch and its middle, closer. */
  pictures: z
    .array(z.instanceof(Blob).refine((b) => b.type === "image/jpeg" && b.size > 0 && b.size <= MAX_COPY, "Wrong picture"))
    .length(2),
});

/** The visitor picks only the scene and the parts, so nobody can use the key for other pictures. */
export function photoPrompt(product: Product, build: Build, scene: SceneId): string {
  const parts = activeParts(product, build)
    .filter((part) => part.id !== "movement")
    .map((part) => `${part.label.toLowerCase()}: ${selectedOption(part, build).label.toLowerCase()}`);
  return [
    `Photorealistic product photograph of the wristwatch from image 1, ${scenes[scene].setting}.`,
    "Image 2 shows the same dial closer. The watch keeps exactly the same design, angle, proportions, colours, markers, hands, time and lettering as in the images.",
    `Parts: ${parts.join(", ")}.`,
    "Real metal reflections, fine surface texture, sapphire crystal glass, 100 mm macro lens, shallow depth of field, natural colours. One watch, no other text or logos, no people.",
  ].join(" ");
}

/** Lets each visitor ask `max` times in `time` ms. It lives in memory, so it only slows people down; the provider's daily limit is the real stop. */
export function limiter(max: number, time: number) {
  const seen = new Map<string, number[]>();
  return (who: string, now = Date.now()): boolean => {
    for (const [key, times] of seen) if (times.at(-1)! <= now - time) seen.delete(key);
    const recent = (seen.get(who) ?? []).filter((at) => at > now - time);
    if (recent.length >= max) return false;
    seen.set(who, [...recent, now]);
    return true;
  };
}

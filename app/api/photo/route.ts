import { findProduct } from "@/brands";
import { parseBuild } from "@/lib/build";
import { limiter, photoPrompt, photoRequest } from "@/lib/photo";
import { drawPhoto, hasPhotoAi, PhotoLimit } from "@/lib/photo-ai";

export const maxDuration = 60;

const allow = limiter(6, 60 * 60 * 1000);
const MAX_BODY = 1_000_000;
const no = (status: number, error: "off" | "wrong" | "limit" | "failed") => Response.json({ error }, { status });

/** Turns a shot of the 3D watch into a realistic picture. */
export async function POST(request: Request): Promise<Response> {
  if (!hasPhotoAi()) return no(503, "off");
  // Only our own page may ask, so other sites cannot spend the free pictures.
  if (request.headers.get("sec-fetch-site") !== "same-origin") return no(403, "wrong");
  if (!(Number(request.headers.get("content-length")) <= MAX_BODY)) return no(413, "wrong");

  const form = await request.formData().catch(() => null);
  const asked = photoRequest.safeParse({
    scene: form?.get("scene"),
    watch: form?.get("watch"),
    build: form?.get("build"),
    pictures: form?.getAll("picture"),
  });
  const product = asked.success && findProduct(asked.data.watch);
  if (!asked.success || !product) return no(400, "wrong");
  if (!allow(request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown")) return no(429, "limit");

  const { scene, build, pictures } = asked.data;
  try {
    const { bytes, type } = await drawPhoto(photoPrompt(product, parseBuild(product, build), scene), pictures);
    return new Response(bytes, { headers: { "Content-Type": type, "Cache-Control": "no-store" } });
  } catch (error) {
    // The details stay in the log of the server.
    console.error("AI photo:", error instanceof Error ? error.message : error);
    return error instanceof PhotoLimit ? no(429, "limit") : no(502, "failed");
  }
}

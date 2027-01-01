import { z } from "zod";
import { ANSWER } from "./photo";

/** Its weights are open and the free plan of Cloudflare covers about 80 pictures a day. */
const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";

const keys = () => ({ account: process.env.CLOUDFLARE_ACCOUNT_ID?.trim(), token: process.env.CLOUDFLARE_API_TOKEN?.trim() });
export const hasPhotoAi = (): boolean => Boolean(keys().account && keys().token);

export class PhotoLimit extends Error {}

const answer = z.object({ result: z.object({ image: z.string().min(1) }) });

/** Runs only on the server: the key must never reach the browser. */
export async function drawPhoto(prompt: string, pictures: Blob[]): Promise<{ bytes: Uint8Array<ArrayBuffer>; type: string }> {
  const { account, token } = keys();
  const form = new FormData();
  form.set("prompt", prompt);
  form.set("width", String(ANSWER.width));
  form.set("height", String(ANSWER.height));
  pictures.forEach((picture, i) => form.set(`input_image_${i}`, picture, `watch-${i}.jpg`));
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account!)}/ai/run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    signal: AbortSignal.timeout(50_000),
  });
  if (!response.ok) {
    const text = (await response.text()).slice(0, 500);
    // 4006: the free pictures of this day are used up.
    if (response.status === 429 || text.includes("4006")) throw new PhotoLimit(text);
    throw new Error(`Cloudflare ${response.status}: ${text}`);
  }
  const bytes = response.headers.get("content-type")?.startsWith("image/")
    ? new Uint8Array(await response.arrayBuffer())
    : Uint8Array.from(Buffer.from(answer.parse(await response.json()).result.image, "base64"));
  const type = { "255,216": "image/jpeg", "137,80": "image/png", "82,73": "image/webp" }[bytes.slice(0, 2).join()];
  if (!type) throw new Error("Cloudflare sent something that is not a picture");
  return { bytes, type };
}

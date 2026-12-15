import { getChatGPTUser } from "../chatgpt-auth";
import { env } from "cloudflare:workers";
export const result = (payload: unknown, status = 200) =>
  Response.json(payload, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function person() {
  const user = await getChatGPTUser();
  return user
    ? {
        uid: user.userId,
        admin:
          !!env.MODERATOR_EMAIL &&
          user.email.toLowerCase() === env.MODERATOR_EMAIL.toLowerCase(),
      }
    : null;
}
export async function parse(r: Request, max = 480000) {
  if (
    r.headers.get("sec-fetch-site") === "cross-site" ||
    !r.headers.get("content-type")?.startsWith("application/json") ||
    r.headers.get("x-vehiclesec") !== "1"
  )
    return null;
  const raw = await r.text();
  if (raw.length > max) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

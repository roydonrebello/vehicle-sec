import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { empty, mutation } from "@/src/model";
import { result, person, parse } from "../shared";
export const dynamic = "force-dynamic";
export async function GET() {
  const u = await person();
  if (!u) return result({ error: "Sign in" }, 401);
  const row = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.uid, u.uid))
    .get();
  return result({
    data: row ? JSON.parse(row.payload) : empty,
    version: row?.version ?? 0,
  });
}
export async function PUT(r: Request) {
  const u = await person();
  if (!u) return result({}, 401);
  const v = mutation.safeParse(await parse(r));
  if (!v.success) return result({}, 400);
  const { data, version } = v.data;
  const response = await getDb()
    .insert(profiles)
    .values({ uid: u.uid, payload: JSON.stringify(data), version: version + 1 })
    .onConflictDoUpdate({
      target: profiles.uid,
      set: { payload: JSON.stringify(data), version: version + 1 },
      setWhere: eq(profiles.version, version),
    })
    .returning({ version: profiles.version });
  return response.length
    ? result(response[0])
    : result({ error: "Outdated version" }, 409);
}

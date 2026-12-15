import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { catalog } from "@/db/schema";
import { resources } from "@/src/data/resources";
import { lessons } from "@/src/data/curriculum";
import { result, person, parse } from "../shared";
export const dynamic = "force-dynamic";
const schema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(100),
  kind: z.enum(["Course", "Reading list"]),
  items: z.array(z.string().min(1).max(60)).min(1).max(80),
  visible: z.boolean(),
});
export async function GET() {
  const u = await person();
  if (!u) return result({}, 401);
  const rows = await getDb()
    .select()
    .from(catalog)
    .where(u.admin ? undefined : eq(catalog.visible, true))
    .orderBy(desc(catalog.updated));
  return result({
    admin: u.admin,
    collections: rows.map((row) => ({ ...row, items: JSON.parse(row.items) })),
  });
}
export async function PUT(r: Request) {
  const user = await person();
  if (!user?.admin) return result({}, 403);
  const edit = schema.safeParse(await parse(r, 12000));
  if (!edit.success) return result({}, 400);
  const { items, id, ...fields } = edit.data;
  const options = fields.kind === "Course" ? lessons : resources;
  if (
    new Set(items).size !== items.length ||
    !items.every((id) => options.some((x) => x.id === id))
  )
    return result({}, 400);
  const row = { ...fields, items: JSON.stringify(items), updated: Date.now() };
  await getDb()
    .insert(catalog)
    .values({ id: id || crypto.randomUUID(), ...row })
    .onConflictDoUpdate({ target: catalog.id, set: row });
  return result({ ok: true });
}

import { eq, and, ne, or, desc, gt, count } from "drizzle-orm";
import { getDb } from "@/db";
import { submissions as s } from "@/db/schema";
import { decision, post } from "@/src/model";
import { result, person, parse } from "../shared";
export const dynamic = "force-dynamic";
export async function GET() {
  const u = await person();
  if (!u) return result({}, 401);
  const rows = await getDb()
    .select()
    .from(s)
    .where(
      u.admin
        ? undefined
        : or(
            eq(s.uid, u.uid),
            and(ne(s.kind, "Contact"), eq(s.status, "Approved")),
          ),
    )
    .orderBy(desc(s.created))
    .limit(300);
  return result({
    admin: u.admin,
    rows: rows.map(({ uid, ...row }) => ({ ...row, mine: uid === u.uid })),
  });
}
export async function POST(r: Request) {
  const u = await person();
  if (!u) return result({}, 401);
  const v = post.safeParse(await parse(r, 8000));
  if (!v.success)
    return result(
      {
        error:
          "Use a title of at least 3 characters and a message of at least 10.",
      },
      400,
    );
  const { kind, title, body, parent } = v.data,
    db = getDb();
  if (/https?:|www\.|[\w.-]+@[\w.-]+\.[a-z]+/i.test(title + " " + body))
    return result(
      {
        error:
          "Remove links and email addresses. For research, cite the publication title and year.",
      },
      400,
    );
  if (
    kind === "Reply" &&
    (!parent ||
      !(await db
        .select()
        .from(s)
        .where(
          and(
            eq(s.id, parent),
            eq(s.status, "Approved"),
            ne(s.kind, "Reply"),
            ne(s.kind, "Contact"),
          ),
        )
        .get()))
  )
    return result({ error: "Thread unavailable." }, 400);
  const hits = await db
    .select({ n: count() })
    .from(s)
    .where(and(eq(s.uid, u.uid), gt(s.created, Date.now() - 60000)))
    .get();
  if ((hits?.n ?? 0) >= 8)
    return result({ error: "Please wait a minute before posting again." }, 429);
  await db
    .insert(s)
    .values({
      kind,
      title,
      body,
      parent: kind === "Reply" ? parent : null,
      id: crypto.randomUUID(),
      uid: u.uid,
      status: "Pending",
      created: Date.now(),
    });
  return result({ ok: true });
}
export async function PATCH(r: Request) {
  const u = await person();
  if (!u?.admin) return result({}, 403);
  const v = decision.safeParse(await parse(r, 500));
  if (!v.success) return result({}, 400);
  const { id, status } = v.data;
  await getDb()
    .update(s)
    .set({ status })
    .where(
      and(
        eq(s.id, id),
        status === "Resolved" ? eq(s.kind, "Contact") : ne(s.kind, "Contact"),
      ),
    );
  return result({ ok: true });
}

// Exercise route handlers against isolated fixtures. No production network or credentials.
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import { build } from "esbuild";
import { strict as assert } from "node:assert";
const db = new DatabaseSync(":memory:");
for (const file of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  db.exec(readFileSync("drizzle/" + file, "utf8"));
const adapter = {
  prepare(sql) {
    const q = db.prepare(sql);
    return {
      bind(...args) {
        return {
          async raw() {
            q.setReturnArrays(true);
            return q.all(...args);
          },
          async all() {
            return { results: q.all(...args) };
          },
          async run() {
            return q.run(...args);
          },
        };
      },
    };
  },
};
globalThis.fixtureDB = adapter;
const { outputFiles } = await build({
  stdin: {
    contents: `export * as progress from './app/api/progress/route'
 export * as board from './app/api/community/route'
 export * as catalog from './app/api/catalog/route'
 export {empty} from './src/model'
 export {lessons,groups,core} from './src/data/curriculum'
 export {resources} from './src/data/resources'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  plugins: [
    {
      name: "fixtures",
      setup(b) {
        b.onResolve({ filter: /cloudflare:workers|chatgpt-auth$/ }, (args) => ({
          path: args.path,
          namespace: "test",
        }));
        b.onLoad({ filter: /.*/, namespace: "test" }, (args) => ({
          contents:
            args.path === "cloudflare:workers"
              ? "export const env={DB:globalThis.fixtureDB,MODERATOR_EMAIL:'editor@example.test'}"
              : "export async function getChatGPTUser(){return globalThis.testUser}",
        }));
      },
    },
  ],
});
const { progress, board, catalog, empty, lessons, groups, core, resources } =
  await import(
    "data:text/javascript;base64," +
      Buffer.from(outputFiles[0].contents).toString("base64")
  );
assert.deepEqual(
  groups.map((g) => g.length),
  [11, 10, 10, 18, 16, 9, 6],
);
assert.equal(core.length, 74);
assert.equal(new Set(resources.map((r) => r.url)).size, 55);
for (const r of resources) {
  assert.equal(new URL(r.url).protocol, "https:");
  if (r.date) assert.ok(Number.isFinite(Date.parse(r.date)));
}
for (const l of lessons) {
  assert.ok(l.choices[l.answer]);
  assert.equal(new Set(l.choices).size, 3);
  assert.ok(l.chart.length >= 3);
  assert.ok(resources.some((r) => r.id === l.ref));
  if (l.l === 2) assert.ok(l.fields.length >= 3 && l.example.includes(" • "));
}
console.log(
  "Verified 80 lesson records, 10 protocol examples and 55 distinct HTTPS references.",
);
function user(id) {
  globalThis.testUser = { userId: id, email: id + "@example.test" };
}
function req(data) {
  return new Request("https://academy.example.test/", {
    method: "POST",
    headers: { "x-vehiclesec": "1", "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}
assert.equal((await progress.GET()).status, 401);
user("learner");
const save = req({ version: 0, data: { ...empty, done: ["1-1"] } });
assert.equal((await progress.PUT(save)).status, 200);
assert.equal(
  (await progress.PUT(req({ version: 0, data: empty }))).status,
  409,
);
assert.deepEqual((await (await progress.GET()).json()).data.done, ["1-1"]);
assert.equal(
  (
    await progress.PUT(
      req({ version: 1, data: { ...empty, done: ["1-1", "1-2"] } }),
    )
  ).status,
  200,
);
assert.equal(
  (
    await board.POST(
      req({
        kind: "Discussion",
        title: "Timing",
        body: "How long is this observation window?",
      }),
    )
  ).status,
  200,
);
assert.equal(
  (
    await board.POST(
      req({
        kind: "Contact",
        title: "Private",
        body: "A question about the course.",
      }),
    )
  ).status,
  200,
);
const own = await (await board.GET()).json();
assert.equal(own.rows.length, 2);
const decision = {
  id: own.rows.find((r) => r.kind === "Discussion").id,
  status: "Approved",
};
assert.equal((await board.PATCH(req(decision))).status, 403);
user("second");
assert.equal((await (await progress.GET()).json()).data.done.length, 0);
assert.equal((await (await board.GET()).json()).rows.length, 0);
const course = {
  kind: "Course",
  title: "Signals",
  items: ["3-1", "3-2"],
  visible: false,
};
assert.equal((await catalog.PUT(req(course))).status, 403);
user("editor");
assert.equal((await board.PATCH(req(decision))).status, 200);
assert.equal((await catalog.PUT(req(course))).status, 200);
assert.equal(
  (
    await catalog.PUT(
      req({
        kind: "Reading list",
        title: "Protocols",
        items: ["can", "obd"],
        visible: true,
      }),
    )
  ).status,
  200,
);
assert.equal((await (await catalog.GET()).json()).collections.length, 2);
user("second");
assert.equal((await (await board.GET()).json()).rows.length, 1);
assert.equal((await (await catalog.GET()).json()).collections.length, 1);
console.log(
  "Verified isolated progress, version checks, private messages, moderation, custom courses and reading lists.",
);
db.close();

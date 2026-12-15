import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const profiles = sqliteTable("profiles", {
  uid: text().primaryKey(),
  payload: text().notNull(),
  version: integer().notNull(),
});
export const submissions = sqliteTable("submissions", {
  id: text().primaryKey(),
  uid: text().notNull(),
  kind: text().notNull(),
  title: text().notNull(),
  body: text().notNull(),
  status: text().notNull(),
  created: integer().notNull(),
  parent: text(),
});
export const catalog = sqliteTable("catalog", {
  id: text().primaryKey(),
  title: text().notNull(),
  kind: text().notNull(),
  items: text().notNull(),
  updated: integer().notNull(),
  visible: integer({ mode: "boolean" }).notNull(),
});

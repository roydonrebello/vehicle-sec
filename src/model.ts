import { z } from "zod";
const ids = z.array(z.string().max(70)).max(600);
const record = z.record(z.string().max(70), z.string().max(6000));
export const profile = z.object({
  done: ids,
  started: ids,
  labs: ids,
  saved: ids,
  projects: record,
  notes: record,
  attempts: z
    .array(
      z.object({ id: z.string().max(40), pass: z.boolean(), at: z.number() }),
    )
    .max(500),
  history: z
    .array(z.object({ title: z.string().max(180), at: z.number() }))
    .max(80),
});
export type Profile = z.infer<typeof profile>;
export const empty: Profile = {
  done: [],
  started: [],
  labs: [],
  saved: [],
  projects: {},
  notes: {},
  attempts: [],
  history: [],
};
export const mutation = z.object({
  version: z.number().int().nonnegative(),
  data: profile,
});
export type Post = {
  id: string;
  kind: string;
  title: string;
  body: string;
  status: string;
  created: number;
  parent: string | null;
  mine: boolean;
};
export const post = z.object({
  kind: z.enum(["Discussion", "Project", "Research", "Contact", "Reply"]),
  title: z.string().trim().min(3).max(110),
  body: z.string().trim().min(10).max(3500),
  parent: z.string().uuid().optional(),
});
export const decision = z.object({
  id: z.string().uuid(),
  status: z.enum(["Approved", "Declined", "Resolved"]),
});

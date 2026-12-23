import { z } from "zod";

const picture = z
  .string()
  .max(64000)
  .regex(/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/);
const tint = z.string().regex(/^#[a-f0-9]{6}$/i);
const decoration = z.object({
  color: tint.optional(),
  icon: picture.optional(),
  tabImage: picture.optional(),
  background: tint.optional(),
  wallpaper: picture.optional(),
});
export type Decoration = z.infer<typeof decoration>;
const link = z.object({
  id: z.string().min(1),
  hostId: z.string().optional(),
  workspaceId: z.string(),
  kind: z.enum(["agent", "terminal", "file", "view", "video"]),
  ref: z.string(),
  title: z.string().optional(),
  /** Deck-only name, used until it can be stored on the session itself. */
  label: z.string().max(200).optional(),
  appearance: decoration.optional(),
});
export type Link = z.infer<typeof link>;
const leaf = z.object({
  type: z.literal("group"),
  id: z.string(),
  tabs: z.array(link),
  activeTabId: z.string().nullable(),
});
export type Pane = z.infer<typeof leaf>;
export type Region =
  | Pane
  | { type: "split"; dir: "row" | "col"; sizes: number[]; children: Region[] };
const region: z.ZodType<Region> = z.lazy(() =>
  z.union([
    leaf,
    z
      .object({
        type: z.literal("split"),
        dir: z.enum(["row", "col"]),
        sizes: z.array(z.number().positive()),
        children: z.array(region).min(2),
      })
      .refine((s) => s.children.length === s.sizes.length),
  ]),
);
export const board = z.object({
  id: z.string(),
  name: z.string().trim().min(1),
  appearance: decoration.optional(),
  focusedGroupId: z.string(),
  maximizedGroupId: z.string().nullable(),
  root: region,
});
export type Board = z.infer<typeof board>;
export function panes(node: Region): Pane[] {
  return node.type === "group" ? [node] : node.children.flatMap(panes);
}
export const library = z
  .array(board)
  .min(1)
  .refine((list) => {
    const keys = list.map((b) => b.id);
    return (
      new Set(keys).size === keys.length &&
      list.every((b) => {
        const ids = panes(b.root).flatMap((p) => [
          p.id,
          ...p.tabs.map((t) => t.id),
        ]);
        return ids.length === new Set(ids).size;
      })
    );
  });
export function importBoards(value: unknown) {
  const old = z.object({ version: z.literal(1), decks: library });
  const wrapped = z
    .object({ values: z.object({ state: old }) })
    .safeParse(value);
  return (wrapped.success ? wrapped.data.values.state : old.parse(value)).decks;
}
export function blank(): Pane {
  return {
    type: "group",
    tabs: [],
    activeTabId: null,
    id: newId(),
  };
}
export function create(name: string): Board {
  const root = blank();
  return {
    root,
    name,
    id: newId(),
    focusedGroupId: root.id,
    maximizedGroupId: null,
  };
}
export function change(
  node: Region,
  id: string,
  update: (pane: Pane) => Region,
): Region {
  if (node.type === "group") return node.id === id ? update(node) : node;
  return {
    ...node,
    children: node.children.map((child) => change(child, id, update)),
  };
}
export function reorder<T>(items: T[], from: number, to: number) {
  if (from === to || !items[from] || !items[to]) return items;
  const result = items.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}
export function removePane(node: Region, id: string): Region | undefined {
  if (node.type === "group") return node.id === id ? undefined : node;
  const children: Region[] = [];
  const sizes: number[] = [];
  node.children.forEach((child, i) => {
    const part = removePane(child, id);
    if (part) {
      children.push(part);
      sizes.push(node.sizes[i]);
    }
  });
  return children.length === 1 ? children[0] : { ...node, children, sizes };
}
/** Removes chat tabs of the given agents on one host, as archiving does in Paseo. */
export function dropAgents(node: Region, hostId: string, host: string, refs: string[]): Region {
  if (node.type === "split")
    return { ...node, children: node.children.map((c) => dropAgents(c, hostId, host, refs)) };
  const gone = node.tabs.filter(
    (t) => t.kind === "agent" && (t.hostId || host) === hostId && refs.includes(t.ref),
  );
  return gone.reduce((pane, t) => without(pane, t.id), node);
}
/** Drops cleared fields: the settings store rejects undefined values. */
export function storable(boards: Board[]): Board[] {
  return JSON.parse(JSON.stringify(boards));
}
/** Removes the deck-only names of the given tabs. */
export function dropLabels(node: Region, ids: readonly string[]): Region {
  if (node.type === "split")
    return { ...node, children: node.children.map((c) => dropLabels(c, ids)) };
  return {
    ...node,
    tabs: node.tabs.map((t) => (ids.includes(t.id) ? { ...t, label: undefined } : t)),
  };
}
export function without(pane: Pane, id: string): Pane {
  const tabs = pane.tabs.filter((tab) => tab.id !== id);
  const activeTabId =
    pane.activeTabId === id ? (tabs[0]?.id ?? null) : pane.activeTabId;
  return { ...pane, tabs, activeTabId };
}
export function place(
  b: Board,
  tab: Link,
  target: string,
  index?: number,
  dir?: "row" | "col",
  before = false,
): Board {
  const all = panes(b.root);
  if (!all.some((p) => p.id === target)) return b;
  const source = all.find((p) => p.tabs.some((t) => t.id === tab.id));
  const base = source
    ? change(b.root, source.id, (p) => without(p, tab.id))
    : b.root;
  const destination = dir ? blank() : undefined;
  const root = change(base, target, (p) => {
    if (destination && dir)
      return {
        type: "split",
        dir,
        sizes: [1, 1],
        children: before
          ? [{ ...destination, tabs: [tab], activeTabId: tab.id }, p]
          : [p, { ...destination, tabs: [tab], activeTabId: tab.id }],
      };
    const tabs = p.tabs.slice();
    tabs.splice(index ?? tabs.length, 0, tab);
    return { ...p, tabs, activeTabId: tab.id };
  });
  return {
    ...b,
    root,
    focusedGroupId: destination?.id ?? target,
    maximizedGroupId: null,
  };
}

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}

import { useEffect } from "react";
import {
  getPaseoClient,
  useAgents,
  useSettings,
  useWorkspaces,
} from "@getpaseo/plugin/client";
import { dropLabels, panes, storable, type Link } from "../shared/layout";
import { nextName } from "../shared/names";
import { collection } from "../shared/preferences";

type AgentName = {
  key: string;
  hostId: string;
  id: string;
  workspaceId: string;
  title: string | null;
  child: boolean;
};

const agentKey = (hostId: string, id: string) => hostId + "/" + id;

/**
 * Names of chats as Paseo shows them. The sidebar has one row per workspace, so the workspace's
 * first chat carries the row's name; other chats in it keep their own tab name.
 */
export function useNames(links: readonly Link[], host: string) {
  const wanted = new Set(
    links
      .filter((x) => x.kind === "agent")
      .map((x) => (x.hostId || host) + "/" + x.workspaceId),
  );
  const agents = useAgents({
    where: (a) => !a.background && wanted.has(a.hostId + "/" + a.workspaceId),
    orderBy: ["createdAt", "asc"],
    groupBy: (a) =>
      JSON.stringify({
        key: agentKey(a.hostId, a.id),
        hostId: a.hostId,
        id: a.id,
        workspaceId: a.workspaceId,
        title: a.title,
        child: !!a.parentAgentId || !!a.labels["paseo.parent-agent-id"],
      } satisfies AgentName),
  }).map((g) => JSON.parse(g.key) as AgentName);
  const spaces = new Map(
    useWorkspaces({
      where: (w) => wanted.has(w.hostId + "/" + w.id),
      groupBy: (w) => JSON.stringify([w.hostId + "/" + w.id, w.title, w.name]),
    }).map((g) => {
      const [key, title, name] = JSON.parse(g.key) as [string, string | null, string];
      return [key, { title, name }] as const;
    }),
  );
  return (link: Link) => {
    const hostId = link.hostId || host;
    const place = hostId + "/" + link.workspaceId;
    const own = agents.filter((a) => a.hostId === hostId && a.workspaceId === link.workspaceId);
    const agent = own.find((a) => a.id === link.ref);
    const first = own.find((a) => !a.child);
    return { agent, space: spaces.get(place), leads: !!agent && first === agent };
  };
}

/** The name a deck tab shows. */
export function useSessionName(link: Link | undefined, host: string) {
  const { agent, space, leads } = useNames(link ? [link] : [], host)(
    link ?? { id: "", kind: "view", ref: "", workspaceId: "" },
  );
  if (!link) return "";
  if (link.kind !== "agent") return link.title || link.ref;
  return (
    link.label ||
    (leads ? space?.title || space?.name : agent?.title) ||
    link.title ||
    space?.title ||
    link.ref
  );
}

/** Asks the plugin on the agent's host; the SDK has no call for it. */
async function renameTab(agentId: string, name: string) {
  const answers: Promise<boolean>[] = [];
  window.dispatchEvent(
    new CustomEvent("session-deck:rename", {
      detail: { agentId, name, answer: (done: Promise<boolean>) => answers.push(done) },
    }),
  );
  const results = await Promise.allSettled(answers);
  if (results.some((r) => r.status === "fulfilled" && r.value)) return true;
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  return false;
}

/** Renames the chat's tab and, when it leads its workspace, the sidebar row too. */
export async function renameSession(link: Link, host: string, name: string, leads: boolean) {
  if (leads)
    await getPaseoClient(link.hostId || host).workspaces.ref(link.workspaceId).setTitle(name);
  return renameTab(link.ref, name);
}

// Shared by every mounted copy, so a change is sent once.
const synced = new Map<string, string>();
const sent = new Map<string, string>();
let cleaned = "";

/** Keeps the sidebar row and the tab of each deck chat on one name, whichever was renamed. */
export function NameSync({ host }: { host: string }) {
  const store = useSettings(collection);
  const boards = store.status === "ready" ? store.values.boards : null;
  const links = (boards ?? [])
    .flatMap((b) => panes(b.root))
    .flatMap((p) => p.tabs)
    .filter((x) => x.kind === "agent");
  const names = useNames(links, host);
  useEffect(() => {
    // Names kept only in the deck by older versions: the sidebar row replaces them, and a chat
    // without its own row gets the name on its tab.
    const settled = links.filter((link) => {
      const { agent, space, leads } = names(link);
      if (!link.label || !agent) return false;
      if (leads ? space : agent.title === link.label) return true;
      const attempt = "label:" + link.label;
      if (!leads && sent.get(agent.key) !== attempt) {
        sent.set(agent.key, attempt);
        renameTab(agent.id, link.label).catch((reason) =>
          console.warn("[session-deck] rename failed", reason),
        );
      }
      return false;
    });
    if (
      settled.length &&
      store.status === "ready" &&
      store.values.boards &&
      !store.saving &&
      cleaned !== store.revision
    ) {
      cleaned = store.revision;
      const ids = settled.map((x) => x.id);
      void store.save(
        {
          boards: storable(
            store.values.boards.map((b) => ({ ...b, root: dropLabels(b.root, ids) })),
          ),
        },
        store.revision,
      );
    }
    for (const link of links) {
      if (link.label) continue;
      const { agent, space, leads } = names(link);
      const row = space?.title || space?.name;
      if (!agent || !leads || !row) continue;
      const change = nextName(row, agent.title, synced.get(agent.key));
      if (!change) {
        synced.set(agent.key, row);
        sent.delete(agent.key);
        continue;
      }
      const attempt = change.target + ":" + change.name;
      if (sent.get(agent.key) === attempt) continue;
      sent.set(agent.key, attempt);
      const work =
        change.target === "tab"
          ? renameTab(agent.id, change.name)
          : getPaseoClient(agent.hostId).workspaces.ref(agent.workspaceId).setTitle(change.name);
      work.catch((reason) => console.warn("[session-deck] rename failed", reason));
    }
  });
  return null;
}

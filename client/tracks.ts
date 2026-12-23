/// <reference lib="dom" />
import { useEffect, useState } from "react";
import { getPaseoClient, useHosts } from "@getpaseo/plugin/client";

export interface Work {
  id: string;
  kind: string;
  description: string | null;
  command?: string;
  startedAt: string;
  canStop?: boolean;
  stopToken?: string;
}
export interface Subagent {
  id: string;
  parentSubagentId?: string | null;
  title?: string | null;
  description?: string | null;
  subtitle?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
}
export interface Task {
  text: string;
  completed: boolean;
  id?: string;
  status?: string;
  activeForm?: string;
}

export function useOnline(hostId: string) {
  return useHosts().some((h) => h.serverId === hostId && h.status === "online");
}

/** What the agent left running. Heartbeats are not work in progress, as in the agent's tab. */
export function useBackgroundWork(hostId: string, agentId: string) {
  const online = useOnline(hostId);
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<Work[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!online) return;
    setFailed(false);
    return getPaseoClient(hostId)
      .agents.ref(agentId)
      .backgroundWork.subscribe(
        (list) => {
          setItems(list.filter((item) => item.kind !== "heartbeat"));
          setFailed(false);
        },
        { onError: () => setFailed(true) },
      );
  }, [hostId, agentId, online, attempt]);
  return { items, failed, online, retry: () => setAttempt((n) => n + 1) };
}

function askSubagents(agentId: string) {
  const answers: Promise<Subagent[] | null>[] = [];
  window.dispatchEvent(
    new CustomEvent("session-deck:subagents", {
      detail: { agentId, answer: (list: Promise<Subagent[] | null>) => answers.push(list) },
    }),
  );
  return Promise.all(answers.map((answer) => answer.catch(() => null))).then((lists) =>
    // Two copies of the host helper give the same list.
    lists.find((list) => list?.length) ?? [],
  );
}

/**
 * The provider's own subagents. The SDK only streams their changes, so the existing list comes
 * from the session-deck-subagents plugin on the agent's host when it is installed.
 */
export function useSubagents(hostId: string, agentId: string) {
  const online = useOnline(hostId);
  const [byId, setById] = useState<ReadonlyMap<string, Subagent>>(new Map());
  useEffect(() => {
    if (!online) return;
    let live = true;
    const merge = (list: Subagent[]) =>
      live &&
      list.length > 0 &&
      setById((current) => {
        const next = new Map(current);
        for (const item of list) {
          const known = next.get(item.id);
          if (!known || known.updatedAt <= item.updatedAt) next.set(item.id, item);
        }
        return next;
      });
    const load = () => void askSubagents(agentId).then(merge);
    const feed = getPaseoClient(hostId).observeEvents(["agent.provider_subagents.update"]);
    feed.ready.catch(() => {});
    const stop = feed.subscribe({
      // Also after each reconnect, which may have missed changes.
      snapshot: load,
      update(message) {
        if (message.type !== "agent.provider_subagents.update") return;
        const change = message.payload;
        if (change.kind === "upsert" && change.subagent.parentAgentId === agentId)
          merge([change.subagent]);
        else if (change.kind === "remove" && change.parentAgentId === agentId)
          setById((current) => {
            const next = new Map(current);
            next.delete(change.subagentId);
            return next;
          });
      },
      error() {},
    });
    load();
    window.addEventListener("session-deck:subagents-ready", load);
    return () => {
      live = false;
      window.removeEventListener("session-deck:subagents-ready", load);
      stop();
      void feed.release().catch(() => {});
    };
  }, [hostId, agentId, online]);
  return [...byId.values()]
    .filter((item) => !item.parentSubagentId && !item.archivedAt)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** The agent's latest to-do list, from the recent conversation as in the agent's tab. */
export function useTasks(hostId: string, agentId: string) {
  const online = useOnline(hostId);
  const [tasks, setTasks] = useState<readonly Task[]>([]);
  useEffect(() => {
    if (!online) return;
    let live = true;
    let changed = false;
    const timeline = getPaseoClient(hostId).agents.ref(agentId).timeline;
    const load = () => {
      changed = false;
      timeline.refetch({ direction: "tail", limit: 100 }).then(
        ({ entries }) => {
          const last = entries.map((entry) => entry.item).reverse().find((item) => item.type === "todo");
          if (live && !changed) setTasks(last?.type === "todo" ? last.items : []);
        },
        () => {},
      );
    };
    const stop = timeline.subscribe(({ event }) => {
      if (event.type === "subscription_restored" || event.type === "replacement" || event.type === "rewind")
        load();
      else if (event.type === "timeline" && event.item.type === "todo") {
        changed = true;
        setTasks(event.item.items);
      }
    });
    load();
    return () => {
      live = false;
      stop();
    };
  }, [hostId, agentId, online]);
  return tasks;
}

/**
 * Where the chat's composer sits inside `host`'s parent. `AgentChat` has no slot above its composer,
 * so the pills float over the gap style.ts opens there. `null` when no composer is found.
 */
export function useComposerDock(host: HTMLElement | null) {
  const [dock, setDock] = useState<{ top: number; left: number; right: number } | null>(null);
  useEffect(() => {
    const body = host?.parentElement;
    if (!body) return;
    let lane: HTMLElement | null = null;
    const measure = () => {
      if (!lane) return setDock(null);
      const outer = body.getBoundingClientRect();
      const inner = (lane.firstElementChild ?? lane).getBoundingClientRect();
      if (!outer.height || !inner.width) return;
      const next = {
        top: lane.getBoundingClientRect().top - outer.top,
        left: inner.left - outer.left,
        right: outer.right - inner.right,
      };
      setDock((now) =>
        now && now.top === next.top && now.left === next.left && now.right === next.right ? now : next,
      );
    };
    const sizes = new ResizeObserver(measure);
    const find = () => {
      if (lane?.isConnected) return;
      const next =
        Array.from(body.querySelectorAll<HTMLElement>('[data-chat-rail-lane="true"]')).find((element) =>
          element.querySelector("textarea"),
        ) ?? null;
      if (next === lane) return;
      lane = next;
      sizes.disconnect();
      sizes.observe(body);
      if (lane) {
        sizes.observe(lane);
        if (lane.firstElementChild) sizes.observe(lane.firstElementChild);
      }
      measure();
    };
    const nodes = new MutationObserver(find);
    nodes.observe(body, { childList: true, subtree: true });
    find();
    return () => {
      nodes.disconnect();
      sizes.disconnect();
    };
  }, [host]);
  return dock;
}

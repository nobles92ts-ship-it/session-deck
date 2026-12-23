import type { PluginClientContext } from "@getpaseo/plugin/client";
import { listSubagents } from "../shared/list";
import { renameAgent } from "../shared/rename";

/** Answers Session Deck's window events; adds no UI of its own. */
export default function activate(client: PluginClientContext) {
  if (typeof window === "undefined" || !window.addEventListener) return () => {};
  const list = (event: Event) => {
    const { agentId, answer } = (event as CustomEvent).detail;
    answer(client.rpc(listSubagents, { agentId }).then((result) => result.subagents));
  };
  const open = (event: Event) => {
    const { workspaceId, agentId, subagentId, opened } = (event as CustomEvent).detail;
    try {
      client.workspaceLayout(workspaceId).open({
        panelId: "paseo/subagent",
        params: { parentAgentId: agentId, subagentId },
      });
      opened();
    } catch {
      // Another host's workspace: that host's copy of this plugin opens it.
    }
  };
  const rename = (event: Event) => {
    const { agentId, name, answer } = (event as CustomEvent).detail;
    answer(client.rpc(renameAgent, { agentId, name }).then((result) => result.renamed));
  };
  window.addEventListener("session-deck:rename", rename);
  window.addEventListener("session-deck:subagents", list);
  window.addEventListener("session-deck:open-subagent", open);
  window.dispatchEvent(new Event("session-deck:subagents-ready"));
  return () => {
    window.removeEventListener("session-deck:rename", rename);
    window.removeEventListener("session-deck:subagents", list);
    window.removeEventListener("session-deck:open-subagent", open);
  };
}

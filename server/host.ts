import type { PluginServerContext } from "@getpaseo/plugin/server";
import { readSubagents } from "./read";
import { rename } from "./rename";
import { listSubagents, subagent } from "../shared/list";
import { renameAgent } from "../shared/rename";

export default function activate(server: PluginServerContext) {
  server.handle(listSubagents, async ({ agentId }) => {
    const rows = await readSubagents(agentId);
    return { subagents: rows && rows.map((row) => subagent.parse(row)) };
  });
  server.handle(renameAgent, async ({ agentId, name }, { paseo }) => {
    const known = await paseo.agents
      .ref(agentId)
      .refresh()
      .catch(() => null);
    if (!known) return { renamed: false };
    await rename(agentId, name);
    return { renamed: true };
  });
  return () => {};
}

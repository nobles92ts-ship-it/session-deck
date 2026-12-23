import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const subagent = z.object({
  id: z.string(),
  parentSubagentId: z.string().nullish(),
  title: z.string().nullish(),
  description: z.string().nullish(),
  subtitle: z.string().nullish(),
  status: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archivedAt: z.string().nullish(),
});

/** `null`: this host does not know the agent. */
export const listSubagents = defineRpc({
  name: "list",
  input: z.object({ agentId: z.string() }),
  output: z.object({ subagents: z.array(subagent).nullable() }),
});

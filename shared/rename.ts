import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** `renamed: false`: this host does not know the agent. */
export const renameAgent = defineRpc({
  name: "rename",
  input: z.object({
    agentId: z.string().regex(/^[\w-]+$/),
    name: z.string().trim().min(1).max(200),
  }),
  output: z.object({ renamed: z.boolean() }),
});

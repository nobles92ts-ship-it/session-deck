import { execCommand } from "@getpaseo/plugin/server";

/** The plugin SDK cannot rename an agent yet, so use the CLI of the running Paseo. */
export async function rename(agentId: string, name: string) {
  const oneLine = name.replace(/\s+/g, " ");
  await execCommand(
    process.env.PASEO_CLI || "paseo",
    ["agent", "update", agentId, "--name=" + oneLine, "--json"],
    { timeout: 20000 },
  );
}

import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

interface Database {
  prepare(sql: string): { all(...values: string[]): unknown[] };
  close(): void;
}
interface Sqlite {
  DatabaseSync: new (path: string, options: { readOnly: boolean }) => Database;
}

/**
 * The plugin SDK cannot list a provider's subagents yet (getpaseo/paseo#10023), so read the
 * descriptors Paseo stores next to the agent's timeline. Read-only; replace once the SDK has it.
 */
export async function readSubagents(agentId: string): Promise<unknown[] | null> {
  const file = join(process.env.PASEO_HOME || join(homedir(), ".paseo"), "paseo.db");
  if (!existsSync(file)) return null;
  // @types/node@20 has no typings for it; the runtime does.
  const specifier: string = "node:sqlite";
  const { DatabaseSync } = (await import(specifier)) as unknown as Sqlite;
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db
      .prepare("SELECT subagent_id, descriptor, child_retired FROM timeline_scopes WHERE agent_id = ?")
      .all(agentId) as { subagent_id: string | null; descriptor: string | null; child_retired: number }[];
    if (!rows.length) return null;
    return rows
      .filter((row) => row.subagent_id !== null && row.descriptor && !row.child_retired)
      .map((row) => JSON.parse(row.descriptor!));
  } finally {
    db.close();
  }
}

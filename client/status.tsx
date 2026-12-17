import { useAgents, useWorkspaces } from "@getpaseo/plugin/client";
import type { Link } from "../shared/layout";
import { useLabel } from "./text";

function compact(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
}
/** Per-chat status chips: running work count and workspace diff (+added −removed). */
export function Status({ item, host }: { item: Link; host: string }) {
  const tr = useLabel();
  const hostId = item.hostId || host;
  const agents = useAgents({
    where: (a) => a.hostId === hostId && a.id === item.ref,
    groupBy: (a) => {
      const work =
        (a.status === "running" || a.status === "initializing" ? 1 : 0) +
        a.backgroundWork.count;
      return "run:" + work;
    },
  });
  const spaces = useWorkspaces({
    where: (w) => w.hostId === hostId && w.id === item.workspaceId,
    groupBy: (w) =>
      "diff:" + (w.diffStat?.additions ?? 0) + ":" + (w.diffStat?.deletions ?? 0),
  });
  const running = Number(agents[0]?.key.split(":")[1] ?? 0);
  const [, add, del] = (spaces[0]?.key ?? "diff:0:0").split(":").map(Number);
  if (!running && !add && !del) return null;
  return (
    <div className="sd-status">
      {running > 0 && (
        <span role="status">
          <i className="sd-spin" />
          {tr(running + " running", running + "개 실행 중")}
        </span>
      )}
      {(add > 0 || del > 0) && (
        <span title={tr("Workspace changes", "워크스페이스 변경량")}>
          <b className="sd-add">+{compact(add)}</b>{" "}
          <b className="sd-del">-{compact(del)}</b>
        </span>
      )}
    </div>
  );
}

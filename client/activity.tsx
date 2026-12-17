import { useAgents } from "@getpaseo/plugin/client";
import type { Link } from "../shared/layout";
import { useLabel } from "./text";
export function Activity({ items, host }: { items: Link[]; host: string }) {
  const tr = useLabel();
  const ids = new Set(
    items
      .filter((i) => i.kind === "agent")
      .map((i) => (i.hostId || host) + "/" + i.ref),
  );
  const groups = useAgents({
    where: (a) => ids.has(a.hostId + "/" + a.id),
    groupBy: (a) => {
      const flags: string[] = [];
      if (
        a.status === "running" ||
        a.status === "initializing" ||
        a.backgroundWork.count > 0
      )
        flags.push("running");
      if (a.requiresAttention) flags.push("attention");
      return flags;
    },
  });
  return (
    <>
      {groups.some((g) => g.key === "running") && (
        <i
          className="sd-spin"
          role="status"
          aria-label={tr("Running", "진행 중")}
        />
      )}
      {groups.some((g) => g.key === "attention") && (
        <i
          className="sd-dot"
          role="status"
          aria-label={tr(
            "Unread or needs attention",
            "읽지 않음 또는 확인 필요",
          )}
        />
      )}
    </>
  );
}

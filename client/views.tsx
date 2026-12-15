import { useState, useEffect, useRef } from "react";
import type { Link } from "../shared/layout";
import { useLabel } from "./text";
export type ViewInfo = { id: string; hostId: string; title: string };
export function useViews() {
  const [views, set] = useState<ViewInfo[]>([]);
  useEffect(() => {
    function refresh() {
      const list: ViewInfo[] = [];
      window.dispatchEvent(
        new CustomEvent("session-deck:discover", {
          detail: {
            add: (v: ViewInfo) => {
              if (
                v?.hostId &&
                v.id &&
                v.title &&
                !list.some((x) => x.id === v.id && x.hostId === v.hostId)
              )
                list.push({ id: v.id, title: v.title, hostId: v.hostId });
            },
          },
        }),
      );
      set(list);
    }
    window.addEventListener("session-deck:changed", refresh);
    refresh();
    return () => window.removeEventListener("session-deck:changed", refresh);
  }, []);
  return views;
}
export function Embedded({
  item,
  navigation,
}: {
  item: Link;
  navigation?: import("@getpaseo/plugin/client").PluginScreenProps["navigation"];
}) {
  const tr = useLabel();
  const slot = useRef<HTMLDivElement>(null);
  const views = useViews();
  const available = views.some(
    (v) => v.id === item.ref && v.hostId === item.hostId,
  );
  useEffect(() => {
    if (!available || !slot.current) return;
    const owner = new AbortController();
    window.dispatchEvent(
      new CustomEvent("session-deck:mount", {
        detail: {
          id: item.ref,
          hostId: item.hostId,
          navigation,
          target: slot.current,
          signal: owner.signal,
        },
      }),
    );
    return () => owner.abort();
  }, [item.ref, item.hostId, available, views]);
  return available ? (
    <div ref={slot} className="sd-body" />
  ) : (
    <div className="sd-center">
      {tr(
        "Connect the host and enable the sidebar plugin.",
        "해당 PC 연결과 사이드 플러그인 활성화 상태를 확인하세요.",
      )}
    </div>
  );
}

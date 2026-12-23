import { useEffect, useState } from "react";

// The same limits Paseo uses for its own workspaces.
const LIMIT = 10;
const IDLE_MS = 10 * 60 * 1000;

type Entry = { id: string; hiddenAt: number | null };

export function keepRecent(entries: readonly Entry[], visible: readonly string[], now: number) {
  const shown = visible.map((id): Entry => ({ id, hiddenAt: null }));
  const hidden = entries
    .filter((e) => !visible.includes(e.id))
    .map((e) => ({ id: e.id, hiddenAt: e.hiddenAt ?? now }))
    .filter((e) => now - e.hiddenAt < IDLE_MS)
    .sort((a, b) => b.hiddenAt - a.hiddenAt);
  return [...shown, ...hidden.slice(0, Math.max(0, LIMIT - shown.length))];
}

/**
 * Chats to keep mounted: the visible ones and those seen recently. A chat that unmounts loads its
 * images again on return, because Paseo caches them per mounted message.
 */
export function useRecent(visible: readonly string[]) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const key = visible.join("\n");
  useEffect(() => {
    setEntries((current) => keepRecent(current, visible, Date.now()));
  }, [key]);
  useEffect(() => {
    const oldest = Math.min(...entries.flatMap((e) => e.hiddenAt ?? []));
    if (!Number.isFinite(oldest)) return;
    const timer = setTimeout(
      () => setEntries((current) => keepRecent(current, visible, Date.now())),
      Math.max(0, oldest + IDLE_MS - Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [entries, key]);
  return new Set([...visible, ...entries.map((e) => e.id)]);
}

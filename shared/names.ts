/**
 * Which side to rename so the sidebar row and the chat tab match. The side that changed since they
 * last matched wins; when that is unknown the sidebar wins, because tabs start with the raw prompt.
 */
export function nextName(
  row: string,
  tab: string | null,
  last: string | undefined,
): { target: "row" | "tab"; name: string } | null {
  if (row === tab) return null;
  if (tab && last !== undefined && row === last) return { target: "row", name: tab };
  return { target: "tab", name: row };
}

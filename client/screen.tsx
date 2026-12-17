/// <reference lib="dom" />
import {
  Fragment,
  useState,
  useEffect,
  useRef,
  type CSSProperties,
  type DragEvent,
} from "react";
import {
  useActionHandler,
  useActionScope,
  useSettings,
  openExternalUrl,
  type PluginScreenProps,
} from "@getpaseo/plugin/client";
import { AgentChat } from "@getpaseo/plugin/client/ui";
import { Text } from "react-native";
import { collection } from "../shared/preferences";
import {
  change,
  create,
  blank,
  panes,
  newId,
  reorder,
  removePane,
  place,
  without,
  type Board,
  type Link,
  type Region,
  type Pane,
} from "../shared/layout";
import { NewSession } from "./new-session";
import { Picker, Customize, chipStyle, useTitle } from "./controls";
import { useLabel } from "./text";
import { Activity } from "./activity";
import { Status } from "./status";
import { VideoSession, videoLink } from "./video";
import { Embedded } from "./views";
import { css } from "./style";

function Keys({
  n,
  deck,
  session,
}: {
  n: number;
  deck(): void;
  session(): void;
}) {
  useActionHandler("deck." + n, deck);
  useActionHandler("session." + n, session);
  return null;
}
function Caption({ item, host }: { item: Link; host: string }) {
  const title = useTitle(item, host);
  return (
    <>
      {item.appearance?.icon && <img src={item.appearance.icon} alt="" />}
      <span>
        {(item.kind === "agent" && (item.label || title)) ||
          item.title ||
          item.ref}
      </span>
      <Activity items={[item]} host={host} />
    </>
  );
}
type Split = Extract<Region, { type: "split" }>;
function Divider({
  node,
  i,
  commit,
}: {
  node: Split;
  i: number;
  commit(sizes: number[]): void;
}) {
  const row = node.dir === "row";
  const start = useRef<{
    x: number;
    length: number;
    ratio: number;
    left: HTMLElement;
    right: HTMLElement;
    next: number[];
  } | null>(null);
  function resize(delta: number) {
    const next = node.sizes.slice(),
      sum = next[i] + next[i + 1];
    next[i] = Math.max(0.05 * sum, Math.min(0.95 * sum, next[i] + delta * sum));
    next[i + 1] = sum - next[i];
    return next;
  }
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={row ? "vertical" : "horizontal"}
      className={"sd-divider " + node.dir}
      onDoubleClick={() => commit(node.sizes.map(() => 1))}
      onKeyDown={(e) => {
        if (
          ["ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft"].includes(e.key)
        ) {
          e.preventDefault();
          commit(
            resize(["ArrowUp", "ArrowLeft"].includes(e.key) ? -0.05 : 0.05),
          );
        }
      }}
      onPointerDown={(e) => {
        const bar = e.currentTarget,
          left = bar.previousElementSibling as HTMLElement,
          right = bar.nextElementSibling as HTMLElement;
        const length = row
          ? left.offsetWidth + right.offsetWidth
          : left.offsetHeight + right.offsetHeight;
        bar.setPointerCapture(e.pointerId);
        start.current = {
          x: row ? e.clientX : e.clientY,
          length,
          ratio: node.sizes[i],
          left,
          right,
          next: node.sizes,
        };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || !s.length) return;
        s.next = resize(((row ? e.clientX : e.clientY) - s.x) / s.length);
        s.left.style.flexGrow = String(s.next[i]);
        s.right.style.flexGrow = String(s.next[i + 1]);
      }}
      onLostPointerCapture={() => {
        const s = start.current;
        start.current = null;
        if (s) {
          s.left.style.flexGrow = String(s.ratio);
          s.right.style.flexGrow = String(node.sizes[i + 1]);
          if (s.next !== node.sizes) commit(s.next);
        }
      }}
    />
  );
}
function replace(root: Region, node: Region, next: Region): Region {
  if (root === node) return next;
  return root.type === "group"
    ? root
    : { ...root, children: root.children.map((r) => replace(r, node, next)) };
}
type Dialog =
  | { kind: "deck" }
  | { kind: "add" | "new"; id: string }
  | { kind: "edit"; id: string; item: Link };
export function Screen(props: PluginScreenProps) {
  const tr = useLabel();
  return props.layout.platform === "web" ? (
    <Desktop {...props} />
  ) : (
    <Text>
      {tr(
        "Open Session Deck on desktop or web.",
        "데스크톱이나 웹에서 Session Deck을 열어 주세요.",
      )}
    </Text>
  );
}
function Desktop(props: PluginScreenProps) {
  const {
    host: { id: host },
    theme: { colors: c },
    params,
  } = props;
  const tr = useLabel(),
    store = useSettings(collection);
  const [seed] = useState(() => [create(tr("Deck 1", "덱 1"))]);
  const boards = (store.status === "ready" && store.values.boards) || seed;
  const [current, select] = useState<string>();
  const board =
    boards.find((x) => x.id === current) ||
    boards[Number(params.deck) - 1] ||
    boards[0];
  const [dialog, show] = useState<Dialog>();
  const [drag, setDrag] = useState<Link>();
  const [from, setFrom] = useState<number>();
  const [active, activate] = useState<Record<string, string>>({});
  const [focus, setFocus] = useState("");
  const [zoom, maximize] = useState("");
  const [busy, lock] = useState(false);
  const deckScope = useActionScope("deck");
  useEffect(() => {
    select(undefined);
    maximize("");
  }, [params.deck]);
  const groups = panes(board.root);
  const all = groups.flatMap((g) => g.tabs.map((item) => ({ g, item })));
  const zoomed = groups.find((g) => g.id === zoom);
  const dismiss = () => show(undefined);
  useActionHandler(
    "session.close",
    () => {
      if (dialog) {
        dismiss();
        return;
      }
      const group =
        zoomed ??
        groups.find((g) => g.id === focus) ??
        groups.find((g) => g.id === board.focusedGroupId) ??
        groups[0];
      const selected =
        group.tabs.find((tab) => tab.id === active[group.id]) ??
        group.tabs.find((tab) => tab.id === group.activeTabId) ??
        group.tabs[0];
      if (!selected) return;
      const index = group.tabs.indexOf(selected);
      const next = without(group, selected.id);
      const adjacent = next.tabs[index] ?? next.tabs[index - 1];
      root(
        change(board.root, group.id, () => ({
          ...next,
          activeTabId: adjacent?.id ?? null,
        })),
      );
      activate((previous) => {
        const result = { ...previous };
        delete result[group.id];
        return result;
      });
    },
    { scope: deckScope },
  );
  function goto(b?: Board) {
    if (b) {
      select(b.id);
      maximize("");
      dismiss();
    }
  }
  async function save(next: Board[], after?: () => void) {
    if (store.status !== "ready" || store.saving || busy) return false;
    lock(true);
    try {
      if (await store.save({ boards: next }, store.revision)) {
        dismiss();
        after?.();
        return true;
      }
      return false;
    } finally {
      lock(false);
    }
  }
  function update(next: Board, after?: () => void) {
    return save(
      boards.map((b) => (b === board ? next : b)),
      after,
    );
  }
  function root(r: Region) {
    update({ ...board, root: r });
  }
  function choose(g: Pane, item: Link) {
    activate((old) => ({ ...old, [g.id]: item.id }));
    setFocus(g.id);
    if (zoomed) maximize(g.id);
  }
  function move(
    t: Link,
    id: string,
    index?: number,
    dir?: "row" | "col",
    before = false,
  ) {
    setDrag(undefined);
    const result = place(board, t, id, index, dir, before);
    if (result === board) return Promise.resolve(false);
    return update(result, () => {
      activate((old) => ({ ...old, [result.focusedGroupId]: t.id }));
      setFocus(result.focusedGroupId);
      if (dir) maximize("");
    });
  }
  function split(g: Pane, dir: "row" | "col") {
    const dest = blank();
    update(
      {
        ...board,
        root: change(board.root, g.id, (p) => ({
          type: "split",
          dir,
          sizes: [1, 1],
          children: [p, dest],
        })),
      },
      () => {
        maximize("");
        show({ kind: "add", id: dest.id });
      },
    );
  }
  function layout(node: Region): React.ReactNode {
    if (node.type === "split")
      return (
        <div
          className="sd-body"
          style={{ flexDirection: node.dir === "row" ? "row" : "column" }}
        >
          {node.children.map((child, i) => (
            <Fragment key={child.type === "group" ? child.id : "split" + i}>
              {i > 0 && (
                <Divider
                  node={node}
                  i={i - 1}
                  commit={(sizes) =>
                    root(replace(board.root, node, { ...node, sizes }))
                  }
                />
              )}
              <div className="sd-body" style={{ flexGrow: node.sizes[i] }}>
                {layout(child)}
              </div>
            </Fragment>
          ))}
        </div>
      );
    const g = node,
      id = g.id,
      t =
        g.tabs.find((x) => x.id === active[id]) ||
        g.tabs.find((x) => x.id === g.activeTabId) ||
        g.tabs[0];
    const d = t?.appearance;
    const add = () => show({ kind: "add", id });
    function drop(
      e: DragEvent,
      index?: number,
      dir?: "row" | "col",
      before = false,
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (drag) move(drag, id, index, dir, before);
    }
    return (
      <div className="sd-body" onPointerDownCapture={() => setFocus(id)}>
        <div
          className="sd-bar"
          data-focus={(focus || board.focusedGroupId) === id}
        >
          <div
            className="sd-scroll"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => drop(e)}
          >
            {g.tabs.map((x, i) => (
              <button
                key={x.id}
                style={chipStyle(x.appearance)}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", "Session Deck");
                  setDrag(x);
                }}
                onDragEnd={() => setDrag(undefined)}
                onDrop={(e) => drop(e, i)}
                aria-pressed={t === x}
                onClick={() => choose(g, x)}
                onDoubleClick={() => show({ kind: "edit", item: x, id })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  show({ kind: "edit", item: x, id });
                }}
              >
                <Caption item={x} host={host} />
              </button>
            ))}
          </div>
          {t && (
            <button
              title={tr("Edit session", "세션 꾸미기")}
              onClick={() => show({ kind: "edit", id, item: t })}
            >
              ✎
            </button>
          )}
          <button title={tr("Add to deck", "덱에 추가")} onClick={add}>
            ＋
          </button>
          <button
            title={tr("Split left and right", "좌우 분할")}
            onClick={() => split(g, "row")}
          >
            ◫
          </button>
          <button
            title={tr("Split above and below", "상하 분할")}
            onClick={() => split(g, "col")}
          >
            ⊟
          </button>
          {groups.length > 1 && (
            <button
              title={tr("Expand or restore", "확대 또는 복원")}
              onClick={() => maximize(zoomed ? "" : id)}
            >
              {zoomed ? "↙" : "↗"}
            </button>
          )}
          {!t && groups.length > 1 && (
            <button
              title={tr("Remove empty space", "빈 영역 제거")}
              onClick={() => {
                root(removePane(board.root, id)!);
                maximize("");
              }}
            >
              ×
            </button>
          )}
        </div>
        <div className="sd-body" key={t?.id || "empty"}>
          {!t ? (
            <div className="sd-center">
              <button onClick={add}>＋ {tr("Add to deck", "덱에 추가")}</button>
            </div>
          ) : t.kind === "agent" ? (
            <>
              <Status item={t} host={host} />
              <div
                className="sd-body"
                onClickCapture={(event) => {
                  const file = videoLink(event);
                  if (!file) return;
                  event.preventDefault();
                  event.stopPropagation();
                  const existing = all.find(
                    ({ item }) =>
                      item.kind === "video" &&
                      item.hostId === (t.hostId || host) &&
                      item.workspaceId === t.workspaceId &&
                      item.ref === file.path,
                  );
                  if (existing) choose(existing.g, existing.item);
                  else
                    move(
                      {
                        kind: "video",
                        id: newId(),
                        hostId: t.hostId || host,
                        workspaceId: t.workspaceId,
                        ref: file.path,
                        title: file.title,
                      },
                      id,
                      g.tabs.indexOf(t) + 1,
                      event.ctrlKey ? "row" : undefined,
                    );
                }}
              >
                <AgentChat agentId={t.ref} hostId={t.hostId || host} />
              </div>
              {(d?.background || d?.wallpaper) && (
                <div
                  className="sd-tint"
                  style={{
                    backgroundColor: d.background,
                    backgroundImage: d.wallpaper
                      ? "url(" + d.wallpaper + ")"
                      : undefined,
                  }}
                />
              )}
            </>
          ) : t.kind === "video" ? (
            <VideoSession
              path={t.ref}
              workspaceId={t.workspaceId}
              title={t.title || t.ref}
            />
          ) : t.kind === "view" && !t.workspaceId ? (
            <Embedded item={t} navigation={props.navigation} />
          ) : (
            <div className="sd-center">
              <button
                onClick={() =>
                  props.navigation?.openWorkspace({
                    workspaceId: t.workspaceId,
                    serverId: t.hostId || host,
                  })
                }
              >
                {tr("Open in workspace", "워크스페이스에서 열기")} ·{" "}
                {t.title || t.ref}
              </button>
            </div>
          )}
          {drag && (
            <div className="sd-drop">
              {[
                tr("Top", "위"),
                tr("Left", "왼쪽"),
                tr("Join", "합치기"),
                tr("Right", "오른쪽"),
                tr("Bottom", "아래"),
              ].map((name, i) => (
                <div
                  key={name}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) =>
                    drop(
                      e,
                      undefined,
                      i === 2 ? undefined : i === 0 || i === 4 ? "col" : "row",
                      i < 2,
                    )
                  }
                >
                  {name}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  if (store.status !== "ready")
    return (
      <button onClick={() => void store.reload()}>
        {store.status === "loading" ? "…" : store.error}
      </button>
    );
  return (
    <div
      className="sd-root"
      style={
        {
          "--bg": c.surface0,
          "--fg": c.foreground,
          "--muted": c.foregroundMuted,
          "--line": c.border,
          "--hi": c.accent,
          "--sel": c.surface2,
          "--ink": c.accentForeground,
        } as CSSProperties
      }
    >
      <style>{css}</style>
      {Array.from({ length: 9 }, (_, i) => (
        <Keys
          key={i}
          n={i + 1}
          deck={() => goto(boards[i])}
          session={() => {
            const hit = all[i];
            if (hit) choose(hit.g, hit.item);
          }}
        />
      ))}
      <div className="sd-bar sd-top">
        <div className="sd-scroll">
          {boards.map((b, i) => (
            <button
              key={b.id}
              style={chipStyle(b.appearance)}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", "Session Deck");
                setFrom(i);
              }}
              onDragEnd={() => setFrom(undefined)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (from !== undefined) {
                  void save(reorder(boards, from, i), () => select(board.id));
                  setFrom(undefined);
                } else if (drag && b !== board) {
                  const target =
                    panes(b.root).find((p) => p.id === b.focusedGroupId) ||
                    panes(b.root)[0];
                  const source = groups.find((g) => g.tabs.includes(drag));
                  if (source)
                    void save(
                      boards.map((y) =>
                        y === b
                          ? place(y, drag, target.id)
                          : y === board
                            ? {
                                ...board,
                                root: change(board.root, source.id, (p) =>
                                  without(p, drag.id),
                                ),
                              }
                            : y,
                      ),
                      () => {
                        goto(b);
                        choose(target, drag);
                      },
                    );
                  setDrag(undefined);
                }
              }}
              aria-pressed={board === b}
              onClick={() => goto(b)}
              onDoubleClick={() => show({ kind: "deck" })}
            >
              <small>{i + 1}</small>
              {b.appearance?.icon && <img src={b.appearance.icon} alt="" />}
              <span>{b.name}</span>
              <Activity
                items={panes(b.root).flatMap((g) => g.tabs)}
                host={host}
              />
            </button>
          ))}
          <button
            title={tr("New deck", "새 덱")}
            onClick={() => {
              const b = create(tr("Deck ", "덱 ") + (boards.length + 1));
              void save([...boards, b], () => {
                goto(b);
                show({ kind: "deck" });
              });
            }}
          >
            ＋
          </button>
        </div>
        <button
          title={tr("Edit deck", "덱 꾸미기")}
          onClick={() => show({ kind: "deck" })}
        >
          ✎
        </button>
        <button
          title="AI Tryed"
          onClick={() => void openExternalUrl("https://aitryed.com/ko/")}
        >
          ?
        </button>
      </div>
      {layout(zoomed || board.root)}
      {dialog?.kind === "add" && (
        <Picker
          choose={(t) => void move(t, dialog.id)}
          dismiss={dismiss}
          startNew={() => show({ kind: "new", id: dialog.id })}
        />
      )}
      {dialog?.kind === "new" && (
        <NewSession
          add={(tab) => move(tab, dialog.id)}
          preferred={
            all.find(
              ({ g, item }) =>
                g.id === dialog.id &&
                item.workspaceId &&
                item.id === (active[g.id] || g.activeTabId),
            )?.item ??
            all.find(({ g, item }) => g.id === dialog.id && item.workspaceId)
              ?.item
          }
          dismiss={dismiss}
        />
      )}
      {dialog?.kind === "deck" && (
        <Customize
          host={host}
          initial={board.appearance}
          title={board.name}
          dismiss={dismiss}
          commit={(name, appearance) => update({ ...board, name, appearance })}
          remove={() => {
            const next = boards.filter((b) => b !== board);
            if (!next.length) next.push(create(tr("Deck 1", "덱 1")));
            void save(next, () => goto(next[0]));
          }}
        />
      )}
      {dialog?.kind === "edit" && (
        <Customize
          host={host}
          link={dialog.item}
          initial={dialog.item.appearance}
          title={dialog.item.title || ""}
          dismiss={dismiss}
          commit={(title, appearance) =>
            root(
              change(board.root, dialog.id, (p) => ({
                ...p,
                tabs: p.tabs.map((x) =>
                  x.id !== dialog.item.id
                    ? x
                    : x.kind === "agent"
                      ? { ...x, label: title, appearance }
                      : { ...x, title, appearance },
                ),
              })),
            )
          }
          remove={() =>
            root(
              change(board.root, dialog.id, (p) => without(p, dialog.item.id)),
            )
          }
        />
      )}
      {store.saveError && (
        <button
          className="sd-error"
          onClick={() => {
            dismiss();
            void store.reload();
          }}
        >
          {store.saveError} · {tr("Reload", "다시 불러오기")}
        </button>
      )}
    </div>
  );
}

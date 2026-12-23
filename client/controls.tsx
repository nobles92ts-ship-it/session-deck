import { webAddress } from "./browser";
import { newId } from "../shared/layout";
/// <reference lib="dom" />
import { useState, type ReactNode, type CSSProperties } from "react";
import {
  useAgents,
  useHosts,
  useWorkspace,
  useWorkspaces,
} from "@getpaseo/plugin/client";
import { renameSession, useNames, useSessionName } from "./names";
import { useViews } from "./views";
import { useLabel } from "./text";
import type { Link, Decoration } from "../shared/layout";

const noLink: Link = { id: "", kind: "view", ref: "", workspaceId: "" };

export function Surface({
  title,
  children,
  dismiss,
}: {
  title: string;
  children: ReactNode;
  dismiss(): void;
}) {
  const tr = useLabel();
  return (
    <div
      className="sd-shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "Escape") dismiss();
        }}
      >
        <header>
          <strong>{title}</strong>
          <button onClick={dismiss} aria-label={tr("Close", "닫기")}>
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function Picker({
  choose,
  startNew,
  dismiss,
}: {
  choose(tab: Link): void;
  startNew(): void;
  dismiss(): void;
}) {
  const tr = useLabel();
  const [search, setSearch] = useState("");
  const hosts = useHosts();
  const views = useViews().filter((view) => !view.id.startsWith("workspace:"));
  const [side, switchSide] = useState(false);
  const [browser, setBrowser] = useState(false);
  const [address, setAddress] = useState("");
  const url = webAddress(address);
  function openWeb(href: string) {
    const title = href === "https://claude.ai/duet" ? "Duet" :
      href === "https://muse.ai/" ? "Muse" : new URL(href).hostname;
    choose({ id: newId(), kind: "view", workspaceId: "", ref: "web:" + href, title });
  }
  const workspaces = useAgents({
    where: (agent) => !agent.background && agent.status !== "closed",
    groupBy: (agent) => ({
      key: agent.hostId + "/" + agent.workspaceId,
      title: agent.workspaceId,
    }),
  });
  const occupied = new Set(workspaces.map((group) => group.key));
  const empty = useWorkspaces({
    where: (w) => !w.background && !w.archivingAt,
  }).filter((w) => !occupied.has(w.hostId + "/" + w.id));
  return (
    <Surface title={tr("Add to deck", "덱에 추가")} dismiss={dismiss}>
      <div className="sd-line">
        <button className="sd-apply" onClick={startNew}>
          {tr("New session", "새 세션 시작")}
        </button>
        <button aria-pressed={browser} onClick={() => setBrowser(true)}>
          ◎ {tr("Browser", "브라우저")}
        </button>
        <button aria-pressed={!browser && !side} onClick={() => { setBrowser(false); switchSide(false); }}>
          {tr("Sessions", "세션")}
        </button>
        <button aria-pressed={!browser && side} onClick={() => { setBrowser(false); switchSide(true); }}>
          {tr("Sidebar plugins", "사이드 플러그인")} · {views.length}
        </button>
      </div>
      {browser ? (
        <form onSubmit={(event) => { event.preventDefault(); if (url) openWeb(url); }}>
          <div className="sd-line">
            <input autoFocus aria-label={tr("Web address", "브라우저 주소")}
              style={{ flex: 1, minWidth: 0 }} placeholder="https://"
              value={address} onChange={(e) => setAddress(e.target.value)} />
            <button className="sd-apply" disabled={!url}>{tr("Open in deck", "덱에서 열기")}</button>
          </div>
          <p>{tr("The starting URL is saved in this shared deck. Avoid private links.", "시작 주소는 공유 덱에 저장됩니다. 비공개 링크는 입력하지 마세요.")}</p>
          <div className="sd-results">
            <button type="button" onClick={() => openWeb("https://claude.ai/duet")}>Duet <small>claude.ai/duet</small></button>
            <button type="button" onClick={() => openWeb("https://muse.ai/")}>Muse <small>muse.ai</small></button>
          </div>
        </form>
      ) : <>
      <input
        autoFocus
        type="search"
        placeholder={tr("Search", "검색")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="sd-results">
        {side &&
          views
            .filter((v) =>
              v.title.toLowerCase().includes(search.trim().toLowerCase()),
            )
            .map((v) => (
              <button
                key={v.hostId + v.id}
                onClick={() =>
                  choose({
                    kind: "view",
                    workspaceId: "",
                    id: newId(),
                    ref: v.id,
                    hostId: v.hostId,
                    title: v.title,
                  })
                }
              >
                <small>
                  {hosts.find((h) => h.serverId === v.hostId)?.label ||
                    v.hostId}
                </small>
                {v.title}
              </button>
            ))}
        {side &&
          !views.length &&
          tr(
            "No compatible sidebar plugins connected.",
            "연결된 호환 사이드 플러그인이 없습니다.",
          )}
        {!side &&
          workspaces.map((g) => (
            <WorkspaceChoices
              key={g.key}
              workspaceId={g.title!}
              label={
                hosts.find((h) => h.serverId === g.items[0].hostId)?.label ??
                g.items[0].hostId
              }
              refs={g.items}
              search={search.trim().toLowerCase()}
              choose={choose}
            />
          ))}
        {!side &&
          empty.map((workspace) => (
            <EmptyWorkspaceChoice
              key={workspace.key}
              workspace={workspace}
              host={hosts.find((h) => h.serverId === workspace.hostId)?.label || workspace.hostId}
              search={search.trim().toLowerCase()}
              choose={choose}
            />
          ))}
        {!side &&
          !empty.length &&
          !workspaces.length &&
          tr("No connected sessions", "연결된 세션이 없습니다")}
      </div>
      </>}
    </Surface>
  );
}

import { useAgent, type AgentRef } from "@getpaseo/plugin/client";
function EmptyWorkspaceChoice({
  workspace, host, search, choose,
}: {
  workspace: import("@getpaseo/plugin/client").WorkspaceRef;
  host: string;
  search: string;
  choose(tab: Link): void;
}) {
  const tr = useLabel();
  const title = useWorkspace(workspace, (w) => w.title || w.name);
  const project = useWorkspace(workspace, (w) => w.projectDisplayName);
  const context = host + " · " + (project || "");
  if (!title || !(context + " " + title).toLowerCase().includes(search)) return null;
  return (
    <button onClick={() => choose({
      id: newId(), kind: "view", hostId: workspace.hostId,
      workspaceId: workspace.id, ref: workspace.id, title,
    })}>
      <small>{context} · {tr("Workspace without an open session", "열린 세션 없는 워크스페이스")}</small>
      {title}
    </button>
  );
}

function WorkspaceChoices({
  refs,
  search,
  workspaceId,
  label,
  choose,
}: {
  refs: readonly AgentRef[];
  search: string;
  workspaceId: string;
  label: string;
  choose(tab: Link): void;
}) {
  const hostId = refs[0].hostId;
  const workspace = useWorkspace(
    {
      kind: "workspace",
      hostId,
      id: workspaceId,
      key: hostId + ":" + workspaceId,
    },
    (w) => w.projectDisplayName + " / " + (w.title || w.name),
  );
  return (
    <>
      {refs.map((ref) => (
        <Choice
          key={ref.key}
          agent={ref}
          context={label + " · " + (workspace || workspaceId)}
          search={search}
          select={(title) =>
            choose({
              id: newId(),
              hostId,
              workspaceId,
              kind: "agent",
              ref: ref.id,
              title,
            })
          }
        />
      ))}
    </>
  );
}

function Choice({
  agent,
  context,
  search,
  select,
}: {
  agent: AgentRef;
  context: string;
  search: string;
  select(title: string): void;
}) {
  const title = useAgent(agent, (a) => a.title || a.provider);
  if (!title || !(context + " " + title).toLowerCase().includes(search))
    return null;
  return (
    <button onClick={() => select(title)}>
      <small>{context}</small>
      {title}
    </button>
  );
}

export function chipStyle(d?: Decoration): CSSProperties {
  return {
    backgroundColor: d?.color ? d.color + "38" : undefined,
    backgroundImage: d?.tabImage
      ? "linear-gradient(var(--wash),var(--wash)),url(" + d.tabImage + ")"
      : undefined,
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}

type ImageSlot = "icon" | "tabImage" | "wallpaper";
async function convert(file: File, slot: ImageSlot) {
  if (
    !["image/png", "image/webp", "image/jpeg"].includes(file.type) ||
    file.size > 10485760
  )
    throw Error("PNG / WebP / JPEG · 10 MB");
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const target = { icon: 128, tabImage: 600, wallpaper: 1200 }[slot];
    let ratio = Math.min(1, target / Math.max(bitmap.width, bitmap.height));
    for (let pass = 0; pass < 6; pass++) {
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", 0.78);
      if (data.length < 64000) return data;
      ratio *= 0.7;
    }
    throw Error("Image too large");
  } finally {
    bitmap.close();
  }
}

export function Customize({
  link,
  host,
  initial,
  title,
  dismiss,
  commit,
  remove,
}: {
  link?: Link;
  host: string;
  initial?: Decoration;
  title: string;
  dismiss(): void;
  /** `inPaseo`: the name is stored on the session itself, not on the deck tab. */
  commit(name: string, d: Decoration, inPaseo: boolean): void;
  remove(): void;
}) {
  const tr = useLabel();
  const shown = useSessionName(link, host);
  const { agent, leads } = useNames(link ? [link] : [], host)(link ?? noLink);
  const [edit, setEdit] = useState<string>();
  const [look, setLook] = useState<Decoration>(initial || {});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const name = edit ?? (link ? shown : title);
  async function apply() {
    if (!name.trim() || pending) return;
    setPending(true);
    try {
      // Renamed in Paseo too; without the host's helper the name stays in the deck only.
      const inPaseo =
        link?.kind === "agent" && !!agent
          ? (agent.title === name.trim() && !link.label) ||
            (await renameSession(link, host, name.trim(), leads)) ||
            leads
          : false;
      commit(name.trim(), look, inPaseo);
    } catch (e) {
      setError(String(e));
    } finally {
      setPending(false);
    }
  }
  function swatches(field: "color" | "background", label: string) {
    return (
      <div>
        <small>{label}</small>
        <div className="sd-line">
          {[
            "#ea6060",
            "#ff992f",
            "#ecc444",
            "#42ab72",
            "#2ebcb3",
            "#419ad9",
            "#6062eb",
            "#ac63e0",
            "#eb649b",
            "#63738a",
          ].map((c) => (
            <button
              key={c}
              aria-label={label + " " + c}
              style={{
                background: c,
                width: 24,
                height: 24,
                borderRadius: 16,
                outline: look[field] === c ? "2px solid currentColor" : "",
              }}
              onClick={() => setLook({ ...look, [field]: c })}
            />
          ))}
          <button onClick={() => setLook({ ...look, [field]: undefined })}>
            {tr("Reset", "초기화")}
          </button>
        </div>
      </div>
    );
  }
  function upload(field: ImageSlot, label: string) {
    return (
      <div>
        <small>{label}</small>
        <div className="sd-line">
          {look[field] && (
            <img
              width={38}
              height={38}
              style={{ objectFit: "contain" }}
              src={look[field]}
              alt=""
            />
          )}
          <input
            aria-label={label}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={pending}
            onChange={async (e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!file) return;
              setPending(true);
              setError("");
              try {
                const data = await convert(file, field);
                setLook((old) => ({ ...old, [field]: data }));
              } catch (err) {
                setError(String(err));
              } finally {
                setPending(false);
              }
            }}
          />
          {look[field] && (
            <button onClick={() => setLook({ ...look, [field]: undefined })}>
              {tr("Remove", "제거")}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <Surface
      title={
        link ? tr("Edit session", "세션 꾸미기") : tr("Edit deck", "덱 꾸미기")
      }
      dismiss={dismiss}
    >
      <label>
        {link ? tr("Session name", "세션 이름") : tr("Deck name", "덱 이름")}
        <input value={name} onChange={(e) => setEdit(e.target.value)} />
      </label>
      <div
        className="sd-line"
        style={{ ...chipStyle(look), padding: 8, width: "fit-content" }}
      >
        {look.icon && <img width={20} src={look.icon} alt="" />}
        {name}
      </div>
      {swatches("color", tr("Color", "색상"))}
      {upload("icon", tr("Icon", "아이콘") + " · 128 × 128")}
      {upload(
        "tabImage",
        tr("Header background", "제목 배경") + " · 600 × 120",
      )}
      {link?.kind === "agent" && (
        <>
          {swatches("background", tr("Session color", "세션 배경색"))}
          {upload(
            "wallpaper",
            tr("Session background", "세션 배경 이미지") + " · 900 × 1200",
          )}
        </>
      )}
      {error && <div role="alert">{error}</div>}
      <header>
        <button
          disabled={pending}
          onClick={() => (confirm ? remove() : setConfirm(true))}
        >
          {confirm
            ? tr("Confirm removal", "삭제 확인")
            : link
              ? tr("Close session", "세션 닫기")
              : tr("Delete deck", "덱 삭제")}
        </button>
        <button
          className="sd-apply"
          disabled={pending || !name.trim()}
          onClick={apply}
        >
          {tr("Apply", "적용")}
        </button>
      </header>
    </Surface>
  );
}

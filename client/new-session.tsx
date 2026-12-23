/// <reference lib="dom" />
import { useEffect, useRef, useState } from "react";
import {
  getPaseoClient,
  useHosts,
  useWorkspace,
  useWorkspaces,
  type WorkspaceRef,
} from "@getpaseo/plugin/client";
import { newId, type Link } from "../shared/layout";
import { Surface } from "./controls";
import { useLabel } from "./text";

const samePath = (a: string, b: string) => {
  const plain = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  return plain(a) === plain(b);
};

type Api = ReturnType<typeof getPaseoClient>;
type Model = NonNullable<
  Awaited<ReturnType<Api["providers"]["listModels"]>>["models"]
>[number];

export function NewSession({
  preferred,
  add,
  dismiss,
}: {
  preferred?: Pick<Link, "hostId" | "workspaceId">;
  add(tab: Link): Promise<boolean>;
  dismiss(): void;
}) {
  const tr = useLabel();
  const hosts = useHosts();
  // One entry per folder: a new session only needs the folder, not a session already in it.
  const folders = useWorkspaces({
    where: (w) => !w.archivingAt && !w.background,
    groupBy: (w) => ({
      key: JSON.stringify([w.hostId, w.projectId, w.directory]),
      title: JSON.stringify([
        w.projectDisplayName,
        samePath(w.directory, w.projectRootPath) ? "" : w.branch || w.directory,
      ]),
    }),
  });
  const onlineHosts = new Map(
    hosts
      .filter((h) => h.status === "online")
      .map((h) => [h.serverId, h.label]),
  );
  const options = folders
    .filter((f) => onlineHosts.has(f.items[0].hostId))
    .map((f) => {
      const [project, place] = JSON.parse(f.title!) as [string, string];
      return {
        key: f.key,
        items: f.items,
        label: onlineHosts.get(f.items[0].hostId) + " · " + project + (place && " / " + place),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
  const [key, select] = useState("");
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<Link>();
  const option =
    options.find((o) => o.key === key) ??
    options.find((o) =>
      o.items.some((w) => w.id === preferred?.workspaceId && w.hostId === preferred.hostId),
    ) ??
    options[0];
  const workspace = option?.items[0];
  return (
    <Surface
      title={tr("Start a session", "새 세션 시작")}
      dismiss={() => {
        if (!pending) dismiss();
      }}
    >
      <label>
        {tr("Folder (a new workspace is made here)", "폴더 (여기에 새 워크스페이스를 만듭니다)")}
        <select
          value={option?.key || ""}
          disabled={pending || Boolean(created)}
          onChange={(event) => select(event.target.value)}
        >
          {!workspace && (
            <option value="">
              {tr("No online workspace", "연결된 워크스페이스 없음")}
            </option>
          )}
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {workspace && (
        <SessionForm
          key={option.key}
          workspace={workspace}
          pending={pending}
          setPending={setPending}
          created={created}
          setCreated={setCreated}
          add={add}
        />
      )}
      {!workspace && created && (
        <button onClick={() => void add(created)}>
          {tr("Add created session", "만든 세션 추가")}
        </button>
      )}
    </Surface>
  );
}

function SessionForm({
  workspace,
  pending,
  setPending,
  created,
  setCreated,
  add,
}: {
  workspace: WorkspaceRef;
  pending: boolean;
  setPending(value: boolean): void;
  created?: Link;
  setCreated(tab: Link): void;
  add(tab: Link): Promise<boolean>;
}) {
  const tr = useLabel();
  const cwd = useWorkspace(workspace, (w) => w.directory);
  const projectId = useWorkspace(workspace, (w) => w.projectId);
  const [name, setName] = useState("");
  const [providers, setProviders] = useState<string[]>();
  const [provider, selectProvider] = useState("");
  const [models, setModels] = useState<Model[]>();
  const [model, selectModel] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [loadAttempt, reload] = useState(0);
  const [error, setError] = useState("");
  const request = useRef<{ selection: string; id: string } | undefined>(
    undefined,
  );
  const submitting = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let live = true;
    setProviders(undefined);
    setCatalogError("");
    void (async () => {
      const result = await getPaseoClient(
        workspace.hostId,
      ).providers.listAvailable();
      if (result.error) throw new Error(result.error);
      if (live)
        setProviders(
          result.providers.filter((p) => p.available).map((p) => p.provider),
        );
    })().catch((reason) => {
      if (live) setCatalogError(String(reason));
    });
    return () => {
      live = false;
    };
  }, [workspace.hostId, loadAttempt]);
  useEffect(() => {
    setModels(undefined);
    selectModel("");
    if (!provider) return;
    let live = true;
    setCatalogError("");
    void (async () => {
      const result = await getPaseoClient(
        workspace.hostId,
      ).providers.listModels(provider, cwd ? { cwd } : undefined);
      if (result.error) throw new Error(result.error);
      if (live) {
        const list = (result.models ?? []).filter(
          (m) => m.isSelectable !== false,
        );
        setModels(list);
        selectModel((list.find((m) => m.isDefault) ?? list[0])?.id ?? "");
      }
    })().catch((reason) => {
      if (live) setCatalogError(String(reason));
    });
    return () => {
      live = false;
    };
  }, [workspace.hostId, cwd, provider, loadAttempt]);

  async function start() {
    if (submitting.current || (!created && (!provider || !model))) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      let tab = created;
      if (!tab) {
        const selection = model.startsWith(provider + "/")
          ? model
          : provider + "/" + model;
        if (!cwd) throw new Error(tr("Workspace folder unknown", "워크스페이스 폴더를 알 수 없습니다"));
        if (request.current?.selection !== selection)
          request.current = { selection, id: newId() };
        const title = name.trim() || tr("New session", "새 세션");
        // Each deck session gets its own workspace, so it shows as its own row in Paseo.
        const api = getPaseoClient(workspace.hostId);
        const space = await api.workspaces.create({
          source: { kind: "directory", path: cwd, projectId: projectId || undefined },
          title,
          idempotencyKey: request.current.id + ":workspace",
        });
        const { id } = await space.agents.create({
          config: { provider: selection },
          title,
          idempotencyKey: request.current.id,
        });
        tab = {
          id: request.current.id,
          kind: "agent",
          hostId: workspace.hostId,
          workspaceId: space.id,
          ref: id,
          title,
        };
        if (!mounted.current) return;
        setCreated(tab);
      }
      if (!(await add(tab)))
        setError(
          tr(
            "The session was created. Retry adding it to the deck.",
            "세션을 만들었습니다. 덱에 추가를 다시 시도해 주세요.",
          ),
        );
    } catch (reason) {
      if (mounted.current) setError(String(reason));
    } finally {
      submitting.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <>
      {!created && (
        <>
          <label>
            {tr("Name", "이름")}
            <input
              value={name}
              maxLength={200}
              disabled={pending}
              placeholder={tr("New session", "새 세션")}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label>
            {tr("Provider", "제공자")}
            <select
              value={provider}
              disabled={pending || !providers?.length}
              onChange={(event) => {
                selectProvider(event.target.value);
                selectModel("");
                setModels(undefined);
              }}
            >
              <option value="">
                {providers
                  ? providers.length
                    ? tr("Choose a provider", "제공자 선택")
                    : tr("No available providers", "사용 가능한 제공자 없음")
                  : tr("Loading providers", "제공자 불러오는 중")}
              </option>
              {providers?.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          {provider && (
            <label>
              {tr("Model", "모델")}
              <select
                value={model}
                disabled={pending || !models?.length}
                onChange={(event) => selectModel(event.target.value)}
              >
                {!models?.length && (
                  <option value="">
                    {models
                      ? tr("No models", "사용 가능한 모델 없음")
                      : tr("Loading models", "모델 불러오는 중")}
                  </option>
                )}
                {models?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      {catalogError && !created && (
        <div role="alert">
          {catalogError}
          <button disabled={pending} onClick={() => reload((n) => n + 1)}>
            {tr("Retry", "다시 시도")}
          </button>
        </div>
      )}
      {error && <div role="alert">{error}</div>}
      <button
        className="sd-apply"
        disabled={
          pending || (!created && (!providers?.includes(provider) || !model))
        }
        onClick={() => void start()}
      >
        {pending
          ? tr("Working…", "처리 중…")
          : created
            ? tr("Add created session", "만든 세션 추가")
            : tr("Start in this deck", "이 덱에서 시작")}
      </button>
    </>
  );
}

/// <reference lib="dom" />
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  getPaseoClient,
  useAgent,
  useAgents,
  useWorkspaces,
  type AgentRef,
} from "@getpaseo/plugin/client";
import type { Link } from "../shared/layout";
import { useLabel } from "./text";
import {
  useBackgroundWork,
  useComposerDock,
  useSubagents,
  useTasks,
  type Subagent,
  type Task,
  type Work,
} from "./tracks";

export interface Child {
  id: string;
  workspaceId: string;
  title: string;
}
type Mark = "running" | "waiting" | "failed" | "done";

function compact(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
}
const busy = (s: string) => s === "running" || s === "initializing";
function agentMark(status: string, work: number): Mark {
  if (status === "error") return "failed";
  return busy(status) ? "running" : work > 0 ? "waiting" : "done";
}
function subagentMark(status: string): Mark {
  return status === "running" ? "running" : status === "failed" ? "failed" : "done";
}
function elapsed(from: string, now: number) {
  const s = Math.max(0, Math.floor((now - Date.parse(from)) / 1000));
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60);
  return m < 60 ? m + "m " + (s % 60) + "s" : Math.floor(m / 60) + "h " + (m % 60) + "m";
}

function Dot({ mark }: { mark: Mark }) {
  if (mark === "running") return <i className="sd-spin" />;
  if (mark === "waiting") return <i className="sd-wait" />;
  return <i className={"sd-dot " + (mark === "failed" ? "sd-err" : "sd-done")} />;
}

function ChildRow({
  agent,
  open,
  archive,
}: {
  agent: AgentRef;
  open(child: Child): void;
  archive(id: string): void;
}) {
  const tr = useLabel();
  const a = useAgent(
    agent,
    (x) => ({
      id: x.id,
      workspaceId: x.workspaceId,
      title: x.title || x.id,
      provider: x.provider,
      mark: agentMark(x.status, x.backgroundWork.count),
    }),
    (l, r) =>
      !!l &&
      !!r &&
      l.title === r.title &&
      l.mark === r.mark &&
      l.workspaceId === r.workspaceId,
  );
  if (!a) return null;
  return (
    <li>
      <button
        className="sd-child"
        onClick={() => open({ id: a.id, workspaceId: a.workspaceId, title: a.title })}
      >
        <Dot mark={a.mark} />
        <span>
          <b>{a.title}</b>
          <small>{a.provider}</small>
        </span>
      </button>
      {(a.mark === "done" || a.mark === "failed") && (
        <button className="sd-x" title={tr("Archive", "보관")} onClick={() => archive(a.id)}>
          ×
        </button>
      )}
    </li>
  );
}

function SubagentRow({ item, open }: { item: Subagent; open(): void }) {
  const task = item.description?.trim();
  const title = item.title?.trim();
  const detail = item.subtitle?.trim() || (task ? title : "");
  return (
    <li>
      <button className="sd-child" onClick={open}>
        <Dot mark={subagentMark(item.status)} />
        <span>
          <b>{task || title || item.id}</b>
          {detail && <small>{detail}</small>}
        </span>
      </button>
    </li>
  );
}

function WorkRow({ item, live, stop }: { item: Work; live: boolean; stop(): Promise<void> }) {
  const tr = useLabel();
  const [now, setNow] = useState(Date.now);
  const [state, setState] = useState<"" | "stopping" | "failed">("");
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const kind =
    item.kind === "shell"
      ? tr("Shell", "셸")
      : item.kind === "monitor"
        ? tr("Monitor", "모니터")
        : tr("Other work", "기타 작업");
  const title = item.description ?? item.command ?? kind;
  return (
    <li className="sd-work">
      <span>
        <b>{title}</b>
        {item.command && item.command !== title && <code>{item.command}</code>}
        <small>
          {kind} · {elapsed(item.startedAt, now)}
        </small>
        {state === "failed" && (
          <small role="alert">{tr("Could not confirm the stop.", "중지를 확인하지 못했습니다.")}</small>
        )}
      </span>
      {item.canStop && live && (
        <button
          disabled={state === "stopping"}
          onClick={() => {
            setState("stopping");
            stop().catch(() => setState("failed"));
          }}
        >
          {state === "stopping" ? tr("Stopping…", "중지 중…") : tr("Stop", "중지")}
        </button>
      )}
    </li>
  );
}

function TaskRow({ task }: { task: Task }) {
  const done = task.completed || task.status === "completed";
  const active = !done && task.status === "in_progress";
  return (
    <li className={"sd-task" + (done ? " sd-task-done" : active ? " sd-task-on" : "")}>
      <i>{done ? "✓" : active ? "◉" : "○"}</i>
      <span>{(active && task.activeForm) || task.text}</span>
    </li>
  );
}

/** The pills an agent's own tab shows above its composer, which `AgentChat` leaves out. */
export function Status({
  item,
  host,
  open,
  archived,
  visit,
}: {
  item: Link;
  host: string;
  open(child: Child): void;
  archived(ids: string[]): void;
  /** Shows the workspace the chat belongs to. */
  visit(): void;
}) {
  const tr = useLabel();
  const hostId = item.hostId || host;
  const [shown, show] = useState<"" | "work" | "tasks" | "kids">("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const dock = useComposerDock(root);
  const work = useBackgroundWork(hostId, item.ref);
  const subagents = useSubagents(hostId, item.ref);
  const tasks = useTasks(hostId, item.ref);
  const own = useAgents({
    where: (a) => a.hostId === hostId && a.id === item.ref,
    groupBy: (a) =>
      JSON.stringify([busy(a.status), a.backgroundWork.count, a.parentAgentId ?? ""]),
  });
  const [turn, summary, parentId]: [boolean, number, string] = own[0]
    ? JSON.parse(own[0].key)
    : [false, 0, ""];
  const parents = useAgents({
    where: (a) => !!parentId && a.hostId === hostId && a.id === parentId,
    groupBy: (a) => JSON.stringify({ id: a.id, workspaceId: a.workspaceId, title: a.title || a.id }),
  });
  const parent: Child | null = parents[0] ? JSON.parse(parents[0].key) : null;
  const children = useAgents({
    where: (a) =>
      a.hostId === hostId && a.parentAgentId === item.ref && !a.background,
    orderBy: ["createdAt", "asc"],
    groupBy: (a) => agentMark(a.status, a.backgroundWork.count),
  });
  const spaces = useWorkspaces({
    where: (w) => w.hostId === hostId && w.id === item.workspaceId,
    groupBy: (w) =>
      "diff:" + (w.diffStat?.additions ?? 0) + ":" + (w.diffStat?.deletions ?? 0),
  });
  const kidsIn = (mark: Mark) => children.find((g) => g.key === mark)?.items ?? [];
  const finished = [...kidsIn("failed"), ...kidsIn("done")];
  const kids = [...finished, ...kidsIn("waiting"), ...kidsIn("running")];
  const count = (mark: Mark) =>
    kidsIn(mark).length + subagents.filter((s) => subagentMark(s.status) === mark).length;
  const total = kids.length + subagents.length;
  const active = (
    [
      ["failed", tr(count("failed") + " failed", count("failed") + "개 실패")],
      ["running", tr(count("running") + " running", count("running") + "개 실행 중")],
      ["waiting", tr(count("waiting") + " waiting", count("waiting") + "개 대기 중")],
    ] as const
  ).filter(([mark]) => count(mark) > 0);
  const works = work.items && !work.failed ? work.items.length : summary;
  const done = tasks.filter((t) => t.completed || t.status === "completed").length;
  const [, add, del] = (spaces[0]?.key ?? "diff:0:0").split(":").map(Number);

  useEffect(() => {
    if (!shown) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) show("");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [shown]);
  useEffect(() => {
    if (
      (shown === "work" && !works) ||
      (shown === "kids" && !total) ||
      (shown === "tasks" && !tasks.length)
    )
      show("");
  }, [shown, works, total, tasks.length]);

  async function archive(ids: string[]) {
    if (!ids.length || pending) return;
    setPending(true);
    setError("");
    const api = getPaseoClient(hostId);
    const done: string[] = [];
    for (const id of ids) {
      try {
        await api.agents.ref(id).archive();
        done.push(id);
      } catch (reason) {
        setError(String(reason));
      }
    }
    if (done.length) archived(done);
    setPending(false);
  }
  function openSubagent(subagentId: string) {
    show("");
    window.dispatchEvent(
      new CustomEvent("session-deck:open-subagent", {
        detail: { workspaceId: item.workspaceId, agentId: item.ref, subagentId, opened: visit },
      }),
    );
  }
  const pill = (id: "work" | "tasks" | "kids", title: string, content: ReactNode) => (
    <button
      className="sd-pill"
      aria-expanded={shown === id}
      title={title}
      onClick={() => show(shown === id ? "" : id)}
    >
      {content}
    </button>
  );
  const workTitle = tr("Background work", "백그라운드 작업");
  const kidsTitle = tr("Sub-agents", "하위 에이전트");
  const empty = !works && !parent && !tasks.length && !total && !add && !del;

  return (
    <div
      ref={setRoot}
      className={"sd-status" + (dock ? " sd-docked" : "") + (empty ? " sd-empty" : "")}
      style={dock ? { top: dock.top, left: dock.left, right: dock.right } : undefined}
    >
      <div ref={box} className="sd-track">
        <div className="sd-pills">
          {works > 0 &&
            pill(
              "work",
              workTitle,
              <>
                <Dot mark={turn ? "running" : "waiting"} />
                {tr(works + " background", workTitle + " " + works + "개")}
              </>,
            )}
          {parent && (
            <button
              className="sd-pill"
              title={tr("Back to parent agent", "상위 에이전트로 돌아가기")}
              onClick={() => open(parent)}
            >
              ‹ <b>{parent.title}</b>
            </button>
          )}
          {tasks.length > 0 &&
            pill(
              "tasks",
              tr("Tasks", "작업"),
              tr(done + "/" + tasks.length + " tasks", "작업 " + done + "/" + tasks.length + "개"),
            )}
          {total > 0 &&
            pill(
              "kids",
              kidsTitle,
              active.length
                ? active.map(([mark, label]) => (
                    <span key={mark}>
                      <Dot mark={mark} />
                      {label}
                    </span>
                  ))
                : tr(total + " sub-agents", kidsTitle + " " + total + "개"),
            )}
          {(add > 0 || del > 0) && (
            <span className="sd-pill" title={tr("Workspace changes", "워크스페이스 변경량")}>
              <b className="sd-add">+{compact(add)}</b>
              <b className="sd-del">-{compact(del)}</b>
            </span>
          )}
        </div>
        {shown && (
          <div
            className="sd-kids"
            role="dialog"
            style={dock ? { maxHeight: Math.min(440, Math.max(120, dock.top - 16)) } : undefined}
          >
            {shown === "work" && (
              <>
                {(work.failed || !work.items) && (
                  <div className="sd-note" role="status">
                    {work.failed
                      ? tr("Could not load background work", "백그라운드 작업을 불러오지 못했습니다")
                      : tr("Waiting for work details", "작업 세부 정보를 기다리는 중")}
                    {work.failed && (
                      <button onClick={work.retry}>{tr("Retry", "다시 시도")}</button>
                    )}
                  </div>
                )}
                <ul>
                  {work.items?.map((w) => (
                    <WorkRow
                      key={w.id}
                      item={w}
                      live={work.online && !work.failed}
                      stop={() =>
                        getPaseoClient(hostId).agents.ref(item.ref).backgroundWork.stop(w)
                      }
                    />
                  ))}
                </ul>
              </>
            )}
            {shown === "tasks" && (
              <ul>
                {tasks.map((task, index) => (
                  <TaskRow key={task.id ?? index + ":" + task.text} task={task} />
                ))}
              </ul>
            )}
            {shown === "kids" && (
              <>
                {finished.length > 0 && (
                  <button
                    className="sd-kids-head"
                    disabled={pending}
                    onClick={() => void archive(finished.map((k) => k.id))}
                  >
                    🗄 {tr("Archive finished sub-agents", "완료된 하위 에이전트 보관")} (
                    {finished.length})
                  </button>
                )}
                {error && <div role="alert">{error}</div>}
                <ul>
                  {kids.map((k) => (
                    <ChildRow
                      key={k.id}
                      agent={k}
                      open={(child) => {
                        show("");
                        open(child);
                      }}
                      archive={(id) => void archive([id])}
                    />
                  ))}
                  {subagents.map((s) => (
                    <SubagentRow key={s.id} item={s} open={() => openSubagent(s.id)} />
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

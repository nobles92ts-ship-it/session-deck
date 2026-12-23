/// <reference lib="dom" />
import { useEffect, useState, type ReactNode } from "react";
import { HtmlFrame, Markdown } from "@getpaseo/plugin/client/ui";
import { useWorkspace } from "@getpaseo/plugin/client";
import { fileLink, useHostFile, Waiting } from "./video";
import { useLabel } from "./text";

function extension(path: string) {
  return path.split(".").pop()?.toLowerCase() ?? "";
}

// Keyboard events in a sandboxed document never bubble to the deck.
const closeKey = `<script>
window.addEventListener("keydown", function (event) {
  if (!event.isTrusted || event.altKey || event.shiftKey ||
      event.ctrlKey === event.metaKey ||
      (event.code !== "KeyW" && event.key.toLowerCase() !== "w")) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) window.parent.postMessage("session-deck:close-self", "*");
}, true);
</script>`;

/** A chat-linked workspace file shown inside the deck. */
export function FileSession({
  path,
  workspaceId,
  title,
  close,
}: {
  path: string;
  workspaceId: string;
  title: string;
  close(): void;
}) {
  const tr = useLabel();
  const ext = extension(path);
  const image = /^(png|jpe?g|gif|webp|svg)$/.test(ext);
  const pdf = ext === "pdf";
  const { url, error, progress, fail, retry } = useHostFile(
    "file",
    path,
    workspaceId,
  );
  const [text, setText] = useState<string>();
  useEffect(() => {
    setText(undefined);
    if (!url || image || pdf) return;
    let live = true;
    fetch(url)
      .then((response) => response.text())
      .then((value) => live && setText(value))
      .catch((reason) => live && fail(String(reason)));
    return () => {
      live = false;
    };
  }, [url]);
  const ready = url && !error && (image || pdf || text !== undefined);
  if (!ready)
    return (
      <Waiting
        error={error}
        progress={progress}
        retry={retry}
        label={tr("Loading file", "파일 불러오는 중")}
      />
    );
  if (image)
    return (
      <div className="sd-file sd-center">
        <img src={url} alt={title} />
      </div>
    );
  if (pdf) return <iframe className="sd-frame" src={url} title={title} />;
  if (/^html?$/.test(ext))
    return (
      <HtmlFrame
        html={text!.replace(/^(?:\s*<!doctype[^>]*>)?/i, "$&" + closeKey)}
        onMessage={(message) => {
          if (message === "session-deck:close-self") close();
        }}
        fill
        scrollEnabled
      />
    );
  return (
    <div className="sd-file">
      {/^(md|markdown)$/.test(ext) ? (
        <div className="sd-doc">
          <Markdown>{text!}</Markdown>
        </div>
      ) : (
        <pre>{text}</pre>
      )}
    </div>
  );
}


/**
 * Chat Media reads only inside the workspace, so other paths keep Paseo's own handling,
 * as do absolute paths while the workspace directory is unknown.
 */
function inWorkspace(directory: string | null | undefined, path: string) {
  if (!/^([a-z]:)?\//i.test(path)) return !path.split("/").includes("..");
  if (!directory) return false;
  const root = directory.replace(/\\/g, "/").replace(/\/+$/, "");
  return path.toLowerCase().startsWith(root.toLowerCase() + "/");
}

/** Opens chat links to viewable files as deck tabs instead of leaving the deck. */
export function ChatFiles({
  hostId,
  workspaceId,
  open,
  children,
}: {
  hostId: string;
  workspaceId: string;
  open(file: NonNullable<ReturnType<typeof fileLink>>, side: boolean): void;
  children: ReactNode;
}) {
  const directory = useWorkspace(
    { kind: "workspace", hostId, id: workspaceId, key: hostId + ":" + workspaceId },
    (w) => w.directory,
  );
  return (
    <div
      className="sd-body"
      onClickCapture={(event) => {
        const file = fileLink(event);
        if (!file || (!file.video && !inWorkspace(directory, file.path))) return;
        event.preventDefault();
        event.stopPropagation();
        open(file, event.ctrlKey);
      }}
    >
      {children}
    </div>
  );
}

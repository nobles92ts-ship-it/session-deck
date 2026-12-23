/// <reference lib="dom" />
import { useEffect, useState, type MouseEvent } from "react";
import { useLabel } from "./text";

const videoFile = /\.(mp4|m4v|webm)$/i;
// Must stay within the types Paseo Chat Media reads for Session Deck.
const viewableFile =
  /\.(mp4|m4v|webm|png|jpe?g|gif|webp|svg|pdf|html?|md|markdown|txt|log|csv|jsonl?|ya?ml|toml|ini|xml|tsx?|jsx?|mjs|cjs|css|py|sh|ps1|bat|cs|java|go|rs|c|h|cpp|gd|lua|sql)$/i;

export function fileLink(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.shiftKey ||
    event.metaKey
  )
    return;
  const link =
    event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (
    !link?.closest(
      '[data-testid="assistant-message"],[data-testid="user-message"]',
    )
  )
    return;
  const href = link.getAttribute("href") ?? "";
  let path: string;
  try {
    path = decodeURIComponent(href.split(/[?#]/, 1)[0]);
  } catch {
    return;
  }
  path = path
    .replace(/\\/g, "/")
    .replace(/^file:\/\//i, "")
    .replace(/^\/(?=[a-z]:\/)/i, "");
  if (
    path.startsWith("//") ||
    (/^[a-z][\w+.-]*:/i.test(path) && !/^[a-z]:\//i.test(path))
  )
    return;
  if (!viewableFile.test(path)) return;
  return {
    path,
    video: videoFile.test(path),
    title:
      link.textContent?.trim().slice(0, 160) || path.split("/").pop() || path,
  };
}

/** Asks Paseo Chat Media on the file's host for a local URL of the file. */
export function useHostFile(
  kind: "video" | "file",
  path: string,
  workspaceId: string,
) {
  const tr = useLabel();
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const owner = new AbortController();
    let preview: string | undefined;
    let accepted = false;
    setUrl(undefined);
    setError("");
    setProgress("");
    window.dispatchEvent(
      new CustomEvent("session-deck:read-" + kind, {
        detail: {
          path,
          workspaceId,
          signal: owner.signal,
          progress(received: number, total: number) {
            if (!owner.signal.aborted)
              setProgress(
                (received / 1048576).toFixed(1) +
                  " / " +
                  (total / 1048576).toFixed(1) +
                  " MiB",
              );
          },
          accept(load: Promise<string | undefined>) {
            void load
              .then((result) => {
                if (!result) return;
                if (owner.signal.aborted || preview)
                  URL.revokeObjectURL(result);
                else {
                  preview = result;
                  setUrl(result);
                  setError("");
                }
              })
              .catch((reason) => {
                if (!owner.signal.aborted && !preview)
                  setError(
                    reason instanceof Error ? reason.message : String(reason),
                  );
              });
            accepted = true;
          },
        },
      }),
    );
    if (!accepted)
      setError(
        kind === "video"
          ? tr(
              "Connect the video host and enable Paseo Chat Media.",
              "영상이 있는 PC를 연결하고 Paseo 채팅 미디어를 켜 주세요.",
            )
          : tr(
              "Connect the file's host and enable Paseo Chat Media.",
              "파일이 있는 PC를 연결하고 Paseo 채팅 미디어를 켜 주세요.",
            ),
      );
    return () => {
      owner.abort();
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [kind, path, workspaceId, attempt]);
  return {
    url,
    error,
    progress,
    fail: setError,
    retry: () => retry((value) => value + 1),
  };
}

export function Waiting({
  error,
  progress,
  retry,
  label,
}: {
  error: string;
  progress: string;
  retry(): void;
  label: string;
}) {
  const tr = useLabel();
  return (
    <div className="sd-center">
      {error ? (
        <div role="alert">
          {error}
          <button onClick={retry}>{tr("Retry", "다시 시도")}</button>
        </div>
      ) : (
        <span role="status">
          {label} {progress}
        </span>
      )}
    </div>
  );
}

export function VideoSession({
  path,
  workspaceId,
  title,
}: {
  path: string;
  workspaceId: string;
  title: string;
}) {
  const tr = useLabel();
  const { url, error, progress, fail, retry } = useHostFile(
    "video",
    path,
    workspaceId,
  );
  return url && !error ? (
    <video
      src={url}
      controls
      playsInline
      preload="metadata"
      aria-label={title}
      onError={() =>
        fail(
          tr(
            "This video could not be played.",
            "이 영상을 재생할 수 없습니다.",
          ),
        )
      }
      style={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        objectFit: "contain",
        background: "#101010",
      }}
    />
  ) : (
    <Waiting
      error={error}
      progress={progress}
      retry={retry}
      label={tr("Loading video", "영상 불러오는 중")}
    />
  );
}

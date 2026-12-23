/// <reference lib="dom" />
import { useEffect, useRef, useState } from "react";
import { openExternalUrl } from "@getpaseo/plugin/client";

export function webAddress(input: string) {
  const raw = input.trim();
  if (!raw || /[\s\\]/.test(raw)) return;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : "https://" + raw);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.href;
  } catch { /* invalid address */ }
}

type Guest = HTMLElement & {
  getURL(): string;
  canGoBack(): boolean;
  canGoForward(): boolean;
  goBack(): void;
  goForward(): void;
  reload(): void;
};

export function DeckBrowser({ initial, ko }: { initial: string; ko: boolean }) {
  const slot = useRef<HTMLDivElement>(null);
  const guest = useRef<Guest | null>(null);
  const [address, setAddress] = useState(initial);
  const [failed, fail] = useState(false);
  const [history, setHistory] = useState([false, false]);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const url = webAddress(initial);
    if (!url || !slot.current) { fail(true); return; }
    const el = document.createElement("webview") as Guest;
    if (typeof el.getURL !== "function") { fail(true); return; }
    guest.current = el;
    el.style.cssText = "display:flex;flex:1;min-width:0;min-height:0;width:100%;height:100%";
    el.setAttribute("partition", "persist:paseo-browser");
    const update = () => {
      const next = webAddress(el.getURL());
      if (next) setAddress(next);
      setHistory([el.canGoBack(), el.canGoForward()]);
    };
    el.addEventListener("did-navigate", update);
    el.addEventListener("did-navigate-in-page", update);
    el.addEventListener("did-start-loading", () => fail(false));
    el.addEventListener("did-fail-load", (event) => {
      const e = event as Event & { isMainFrame: boolean; errorCode: number };
      if (e.isMainFrame && e.errorCode !== -3) fail(true);
    });
    el.addEventListener("render-process-gone", () => fail(true));
    el.setAttribute("src", url);
    slot.current.appendChild(el);
    return () => { guest.current = null; el.remove(); };
  }, [initial, attempt]);
  const target = webAddress(address);
  return (
    <div className="sd-body">
      <form className="sd-bar" onSubmit={(e) => {
        e.preventDefault();
        if (target) guest.current?.setAttribute("src", target);
      }}>
        <button type="button" title={ko ? "뒤로" : "Back"} disabled={!history[0]} onClick={() => guest.current?.goBack()}>←</button>
        <button type="button" title={ko ? "앞으로" : "Forward"} disabled={!history[1]} onClick={() => guest.current?.goForward()}>→</button>
        <button type="button" title={ko ? "새로고침" : "Reload"} onClick={() => failed ? retry(n => n + 1) : guest.current?.reload()}>↻</button>
        <input aria-label={ko ? "웹 주소" : "Web address"} style={{flex:1,minWidth:0}} value={address} onChange={e => setAddress(e.target.value)} />
        <button disabled={!target}>{ko ? "이동" : "Go"}</button>
        <button type="button" disabled={!target} title={ko ? "기본 브라우저에서 열기" : "Open externally"} onClick={() => target && void openExternalUrl(target)}>↗</button>
      </form>
      {failed && <div role="alert">{ko ? "페이지를 열 수 없습니다. 새로고침하거나 외부 브라우저를 이용하세요." : "Page unavailable. Reload or open externally."}</div>}
      <div ref={slot} className="sd-body" />
    </div>
  );
}

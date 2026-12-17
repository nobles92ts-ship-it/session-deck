export const css = `
.sd-root,.sd-body{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;flex:1 1 0%;overflow:hidden}
.sd-root{font:13px/1.45 system-ui,sans-serif;color:var(--fg);background:var(--bg);--wash:color-mix(in srgb,var(--bg) 55%,transparent);isolation:isolate}
.sd-bar,.sd-scroll,.sd-line,.sd-shade header{display:flex;align-items:center;gap:4px}
.sd-bar{height:34px;flex:none;padding-inline:5px;border-bottom:1px solid var(--line);gap:1px}
.sd-top{height:41px;background:color-mix(in srgb,var(--sel) 35%,var(--bg))}
.sd-scroll{height:100%;flex:1;overflow:auto;scrollbar-width:thin;gap:0}
.sd-bar[data-focus=true]{box-shadow:inset 0 -1px var(--hi)}
.sd-bar button,.sd-center button,.sd-shade button,.sd-error{border:0;background:none;color:inherit;cursor:pointer;font:inherit;border-radius:5px;padding:6px 7px;white-space:nowrap;display:flex;align-items:center;gap:6px}
.sd-scroll button{height:100%;border-radius:0;max-width:215px;padding-inline:11px;flex:none}
.sd-scroll img{height:18px;width:18px;object-fit:contain}
.sd-scroll span{overflow:hidden;text-overflow:ellipsis}
.sd-scroll small,.sd-shade small{color:var(--muted)}
.sd-bar button:hover,.sd-center button:hover,.sd-shade button:hover,.sd-bar button[aria-pressed=true],.sd-shade button[aria-pressed=true]{background:var(--sel)}
.sd-bar button[aria-pressed=true]{box-shadow:inset 0 -2px var(--hi);font-weight:600}
.sd-scroll button:active{cursor:grabbing}
.sd-spin,.sd-dot{display:inline-block;flex:none;border-radius:100%;width:8px;height:8px;background:#ed4654}
.sd-spin{width:11px;height:11px;background:none;border:2px solid var(--line);border-top-color:var(--hi);border-right-color:var(--hi);animation:sd-rotate .85s linear infinite}
@keyframes sd-rotate{to{transform:rotate(360deg)}}
.sd-status{display:flex;gap:6px;flex:none;padding:4px 8px;border-bottom:1px solid var(--line);font-size:12px}
.sd-status span{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:2px 10px}
.sd-add{color:#2da44e;font-weight:500}
.sd-del{color:#e64444;font-weight:500}
.sd-divider{flex:none;touch-action:none;background:linear-gradient(90deg,transparent 40%,var(--line) 40% 60%,transparent 60%)}
.sd-divider.row{width:7px;cursor:col-resize}
.sd-divider.col{height:7px;cursor:row-resize;background:linear-gradient(transparent 40%,var(--line) 40% 60%,transparent 60%)}
.sd-divider:hover,.sd-divider:focus{background:var(--hi)}
.sd-center{display:grid;place-items:center;flex:1;color:var(--muted)}
.sd-drop,.sd-tint,.sd-shade{position:absolute;inset:0;z-index:10}
.sd-drop{display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 2fr 1fr;gap:5px;padding:5px;background:var(--wash)}
.sd-drop div{display:grid;place-items:center;background:var(--bg);border:1px dashed var(--hi);border-radius:9px}
.sd-drop div:first-child,.sd-drop div:last-child{grid-column:span 3}
.sd-drop div:hover,.sd-shade .sd-apply{background:var(--hi);color:var(--ink)}
.sd-tint{pointer-events:none;opacity:.12;background-size:cover;background-position:center}
.sd-shade{display:grid;place-items:center;background:#0005;z-index:20;padding:16px}
.sd-shade section{width:min(480px,92vw);max-height:85vh;border-radius:14px;border:1px solid var(--line);background:var(--bg);box-shadow:0 12px 60px #0002;display:flex;flex-direction:column;gap:14px;overflow:auto;padding:20px}
.sd-shade header{justify-content:space-between;font-size:15px}
.sd-shade input,.sd-shade select{color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:9px;font:inherit;min-width:0}
.sd-shade label{display:grid;gap:5px}
.sd-line{flex-wrap:wrap;gap:6px}
.sd-results{overflow:auto;min-height:110px}
.sd-results button{width:100%;align-items:flex-start;white-space:normal;text-align:left;flex-direction:column;gap:2px;padding:10px}
.sd-error{position:absolute;bottom:8px;left:8px;background:var(--bg);color:#e64444;z-index:30}
`;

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
.sd-status{position:relative;flex:none;padding:4px 8px;border-bottom:1px solid var(--line);font-size:12px}
.sd-status.sd-empty{display:none}
.sd-status.sd-docked{position:absolute;z-index:12;height:0;padding:0;border:0}
.sd-docked .sd-track{position:absolute;inset:0 0 auto}
.sd-docked~* [data-chat-rail-lane="true"]:has(textarea){padding-top:42px}
.sd-pills{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.sd-wait{flex:none;width:11px;height:11px;border-radius:100%;border:2px dotted #2f80d0}
.sd-status .sd-pill{display:flex;flex:none;align-items:center;gap:8px;min-height:32px;border:1px solid var(--line);border-radius:16px;padding:4px 12px;font:inherit;font-size:13px;color:var(--muted);background:var(--bg);white-space:nowrap}
.sd-status button{cursor:pointer;font:inherit;color:inherit}
.sd-pill span{display:flex;align-items:center;gap:6px}
.sd-pill b{font-weight:500;max-width:220px;overflow:hidden;text-overflow:ellipsis}
.sd-status button.sd-pill:hover,.sd-status .sd-pill[aria-expanded=true]{background:var(--sel);color:var(--fg)}
.sd-done{background:var(--hi)}
.sd-err{background:#e64444}
.sd-kids{position:absolute;left:0;top:calc(100% + 8px);z-index:30;box-sizing:border-box;width:max-content;min-width:280px;max-width:min(620px,100%);max-height:60vh;overflow:auto;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:6px}
.sd-docked .sd-kids{top:auto;bottom:calc(100% + 12px)}
.sd-work{gap:12px;padding:6px 8px}
.sd-work span{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.sd-work b{font-weight:500;overflow-wrap:anywhere}
.sd-work code{font:12px/1.5 ui-monospace,Consolas,monospace;color:var(--muted);white-space:pre-wrap;overflow-wrap:anywhere}
.sd-work small,.sd-note{color:var(--muted)}
.sd-work button,.sd-note button{flex:none;border:1px solid var(--line);border-radius:7px;padding:5px 11px;background:none;color:inherit;font:inherit}
.sd-work button:hover,.sd-note button:hover{background:var(--sel)}
.sd-note{display:flex;align-items:center;gap:10px;padding:6px 8px}
.sd-task{gap:8px;padding:4px 8px;color:var(--muted)}
.sd-task i{font-style:normal}
.sd-task-on,.sd-task-on i{color:var(--fg)}
.sd-task-done{opacity:.6;text-decoration:line-through}
.sd-status .sd-spin{border-top-color:#2f80d0;border-right-color:#2f80d0}
.sd-status .sd-done{background:var(--muted);opacity:.45}
.sd-kids ul{list-style:none;margin:0;padding:0}
.sd-kids li{display:flex;align-items:center}
.sd-kids-head{width:100%;text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);margin-bottom:4px}
.sd-kids-head:disabled{opacity:.5}
.sd-child,.sd-x,.sd-kids-head{border:0;background:none}
.sd-child{flex:1;display:flex;align-items:center;gap:8px;text-align:left;padding:5px 8px;border-radius:6px;min-width:0}
.sd-child:hover,.sd-x:hover{background:var(--sel)}
.sd-child span{display:flex;flex-direction:column;min-width:0}
.sd-child b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-child small{color:var(--muted)}
.sd-x{flex:none;padding:2px 8px;border-radius:6px;color:var(--muted)}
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
.sd-file{flex:1;min-height:0;overflow:auto}
.sd-file pre{margin:0;padding:12px 14px;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre;tab-size:2}
.sd-file img{max-width:100%;max-height:100%;object-fit:contain}
.sd-doc{padding:14px 18px;max-width:900px}
.sd-frame{flex:1;width:100%;min-height:0;border:0;background:#fff}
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

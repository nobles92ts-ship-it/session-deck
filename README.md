# Session Deck

Group Paseo chats from different workspaces and hosts into one view. Keep a deck for each project, drag sessions to split the screen, and see when a session is running or needs attention, with running counts and workspace changes (+added −removed) above each chat.

[English guide](OVERVIEW.md) · [한국어 사용법](OVERVIEW.ko.md)

![Adding a session from a connected host in Session Deck](assets/add-session.png)

The screenshot shows the plugin with English sample data. Conversations are omitted for privacy.

## Install from GitHub

Use Paseo 0.21.3 or later on desktop or web. Run this command on the host where you want to store your layouts. Review the source before installation. Paseo plugins run as trusted code.

```sh
paseo plugin add git:nobles92ts-ship-it/session-deck --ref v0.2.2
```

Open **Session Deck** in the sidebar. Click **+** in a session strip and select a connected session. To share layouts across your clients, connect them to the same installation. Other people should install their own copy on their own host.

| Action | Default |
| --- | --- |
| Switch decks | Ctrl + 1 through 9 |
| Switch sessions in layout order | Alt + 1 through 9 |
| Change bindings | Settings → Shortcuts |
| Split a view | Drag a session to an edge |
| Move a session | Drop on a deck name or the center of a view |
| Adjust width or height | Drag a divider or double-click to reset |
| Edit a name, icon or background | Click the pencil |

## Scope

Start a new session from **+ → New session** by choosing a workspace, provider and model. Create worktrees in Paseo before adding them to a deck. Sidebar plugins must provide a compatible adapter to appear in the picker. No third-party plugins or adapters are bundled. Layouts and images are stored on the plugin host. Renaming a session changes only its name in the deck, not the workspace in Paseo. The help button opens AI Tryed in your browser.

## Install in Korean

Paseo 0.21.3 이상에서 위 명령을 실행하세요. 왼쪽 **Session Deck**을 열고 세션 줄의 **＋ → 덱에 추가**에서 원하는 세션을 고릅니다. 덱과 세션 전환 키는 **설정 → 단축키**에서 변경할 수 있습니다. 사이드 플러그인은 연동을 지원할 때만 목록에 표시됩니다.

## Development

Run `npm ci --ignore-scripts` and `npm run typecheck`. The plugin uses the Paseo SDK and host-provided runtime libraries. No external service account is required by the plugin.
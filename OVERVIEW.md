# Session Deck

Put several chats on one screen and group them into decks. A deck works like a folder: open "Website" and all of its chats appear together, even when they run on different computers.

## Three words to know

- **Session**: one chat with an agent.
- **Deck**: a group of sessions. Switch decks at the top.
- **View**: one part of a split screen. A view can hold several sessions as tabs.

## Get started

1. Open Session Deck in the sidebar.
2. Press + beside the deck names to make a deck.
3. Press + on the session strip to add a chat you already have, or start a new one by picking a project folder, provider and model.
4. Drag a session to an edge to split the screen, or drop it on another deck to move it there.

## Everyday use

- **Status**: a spinning ring means working. A red dot means finished but unread, or waiting for your answer.
- **Names**: a session in a deck has the same name as its chat in the Paseo sidebar and its tab. Rename it in one place and the others follow. Deck names are separate; you choose them yourself. When several sessions share a workspace, the first one follows the sidebar and the others keep their own tab names.
- **Bigger view**: press the diagonal arrow to expand a view and press it again to go back.
- **Looks**: press the pencil to change the name, color, icon or background. PNG, JPEG and WebP images up to 10 MB are resized before they are saved.
- **Closing**: closing a session here removes only its shortcut. The chat stays in Paseo.
- **Shortcuts**: Ctrl+1 to Ctrl+9 switch decks and Alt+1 to Alt+9 switch sessions. Change them in Paseo Settings under Shortcuts.

## Good to know

- Requires Paseo 0.21.3 or newer on desktop or web. The mobile app is not supported.
- Install Session Deck on one computer and connect your others to it, so every screen shows the same decks. Chats on the other computers need the small helper plugin described in the README for renaming tabs and listing subagents.
- Connected computers must be online. On web, use HTTPS or localhost.
- Up to 10 recent chats stay loaded for 10 minutes while you switch decks. Leaving the Session Deck screen unloads them, so their images load again when you return.
- Videos linked in a chat need a connected Paseo Chat Media plugin. Other sidebar plugins appear only when they support Session Deck.

## Your data

Deck names, session and computer references, titles and your images are saved in this plugin's settings on the computer where it is installed. People who can open those settings can see them. Chats are shown with Paseo's own chat view; Session Deck does not copy messages or login credentials. To rename a tab, the plugin runs Paseo's own command-line tool on the computer that hosts the chat. The subagent list is read from Paseo's local database file on that computer.

[Easy step-by-step guide with pictures](https://aitryed.com/en/built/session-deck/)

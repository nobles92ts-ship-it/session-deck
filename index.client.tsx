import type {
  PluginClientContext,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import activateHost from "./client/host";
import { SessionDeckLogo } from "./client/logo";
import { NameSync } from "./client/names";
import { Screen } from "./client/screen";
function Row({ currentScreen, openScreen, host }: PluginSidebarItemProps) {
  return (
    <>
      <NameSync host={host.id} />
      <SidebarRow
        icon={SessionDeckLogo}
        active={currentScreen?.screenId === "deck"}
        onPress={() => openScreen({ screenId: "deck" })}
      />
    </>
  );
}
export default function activate(client: PluginClientContext) {
  client.addScreen({ id: "deck", title: "Session Deck", Component: Screen });
  client.addSidebarHeaderItem({
    id: "deck",
    title: "Session Deck",
    Component: Row,
  });
  client.addAction({
    id: "session.close",
    title: "Session Deck · Close current session",
    context: "global",
  });
  client.addKeybinding({
    action: "session.close",
    combo: "Mod+W",
    when: { scope: "deck" },
  });
  for (let n = 1; n <= 9; n++) {
    client.addAction({
      id: "deck." + n,
      title: "Session Deck · Deck " + n,
      context: "global",
      run: (ctx) =>
        ctx.openScreen({ screenId: "deck", params: { deck: String(n) } }),
    });
    client.addKeybinding({ action: "deck." + n, combo: "Ctrl+" + n });
    client.addAction({
      id: "session." + n,
      title: "Session Deck · Session " + n,
      context: "global",
    });
    client.addKeybinding({
      action: "session." + n,
      combo: "Alt+" + n,
      when: { scope: "deck" },
    });
  }
  return activateHost(client);
}

import type { PluginServerContext } from "@getpaseo/plugin/server";
import activateHost from "./server/host";
import { collection } from "./shared/preferences";

export default function activate(server: PluginServerContext) {
  server.registerSettings(collection);
  return activateHost(server);
}

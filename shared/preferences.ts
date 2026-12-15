import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { library } from "./layout";

export const collection = defineSettings({
  id: "collection",
  version: 1,
  scope: "host",
  schema: z.object({ boards: library.nullable().default(null) }),
});

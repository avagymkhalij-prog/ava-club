import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  buildCommand: "node_modules/.bin/next build",
  ...defineCloudflareConfig({}),
};
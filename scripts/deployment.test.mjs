import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("production leaves the custom domain in Cloudflare and disables workers.dev", () => {
  const file = new URL("../wrangler.jsonc", import.meta.url);
  const config = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal("route" in config, false);
  assert.equal("routes" in config, false);
});

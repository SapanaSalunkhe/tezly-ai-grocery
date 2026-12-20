import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const port = 3217;
const base = "http://127.0.0.1:" + port;
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const server = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: ["ignore", "pipe", "pipe"] });
let output = "";
server.stdout.on("data", (chunk) => { output += chunk; });
server.stderr.on("data", (chunk) => { output += chunk; });
let cookie = "";

async function request(path, body) {
  return fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function main() {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error("Server stopped: " + output);
    try { if ((await request("/api/health")).ok) { ready = true; break; } } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert(ready, "Server did not start: " + output);
  const location = await request("/api/location", { lat: 17.4401, lng: 78.3489, label: "Gachibowli" });
  assert.equal(location.status, 200);
  assert.equal((await location.json()).serviceable, true);
  cookie = location.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  assert(cookie, "Location cookie missing");
  for (const path of ["/", "/login", "/cn/dairy-bread-and-eggs/2", "/p/1", "/s?q=milk", "/checkout"]) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    console.log("PASS", path);
  }
  const search = await request("/api/search?q=milk");
  assert.equal(search.status, 200);
  assert((await search.json()).cards.length > 0, "Search returned no products");
  const price = await request("/api/cart/price", { lines: [{ variantId: 1, qty: 2 }] });
  assert.equal(price.status, 200);
  assert.equal((await price.json()).bill.lines.length, 1);
  console.log("PASS search and cart pricing");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => server.kill());

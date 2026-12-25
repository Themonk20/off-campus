import { existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const secret = process.env.SEND_WORKER_SECRET;
const origin = process.env.SEND_WORKER_URL || process.env.APP_BASE_URL;
if (!origin || !secret || secret.length < 32) {
  console.error("Set SEND_WORKER_SECRET and SEND_WORKER_URL or APP_BASE_URL.");
  process.exit(1);
}
const endpoint = new URL("/api/internal/send-worker", origin);
let stop = false;
process.on("SIGTERM", () => { stop = true; });
process.on("SIGINT", () => { stop = true; });

console.log("Background send worker started.");
while (!stop) {
  let delay = 2500;
  try {
    const response = await fetch(endpoint, {
      method: "POST", headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(65000), redirect: "error",
    });
    if (response.status === 401) {
      console.error("Worker authorization failed. Check SEND_WORKER_SECRET.");
      process.exitCode = 1;
      break;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if ((await response.json()).processed) delay = 1000;
  } catch (error) {
    console.error("Send worker could not reach or complete a queue tick:", error instanceof Error ? error.message : "unknown error");
    delay = 5000;
  }
  if (!stop) await sleep(delay);
}

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config.js";
import { getCrm } from "../db/crm.js";
import { allowRequest, handleChatBody } from "./handler.js";

const publicDir = fileURLToPath(new URL("../../public", import.meta.url));
const config = loadConfig();
getCrm(config.crmDbPath);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".gif": "image/gif",
};

function clientIp(header: string | string[] | undefined, fallback: string): string {
  if (typeof header === "string" && header.trim()) return header.split(",")[0]!.trim();
  return fallback;
}

async function readBody(req: import("node:http").IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

    if (req.method === "GET" && url.pathname === "/api/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, stubMode: true, accounts: getCrm().listAccounts().length }));
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
      const ip = clientIp(req.headers["x-forwarded-for"], req.socket.remoteAddress ?? "local");
      if (!allowRequest(ip)) {
        res.writeHead(429, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Too many requests. Wait a minute and try again." }));
        return;
      }
      const body = await readBody(req);
      const result = await handleChatBody(body);
      res.writeHead(result.status, { "content-type": "application/json" });
      res.end(JSON.stringify(result.payload));
      return;
    }

    if (req.method !== "GET") {
      res.writeHead(405);
      res.end("Method not allowed");
      return;
    }

    const relative = url.pathname === "/" ? "/index.html" : url.pathname;
    const safe = normalize(relative).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(publicDir, safe);
    if (!filePath.startsWith(publicDir)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const data = await readFile(filePath);
    res.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
    res.end(data);
  } catch (error) {
    const missing = error instanceof Error && "code" in error && (error as NodeJS.ErrnoException).code === "ENOENT";
    res.writeHead(missing ? 404 : 500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: missing ? "Not found" : "Server error" }));
  }
});

server.listen(config.port, "0.0.0.0", () => {
  console.log(`Lumen Desk demo listening on http://127.0.0.1:${config.port}`);
});

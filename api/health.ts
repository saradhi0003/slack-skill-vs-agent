import type { IncomingMessage, ServerResponse } from "node:http";
import { getCrm } from "../src/db/crm.js";

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const crm = getCrm();
  res.statusCode = 200;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ ok: true, stubMode: true, accounts: crm.listAccounts().length }));
}

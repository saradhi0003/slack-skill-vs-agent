import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { openCrm } from "./crm.js";

const path = process.env.CRM_DB_PATH && process.env.CRM_DB_PATH !== ":memory:"
  ? process.env.CRM_DB_PATH
  : "data/crm.sqlite";

mkdirSync(dirname(path), { recursive: true });
const crm = openCrm(path);
console.log(`Seeded ${crm.listAccounts().length} accounts into ${path}`);
crm.close();

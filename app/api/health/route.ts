import { NextResponse } from "next/server";
import { getCrm } from "../../../src/db/crm";

export function GET() {
  const crm = getCrm();
  return NextResponse.json({ ok: true, stubMode: true, accounts: crm.listAccounts().length });
}

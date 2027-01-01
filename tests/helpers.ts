import { resetCrmForTests } from "../src/db/crm.js";

export function freshCrm() {
  process.env.STUB_MODE = "true";
  delete process.env.ANTHROPIC_API_KEY;
  return resetCrmForTests(":memory:");
}

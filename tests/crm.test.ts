import { describe, expect, it } from "vitest";
import { openCrm } from "../src/db/crm.js";

describe("synthetic CRM", () => {
  it("seeds fictional accounts, contacts, and deals", () => {
    const crm = openCrm(":memory:");
    expect(crm.listAccounts()).toHaveLength(8);
    expect(crm.contactsFor("acc_brightwell").every((contact) => contact.email.endsWith("@brightwell.example.test") || contact.email.includes(".example.test"))).toBe(true);
    expect(crm.openDeals().every((deal) => deal.stage !== "Closed Won" && deal.stage !== "Closed Lost")).toBe(true);
    expect(crm.stalledDeals().length).toBeGreaterThan(0);
    crm.close();
  });

  it("finds accounts mentioned in free text", () => {
    const crm = openCrm(":memory:");
    const found = crm.findAccountsInText("Compare Brightwell Logistics and Northstar Freight");
    expect(found.map((account) => account.name)).toEqual(
      expect.arrayContaining(["Brightwell Logistics", "Northstar Freight"]),
    );
    crm.close();
  });

  it("uses bound parameters for account lookup", () => {
    const crm = openCrm(":memory:");
    expect(crm.getAccountByName("Brightwell Logistics' OR 1=1 --")).toBeUndefined();
    expect(crm.getAccountByName("Brightwell Logistics")?.id).toBe("acc_brightwell");
    crm.close();
  });
});

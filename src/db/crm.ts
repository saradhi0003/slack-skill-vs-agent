import { DatabaseSync } from "node:sqlite";
import { ACCOUNTS, CONTACTS, DEALS } from "./seed.js";
import type { Account, Contact, Deal } from "../types.js";

export interface CrmStore {
  db: DatabaseSync;
  listAccounts(): Account[];
  getAccountByName(name: string): Account | undefined;
  findAccountsInText(text: string): Account[];
  contactsFor(accountId: string): Contact[];
  dealsFor(accountId?: string): Deal[];
  openDeals(accountId?: string): Deal[];
  stalledDeals(): Deal[];
  close(): void;
}

function rowToAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    name: String(row.name),
    industry: String(row.industry),
    owner: String(row.owner),
    health: row.health as Account["health"],
    arrUsd: Number(row.arr_usd),
    renewalDate: String(row.renewal_date),
    lastActivity: String(row.last_activity),
    notes: String(row.notes),
  };
}

function rowToContact(row: Record<string, unknown>): Contact {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    name: String(row.name),
    title: String(row.title),
    email: String(row.email),
  };
}

function rowToDeal(row: Record<string, unknown>): Deal {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    name: String(row.name),
    stage: row.stage as Deal["stage"],
    amountUsd: Number(row.amount_usd),
    closeDate: String(row.close_date),
    owner: String(row.owner),
    stalled: Boolean(row.stalled),
    nextStep: String(row.next_step),
  };
}

export function openCrm(path = ":memory:"): CrmStore {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      industry TEXT NOT NULL,
      owner TEXT NOT NULL,
      health TEXT NOT NULL,
      arr_usd INTEGER NOT NULL,
      renewal_date TEXT NOT NULL,
      last_activity TEXT NOT NULL,
      notes TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      email TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES accounts(id),
      name TEXT NOT NULL,
      stage TEXT NOT NULL,
      amount_usd INTEGER NOT NULL,
      close_date TEXT NOT NULL,
      owner TEXT NOT NULL,
      stalled INTEGER NOT NULL,
      next_step TEXT NOT NULL
    );
  `);

  const accountCount = db.prepare("SELECT COUNT(*) AS n FROM accounts").get() as { n: number };
  if (accountCount.n === 0) {
    const insertAccount = db.prepare(`
      INSERT INTO accounts (id, name, industry, owner, health, arr_usd, renewal_date, last_activity, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertContact = db.prepare(`
      INSERT INTO contacts (id, account_id, name, title, email)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertDeal = db.prepare(`
      INSERT INTO deals (id, account_id, name, stage, amount_usd, close_date, owner, stalled, next_step)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec("BEGIN");
    try {
      for (const account of ACCOUNTS) {
        insertAccount.run(
          account.id,
          account.name,
          account.industry,
          account.owner,
          account.health,
          account.arrUsd,
          account.renewalDate,
          account.lastActivity,
          account.notes,
        );
      }
      for (const contact of CONTACTS) {
        insertContact.run(contact.id, contact.accountId, contact.name, contact.title, contact.email);
      }
      for (const deal of DEALS) {
        insertDeal.run(
          deal.id,
          deal.accountId,
          deal.name,
          deal.stage,
          deal.amountUsd,
          deal.closeDate,
          deal.owner,
          deal.stalled ? 1 : 0,
          deal.nextStep,
        );
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const listAccountsStmt = db.prepare("SELECT * FROM accounts ORDER BY name");
  const getAccountStmt = db.prepare("SELECT * FROM accounts WHERE lower(name) = lower(?)");
  const contactsStmt = db.prepare("SELECT * FROM contacts WHERE account_id = ? ORDER BY name");
  const dealsStmt = db.prepare("SELECT * FROM deals ORDER BY close_date");
  const dealsForAccountStmt = db.prepare("SELECT * FROM deals WHERE account_id = ? ORDER BY close_date");
  const openDealsStmt = db.prepare(
    "SELECT * FROM deals WHERE stage NOT IN ('Closed Won', 'Closed Lost') ORDER BY close_date",
  );
  const openDealsForAccountStmt = db.prepare(
    "SELECT * FROM deals WHERE account_id = ? AND stage NOT IN ('Closed Won', 'Closed Lost') ORDER BY close_date",
  );
  const stalledStmt = db.prepare(
    "SELECT * FROM deals WHERE stalled = 1 AND stage NOT IN ('Closed Won', 'Closed Lost') ORDER BY amount_usd DESC",
  );

  return {
    db,
    listAccounts() {
      return (listAccountsStmt.all() as Record<string, unknown>[]).map(rowToAccount);
    },
    getAccountByName(name: string) {
      const row = getAccountStmt.get(name) as Record<string, unknown> | undefined;
      return row ? rowToAccount(row) : undefined;
    },
    findAccountsInText(text: string) {
      const haystack = text.toLowerCase();
      return this.listAccounts()
        .filter((account) => haystack.includes(account.name.toLowerCase()))
        .sort((a, b) => b.name.length - a.name.length);
    },
    contactsFor(accountId: string) {
      return (contactsStmt.all(accountId) as Record<string, unknown>[]).map(rowToContact);
    },
    dealsFor(accountId?: string) {
      const rows = accountId
        ? (dealsForAccountStmt.all(accountId) as Record<string, unknown>[])
        : (dealsStmt.all() as Record<string, unknown>[]);
      return rows.map(rowToDeal);
    },
    openDeals(accountId?: string) {
      const rows = accountId
        ? (openDealsForAccountStmt.all(accountId) as Record<string, unknown>[])
        : (openDealsStmt.all() as Record<string, unknown>[]);
      return rows.map(rowToDeal);
    },
    stalledDeals() {
      return (stalledStmt.all() as Record<string, unknown>[]).map(rowToDeal);
    },
    close() {
      db.close();
    },
  };
}

let shared: CrmStore | undefined;

export function getCrm(path = ":memory:"): CrmStore {
  if (!shared) shared = openCrm(path);
  return shared;
}

export function resetCrmForTests(path = ":memory:"): CrmStore {
  shared?.close();
  shared = openCrm(path);
  return shared;
}

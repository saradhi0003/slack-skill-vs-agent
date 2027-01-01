import type { CrmStore } from "../db/crm.js";
import { formatUsd } from "../money.js";
import type { Account } from "../types.js";

export function resolveAccount(crm: CrmStore, text: string): Account | undefined {
  const named = crm.findAccountsInText(text);
  if (named[0]) return named[0];

  const stripped = text
    .replace(/account summary( for)?/gi, "")
    .replace(/summar(y|ize|ise)( the)?( account)?/gi, "")
    .replace(/tell me about/gi, "")
    .replace(/status of/gi, "")
    .replace(/what(?:'s| is) going on with/gi, "")
    .replace(/[?!.]/g, "")
    .trim();

  if (!stripped) return undefined;
  return crm.getAccountByName(stripped) ?? crm.listAccounts().find((account) =>
    account.name.toLowerCase().includes(stripped.toLowerCase()),
  );
}

export function runAccountSummarySkill(crm: CrmStore, text: string): string {
  const account = resolveAccount(crm, text);
  if (!account) {
    const names = crm.listAccounts().map((item) => item.name).join(", ");
    return `I could not match an account in that request. Known accounts: ${names}.`;
  }

  const contacts = crm.contactsFor(account.id);
  const open = crm.openDeals(account.id);
  const contactLines = contacts
    .map((contact) => `• ${contact.name}, ${contact.title} (${contact.email})`)
    .join("\n");
  const dealLines = open.length
    ? open
        .map(
          (deal) =>
            `• ${deal.name} — ${deal.stage}, ${formatUsd(deal.amountUsd)}, close ${deal.closeDate}${deal.stalled ? " · stalled" : ""}`,
        )
        .join("\n")
    : "• No open deals";

  return [
    `*Account summary · ${account.name}*`,
    `Industry: ${account.industry} · Owner: ${account.owner} · Health: ${account.health.replace("_", " ")}`,
    `ARR: ${formatUsd(account.arrUsd)} · Renewal: ${account.renewalDate} · Last activity: ${account.lastActivity}`,
    "",
    "*Contacts*",
    contactLines,
    "",
    "*Open deals*",
    dealLines,
    "",
    `Notes: ${account.notes}`,
  ].join("\n");
}

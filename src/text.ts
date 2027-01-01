const MAX_MESSAGE_LENGTH = 500;

export function normalizeMessage(raw: string): string {
  return raw
    .replace(/<@[^>]+>/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_MESSAGE_LENGTH);
}

export function isHelpOrGreeting(text: string): boolean {
  return /^(hi|hello|hey|help|start)([!.\s]*)$/i.test(text)
    || /^(what can you do|how do you work)\??$/i.test(text);
}

export type TelegramAllowlistConfig = {
  allowedTelegramUserIds?: unknown;
  allowedTelegramChatIds?: unknown;
  enableCommands?: unknown;
  enableInbound?: unknown;
};

export type TelegramAllowlistUpdate = {
  update_id: number;
  message?: {
    from?: { id: number };
    chat: { id: number };
  };
  callback_query?: {
    from: { id: number };
    message?: {
      chat: { id: number };
    };
  };
};

function normalizeAllowlist(values: unknown): Set<string> {
  if (!Array.isArray(values)) return new Set();
  return new Set(
    values
      .map((value) => String(value).trim())
      .filter((value) => value.length > 0),
  );
}

export function validateTelegramAllowlists(config: TelegramAllowlistConfig): string[] {
  const errors: string[] = [];
  for (const key of ["allowedTelegramUserIds", "allowedTelegramChatIds"] as const) {
    const value = config[key];
    if (value === undefined) continue;
    const pattern = key === "allowedTelegramUserIds" ? /^[1-9][0-9]{0,15}$/ : /^-?[1-9][0-9]{0,15}$/;
    if (Array.isArray(value) && value.every(id => typeof id === "string" && pattern.test(id.trim()) && Number.isSafeInteger(Number(id)))) continue;
    errors.push(`${key} must be an array of valid Telegram ID strings.`);
  }
  if ((config.enableCommands === true || config.enableInbound === true) && normalizeAllowlist(config.allowedTelegramUserIds).size === 0) {
    errors.push("Interactive Telegram access requires an explicit user allowlist.");
  }
  return errors;
}

export function isTelegramUpdateAllowed(
  config: TelegramAllowlistConfig,
  update: TelegramAllowlistUpdate,
): boolean {
  const allowedUserIds = normalizeAllowlist(config.allowedTelegramUserIds);
  const allowedChatIds = normalizeAllowlist(config.allowedTelegramChatIds);

  // Group membership is not authentication. Never authorize a user solely
  // because they are in a configured group or because configuration is empty.
  if (validateTelegramAllowlists(config).length > 0 || allowedUserIds.size === 0) {
    return false;
  }

  const fromId = update.message?.from?.id ?? update.callback_query?.from.id;
  const chatId = update.message?.chat.id ?? update.callback_query?.message?.chat.id;

  if (allowedUserIds.size > 0 && (!fromId || !allowedUserIds.has(String(fromId)))) {
    return false;
  }

  if (allowedChatIds.size > 0 && (!chatId || !allowedChatIds.has(String(chatId)))) {
    return false;
  }

  return true;
}

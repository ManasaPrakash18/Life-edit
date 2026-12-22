import { decryptSecret, encryptSecret } from '../config/crypto.js';
import { TelegramConfigModel } from '../models/index.js';

export async function getTelegramStatus(userId: string) {
  const doc = await TelegramConfigModel.findOne({ userId }).lean();
  if (!doc) {
    return {
      configured: false,
      enabled: false,
      chatIdMasked: null,
      morningDsaEnabled: true,
      coachingReminderEnabled: true,
      workoutReminderEnabled: false,
    };
  }
  const rawId = doc.chatId ?? '';
  const masked =
    rawId.length > 4 ? `${'•'.repeat(Math.max(2, rawId.length - 4))}${rawId.slice(-4)}` : '••••';
  return {
    configured: true,
    enabled: doc.enabled,
    chatIdMasked: masked,
    morningDsaEnabled: doc.morningDsaEnabled,
    coachingReminderEnabled: doc.coachingReminderEnabled,
    workoutReminderEnabled: doc.workoutReminderEnabled,
  };
}

export async function saveTelegramConfig(input: {
  userId: string;
  botToken?: string;
  chatId: string;
  enabled: boolean;
  morningDsaEnabled: boolean;
  coachingReminderEnabled: boolean;
  workoutReminderEnabled: boolean;
}) {
  const existing = await TelegramConfigModel.findOne({ userId: input.userId });
  if (!input.botToken && !existing) {
    throw new Error('Please paste your Telegram Bot Token from @BotFather.');
  }

  const updateSet: Record<string, unknown> = {
    chatId: input.chatId.trim(),
    enabled: input.enabled,
    morningDsaEnabled: input.morningDsaEnabled,
    coachingReminderEnabled: input.coachingReminderEnabled,
    workoutReminderEnabled: input.workoutReminderEnabled,
  };
  if (input.botToken?.trim()) {
    updateSet.encryptedBotToken = encryptSecret(input.botToken.trim());
  }

  await TelegramConfigModel.findOneAndUpdate(
    { userId: input.userId },
    { $set: updateSet },
    { upsert: true },
  );

  return getTelegramStatus(input.userId);
}

export async function sendTelegramPing(input: {
  userId: string;
  text: string;
}): Promise<{ ok: boolean; messageId?: number }> {
  const doc = await TelegramConfigModel.findOne({ userId: input.userId });
  if (!doc) {
    throw new Error('Telegram Bot is not configured yet.');
  }
  if (!doc.enabled) {
    throw new Error('Telegram pings are currently paused.');
  }

  const token = decryptSecret(doc.encryptedBotToken);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: doc.chatId,
      text: input.text,
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { description?: string };
    throw new Error(
      err.description ?? `Telegram rejected the message (${res.status}). Check your Token & Chat ID.`,
    );
  }
  const data = (await res.json()) as { result?: { message_id?: number } };
  return { ok: true, messageId: data.result?.message_id };
}

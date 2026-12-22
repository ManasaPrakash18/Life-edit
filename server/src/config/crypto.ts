import crypto from 'node:crypto';
import { env } from './env.js';

const ALGO = 'aes-256-gcm';

function resolveKey(overrideHex?: string): Buffer {
  const hex = overrideHex ?? env.tokenEncryptionKey;
  if (!hex || hex.length !== 64) {
    throw new Error('TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes).');
  }
  return Buffer.from(hex, 'hex');
}

/**
 * Encrypts sensitive secrets (e.g. Google OAuth refresh tokens, private journal text)
 * using AES-256-GCM. Output format: iv:authTag:ciphertext (hex encoded).
 */
export function encryptSecret(plaintext: string, overrideHex?: string): string {
  const key = resolveKey(overrideHex);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string, overrideHex?: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error('Malformed encrypted payload');
  }
  const key = resolveKey(overrideHex);
  const decipher = crypto.createDecipheriv(ALGO, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from '../config/crypto.js';

describe('AES-256-GCM OAuth token encryption', () => {
  const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts and decrypts a secret round-trip without exposing plaintext', () => {
    const token = 'ya29.sample-refresh-token-value';
    const encrypted = encryptSecret(token, testKey);
    expect(encrypted).not.toContain(token);
    expect(encrypted.split(':').length).toBe(3);
    expect(decryptSecret(encrypted, testKey)).toBe(token);
  });

  it('throws on tampered ciphertext', () => {
    const encrypted = encryptSecret('secret-value', testKey);
    const tampered = encrypted.slice(0, -2) + 'ff';
    expect(() => decryptSecret(tampered, testKey)).toThrow();
  });
});

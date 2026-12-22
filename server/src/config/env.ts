import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Always resolve server/.env whether launched from repo root or server/
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI ?? '',
  jwtSecret:
    process.env.JWT_ACCESS_SECRET ??
    (process.env.NODE_ENV === 'production' ? '' : 'life-edit-dev-only-change-in-production-32b'),
  isProduction: process.env.NODE_ENV === 'production',
  singleUserMode: process.env.SINGLE_USER_MODE !== 'false',
  aiProvider: (process.env.AI_PROVIDER ?? 'gemini') as 'anthropic' | 'openai' | 'gemini',
  aiModel: process.env.AI_MODEL ?? '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  tokenEncryptionKey:
    process.env.TOKEN_ENCRYPTION_KEY ??
    (process.env.NODE_ENV === 'production'
      ? ''
      : '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'),
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI ?? 'http://localhost:4000/api/v1/integrations/google/callback',
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? '',
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? '',
  vapidSubject: process.env.VAPID_SUBJECT ?? 'mailto:you@example.com',
};

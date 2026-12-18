import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

export const env = {
  nodeEnv: NODE_ENV,
  isProduction: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
  port: PORT,
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: process.env.JWT_SECRET?.trim() || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '1d',
  clientOrigin: CLIENT_ORIGIN,
  allowedOrigins: CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  cookieSecure: process.env.COOKIE_SECURE === 'true' || NODE_ENV === 'production',
  cookieSameSite: process.env.COOKIE_SAME_SITE?.trim() || 'lax',
  enableDemoAuth: process.env.ENABLE_DEMO_AUTH === 'true' && NODE_ENV !== 'production',
};

export function validateEnv() {
  const warnings = [];
  const errors = [];

  if (!env.mongodbUri) {
    warnings.push('MONGODB_URI is not set. Database persistence is disabled until configured.');
  }

  if (!env.jwtSecret) {
    if (env.isProduction) {
      errors.push('JWT_SECRET must be set in production.');
    } else {
      warnings.push('JWT_SECRET is not set. Auth endpoints will require JWT_SECRET once enabled.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

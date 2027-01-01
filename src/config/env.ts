import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value && value.trim()) return value.trim();
  if (fallback !== undefined && !isProduction) return fallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  baseUrl: (process.env.BASE_URL || `http://localhost:${Number(process.env.PORT) || 5000}`).replace(/\/$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  jwtSecret: requireEnv('JWT_SECRET', 'dev-only-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  db: {
    dialect: (process.env.DB_DIALECT || 'mysql') as 'mysql',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME || 'manyatastore',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true',
    logging: process.env.DB_LOGGING === 'true',
    autoSync: process.env.DB_AUTO_SYNC !== 'false',
  },
};

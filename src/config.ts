export const PORT: number = Number(process.env.PORT) || 5000;
export const BASE_URL: string = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
export const CORS_ORIGINS: string[] = (
  process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

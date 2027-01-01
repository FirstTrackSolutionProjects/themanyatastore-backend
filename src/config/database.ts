import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: env.db.logging ? (msg: string) => console.log(`[SQL] ${msg}`) : false,
  pool: {
    max: 15,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  dialectOptions: env.db.ssl
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: env.isProduction,
        },
      }
    : undefined,
  define: {
    timestamps: true,
    underscored: false,
  },
});

export async function connectDatabase(): Promise<void> {
  await sequelize.authenticate();
  console.log(`Database connected: ${env.db.dialect}://${env.db.host}:${env.db.port}/${env.db.name}`);
}
